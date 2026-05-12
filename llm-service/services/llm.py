import asyncio
import json
import os
from typing import Optional

from openai import AsyncOpenAI


def _mock_result(claimed_benefits: list[str]) -> dict:
    """Return a deterministic mock LLM result."""
    base_scores = [6.5, 7.0, 7.5, 8.0, 8.5, 9.0]
    criteria_scores = []
    for i, benefit in enumerate(claimed_benefits):
        score = base_scores[i % len(base_scores)]
        positive_count = int(score * 2)
        negative_count = max(1, 5 - i % 3)
        criteria_scores.append(
            {
                "name": benefit,
                "score": score,
                "positive_count": positive_count,
                "negative_count": negative_count,
            }
        )

    overall_score = 7.5
    if criteria_scores:
        overall_score = round(
            sum(c["score"] for c in criteria_scores) / len(criteria_scores), 2
        )

    return {
        "overall_score": overall_score,
        "criteria_scores": criteria_scores,
        "sentiment_ratio": {"positive": 60, "negative": 25, "neutral": 15},
    }


def _build_prompt(reviews: list[dict], claimed_benefits: list[str]) -> str:
    benefits_text = ", ".join(f'"{b}"' for b in claimed_benefits)
    reviews_text = "\n".join(
        f"{i}. {r['content']}" for i, r in enumerate(reviews)
    )
    return (
        f"Bạn là chuyên gia phân tích đánh giá mỹ phẩm. "
        f"Phân tích các bình luận sau và với mỗi bình luận, trả về JSON:\n"
        f"{{\n"
        f'  "results": [\n'
        f"    {{\n"
        f'      "index": 0,\n'
        f'      "sentiment": "positive|negative|neutral",\n'
        f'      "keywords": ["từ khóa 1", "từ khóa 2"],\n'
        f'      "relevant_benefits": ["công dụng được đề cập từ danh sách"]\n'
        f"    }}\n"
        f"  ]\n"
        f"}}\n"
        f"Công dụng cần đánh giá: [{benefits_text}]\n"
        f"Bình luận:\n{reviews_text}"
    )


def _compute_analysis(
    reviews: list[dict],
    llm_results: list[dict],
    claimed_benefits: list[str],
) -> dict:
    """Compute criteria scores and sentiment ratio from LLM results."""
    sentiment_counts = {"positive": 0, "negative": 0, "neutral": 0}
    benefit_stats: dict[str, dict[str, int]] = {
        b: {"positive": 0, "negative": 0, "total": 0} for b in claimed_benefits
    }

    for item in llm_results:
        idx = item.get("index", 0)
        sentiment = item.get("sentiment", "neutral")
        relevant_benefits = item.get("relevant_benefits", [])

        if sentiment in sentiment_counts:
            sentiment_counts[sentiment] += 1

        for benefit in relevant_benefits:
            # Match against claimed_benefits (case-insensitive)
            for cb in claimed_benefits:
                if cb.lower() in benefit.lower() or benefit.lower() in cb.lower():
                    benefit_stats[cb]["total"] += 1
                    if sentiment == "positive":
                        benefit_stats[cb]["positive"] += 1
                    elif sentiment == "negative":
                        benefit_stats[cb]["negative"] += 1
                    break

    # Compute criteria scores
    criteria_scores = []
    for benefit in claimed_benefits:
        stats = benefit_stats[benefit]
        total = stats["total"]
        pos = stats["positive"]
        neg = stats["negative"]

        if total > 0:
            score = round((pos / total) * 10, 2)
        else:
            score = 0.0

        criteria_scores.append(
            {
                "name": benefit,
                "score": score,
                "positive_count": pos,
                "negative_count": neg,
            }
        )

    # Compute overall score
    if criteria_scores:
        scores_with_data = [c["score"] for c in criteria_scores if c["score"] > 0]
        if scores_with_data:
            overall_score = round(sum(scores_with_data) / len(scores_with_data), 2)
        else:
            overall_score = 0.0
    else:
        overall_score = 0.0

    # Compute sentiment ratio as percentages
    total_classified = sum(sentiment_counts.values())
    if total_classified > 0:
        sentiment_ratio = {
            k: round(v / total_classified * 100, 1)
            for k, v in sentiment_counts.items()
        }
    else:
        sentiment_ratio = {"positive": 0, "negative": 0, "neutral": 0}

    return {
        "overall_score": overall_score,
        "criteria_scores": criteria_scores,
        "sentiment_ratio": sentiment_ratio,
        "llm_results": llm_results,
    }


