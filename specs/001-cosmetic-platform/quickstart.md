# Quickstart: Cosmetic Review Platform

**Branch**: `001-cosmetic-platform`

---

## Prerequisites

- Docker + Docker Compose
- Node.js 20+
- Python 3.11+
- OpenAI API key (or use `MOCK_LLM=true`)

---

## Option A: Full Docker Stack (recommended)

```bash
# 1. Clone and enter project
git clone <repo> web-product && cd web-product

# 2. Set secrets
cp llm-service/.env.example llm-service/.env
# Edit llm-service/.env — set OPENAI_API_KEY

# 3. Start all services
docker-compose up --build

# Services:
#   frontend   → http://localhost:3000
#   backend    → http://localhost:4000
#   llm-service → http://localhost:8000 (internal)
#   mongodb    → localhost:27017
```

---

## Option B: Per-Service (faster iteration)

### 1. MongoDB

```bash
docker run -d -p 27017:27017 --name mongo mongo:7
```

### 2. llm-service (FastAPI)

```bash
cd llm-service
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
playwright install chromium        # first time only

# For dev without real crawl:
echo "MOCK_CRAWLER=true" >> .env
echo "MONGODB_URI=mongodb://localhost:27017/cosmetic_reviews" >> .env
echo "OPENAI_API_KEY=sk-..." >> .env

uvicorn main:app --reload --port 8000
```

### 3. backend (NestJS)

```bash
cd backend
npm install
echo "MONGODB_URI=mongodb://localhost:27017/cosmetic_reviews" > .env
echo "LLM_SERVICE_URL=http://localhost:8000" >> .env
echo "PORT=4000" >> .env
echo "CORS_ORIGIN=http://localhost:3000" >> .env

npm run start:dev
```

### 4. frontend (Next.js)

```bash
cd frontend
npm install
echo "NEXT_PUBLIC_API_URL=http://localhost:4000" > .env.local

npm run dev     # → http://localhost:3000
```

---

## Validate the Pipeline End-to-End

With `MOCK_CRAWLER=true` (no Playwright, no Shopee):

```bash
# Submit a product for analysis
curl -X POST http://localhost:4000/api/products/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Serum",
    "brand": "Some By Mi",
    "claimed_benefits": ["Dưỡng ẩm", "Làm sáng da"]
  }'

# Returns: { "data": { "product_id": "...", "status": "pending" } }

# Poll status (replace ID)
curl http://localhost:4000/api/products/<ID>/status

# Expected progression: pending → processing (crawling) → processing (analyzing) → done
```

---

## Common Issues

| Symptom | Cause | Fix |
| --- | --- | --- |
| Frontend can't reach backend | CORS or wrong API URL | Check `NEXT_PUBLIC_API_URL` and `CORS_ORIGIN` |
| Pipeline stuck at `crawling` | Playwright not installed | Run `playwright install chromium` or set `MOCK_CRAWLER=true` |
| LLM step fails | Missing or invalid API key | Check `OPENAI_API_KEY` in `llm-service/.env` |
| MongoDB connection refused | MongoDB not running | Run `docker start mongo` |
| `MOCK_LLM=true` needed | No OpenAI key in dev | Add `MOCK_LLM=true` to `llm-service/.env` — returns deterministic scores |
