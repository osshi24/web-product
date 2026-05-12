# Conventions & Principles
# Cosmetic Review Platform

> Tài liệu này định nghĩa toàn bộ nguyên tắc thiết kế, coding, và API cho dự án.
> Agent và developer phải tuân theo tất cả các quy tắc dưới đây.

---

## 1. Design System

Dự án sử dụng **Linear-inspired dark design system** từ `style.md`. Tóm tắt bắt buộc:

### 1.1 Color Tokens (áp dụng vào Tailwind config)

```js
// tailwind.config.ts — extend colors
colors: {
  canvas:     '#010102',   // nền trang — near-black
  surface: {
    1: '#0f1011',          // card mặc định
    2: '#141516',          // card featured / hover
    3: '#18191a',          // sub-nav, dropdown
  },
  hairline:   '#23252a',   // border mặc định (1px)
  'hairline-strong': '#34343a',
  primary:    '#5e6ad2',   // lavender — CTA, brand, focus
  'primary-hover': '#828fff',
  'primary-focus': '#5e69d1',
  ink: {
    DEFAULT: '#f7f8f8',    // text chính
    muted:   '#d0d6e0',    // text phụ
    subtle:  '#8a8f98',    // text 3
    tertiary:'#62666d',    // disabled
  },
  success:    '#27a644',
}
```

### 1.2 Typography (áp dụng vào CSS globals)

Font chính: **Inter** (thay thế Linear Display) weight 400/500/600.
Font mono: **JetBrains Mono** (thay thế Linear Mono).

| Token | Size | Weight | Letter Spacing | Dùng cho |
|---|---|---|---|---|
| display-xl | 80px | 600 | -3.0px | Hero headline trang chủ |
| display-lg | 56px | 600 | -1.8px | Section headline |
| display-md | 40px | 600 | -1.0px | Tên sản phẩm lớn |
| headline | 28px | 600 | -0.6px | Tiêu đề block |
| card-title | 22px | 500 | -0.4px | Tên sản phẩm trong card |
| body-lg | 18px | 400 | -0.1px | Nội dung bình luận |
| body | 16px | 400 | -0.05px | Text mặc định |
| body-sm | 14px | 400 | 0 | Meta, source badge |
| caption | 12px | 400 | 0 | Ngày, số lượng |
| button | 14px | 500 | 0 | Label button |
| eyebrow | 13px | 500 | +0.4px | Label danh mục |

### 1.3 Spacing (base unit = 4px)

| Token | Value | Dùng cho |
|---|---|---|
| xxs | 4px | gap giữa icon và text |
| xs | 8px | padding chip/badge |
| sm | 12px | gap trong card nhỏ |
| md | 16px | padding card body |
| lg | 24px | padding card chính |
| xl | 32px | padding testimonial card |
| xxl | 48px | padding CTA banner |
| section | 96px | khoảng cách giữa các section |

### 1.4 Border Radius

| Token | Value | Dùng cho |
|---|---|---|
| xs | 4px | status badge, chip nhỏ |
| sm | 6px | tag công dụng |
| md | 8px | button, input |
| lg | 12px | ProductCard, ReviewCard |
| xl | 16px | ảnh sản phẩm, chart panel |
| pill | 9999px | tab sentiment, score badge |

### 1.5 Elevation (không dùng box-shadow)

| Level | Treatment | Dùng cho |
|---|---|---|
| 0 | canvas background | Trang, header, footer |
| 1 | surface-1 + 1px hairline border | ProductCard, ReviewCard |
| 2 | surface-2 + 1px hairline-strong | Card hover state, featured |
| 3 | surface-3 | Dropdown, tooltip |
| focus | 2px primary-focus outline 50% opacity | Input, button focus |

### 1.6 Quy tắc bắt buộc về design

