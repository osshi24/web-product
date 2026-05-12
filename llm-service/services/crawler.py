import asyncio
import hashlib
import os
from typing import Optional


def _make_hash(content: str) -> str:
    return hashlib.sha256(content.strip().lower().encode()).hexdigest()


def _get_mock_reviews() -> list[dict]:
    raw = [
        # Positive reviews (18)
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
        {
            "content": "Mình mua lần 3 rồi, hiệu quả sáng da thực sự không ngờ. Bạn bè hỏi mình dùng gì liên tục.",
            "rating": 5,
            "date": "2024-02-25",
            "raw_url": "https://shopee.vn/product/mock/6",
            "source": "shopee",
        },
        {
            "content": "Dùng cho da dầu nhưng cũng phù hợp nha. Không gây bít lỗ chân lông, kiểm soát dầu tốt.",
            "rating": 4,
            "date": "2024-02-22",
            "raw_url": "https://shopee.vn/product/mock/7",
            "source": "shopee",
        },
        {
            "content": "Giá cả hợp lý so với chất lượng. Mình thấy nếp nhăn giảm rõ sau 3 tuần sử dụng đều đặn.",
            "rating": 5,
            "date": "2024-02-20",
            "raw_url": "https://shopee.vn/product/mock/8",
            "source": "shopee",
        },
        {
            "content": "Da mình trước bị khô rất khó chịu, dùng sản phẩm này 2 tuần là khỏi hẳn. Thấm nhanh và không béo.",
            "rating": 5,
            "date": "2024-02-18",
            "raw_url": "https://shopee.vn/product/mock/9",
            "source": "shopee",
        },
        {
            "content": "Mùi thơm nhẹ rất dễ chịu. Da mình sáng và ẩm hơn sau khi dùng. Sẽ tiếp tục ủng hộ.",
            "rating": 4,
            "date": "2024-02-15",
            "raw_url": "https://shopee.vn/product/mock/10",
            "source": "shopee",
        },
        {
            "content": "Hiệu quả làm sáng da rõ ràng sau 10 ngày. Vết thâm mờ đi nhiều, da đều màu hơn.",
            "rating": 5,
            "date": "2024-02-12",
            "raw_url": "https://shopee.vn/product/mock/11",
            "source": "shopee",
        },
        {
            "content": "Sản phẩm phù hợp da nhạy cảm của mình. Không kích ứng, không đỏ rát. Dưỡng ẩm cực tốt.",
            "rating": 5,
            "date": "2024-02-10",
            "raw_url": "https://shopee.vn/product/mock/12",
            "source": "shopee",
        },
        {
            "content": "Đã dùng được 1 tháng, da mình thay đổi thấy rõ. Tông da đều hơn, không còn khô như trước.",
            "rating": 4,
            "date": "2024-02-08",
            "raw_url": "https://shopee.vn/product/mock/13",
            "source": "shopee",
        },
        {
            "content": "Lần đầu dùng thấy ngay sự khác biệt. Da căng mượt và bóng khỏe, công dụng dưỡng sáng thực sự tốt.",
            "rating": 5,
            "date": "2024-02-05",
            "raw_url": "https://shopee.vn/product/mock/14",
            "source": "shopee",
        },
        {
            "content": "Mình rất hài lòng. Chất kem mịn dịu, không bít lỗ chân lông. Da mình sáng và ẩm suốt cả ngày.",
            "rating": 5,
            "date": "2024-02-03",
            "raw_url": "https://shopee.vn/product/mock/15",
            "source": "shopee",
        },
        {
            "content": "Tuyệt vời! Đây là sản phẩm dưỡng ẩm tốt nhất mình từng dùng. Thấm nhanh, không nhờn, hiệu quả rõ ràng.",
            "rating": 5,
            "date": "2024-01-30",
            "raw_url": "https://shopee.vn/product/mock/16",
            "source": "shopee",
        },
        {
            "content": "Mua về dùng thử thì thích ngay. Da ẩm và sáng sau vài ngày dùng. Sẽ mua thêm lần nữa.",
            "rating": 4,
            "date": "2024-01-28",
            "raw_url": "https://shopee.vn/product/mock/17",
            "source": "shopee",
        },
        {
            "content": "Sản phẩm giúp da mình trắng sáng đều màu sau 2 tuần. Không gây kích ứng, rất an toàn cho da nhạy cảm.",
            "rating": 5,
            "date": "2024-01-25",
            "raw_url": "https://shopee.vn/product/mock/18",
            "source": "shopee",
        },
        # Negative reviews (8)
        {
            "content": "Mình dùng 1 tuần bị nổi mụn nhiều hơn. Da nhờn bóng cả ngày, không phù hợp với da dầu.",
            "rating": 1,
            "date": "2024-03-11",
            "raw_url": "https://shopee.vn/product/mock/19",
            "source": "shopee",
        },
        {
            "content": "Sản phẩm bị kích ứng da mình, đỏ và ngứa sau vài lần dùng. Đã ngưng sử dụng.",
            "rating": 2,
            "date": "2024-03-07",
            "raw_url": "https://shopee.vn/product/mock/20",
            "source": "shopee",
        },
        {
            "content": "Mùi quá nồng, mình không chịu được. Hơn nữa sản phẩm không giúp da sáng như quảng cáo.",
            "rating": 1,
            "date": "2024-03-01",
            "raw_url": "https://shopee.vn/product/mock/21",
            "source": "shopee",
        },
        {
            "content": "Texture quá đặc, khó tán đều. Để lại cặn trắng trên da rất mất thẩm mỹ.",
            "rating": 2,
            "date": "2024-02-26",
            "raw_url": "https://shopee.vn/product/mock/22",
            "source": "shopee",
        },
        {
            "content": "Dùng 2 tuần không thấy tác dụng gì. Tiền mất tật mang, không nên mua.",
            "rating": 1,
            "date": "2024-02-19",
            "raw_url": "https://shopee.vn/product/mock/23",
            "source": "shopee",
        },
        {
            "content": "Sản phẩm gây ra tình trạng mụn ẩn cho mình. Da bị bí và không thở được.",
            "rating": 2,
            "date": "2024-02-13",
            "raw_url": "https://shopee.vn/product/mock/24",
            "source": "shopee",
        },
        {
            "content": "Hàng bị rò rỉ khi giao tới. Shop không hỗ trợ đổi trả. Chất lượng không như mô tả.",
            "rating": 1,
            "date": "2024-02-07",
            "raw_url": "https://shopee.vn/product/mock/25",
            "source": "shopee",
        },
        {
            "content": "Dùng xong da mình bị khô hơn trước. Không hợp da mình, dùng mà da căng và khó chịu.",
            "rating": 2,
            "date": "2024-01-31",
            "raw_url": "https://shopee.vn/product/mock/26",
            "source": "shopee",
        },
        # Neutral reviews (4)
        {
            "content": "Sản phẩm bình thường, không quá xuất sắc cũng không tệ. Giá hơi cao so với hiệu quả.",
            "rating": 3,
            "date": "2024-03-09",
            "raw_url": "https://shopee.vn/product/mock/27",
            "source": "shopee",
        },
        {
            "content": "Mình dùng được 2 tuần, da cũng không thay đổi nhiều. Tạm chấp nhận được.",
            "rating": 3,
            "date": "2024-02-24",
            "raw_url": "https://shopee.vn/product/mock/28",
            "source": "shopee",
        },
        {
            "content": "Chất lượng ổn, nhưng thời gian cho ra kết quả hơi lâu. Cần dùng đều đặn mới thấy.",
            "rating": 3,
            "date": "2024-02-17",
            "raw_url": "https://shopee.vn/product/mock/29",
            "source": "shopee",
        },
        {
            "content": "Sản phẩm có thể tốt với người khác nhưng với da mình thì không hợp lắm. Không có gì đặc biệt.",
            "rating": 3,
            "date": "2024-02-11",
            "raw_url": "https://shopee.vn/product/mock/30",
            "source": "shopee",
        },
    ]

    for review in raw:
        review["content_hash"] = _make_hash(review["content"])

    return raw


