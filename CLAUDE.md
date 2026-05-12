# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**Cosmetic Review Platform** — a Vietnamese-market product review aggregator for cosmetics. Users search for products; the system crawls reviews from e-commerce sources, runs LLM sentiment analysis, and scores products against manufacturer-claimed benefits.

## Architecture

Three services communicate via HTTP only — no message queues, no shared in-process state:

```
frontend/   (Next.js 14, :3000)  →  backend/      (NestJS, :4000)
                                      ↓ HTTP internal
                                  llm-service/  (FastAPI, :8000)
                                      ↓
                                  MongoDB (:27017, shared)
```

- **frontend/** — rendering and polling only; zero business logic.
- **backend/** — API gateway, product/review CRUD, pipeline orchestration. Never contains crawl or LLM logic.
- **llm-service/** — crawler (Playwright) + LLM (OpenAI) + pipeline execution. Never exposed directly to the browser.

The browser talks only to NestJS. NestJS calls FastAPI to start the pipeline and poll its status.

## Dev Commands

Start all services (requires Docker):
```bash
docker-compose up
```

Per-service (without Docker):
```bash
# frontend
cd frontend && npm install && npm run dev        # :3000

# backend
cd backend && npm install && npm run start:dev   # :4000

# llm-service
cd llm-service && pip install -r requirements.txt
uvicorn main:app --reload --port 8000            # :8000

# MongoDB — must be running locally or via Docker
docker run -p 27017:27017 mongo:7
```

Install Playwright browsers (llm-service, first time only):
```bash
cd llm-service && playwright install chromium
```

Use `MOCK_CRAWLER=true` in `llm-service/.env` to bypass Playwright during development and test the full pipeline end-to-end with stub data.

## Key Env Vars

| File | Var | Notes |
| --- | --- | --- |
| `frontend/.env.local` | `NEXT_PUBLIC_API_URL` | NestJS base URL |
| `backend/.env` | `MONGODB_URI`, `LLM_SERVICE_URL` | FastAPI internal URL |
| `llm-service/.env` | `MONGODB_URI`, `OPENAI_API_KEY`, `MOCK_CRAWLER` | |

## API Contract (NestJS → Browser)

All responses MUST use this envelope — enforced by a global `@Catch()` filter:

```
Success single:     { "data": {...},  "meta": null }
Success collection: { "data": [...],  "meta": { "total", "page", "limit" } }
Error:              { "error": "UPPER_SNAKE", "message": "Vietnamese string", "statusCode": N }
```

Approved error codes: `NOT_FOUND` · `VALIDATION_ERROR` · `ALREADY_EXISTS` · `PIPELINE_FAILED` · `INTERNAL_ERROR`

## Pipeline Flow

1. `POST /api/products/analyze` (NestJS) — creates product document (`status: pending`), calls FastAPI `POST /analyze`.
2. FastAPI returns HTTP 202 immediately; pipeline runs as a `BackgroundTask`.
3. FastAPI steps: crawl sources with `asyncio.gather()` → save raw reviews to MongoDB → LLM batch analysis → update product document → `status: done`.
4. Frontend polls `GET /api/products/:id/status` every 3 s, stops on `done` or `failed`.
5. Partial crawler failure: continue with collected reviews, record `error_message`, do not abort.

## MongoDB

Two collections, shared between NestJS (Mongoose) and FastAPI (Motor):

- **products** — `name`, `brand`, `category`, `claimed_benefits[]`, `overall_score`, `sentiment_ratio`, `criteria_scores[]`, `status` (pending|processing|done|failed), `error_message`
- **reviews** — `product_id`, `source`, `content`, `sentiment` (positive|negative|neutral), `keywords[]`, `rating`, `date`

Required indexes: `products.name`, `products.brand`, `reviews.product_id`, `reviews.sentiment`.

## Frontend Component Layers

```
app/               ← Server Components — fetch data, compose layout
components/ui/     ← Pure presentational — props only, no fetch
components/features/ ← Client Components with logic or API calls
lib/api.ts         ← ALL fetch calls live here; no hardcoded URLs elsewhere
```

Polling components (`PipelineStatus`) use `useEffect` + `setInterval`; stop on terminal status.

## Design System Rules

Linear-inspired dark system (see `description/style.md` for full tokens). Non-negotiable:

- Background: `canvas` (#010102) — not #000000.
- Accent `primary` (#5e6ad2) only on: primary CTA, focus rings, score badges > 7.
- Hierarchy via surface ladder (surface-1/2/3) — no `box-shadow`.
- Light mode is permanently out of scope.
- No second accent color (no pink, orange, yellow).
- Tailwind classes MUST use token names (`bg-surface-1`, `text-ink`) — no inline hex.
- Fonts: Inter replaces Linear Display; JetBrains Mono replaces Linear Mono.

Score badge colors: `score > 7` → success green · `5–7` → primary lavender · `< 5` → surface-2/muted.

## Naming Conventions

| Context | Convention |
| --- | --- |
| React components | PascalCase |
| Next.js pages | lowercase (`app/products/page.tsx`) |
| NestJS files | kebab-case |
| Python files | snake_case |
| API endpoints | kebab-case, plural (`/api/criteria-scores`) |
| MongoDB collections | plural lowercase |
| TS variables/functions | camelCase |
| TS/Python constants | UPPER_SNAKE_CASE |

## NestJS Rules

- `ValidationPipe` global in `main.ts` with `whitelist: true`.
- Validation only in DTO classes (`class-validator`) — never in service layer.
- Throw `@nestjs/common` exceptions (`NotFoundException`, `ConflictException`, etc.) — never raw `Error`.

## FastAPI Rules

- All models: Pydantic v2 `BaseModel`.
- Use `Optional[str]` not `str | None`.
- All DB (Motor) and HTTP (httpx) calls must be `async/await`.
- Multi-source crawl: `asyncio.gather()` — never a sequential loop.
- Playwright: headless, 30 s timeout, rate-limit to 1 req/1.5 s per source.

## Speckit Workflow

This project uses speckit for feature management. Active spec: `specs/001-cosmetic-platform/`.

| Command | Purpose |
| --- | --- |
| `/speckit-specify` | Create feature spec from description |
| `/speckit-plan` | Generate implementation plan |
| `/speckit-tasks` | Break plan into tasks |
| `/speckit-constitution` | Update project constitution |

Constitution (governance doc): `.specify/memory/constitution.md` v1.1.0 — supersedes all other practices.

## Reference Docs

| File | Contents |
| --- | --- |
| `description/agent-spec.md` | Full technical spec: folder structure, API contracts, MongoDB schemas, pipeline pseudocode, Docker Compose, dependency lists, implementation order |
| `description/CONVENTIONS.md` | Complete design tokens, component specs (ProductCard, ReviewCard, SentimentChart, PipelineStatus), NestJS/FastAPI patterns |
| `description/style.md` | Raw Linear design system tokens |
| `specs/001-cosmetic-platform/spec.md` | User stories, acceptance criteria, functional requirements |

## Active Technologies
- TypeScript (Next.js 14, NestJS 10) + Python 3.11 (FastAPI 0.110+) + Mongoose, Motor, OpenAI SDK (gpt-4o-mini), Playwright 1.42+, Recharts 2, Tailwind CSS 3, class-validator, Pydantic v2, httpx (001-cosmetic-platform)
- MongoDB 7 (shared — both backend and llm-service connect directly) (001-cosmetic-platform)

## Recent Changes
- 001-cosmetic-platform: Added TypeScript (Next.js 14, NestJS 10) + Python 3.11 (FastAPI 0.110+) + Mongoose, Motor, OpenAI SDK (gpt-4o-mini), Playwright 1.42+, Recharts 2, Tailwind CSS 3, class-validator, Pydantic v2, httpx
