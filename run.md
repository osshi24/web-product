# MongoDB
docker run -d -p 27017:27017 --name mongo mongo:7

# llm-service
cd llm-service && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env  # set OPENAI_API_KEY or add MOCK_LLM=true
MOCK_CRAWLER=true uvicorn main:app --reload --port 8000

# backend
cd backend && cp .env.example .env && npm run start:dev

# frontend
cd frontend && cp .env.example .env.local && npm run dev