**DO:**
- Luôn dùng `canvas` (#010102) làm nền trang — không dùng #000000 thuần.
- Lavender `primary` chỉ dùng cho: nút CTA chính, focus ring, link emphasis, score badge cao (>7).
- Dùng surface ladder (1→2→3) để tạo hierarchy — không dùng shadow.
- Display font weight 600, body weight 400 — không dùng 700+ cho marketing.
- Negative letter-spacing mạnh trên display (-3px ở 80px).

**DON'T:**
- Không dùng light mode.
- Không dùng lavender làm màu nền section hay card fill.
- Không thêm màu accent thứ 2 (không hồng, cam, vàng cho marketing chrome).
- Không dùng gradient atmospheric hay spotlight cards.
- Không pill-round button CTA chính.

---

## 2. Naming Conventions

### 2.1 File & Folder

| Loại | Convention | Ví dụ |
|---|---|---|
| React component | PascalCase | `ProductCard.tsx` |
| Page (Next.js App Router) | lowercase | `app/products/page.tsx` |
| Utility / helper | camelCase | `formatScore.ts` |
| Style file | kebab-case | `product-card.module.css` |
| API route (NestJS) | kebab-case | `products.controller.ts` |
| Python file (FastAPI) | snake_case | `crawler.py` |

### 2.2 Variables & Functions

| Loại | Convention | Ví dụ |
|---|---|---|
| TypeScript variable | camelCase | `overallScore` |
| TypeScript constant | UPPER_SNAKE | `MAX_REVIEWS_PER_SOURCE` |
| TypeScript class | PascalCase | `ProductService` |
| Python variable | snake_case | `overall_score` |
| Python class | PascalCase | `CrawlerService` |
| Python constant | UPPER_SNAKE | `MAX_RETRIES` |

### 2.3 MongoDB

- Collection: **plural, lowercase** — `products`, `reviews`
- Field trong document: **camelCase** trong TypeScript/Mongoose; **snake_case** trong Python/Motor
- Index: đặt tên theo pattern `idx_{collection}_{field}` — ví dụ: `idx_reviews_product_id`

### 2.4 API Endpoint

- Tất cả dùng **kebab-case** — `/api/criteria-scores`, không phải `/api/criteriaScores`
- Resource plural — `/api/products`, `/api/reviews`
- Action dùng động từ rõ ràng — `/api/products/analyze` (không phải `/api/analyzeProduct`)

---

## 3. API Response Format

Tất cả response từ NestJS phải theo chuẩn sau:

### 3.1 Response thành công

```ts
// Single item
{
  "data": { ...item },
  "meta": null
}

// Collection
{
  "data": [ ...items ],
  "meta": {
    "total": 150,
    "page": 1,
    "limit": 20
  }
}
```

### 3.2 Response lỗi

```ts
{
  "error": "NOT_FOUND",           // error code — UPPER_SNAKE
  "message": "Không tìm thấy sản phẩm",  // tiếng Việt, dành cho user
  "statusCode": 404
}
```

### 3.3 Error codes chuẩn

| Code | HTTP Status | Ý nghĩa |
|---|---|---|
| `NOT_FOUND` | 404 | Resource không tồn tại |
| `VALIDATION_ERROR` | 400 | Request body sai |
| `ALREADY_EXISTS` | 409 | Sản phẩm đã được phân tích |
| `PIPELINE_FAILED` | 422 | Crawl hoặc LLM thất bại |
| `INTERNAL_ERROR` | 500 | Lỗi hệ thống |

---

## 4. Component Principles (Frontend)

### 4.1 Phân tầng component

```
app/                  ← Page components: fetch data, orchestrate layout
components/
  ui/                 ← Pure UI: không fetch, nhận data qua props
  features/           ← Smart components: có logic, gọi API
lib/
  api.ts              ← Tất cả fetch calls tập trung ở đây
```

### 4.2 Data fetching

- **Page components** (Server Components) dùng `fetch` trực tiếp.
- **Client components** cần polling (PipelineStatus) dùng `useEffect` + `setInterval`.
- Không fetch data trong pure UI components.
- Tất cả API URL đều lấy từ `lib/api.ts` — không hardcode URL trong component.

### 4.3 Component structure

```tsx
// Thứ tự trong file component
1. Imports
2. Types / Interfaces
3. Component function
4. Sub-components (nếu nhỏ)
5. export default
```

### 4.4 Quy tắc Tailwind

- Dùng design tokens từ `tailwind.config.ts` — không hardcode hex color.
- Dark mode là mặc định — không cần `dark:` prefix.
- Class order: layout → spacing → color → typography → border → effect.

```tsx
// Đúng
<div className="flex items-center gap-lg px-lg bg-surface-1 text-ink border border-hairline rounded-lg">

// Sai
<div className="flex items-center gap-6 px-6 bg-[#0f1011] text-[#f7f8f8] border border-[#23252a] rounded-xl">
```

---

## 5. Specific Component Specs

### ProductCard

```
Layout: surface-1 card, rounded-lg, border hairline, padding lg
Nội dung:
  - Ảnh sản phẩm: rounded-xl, aspect-ratio 1:1
  - Tên sản phẩm: card-title typography
  - Thương hiệu: body-sm, ink-subtle
  - Score badge: pill shape, màu theo thang:
      score < 5  → border hairline-strong, text ink-muted
      score 5-7  → primary/20 bg, text primary
      score > 7  → success/20 bg, text success
  - Tỷ lệ tích cực: progress bar, màu success
  - Số bình luận: caption, ink-tertiary
Hover: surface-2, hairline-strong border (transition 150ms)
```

### ReviewCard

```
Layout: surface-1 card, rounded-lg, border hairline, padding md
Nội dung:
  - Nội dung bình luận: body
  - Sentiment icon + label: positive=success, negative=red-400, neutral=ink-subtle
  - Source badge: eyebrow uppercase, pill shape, surface-2
  - Keywords: chip xs rounded-sm, surface-2, body-sm
  - Ngày: caption, ink-tertiary
```

### ScoreBadge (dùng nhiều nơi)

```
score > 7  → bg success/15, text success,  border success/30
score 5-7  → bg primary/15, text primary,  border primary/30
score < 5  → bg surface-2,  text ink-muted, border hairline
```

### SentimentChart (Donut Chart với Recharts)

```
Colors:
  positive → #27a644 (success)
  negative → #f43f5e (rose-500)
  neutral  → #62666d (ink-tertiary)
Background: surface-1
Text center: overall_score, display-md
```

### PipelineStatus

```
Hiển thị khi status != "done"
Steps: crawling → analyzing → done
Progress bar: bg primary, animation pulse khi đang chạy
Polling: mỗi 3 giây, dừng khi done/failed
Message: body, ink-muted
```

---

## 6. NestJS Module Principles

### 6.1 Module structure

Mỗi module theo pattern:
```
{feature}/
  {feature}.module.ts       ← imports, providers, exports
  {feature}.controller.ts   ← HTTP handlers, validation
  {feature}.service.ts      ← business logic
  dto/
    create-{feature}.dto.ts
    query-{feature}.dto.ts
  schemas/
    {feature}.schema.ts     ← Mongoose schema + Document type
```

### 6.2 Validation

- Dùng `class-validator` cho tất cả DTO.
- Bật `ValidationPipe` global trong `main.ts` với `whitelist: true`.
- Không validate ở service layer — chỉ ở controller qua DTO.

### 6.3 Error handling

- Throw `NotFoundException`, `ConflictException`,... từ `@nestjs/common`.
- Không trả raw Error object về client.
- Dùng `@Catch()` global exception filter để format response theo chuẩn mục 3.2.

---

## 7. FastAPI Module Principles

### 7.1 Structure

```python
# Mỗi router file
router = APIRouter(prefix="/...", tags=["..."])

# Response model bắt buộc
@router.post("/analyze", response_model=AnalyzeResponse, status_code=202)
async def start_analysis(req: AnalyzeRequest, background_tasks: BackgroundTasks):
    ...
```

### 7.2 Type hints

- Bắt buộc type hint cho tất cả function signature.
- Dùng Pydantic v2 cho tất cả request/response model.
- Dùng `Optional[str]` thay vì `str | None` cho compatibility.

### 7.3 Async

- Tất cả DB operations (Motor) và HTTP calls (httpx) phải dùng `async/await`.
- Pipeline chạy qua `BackgroundTasks` — không block HTTP response.
- Dùng `asyncio.gather()` khi crawl nhiều nguồn song song.

### 7.4 Crawler

- Playwright chạy headless, timeout 30s per page.
- Rate limit: 1 request mỗi 1.5 giây để tránh block.
- Fallback: nếu Playwright lỗi, log warning và tiếp tục với data đã crawl được.
- Mock mode: nếu env `MOCK_CRAWLER=true`, dùng data cứng (dành cho dev/test).

---

## 8. Git Conventions

### Branch naming

```
feature/{ticket}-{short-description}   → feature/12-product-card
fix/{ticket}-{short-description}       → fix/15-sentiment-chart-crash
chore/{description}                    → chore/setup-docker
```

### Commit message

```
feat: thêm ProductCard component với score badge
fix: sửa lỗi polling không dừng khi pipeline done
chore: cấu hình tailwind design tokens
docs: cập nhật CONVENTIONS.md
```

---

## 9. Responsive Breakpoints

| Name | Width | Thay đổi chính |
|---|---|---|
| xl | 1440px | Layout mặc định |
| lg | 1280px | Grid 3 cột |
| md | 1024px | Grid 3 → 2 cột |
| sm | 768px | 1 cột, nav hamburger |
| xs | 480px | display-xl scale xuống 40px |

Tailwind config:
```js
screens: {
  xs: '480px',
  sm: '768px',
  md: '1024px',
  lg: '1280px',
  xl: '1440px',
}
```

---

## 10. Internationalization

- Tất cả **text hiển thị cho user** bằng **tiếng Việt**.
- Error message từ API: tiếng Việt.
- Log và comment trong code: có thể tiếng Anh.
- Tên biến, hàm, class: tiếng Anh.