async def _call_openai_batch(
    client: AsyncOpenAI,
    reviews: list[dict],
    claimed_benefits: list[str],
) -> list[dict]:
    """Call OpenAI API for a single batch of reviews."""
    prompt = _build_prompt(reviews, claimed_benefits)

    response = await client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {
                "role": "system",
                "content": (
                    "Bạn là chuyên gia phân tích đánh giá mỹ phẩm. "
                    "Luôn trả về JSON hợp lệ theo đúng format được yêu cầu."
                ),
            },
            {"role": "user", "content": prompt},
        ],
        response_format={"type": "json_object"},
        temperature=0.1,
    )

    content = response.choices[0].message.content or "{}"
    parsed = json.loads(content)
    return parsed.get("results", [])


async def analyze_reviews(
    product_id: str,
    reviews: list[dict],
    claimed_benefits: list[str],
) -> dict:
    """Analyze reviews using LLM or mock mode.

    Returns:
        {
            overall_score: float,
            criteria_scores: [{name, score, positive_count, negative_count}],
            sentiment_ratio: {positive, negative, neutral},
            llm_results: [{index, sentiment, keywords, relevant_benefits}],
        }
    """
    mock_mode = os.getenv("MOCK_LLM", "false").lower() in ("true", "1", "yes")

    if mock_mode:
        result = _mock_result(claimed_benefits)
        # Add mock llm_results for updating reviews
        result["llm_results"] = [
            {
                "index": i,
                "sentiment": (
                    "positive" if i < int(len(reviews) * 0.6)
                    else "negative" if i < int(len(reviews) * 0.85)
                    else "neutral"
                ),
                "keywords": ["dưỡng ẩm", "sáng da"],
                "relevant_benefits": claimed_benefits[:1] if claimed_benefits else [],
            }
            for i in range(len(reviews))
        ]
        return result

    if not reviews:
        return {
            "overall_score": 0.0,
            "criteria_scores": [
                {"name": b, "score": 0.0, "positive_count": 0, "negative_count": 0}
                for b in claimed_benefits
            ],
            "sentiment_ratio": {"positive": 0, "negative": 0, "neutral": 0},
            "llm_results": [],
        }

    client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))

    # Batch reviews in groups of 20 and run in parallel
    batch_size = 20
    batches = [reviews[i: i + batch_size] for i in range(0, len(reviews), batch_size)]

    # Run all batches in parallel
    batch_tasks = [
        _call_openai_batch(client, batch, claimed_benefits) for batch in batches
    ]
    batch_results = await asyncio.gather(*batch_tasks, return_exceptions=True)

    # Merge results, applying index offsets
    all_results: list[dict] = []
    offset = 0
    for i, result in enumerate(batch_results):
        if isinstance(result, Exception):
            # Fallback for failed batch: mark as neutral
            for j in range(len(batches[i])):
                all_results.append(
                    {
                        "index": offset + j,
                        "sentiment": "neutral",
                        "keywords": [],
                        "relevant_benefits": [],
                    }
                )
        else:
            for item in result:
                item_copy = dict(item)
                item_copy["index"] = offset + item.get("index", 0)
                all_results.append(item_copy)
        offset += len(batches[i])

    return _compute_analysis(reviews, all_results, claimed_benefits)
