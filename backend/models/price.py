from sqlalchemy import (
    Column, Integer, String, Float, 
    DateTime, ForeignKey, Boolean, 
    Index, Enum as SAEnum
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from backend.database import Base


class Platform(str, enum.Enum):
    AMAZON = "amazon"
    FLIPKART = "flipkart"
    MEESHO = "meesho"
    MYNTRA = "myntra"
    SNAPDEAL = "snapdeal"
    CROMA = "croma"
    RELIANCE = "reliance_digital"


class ListingStatus(str, enum.Enum):
    ACTIVE = "active"
    OUT_OF_STOCK = "out_of_stock"
    DISCONTINUED = "discontinued"


class PriceListing(Base):
    __tablename__ = "price_listings"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)

    platform = Column(SAEnum(Platform), nullable=False)
    status = Column(SAEnum(ListingStatus), default=ListingStatus.ACTIVE, nullable=False)

    price = Column(Float, nullable=False)
    original_price = Column(Float, nullable=True)
    discount_percent = Column(Float, nullable=True)

    currency = Column(String(10), default="INR", nullable=False)
    product_url = Column(String(2000), nullable=False)
    affiliate_url = Column(String(2000), nullable=True)
    platform_product_id = Column(String(500), nullable=True)

    rating = Column(Float, nullable=True)
    review_count = Column(Integer, nullable=True)

    is_best_price = Column(Boolean, default=False)
    is_best_value = Column(Boolean, default=False)
    in_stock = Column(Boolean, default=True)

    last_scraped_at = Column(DateTime(timezone=True), server_default=func.now())
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    product = relationship("Product", back_populates="listings")

    __table_args__ = (
        Index("ix_price_listings_product_platform", "product_id", "platform"),
        Index("ix_price_listings_price", "price"),
        Index("ix_price_listings_platform", "platform"),
        Index("ix_price_listings_status", "status"),
    )

    def __repr__(self):
        return f"<PriceListing {self.platform} - ₹{self.price}>"

    def calculate_discount(self):
        if self.original_price and self.original_price > self.price:
            self.discount_percent = round(
                ((self.original_price - self.price) / self.original_price) * 100, 2
            )
        return self.discount_percent


class PriceHistory(Base):
    __tablename__ = "price_history"

    id = Column(Integer, primary_key=True, index=True)
    listing_id = Column(Integer, ForeignKey("price_listings.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    platform = Column(SAEnum(Platform), nullable=False)

    price = Column(Float, nullable=False)
    recorded_at = Column(DateTime(timezone=True), server_default=func.now())

    listing = relationship("PriceListing")

    __table_args__ = (
        Index("ix_price_history_product_id", "product_id"),
        Index("ix_price_history_listing_id", "listing_id"),
        Index("ix_price_history_recorded_at", "recorded_at"),
    )

    def __repr__(self):
        return f"<PriceHistory {self.platform} - ₹{self.price} at {self.recorded_at}>"


class PriceAlert(Base):
    __tablename__ = "price_alerts"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)

    user_email = Column(String(500), nullable=False)
    target_price = Column(Float, nullable=False)
    platform = Column(SAEnum(Platform), nullable=True)

    is_active = Column(Boolean, default=True)
    is_triggered = Column(Boolean, default=False)
    triggered_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    product = relationship("Product")

    __table_args__ = (
        Index("ix_price_alerts_product_id", "product_id"),
        Index("ix_price_alerts_user_email", "user_email"),
        Index("ix_price_alerts_is_active", "is_active"),
    )

    def __repr__(self):
        return f"<PriceAlert {self.user_email} - ₹{self.target_price}>"