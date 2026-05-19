Mục tiêu
- Mô tả cách crawler của `llm-service` lấy dữ liệu từ Shopee bằng 3 API chính và luồng xử lý trong pipeline.

APIs Shopee dùng trong dự án (tập hợp từ `docs-api/`)
1) Search: `https://shopee.vn/api/v4/search/search_items` — dùng để tìm item (trả về `itemid`, `shopid`, `model` và metadata).
2) Product detail: `https://shopee.vn/api/v4/pdp/get_pc` — chi tiết sản phẩm (title, images, attributes, `item_id`, `shop_id`, `brand`, `item_rating`, `rich_text_description`, ...).
3) Ratings / Reviews: `https://shopee.vn/api/v2/item/get_ratings` — danh sách review/bình luận, ảnh/video, rating, thời gian, reply.

Tổng quan luồng crawler (mapping tới `llm-service`)
1. Nhận yêu cầu crawl từ `routers/analyze.py`.
2. Có 2 pipeline mới:
  - `POST /crawl/search` → nhập tên sản phẩm, gọi search API, lấy top N sản phẩm, lấy detail, lưu product, rồi gọi rating cho từng product.
  - `POST /crawl/link` → nhập link Shopee, parse `item_id/shop_id`, gọi detail, lưu product, rồi gọi rating.
3. Dedupe rating theo cặp `product_id + rating_id`.
4. `run_pipeline` cũ vẫn tồn tại cho flow LLM analysis:
  - `routers/analyze.run_pipeline` gọi `services.crawler.crawl_shopee(product_name, brand)`.
  - Khi `CRAWL_MODE=api`, wrapper này sẽ lấy reviews từ API crawler cho sản phẩm đầu tiên.
  - Sau đó chèn review vào DB và gọi `services.llm.analyze_reviews`.

Tại sao dùng Playwright thay vì gọi trực tiếp các API Shopee?
- Các API công khai (v4, v2) yêu cầu nhiều header, cookie, và mã bảo vệ (x-sap-sec/x-sap-ri, csrf-token). Việc tái tạo chính xác có thể bị chặn hoặc phức tạp.
- Playwright mô phỏng trình duyệt đầy đủ (CSRF, cookie, JS) và ổn định hơn khi Shopee thay đổi xác thực API.
- Đồng thời Playwright cho phép scrap DOM (rich_text_description, template tags, review DOM) khi API không trả đủ thông tin.

Gợi ý tối ưu (khi muốn dùng API trực tiếp)
- Nếu cần hiệu năng cao, có thể dùng endpoints v4/v2 trực tiếp nhưng cần thu thập cookie/headers hợp lệ từ một session thật (thực hiện bằng Playwright một lần để lấy token, rồi dùng HTTP requests).
- Cẩn thận với giới hạn rate; áp dụng rate limit (ví dụ: 1 request/1.5s per source) và retry/backoff.

Chi tiết kỹ thuật
- API crawler mới nằm ở `services/crawler_api.py`.
- Flow pipeline 1:
  1. `search_items` theo `product_name + brand`.
  2. Chọn top N sản phẩm đầu tiên, dedupe theo `item_id + shop_id`.
  3. Với mỗi sản phẩm, gọi `pdp/get_pc` để lấy detail.
  4. Gọi `item/get_ratings` để lấy tất cả rating, lưu rating với khóa `product_id + rating_id`.
- Flow pipeline 2:
  1. Nhận link Shopee.
  2. Parse `item_id/shop_id` từ URL.
  3. Gọi `pdp/get_pc`.
  4. Gọi `item/get_ratings`.
- Throttling: random sleep trong khoảng `RANDOM_SLEEP_MIN_SECONDS` đến `RANDOM_SLEEP_MAX_SECONDS` giữa các API calls để giảm nguy cơ bị limit.
- Fallback: nếu API mode không ổn định, `crawl_shopee` vẫn có DOM scraping bằng Playwright như phương án dự phòng.

Mapping database fields (hiện dùng trong `routers/analyze.py`)
- Review document (Mongo):
  - `productId` : string (ObjectId của product)
  - `source` : 'shopee'
  - `content` : text
  - `contentHash` : dedup hash
  - `date` : string
  - `rating` : int
  - `rawUrl` : string
  - `sentiment`, `keywords`, `relevantBenefits` : được gán sau khi phân tích

Tối ưu và các lưu ý triển khai
- Dedup product: theo `shop_id + item_id`.
- Dedup rating: theo `product_id + rating_id`.
- Locale/time: Shopee trả `ctime`/text time; chuẩn hoá thành ISO date khi lưu nếu cần.
- Error handling: pipeline phải tiếp tục khi một step crawl thất bại; cập nhật DB theo từng product thay vì dừng cả batch.
- Tests: dùng `MOCK_CRAWLER=true` để kiểm thử pipeline nội bộ mà không cần gọi Shopee.

Ví dụ pseudocode: Playwright (rút gọn)
```
pw = async_playwright()
browser = await pw.chromium.launch(headless=True)
page = await browser.new_page(user_agent=...)
await page.goto(search_url)
await sleep(1.5)
product_links = await page.query_selector_all("a[data-sqe='link']")
# open first, go to #product-reviews, paginate, extract .shopee-product-rating
```

Bước tiếp theo tôi có thể làm cho bạn
- Chuyển nội dung này vào `README` chi tiết hơn hoặc thêm ví dụ code chạy bằng `requests` (nếu bạn muốn thử gọi API trực tiếp).
- Hoàn thiện hướng dẫn lấy token/headers nếu bạn muốn xây chế độ API-first thay vì Playwright.

Tham chiếu code liên quan
- `llm-service/services/crawler.py` — implementation Playwright hiện tại.
- `llm-service/routers/analyze.py` — pipeline orchestration và lưu vào MongoDB.
- `backend/src/pipeline/pipeline.service.ts` — gọi `llm-service` từ NestJS.

Mới: API-based crawler
- `llm-service/services/crawler_api.py` — new module that calls Shopee APIs directly: `search_items`, `pdp/get_pc`, `item/get_ratings`.
- `llm-service/services/crawler.py` — now switches between modes using `CRAWL_MODE` env var (`api`|`playwright`|`mock`) and exposes a compatibility wrapper for the old analysis flow.

Environment variables (new/important)
- `CRAWL_MODE`: `api` (default) | `playwright` | `mock`
- `SEARCH_TOP_N`: số sản phẩm top đầu crawl ở pipeline 1 (default `5`)
- `MOCK_CRAWLER`: `true|false` — when true returns deterministic mock reviews
- `MAX_REVIEWS`: integer (default `500`) — upper bound when using API-based pagination
- `RATE_LIMIT_SECONDS`: float (default `1.5`) — delay between requests when using API mode
- `RANDOM_SLEEP_MIN_SECONDS` / `RANDOM_SLEEP_MAX_SECONDS`: random sleep window for anti-bot throttling
- `SHOPEE_LANGUAGE`: locale header for Shopee API calls (default `vi`)

Notes on API-first behavior
- The API crawler is best-effort: Shopee sometimes requires additional headers/cookies for stable access. If you see empty responses, try switching `CRAWL_MODE=playwright` so Playwright can bootstrap a session and capture the required tokens.
- Product link construction is best-effort (slug-based). Stored fields: `product_title`, `product_images`, `product_url` are attached to each review returned by the API crawler for convenience.

