---

description: "Task list for Cosmetic Review Platform MVP"
---

# Tasks: Cosmetic Review Platform MVP

**Input**: Design documents from `/specs/001-cosmetic-platform/`
**Prerequisites**: plan.md ✅ spec.md ✅ research.md ✅ data-model.md ✅ contracts/ ✅

**Tests**: Not requested — no test tasks generated.

**Organization**: Tasks are grouped by user story to enable independent implementation
and testing. Each story delivers a usable increment.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no shared dependencies)
- **[Story]**: Which user story — US1, US2, US3

---

## Phase 1: Setup

**Purpose**: Initialize all three service projects and shared configuration.

- [ ] T001 Create top-level directory structure: `frontend/`, `backend/`, `llm-service/` at repository root per plan.md
- [ ] T002 Initialize Next.js 14 project in `frontend/` with App Router, TypeScript, Tailwind CSS 3: `npx create-next-app@14 frontend --ts --tailwind --app --no-src-dir`
- [ ] T003 [P] Initialize NestJS 10 project in `backend/`: `npx @nestjs/cli new backend --package-manager npm`
- [ ] T004 [P] Initialize FastAPI project in `llm-service/`: create `requirements.txt` with fastapi, uvicorn, motor, openai, playwright, beautifulsoup4, python-dotenv, httpx, pydantic (v2)
- [ ] T005 Create `docker-compose.yml` at repository root with four services: mongodb (mongo:7, port 27017), backend (:4000), llm-service (:8000), frontend (:3000) with correct depends_on and env mappings
- [ ] T006 Configure `frontend/tailwind.config.ts` with full design token extension: colors (canvas, surface 1/2/3, hairline, primary, ink, success), spacing (xxs–section), borderRadius (xs–pill), screens (xs–xl) per research.md §6
- [ ] T007 Create `.env.example` files for `frontend/`, `backend/`, and `llm-service/` documenting all required env vars

---

## Phase 2: Foundational

**Purpose**: Core infrastructure that ALL user stories depend on. MUST be complete before any story work begins.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [ ] T008 Install NestJS dependencies in `backend/`: `@nestjs/mongoose`, `@nestjs/axios`, `@nestjs/config`, `mongoose`, `axios`, `class-validator`, `class-transformer`
- [ ] T009 [P] Configure `backend/src/app.module.ts` with `MongooseModule.forRoot(process.env.MONGODB_URI)` and import all feature modules
- [ ] T010 [P] Create `backend/src/common/filters/http-exception.filter.ts` — global `@Catch()` exception filter that formats ALL errors as `{ error: "UPPER_SNAKE", message: "Vietnamese", statusCode: N }`
- [ ] T011 [P] Create `backend/src/common/interceptors/response-wrapper.interceptor.ts` — wraps all success responses as `{ data: ..., meta: null }` or `{ data: [...], meta: { total, page, limit } }`
- [ ] T012 Bootstrap `backend/src/main.ts`: enable `ValidationPipe({ whitelist: true })` globally, register global exception filter and response wrapper interceptor, set CORS origin from env, listen on `process.env.PORT`
- [ ] T013 [P] Create `backend/src/products/schemas/product.schema.ts` — Mongoose schema with all fields from data-model.md (name, brand, category, claimedBenefits, overallScore, sentimentRatio, criteriaScores, sourceStats, totalReviews, status enum, errorMessage, timestamps)
- [ ] T014 [P] Create `backend/src/reviews/schemas/review.schema.ts` — Mongoose schema with all fields from data-model.md (productId, source enum, content, contentHash, date, rating, sentiment enum, keywords, relevantBenefits, rawUrl, timestamps)
- [ ] T015 [P] Create `llm-service/db/mongo.py` — Motor `AsyncIOMotorClient` singleton, `connect()` and `disconnect()` async functions, `get_db()` helper; wire to FastAPI lifespan events
- [ ] T016 [P] Create `llm-service/models/schemas.py` — all Pydantic v2 BaseModel classes from data-model.md: `AnalyzeRequest`, `AnalyzeResponse`, `StatusResponse`, `CriteriaScore`, `ReviewDoc`
- [ ] T017 Create `frontend/app/layout.tsx` — root layout with Inter + JetBrains Mono from `next/font/google`, `canvas` background color on `<body>`, top navigation bar (logo left, search input center, dark surface-1 styling per CONVENTIONS.md `top-nav` spec)
- [ ] T018 Create `frontend/lib/api.ts` — all fetch helper functions that call NestJS: `searchProducts(params)`, `getProduct(id)`, `getProductReviews(id, params)`, `analyzeProduct(body)`, `getProductStatus(id)`; base URL from `NEXT_PUBLIC_API_URL`
- [ ] T019 Configure Inter and JetBrains Mono typography in `frontend/app/globals.css` with exact letter-spacing values from CONVENTIONS.md §1.2 (display-xl through caption scale)

