# Agent Implementation Spec
# Nền tảng Đánh giá Mỹ phẩm — Cosmetic Review Platform

> Dành cho AI coding agent implement toàn bộ code từ đầu.
> Tech stack: Next.js 14 · NestJS · FastAPI · MongoDB

---

## 1. Kiến trúc tổng quan

```
┌──────────────────────┐
│   Next.js (Frontend) │  :3000
│   App Router + TW    │
└──────────┬───────────┘
           │ HTTP REST
┌──────────▼───────────┐
│   NestJS (Backend)   │  :4000
│   Main API Gateway   │
└──────────┬───────────┘
           │ HTTP REST (nội bộ)
┌──────────▼───────────┐
│  FastAPI (LLM Svc)   │  :8000
│  Crawler + LLM       │
└──────────┬───────────┘
           │
┌──────────▼───────────┐
│       MongoDB        │  :27017
│  (dùng chung)        │
└──────────────────────┘
```

**Giao tiếp**: Next.js → NestJS → FastAPI → MongoDB. Không có message queue. Không có auth.

---

## 2. Cấu trúc thư mục (bắt buộc tuân theo)

```
web-product/
├── frontend/                  # Next.js 14
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx           # Trang chủ / Tìm kiếm
│   │   └── products/
│   │       ├── page.tsx       # Danh sách sản phẩm
│   │       └── [id]/
│   │           └── page.tsx   # Chi tiết sản phẩm
│   ├── components/
│   │   ├── SearchBar.tsx
│   │   ├── ProductCard.tsx
│   │   ├── ProductDetail.tsx
│   │   ├── ReviewList.tsx
│   │   ├── SentimentChart.tsx
│   │   ├── CriteriaScores.tsx
│   │   └── PipelineStatus.tsx
│   ├── lib/
│   │   └── api.ts             # Fetch helpers gọi NestJS
│   ├── .env.local
│   ├── tailwind.config.ts
│   └── package.json
│
├── backend/                   # NestJS
│   ├── src/
│   │   ├── main.ts
│   │   ├── app.module.ts
│   │   ├── products/
│   │   │   ├── products.module.ts
│   │   │   ├── products.controller.ts
│   │   │   ├── products.service.ts
│   │   │   ├── dto/
│   │   │   │   ├── analyze-product.dto.ts
│   │   │   │   └── query-products.dto.ts
│   │   │   └── schemas/
│   │   │       └── product.schema.ts
│   │   ├── reviews/
│   │   │   ├── reviews.module.ts
│   │   │   ├── reviews.controller.ts
│   │   │   ├── reviews.service.ts
│   │   │   └── schemas/
│   │   │       └── review.schema.ts
│   │   └── pipeline/
│   │       ├── pipeline.module.ts
│   │       └── pipeline.service.ts
│   ├── .env
│   └── package.json
│
├── llm-service/               # FastAPI
│   ├── main.py
│   ├── routers/
│   │   └── analyze.py
│   ├── services/
│   │   ├── crawler.py
│   │   └── llm.py
│   ├── models/
│   │   └── schemas.py
│   ├── db/
│   │   └── mongo.py
│   ├── .env
│   └── requirements.txt
│
└── docker-compose.yml
```

---

## 3. Environment Variables

### frontend/.env.local
```
NEXT_PUBLIC_API_URL=http://localhost:4000
```

### backend/.env
```
PORT=4000
MONGODB_URI=mongodb://localhost:27017/cosmetic_reviews
LLM_SERVICE_URL=http://localhost:8000
CORS_ORIGIN=http://localhost:3000
```

### llm-service/.env
```
MONGODB_URI=mongodb://localhost:27017/cosmetic_reviews
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
PORT=8000
```

---

## 4. MongoDB Schemas

### Collection: `products`
```json
{
  "_id": "ObjectId",
  "name": "string — tên sản phẩm",
  "brand": "string — thương hiệu",
  "category": "string — danh mục (serum, kem dưỡng, son,...)",
  "description": "string — mô tả ngắn",
  "claimed_benefits": ["string"] ,
  "image_url": "string | null",
  "overall_score": "number (0-10) | null",
  "sentiment_ratio": {
    "positive": "number (phần trăm)",
    "negative": "number",
    "neutral": "number"
  },
  "criteria_scores": [
    {
      "name": "string — tên tiêu chí",
      "score": "number (0-10)",
      "positive_count": "number",
      "negative_count": "number"
    }
  ],
  "source_stats": {
    "shopee": "number — số bình luận từ shopee",
    "tiki": "number"
  },
  "total_reviews": "number",
  "status": "enum: pending | processing | done | failed",
  "error_message": "string | null",
  "created_at": "ISODate",
  "updated_at": "ISODate"
}
```

