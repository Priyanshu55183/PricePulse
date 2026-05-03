from bs4 import BeautifulSoup
from typing import Optional
from urllib.parse import urlencode, quote_plus
from backend.scrapers.base_scraper import BaseScraper, ScrapedProduct, ScrapeResult
from backend.config import settings
import logging
import re

logger = logging.getLogger(__name__)


class AmazonScraper(BaseScraper):
    PLATFORM_NAME = "amazon"
    BASE_URL = "https://www.amazon.in"
    REQUEST_DELAY = (2.5, 5.0)
    MAX_RETRIES = 3
    TIMEOUT = 30

    SEARCH_URL = "https://www.amazon.in/s"

    HEADERS = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/122.0.0.0 Safari/537.36"
        ),
        "Accept": (
            "text/html,application/xhtml+xml,application/xml;"
            "q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8"
        ),
        "Accept-Language": "en-IN,en;q=0.9",
        "Accept-Encoding": "gzip, deflate, br",
        "Cache-Control": "max-age=0",
        "Connection": "keep-alive",
        "Upgrade-Insecure-Requests": "1",
        "Sec-Fetch-Dest": "document",
        "Sec-Fetch-Mode": "navigate",
        "Sec-Fetch-Site": "none",
        "Sec-Fetch-User": "?1",
    }

    SELECTORS = {
        "product_container": [
            "div[data-component-type='s-search-result']",
            "div.s-result-item[data-asin]",
        ],
        "product_name": [
            "span.a-size-medium.a-color-base.a-text-normal",
            "span.a-size-base-plus.a-color-base.a-text-normal",
            "span.a-size-large.a-color-base.a-text-normal",
            "h2 span.a-text-normal",
            "h2 a span",
        ],
        "price_whole": [
            "span.a-price-whole",
        ],
        "price_fraction": [
            "span.a-price-fraction",
        ],
        "original_price": [
            "span.a-price.a-text-price span.a-offscreen",
            "span[data-a-strike='true'] span.a-offscreen",
        ],
        "rating": [
            "span.a-icon-alt",
            "i.a-icon-star span.a-icon-alt",
        ],
        "review_count": [
            "span.a-size-base.s-underline-text",
            "a.a-link-normal span.a-size-base",
        ],
        "image": [
            "img.s-image",
            "img.a-dynamic-image",
        ],
        "product_link": [
            "a.a-link-normal.s-underline-text.s-underline-link-text.s-link-style.a-text-normal",
            "h2 a.a-link-normal",
            "a.a-link-normal[href*='/dp/']",
        ],
        "asin": [
            "data-asin",
        ],
        "sponsored": [
            "span.a-color-secondary",
        ]
    }

    def _parse_price(self, price_str: str) -> Optional[float]:
        return self._clean_price(price_str)

    def _extract_asin(self, url: str) -> Optional[str]:
        patterns = [
            r"/dp/([A-Z0-9]{10})",
            r"/gp/product/([A-Z0-9]{10})",
            r"asin=([A-Z0-9]{10})",
        ]
        for pattern in patterns:
            match = re.search(pattern, url)
            if match:
                return match.group(1)
        return None

    def _build_affiliate_url(self, asin: str) -> Optional[str]:
        if not settings.AMAZON_PARTNER_TAG or not asin:
            return None
        return (
            f"https://www.amazon.in/dp/{asin}"
            f"?tag={settings.AMAZON_PARTNER_TAG}"
        )

    def _is_sponsored(self, card) -> bool:
        for el in card.select("span.a-color-secondary"):
            if "sponsored" in el.get_text().lower():
                return True
        return False

    def _find_element(self, container, selector_key: str) -> Optional[object]:
        for selector in self.SELECTORS[selector_key]:
            element = container.select_one(selector)
            if element:
                return element
        return None

    def _parse_amazon_price(self, card) -> Optional[float]:
        try:
            whole_el = card.select_one("span.a-price-whole")
            fraction_el = card.select_one("span.a-price-fraction")

            if whole_el:
                whole = whole_el.get_text().replace(",", "").replace(".", "").strip()
                fraction = fraction_el.get_text().strip() if fraction_el else "00"
                return float(f"{whole}.{fraction}")

            offscreen_el = card.select_one("span.a-price span.a-offscreen")
            if offscreen_el:
                return self._clean_price(offscreen_el.get_text())

        except (ValueError, AttributeError) as e:
            self.logger.warning(f"Price parse error: {e}")
        return None

    def _parse_product_card(self, card) -> Optional[ScrapedProduct]:
        try:
            asin = card.get("data-asin", "").strip()
            if not asin:
                return None

            if self._is_sponsored(card):
                self.logger.debug(f"Skipping sponsored product {asin}")
                return None

            name_el = self._find_element(card, "product_name")
            if not name_el:
                return None
            name = self._clean_text(name_el.get_text())
            if not name:
                return None

            price = self._parse_amazon_price(card)
            if not price:
                return None

            link_el = self._find_element(card, "product_link")
            if not link_el:
                return None
            href = link_el.get("href", "")
            product_url = (
                href if href.startswith("http")
                else f"{self.BASE_URL}{href}"
            )
            product_url = product_url.split("?")[0]

            original_price = None
            original_price_el = self._find_element(card, "original_price")
            if original_price_el:
                original_price = self._clean_price(
                    original_price_el.get_text()
                )

            rating = None
            rating_el = self._find_element(card, "rating")
            if rating_el:
                rating_text = rating_el.get_text()
                rating = self._clean_rating(rating_text.split(" out")[0])

            review_count = None
            review_el = self._find_element(card, "review_count")
            if review_el:
                review_count = self._clean_review_count(review_el.get_text())

            image_url = None
            image_el = self._find_element(card, "image")
            if image_el:
                image_url = (
                    image_el.get("src") or
                    image_el.get("data-src") or
                    image_el.get("data-lazy-src")
                )

            affiliate_url = self._build_affiliate_url(asin)

            return ScrapedProduct(
                platform=self.PLATFORM_NAME,
                name=name,
                price=price,
                original_price=original_price,
                product_url=product_url,
                affiliate_url=affiliate_url,
                image_url=image_url,
                rating=rating,
                review_count=review_count,
                platform_product_id=asin,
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
            params = {
                "k": query,
                "i": "electronics",
                "ref": "nb_sb_noss",
                "page": page,
            }

            response = await self._get(self.SEARCH_URL, params=params)

            if not response:
                self.logger.error(f"No response from Amazon on page {page}")
                break

            if "captcha" in response.text.lower():
                self.logger.error("Amazon CAPTCHA detected. Stopping scrape.")
                return ScrapeResult(
                    success=False,
                    platform=self.PLATFORM_NAME,
                    products=products,
                    error="CAPTCHA detected"
                )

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
                f"[Amazon] Page {page}: scraped {len(products)} products so far"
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

        if "captcha" in response.text.lower():
            self.logger.error("Amazon CAPTCHA detected on product page.")
            return None

        soup = BeautifulSoup(response.text, "html.parser")

        try:
            name_el = soup.select_one("span#productTitle")
            name = self._clean_text(name_el.get_text()) if name_el else ""

            price_el = soup.select_one("span.a-price-whole")
            price = self._parse_price(
                price_el.get_text().replace(",", "")
            ) if price_el else None

            if not name or not price:
                return None

            original_price_el = soup.select_one(
                "span.a-price.a-text-price span.a-offscreen"
            )
            original_price = (
                self._clean_price(original_price_el.get_text())
                if original_price_el else None
            )

            rating_el = soup.select_one("span#acrPopover span.a-icon-alt")
            rating = None
            if rating_el:
                rating = self._clean_rating(
                    rating_el.get_text().split(" out")[0]
                )

            review_el = soup.select_one("span#acrCustomerReviewText")
            review_count = (
                self._clean_review_count(review_el.get_text())
                if review_el else None
            )

            image_el = soup.select_one("img#landingImage")
            image_url = image_el.get("src") if image_el else None

            stock_el = soup.select_one("div#availability span")
            in_stock = True
            if stock_el:
                stock_text = stock_el.get_text().lower()
                in_stock = "in stock" in stock_text

            description_el = soup.select_one("div#productDescription p")
            description = (
                self._clean_text(description_el.get_text())
                if description_el else None
            )

            brand_el = soup.select_one("a#bylineInfo")
            brand = (
                self._clean_text(
                    brand_el.get_text().replace("Brand:", "").replace("Visit the", "").replace("Store", "")
                ) if brand_el else None
            )

            asin = self._extract_asin(product_url)
            affiliate_url = self._build_affiliate_url(asin) if asin else None

            return ScrapedProduct(
                platform=self.PLATFORM_NAME,
                name=name,
                price=price,
                original_price=original_price,
                product_url=product_url,
                affiliate_url=affiliate_url,
                image_url=image_url,
                rating=rating,
                review_count=review_count,
                description=description,
                brand=brand,
                platform_product_id=asin,
                in_stock=in_stock,
                currency="INR",
            )

        except Exception as e:
            self.logger.error(f"Failed to parse product details: {e}")
            return None