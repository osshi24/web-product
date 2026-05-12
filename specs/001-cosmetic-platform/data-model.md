# Data Model: Cosmetic Review Platform MVP

**Branch**: `001-cosmetic-platform` | **Date**: 2026-05-12

---

## Overview

Two MongoDB collections shared between NestJS (Mongoose) and FastAPI (Motor).
No joins — `product_id` string references are resolved in application code.

```
products ─── (1:N) ─── reviews
```

---

## Collection: `products`

Represents a cosmetic product with its analysis results.

### Fields

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `_id` | ObjectId | auto | MongoDB document ID |
| `name` | String | ✅ | Product name (trimmed, stored as-is) |
| `brand` | String | ✅ | Brand name |
| `category` | String | ✅ | Category (serum, kem dưỡng, son,...) |
| `description` | String | — | Short description |
| `claimed_benefits` | String[] | ✅ | Manufacturer-claimed benefits (user-entered) |
| `image_url` | String | — | Product image URL (crawled or null) |
| `overall_score` | Number | — | Aggregate score 0–10, null until analysis done |
| `sentiment_ratio` | Object | — | `{ positive, negative, neutral }` as percentages |
| `criteria_scores` | Object[] | — | Array of `{ name, score, positive_count, negative_count }` |
| `source_stats` | Object | — | `{ shopee: N, tiki: N }` review counts per source |
| `total_reviews` | Number | — | Total reviews analyzed |
| `status` | String | ✅ | Enum: `pending` \| `processing` \| `done` \| `failed` |
| `error_message` | String | — | Set on `failed`; null otherwise |
| `createdAt` | Date | auto | Mongoose timestamps |
| `updatedAt` | Date | auto | Mongoose timestamps |

### Validation Rules

- `name` + `brand` combination is treated as unique for deduplication (case-insensitive match in service layer, not DB unique index — to allow minor variations).
- `claimed_benefits` must have at least 1 entry for analysis to proceed.
- `status` transitions: `pending` → `processing` → `done | failed`. No backward transitions.
- `overall_score` MUST be null when `status` is `pending` or `processing`.

### Indexes

```javascript
db.products.createIndex({ name: "text", brand: "text" })  // full-text search
db.products.createIndex({ brand: 1 })
db.products.createIndex({ status: 1 })
db.products.createIndex({ overall_score: -1 })
```

### Example Document

```json
{
  "_id": "664a1b2c3d4e5f6a7b8c9d0e",
  "name": "Vitamin C Serum 30ml",
  "brand": "Some By Mi",
  "category": "serum",
  "description": "Serum dưỡng sáng da chứa 10% Vitamin C",
  "claimed_benefits": ["Làm sáng da", "Mờ thâm nám", "Dưỡng ẩm"],
  "image_url": "https://...",
  "overall_score": 7.8,
  "sentiment_ratio": { "positive": 72, "negative": 18, "neutral": 10 },
  "criteria_scores": [
    { "name": "Làm sáng da", "score": 8.2, "positive_count": 87, "negative_count": 12 },
    { "name": "Mờ thâm nám", "score": 6.5, "positive_count": 55, "negative_count": 30 },
    { "name": "Dưỡng ẩm", "score": 8.9, "positive_count": 95, "negative_count": 8 }
  ],
  "source_stats": { "shopee": 150, "tiki": 0 },
  "total_reviews": 150,
  "status": "done",
  "error_message": null,
  "createdAt": "2026-05-12T08:00:00Z",
  "updatedAt": "2026-05-12T08:07:43Z"
}
```

---

## Collection: `reviews`

Represents a single user review collected from one source, after LLM classification.

### Fields

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `_id` | ObjectId | auto | MongoDB document ID |
| `product_id` | String | ✅ | Stringified `products._id` |
| `source` | String | ✅ | Enum: `shopee` \| `tiki` \| `lazada` \| `forum` |
| `content` | String | ✅ | Raw review text |
| `content_hash` | String | ✅ | SHA-256 of `content.trim().lower()` for dedup |
| `date` | Date | — | Original review date (null if unavailable) |
| `rating` | Number | — | 1–5 star rating (null if unavailable) |
| `sentiment` | String | — | `positive` \| `negative` \| `neutral` \| null (pre-LLM) |
| `keywords` | String[] | — | Key phrases extracted by LLM |
| `relevant_benefits` | String[] | — | Claimed benefits this review mentions |
| `raw_url` | String | — | Source URL of the review |
| `createdAt` | Date | auto | Mongoose timestamps |

