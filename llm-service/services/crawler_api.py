from __future__ import annotations

import asyncio
import hashlib
import os
import random
import re
from datetime import datetime, timezone
from typing import Any

import httpx

SHOPEE_BASE_URL = "https://shopee.vn"


def _make_hash(content: str) -> str:
    return hashlib.sha256(content.strip().lower().encode()).hexdigest()


def _image_url(image_id: str | None) -> str | None:
    if not image_id:
        return None
    if image_id.startswith("http://") or image_id.startswith("https://"):
        return image_id
    return f"https://down-vn.img.susercontent.com/file/{image_id}"


async def _random_sleep(min_seconds: float, max_seconds: float) -> None:
    delay = random.uniform(min_seconds, max_seconds)
    await asyncio.sleep(delay)


def _normalize_price(value: Any) -> float | int | None:
    if value is None:
        return None
    try:
        price = float(value)
    except Exception:
        return None
    if price >= 1000000:
        return round(price / 100000, 2)
    return round(price, 2)


def _extract_description(detail_item: dict[str, Any]) -> tuple[list[dict[str, Any]], str]:
    rich_text = detail_item.get("rich_text_description") or {}
    blocks: list[dict[str, Any]] = []
    lines: list[str] = []

    for paragraph in rich_text.get("paragraph_list", []):
        block = {
            "type": paragraph.get("type"),
            "text": paragraph.get("text"),
            "img_id": paragraph.get("img_id"),
            "ratio": paragraph.get("ratio"),
            "description_type": paragraph.get("description_type"),
        }
        blocks.append(block)
        text = paragraph.get("text")
        if text:
            lines.append(text)

    return blocks, "\n".join(lines).strip()


def _dedupe_product_key(item_id: Any, shop_id: Any) -> tuple[str, str] | None:
    if not item_id or not shop_id:
        return None
    return str(item_id), str(shop_id)


def _parse_product_url(product_url: str) -> tuple[str, str]:
    match = re.search(r"-i\.(\d+)\.(\d+)", product_url)
    if match:
        return match.group(2), match.group(1)
    raise ValueError("Không parse được item_id/shop_id từ link Shopee")


async def _get_with_retries(
    client: httpx.AsyncClient,
    url: str,
    params: dict[str, Any] | None = None,
    headers: dict[str, str] | None = None,
    retries: int = 3,
    timeout: float = 20.0,
) -> dict[str, Any]:
    last_error: Exception | None = None

    for attempt in range(1, retries + 1):
        try:
            response = await client.get(
                url, params=params, headers=headers, timeout=timeout
            )
            response.raise_for_status()
            payload = response.json()
            if isinstance(payload, dict):
                return payload
            return {}
        except Exception as exc:
            last_error = exc
            if attempt < retries:
                await asyncio.sleep(0.75 * attempt)

    if last_error is not None:
        raise last_error
    return {}


def _build_headers() -> dict[str, str]:
    return {
        "accept": "application/json",
        "accept-language": "vi,en;q=0.9",
        "user-agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/120.0.0.0 Safari/537.36"
        ),
        "x-api-source": "pc",
        "x-shopee-language": os.getenv("SHOPEE_LANGUAGE", "vi"),
    }


async def _search_products(
    client: httpx.AsyncClient,
    query: str,
    top_n: int,
    headers: dict[str, str],
) -> list[dict[str, Any]]:
    search_url = f"{SHOPEE_BASE_URL}/api/v4/search/search_items"
    params = {
        "keyword": query,
        "limit": max(top_n, 10),
        "newest": 0,
        "order": "desc",
        "page_type": "search",
        "scenario": "PAGE_MALL_SEARCH",
        "source": "SRP",
        "version": 2,
    }
    payload = await _get_with_retries(client, search_url, params=params, headers=headers)
    items = payload.get("items", []) if isinstance(payload, dict) else []

    results: list[dict[str, Any]] = []
    seen: set[tuple[str, str]] = set()
    for item in items:
        if not isinstance(item, dict):
            continue
        basic = item.get("item_basic") or item
        item_id = basic.get("itemid") or basic.get("item_id")
        shop_id = basic.get("shopid") or basic.get("shop_id")
        key = _dedupe_product_key(item_id, shop_id)
        if not key or key in seen:
            continue
        seen.add(key)
        results.append(basic)
        if len(results) >= top_n:
            break

    return results