**Checkpoint**: All three services start without errors, MongoDB connection established, response envelope working.

---

## Phase 3: User Story 1 — Tra cứu và xem kết quả (Priority: P1) 🎯 MVP

**Goal**: Users can search for analyzed products and see full detail: score, sentiment breakdown, criteria scores, and classified reviews.

**Independent Test**: Seed one analyzed product document into MongoDB, start all services, navigate to the product detail page and verify score badge, donut chart, criteria bars, and review tabs all display correctly.

### Backend for User Story 1

- [ ] T020 [P] [US1] Create `backend/src/products/dto/query-products.dto.ts` — DTO with `@IsOptional()` decorators for `q`, `category`, `brand`, `page` (default 1), `limit` (default 12), `sort` (enum: score_desc|created_desc|reviews_desc)
- [ ] T021 [P] [US1] Implement `ProductsService.findAll()` in `backend/src/products/products.service.ts` — MongoDB text search on name+brand, filter by category/brand, sort by overallScore desc | createdAt desc | totalReviews desc, paginate; return `{ data, total }`
- [ ] T022 [US1] Implement `ProductsService.findOne(id)` in `backend/src/products/products.service.ts` — find by `_id`, throw `NotFoundException` if not found
- [ ] T023 [US1] Implement `ProductsController` in `backend/src/products/products.controller.ts` — `GET /` calls `findAll`, `GET /:id` calls `findOne`; wire `ProductsModule` with MongooseModule, controller, service
- [ ] T024 [P] [US1] Implement `ReviewsService.findByProduct(productId, params)` in `backend/src/reviews/reviews.service.ts` — filter by productId, sentiment, source, relevantBenefits (benefit param); paginate; return `{ data, total }`
- [ ] T025 [US1] Implement `ReviewsController` in `backend/src/reviews/reviews.controller.ts` — `GET /products/:id/reviews` calls `findByProduct`; wire `ReviewsModule`

### Frontend for User Story 1

- [ ] T026 [P] [US1] Create `frontend/components/ui/ScoreBadge.tsx` — pill-shaped badge, score prop (0–10), color: success green if >7, primary lavender if 5–7, surface-2/ink-muted if <5; uses token class names only
- [ ] T027 [P] [US1] Create `frontend/components/ui/ProductCard.tsx` — surface-1 card (rounded-lg, hairline border, padding-lg), props: name, brand, score, sentimentRatio, totalReviews, imageUrl, status; includes ScoreBadge, positive progress bar (success color), hover to surface-2; navigate to `/products/:id` on click
- [ ] T028 [P] [US1] Create `frontend/components/ui/SearchBar.tsx` — surface-1 input, ink text, hairline border, rounded-md, focus ring primary-focus; onSubmit navigates to `/products?q=`; keyboard Enter supported
- [ ] T029 [P] [US1] Create `frontend/components/ui/SentimentChart.tsx` — Recharts `PieChart` (donut), colors: positive=#27a644, negative=#f43f5e, neutral=#62666d; center text shows overallScore with display-md typography; surface-1 container rounded-xl; `"use client"` directive
- [ ] T030 [P] [US1] Create `frontend/components/ui/CriteriaScores.tsx` — list of criteria; each row: name (body), progress bar (0–10 mapped to 0–100%, success color), positive/negative count labels (caption, ink-tertiary); surface-1 container
- [ ] T031 [P] [US1] Create `frontend/components/ui/ReviewCard.tsx` — surface-1 card (rounded-lg, hairline border, padding-md); props: content, source, date, sentiment, keywords, relevantBenefits; sentiment icon+label (positive=success, negative=rose-500, neutral=ink-subtle); source badge (pill, surface-2, eyebrow caps); keyword chips (rounded-sm, surface-2, body-sm)
- [ ] T032 [US1] Create `frontend/components/features/ReviewList.tsx` — `"use client"`, tab bar (Tích cực | Tiêu cực | Tất cả), fetches reviews via `lib/api.ts` with sentiment filter, pagination with "Xem thêm" button; renders ReviewCard list
- [ ] T033 [US1] Implement `frontend/app/page.tsx` — hero section (SearchBar centered, display-xl headline), featured products grid (calls `searchProducts({sort:"score_desc",limit:6})`), 3-up/2-up/1-up responsive grid
- [ ] T034 [US1] Implement `frontend/app/products/page.tsx` — Server Component, reads `q`/`category`/`brand`/`sort` from searchParams, calls `searchProducts()`, renders ProductCard grid (3-up→2-up→1-up) + sidebar filters; loading skeleton state
- [ ] T035 [US1] Implement `frontend/app/products/[id]/page.tsx` — Server Component, calls `getProduct(id)`, if `status === "done"`: renders full detail layout (ScoreBadge, SentimentChart, CriteriaScores, ReviewList); if `status !== "done"`: renders PipelineStatus (placeholder, wired in US2)

