# FastAPI Internal API Contracts

**Base URL**: `http://localhost:8000` (internal only — NestJS to FastAPI)
**Never exposed to browser directly.**

---

## POST /analyze

Start the crawl + LLM pipeline for a product. Returns immediately (HTTP 202).
Pipeline runs as a FastAPI `BackgroundTask`.

### Request Body

```json
{
  "product_id": "664a1b2c3d4e5f6a7b8c9d0e",
  "product_name": "Vitamin C Serum 30ml",
  "brand": "Some By Mi",
  "claimed_benefits": ["Làm sáng da", "Mờ thâm nám", "Dưỡng ẩm"]
}
```

### Response 202

```json
{ "task_id": "664a1b2c3d4e5f6a7b8c9d0e", "status": "started" }
```

`task_id` is the same as `product_id`. NestJS uses it to poll status.

---

## GET /analyze/{product_id}/status

NestJS polls this to get pipeline progress.

### Response 200

```json
{
  "product_id": "664a1b2c3d4e5f6a7b8c9d0e",
  "status": "processing",
  "step": "crawling",
  "progress": 30,
  "message": "Đang thu thập bình luận từ Shopee..."
}
```

FastAPI reads `products.status` + internal progress state from MongoDB.

---

## Pipeline State Updates (FastAPI → MongoDB)

FastAPI writes directly to MongoDB during the pipeline. NestJS reads these
fields when forwarding status to the frontend.

### Step: crawling starts
```python
await db.products.update_one(
    {"_id": ObjectId(product_id)},
    {"$set": {"status": "processing", "step": "crawling", "progress": 10}}
)
```

### Step: crawling complete, analyzing starts
```python
await db.products.update_one(
    {"_id": ObjectId(product_id)},
    {"$set": {"step": "analyzing", "progress": 51,
               "source_stats": {"shopee": N}, "total_reviews": N}}
)
```

### Step: done
```python
await db.products.update_one(
    {"_id": ObjectId(product_id)},
    {"$set": {
        "status": "done", "step": "done", "progress": 100,
        "overall_score": score,
        "sentiment_ratio": {...},
        "criteria_scores": [...],
        "updated_at": datetime.utcnow()
    }}
)
```

### Step: failed
```python
await db.products.update_one(
    {"_id": ObjectId(product_id)},
    {"$set": {"status": "failed", "error_message": str(e)}}
)
```

---

## MOCK_CRAWLER=true Behavior

When `MOCK_CRAWLER=true` in environment:

1. `crawler.py` returns a hardcoded list of 30 Vietnamese reviews without launching Playwright.
2. Reviews include a mix of positive (18), negative (8), and neutral (4) examples.
3. Each review references at least one of the `claimed_benefits`.
4. The LLM call still runs normally (uses real OpenAI API) unless `OPENAI_API_KEY` is also mocked.

To skip OpenAI in full mock mode, set `MOCK_LLM=true` as well — returns deterministic scores.
