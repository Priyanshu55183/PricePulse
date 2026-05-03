from bs4 import BeautifulSoup
from typing import Optional
from backend.scrapers.base_scraper import BaseScraper, ScrapedProduct, ScrapeResult
import logging

logger = logging.getLogger(__name__)


class FlipkartScraper(BaseScraper):
    PLATFORM_NAME = "flipkart"
    BASE_URL = "https://www.flipkart.com"
    REQUEST_DELAY = (2.0, 4.0)
    MAX_RETRIES = 3
    TIMEOUT = 30

    SEARCH_URL = "https://www.flipkart.com/search"

    SELECTORS = {
        "product_container": [
            "div[data-id]",
            "div._1AtVbE",
            "div._13oc-S",
        ],
        "product_name": [
            "div._4rR01T",
            "a.s1Q9rs",
            "div.IRpwTa",
            "a.IRpwTa",
        ],
        "price": [
            "div._30jeq3",
            "div._30jeq3._1_WHN1",
        ],
        "original_price": [
            "div._3I9_wc",
            "div._3I9_wc._27UcVY",
        ],
        "rating": [
            "div._3LWZlK",
            "span._2_R_DZ",
        ],
        "review_count": [
            "span._2_R_DZ span",
            "span._13vcmD",
        ],
        "image": [
            "img._396cs4",
            "img._2r_T1I",
            "img.q6DClP",
        ],
        "product_link": [
            "a._1fQZEK",
            "a.s1Q9rs",
            "a.IRpwTa",
            "a._2UzuFa",
        ],
    }

    def _find_element(self, container, selector_key: str) -> Optional[object]:
        for selector in self.SELECTORS[selector_key]:
            element = container.select_one(selector)
            if element:
                return element
        return None

    def _find_all_elements(self, container, selector_key: str) -> list:
        for selector in self.SELECTORS[selector_key]:
            elements = container.select(selector)
            if elements:
                return elements
        return []

    def _parse_price(self, price_str: str) -> Optional[float]:
        return self._clean_price(price_str)

    def _build_search_url(self, query: str, page: int = 1) -> dict:
        return {
            "q": query,
            "otracker": "search",
            "otracker1": "search",
            "marketplace": "FLIPKART",
            "page": page,
        }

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
                original_price = self._parse_price(original_price_el.get_text())

            rating = None
            rating_el = self._find_element(card, "rating")
            if rating_el:
                rating = self._clean_rating(rating_el.get_text())

            review_count = None
            review_el = self._find_element(card, "review_count")
            if review_el:
                review_count = self._clean_review_count(review_el.get_text())

            image_url = None
            image_el = self._find_element(card, "image")
            if image_el:
                image_url = image_el.get("src") or image_el.get("data-src")

            pid = None
            pid_attr = card.get("data-id")
            if pid_attr:
                pid = pid_attr

            return ScrapedProduct(
                platform=self.PLATFORM_NAME,
                name=name,
                price=price,
                original_price=original_price,
                product_url=product_url,
                image_url=image_url,
                rating=rating,
                review_count=review_count,
                platform_product_id=pid,
                currency="INR",
                in_stock=True,
            )

        except Exception as e:
            self.logger.warning(f"Failed to parse product card: {e}")
            return None

    async def search(self, query: str, max_results: int = 10) -> ScrapeResult:
        products = []
        page = 1
        max_pages = max(1, max_results // 10)

        while len(products) < max_results and page <= max_pages:
            params = self._build_search_url(query, page)
            response = await self._get(self.SEARCH_URL, params=params)

            if not response:
                self.logger.error(f"No response from Flipkart on page {page}")
                break

            soup = BeautifulSoup(response.text, "html.parser")

            cards = []
            for selector in self.SELECTORS["product_container"]:
                cards = soup.select(selector)
                if cards:
                    break

            if not cards:
                self.logger.warning(f"No product cards found on page {page}")
                break

            for card in cards:
                if len(products) >= max_results:
                    break
                product = self._parse_product_card(card)
                if product:
                    products.append(product)

            self.logger.info(
                f"[Flipkart] Page {page}: scraped {len(products)} products so far"
            )
            page += 1

        return ScrapeResult(
            success=True,
            platform=self.PLATFORM_NAME,
            products=products,
        )

    async def get_product_details(self, product_url: str) -> Optional[ScrapedProduct]:
        response = await self._get(product_url)
        if not response:
            return None

        soup = BeautifulSoup(response.text, "html.parser")

        try:
            name_el = soup.select_one("span.B_NuCI")
            name = self._clean_text(name_el.get_text()) if name_el else ""

            price_el = soup.select_one("div._30jeq3._16Jk6d")
            price = self._parse_price(price_el.get_text()) if price_el else None

            if not name or not price:
                return None

            original_price_el = soup.select_one("div._3I9_wc._27UcVY")
            original_price = (
                self._parse_price(original_price_el.get_text())
                if original_price_el else None
            )

            rating_el = soup.select_one("div._3LWZlK")
            rating = self._clean_rating(rating_el.get_text()) if rating_el else None

            review_el = soup.select_one("span._2_R_DZ span")
            review_count = (
                self._clean_review_count(review_el.get_text())
                if review_el else None
            )

            image_el = soup.select_one("img._396cs4")
            image_url = image_el.get("src") if image_el else None

            stock_el = soup.select_one("div._16FRp0")
            in_stock = stock_el is None

            description_el = soup.select_one("div._1AN87F")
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
            self.logger.error(f"Failed to parse product details: {e}")
            return None