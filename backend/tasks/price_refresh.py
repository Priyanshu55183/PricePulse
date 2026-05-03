from celery import Celery
from celery.schedules import crontab
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import Optional
import logging
import asyncio

from backend.config import settings
from backend.database import SessionLocal
from backend.models.product import Product
from backend.models.price import PriceListing, PriceHistory, PriceAlert
from backend.scrapers.amazon_scraper import AmazonScraper
from backend.scrapers.flipkart_scraper import FlipkartScraper
from backend.scrapers.meesho_scraper import MeeshoScraper
from backend.scrapers.myntra_scraper import MyntraScraper
from backend.scrapers.snapdeal_scraper import SnapdealScraper

logger = logging.getLogger(__name__)

celery_app = Celery(
    "pricepulse",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="Asia/Kolkata",
    enable_utc=True,
    task_track_started=True,
    task_acks_late=True,
    worker_prefetch_multiplier=1,
    task_routes={
        "backend.tasks.price_refresh.refresh_all_prices": {"queue": "periodic"},
        "backend.tasks.price_refresh.refresh_product_price": {"queue": "products"},
        "backend.tasks.price_refresh.check_price_alerts": {"queue": "alerts"},
        "backend.tasks.price_refresh.cleanup_old_history": {"queue": "maintenance"},
    },
)

celery_app.conf.beat_schedule = {
    "refresh-all-prices-every-6-hours": {
        "task": "backend.tasks.price_refresh.refresh_all_prices",
        "schedule": crontab(minute=0, hour="*/6"),
    },
    "check-price-alerts-every-hour": {
        "task": "backend.tasks.price_refresh.check_price_alerts",
        "schedule": crontab(minute=0, hour="*"),
    },
    "cleanup-old-history-weekly": {
        "task": "backend.tasks.price_refresh.cleanup_old_history",
        "schedule": crontab(minute=0, hour=0, day_of_week=0),
    },
}

SCRAPER_MAP = {
    "amazon": AmazonScraper,
    "flipkart": FlipkartScraper,
    "meesho": MeeshoScraper,
    "myntra": MyntraScraper,
    "snapdeal": SnapdealScraper,
}


def get_db() -> Session:
    db = SessionLocal()
    try:
        return db
    except Exception as e:
        db.close()
        raise e


async def _scrape_product_price(
    platform: str,
    product_url: str,
    product_name: str,
) -> Optional[float]:
    scraper_class = SCRAPER_MAP.get(platform)
    if not scraper_class:
        logger.warning(f"No scraper found for platform: {platform}")
        return None

    try:
        scraper = scraper_class()
        async with scraper:
            product = await scraper.get_product_details(product_url)
            if product:
                return product.price
            result = await scraper.search(product_name, max_results=3)
            if result.success and result.products:
                return result.products[0].price
    except Exception as e:
        logger.error(
            f"Failed to scrape {platform} for '{product_name}': {e}"
        )
    return None


def _update_listing_price(
    db: Session,
    listing: PriceListing,
    new_price: float,
) -> bool:
    if listing.price == new_price:
        listing.last_scraped_at = datetime.utcnow()
        db.commit()
        return False

    history = PriceHistory(
        listing_id=listing.id,
        product_id=listing.product_id,
        platform=listing.platform,
        price=listing.price,
        recorded_at=datetime.utcnow(),
    )
    db.add(history)

    old_price = listing.price
    listing.price = new_price
    listing.last_scraped_at = datetime.utcnow()

    if listing.original_price and listing.original_price > new_price:
        listing.discount_percent = round(
            ((listing.original_price - new_price) /
             listing.original_price) * 100, 2
        )

    db.commit()

    logger.info(
        f"Price updated for listing {listing.id} "
        f"[{listing.platform}]: ₹{old_price} → ₹{new_price}"
    )
    return True


def _update_best_price_flags(db: Session, product_id: int):
    listings = db.query(PriceListing).filter(
        PriceListing.product_id == product_id,
        PriceListing.in_stock == True,
    ).all()

    if not listings:
        return

    for listing in listings:
        listing.is_best_price = False
        listing.is_best_value = False

    best_price = min(listings, key=lambda l: l.price)
    best_price.is_best_price = True

    rated = [l for l in listings if l.rating]
    if rated:
        best_value = max(
            rated,
            key=lambda l: (l.rating or 0) / (l.price or 1)
        )
        best_value.is_best_value = True

    db.commit()


def _send_alert_email(
    email: str,
    product_name: str,
    platform: str,
    current_price: float,
    target_price: float,
    product_url: str,
):
    logger.info(
        f"[ALERT EMAIL] To: {email} | "
        f"Product: {product_name} | "
        f"Platform: {platform} | "
        f"Price: ₹{current_price} (target: ₹{target_price}) | "
        f"URL: {product_url}"
    )


