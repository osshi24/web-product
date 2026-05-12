# NestJS Public API Contracts

**Base URL**: `http://localhost:4000`
**Prefix**: `/api`
**Response envelope**: all responses wrapped in `{ data, meta }` or `{ error, message, statusCode }`.

---

## GET /api/products

Search and list products.

### Query Parameters

| Param | Type | Default | Description |
| --- | --- | --- | --- |
| `q` | string | — | Keyword search (name or brand) |
| `category` | string | — | Filter by category |
| `brand` | string | — | Filter by brand |
| `page` | number | 1 | Page number |
| `limit` | number | 12 | Items per page |
| `sort` | string | `score_desc` | `score_desc` \| `created_desc` \| `reviews_desc` |

### Response 200

```json
{
  "data": [
    {
      "_id": "664a1b2c...",
      "name": "Vitamin C Serum 30ml",
      "brand": "Some By Mi",
      "category": "serum",
      "overall_score": 7.8,
      "sentiment_ratio": { "positive": 72, "negative": 18, "neutral": 10 },
      "total_reviews": 150,
      "image_url": "https://...",
      "status": "done"
    }
  ],
  "meta": { "total": 42, "page": 1, "limit": 12 }
}
```

---

## GET /api/products/:id

Full product detail including criteria scores.

### Response 200

```json
{
  "data": {
    "_id": "664a1b2c...",
    "name": "Vitamin C Serum 30ml",
    "brand": "Some By Mi",
    "category": "serum",
    "description": "...",
    "claimed_benefits": ["Làm sáng da", "Mờ thâm nám", "Dưỡng ẩm"],
    "image_url": "https://...",
    "overall_score": 7.8,
    "sentiment_ratio": { "positive": 72, "negative": 18, "neutral": 10 },
    "criteria_scores": [
      { "name": "Làm sáng da", "score": 8.2, "positive_count": 87, "negative_count": 12 },
      { "name": "Mờ thâm nám", "score": 6.5, "positive_count": 55, "negative_count": 30 }
    ],
    "source_stats": { "shopee": 150 },
    "total_reviews": 150,
    "status": "done",
    "created_at": "2026-05-12T08:00:00Z",
    "updated_at": "2026-05-12T08:07:43Z"
  },
  "meta": null
}
```

### Response 404

```json
{ "error": "NOT_FOUND", "message": "Không tìm thấy sản phẩm", "statusCode": 404 }
```

---

## GET /api/products/:id/reviews

Paginated, filterable review list for a product.

### Query Parameters

| Param | Type | Default | Description |
| --- | --- | --- | --- |
| `sentiment` | string | — | `positive` \| `negative` \| `neutral` |
| `source` | string | — | `shopee` \| `tiki` |
| `benefit` | string | — | Filter by relevant_benefit name |
| `page` | number | 1 | — |
| `limit` | number | 20 | — |

### Response 200

```json
{
  "data": [
    {
      "_id": "664a1c3d...",
      "content": "Dùng 2 tuần da mình sáng hơn...",
      "source": "shopee",
      "date": "2024-10-15",
      "rating": 5,
      "sentiment": "positive",
      "keywords": ["sáng da", "thấm nhanh"],
      "relevant_benefits": ["Làm sáng da"]
    }
  ],
  "meta": { "total": 108, "page": 1, "limit": 20 }
}
```

---

## POST /api/products/analyze

Submit a product for analysis. Returns immediately.

### Request Body

```json
{
  "name": "Vitamin C Serum 30ml",
  "brand": "Some By Mi",
  "claimed_benefits": ["Làm sáng da", "Mờ thâm nám", "Dưỡng ẩm"]
}
```

| Field | Required | Validation |
| --- | --- | --- |
| `name` | ✅ | non-empty string |
| `brand` | — | optional string |
| `claimed_benefits` | ✅ | string array, min 1 item |

### Response 201 (new product queued)

```json
{
  "data": { "product_id": "664a1b2c...", "status": "pending" },
  "meta": null
}
```

### Response 200 (product already exists)

```json
{
  "data": { "product_id": "664a1b2c...", "status": "done" },
  "meta": null
}
```

### Response 400

```json
{ "error": "VALIDATION_ERROR", "message": "Thiếu tên sản phẩm hoặc công dụng", "statusCode": 400 }
```

---

## GET /api/products/:id/status

Poll pipeline status. Called by frontend every 3 seconds.

### Response 200

```json
{
  "data": {
    "status": "processing",
    "step": "crawling",
    "progress": 30,
    "message": "Đang thu thập bình luận từ Shopee..."
  },
  "meta": null
}
```

| `step` value | `progress` range | `message` (Vietnamese) |
| --- | --- | --- |
| `idle` | 0 | `Đang chuẩn bị...` |
| `crawling` | 10–50 | `Đang thu thập bình luận từ {source}...` |
| `analyzing` | 51–90 | `Đang phân tích {N} bình luận...` |
| `done` | 100 | `Phân tích hoàn tất` |
| `failed` | — | `Phân tích thất bại: {error_message}` |