async def crawl_shopee(product_name: str, brand: str) -> list[dict]:
    """Crawl Shopee reviews for a given product.

    Returns a list of review dicts with keys:
      content, rating, date, raw_url, source, content_hash
    """
    mock_mode = os.getenv("MOCK_CRAWLER", "false").lower() in ("true", "1", "yes")

    if mock_mode:
        return _get_mock_reviews()

    return await _crawl_shopee_real(product_name, brand)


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
            search_url = (
                f"https://shopee.vn/search?keyword={query.replace(' ', '%20')}"
            )
            await page.goto(search_url, timeout=30000)
            await asyncio.sleep(1.5)

            # Click the first product result
            product_links = await page.query_selector_all(
                "a[data-sqe='link']"
            )
            if not product_links:
                product_links = await page.query_selector_all(
                    ".shopee-search-item-result__item a"
                )

            if not product_links:
                return reviews

            first_link = product_links[0]
            href = await first_link.get_attribute("href")
            if not href:
                return reviews

            product_url = (
                f"https://shopee.vn{href}" if href.startswith("/") else href
            )

            # Paginate through review pages (max 5)
            for page_num in range(1, 6):
                review_url = f"{product_url}#product-reviews"
                if page_num > 1:
                    review_url += f"?page={page_num}"

                await page.goto(review_url, timeout=30000)
                await asyncio.sleep(1.5)

                review_elements = await page.query_selector_all(
                    ".shopee-product-rating"
                )

                if not review_elements:
                    break

                for el in review_elements:
                    try:
                        content_el = await el.query_selector(
                            ".shopee-product-rating__content"
                        )
                        rating_el = await el.query_selector(
                            ".icon-Rating-Star--active"
                        )
                        date_el = await el.query_selector(
                            ".shopee-product-rating__time"
                        )

                        content = (
                            await content_el.inner_text() if content_el else ""
                        ).strip()
                        if not content:
                            continue

                        # Count active star icons for rating
                        stars = await el.query_selector_all(
                            ".icon-Rating-Star--active"
                        )
                        rating = len(stars) if stars else 3

                        date_text = (
                            await date_el.inner_text() if date_el else ""
                        ).strip()

                        review = {
                            "content": content,
                            "rating": min(max(rating, 1), 5),
                            "date": date_text or "2024-01-01",
                            "raw_url": product_url,
                            "source": "shopee",
                            "content_hash": _make_hash(content),
                        }
                        reviews.append(review)
                    except Exception:
                        continue

                if len(review_elements) < 6:
                    break

        except Exception:
            pass
        finally:
            await browser.close()

    return reviews
