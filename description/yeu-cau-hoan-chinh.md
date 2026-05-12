# Tài liệu Yêu cầu Hệ thống
# Nền tảng Đánh giá Mỹ phẩm Thông minh (Cosmetic Review Platform)

> Phiên bản: 1.0 — Ngày: 2026-05-12

---

## 1. Tổng quan

### 1.1 Mục tiêu
Xây dựng một nền tảng web cho phép người dùng tra cứu và đánh giá sản phẩm mỹ phẩm một cách khách quan, dựa trên dữ liệu bình luận thực tế được thu thập tự động từ nhiều nguồn và được phân tích bởi mô hình ngôn ngữ lớn (LLM).

### 1.2 Vấn đề cần giải quyết
- Người tiêu dùng mỹ phẩm phải tự tổng hợp thông tin từ nhiều nền tảng (Shopee, Tiki, diễn đàn,...) rất tốn thời gian.
- Đánh giá trên các nền tảng thương mại điện tử dễ bị nhiễu (review ảo, rating ảo).
- Không có công cụ giúp đối chiếu công dụng nhà sản xuất công bố với trải nghiệm thực tế của người dùng.

### 1.3 Giải pháp
Hệ thống tự động crawl bình luận từ nhiều nguồn, dùng LLM để phân tích sentiment và chấm điểm theo từng tiêu chí công dụng, sau đó tổng hợp thành báo cáo dễ đọc.

---

## 2. Đối tượng người dùng

| Nhóm | Nhu cầu |
|---|---|
| **Người tiêu dùng thông thường** | Tra cứu nhanh sản phẩm trước khi mua |
| **Beauty blogger / reviewer** | Tham khảo dữ liệu tổng hợp để viết bài |
| **Nhà nghiên cứu / sinh viên** | Phân tích xu hướng thị trường mỹ phẩm |

---

## 3. Tính năng chức năng (Functional Requirements)

### 3.1 Tìm kiếm & Danh sách sản phẩm
- Người dùng nhập tên sản phẩm hoặc thương hiệu vào ô tìm kiếm.
- Hệ thống hiển thị danh sách sản phẩm phù hợp kèm:
  - Tên sản phẩm, thương hiệu, ảnh
  - Điểm tổng hợp (0–10)
  - Số lượng bình luận đã thu thập
  - Trạng thái phân tích (đang xử lý / hoàn tất)
- Hỗ trợ lọc theo: thương hiệu, loại sản phẩm (kem dưỡng, serum, son,...), khoảng điểm.
- Hỗ trợ sắp xếp theo: điểm cao nhất, mới nhất, nhiều bình luận nhất.

### 3.2 Trang chi tiết sản phẩm
- **Thông tin sản phẩm**: tên, thương hiệu, danh mục, mô tả, công dụng nhà sản xuất công bố.
- **Điểm tổng hợp**: điểm số tổng (0–10) kèm biểu đồ trực quan.
- **Điểm theo từng tiêu chí** (dựa trên công dụng công bố):
  - Ví dụ: Dưỡng ẩm, Làm sáng da, An toàn cho da nhạy cảm,...
- **Tổng quan bình luận**:
  - Tỷ lệ % tích cực / tiêu cực (biểu đồ tròn hoặc thanh)
  - Số lượng bình luận từ từng nguồn
- **Danh sách bình luận** phân tab:
  - Tab "Tích cực": các bình luận được phân loại positive
  - Tab "Tiêu cực": các bình luận được phân loại negative
  - Tab "Tất cả": toàn bộ bình luận kèm nhãn phân loại
  - Mỗi bình luận hiển thị: nội dung, nguồn (Shopee/Tiki/...), ngày đăng, nhãn sentiment

### 3.3 Kích hoạt phân tích sản phẩm mới
- Nếu sản phẩm chưa có trong hệ thống, người dùng có thể yêu cầu phân tích.
- Hệ thống hiển thị thanh tiến trình (progress bar) theo các bước:
  1. Đang crawl dữ liệu...
  2. Đang phân tích bình luận...
  3. Hoàn tất
- Người dùng có thể rời trang và quay lại xem kết quả sau.

### 3.4 (Tùy chọn mở rộng) Lịch sử & So sánh
- Lịch sử các sản phẩm đã tra cứu (lưu local hoặc theo tài khoản).
- So sánh 2–3 sản phẩm cùng danh mục cạnh nhau.

---

## 4. Kiến trúc hệ thống