### Collection: `reviews`
```json
{
  "_id": "ObjectId",
  "product_id": "string — ref products._id",
  "source": "enum: shopee | tiki | lazada | forum",
  "content": "string — nội dung bình luận gốc",
  "date": "ISODate | null",
  "rating": "number (1-5) | null",
  "sentiment": "enum: positive | negative | neutral | null",
  "keywords": ["string"],
  "raw_url": "string | null",
  "created_at": "ISODate"
}
```

---

## 5. API Contracts

### 5.1 NestJS API (:4000)

#### GET /api/products
Tìm kiếm + danh sách sản phẩm.

Query params:
```
q?        string  — từ khóa tìm kiếm (tên hoặc thương hiệu)
category? string  — lọc theo danh mục
brand?    string  — lọc theo thương hiệu
page?     number  — default: 1
limit?    number  — default: 12
sort?     string  — "score_desc" | "created_desc" | "reviews_desc"
```

Response 200:
```json
{
  "data": [
    {
      "_id": "...",
      "name": "Vitamin C Serum",
      "brand": "Some By Mi",
      "category": "serum",
      "overall_score": 7.8,
      "sentiment_ratio": { "positive": 72, "negative": 18, "neutral": 10 },
      "total_reviews": 245,
      "image_url": "...",
      "status": "done"
    }
  ],
  "total": 50,
  "page": 1,
  "limit": 12
}
```

---

#### GET /api/products/:id
Chi tiết một sản phẩm (bao gồm điểm và criteria).

Response 200:
```json
{
  "_id": "...",
  "name": "Vitamin C Serum",
  "brand": "Some By Mi",
  "category": "serum",
  "description": "...",
  "claimed_benefits": ["Làm sáng da", "Mờ thâm nám", "Dưỡng ẩm"],
  "image_url": "...",
  "overall_score": 7.8,
  "sentiment_ratio": { "positive": 72, "negative": 18, "neutral": 10 },
  "criteria_scores": [
    { "name": "Làm sáng da", "score": 8.2, "positive_count": 87, "negative_count": 12 },
    { "name": "Mờ thâm nám", "score": 6.5, "positive_count": 55, "negative_count": 30 }
  ],
  "source_stats": { "shopee": 150, "tiki": 95 },
  "total_reviews": 245,
  "status": "done",
  "created_at": "...",
  "updated_at": "..."
}
```

Response 404: `{ "message": "Product not found" }`

---

#### GET /api/products/:id/reviews
Danh sách bình luận của sản phẩm (có phân trang và lọc).

Query params:
```
sentiment? string  — "positive" | "negative" | "neutral"
source?    string  — "shopee" | "tiki"
page?      number  — default: 1
limit?     number  — default: 20
```

Response 200:
```json
{
  "data": [
    {
      "_id": "...",
      "content": "Dùng 2 tuần thấy da mềm hơn hẳn...",
      "source": "shopee",
      "date": "2024-10-15",
      "rating": 5,
      "sentiment": "positive",
      "keywords": ["mềm da", "thấm nhanh", "mùi dễ chịu"]
    }
  ],
  "total": 150,
  "page": 1,
  "limit": 20
}
```

---

#### POST /api/products/analyze
Yêu cầu phân tích sản phẩm mới. Nếu sản phẩm đã tồn tại (trùng name + brand), trả về sản phẩm hiện có.

Request body:
```json
{
  "name": "string — bắt buộc",
  "brand": "string — tùy chọn",
  "claimed_benefits": ["string"] 
}
```

Response 201 (mới):
```json
{
  "product_id": "...",
  "status": "pending",
  "message": "Yêu cầu phân tích đã được tiếp nhận"
}
```

Response 200 (đã tồn tại):
```json
{
  "product_id": "...",
  "status": "done",
  "message": "Sản phẩm đã được phân tích trước đó"
}
```

---

#### GET /api/products/:id/status
Trạng thái pipeline.

Response 200:
```json
{
  "status": "processing",
  "step": "crawling",
  "progress": 30,
  "message": "Đang thu thập bình luận từ Shopee..."
}
```

Các giá trị `step`: `"idle"` | `"crawling"` | `"analyzing"` | `"done"` | `"failed"`

---

### 5.2 FastAPI Internal API (:8000)
> Chỉ NestJS gọi, không expose ra ngoài.

#### POST /analyze
Khởi động pipeline crawl + LLM cho sản phẩm.

Request body:
```json
{
  "product_id": "string",
  "product_name": "string",
  "brand": "string | null",
  "claimed_benefits": ["string"]
}
```

Response 202:
```json
{
  "task_id": "string",
  "status": "started"
}
```

FastAPI chạy pipeline **bất đồng bộ** (asyncio background task). NestJS không chờ kết quả từ endpoint này.

