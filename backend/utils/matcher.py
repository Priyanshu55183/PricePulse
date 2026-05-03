from rapidfuzz import fuzz, process
from dataclasses import dataclass, field
from typing import Optional
from backend.scrapers.base_scraper import ScrapedProduct
import re
import logging

logger = logging.getLogger(__name__)


@dataclass
class MatchedProduct:
    canonical_name: str
    brand: Optional[str]
    category: Optional[str]
    image_url: Optional[str]
    listings: list[ScrapedProduct] = field(default_factory=list)
    best_price_listing: Optional[ScrapedProduct] = None
    best_value_listing: Optional[ScrapedProduct] = None

    @property
    def lowest_price(self) -> Optional[float]:
        if not self.listings:
            return None
        return min(l.price for l in self.listings if l.in_stock)

    @property
    def highest_price(self) -> Optional[float]:
        if not self.listings:
            return None
        return max(l.price for l in self.listings if l.in_stock)

    @property
    def average_price(self) -> Optional[float]:
        if not self.listings:
            return None
        active = [l.price for l in self.listings if l.in_stock]
        return round(sum(active) / len(active), 2) if active else None

    @property
    def max_savings(self) -> Optional[float]:
        if not self.lowest_price or not self.highest_price:
            return None
        return round(self.highest_price - self.lowest_price, 2)

    @property
    def platforms_available(self) -> list[str]:
        return [l.platform for l in self.listings if l.in_stock]