```
┌─────────────────────────────────────────────────────────────┐
│                        FRONTEND                             │
│              (React / Next.js + Tailwind CSS)               │
└────────────────────────┬────────────────────────────────────┘
                         │ REST API / WebSocket
┌────────────────────────▼────────────────────────────────────┐
│                      API GATEWAY                            │
│                   (FastAPI / Node.js)                       │
│  - Nhận request từ client                                   │
│  - Kiểm tra cache (đã có kết quả chưa?)                     │
│  - Kích hoạt pipeline nếu cần                               │
└──────┬─────────────────┬──────────────────┬─────────────────┘
       │                 │                  │
┌──────▼──────┐  ┌───────▼───────┐  ┌──────▼──────┐
│   CRAWLER   │  │  LLM MODULE   │  │  DATABASE   │
│   MODULE    │  │               │  │             │
└─────────────┘  └───────────────┘  └─────────────┘
```

---

## 5. Yêu cầu kỹ thuật từng module

### 5.1 Module Crawler

**Mục đích**: Thu thập bình luận về sản phẩm từ nhiều nguồn.

**Nguồn dữ liệu (ưu tiên)**:
- Shopee (bình luận sản phẩm)
- Tiki
- Lazada
- Diễn đàn: webtretho.com, beautynatviet.com
- (Mở rộng) TikTok Shop, YouTube comments

**Đầu vào**: tên sản phẩm + thương hiệu (chuỗi tìm kiếm)

**Đầu ra**: danh sách bình luận thô, mỗi bình luận gồm:
```json
{
  "source": "shopee",
  "content": "Dùng 2 tuần thấy da mềm hơn...",
  "date": "2024-11-20",
  "rating": 5,
  "product_url": "https://..."
}
```

**Yêu cầu kỹ thuật**:
- Xử lý anti-bot (rate limiting, rotate user-agent, proxy nếu cần)
- Tối thiểu 50–100 bình luận mỗi nguồn
- Lọc trùng lặp (deduplication)
- Timeout tối đa 5 phút cho toàn bộ bước crawl

### 5.2 Module LLM

**Mục đích**: Phân tích, phân loại và chấm điểm bình luận.

**Đầu vào**:
- Danh sách bình luận thô (từ Crawler)
- Danh sách công dụng mà nhà sản xuất công bố (từ Database)

**Xử lý**:

**Bước 1 — Sentiment Classification**
- Phân loại mỗi bình luận thành: `positive` / `negative` / `neutral`
- Trích xuất từ khóa nổi bật (key phrases)

**Bước 2 — Criteria Scoring**
- Với mỗi tiêu chí công dụng (ví dụ: "dưỡng ẩm 24h"), LLM đánh giá:
  - Bao nhiêu % bình luận xác nhận công dụng này?
  - Bao nhiêu % phủ nhận?
- Chấm điểm từng tiêu chí: 0–10

**Bước 3 — Tổng hợp điểm**
- Điểm tổng = trung bình có trọng số của các tiêu chí

**Đầu ra**:
```json
{
  "overall_score": 7.8,
  "sentiment_ratio": { "positive": 72, "negative": 18, "neutral": 10 },
  "criteria_scores": [
    { "name": "Dưỡng ẩm", "score": 8.5 },
    { "name": "Làm sáng da", "score": 6.2 }
  ],
  "comments": [
    { "content": "...", "sentiment": "positive", "keywords": ["mềm da", "thấm nhanh"] }
  ]
}
```

**Yêu cầu kỹ thuật**:
- Sử dụng API của mô hình LLM (OpenAI GPT-4o / Google Gemini / mô hình local Llama)
- Xử lý batch để tiết kiệm token (gửi nhiều bình luận mỗi request)
- Prompt phải bằng tiếng Việt hoặc bilingual (vì bình luận chủ yếu tiếng Việt)
- Timeout tối đa 3 phút cho toàn bộ bước phân tích

### 5.3 Module Database

**Công nghệ gợi ý**: PostgreSQL (hoặc MongoDB nếu cần linh hoạt schema)

**Schema chính**:

```
products
├── id (uuid)
├── name (string)
├── brand (string)
├── category (string)
├── description (text)
├── claimed_benefits (json array)  ← công dụng nhà sản xuất công bố
├── image_url (string)
├── overall_score (float)
├── status (enum: pending | processing | done)
└── created_at, updated_at

reviews
├── id (uuid)
├── product_id (foreign key)
├── source (string: shopee/tiki/...)
├── content (text)
├── date (date)
├── rating (int 1-5)
├── sentiment (enum: positive/negative/neutral)
├── keywords (json array)
└── raw_url (string)

criteria_scores
├── id (uuid)
├── product_id (foreign key)
├── criterion_name (string)
├── score (float)
├── positive_count (int)
├── negative_count (int)
└── updated_at
```

