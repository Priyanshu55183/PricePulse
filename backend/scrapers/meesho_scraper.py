from bs4 import BeautifulSoup
from typing import Optional
from backend.scrapers.base_scraper import BaseScraper, ScrapedProduct, ScrapeResult
import logging
import json
import re

logger = logging.getLogger(__name__)


class MeeshoScraper(BaseScraper):
    PLATFORM_NAME = "meesho"
    BASE_URL = "https://www.meesho.com"
    REQUEST_DELAY = (2.0, 4.0)
    MAX_RETRIES = 3
    TIMEOUT = 30

    SEARCH_URL = "https://www.meesho.com/api/v1/products/search"

    HEADERS = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/122.0.0.0 Safari/537.36"
        ),
        "Accept": "application/json, text/plain, */*",
        "Accept-Language": "en-IN,en;q=0.9",
        "Accept-Encoding": "gzip, deflate, br",
        "Origin": "https://www.meesho.com",
        "Referer": "https://www.meesho.com/",
        "Connection": "keep-alive",
        "x-meesho-client": "meesho-web",
    }

    SELECTORS = {
        "product_container": [
            "div[class*='ProductList__GridCol']",
            "div[class*='NewProductCardstyled']",
            "div[data-testid='product-container']",
        ],
        "product_name": [
            "p[class*='NewProductCard__primary-name']",
            "p[class*='ProductCard__primary-name']",
            "span[class*='product-title']",
        ],
        "price": [
            "h5[class*='NewProductCard__price']",
            "span[class*='product-price']",
            "h5[class*='price']",
        ],
        "original_price": [
            "p[class*='NewProductCard__strikethrough-price']",
            "span[class*='strikethrough']",
        ],
        "rating": [
            "span[class*='rating-count']",
            "div[class*='RatingsAndReviews'] span",
        ],
        "image": [
            "img[class*='NewProductCard__image']",
            "img[class*='ProductCard__image']",
            "img[class*='sc-']",
        ],
        "product_link": [
            "a[class*='NewProductCard']",
            "a[href*='/product']",
            "a[class*='ProductCard']",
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
                rating = self._clean_rating(rating_el.get_text())

            image_url = None
            image_el = self._find_element(card, "image")
            if image_el:
                image_url = (
                    image_el.get("src") or
                    image_el.get("data-src")
                )

            product_id = None
            pid_match = re.search(r"/product/([^/?]+)", product_url)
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
                platform_product_id=product_id,
                currency="INR",
                in_stock=True,
            )

        except Exception as e:
            self.logger.warning(f"Failed to parse Meesho product card: {e}")
            return None

    def _parse_api_product(self, item: dict) -> Optional[ScrapedProduct]:
        try:
            name = item.get("name") or item.get("product_name", "")
            if not name:
                return None

            price = None
            price_data = item.get("min_price") or item.get("price")
            if price_data:
                price = float(str(price_data).replace(",", ""))
            if not price:
                return None

            product_id = str(item.get("id") or item.get("product_id", ""))
            product_url = f"{self.BASE_URL}/product/{product_id}"

            original_price = None
            mrp = item.get("mrp") or item.get("max_price")
            if mrp:
                original_price = float(str(mrp).replace(",", ""))

            images = item.get("images", [])
            image_url = images[0].get("url") if images else None

            rating = item.get("ratings_count") or item.get("average_rating")
            if rating:
                rating = float(rating)

            return ScrapedProduct(
                platform=self.PLATFORM_NAME,
                name=self._clean_text(name),
                price=price,
                original_price=original_price,
                product_url=product_url,
                image_url=image_url,
                rating=rating,
                platform_product_id=product_id,
                currency="INR",
                in_stock=True,
            )

        except Exception as e:
            self.logger.warning(f"Failed to parse Meesho API product: {e}")
            return None

    async def _search_via_api(
        self, query: str, max_results: int
    ) -> Optional[ScrapeResult]:
        try:
            payload = {
                "query": query,
                "page_no": 1,
                "page_size": max_results,
                "filters": {},
                "sort": "price_asc",
            }

            response = await self._client.post(
                self.SEARCH_URL,
                json=payload,
            )

            if response.status_code != 200:
                return None

            data = response.json()
            items = (
                data.get("products") or
                data.get("data", {}).get("products") or
                []
            )

            products = []
            for item in items:
                product = self._parse_api_product(item)
                if product:
                    products.append(product)

            return ScrapeResult(
                success=True,
                platform=self.PLATFORM_NAME,
                products=products,
            )

        except Exception as e:
            self.logger.warning(f"Meesho API search failed: {e}")
            return None

    async def _search_via_html(
        self, query: str, max_results: int
    ) -> ScrapeResult:
        products = []
        params = {"q": query}
        url = f"{self.BASE_URL}/search"

        response = await self._get(url, params=params)
        if not response:
            return ScrapeResult(
                success=False,
                platform=self.PLATFORM_NAME,
                error="No response from Meesho"
            )

        soup = BeautifulSoup(response.text, "html.parser")

        cards = []
        for selector in self.SELECTORS["product_container"]:
            cards = soup.select(selector)
            if cards:
                break

        for card in cards:
            if len(products) >= max_results:
                break
            product = self._parse_product_card(card)
            if product:
                products.append(product)

        return ScrapeResult(
            success=True,
            platform=self.PLATFORM_NAME,
            products=products,
        )

    async def search(self, query: str, max_results: int = 10) -> ScrapeResult:
        self.logger.info(f"[Meesho] Trying API search for '{query}'")
        result = await self._search_via_api(query, max_results)

        if result and result.success and result.products:
            self.logger.info(
                f"[Meesho] API returned {len(result.products)} products"
            )
            return result

        self.logger.info("[Meesho] Falling back to HTML scraping")
        return await self._search_via_html(query, max_results)

    async def get_product_details(
        self, product_url: str
    ) -> Optional[ScrapedProduct]:
        response = await self._get(product_url)
        if not response:
            return None

        soup = BeautifulSoup(response.text, "html.parser")

        try:
            scripts = soup.find_all("script", {"type": "application/ld+json"})
            for script in scripts:
                try:
                    data = json.loads(script.string)
                    if data.get("@type") == "Product":
                        name = data.get("name", "")
                        price = None
                        offers = data.get("offers", {})
                        if offers:
                            price = float(offers.get("price", 0))
                        image_url = data.get("image", [None])[0] if isinstance(
                            data.get("image"), list
                        ) else data.get("image")
                        rating = None
                        rating_data = data.get("aggregateRating", {})
                        if rating_data:
                            rating = float(
                                rating_data.get("ratingValue", 0)
                            )

                        if name and price:
                            return ScrapedProduct(
                                platform=self.PLATFORM_NAME,
                                name=self._clean_text(name),
                                price=price,
                                product_url=product_url,
                                image_url=image_url,
                                rating=rating,
                                currency="INR",
                                in_stock=True,
                            )
                except (json.JSONDecodeError, TypeError):
                    continue

        except Exception as e:
            self.logger.error(f"Failed to parse Meesho product details: {e}")

        return None