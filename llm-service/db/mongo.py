from __future__ import annotations

import os
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

_client: AsyncIOMotorClient | None = None
_db: AsyncIOMotorDatabase | None = None


async def connect() -> None:
    global _client, _db
    uri = os.getenv("MONGODB_URI", "mongodb://localhost:27017/cosmetic_reviews")
    db_name = uri.rsplit("/", 1)[-1].split("?")[0]
    _client = AsyncIOMotorClient(uri)
    _db = _client[db_name]
    await _create_indexes()


async def disconnect() -> None:
    global _client
    if _client is not None:
        _client.close()
        _client = None


def get_db() -> AsyncIOMotorDatabase:
    if _db is None:
        raise RuntimeError("Database not connected")
    return _db


async def _create_indexes() -> None:
    db = get_db()
    await db.products.create_index([("name", "text"), ("brand", "text")])
    await db.products.create_index([("brand", 1)])
    await db.products.create_index([("status", 1)])
    await db.products.create_index([("overallScore", -1)])
    await db.products.create_index(
        [("shop_id", 1), ("item_id", 1)], unique=True, sparse=True
    )
    await db.reviews.create_index([("product_id", 1)])
    await db.reviews.create_index([("product_id", 1), ("sentiment", 1)])
    await db.reviews.create_index([("product_id", 1), ("source", 1)])
    await db.reviews.create_index(
        [("product_id", 1), ("content_hash", 1)], unique=True, sparse=True
    )
    await db.reviews.create_index(
        [("product_id", 1), ("rating_id", 1)], unique=True, sparse=True
    )