**Checkpoint**: Search returns products, detail page shows score + chart + reviews with sentiment tabs.

---

## Phase 4: User Story 2 — Yêu cầu phân tích sản phẩm mới (Priority: P2)

**Goal**: Users can submit a new product for analysis and track pipeline progress in real time with step-by-step status updates.

**Independent Test**: With `MOCK_CRAWLER=true` and `MOCK_LLM=true`, submit a new product via the form, observe status progress through crawling→analyzing→done, and confirm results appear automatically.

### LLM Service for User Story 2

- [ ] T036 [P] [US2] Implement `llm-service/services/crawler.py` — `async def crawl_shopee(product_name, brand)` using Playwright headless Chromium: search Shopee, navigate to top result, paginate reviews (max 5 pages), yield `{content, rating, date, raw_url}` dicts; `MOCK_CRAWLER=true` returns 30 hardcoded Vietnamese reviews; rate limit 1.5 s between navigations
- [ ] T037 [P] [US2] Implement `llm-service/services/llm.py` — `async def analyze_reviews(product_id, reviews, claimed_benefits)`: batch 20 reviews/call to OpenAI gpt-4o-mini with Vietnamese prompt from research.md §1; parse JSON response; compute criteria scores (positive_mentions/total_mentions × 10) and overall score (mean); `MOCK_LLM=true` returns deterministic scores
- [ ] T038 [US2] Implement `llm-service/routers/analyze.py` — `POST /analyze` (HTTP 202, starts BackgroundTask `run_pipeline`); `GET /analyze/{product_id}/status` reads product doc from MongoDB and returns `StatusResponse`; `run_pipeline` orchestrates: update status→processing/crawling, `asyncio.gather()` crawl sources, dedup by content_hash, save reviews, update step→analyzing, batch LLM, compute scores, update product to done or failed
- [ ] T039 [US2] Implement `llm-service/main.py` — create FastAPI app with lifespan (Motor connect/disconnect), include `analyze.py` router, CORS for NestJS origin

### Backend for User Story 2

- [ ] T040 [P] [US2] Create `backend/src/products/dto/analyze-product.dto.ts` — `@IsNotEmpty() name`, `@IsOptional() brand`, `@IsArray() @ArrayMinSize(1) claimedBenefits`
- [ ] T041 [P] [US2] Implement `PipelineService` in `backend/src/pipeline/pipeline.service.ts` — `startAnalysis(productId, dto)`: POST to FastAPI `/analyze` via HttpService; `getStatus(productId)`: GET from FastAPI `/analyze/{id}/status`; wire `PipelineModule` with HttpModule
- [ ] T042 [US2] Add `POST /api/products/analyze` and `GET /api/products/:id/status` to `backend/src/products/products.controller.ts`; add `ProductsService.createOrFind(dto)` that checks for existing product (case-insensitive name+brand), creates with status:pending if new, triggers PipelineService; returns `{product_id, status}`

### Frontend for User Story 2

- [ ] T043 [P] [US2] Create `frontend/components/features/AnalyzeForm.tsx` — `"use client"`, fields: product name (required), brand (optional), claimed_benefits (textarea, one per line); submit calls `analyzeProduct()` from `lib/api.ts`, then routes to `/products/:id`; validation: name + min 1 benefit required; Vietnamese error messages
- [ ] T044 [US2] Create `frontend/components/features/PipelineStatus.tsx` — `"use client"`, polls `getProductStatus(id)` every 3 s using `setInterval`; clears interval on `done` or `failed`; renders animated progress bar (bg-primary) with step label in Vietnamese; on done triggers `router.refresh()`
- [ ] T045 [US2] Update `frontend/app/products/[id]/page.tsx` — wire `PipelineStatus` for non-done products; add `AnalyzeForm` display when product not found (404 from API)
- [ ] T046 [US2] Update `frontend/app/products/page.tsx` — show `AnalyzeForm` below empty results grid when `q` exists but returns 0 products

**Checkpoint**: Submit new product with `MOCK_CRAWLER=true`, watch steps progress Vietnamese messages, results appear automatically.

---

## Phase 5: User Story 3 — Lọc theo tiêu chí công dụng (Priority: P3)

**Goal**: Users can click a claimed benefit in the criteria list to filter reviews to only those mentioning that benefit.

**Independent Test**: On a seeded product detail page, click "Dưỡng ẩm" in criteria scores and confirm review list refreshes showing only reviews with `relevant_benefits` containing "Dưỡng ẩm".

### Backend for User Story 3