async def _fetch_product_detail(
    client: httpx.AsyncClient,
    item_id: Any,
    shop_id: Any,
    headers: dict[str, str],
) -> dict[str, Any]:
    detail_url = f"{SHOPEE_BASE_URL}/api/v4/pdp/get_pc"
    params = {
        "item_id": item_id,
        "shop_id": shop_id,
        "tz_offset_in_minutes": 420,
        "detail_level": 0,
        "incoming_pdp_page_source": 0,
        "incoming_pdp_page_scenario": 0,
    }
    payload = await _get_with_retries(client, detail_url, params=params, headers=headers)
    return payload.get("data", {}).get("item", {}) if isinstance(payload, dict) else {}


async def _fetch_product_ratings(
    client: httpx.AsyncClient,
    item_id: Any,
    shop_id: Any,
    headers: dict[str, str],
    max_reviews: int,
    sleep_min: float,
    sleep_max: float,
) -> list[dict[str, Any]]:
    ratings_url = f"{SHOPEE_BASE_URL}/api/v2/item/get_ratings"
    ratings: list[dict[str, Any]] = []
    limit = min(50, max_reviews)
    offset = 0

    while len(ratings) < max_reviews:
        params = {
            "filter": 0,
            "flag": 1,
            "limit": limit,
            "offset": offset,
            "type": 0,
            "exclude_filter": 1,
            "filter_size": 0,
            "fold_filter": 0,
            "relevant_reviews": "false",
            "request_source": 2,
            "need_translation": 1,
            "shopid": shop_id,
            "itemid": item_id,
            "preferred_item_shop_id": shop_id,
            "preferred_item_item_id": item_id,
            "preferred_item_include_type": 1,
        }

        payload = await _get_with_retries(client, ratings_url, params=params, headers=headers)
        data = payload.get("data", {}) if isinstance(payload, dict) else {}
        page_ratings = data.get("ratings") or []
        if not page_ratings:
            break

        for review in page_ratings:
            if not isinstance(review, dict):
                continue
            ratings.append(review)
            if len(ratings) >= max_reviews:
                break

        if len(page_ratings) < limit:
            break

        offset += limit
        await _random_sleep(sleep_min, sleep_max)

    return ratings


def _normalize_product(
    detail_item: dict[str, Any],
    search_item: dict[str, Any] | None = None,
    product_url: str | None = None,
) -> dict[str, Any]:
    search_item = search_item or {}
    item_id = detail_item.get("item_id") or search_item.get("itemid") or search_item.get("item_id")
    shop_id = detail_item.get("shop_id") or search_item.get("shopid") or search_item.get("shop_id")
    title = detail_item.get("title") or search_item.get("name") or search_item.get("title") or ""
    brand = detail_item.get("brand") or search_item.get("brand") or ""

    images_raw = detail_item.get("images") or []
    if not images_raw and detail_item.get("image"):
        images_raw = [detail_item.get("image")]
    images = [img for img in (_image_url(image_id) for image_id in images_raw) if img]

    description_blocks, description_text = _extract_description(detail_item)
    attributes = detail_item.get("attributes") or []

    if not product_url:
        slug = re.sub(r"\s+", "-", title.strip())[:120]
        product_url = f"{SHOPEE_BASE_URL}/{slug}-i.{shop_id}.{item_id}" if item_id and shop_id else ""

    item_rating = detail_item.get("item_rating") or {}

    return {
        "item_id": item_id,
        "itemId": item_id,
        "shop_id": shop_id,
        "shopId": shop_id,
        "title": title,
        "name": title,
        "brand": brand,
        "category_id": detail_item.get("cat_id") or search_item.get("catid"),
        "catId": detail_item.get("cat_id") or search_item.get("catid"),
        "price": _normalize_price(detail_item.get("price")),
        "price_min": _normalize_price(detail_item.get("price_min")),
        "price_max": _normalize_price(detail_item.get("price_max")),
        "price_before_discount": _normalize_price(detail_item.get("price_before_discount")),
        "discount": detail_item.get("discount"),
        "rating_star": item_rating.get("rating_star"),
        "sold": detail_item.get("sold") or search_item.get("sold"),
        "historical_sold": detail_item.get("historical_sold") or search_item.get("historical_sold"),
        "shop_location": detail_item.get("shop_location"),
        "image": detail_item.get("image") or search_item.get("image"),
        "image_ids": images_raw,
        "images": images,
        "product_url": product_url,
        "productUrl": product_url,
        "description": description_text,
        "descriptionText": description_text,
        "description_blocks": description_blocks,
        "descriptionBlocks": description_blocks,
        "attributes": attributes,
        "source": "shopee",
        "raw_detail": detail_item,
        "raw_search": search_item,
        "crawled_at": datetime.now(timezone.utc).isoformat(),
    }


