from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from sqlalchemy.orm import Session
from sqlalchemy import or_, func
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
import asyncio
import logging

from backend.database import get_db
from backend.models.product import Product
from backend.models.price import PriceListing, PriceHistory, Platform
from backend.scrapers.amazon_scraper import AmazonScraper
from backend.scrapers.flipkart_scraper import FlipkartScraper
from backend.scrapers.meesho_scraper import MeeshoScraper
from backend.scrapers.myntra_scraper import MyntraScraper
from backend.scrapers.snapdeal_scraper import SnapdealScraper
from backend.scrapers.base_scraper import ScrapedProduct
from backend.utils.matcher import ProductMatcher, MatchedProduct

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/search", tags=["Search"])
matcher = ProductMatcher()


class PriceListingResponse(BaseModel):
    platform: str
    price: float
    original_price: Optional[float]
    discount_percent: Optional[float]
    product_url: str
    affiliate_url: Optional[str]
    rating: Optional[float]
    review_count: Optional[int]
    in_stock: bool
    currency: str

    class Config:
        from_attributes = True


class ProductSearchResponse(BaseModel):
    canonical_name: str
    brand: Optional[str]
    category: Optional[str]
    image_url: Optional[str]
    lowest_price: Optional[float]
    highest_price: Optional[float]
    average_price: Optional[float]
    max_savings: Optional[float]
    platforms_available: list[str]
    listings: list[PriceListingResponse]
    best_price_platform: Optional[str]
    best_value_platform: Optional[str]


class SearchResponse(BaseModel):
    success: bool
    query: str
    total_results: int
    platforms_searched: list[str]
    duration_seconds: float
    results: list[ProductSearchResponse]


async def _run_scraper(scraper_class, query: str, max_results: int):
    try:
        scraper = scraper_class()
        return await scraper.run_search(query, max_results)
    except Exception as e:
        logger.error(f"Scraper {scraper_class.__name__} failed: {e}")
        return None


def _save_to_db(
    db: Session,
    matched_products: list[MatchedProduct],
    query: str
):
    try:
        for matched in matched_products:
            existing_product = db.query(Product).filter(
                func.lower(Product.name).contains(
                    matched.canonical_name.lower()[:50]
                )
            ).first()

            if not existing_product:
                existing_product = Product(
                    name=matched.canonical_name,
                    brand=matched.brand,
                    category=matched.category,
                    image_url=matched.image_url,
                )
                db.add(existing_product)
                db.flush()

            for listing in matched.listings:
                existing_listing = db.query(PriceListing).filter(
                    PriceListing.product_id == existing_product.id,
                    PriceListing.platform == listing.platform,
                ).first()

                if existing_listing:
                    if existing_listing.price != listing.price:
                        history = PriceHistory(
                            listing_id=existing_listing.id,
                            product_id=existing_product.id,
                            platform=listing.platform,
                            price=existing_listing.price,
                        )
                        db.add(history)

                    existing_listing.price = listing.price
                    existing_listing.original_price = listing.original_price
                    existing_listing.discount_percent = listing.discount_percent
                    existing_listing.rating = listing.rating
                    existing_listing.review_count = listing.review_count
                    existing_listing.in_stock = listing.in_stock
                    existing_listing.last_scraped_at = datetime.utcnow()
                    existing_listing.is_best_price = (
                        listing == matched.best_price_listing
                    )
                    existing_listing.is_best_value = (
                        listing == matched.best_value_listing
                    )
                else:
                    new_listing = PriceListing(
                        product_id=existing_product.id,
                        platform=listing.platform,
                        price=listing.price,
                        original_price=listing.original_price,
                        discount_percent=listing.discount_percent,
                        product_url=listing.product_url,
                        affiliate_url=listing.affiliate_url,
                        rating=listing.rating,
                        review_count=listing.review_count,
                        in_stock=listing.in_stock,
                        platform_product_id=listing.platform_product_id,
                        is_best_price=(
                            listing == matched.best_price_listing
                        ),
                        is_best_value=(
                            listing == matched.best_value_listing
                        ),
                        currency=listing.currency,
                    )
                    db.add(new_listing)

        db.commit()
        logger.info(
            f"Saved {len(matched_products)} matched products to DB"
        )

    except Exception as e:
        db.rollback()
        logger.error(f"Failed to save to DB: {e}")