- [ ] T047 [US3] Extend `ReviewsService.findByProduct()` in `backend/src/reviews/reviews.service.ts` to filter by `relevantBenefits` array when `benefit` query param is provided (case-sensitive match against array elements)
- [ ] T048 [US3] Extend `ReviewsController GET /products/:id/reviews` in `backend/src/reviews/reviews.controller.ts` to accept and forward `?benefit=` query param

### Frontend for User Story 3

- [ ] T049 [P] [US3] Update `frontend/components/ui/CriteriaScores.tsx` — add `onBenefitClick?: (name: string) => void` prop; highlight selected criterion with primary accent; emit click event
- [ ] T050 [US3] Update `frontend/components/features/ReviewList.tsx` — accept `activeBenefit` prop, pass to `getProductReviews()` as `?benefit=`; reset pagination when benefit changes; show active filter chip with clear button

**Checkpoint**: Benefit filter updates review list and shows filtered count.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Quality, correctness, and deployment readiness.

- [ ] T051 [P] Create MongoDB indexes via Motor in `llm-service/db/mongo.py` on startup: `products` (text on name+brand, brand:1, status:1, overallScore:-1); `reviews` (product_id:1, {product_id:1,sentiment:1}, {product_id:1,source:1}, {product_id:1,content_hash:1} unique)
- [ ] T052 [P] Add empty state UI to `frontend/app/products/page.tsx` when no results and no query; add skeleton loading cards during Server Component fetch
- [ ] T053 [P] Add error boundary in `frontend/app/products/[id]/page.tsx` — show Vietnamese error message and retry link when product fetch fails
- [ ] T054 [P] Add "Dữ liệu hạn chế" warning to `frontend/components/ui/SentimentChart.tsx` when `total_reviews < 10`
- [ ] T055 Validate responsive layout at all five breakpoints (xs 480px, sm 768px, md 1024px, lg 1280px, xl 1440px): product grid 3→2→1 col, SearchBar full-width on mobile, nav collapses on sm
- [ ] T056 Run quickstart.md full end-to-end validation with `MOCK_CRAWLER=true MOCK_LLM=true`, confirm pipeline completes and UI updates correctly

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 completion — **BLOCKS all user stories**
- **US1 (Phase 3)**: Depends on Phase 2 — no dependency on US2 or US3
- **US2 (Phase 4)**: Depends on Phase 2 — no dependency on US1 or US3 (can run in parallel with US1)
- **US3 (Phase 5)**: Depends on US1 (ReviewList) and US2 (reviews populated by pipeline)
- **Polish (Phase 6)**: Depends on all desired stories being complete

### User Story Dependencies

- **US1**: independent after Phase 2 — can be tested with seeded data, no pipeline needed
- **US2**: independent after Phase 2 — llm-service and pipeline work; frontend shows status updates
- **US3**: depends on US1 (ReviewList component) and needs US2 pipeline to populate `relevant_benefits`

### Within Each User Story

- Backend (service → controller) before frontend
- `lib/api.ts` helpers before feature components that use them
- Pure UI components (`components/ui/`) before feature components (`components/features/`)

### Parallel Opportunities

Within Phase 3 (US1), these can run in parallel after T019 (MongooseModule) is done:
```
T020 (QueryProductsDto) + T024 (ReviewsService) + T026-T031 (all ui/ components)
```

Within Phase 4 (US2), backend and llm-service can run in parallel:
```
T036 (crawler.py) + T037 (llm.py)     # llm-service, parallel
T040 (AnalyzeDto) + T041 (PipelineService)  # backend, parallel
```

---

## Implementation Strategy

### MVP First (US1 only — ~2 days)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational ← **Critical gate**
3. Complete Phase 3: US1 only
4. **STOP and VALIDATE**: Seed a product, confirm full detail page works
5. Demo: search → product list → product detail → sentiment chart → review tabs

### Incremental Delivery

1. Setup + Foundational → services boot
2. US1 → search and view analyzed products (seed data for demo)
3. US2 → live pipeline, users can add new products
4. US3 → benefit-level filtering
5. Polish → production-ready

### Parallel Team Strategy (2 developers)

Once Phase 2 is done:
- **Dev A**: US1 backend (T020–T025) + US1 frontend (T026–T035)
- **Dev B**: US2 llm-service (T036–T039) + US2 backend (T040–T042)

---

## Notes

- `[P]` = different files, no incomplete task dependencies — safe to run in parallel
- `[US1/2/3]` maps task to spec.md user story for traceability
- Mock flags: `MOCK_CRAWLER=true` bypasses Playwright; `MOCK_LLM=true` bypasses OpenAI — use both for full offline dev
- Commit after each task or logical group (e.g., all `ui/` components)
- Stop at each phase checkpoint to validate independently before proceeding
