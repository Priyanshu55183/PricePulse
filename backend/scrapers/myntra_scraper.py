from bs4 import BeautifulSoup
from typing import Optional
from backend.scrapers.base_scraper import BaseScraper, ScrapedProduct, ScrapeResult
import logging
import json
import re

logger = logging.getLogger(__name__)


class MyntraScraper(BaseScraper):
    PLATFORM_NAME = "myntra"
    BASE_URL = "https://www.myntra.com"
    REQUEST_DELAY = (2.0, 4.5)
    MAX_RETRIES = 3
    TIMEOUT = 30

    HEADERS = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/122.0.0.0 Safari/537.36"
        ),
        "Accept": "application/json, text/plain, */*",
        "Accept-Language": "en-IN,en;q=0.9",
        "Accept-Encoding": "gzip, deflate, br",
        "Origin": "https://www.myntra.com",
        "Referer": "https://www.myntra.com/",
        "Connection": "keep-alive",
        "x-myntraweb": "Yes",
        "x-location-context": "pincode=400001;source=IP",
    }

    SEARCH_API = "https://www.myntra.com/gateway/v2/search"

    SELECTORS = {
        "product_container": [
            "li.product-base",
            "div[class*='product-base']",
            "li[class*='product-base']",
        ],
        "product_name": [
            "h3.product-brand",
            "h4.product-product",
            "p.product-name",
        ],
        "price": [
            "span.product-discountedPrice",
            "div.product-price span",
            "span[class*='discounted']",
        ],
        "original_price": [
            "span.product-strike",
            "span[class*='strike']",
        ],
        "discount": [
            "span.product-discountPercentage",
            "span[class*='discount']",
        ],
        "rating": [
            "div.product-ratingsContainer span",
            "span[class*='rating']",
        ],
        "image": [
            "img.img-responsive",
            "picture img",
            "img[class*='product']",
        ],
        "product_link": [
            "a[class*='product-base']",
            "a[href*='/buy']",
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

    def _parse_api_product(self, item: dict) -> Optional[ScrapedProduct]:
        try:
            brand = item.get("brand", "")
            product_name = item.get("product", "")
            name = f"{brand} {product_name}".strip()
            if not name:
                return None

            price = item.get("price")
            if not price:
                return None
            price = float(price)

            product_id = str(item.get("productId", ""))
            slug = item.get("landingPageUrl", "")
            product_url = (
                f"{self.BASE_URL}/{slug}"
                if slug else
                f"{self.BASE_URL}/buy/{product_id}"
            )

            original_price = item.get("mrp")
            if original_price:
                original_price = float(original_price)

            images = item.get("images", [])
            image_url = None
            if images:
                src = images[0].get("src", "")
                image_url = (
                    f"https://assets.myntassets.com/{src}"
                    if src else None
                )

            rating = item.get("rating")
            if rating:
                rating = float(rating)

            review_count = item.get("ratingCount")
            if review_count:
                review_count = int(review_count)

            return ScrapedProduct(
                platform=self.PLATFORM_NAME,
                name=self._clean_text(name),
                price=price,
                original_price=original_price,
                product_url=product_url,
                image_url=image_url,
                rating=rating,
                review_count=review_count,
                brand=brand,
                platform_product_id=product_id,
                currency="INR",
                in_stock=True,
            )

        except Exception as e:
            self.logger.warning(f"Failed to parse Myntra API product: {e}")
            return None

    def _parse_product_card(self, card) -> Optional[ScrapedProduct]:
        try:
            brand_el = card.select_one("h3.product-brand")
            product_el = card.select_one("h4.product-product")

            brand = self._clean_text(brand_el.get_text()) if brand_el else ""
            product = self._clean_text(product_el.get_text()) if product_el else ""
            name = f"{brand} {product}".strip()
            if not name:
                return None

            price_el = self._find_element(card, "price")
            if not price_el:
                return None
            price = self._parse_price(price_el.get_text())
            if not price:
                return None

            link_el = card.select_one("a")
            if not link_el:
                return None
            href = link_el.get("href", "")
            product_url = (
                href if href.startswith("http")
                else f"{self.BASE_URL}/{href.lstrip('/')}"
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
            pid_match = re.search(r"/(\d+)/buy", product_url)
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
                brand=brand,
                platform_product_id=product_id,
                currency="INR",
                in_stock=True,
            )

        except Exception as e:
            self.logger.warning(f"Failed to parse Myntra product card: {e}")
            return None

    async def _search_via_api(
        self, query: str, max_results: int
    ) -> Optional[ScrapeResult]:
        try:
            params = {
                "rawQuery": query,
                "p": 1,
                "rows": max_results,
                "o": 0,
                "plaEnabled": False,
            }

            response = await self._get(self.SEARCH_API, params=params)
            if not response:
                return None

            data = response.json()
            items = (
                data.get("searchData", {})
                .get("results", {})
                .get("products", [])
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
            self.logger.warning(f"Myntra API search failed: {e}")
            return None

    async def _search_via_html(
        self, query: str, max_results: int
    ) -> ScrapeResult:
        url = f"{self.BASE_URL}/{query.replace(' ', '-')}"
        response = await self._get(url)
        if not response:
            return ScrapeResult(
                success=False,
                platform=self.PLATFORM_NAME,
                error="No response from Myntra"
            )

        soup = BeautifulSoup(response.text, "html.parser")

        script_tag = soup.find(
            "script", string=re.compile("__myx_search_data__")
        )
        if script_tag:
            try:
                match = re.search(
                    r"__myx_search_data__\s*=\s*({.*?});",
                    script_tag.string,
                    re.DOTALL
                )
                if match:
                    data = json.loads(match.group(1))
                    items = (
                        data.get("searchData", {})
                        .get("results", {})
                        .get("products", [])
                    )
                    products = []
                    for item in items[:max_results]:
                        product = self._parse_api_product(item)
                        if product:
                            products.append(product)

                    return ScrapeResult(
                        success=True,
                        platform=self.PLATFORM_NAME,
                        products=products,
                    )
            except (json.JSONDecodeError, AttributeError):
                pass

        products = []
        cards = []
        for selector in self.SELECTORS["product_container"]:
            cards = soup.select(selector)
            if cards:
                break

        for card in cards[:max_results]:
            product = self._parse_product_card(card)
            if product:
                products.append(product)

        return ScrapeResult(
            success=True,
            platform=self.PLATFORM_NAME,
            products=products,
        )

    async def search(self, query: str, max_results: int = 10) -> ScrapeResult:
        self.logger.info(f"[Myntra] Trying API search for '{query}'")
        result = await self._search_via_api(query, max_results)

        if result and result.success and result.products:
            self.logger.info(
                f"[Myntra] API returned {len(result.products)} products"
            )
            return result

        self.logger.info("[Myntra] Falling back to HTML scraping")
        return await self._search_via_html(query, max_results)

    async def get_product_details(
        self, product_url: str
    ) -> Optional[ScrapedProduct]:
        response = await self._get(product_url)
        if not response:
            return None

        soup = BeautifulSoup(response.text, "html.parser")

        try:
            scripts = soup.find_all(
                "script", {"type": "application/ld+json"}
            )
            for script in scripts:
                try:
                    data = json.loads(script.string)
                    if data.get("@type") == "Product":
                        name = data.get("name", "")
                        brand = data.get("brand", {}).get("name", "")
                        price = None
                        offers = data.get("offers", {})
                        if offers:
                            price = float(offers.get("price", 0))
                        image_url = data.get("image")
                        if isinstance(image_url, list):
                            image_url = image_url[0]
                        rating = None
                        rating_data = data.get("aggregateRating", {})
                        if rating_data:
                            rating = float(
                                rating_data.get("ratingValue", 0)
                            )
                        review_count = None
                        if rating_data:
                            review_count = int(
                                rating_data.get("reviewCount", 0)
                            )

                        if name and price:
                            return ScrapedProduct(
                                platform=self.PLATFORM_NAME,
                                name=self._clean_text(name),
                                price=price,
                                product_url=product_url,
                                image_url=image_url,
                                rating=rating,
                                review_count=review_count,
                                brand=brand,
                                currency="INR",
                                in_stock=True,
                            )
                except (json.JSONDecodeError, TypeError):
                    continue

        except Exception as e:
            self.logger.error(
                f"Failed to parse Myntra product details: {e}"
            )

        return None