class ProductMatcher:
    SIMILARITY_THRESHOLD = 75
    HIGH_CONFIDENCE_THRESHOLD = 90

    NOISE_WORDS = {
        "the", "and", "or", "for", "with", "by", "in",
        "a", "an", "of", "to", "from", "at", "is", "be",
        "new", "latest", "best", "top", "premium", "pack",
        "combo", "set", "bundle", "kit", "edition",
    }

    BRAND_ALIASES = {
        "samsung": ["samsung", "samung", "samsng"],
        "apple": ["apple", "iphone", "ipad", "macbook", "airpods"],
        "sony": ["sony"],
        "boat": ["boat", "b0at"],
        "oneplus": ["oneplus", "one plus", "1+"],
        "mi": ["mi", "xiaomi", "redmi", "poco"],
        "jbl": ["jbl"],
        "lg": ["lg"],
        "hp": ["hp", "hewlett packard"],
        "dell": ["dell"],
        "lenovo": ["lenovo"],
        "asus": ["asus"],
        "acer": ["acer"],
    }

    def __init__(self):
        self.logger = logging.getLogger(self.__class__.__name__)

    def _normalize(self, text: str) -> str:
        if not text:
            return ""
        text = text.lower()
        text = re.sub(r"[^\w\s]", " ", text)
        text = re.sub(r"\s+", " ", text)
        words = [w for w in text.split() if w not in self.NOISE_WORDS]
        return " ".join(words).strip()

    def _extract_brand(self, name: str) -> Optional[str]:
        name_lower = name.lower()
        for brand, aliases in self.BRAND_ALIASES.items():
            for alias in aliases:
                if alias in name_lower:
                    return brand
        return None

    def _extract_model_number(self, text: str) -> Optional[str]:
        patterns = [
            r"\b([A-Z]{1,4}[-\s]?\d{3,6}[A-Z0-9]{0,4})\b",
            r"\b(\d{3,6}[A-Z]{1,4})\b",
            r"\b([A-Z]{2,5}\d{2,5})\b",
        ]
        for pattern in patterns:
            match = re.search(pattern, text.upper())
            if match:
                return match.group(1).replace(" ", "").replace("-", "")
        return None

    def _compute_similarity(self, name1: str, name2: str) -> float:
        norm1 = self._normalize(name1)
        norm2 = self._normalize(name2)

        if not norm1 or not norm2:
            return 0.0

        token_sort = fuzz.token_sort_ratio(norm1, norm2)
        token_set = fuzz.token_set_ratio(norm1, norm2)
        partial = fuzz.partial_ratio(norm1, norm2)

        score = (
            token_sort * 0.4 +
            token_set * 0.4 +
            partial * 0.2
        )

        model1 = self._extract_model_number(name1)
        model2 = self._extract_model_number(name2)

        if model1 and model2:
            if model1 == model2:
                score = min(100, score + 15)
            else:
                score = max(0, score - 20)

        brand1 = self._extract_brand(name1)
        brand2 = self._extract_brand(name2)

        if brand1 and brand2:
            if brand1 != brand2:
                score = 0.0

        return round(score, 2)

    def _pick_canonical_name(self, products: list[ScrapedProduct]) -> str:
        if not products:
            return ""
        scored = []
        for p in products:
            score = 0
            if p.platform in ("amazon", "flipkart"):
                score += 10
            if p.brand:
                score += 5
            if p.rating and p.rating > 4.0:
                score += 3
            score += len(p.name)
            scored.append((score, p.name))
        scored.sort(reverse=True)
        return scored[0][1] if scored else products[0].name

    def _pick_best_value(
        self, listings: list[ScrapedProduct]
    ) -> Optional[ScrapedProduct]:
        active = [l for l in listings if l.in_stock and l.rating]
        if not active:
            return None
        return max(
            active,
            key=lambda x: (x.rating or 0) / (x.price or 1)
        )

    def match_products(
        self, all_products: list[ScrapedProduct]
    ) -> list[MatchedProduct]:
        if not all_products:
            return []

        groups: list[list[ScrapedProduct]] = []
        used = set()

        sorted_products = sorted(
            all_products,
            key=lambda x: (
                0 if x.platform in ("amazon", "flipkart") else 1,
                x.price or float("inf")
            )
        )

        for i, product in enumerate(sorted_products):
            if i in used:
                continue

            group = [product]
            used.add(i)

            for j, other in enumerate(sorted_products):
                if j in used:
                    continue

                similarity = self._compute_similarity(
                    product.name, other.name
                )

                if similarity >= self.SIMILARITY_THRESHOLD:
                    group.append(other)
                    used.add(j)
                    self.logger.debug(
                        f"Matched '{product.name}' <-> '{other.name}' "
                        f"(score: {similarity})"
                    )

            groups.append(group)

        matched_products = []
        for group in groups:
            canonical_name = self._pick_canonical_name(group)
            brand = next(
                (p.brand for p in group if p.brand),
                self._extract_brand(canonical_name)
            )
            category = next(
                (p.category for p in group if p.category), None
            )
            image_url = next(
                (
                    p.image_url for p in group
                    if p.image_url and
                    p.platform in ("amazon", "flipkart")
                ),
                next(
                    (p.image_url for p in group if p.image_url),
                    None
                )
            )

            active_listings = [p for p in group if p.in_stock]
            if not active_listings:
                active_listings = group

            best_price = min(active_listings, key=lambda x: x.price)
            best_value = self._pick_best_value(active_listings)

            matched = MatchedProduct(
                canonical_name=canonical_name,
                brand=brand,
                category=category,
                image_url=image_url,
                listings=active_listings,
                best_price_listing=best_price,
                best_value_listing=best_value,
            )
            matched_products.append(matched)

        matched_products.sort(
            key=lambda x: x.lowest_price or float("inf")
        )

        self.logger.info(
            f"Matched {len(all_products)} listings into "
            f"{len(matched_products)} unique products"
        )
        return matched_products

    def find_best_match(
        self,
        query: str,
        products: list[ScrapedProduct],
        threshold: float = None
    ) -> Optional[ScrapedProduct]:
        if not products:
            return None

        threshold = threshold or self.SIMILARITY_THRESHOLD
        names = [p.name for p in products]

        result = process.extractOne(
            query,
            names,
            scorer=fuzz.token_set_ratio
        )

        if result and result[1] >= threshold:
            idx = names.index(result[0])
            return products[idx]

        return None

    def rank_listings(
        self, listings: list[ScrapedProduct]
    ) -> list[ScrapedProduct]:
        if not listings:
            return []

        def score(listing: ScrapedProduct) -> float:
            price_score = 1 / (listing.price or 1)
            rating_score = (listing.rating or 0) / 5
            review_score = min(
                (listing.review_count or 0) / 10000, 1.0
            )
            platform_bonus = (
                0.1 if listing.platform in ("amazon", "flipkart")
                else 0
            )
            stock_penalty = 0 if listing.in_stock else -999

            return (
                price_score * 0.5 +
                rating_score * 0.3 +
                review_score * 0.1 +
                platform_bonus * 0.1 +
                stock_penalty
            )

        return sorted(listings, key=score, reverse=True)