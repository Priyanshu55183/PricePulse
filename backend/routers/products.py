from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, asc
from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime, timedelta
import logging

from backend.database import get_db
from backend.models.product import Product
from backend.models.price import PriceListing, PriceHistory, PriceAlert, Platform

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/products", tags=["Products"])


class PriceHistoryResponse(BaseModel):
    platform: str
    price: float
    recorded_at: datetime

    class Config:
        from_attributes = True


class PriceListingResponse(BaseModel):
    id: int
    platform: str
    price: float
    original_price: Optional[float]
    discount_percent: Optional[float]
    product_url: str
    affiliate_url: Optional[str]
    rating: Optional[float]
    review_count: Optional[int]
    in_stock: bool
    is_best_price: bool
    is_best_value: bool
    currency: str
    last_scraped_at: Optional[datetime]

    class Config:
        from_attributes = True


class ProductDetailResponse(BaseModel):
    id: int
    name: str
    brand: Optional[str]
    category: Optional[str]
    image_url: Optional[str]
    lowest_price: Optional[float]
    highest_price: Optional[float]
    average_price: Optional[float]
    max_savings: Optional[float]
    listings: list[PriceListingResponse]
    price_history: list[PriceHistoryResponse]
    created_at: datetime

    class Config:
        from_attributes = True


class ProductListResponse(BaseModel):
    id: int
    name: str
    brand: Optional[str]
    category: Optional[str]
    image_url: Optional[str]
    lowest_price: Optional[float]
    platforms_count: int
    best_price_platform: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class PriceAlertRequest(BaseModel):
    email: EmailStr
    target_price: float
    platform: Optional[str] = None


class PriceAlertResponse(BaseModel):
    id: int
    product_id: int
    user_email: str
    target_price: float
    platform: Optional[str]
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


def _compute_price_stats(listings: list) -> dict:
    active = [l for l in listings if l.in_stock]
    if not active:
        return {
            "lowest_price": None,
            "highest_price": None,
            "average_price": None,
            "max_savings": None,
        }

    prices = [l.price for l in active]
    lowest = min(prices)
    highest = max(prices)

    return {
        "lowest_price": lowest,
        "highest_price": highest,
        "average_price": round(sum(prices) / len(prices), 2),
        "max_savings": round(highest - lowest, 2),
    }


@router.get("/", response_model=dict)
async def list_products(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    category: Optional[str] = Query(None),
    brand: Optional[str] = Query(None),
    min_price: Optional[float] = Query(None, ge=0),
    max_price: Optional[float] = Query(None, ge=0),
    sort_by: str = Query(
        "created_at",
        regex="^(created_at|lowest_price|name|brand)$"
    ),
    order: str = Query("desc", regex="^(asc|desc)$"),
    db: Session = Depends(get_db),
):
    query = db.query(Product)

    if category:
        query = query.filter(
            func.lower(Product.category).contains(category.lower())
        )
    if brand:
        query = query.filter(
            func.lower(Product.brand).contains(brand.lower())
        )

    total = query.count()

    if sort_by == "created_at":
        sort_col = Product.created_at
    elif sort_by == "name":
        sort_col = Product.name
    elif sort_by == "brand":
        sort_col = Product.brand
    else:
        sort_col = Product.created_at

    if order == "desc":
        query = query.order_by(desc(sort_col))
    else:
        query = query.order_by(asc(sort_col))

    offset = (page - 1) * page_size
    products = query.offset(offset).limit(page_size).all()

    results = []
    for product in products:
        active_listings = [l for l in product.listings if l.in_stock]

        if min_price and not any(
            l.price >= min_price for l in active_listings
        ):
            continue
        if max_price and not any(
            l.price <= max_price for l in active_listings
        ):
            continue

        stats = _compute_price_stats(product.listings)
        best_price_listing = next(
            (l for l in product.listings if l.is_best_price), None
        )

        results.append(
            ProductListResponse(
                id=product.id,
                name=product.name,
                brand=product.brand,
                category=product.category,
                image_url=product.image_url,
                lowest_price=stats["lowest_price"],
                platforms_count=len(active_listings),
                best_price_platform=(
                    best_price_listing.platform
                    if best_price_listing else None
                ),
                created_at=product.created_at,
            )
        )

    return {
        "success": True,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size,
        "results": [r.model_dump() for r in results],
    }