def _format_response(
    matched_products: list[MatchedProduct]
) -> list[ProductSearchResponse]:
    results = []
    for matched in matched_products:
        listings_response = []
        for listing in matched.listings:
            listings_response.append(
                PriceListingResponse(
                    platform=listing.platform,
                    price=listing.price,
                    original_price=listing.original_price,
                    discount_percent=listing.discount_percent,
                    product_url=listing.product_url,
                    affiliate_url=listing.affiliate_url,
                    rating=listing.rating,
                    review_count=listing.review_count,
                    in_stock=listing.in_stock,
                    currency=listing.currency,
                )
            )

        listings_response.sort(key=lambda x: x.price)

        results.append(
            ProductSearchResponse(
                canonical_name=matched.canonical_name,
                brand=matched.brand,
                category=matched.category,
                image_url=matched.image_url,
                lowest_price=matched.lowest_price,
                highest_price=matched.highest_price,
                average_price=matched.average_price,
                max_savings=matched.max_savings,
                platforms_available=matched.platforms_available,
                listings=listings_response,
                best_price_platform=(
                    matched.best_price_listing.platform
                    if matched.best_price_listing else None
                ),
                best_value_platform=(
                    matched.best_value_listing.platform
                    if matched.best_value_listing else None
                ),
            )
        )

    return results


@router.get("/", response_model=SearchResponse)
async def search_products(
    q: str = Query(..., min_length=2, max_length=200, description="Search query"),
    max_results: int = Query(10, ge=1, le=50, description="Max results per platform"),
    platforms: Optional[str] = Query(
        None,
        description="Comma separated platforms e.g. amazon,flipkart"
    ),
    min_price: Optional[float] = Query(None, ge=0),
    max_price: Optional[float] = Query(None, ge=0),
    min_rating: Optional[float] = Query(None, ge=0, le=5),
    in_stock_only: bool = Query(True),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    db: Session = Depends(get_db),
):
    start_time = datetime.utcnow()
    logger.info(f"Search request: '{q}' | max_results={max_results}")

    platform_map = {
        "amazon": AmazonScraper,
        "flipkart": FlipkartScraper,
        "meesho": MeeshoScraper,
        "myntra": MyntraScraper,
        "snapdeal": SnapdealScraper,
    }

    if platforms:
        requested = [p.strip().lower() for p in platforms.split(",")]
        selected_scrapers = {
            k: v for k, v in platform_map.items()
            if k in requested
        }
    else:
        selected_scrapers = platform_map

    if not selected_scrapers:
        raise HTTPException(
            status_code=400,
            detail="No valid platforms selected."
        )

    tasks = [
        _run_scraper(scraper_class, q, max_results)
        for scraper_class in selected_scrapers.values()
    ]

    results = await asyncio.gather(*tasks, return_exceptions=True)

    all_products: list[ScrapedProduct] = []
    successful_platforms = []

    for platform, result in zip(selected_scrapers.keys(), results):
        if isinstance(result, Exception):
            logger.error(f"Platform {platform} raised exception: {result}")
            continue
        if result and result.success and result.products:
            all_products.extend(result.products)
            successful_platforms.append(platform)
            logger.info(
                f"Platform {platform}: {len(result.products)} products"
            )

    if not all_products:
        return SearchResponse(
            success=False,
            query=q,
            total_results=0,
            platforms_searched=list(selected_scrapers.keys()),
            duration_seconds=0,
            results=[],
        )

    if min_price is not None:
        all_products = [
            p for p in all_products if p.price >= min_price
        ]
    if max_price is not None:
        all_products = [
            p for p in all_products if p.price <= max_price
        ]
    if min_rating is not None:
        all_products = [
            p for p in all_products
            if p.rating and p.rating >= min_rating
        ]
    if in_stock_only:
        all_products = [p for p in all_products if p.in_stock]

    matched_products = matcher.match_products(all_products)

    background_tasks.add_task(_save_to_db, db, matched_products, q)

    formatted = _format_response(matched_products)

    duration = (datetime.utcnow() - start_time).total_seconds()

    logger.info(
        f"Search '{q}' completed in {duration:.2f}s — "
        f"{len(formatted)} unique products found"
    )

    return SearchResponse(
        success=True,
        query=q,
        total_results=len(formatted),
        platforms_searched=successful_platforms,
        duration_seconds=round(duration, 2),
        results=formatted,
    )


@router.get("/suggestions")
async def search_suggestions(
    q: str = Query(..., min_length=1, max_length=100),
    db: Session = Depends(get_db),
):
    if len(q) < 2:
        return {"suggestions": []}

    products = db.query(Product.name).filter(
        func.lower(Product.name).contains(q.lower())
    ).limit(8).all()

    suggestions = [p.name for p in products]

    return {
        "success": True,
        "query": q,
        "suggestions": suggestions,
    }


@router.get("/trending")
async def trending_searches(db: Session = Depends(get_db)):
    products = db.query(Product).order_by(
        Product.created_at.desc()
    ).limit(10).all()

    trending = [
        {
            "name": p.name,
            "brand": p.brand,
            "category": p.category,
            "image_url": p.image_url,
        }
        for p in products
    ]

    return {
        "success": True,
        "trending": trending,
    }