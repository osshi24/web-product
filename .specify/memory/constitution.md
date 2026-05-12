<!--
SYNC IMPACT REPORT
==================
Version Change: 1.0.0 → 1.1.0
Bump Type: MINOR — added guidance from description/CONVENTIONS.md sync

Modified Principles:
  - I. Dark Design System → expanded: added font substitution (Inter / JetBrains Mono)

Added Sections:
  - Development Workflow > Variable Naming (TypeScript + Python casing rules)
  - Development Workflow > Frontend Component Architecture (layering + data-fetching rules)
  - Development Workflow > Service Implementation Rules (NestJS ValidationPipe, FastAPI Pydantic v2)

Removed Sections: None

Templates Requiring Updates:
  - .specify/templates/plan-template.md  ✅ already updated (v1.0.0 run)
  - .specify/templates/spec-template.md  ✅ already aligned
  - .specify/templates/tasks-template.md ✅ already aligned

Deferred TODOs: None
-->

# Cosmetic Review Platform Constitution

## Core Principles

### I. Dark Design System (NON-NEGOTIABLE)

All UI MUST follow the Linear-inspired dark design system defined in
`description/style.md` and `description/CONVENTIONS.md`.

- Background MUST use `canvas` (#010102) — never pure #000000 or any light surface.
- Lavender accent `primary` (#5e6ad2) MUST only appear on: primary CTA buttons,
  focus rings, link emphasis, and score badges with score > 7.
- Hierarchy MUST be expressed via the four-step surface ladder
  (canvas → surface-1 → surface-2 → surface-3). Box-shadow MUST NOT be used.
- Light mode MUST NOT be implemented at any point.
- A second chromatic accent color (pink, orange, yellow, green) MUST NOT be
  introduced on marketing or feature surfaces.
- Tailwind classes MUST reference design token names from `tailwind.config.ts`
  (e.g., `bg-surface-1`) — hex literals MUST NOT be hardcoded in JSX/TSX.
- Font substitute: **Inter** (weight 400/500/600) MUST be used in place of
  Linear Display. **JetBrains Mono** MUST be used in place of Linear Mono.
  Typography scale and letter-spacing values from `description/CONVENTIONS.md §1.2`
  MUST be preserved exactly.

**Rationale**: Cosmetics review audience skews toward visual credibility. A
consistent, premium dark aesthetic differentiates the platform from generic
e-commerce review pages and signals technical rigor.

### II. Three-Service Architecture

The system MUST consist of exactly three services with clearly separated
responsibilities:

- **frontend/** (Next.js 14): rendering, routing, polling UI — no business logic.
- **backend/** (NestJS): API gateway, product/review CRUD, pipeline orchestration —
  MUST NOT contain crawl or LLM logic.
- **llm-service/** (FastAPI): crawler, LLM analysis, pipeline execution —
  MUST NOT expose endpoints to the browser directly.

Inter-service communication MUST use synchronous HTTP (REST). The browser
communicates only with NestJS (:4000). NestJS communicates with FastAPI (:8000)
for pipeline initiation and status polling. Introducing a message queue,
GraphQL layer, or direct browser↔FastAPI communication requires a constitution
amendment.

**Rationale**: Clear service boundaries allow independent development, testing,
and scaling of the LLM/crawler layer without coupling it to the API surface.

### III. API Contract Consistency

All HTTP responses from NestJS MUST conform to the envelope format defined in
`description/CONVENTIONS.md §3`:

```text
Success (single):     { "data": {...},    "meta": null }
Success (collection): { "data": [...],   "meta": { "total", "page", "limit" } }
Error:                { "error": "UPPER_SNAKE", "message": "tiếng Việt", "statusCode": N }
```

- Error `message` fields MUST be written in Vietnamese.
- Error `error` codes MUST be UPPER_SNAKE_CASE from the approved set:
  `NOT_FOUND`, `VALIDATION_ERROR`, `ALREADY_EXISTS`, `PIPELINE_FAILED`,
  `INTERNAL_ERROR`.
- Raw exception objects MUST NOT be returned to clients.
- NestJS MUST use a global `@Catch()` exception filter to enforce the envelope.

**Rationale**: A consistent contract means the frontend can have a single
error-handling utility (`lib/api.ts`) without per-endpoint special-casing.

### IV. Async Pipeline Integrity

The crawl→LLM pipeline MUST be non-blocking:

- POST `/analyze` on FastAPI MUST accept the request, enqueue via
  `BackgroundTasks`, and return HTTP 202 immediately — never block > 500ms.
- NestJS MUST NOT await the pipeline result synchronously.
- Frontend MUST poll `GET /api/products/:id/status` every 3 seconds and MUST
  stop polling when status reaches `done` or `failed`.
- If the crawler fails partially, the pipeline MUST continue with whatever
  reviews were collected and record `error_message` on the product document —
  it MUST NOT silently discard partial results.
- `MOCK_CRAWLER=true` env flag MUST be supported in llm-service for dev/test
  so the full pipeline can be validated end-to-end without Playwright.
- When crawling multiple sources, FastAPI MUST use `asyncio.gather()` to run
  them in parallel — never sequentially in a loop.

**Rationale**: Crawl + LLM processing can take 2–10 minutes. Blocking HTTP
would time out browsers and make the system appear broken.

### V. Vietnamese-First UX

All text displayed to end users MUST be written in Vietnamese:

- API `message` fields, UI labels, button text, empty states, error toasts,
  loading messages, and pipeline step descriptions MUST be in Vietnamese.
- Code identifiers (variables, functions, classes, file names), git commit
  messages, and inline comments MAY be in English.
- No i18n/translation library is required — strings are Vietnamese by default.

**Rationale**: Target users are Vietnamese consumers and beauty bloggers.
English-language UI would create unnecessary friction for the primary audience.

## Tech Stack & Constraints

The following stack is fixed for this project. Deviations require a
constitution amendment with a documented rationale.

| Layer | Technology | Version Constraint |
| --- | --- | --- |
| Frontend | Next.js (App Router) | 14.x |
| Styling | Tailwind CSS | 3.x |
| Backend API | NestJS + TypeScript | 10.x |
| LLM Service | FastAPI + Python | 3.11+ / FastAPI 0.110+ |
| Database | MongoDB (shared) | 7.x |
| ORM/ODM | Mongoose (NestJS), Motor (FastAPI) | latest stable |
| LLM API | OpenAI (gpt-4o-mini default) | latest SDK |
| Crawler | Playwright (headless) | 1.42+ |
| Validation (FastAPI) | Pydantic | v2 |
| Charts | Recharts | 2.x |
| Container | Docker Compose | — |

**Performance constraints**:

- Trang chi tiết với dữ liệu đã có: load < 2 giây.
- Pipeline end-to-end (crawl + LLM): hoàn thành < 10 phút.
- Crawler rate limit: tối đa 1 request / 1.5 giây per source.

**MongoDB indexes MUST be created** on:
`products.name`, `products.brand`, `reviews.product_id`, `reviews.sentiment`.

## Development Workflow

### File & Folder Naming

All naming MUST follow `description/CONVENTIONS.md §2.1`:

- React components: PascalCase (`ProductCard.tsx`)
- Next.js pages: lowercase (`app/products/page.tsx`)
- Utility/helper: camelCase (`formatScore.ts`)
- NestJS files: kebab-case (`products.controller.ts`)
- Python files: snake_case (`crawler.py`)
- API endpoints: kebab-case, plural resource (`/api/products`, `/api/criteria-scores`)
- MongoDB collections: plural lowercase (`products`, `reviews`)

### Variable Naming

TypeScript MUST use:

- Variables and functions: `camelCase` (e.g., `overallScore`)
- Constants: `UPPER_SNAKE_CASE` (e.g., `MAX_REVIEWS_PER_SOURCE`)
- Classes and interfaces: `PascalCase` (e.g., `ProductService`)

Python MUST use:

- Variables and functions: `snake_case` (e.g., `overall_score`)
- Constants: `UPPER_SNAKE_CASE` (e.g., `MAX_RETRIES`)
- Classes: `PascalCase` (e.g., `CrawlerService`)

### Frontend Component Architecture

Frontend code MUST be organized into three distinct layers:

```text
app/              ← Server/Page components: fetch data, orchestrate layout
components/
  ui/             ← Pure UI: no data fetching, receives all data via props
  features/       ← Smart components: contain logic, may call API
lib/
  api.ts          ← ALL fetch calls centralized here — single source of truth
```

Rules:

- Pure UI components in `components/ui/` MUST NOT call `fetch` or any API.
- Page components in `app/` (Server Components) MUST use direct `fetch`.
- Client components that need polling MUST use `useEffect` + `setInterval`.
- API base URLs MUST only be read from `lib/api.ts` — no hardcoded URLs in
  component files.
- Tailwind class order MUST follow: layout → spacing → color → typography →
  border → effect.

### Service Implementation Rules

**NestJS**:

- `ValidationPipe` MUST be enabled globally in `main.ts` with `whitelist: true`
  so undecorated properties are stripped automatically.
- Validation logic MUST live in DTO classes using `class-validator` decorators —
  never duplicated in the service layer.
- `NotFoundException`, `ConflictException`, and other `@nestjs/common` exceptions
  MUST be thrown; raw `Error` objects MUST NOT reach the controller return.

**FastAPI**:

- All request/response models MUST be Pydantic v2 `BaseModel` subclasses.
- `Optional[str]` MUST be used instead of `str | None` for Python < 3.10
  compatibility across deployment targets.
- All DB operations (Motor) and outbound HTTP (httpx) MUST use `async/await`.
- Multi-source crawling MUST use `asyncio.gather()` — no sequential source loops.

### Git

Branch names MUST follow: `feature/{n}-{description}`, `fix/{n}-{description}`,
`chore/{description}`.

Commit messages MUST use conventional commits:
`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`.

### Responsive

UI MUST be responsive across five breakpoints defined in `tailwind.config.ts`:
`xs` 480px · `sm` 768px · `md` 1024px · `lg` 1280px · `xl` 1440px.

Card grids: 3-up at lg+, 2-up at md, 1-up below sm.
`display-xl` (80px) MUST scale to ~40px on xs.

### Testing

- Pipeline integration MUST be testable with `MOCK_CRAWLER=true` before
  Playwright is fully configured.
- No test framework is mandated for MVP, but mock mode coverage is REQUIRED.

## Governance

This constitution supersedes all other practices and documentation for the
Cosmetic Review Platform. In case of conflict, the constitution wins.

**Amendment procedure**:

1. Propose change in a pull request that modifies this file.
2. State the bump type (MAJOR / MINOR / PATCH) and rationale.
3. Update `LAST_AMENDED_DATE` and `CONSTITUTION_VERSION`.
4. Run the consistency propagation checklist (update templates as needed).
5. Merge only after the Sync Impact Report at the top of this file is updated.

**Version semantics**:

- MAJOR: backward-incompatible removal or redefinition of a principle.
- MINOR: new principle or section added.
- PATCH: clarification, wording, typo fix.

**Compliance**:

- All PRs MUST pass the Constitution Check gate in `plan-template.md` before
  Phase 0 research begins.
- Complexity violations (e.g., adding a fourth service) MUST be justified in
  the Complexity Tracking table of the relevant plan.
- Agent runtime guidance lives in `description/CONVENTIONS.md` and
  `description/agent-spec.md`.

**Version**: 1.1.0 | **Ratified**: 2026-05-12 | **Last Amended**: 2026-05-12