def _normalize_rating(
    review: dict[str, Any],
    product_meta: dict[str, Any],
) -> dict[str, Any]:
    rating_id = review.get("cmtid") or review.get("rating_id") or review.get("comment_id")
    content = review.get("comment") or review.get("content") or ""
    ctime = review.get("ctime") or review.get("mtime") or review.get("submit_time")

    try:
        date_value = (
            datetime.fromtimestamp(int(ctime), tz=timezone.utc).isoformat()
            if ctime
            else ""
        )
    except Exception:
        date_value = str(ctime) if ctime is not None else ""

    images = review.get("images") or []
    videos = review.get("videos") or []
    reply = review.get("ItemRatingReply") or {}

    normalized_images = [img for img in (_image_url(image_id) for image_id in images) if img]

    return {
        "rating_id": str(rating_id) if rating_id is not None else "",
        "ratingId": str(rating_id) if rating_id is not None else "",
        "product_id": "",
        "productId": "",
        "product_item_id": product_meta.get("item_id") or product_meta.get("itemId"),
        "product_shop_id": product_meta.get("shop_id") or product_meta.get("shopId"),
        "source": "shopee",
        "content": content,
        "content_hash": _make_hash(content) if content else "",
        "contentHash": _make_hash(content) if content else "",
        "rating": review.get("rating") or review.get("rating_star") or 0,
        "date": date_value,
        "raw_url": product_meta.get("product_url") or product_meta.get("productUrl") or "",
        "rawUrl": product_meta.get("product_url") or product_meta.get("productUrl") or "",
        "author": review.get("author_username") or review.get("userid"),
        "author_username": review.get("author_username"),
        "author_portrait": review.get("author_portrait"),
        "images": normalized_images,
        "videos": videos,
        "reply": reply,
        "detailed_rating": review.get("detailed_rating") or {},
        "template_tags": review.get("template_tags") or [],
        "is_repeated_purchase": review.get("is_repeated_purchase"),
        "overall_fit": review.get("overall_fit"),
        "region": review.get("region"),
        "raw_review": review,
    }


async def crawl_products_by_name(
    product_name: str,
    brand: str = "",
    top_n: int = 5,
    max_reviews_per_product: int = 500,
    sleep_min: float = 2.0,
    sleep_max: float = 5.0,
) -> list[dict[str, Any]]:
    query = f"{brand} {product_name}".strip()
    headers = _build_headers()

    async with httpx.AsyncClient() as client:
        search_items = await _search_products(client, query, top_n, headers)
        crawled: list[dict[str, Any]] = []

        for search_item in search_items:
            item_id = search_item.get("itemid") or search_item.get("item_id")
            shop_id = search_item.get("shopid") or search_item.get("shop_id")
            if not item_id or not shop_id:
                continue

            await _random_sleep(sleep_min, sleep_max)
            detail_item = await _fetch_product_detail(client, item_id, shop_id, headers)
            normalized_product = _normalize_product(detail_item, search_item=search_item)

            await _random_sleep(sleep_min, sleep_max)
            ratings = await _fetch_product_ratings(
                client=client,
                item_id=item_id,
                shop_id=shop_id,
                headers=headers,
                max_reviews=max_reviews_per_product,
                sleep_min=sleep_min,
                sleep_max=sleep_max,
            )

            normalized_ratings = [
                _normalize_rating(review, normalized_product) for review in ratings
            ]

            crawled.append(
                {
                    "product": normalized_product,
                    "ratings": normalized_ratings,
                    "search_item": search_item,
                }
            )

            await _random_sleep(sleep_min, sleep_max)

        return crawled


async def crawl_product_by_url(
    product_url: str,
    max_reviews_per_product: int = 500,
    sleep_min: float = 2.0,
    sleep_max: float = 5.0,
) -> dict[str, Any]:
    item_id, shop_id = _parse_product_url(product_url)
    headers = _build_headers()

    async with httpx.AsyncClient() as client:
        await _random_sleep(sleep_min, sleep_max)
        detail_item = await _fetch_product_detail(client, item_id, shop_id, headers)
        normalized_product = _normalize_product(
            detail_item,
            search_item={"itemid": item_id, "shopid": shop_id},
            product_url=product_url,
        )

        await _random_sleep(sleep_min, sleep_max)
        ratings = await _fetch_product_ratings(
            client=client,
            item_id=item_id,
            shop_id=shop_id,
            headers=headers,
            max_reviews=max_reviews_per_product,
            sleep_min=sleep_min,
            sleep_max=sleep_max,
        )

        normalized_ratings = [
            _normalize_rating(review, normalized_product) for review in ratings
        ]

        return {
            "product": normalized_product,
            "ratings": normalized_ratings,
        }
