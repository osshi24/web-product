import asyncio
import hashlib
import os

from .crawler_api import crawl_product_by_url, crawl_products_by_name


def _make_hash(content: str) -> str:
    return hashlib.sha256(content.strip().lower().encode()).hexdigest()


def _get_mock_reviews() -> list[dict]:
    raw = [
        {
            "content": "Dùng 2 tuần da mình sáng hơn rõ rệt, không bị kích ứng. Mùi dễ chịu, thấm nhanh.",
            "rating": 5,
            "date": "2024-03-10",
            "raw_url": "https://shopee.vn/product/mock/1",
            "source": "shopee",
        },
        {
            "content": "Sản phẩm này thật sự tuyệt vời! Da mình ẩm mượt cả ngày, không cần thoa thêm gì nữa.",
            "rating": 5,
            "date": "2024-03-08",
            "raw_url": "https://shopee.vn/product/mock/2",
            "source": "shopee",
        },
        {
            "content": "Mình đã thử nhiều loại dưỡng ẩm nhưng cái này hiệu quả nhất. Da căng mọng và sáng bóng.",
            "rating": 5,
            "date": "2024-03-05",
            "raw_url": "https://shopee.vn/product/mock/3",
            "source": "shopee",
        },
        {
            "content": "Hàng chính hãng, đóng gói cẩn thận. Dùng thấy da mịn màng hơn sau 1 tuần.",
            "rating": 4,
            "date": "2024-03-02",
            "raw_url": "https://shopee.vn/product/mock/4",
            "source": "shopee",
        },
        {
            "content": "Texture nhẹ, thấm nhanh không nhờn rít. Công dụng dưỡng ẩm rất tốt, da mình cải thiện rõ.",
            "rating": 5,
            "date": "2024-02-28",
            "raw_url": "https://shopee.vn/product/mock/5",
            "source": "shopee",
        },
    ]

    for review in raw:
        review["content_hash"] = _make_hash(review["content"])
        review["rating_id"] = review["content_hash"]
        review["ratingId"] = review["content_hash"]

    return raw


async def crawl_shopee(product_name: str, brand: str) -> list[dict]:
    """Compatibility wrapper for the old analysis pipeline.

    When CRAWL_MODE=api, it uses the API crawler and returns reviews from the first
    matched product. When CRAWL_MODE=playwright, it falls back to DOM scraping.
    """
    mock_mode = os.getenv("MOCK_CRAWLER", "false").lower() in ("true", "1", "yes")
    if mock_mode:
        return _get_mock_reviews()

    mode = os.getenv("CRAWL_MODE", "api").lower()
    sleep_min = float(os.getenv("RANDOM_SLEEP_MIN_SECONDS", "2"))
    sleep_max = float(os.getenv("RANDOM_SLEEP_MAX_SECONDS", "5"))
    max_reviews = int(os.getenv("MAX_REVIEWS", "500"))
    top_n = int(os.getenv("SEARCH_TOP_N", "1"))

    if mode == "api":
        crawled = await crawl_products_by_name(
            product_name=product_name,
            brand=brand,
            top_n=top_n,
            max_reviews_per_product=max_reviews,
            sleep_min=sleep_min,
            sleep_max=sleep_max,
        )
        if not crawled:
            return []
        return crawled[0]["ratings"]

    return await _crawl_shopee_real(product_name, brand)


async def crawl_shopee_by_url(product_url: str) -> dict:
    mock_mode = os.getenv("MOCK_CRAWLER", "false").lower() in ("true", "1", "yes")
    if mock_mode:
        return {"product": {}, "ratings": _get_mock_reviews()}

    sleep_min = float(os.getenv("RANDOM_SLEEP_MIN_SECONDS", "2"))
    sleep_max = float(os.getenv("RANDOM_SLEEP_MAX_SECONDS", "5"))
    max_reviews = int(os.getenv("MAX_REVIEWS", "500"))

    mode = os.getenv("CRAWL_MODE", "api").lower()
    if mode == "api":
        return await crawl_product_by_url(
            product_url=product_url,
            max_reviews_per_product=max_reviews,
            sleep_min=sleep_min,
            sleep_max=sleep_max,
        )

    return await crawl_product_by_url(
        product_url=product_url,
        max_reviews_per_product=max_reviews,
        sleep_min=sleep_min,
        sleep_max=sleep_max,
    )


async def _crawl_shopee_real(product_name: str, brand: str) -> list[dict]:
    from playwright.async_api import async_playwright

    query = f"{brand} {product_name}".strip()
    reviews: list[dict] = []

    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True)
        context = await browser.new_context(
            user_agent=(
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/120.0.0.0 Safari/537.36"
            )
        )
        page = await context.new_page()

        try:
            search_url = f"https://shopee.vn/search?keyword={query.replace(' ', '%20')}"
            await page.goto(search_url, timeout=30000)
            await asyncio.sleep(1.5)

            product_links = await page.query_selector_all("a[data-sqe='link']")
            if not product_links:
                product_links = await page.query_selector_all(
                    ".shopee-search-item-result__item a"
                )

            if not product_links:
                return reviews

            href = await product_links[0].get_attribute("href")
            if not href:
                return reviews

            product_url = href if href.startswith("http") else f"https://shopee.vn{href}"

            for page_num in range(1, 6):
                review_url = f"{product_url}#product-reviews"
                if page_num > 1:
                    review_url += f"?page={page_num}"

                await page.goto(review_url, timeout=30000)
                await asyncio.sleep(1.5)

                review_elements = await page.query_selector_all(".shopee-product-rating")
                if not review_elements:
                    break

                for el in review_elements:
                    try:
                        content_el = await el.query_selector(".shopee-product-rating__content")
                        date_el = await el.query_selector(".shopee-product-rating__time")

                        content = (await content_el.inner_text() if content_el else "").strip()
                        if not content:
                            continue

                        stars = await el.query_selector_all(".icon-Rating-Star--active")
                        rating = len(stars) if stars else 3
                        date_text = (await date_el.inner_text() if date_el else "").strip()

                        reviews.append(
                            {
                                "content": content,
                                "rating": min(max(rating, 1), 5),
                                "date": date_text or "2024-01-01",
                                "raw_url": product_url,
                                "source": "shopee",
                                "content_hash": _make_hash(content),
                                "rating_id": _make_hash(content),
                                "ratingId": _make_hash(content),
                            }
                        )
                    except Exception:
                        continue

                if len(review_elements) < 6:
                    break

        except Exception:
            pass
        finally:
            await browser.close()

    return reviews