### 5.4 API Gateway

**Các endpoint chính**:

| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/products?q=...` | Tìm kiếm sản phẩm |
| GET | `/products/:id` | Chi tiết sản phẩm + điểm |
| GET | `/products/:id/reviews` | Danh sách bình luận (có phân trang) |
| POST | `/products/analyze` | Yêu cầu phân tích sản phẩm mới |
| GET | `/products/:id/status` | Trạng thái pipeline |
| WebSocket | `/ws/products/:id` | Cập nhật real-time tiến trình |

---

## 6. Luồng hoạt động chi tiết

### Luồng 1: Sản phẩm đã có trong hệ thống
```
User tìm kiếm → API trả ngay kết quả từ DB → Hiển thị trang chi tiết
```

### Luồng 2: Sản phẩm chưa có
```
User yêu cầu phân tích
    → API tạo bản ghi product (status: pending)
    → Đưa vào Task Queue (Celery / BullMQ)
    → Worker 1: Crawler chạy, lưu bình luận thô vào DB
    → Worker 2: LLM nhận bình luận, phân tích, lưu kết quả
    → Cập nhật status: done
    → WebSocket push thông báo về client
    → Client tự động reload trang kết quả
```

---

## 7. Yêu cầu phi chức năng

| Tiêu chí | Yêu cầu |
|---|---|
| **Hiệu năng** | Trang chi tiết load < 2 giây với dữ liệu đã có |
| **Thời gian pipeline** | Crawl + phân tích hoàn tất trong < 10 phút |
| **Khả năng mở rộng** | Hỗ trợ thêm nguồn crawl mới mà không cần refactor core |
| **Độ chính xác** | Sentiment classification đạt > 80% accuracy trên tập test tiếng Việt |
| **Bảo mật** | Không lưu thông tin cá nhân người dùng bình luận; ẩn danh hóa nếu cần |
| **Giao diện** | Responsive, hoạt động tốt trên mobile |

---

## 8. Tech Stack gợi ý

| Tầng | Công nghệ |
|---|---|
| **Frontend** | Next.js 14 (App Router) + Tailwind CSS |
| **Backend API** | FastAPI (Python) |
| **Task Queue** | Celery + Redis |
| **Crawler** | Playwright (xử lý JS) + BeautifulSoup |
| **LLM** | OpenAI GPT-4o-mini API (tiết kiệm chi phí) |
| **Database** | PostgreSQL + SQLAlchemy |
| **Cache** | Redis |
| **Deploy** | Docker Compose (dev) → Railway / Render (production) |

---

## 9. Những điểm cần làm rõ trước khi triển khai

1. **Pipeline real-time hay batch?** — Real-time cho UX tốt hơn nhưng phức tạp hơn; batch đơn giản hơn nhưng user phải chờ hoặc quay lại sau.
2. **"Công dụng nhà sản xuất công bố"** — Nhập thủ công qua admin hay crawl tự động từ mô tả sản phẩm trên trang bán hàng?
3. **Người dùng có cần đăng nhập không?** — Nếu có, lưu lịch sử và sản phẩm yêu thích được.
4. **Ngân sách LLM API?** — GPT-4o-mini ~$0.15/1M token; cần ước tính số bình luận trung bình mỗi sản phẩm.
5. **Phạm vi crawl hợp pháp?** — Cần xem xét ToS của Shopee, Tiki; có thể dùng Selenium slow crawl để tránh block.

---

## 10. Ưu tiên phát triển (MVP → Full)

### MVP (Khả thi trong 4–6 tuần)
- [ ] Tìm kiếm & hiển thị sản phẩm
- [ ] Crawl từ 1 nguồn (Shopee)
- [ ] Phân tích sentiment với LLM
- [ ] Hiển thị điểm + tỷ lệ tích cực/tiêu cực
- [ ] Danh sách bình luận phân tab

### Phase 2
- [ ] Thêm nguồn crawl (Tiki, Lazada)
- [ ] Chấm điểm theo từng tiêu chí công dụng
- [ ] WebSocket cập nhật real-time tiến trình
- [ ] So sánh sản phẩm

### Phase 3
- [ ] Đăng nhập / lịch sử tra cứu
- [ ] Admin panel quản lý sản phẩm
- [ ] Export báo cáo PDF