#### GET /analyze/{product_id}/status
NestJS polling để lấy trạng thái.

Response 200:
```json
{
  "product_id": "string",
  "status": "processing | done | failed",
  "step": "crawling | analyzing | done | failed",
  "progress": 60,
  "message": "string"
}
```

---

## 6. Logic Pipeline (FastAPI — llm-service)

### File: services/crawler.py
```
async def crawl_shopee(product_name: str, brand: str | None) -> list[dict]:
    # Tìm kiếm sản phẩm trên Shopee bằng Playwright
    # Lấy tối đa 100 bình luận
    # Trả về list: [{ content, rating, date, raw_url }]
```

Thư viện: `playwright` (async), `beautifulsoup4`.
Chiến lược crawl:
1. Mở trang tìm kiếm Shopee với từ khóa `{brand} {product_name}`.
2. Click vào sản phẩm đầu tiên có rating cao nhất.
3. Cuộn trang để load bình luận, lấy tối đa 3 trang bình luận.
4. Lưu ngay vào MongoDB collection `reviews` với `sentiment=null`.

### File: services/llm.py
```
async def analyze_reviews(product_id: str, claimed_benefits: list[str]) -> dict:
    # Lấy reviews từ MongoDB (sentiment=null)
    # Gửi batch 20 reviews/request đến OpenAI
    # Trả về kết quả tổng hợp
```

**Prompt template** (gửi kèm mỗi batch):
```
Bạn là chuyên gia phân tích đánh giá sản phẩm mỹ phẩm.

Sản phẩm có các công dụng nhà sản xuất công bố: {claimed_benefits}

Phân tích các bình luận sau:
{reviews_json}

Với mỗi bình luận, trả về JSON:
{
  "id": "review_id",
  "sentiment": "positive | negative | neutral",
  "keywords": ["từ khóa nổi bật"],
  "relevant_benefits": ["tên công dụng được đề cập"]
}

Sau đó tổng hợp điểm cho từng công dụng dựa trên tỷ lệ bình luận tích cực.
Chỉ trả về JSON, không giải thích thêm.
```

**Tính điểm**:
- Điểm tiêu chí = (số bình luận positive đề cập tiêu chí / tổng bình luận đề cập tiêu chí) × 10
- Điểm tổng = trung bình cộng điểm các tiêu chí

### File: routers/analyze.py — luồng đầy đủ
```python
@router.post("/analyze")
async def start_analysis(req, background_tasks: BackgroundTasks):
    background_tasks.add_task(run_pipeline, req.product_id, req.product_name, req.brand, req.claimed_benefits)
    return {"task_id": req.product_id, "status": "started"}

async def run_pipeline(product_id, product_name, brand, claimed_benefits):
    # 1. Cập nhật status = "processing", step = "crawling"
    # 2. Crawl Shopee → lưu reviews vào MongoDB
    # 3. Cập nhật step = "analyzing"
    # 4. Gọi LLM phân tích, cập nhật sentiment từng review
    # 5. Tính toán overall_score, sentiment_ratio, criteria_scores
    # 6. Cập nhật document products trong MongoDB
    # 7. Cập nhật status = "done"
```

---

## 7. NestJS — Pipeline Service

### File: pipeline/pipeline.service.ts
```typescript
// Gọi FastAPI để bắt đầu pipeline
async startAnalysis(productId: string, data: AnalyzeDto): Promise<void>

// Polling FastAPI để lấy status (dùng cho endpoint GET /status)
async getStatus(productId: string): Promise<StatusDto>
```

NestJS dùng `HttpService` (@nestjs/axios) để gọi FastAPI.
NestJS **không tự crawl hay gọi LLM** — toàn bộ logic đó nằm trong FastAPI.

---

## 8. Next.js Frontend — Yêu cầu UI

### Trang chủ (app/page.tsx)
- Search bar lớn ở giữa trang.
- Khi submit: navigate đến `/products?q=...`.
- Hiển thị danh sách sản phẩm nổi bật (gọi GET /api/products?sort=score_desc&limit=6).

### Trang danh sách (app/products/page.tsx)
- Nhận query param `q`, `category`, `brand`, `sort`.
- Hiển thị grid sản phẩm (3 cột desktop, 2 cột tablet, 1 cột mobile).
- Sidebar filter: category, brand, khoảng điểm.
- `ProductCard` hiển thị: ảnh, tên, thương hiệu, điểm tổng (badge màu), tỷ lệ tích cực (progress bar xanh), số bình luận.

### Trang chi tiết (app/products/[id]/page.tsx)
**Layout 2 cột** (desktop):
- Cột trái: thông tin sản phẩm + điểm tổng
- Cột phải: danh sách bình luận

