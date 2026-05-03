from bs4 import BeautifulSoup
from typing import Optional
from backend.scrapers.base_scraper import BaseScraper, ScrapedProduct, ScrapeResult
import logging
import re

logger = logging.getLogger(__name__)


class SnapdealScraper(BaseScraper):
    PLATFORM_NAME = "snapdeal"
    BASE_URL = "https://www.snapdeal.com"
    REQUEST_DELAY = (1.5, 3.0)
    MAX_RETRIES = 3
    TIMEOUT = 30

    SEARCH_URL = "https://www.snapdeal.com/search"

    HEADERS = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/122.0.0.0 Safari/537.36"
        ),
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-IN,en;q=0.9",
        "Accept-Encoding": "gzip, deflate, br",
        "Connection": "keep-alive",
        "Referer": "https://www.snapdeal.com/",
    }

    SELECTORS = {
        "product_container": [
            "div.product-tuple-listing",
            "div.product-tuple-description",
            "div[class*='product-tuple']",
        ],
        "product_name": [
            "p.product-title",
            "a.dp-widget-link p",
            "p[class*='product-title']",
        ],
        "price": [
            "span.lfloat.product-price",
            "span[class*='product-price']",
            "div.product-desc-rating span",
        ],
        "original_price": [
            "span.product-desc-mrp",
            "span[class*='mrp']",
            "s.product-desc-mrp",
        ],
        "discount": [
            "div.product-discount span",
            "span[class*='discount']",
        ],
        "rating": [
            "div.filled-stars",
            "div[class*='filled-stars']",
            "span.rating-block",
        ],
        "review_count": [
            "p.product-rating-count",
            "span[class*='rating-count']",
        ],
        "image": [
            "img.product-image",
            "img.product-image-img",
            "img[class*='product-image']",
        ],
        "product_link": [
            "a.dp-widget-link",
            "a[href*='/product/']",
        ],
    }

    def _parse_price(self, price_str: str) -> Optional[float]:
        return self._clean_price(price_str)

    def _find_element(self, container, selector_key: str) -> Optional[object]:
        for selector in self.SELECTORS[selector_key]:
            element = container.select_one(selector)
            if element:
                return element
        return None

    def _parse_rating_from_style(self, rating_el) -> Optional[float]:
        try:
            style = rating_el.get("style", "")
            match = re.search(r"width:\s*(\d+(?:\.\d+)?)%", style)
            if match:
                percentage = float(match.group(1))
                return round((percentage / 100) * 5, 1)
        except (ValueError, AttributeError):
            pass
        return None

    def _parse_product_card(self, card) -> Optional[ScrapedProduct]:
        try:
            name_el = self._find_element(card, "product_name")
            if not name_el:
                return None
            name = self._clean_text(name_el.get_text())
            if not name:
                return None

            price_el = self._find_element(card, "price")
            if not price_el:
                return None
            price = self._parse_price(price_el.get_text())
            if not price:
                return None

            link_el = self._find_element(card, "product_link")
            if not link_el:
                return None
            href = link_el.get("href", "")
            if not href:
                return None
            product_url = (
                href if href.startswith("http")
                else f"{self.BASE_URL}{href}"
            )

            original_price = None
            original_price_el = self._find_element(card, "original_price")
            if original_price_el:
                original_price = self._parse_price(
                    original_price_el.get_text()
                )

            rating = None
            rating_el = self._find_element(card, "rating")
            if rating_el:
                rating = self._parse_rating_from_style(rating_el)
                if not rating:
                    rating = self._clean_rating(rating_el.get_text())

            review_count = None
            review_el = self._find_element(card, "review_count")
            if review_el:
                review_count = self._clean_review_count(
                    review_el.get_text()
                )

            image_url = None
            image_el = self._find_element(card, "image")
            if image_el:
                image_url = (
                    image_el.get("src") or
                    image_el.get("data-src")
                )

            product_id = None
            pid_match = re.search(r"/product/[^/]+-(\d+)$", product_url)
            if pid_match:
                product_id = pid_match.group(1)

            return ScrapedProduct(
                platform=self.PLATFORM_NAME,
                name=name,
                price=price,
                original_price=original_price,
                product_url=product_url,
                image_url=image_url,
                rating=rating,
                review_count=review_count,
                platform_product_id=product_id,
                currency="INR",
                in_stock=True,
            )

        except Exception as e:
            self.logger.warning(f"Failed to parse Snapdeal product card: {e}")
            return None

    async def search(self, query: str, max_results: int = 10) -> ScrapeResult:
        products = []
        page = 1
        max_pages = max(1, max_results // 20)

        while len(products) < max_results and page <= max_pages:
            params = {
                "keyword": query,
                "santizedQuery": query.replace(" ", "+"),
                "page": page,
            }

            response = await self._get(self.SEARCH_URL, params=params)
            if not response:
                self.logger.error(
                    f"No response from Snapdeal on page {page}"
                )
                break

            soup = BeautifulSoup(response.text, "html.parser")

            cards = []
            for selector in self.SELECTORS["product_container"]:
                cards = soup.select(selector)
                if cards:
                    break

            if not cards:
                self.logger.warning(
                    f"No product cards found on Snapdeal page {page}"
                )
                break

            for card in cards:
                if len(products) >= max_results:
                    break
                product = self._parse_product_card(card)
                if product:
                    products.append(product)

            self.logger.info(
                f"[Snapdeal] Page {page}: scraped {len(products)} products"
            )
            page += 1

        return ScrapeResult(
            success=True,
            platform=self.PLATFORM_NAME,
            products=products,
        )

    async def get_product_details(
        self, product_url: str
    ) -> Optional[ScrapedProduct]:
        response = await self._get(product_url)
        if not response:
            return None

        soup = BeautifulSoup(response.text, "html.parser")

        try:
            name_el = soup.select_one("h1.pdp-e-i-head")
            name = self._clean_text(name_el.get_text()) if name_el else ""

            price_el = soup.select_one("span.payBlkBig")
            price = self._parse_price(
                price_el.get_text()
            ) if price_el else None

            if not name or not price:
                return None

            original_price_el = soup.select_one("span.pdpCutPrice")
            original_price = (
                self._parse_price(original_price_el.get_text())
                if original_price_el else None
            )

            rating_el = soup.select_one("div.filled-stars")
            rating = self._parse_rating_from_style(rating_el) if rating_el else None

            review_el = soup.select_one("span.reviewCount")
            review_count = (
                self._clean_review_count(review_el.get_text())
                if review_el else None
            )

            image_el = soup.select_one("img#mainImgId")
            image_url = image_el.get("src") if image_el else None

            stock_el = soup.select_one("span.out-of-stock")
            in_stock = stock_el is None

            description_el = soup.select_one("div.pdp-product-description-content")
            description = (
                self._clean_text(description_el.get_text())
                if description_el else None
            )

            return ScrapedProduct(
                platform=self.PLATFORM_NAME,
                name=name,
                price=price,
                original_price=original_price,
                product_url=product_url,
                image_url=image_url,
                rating=rating,
                review_count=review_count,
                description=description,
                in_stock=in_stock,
                currency="INR",
            )

        except Exception as e:
            self.logger.error(
                f"Failed to parse Snapdeal product details: {e}"
            )
            return None