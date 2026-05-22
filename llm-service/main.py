from contextlib import asynccontextmanager
from typing import AsyncGenerator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from db import mongo as db
from routers.analyze import router as analyze_router
from routers.demo import router as demo_router


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    await db.connect()
    yield
    await db.disconnect()


app = FastAPI(
    title="LLM Service",
    description="Cosmetic review crawler and LLM analysis service",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analyze_router)
app.include_router(demo_router)


@app.get("/")
async def health_check() -> dict:
    return {"status": "ok"}