@router.get("/{product_id}", response_model=dict)
async def get_product(
    product_id: int,
    history_days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_db),
):
    product = db.query(Product).filter(
        Product.id == product_id
    ).first()

    if not product:
        raise HTTPException(
            status_code=404,
            detail=f"Product with id {product_id} not found."
        )

    since = datetime.utcnow() - timedelta(days=history_days)
    price_history = (
        db.query(PriceHistory)
        .filter(
            PriceHistory.product_id == product_id,
            PriceHistory.recorded_at >= since,
        )
        .order_by(PriceHistory.recorded_at.asc())
        .all()
    )

    stats = _compute_price_stats(product.listings)

    sorted_listings = sorted(
        product.listings,
        key=lambda l: l.price
    )

    return {
        "success": True,
        "product": {
            "id": product.id,
            "name": product.name,
            "brand": product.brand,
            "category": product.category,
            "image_url": product.image_url,
            "lowest_price": stats["lowest_price"],
            "highest_price": stats["highest_price"],
            "average_price": stats["average_price"],
            "max_savings": stats["max_savings"],
            "created_at": product.created_at,
            "listings": [
                {
                    "id": l.id,
                    "platform": l.platform,
                    "price": l.price,
                    "original_price": l.original_price,
                    "discount_percent": l.discount_percent,
                    "product_url": l.product_url,
                    "affiliate_url": l.affiliate_url,
                    "rating": l.rating,
                    "review_count": l.review_count,
                    "in_stock": l.in_stock,
                    "is_best_price": l.is_best_price,
                    "is_best_value": l.is_best_value,
                    "currency": l.currency,
                    "last_scraped_at": l.last_scraped_at,
                }
                for l in sorted_listings
            ],
            "price_history": [
                {
                    "platform": h.platform,
                    "price": h.price,
                    "recorded_at": h.recorded_at,
                }
                for h in price_history
            ],
        }
    }


@router.get("/{product_id}/price-history")
async def get_price_history(
    product_id: int,
    platform: Optional[str] = Query(None),
    days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_db),
):
    product = db.query(Product).filter(
        Product.id == product_id
    ).first()

    if not product:
        raise HTTPException(
            status_code=404,
            detail=f"Product with id {product_id} not found."
        )

    since = datetime.utcnow() - timedelta(days=days)
    query = db.query(PriceHistory).filter(
        PriceHistory.product_id == product_id,
        PriceHistory.recorded_at >= since,
    )

    if platform:
        query = query.filter(
            PriceHistory.platform == platform
        )

    history = query.order_by(
        PriceHistory.recorded_at.asc()
    ).all()

    grouped = {}
    for record in history:
        platform_key = record.platform
        if platform_key not in grouped:
            grouped[platform_key] = []
        grouped[platform_key].append({
            "price": record.price,
            "recorded_at": record.recorded_at,
        })

    return {
        "success": True,
        "product_id": product_id,
        "product_name": product.name,
        "days": days,
        "history_by_platform": grouped,
    }


@router.post("/{product_id}/alerts", response_model=dict)
async def create_price_alert(
    product_id: int,
    alert_request: PriceAlertRequest,
    db: Session = Depends(get_db),
):
    product = db.query(Product).filter(
        Product.id == product_id
    ).first()

    if not product:
        raise HTTPException(
            status_code=404,
            detail=f"Product with id {product_id} not found."
        )

    existing_alert = db.query(PriceAlert).filter(
        PriceAlert.product_id == product_id,
        PriceAlert.user_email == alert_request.email,
        PriceAlert.is_active == True,
    ).first()

    if existing_alert:
        existing_alert.target_price = alert_request.target_price
        existing_alert.platform = alert_request.platform
        db.commit()
        db.refresh(existing_alert)

        return {
            "success": True,
            "message": "Price alert updated successfully.",
            "alert": {
                "id": existing_alert.id,
                "product_id": existing_alert.product_id,
                "user_email": existing_alert.user_email,
                "target_price": existing_alert.target_price,
                "platform": existing_alert.platform,
                "is_active": existing_alert.is_active,
                "created_at": existing_alert.created_at,
            }
        }

    alert = PriceAlert(
        product_id=product_id,
        user_email=alert_request.email,
        target_price=alert_request.target_price,
        platform=alert_request.platform,
        is_active=True,
    )
    db.add(alert)
    db.commit()
    db.refresh(alert)

    logger.info(
        f"Price alert created for product {product_id} "
        f"by {alert_request.email} at ₹{alert_request.target_price}"
    )

    return {
        "success": True,
        "message": (
            f"Price alert set. We will notify you at "
            f"{alert_request.email} when price drops below "
            f"₹{alert_request.target_price}."
        ),
        "alert": {
            "id": alert.id,
            "product_id": alert.product_id,
            "user_email": alert.user_email,
            "target_price": alert.target_price,
            "platform": alert.platform,
            "is_active": alert.is_active,
            "created_at": alert.created_at,
        }
    }


@router.delete("/{product_id}/alerts/{alert_id}")
async def delete_price_alert(
    product_id: int,
    alert_id: int,
    email: str = Query(...),
    db: Session = Depends(get_db),
):
    alert = db.query(PriceAlert).filter(
        PriceAlert.id == alert_id,
        PriceAlert.product_id == product_id,
        PriceAlert.user_email == email,
    ).first()

    if not alert:
        raise HTTPException(
            status_code=404,
            detail="Alert not found."
        )

    alert.is_active = False
    db.commit()

    return {
        "success": True,
        "message": "Price alert cancelled successfully."
    }


@router.get("/categories/all")
async def get_categories(db: Session = Depends(get_db)):
    categories = (
        db.query(Product.category)
        .filter(Product.category.isnot(None))
        .distinct()
        .all()
    )

    return {
        "success": True,
        "categories": [c.category for c in categories if c.category],
    }


@router.get("/brands/all")
async def get_brands(db: Session = Depends(get_db)):
    brands = (
        db.query(Product.brand)
        .filter(Product.brand.isnot(None))
        .distinct()
        .order_by(Product.brand.asc())
        .all()
    )

    return {
        "success": True,
        "brands": [b.brand for b in brands if b.brand],
    }