**Block 1 — Thông tin sản phẩm**:
- Ảnh, tên, thương hiệu, danh mục
- Điểm tổng hợp (số lớn + màu theo thang: đỏ <5, vàng 5-7, xanh >7)
- Công dụng nhà sản xuất công bố (tags)

**Block 2 — Sentiment Overview**:
- Donut chart: tỷ lệ tích cực / tiêu cực / trung tính
- Tổng số bình luận, chia theo nguồn

**Block 3 — Điểm theo tiêu chí**:
- Progress bar cho từng tiêu chí (0-10)
- Hiển thị positive_count / negative_count

**Block 4 — Danh sách bình luận**:
- 3 tab: Tích cực | Tiêu cực | Tất cả
- Mỗi card bình luận: nội dung, nguồn (badge), ngày, sentiment icon, keywords (chips)
- Phân trang (load more button)

### Component PipelineStatus (dùng khi status != "done")
- Hiển thị progress bar với animation
- Polling GET /api/products/:id/status mỗi 3 giây
- Các bước hiển thị: "Đang thu thập bình luận..." → "Đang phân tích..." → "Hoàn tất"
- Khi done: reload trang để hiển thị kết quả

### Form yêu cầu phân tích mới
- Nằm trên trang chủ và trang danh sách khi không tìm thấy sản phẩm
- Fields: Tên sản phẩm (required), Thương hiệu (optional), Công dụng (textarea, mỗi dòng 1 công dụng)
- Submit → POST /api/products/analyze → redirect đến /products/:id

---

## 9. docker-compose.yml

```yaml
version: '3.8'
services:
  mongodb:
    image: mongo:7
    ports:
      - "27017:27017"
    volumes:
      - mongo_data:/data/db

  backend:
    build: ./backend
    ports:
      - "4000:4000"
    environment:
      - MONGODB_URI=mongodb://mongodb:27017/cosmetic_reviews
      - LLM_SERVICE_URL=http://llm-service:8000
    depends_on:
      - mongodb

  llm-service:
    build: ./llm-service
    ports:
      - "8000:8000"
    environment:
      - MONGODB_URI=mongodb://mongodb:27017/cosmetic_reviews
      - OPENAI_API_KEY=${OPENAI_API_KEY}
    depends_on:
      - mongodb

  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_URL=http://localhost:4000
    depends_on:
      - backend

volumes:
  mongo_data:
```

---

## 10. Package Dependencies

### backend/package.json (NestJS)
```json
{
  "dependencies": {
    "@nestjs/common": "^10",
    "@nestjs/core": "^10",
    "@nestjs/mongoose": "^10",
    "@nestjs/axios": "^3",
    "@nestjs/config": "^3",
    "mongoose": "^8",
    "axios": "^1",
    "class-validator": "^0.14",
    "class-transformer": "^0.5"
  }
}
```

### llm-service/requirements.txt
```
fastapi>=0.110
uvicorn[standard]>=0.27
motor>=3.3           # async MongoDB driver
openai>=1.12
playwright>=1.42
beautifulsoup4>=4.12
python-dotenv>=1.0
httpx>=0.26
pydantic>=2.6
```

### frontend/package.json (Next.js)
```json
{
  "dependencies": {
    "next": "14",
    "react": "^18",
    "react-dom": "^18",
    "tailwindcss": "^3",
    "recharts": "^2",       
    "lucide-react": "^0.378",
    "clsx": "^2"
  }
}
```

---

## 11. Thứ tự implement (agent làm theo thứ tự này)

1. **docker-compose.yml** + khởi động MongoDB
2. **llm-service**: schemas → mongo.py → crawler.py (mock trước) → llm.py → routers/analyze.py → main.py
3. **backend**: schemas → DTOs → products module (CRUD) → reviews module → pipeline service → main.ts
4. **frontend**: layout → components (ProductCard, SentimentChart,...) → trang chủ → trang danh sách → trang chi tiết → PipelineStatus

---

## 12. Lưu ý quan trọng cho agent

- **Tiếng Việt**: Tất cả message trả về user bằng tiếng Việt.
- **CORS**: NestJS phải enable CORS cho origin `http://localhost:3000`.
- **Async crawl**: FastAPI dùng `BackgroundTasks`, không block HTTP response.
- **MongoDB indexes**: Tạo index trên `products.name`, `products.brand`, `reviews.product_id`, `reviews.sentiment`.
- **Error handling**: Nếu crawl thất bại → status = "failed", lưu error_message. Frontend hiển thị lỗi rõ ràng.
- **Polling interval**: Frontend poll status mỗi 3 giây, dừng khi status = "done" hoặc "failed".
- **Mock crawler**: Trong lần đầu chạy (dev), cho phép dùng mock data nếu Playwright chưa được cài để test pipeline end-to-end trước.