### Validation Rules

- `content_hash` is unique per `product_id` — duplicates skipped before insertion.
- `sentiment` is null immediately after crawl; updated after LLM step.
- `relevant_benefits` values must be a subset of `products.claimed_benefits`.

### Indexes

```javascript
db.reviews.createIndex({ product_id: 1 })
db.reviews.createIndex({ product_id: 1, sentiment: 1 })
db.reviews.createIndex({ product_id: 1, source: 1 })
db.reviews.createIndex({ product_id: 1, content_hash: 1 }, { unique: true })
```

### Example Document

```json
{
  "_id": "664a1c3d4e5f6a7b8c9d0e1f",
  "product_id": "664a1b2c3d4e5f6a7b8c9d0e",
  "source": "shopee",
  "content": "Dùng 2 tuần da mình sáng hơn rõ rệt, không bị kích ứng. Mùi dễ chịu, thấm nhanh.",
  "content_hash": "a3f1bc...",
  "date": "2024-10-15T00:00:00Z",
  "rating": 5,
  "sentiment": "positive",
  "keywords": ["sáng da", "không kích ứng", "thấm nhanh"],
  "relevant_benefits": ["Làm sáng da", "Dưỡng ẩm"],
  "raw_url": "https://shopee.vn/...",
  "createdAt": "2026-05-12T08:03:21Z"
}
```

---

## State Machine: Product Status

```
[User submits]
      ↓
  pending
      ↓ (FastAPI receives)
  processing ──── step: crawling
      ↓           step: analyzing
   done ──────── overallScore set, sentimentRatio set, criteriaScores set
      OR
   failed ─────── errorMessage set, partialResults may exist
```

**Key invariant**: A product in `done` status MUST have `overall_score !== null`.
A product in `failed` status MAY have partial `reviews` in the collection.

---

## Mongoose Schema Declarations (NestJS)

```typescript
// product.schema.ts
@Schema({ timestamps: true, collection: 'products' })
export class Product {
  @Prop({ required: true }) name: string;
  @Prop({ required: true }) brand: string;
  @Prop({ required: true }) category: string;
  @Prop() description: string;
  @Prop({ type: [String], required: true }) claimedBenefits: string[];
  @Prop() imageUrl: string;
  @Prop() overallScore: number;
  @Prop({ type: Object }) sentimentRatio: Record<string, number>;
  @Prop({ type: [Object] }) criteriaScores: CriteriaScore[];
  @Prop({ type: Object }) sourceStats: Record<string, number>;
  @Prop({ default: 0 }) totalReviews: number;
  @Prop({ enum: ['pending','processing','done','failed'], default: 'pending' })
  status: string;
  @Prop() errorMessage: string;
}
```

```typescript
// review.schema.ts
@Schema({ timestamps: true, collection: 'reviews' })
export class Review {
  @Prop({ required: true }) productId: string;
  @Prop({ enum: ['shopee','tiki','lazada','forum'], required: true }) source: string;
  @Prop({ required: true }) content: string;
  @Prop({ required: true }) contentHash: string;
  @Prop() date: Date;
  @Prop() rating: number;
  @Prop({ enum: ['positive','negative','neutral'] }) sentiment: string;
  @Prop({ type: [String] }) keywords: string[];
  @Prop({ type: [String] }) relevantBenefits: string[];
  @Prop() rawUrl: string;
}
```

---

## Pydantic Models (FastAPI)

```python
# models/schemas.py
class CriteriaScore(BaseModel):
    name: str
    score: Optional[float]
    positive_count: int
    negative_count: int

class AnalyzeRequest(BaseModel):
    product_id: str
    product_name: str
    brand: Optional[str] = None
    claimed_benefits: list[str]

class AnalyzeResponse(BaseModel):
    task_id: str
    status: str

class StatusResponse(BaseModel):
    product_id: str
    status: str
    step: str
    progress: int
    message: str

class ReviewDoc(BaseModel):
    id: str
    content: str
    source: str
    sentiment: Optional[str]
    keywords: list[str]
    relevant_benefits: list[str]
```
