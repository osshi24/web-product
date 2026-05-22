from __future__ import annotations

from datetime import datetime, timezone
import hashlib
import os
from typing import Any
from uuid import uuid4

from bson import ObjectId
from fastapi import APIRouter, BackgroundTasks
from pymongo.errors import DuplicateKeyError

from db import mongo as db
from models.schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    LinkPipelineRequest,
    SearchPipelineRequest,
    StatusResponse,
)
from services.crawler_api import crawl_product_by_url, crawl_products_by_name
from services.crawler import crawl_shopee
from services.llm import analyze_reviews

router = APIRouter()


class CrawlStartResponse(AnalyzeResponse):
    pass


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


@router.post("/crawl/search", status_code=202, response_model=CrawlStartResponse)
async def start_search_pipeline(
    request: SearchPipelineRequest, background_tasks: BackgroundTasks
) -> CrawlStartResponse:
    task_id = str(uuid4())
    background_tasks.add_task(
        run_search_pipeline,
        task_id,
        request.product_name,
        request.brand or "",
        request.top_n,
        request.claimed_benefits,
    )
    return CrawlStartResponse(task_id=task_id, status="started")


@router.post("/crawl/link", status_code=202, response_model=CrawlStartResponse)
async def start_link_pipeline(
    request: LinkPipelineRequest, background_tasks: BackgroundTasks
) -> CrawlStartResponse:
    task_id = str(uuid4())
    background_tasks.add_task(
        run_link_pipeline,
        task_id,
        request.product_url,
        request.claimed_benefits,
    )
    return CrawlStartResponse(task_id=task_id, status="started")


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


def _sleep_window() -> tuple[float, float]:
    return (
        float(os.getenv("RANDOM_SLEEP_MIN_SECONDS", "2")),
        float(os.getenv("RANDOM_SLEEP_MAX_SECONDS", "5")),
    )


async def _upsert_shopee_product(
    database: Any,
    product: dict[str, Any],
) -> ObjectId | None:
    item_id = product.get("item_id") or product.get("itemId")
    shop_id = product.get("shop_id") or product.get("shopId")
    if not item_id or not shop_id:
        return None

    now = datetime.now(timezone.utc)
    product_doc = {
        **product,
        "item_id": item_id,
        "itemId": item_id,
        "shop_id": shop_id,
        "shopId": shop_id,
        "updatedAt": now,
        "status": "done",
        "step": "done",
        "progress": 100,
    }

    existing = await database.products.find_one(
        {"shop_id": shop_id, "item_id": item_id}
    )
    if existing is not None:
        await database.products.update_one(
            {"_id": existing["_id"]}, {"$set": product_doc}
        )
        return existing["_id"]

    product_doc["createdAt"] = now
    result = await database.products.insert_one(product_doc)
    return result.inserted_id


def _build_rating_doc(
    product_id: ObjectId,
    product: dict[str, Any],
    rating: dict[str, Any],
) -> dict[str, Any]:
    rating_id = rating.get("rating_id") or rating.get("ratingId") or ""
    content = rating.get("content") or ""
    content_hash = rating.get("content_hash") or rating.get("contentHash") or ""
    if not content_hash and content:
        content_hash = hashlib.sha256(content.strip().lower().encode()).hexdigest()

    product_id_str = str(product_id)
    now = datetime.now(timezone.utc)

    return {
        "product_id": product_id_str,
        "productId": product_id_str,
        "rating_id": str(rating_id),
        "ratingId": str(rating_id),
        "source": rating.get("source", "shopee"),
        "content": content,
        "content_hash": content_hash,
        "contentHash": content_hash,
        "rating": rating.get("rating", 0),
        "date": rating.get("date"),
        "raw_url": rating.get("raw_url") or rating.get("rawUrl") or product.get("product_url"),
        "rawUrl": rating.get("raw_url") or rating.get("rawUrl") or product.get("product_url"),
        "sentiment": None,
        "keywords": [],
        "relevantBenefits": [],
        "author": rating.get("author"),
        "author_username": rating.get("author_username"),
        "author_portrait": rating.get("author_portrait"),
        "images": rating.get("images") or [],
        "videos": rating.get("videos") or [],
        "reply": rating.get("reply") or {},
        "detailed_rating": rating.get("detailed_rating") or {},
        "template_tags": rating.get("template_tags") or [],
        "overall_fit": rating.get("overall_fit"),
        "raw_review": rating.get("raw_review") or {},
        "createdAt": now,
        "updatedAt": now,
    }


async def _store_ratings_for_product(
    database: Any,
    product_id: ObjectId,
    product: dict[str, Any],
    ratings: list[dict[str, Any]],
) -> int:
    inserted_count = 0

    for rating in ratings:
        rating_doc = _build_rating_doc(product_id, product, rating)
        rating_id = rating_doc.get("rating_id")
        if not rating_id:
            continue

        existing = await database.reviews.find_one(
            {"product_id": rating_doc["product_id"], "rating_id": rating_id}
        )
        if existing is not None:
            continue

        try:
            await database.reviews.insert_one(rating_doc)
            inserted_count += 1
        except DuplicateKeyError:
            continue

    return inserted_count


async def run_search_pipeline(
    task_id: str,
    product_name: str,
    brand: str,
    top_n: int,
    claimed_benefits: list[str],
) -> None:
    database = db.get_db()
    sleep_min, sleep_max = _sleep_window()
    max_reviews = int(os.getenv("MAX_REVIEWS", "500"))

    try:
        crawled_items = await crawl_products_by_name(
            product_name=product_name,
            brand=brand,
            top_n=top_n,
            max_reviews_per_product=max_reviews,
            sleep_min=sleep_min,
            sleep_max=sleep_max,
        )

        for item in crawled_items:
            product = item.get("product") or {}
            ratings = item.get("ratings") or []
            product_id = await _upsert_shopee_product(database, product)
            if product_id is None:
                continue
            await _store_ratings_for_product(database, product_id, product, ratings)

    except Exception:
        return


async def run_link_pipeline(
    task_id: str,
    product_url: str,
    claimed_benefits: list[str],
) -> None:
    database = db.get_db()
    sleep_min, sleep_max = _sleep_window()
    max_reviews = int(os.getenv("MAX_REVIEWS", "500"))

    try:
        crawled = await crawl_product_by_url(
            product_url=product_url,
            max_reviews_per_product=max_reviews,
            sleep_min=sleep_min,
            sleep_max=sleep_max,
        )
        product = crawled.get("product") or {}
        ratings = crawled.get("ratings") or []

        product_id = await _upsert_shopee_product(database, product)
        if product_id is None:
            return

        await _store_ratings_for_product(database, product_id, product, ratings)

    except Exception:
        return
