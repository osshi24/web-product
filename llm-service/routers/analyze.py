from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, BackgroundTasks

from db import mongo as db
from models.schemas import AnalyzeRequest, AnalyzeResponse, StatusResponse
from services.crawler import crawl_shopee
from services.llm import analyze_reviews

router = APIRouter()


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


@router.post("/analyze", status_code=202, response_model=AnalyzeResponse)
async def start_analyze(
    request: AnalyzeRequest, background_tasks: BackgroundTasks
) -> AnalyzeResponse:
    """Accept an analysis request and start the pipeline as a background task."""
    background_tasks.add_task(
        run_pipeline,
        request.product_id,
        request.product_name,
        request.brand or "",
        request.claimed_benefits,
    )
    return AnalyzeResponse(task_id=request.product_id, status="started")


@router.get("/analyze/{product_id}/status", response_model=StatusResponse)
async def get_status(product_id: str) -> StatusResponse:
    """Return the current pipeline status for a product."""
    database = db.get_db()

    try:
        object_id = ObjectId(product_id)
    except Exception:
        return StatusResponse(
            product_id=product_id,
            status="not_found",
            step="idle",
            progress=0,
            message="ID sản phẩm không hợp lệ",
        )

    doc = await database.products.find_one({"_id": object_id})

    if doc is None:
        return StatusResponse(
            product_id=product_id,
            status="not_found",
            step="idle",
            progress=0,
            message="Không tìm thấy sản phẩm",
        )

    status = doc.get("status", "pending")
    step = doc.get("step", "idle")
    progress = doc.get("progress", 0)

    message = _step_to_message(step, status, doc.get("errorMessage"))

    return StatusResponse(
        product_id=product_id,
        status=status,
        step=step,
        progress=progress,
        message=message,
    )


# ---------------------------------------------------------------------------
# Pipeline
# ---------------------------------------------------------------------------


def _step_to_message(
    step: str, status: str, error_message: str | None = None
) -> str:
    if status == "failed":
        return error_message or "Phân tích thất bại, vui lòng thử lại"
    messages = {
        "idle": "Đang chờ xử lý...",
        "crawling": "Đang thu thập bình luận...",
        "analyzing": "Đang phân tích bằng AI...",
        "done": "Phân tích hoàn tất!",
        "failed": "Phân tích thất bại",
    }
    return messages.get(step, "Đang xử lý...")


async def run_pipeline(
    product_id: str,
    product_name: str,
    brand: str,
    claimed_benefits: list[str],
) -> None:
    """Run the full analysis pipeline as a background task."""
    database = db.get_db()

    try:
        object_id = ObjectId(product_id)
    except Exception:
        return

    async def update_product(**fields: object) -> None:
        fields["updatedAt"] = datetime.now(timezone.utc)
        await database.products.update_one(
            {"_id": object_id}, {"$set": fields}
        )

    try:
        # Step 1: Mark as processing / crawling
        await update_product(
            status="processing",
            step="crawling",
            progress=10,
        )

        # Step 2: Crawl reviews
        raw_reviews = await crawl_shopee(product_name, brand)

        # Step 3: Dedup and insert new reviews
        new_reviews: list[dict] = []
        for review in raw_reviews:
            content_hash = review.get("content_hash", "")
            existing = await database.reviews.find_one(
                {"productId": product_id, "contentHash": content_hash}
            )
            if existing:
                continue

            review_doc = {
                "productId": product_id,
                "source": review.get("source", "shopee"),
                "content": review.get("content", ""),
                "contentHash": content_hash,
                "date": review.get("date"),
                "rating": review.get("rating"),
                "rawUrl": review.get("raw_url"),
                "sentiment": None,
                "keywords": [],
                "relevantBenefits": [],
            }
            try:
                result = await database.reviews.insert_one(review_doc)
                review_doc["_id"] = result.inserted_id
                new_reviews.append(review_doc)
            except Exception:
                # Duplicate key — skip silently
                continue

        # Count all reviews for this product
        total_reviews = await database.reviews.count_documents(
            {"productId": product_id}
        )

        # Step 4: Update progress to analyzing stage
        await update_product(
            step="analyzing",
            progress=51,
            sourceStats={"shopee": len(raw_reviews)},
            totalReviews=total_reviews,
        )

        # Step 5: LLM analysis — only on unanalyzed reviews
        reviews_to_analyze = [
            r for r in new_reviews if r.get("sentiment") is None
        ]

        analysis = await analyze_reviews(
            product_id, reviews_to_analyze, claimed_benefits
        )

        # Step 6: Update individual review docs with LLM results
        llm_results = analysis.get("llm_results", [])
        for item in llm_results:
            idx = item.get("index", -1)
            if idx < 0 or idx >= len(reviews_to_analyze):
                continue
            review_doc = reviews_to_analyze[idx]
            review_id = review_doc.get("_id")
            if review_id is None:
                continue
            await database.reviews.update_one(
                {"_id": review_id},
                {
                    "$set": {
                        "sentiment": item.get("sentiment", "neutral"),
                        "keywords": item.get("keywords", []),
                        "relevantBenefits": item.get("relevant_benefits", []),
                    }
                },
            )

        # Step 7: Update product with final results
        criteria_scores = [
            {
                "name": c["name"],
                "score": c["score"],
                "positive_count": c["positive_count"],
                "negative_count": c["negative_count"],
            }
            for c in analysis.get("criteria_scores", [])
        ]

        await update_product(
            status="done",
            step="done",
            progress=100,
            overallScore=analysis.get("overall_score", 0.0),
            sentimentRatio=analysis.get("sentiment_ratio", {}),
            criteriaScores=criteria_scores,
            totalReviews=total_reviews,
        )

    except Exception as exc:
        error_msg = str(exc)
        try:
            await update_product(
                status="failed",
                step="failed",
                errorMessage=error_msg,
            )
        except Exception:
            pass
