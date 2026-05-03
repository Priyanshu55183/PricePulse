from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Optional
from datetime import datetime
import httpx
import logging
import asyncio
import random

logger = logging.getLogger(__name__)


@dataclass
class ScrapedProduct:
    platform: str
    name: str
    price: float
    product_url: str

    original_price: Optional[float] = None
    discount_percent: Optional[float] = None
    image_url: Optional[str] = None
    platform_product_id: Optional[str] = None
    affiliate_url: Optional[str] = None
    brand: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    rating: Optional[float] = None
    review_count: Optional[int] = None
    in_stock: bool = True
    currency: str = "INR"
    scraped_at: datetime = field(default_factory=datetime.utcnow)

    def __post_init__(self):
        if self.original_price and self.original_price > self.price:
            self.discount_percent = round(
                ((self.original_price - self.price) / self.original_price) * 100, 2
            )


@dataclass
class ScrapeResult:
    success: bool
    platform: str
    products: list[ScrapedProduct] = field(default_factory=list)
    error: Optional[str] = None
    duration_seconds: Optional[float] = None
    total_found: int = 0

    def __post_init__(self):
        self.total_found = len(self.products)


class BaseScraper(ABC):
    PLATFORM_NAME: str = ""
    BASE_URL: str = ""
    REQUEST_DELAY: tuple = (1.5, 3.5)
    MAX_RETRIES: int = 3
    TIMEOUT: int = 30

    HEADERS = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/122.0.0.0 Safari/537.36"
        ),
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-IN,en;q=0.9,hi;q=0.8",
        "Accept-Encoding": "gzip, deflate, br",
        "DNT": "1",
        "Connection": "keep-alive",
        "Upgrade-Insecure-Requests": "1",
    }

    def __init__(self):
        self.logger = logging.getLogger(self.__class__.__name__)
        self._client: Optional[httpx.AsyncClient] = None

    async def __aenter__(self):
        self._client = httpx.AsyncClient(
            headers=self.HEADERS,
            timeout=self.TIMEOUT,
            follow_redirects=True,
            verify=False
        )
        return self

    async def __aexit__(self, *args):
        if self._client:
            await self._client.aclose()

    async def _delay(self):
        delay = random.uniform(*self.REQUEST_DELAY)
        self.logger.debug(f"Waiting {delay:.2f}s before next request...")
        await asyncio.sleep(delay)

    async def _get(self, url: str, params: dict = None) -> Optional[httpx.Response]:
        for attempt in range(1, self.MAX_RETRIES + 1):
            try:
                await self._delay()
                response = await self._client.get(url, params=params)

                if response.status_code == 200:
                    return response
                elif response.status_code == 429:
                    wait = 5 * attempt
                    self.logger.warning(f"Rate limited. Waiting {wait}s...")
                    await asyncio.sleep(wait)
                elif response.status_code == 403:
                    self.logger.error(f"Access forbidden on {url}. Blocked by site.")
                    return None
                else:
                    self.logger.warning(
                        f"Attempt {attempt} got status {response.status_code} for {url}"
                    )

            except httpx.TimeoutException:
                self.logger.warning(f"Attempt {attempt} timed out for {url}")
                await asyncio.sleep(2 * attempt)
            except httpx.RequestError as e:
                self.logger.error(f"Request error on attempt {attempt}: {e}")
                await asyncio.sleep(2 * attempt)

        self.logger.error(f"All {self.MAX_RETRIES} attempts failed for {url}")
        return None

    @abstractmethod
    async def search(self, query: str, max_results: int = 10) -> ScrapeResult:
        pass

    @abstractmethod
    async def get_product_details(self, product_url: str) -> Optional[ScrapedProduct]:
        pass

    @abstractmethod
    def _parse_price(self, price_str: str) -> Optional[float]:
        pass

    def _clean_price(self, price_str: str) -> Optional[float]:
        if not price_str:
            return None
        try:
            cleaned = (
                price_str
                .replace("₹", "")
                .replace(",", "")
                .replace(" ", "")
                .replace("\xa0", "")
                .strip()
            )
            return float(cleaned)
        except (ValueError, AttributeError):
            self.logger.warning(f"Could not parse price: {price_str}")
            return None

    def _clean_text(self, text: str) -> str:
        if not text:
            return ""
        return " ".join(text.split()).strip()

    def _clean_rating(self, rating_str: str) -> Optional[float]:
        if not rating_str:
            return None
        try:
            cleaned = rating_str.strip().split()[0]
            rating = float(cleaned)
            return rating if 0 <= rating <= 5 else None
        except (ValueError, AttributeError, IndexError):
            return None

    def _clean_review_count(self, review_str: str) -> Optional[int]:
        if not review_str:
            return None
        try:
            cleaned = (
                review_str
                .replace(",", "")
                .replace("(", "")
                .replace(")", "")
                .replace("ratings", "")
                .replace("reviews", "")
                .strip()
                .split()[0]
            )
            return int(cleaned)
        except (ValueError, AttributeError, IndexError):
            return None

    async def run_search(self, query: str, max_results: int = 10) -> ScrapeResult:
        start_time = datetime.utcnow()
        self.logger.info(f"[{self.PLATFORM_NAME}] Searching: '{query}'")

        try:
            async with self:
                result = await self.search(query, max_results)
                duration = (datetime.utcnow() - start_time).total_seconds()
                result.duration_seconds = duration
                self.logger.info(
                    f"[{self.PLATFORM_NAME}] Found {result.total_found} products in {duration:.2f}s"
                )
                return result

        except Exception as e:
            duration = (datetime.utcnow() - start_time).total_seconds()
            self.logger.error(f"[{self.PLATFORM_NAME}] Scrape failed: {e}")
            return ScrapeResult(
                success=False,
                platform=self.PLATFORM_NAME,
                error=str(e),
                duration_seconds=duration
            )