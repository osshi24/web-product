# Implementation Plan: Cosmetic Review Platform MVP

**Branch**: `001-cosmetic-platform` | **Date**: 2026-05-12 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/001-cosmetic-platform/spec.md`

## Summary

Build a three-service Vietnamese cosmetics review platform. Users search for products;
the system automatically crawls e-commerce reviews (Shopee first, Tiki next), runs
OpenAI sentiment + criteria analysis, and displays aggregated scores and classified
comments in a Linear-inspired dark UI. Products not yet in the system can be submitted
for analysis; the pipeline runs asynchronously and the frontend polls for status.

## Technical Context

**Language/Version**: TypeScript (Next.js 14, NestJS 10) + Python 3.11 (FastAPI 0.110+)
**Primary Dependencies**: Mongoose, Motor, OpenAI SDK (gpt-4o-mini), Playwright 1.42+, Recharts 2, Tailwind CSS 3, class-validator, Pydantic v2, httpx
**Storage**: MongoDB 7 (shared — both backend and llm-service connect directly)
**Testing**: No test framework mandated for MVP; `MOCK_CRAWLER=true` env path required for pipeline integration testing
**Target Platform**: Web — Docker Compose for local dev; single-region cloud for production
**Project Type**: Three-service web application (frontend + backend + llm-service)
**Performance Goals**: Cached product page < 2 s; full crawl+LLM pipeline < 10 min
**Constraints**: Crawler 1 req/1.5 s per source; pipeline HTTP response < 500 ms (async); no auth in MVP
**Scale/Scope**: MVP — Vietnamese market, single-user concurrency assumption, no auto-refresh of existing analyses

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Principle | Status | Notes |
| --- | --- | --- | --- |
| Design System | I. Dark Design System | ✅ PASS | Tailwind tokens defined; canvas background; no light mode |
| Service Boundary | II. Three-Service Architecture | ✅ PASS | Exactly frontend / backend / llm-service |
| API Envelope | III. API Contract Consistency | ✅ PASS | Global exception filter planned in backend/src/common/ |
| Pipeline Non-blocking | IV. Async Pipeline Integrity | ✅ PASS | BackgroundTasks + MOCK_CRAWLER=true path |
| Vietnamese UX | V. Vietnamese-First UX | ✅ PASS | All UI strings Vietnamese; no i18n lib |

No violations → Complexity Tracking not required.

## Project Structure

### Documentation (this feature)

```text
specs/001-cosmetic-platform/
├── plan.md         ← this file
├── research.md     ← Phase 0
├── data-model.md   ← Phase 1
├── quickstart.md   ← Phase 1
├── contracts/
│   ├── nestjs-api.md      ← NestJS public API contracts
│   └── fastapi-internal.md ← FastAPI internal contracts
└── tasks.md        ← Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
frontend/
├── app/
│   ├── layout.tsx                 # Root layout: Inter font, canvas bg, top-nav
│   ├── page.tsx                   # Home: hero search + featured products grid
│   └── products/
│       ├── page.tsx               # Product list with sidebar filters
│       └── [id]/
│           └── page.tsx           # Product detail: score, chart, criteria, reviews
├── components/
│   ├── ui/                        # Pure presentational — no fetch
│   │   ├── SearchBar.tsx
│   │   ├── ProductCard.tsx
│   │   ├── ScoreBadge.tsx
│   │   ├── SentimentChart.tsx     # Recharts donut
│   │   ├── CriteriaScores.tsx
│   │   └── ReviewCard.tsx
│   └── features/                  # Client components with logic
│       ├── PipelineStatus.tsx     # Polls /status every 3 s
│       ├── ReviewList.tsx         # Paginated + filtered
│       └── AnalyzeForm.tsx        # Submit new product for analysis
├── lib/
│   └── api.ts                     # All fetch calls — base URL from env
├── tailwind.config.ts             # Design tokens: canvas, surface, ink, primary, success
└── package.json

backend/
├── src/
│   ├── main.ts                    # Bootstrap: ValidationPipe(whitelist:true), CORS
│   ├── app.module.ts
│   ├── common/
│   │   ├── filters/
│   │   │   └── http-exception.filter.ts   # Global @Catch() → envelope format
│   │   └── interceptors/
│   │       └── response-wrapper.interceptor.ts
│   ├── products/
│   │   ├── products.module.ts
│   │   ├── products.controller.ts
│   │   ├── products.service.ts
│   │   ├── dto/
│   │   │   ├── analyze-product.dto.ts
│   │   │   └── query-products.dto.ts
│   │   └── schemas/
│   │       └── product.schema.ts
│   ├── reviews/
│   │   ├── reviews.module.ts
│   │   ├── reviews.controller.ts
│   │   ├── reviews.service.ts
│   │   └── schemas/
│   │       └── review.schema.ts
│   └── pipeline/
│       ├── pipeline.module.ts
│       └── pipeline.service.ts    # HttpService calls to FastAPI
└── package.json

llm-service/
├── main.py                        # FastAPI app, CORS, router registration
├── routers/
│   └── analyze.py                 # POST /analyze, GET /analyze/{id}/status
├── services/
│   ├── crawler.py                 # Playwright + MOCK_CRAWLER mode
│   └── llm.py                     # OpenAI batch calls + scoring logic
├── models/
│   └── schemas.py                 # Pydantic v2 request/response models
├── db/
│   └── mongo.py                   # Motor async client singleton
├── .env
└── requirements.txt

docker-compose.yml
CLAUDE.md
```

**Structure Decision**: Three-service web application. Each service is a standalone directory
at the repository root. MongoDB is shared; no service-owned databases. Docker Compose
orchestrates all four containers (frontend, backend, llm-service, mongodb).
