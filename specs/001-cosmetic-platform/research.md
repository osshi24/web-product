# Research: Cosmetic Review Platform MVP

**Branch**: `001-cosmetic-platform` | **Date**: 2026-05-12

---

## 1. LLM Strategy — Vietnamese Sentiment + Criteria Scoring

**Decision**: OpenAI `gpt-4o-mini` with batched requests (20 reviews per API call).

**Rationale**:
- `gpt-4o-mini` handles Vietnamese text natively without fine-tuning.
- Batching 20 reviews per call reduces API round-trips ~5× vs. one-at-a-time.
- Cost estimate: ~$0.002 per product (200 reviews × avg 50 tokens = 10k tokens input at $0.15/1M).
- Single prompt includes all claimed benefits so the model can map reviews to criteria
  in one pass rather than N passes per criterion.

**Prompt structure** (per batch of 20 reviews):
```
System: Bạn là chuyên gia phân tích đánh giá sản phẩm mỹ phẩm tiếng Việt.

User:
Sản phẩm công bố các công dụng: {claimed_benefits}

Phân tích các bình luận sau và trả về JSON array:
[
  {
    "id": "review_mongo_id",
    "sentiment": "positive|negative|neutral",
    "keywords": ["..."],
    "relevant_benefits": ["tên công dụng từ danh sách trên"]
  }
]

Bình luận:
{reviews_json}

Chỉ trả về JSON. Không giải thích thêm.
```

**Scoring formula**:
- Criteria score = (positive mentions / total mentions) × 10, clamped 0–10.
- Overall score = arithmetic mean of all criteria scores.
- If a criterion has 0 mentions → score = null (not displayed, flagged as insufficient data).

**Alternatives considered**:
- GPT-4o (full): 10× more expensive, not justified for batch classification.
- Local Llama 3 (Vietnamese): requires GPU infra, out of scope for MVP.
- PhoBERT (Vietnamese BERT): would need fine-tuning on cosmetics domain; no zero-shot criteria linking.

---

## 2. Crawler Strategy — Shopee (MVP Source)

**Decision**: Playwright headless Chromium, single source (Shopee) for MVP.

**Rationale**:
- Shopee dominates Vietnamese e-commerce review volume.
- Playwright handles JavaScript-rendered pages that simple `requests` cannot.
- Headless Chromium with Vietnamese locale and realistic User-Agent avoids most
  bot-detection triggers for low-volume crawls.

**Crawl flow**:
1. Navigate to `shopee.vn/search?keyword={name}+{brand}`.
2. Click highest-rated product result (sorted by rating).
3. Scroll to reviews section; iterate through pages (max 5 pages = ~100 reviews).
4. Extract: `content`, `rating` (1–5), `date`, `product_url`.
5. Save each review to MongoDB immediately (streaming save, not batch) to survive partial failures.

**Rate limiting**: `asyncio.sleep(1.5)` between page navigations. One Playwright instance per pipeline run; closed after completion.

**Mock mode** (`MOCK_CRAWLER=true`): Returns 30 hardcoded Vietnamese reviews covering
positive, negative, and neutral examples across two claimed benefits. Enables full
pipeline testing without Shopee access.

**Deduplication**: Before LLM call, SHA-256 hash of `content.strip().lower()` is checked
against existing reviews for the same `product_id`. Duplicates are skipped.

**Alternatives considered**:
- Tiki: Available as Phase 2 source; simpler DOM but fewer beauty reviews.
- Scrapy: More overhead than Playwright for JavaScript-heavy pages.
- Shopee API: No public product-review API available.

---

## 3. NestJS + MongoDB Connection Pattern

**Decision**: `@nestjs/mongoose` with Mongoose schemas; single MongooseModule registered in AppModule.

**Rationale**:
- `@nestjs/mongoose` integrates cleanly with NestJS DI system.
- Mongoose schemas provide type safety and index declaration in code.
- Single connection pool shared across all modules via `MongooseModule.forRoot()`.

**Index declaration**: Use `@Schema({ timestamps: true })` and add `@index` decorators
in schema files. Mongoose will create indexes on app startup.

**Pattern**:
```typescript
// products.schema.ts
@Schema({ timestamps: true, collection: 'products' })
export class Product extends Document { ... }

// app.module.ts
MongooseModule.forRoot(process.env.MONGODB_URI)
```

---

## 4. FastAPI + Motor Async Pattern

**Decision**: Motor `AsyncIOMotorClient` as a module-level singleton initialized on startup.

**Rationale**:
- Motor is the official async MongoDB driver for Python; integrates natively with asyncio.
- Module-level singleton avoids connection overhead per-request.
- FastAPI lifespan events (`@asynccontextmanager`) handle connect/disconnect cleanly.

**Pattern**:
```python
# db/mongo.py
from motor.motor_asyncio import AsyncIOMotorClient

client: AsyncIOMotorClient | None = None

async def connect():
    global client
    client = AsyncIOMotorClient(settings.MONGODB_URI)

def get_db():
    return client["cosmetic_reviews"]
```

---

## 5. Next.js 14 App Router — Server vs Client Boundary

**Decision**: Product list and detail pages are Server Components (fetch on server);
`PipelineStatus` and `ReviewList` (polling/interaction) are Client Components.

**Rationale**:
- Server Components fetch product data directly without exposing API URL to the browser;
  faster initial paint for cached products.
- `PipelineStatus` needs `setInterval` → must be `"use client"`.
- `ReviewList` needs tab state + pagination interaction → `"use client"`.
- `SentimentChart` (Recharts) must be `"use client"` (Recharts requires browser APIs).

**Data flow**:
```
app/products/[id]/page.tsx (Server Component)
  → fetch product from NestJS (server-side)
  → if status === "done": render full detail (pure UI components)
  → if status !== "done": render <PipelineStatus productId={id} /> (Client Component)
```

---

## 6. Tailwind Design Token Configuration

**Decision**: Extend Tailwind theme with semantic token names; no arbitrary values in JSX.

**Token map** (to be placed in `tailwind.config.ts`):
```typescript
colors: {
  canvas: '#010102',
  surface: { 1: '#0f1011', 2: '#141516', 3: '#18191a' },
  hairline: '#23252a',
  'hairline-strong': '#34343a',
  primary: '#5e6ad2',
  'primary-hover': '#828fff',
  'primary-focus': '#5e69d1',
  ink: { DEFAULT: '#f7f8f8', muted: '#d0d6e0', subtle: '#8a8f98', tertiary: '#62666d' },
  success: '#27a644',
},
spacing: {
  xxs: '4px', xs: '8px', sm: '12px', md: '16px',
  lg: '24px', xl: '32px', xxl: '48px', section: '96px',
},
borderRadius: {
  xs: '4px', sm: '6px', md: '8px', lg: '12px',
  xl: '16px', xxl: '24px', pill: '9999px',
},
screens: {
  xs: '480px', sm: '768px', md: '1024px', lg: '1280px', xl: '1440px',
},
```

**Font setup** (globals.css + next/font):
```typescript
import { Inter, JetBrains_Mono } from 'next/font/google'
const inter = Inter({ subsets: ['latin'], weight: ['400','500','600'] })
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400'] })
```