@celery_app.task(
    bind=True,
    max_retries=3,
    default_retry_delay=300,
    name="backend.tasks.price_refresh.refresh_product_price"
)
def refresh_product_price(self, product_id: int):
    db = get_db()
    try:
        product = db.query(Product).filter(
            Product.id == product_id
        ).first()

        if not product:
            logger.warning(f"Product {product_id} not found")
            return

        listings = db.query(PriceListing).filter(
            PriceListing.product_id == product_id,
            PriceListing.in_stock == True,
        ).all()

        if not listings:
            logger.info(f"No active listings for product {product_id}")
            return

        price_changed = False
        for listing in listings:
            new_price = asyncio.run(
                _scrape_product_price(
                    listing.platform,
                    listing.product_url,
                    product.name,
                )
            )

            if new_price:
                changed = _update_listing_price(db, listing, new_price)
                if changed:
                    price_changed = True

        if price_changed:
            _update_best_price_flags(db, product_id)
            logger.info(
                f"Prices refreshed for product {product_id}: {product.name}"
            )

    except Exception as e:
        logger.error(
            f"Failed to refresh product {product_id}: {e}"
        )
        self.retry(exc=e)
    finally:
        db.close()


@celery_app.task(
    name="backend.tasks.price_refresh.refresh_all_prices"
)
def refresh_all_prices():
    db = get_db()
    try:
        stale_threshold = datetime.utcnow() - timedelta(hours=6)

        stale_listings = db.query(PriceListing).filter(
            PriceListing.last_scraped_at <= stale_threshold,
            PriceListing.in_stock == True,
        ).all()

        product_ids = list(
            set(listing.product_id for listing in stale_listings)
        )

        logger.info(
            f"Refreshing prices for {len(product_ids)} stale products"
        )

        for product_id in product_ids:
            refresh_product_price.apply_async(
                args=[product_id],
                queue="products",
                countdown=2,
            )

        return {
            "success": True,
            "products_queued": len(product_ids),
            "timestamp": datetime.utcnow().isoformat(),
        }

    except Exception as e:
        logger.error(f"Failed to refresh all prices: {e}")
        return {"success": False, "error": str(e)}
    finally:
        db.close()


@celery_app.task(
    name="backend.tasks.price_refresh.check_price_alerts"
)
def check_price_alerts():
    db = get_db()
    try:
        active_alerts = db.query(PriceAlert).filter(
            PriceAlert.is_active == True,
            PriceAlert.is_triggered == False,
        ).all()

        logger.info(f"Checking {len(active_alerts)} active price alerts")

        triggered_count = 0
        for alert in active_alerts:
            listings_query = db.query(PriceListing).filter(
                PriceListing.product_id == alert.product_id,
                PriceListing.in_stock == True,
            )

            if alert.platform:
                listings_query = listings_query.filter(
                    PriceListing.platform == alert.platform
                )

            listings = listings_query.all()

            for listing in listings:
                if listing.price <= alert.target_price:
                    product = db.query(Product).filter(
                        Product.id == alert.product_id
                    ).first()

                    if product:
                        _send_alert_email(
                            email=alert.user_email,
                            product_name=product.name,
                            platform=listing.platform,
                            current_price=listing.price,
                            target_price=alert.target_price,
                            product_url=(
                                listing.affiliate_url or
                                listing.product_url
                            ),
                        )

                        alert.is_triggered = True
                        alert.triggered_at = datetime.utcnow()
                        alert.is_active = False
                        db.commit()
                        triggered_count += 1
                        break

        logger.info(f"Triggered {triggered_count} price alerts")
        return {
            "success": True,
            "alerts_checked": len(active_alerts),
            "alerts_triggered": triggered_count,
        }

    except Exception as e:
        logger.error(f"Failed to check price alerts: {e}")
        return {"success": False, "error": str(e)}
    finally:
        db.close()


@celery_app.task(
    name="backend.tasks.price_refresh.cleanup_old_history"
)
def cleanup_old_history(days_to_keep: int = 90):
    db = get_db()
    try:
        cutoff = datetime.utcnow() - timedelta(days=days_to_keep)

        deleted = db.query(PriceHistory).filter(
            PriceHistory.recorded_at < cutoff
        ).delete()

        db.commit()

        logger.info(
            f"Cleaned up {deleted} old price history records "
            f"older than {days_to_keep} days"
        )

        return {
            "success": True,
            "deleted_records": deleted,
            "cutoff_date": cutoff.isoformat(),
        }

    except Exception as e:
        logger.error(f"Failed to cleanup old history: {e}")
        db.rollback()
        return {"success": False, "error": str(e)}
    finally:
        db.close()