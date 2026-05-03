from sqlalchemy import Column, Integer, String, Text, DateTime, Index
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from backend.database import Base


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(500), nullable=False, index=True)
    category = Column(String(200), nullable=True)
    brand = Column(String(200), nullable=True)
    description = Column(Text, nullable=True)
    image_url = Column(String(1000), nullable=True)
    search_vector = Column(String(1000), nullable=True)

    listings = relationship(
        "PriceListing",
        back_populates="product",
        cascade="all, delete-orphan",
        lazy="selectin"
    )

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    __table_args__ = (
        Index("ix_products_name", "name"),
        Index("ix_products_category", "category"),
        Index("ix_products_brand", "brand"),
    )

    def __repr__(self):
        return f"<Product {self.name}>"

    @property
    def best_price(self):
        if not self.listings:
            return None
        active = [l for l in self.listings if l.in_stock]
        return min(active, key=lambda x: x.price, default=None)

    @property
    def best_value(self):
        if not self.listings:
            return None
        active = [l for l in self.listings if l.in_stock and l.rating]
        if not active:
            return None
        return max(active, key=lambda x: (x.rating or 0) / (x.price or 1), default=None)