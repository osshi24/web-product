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

---

# Seed Database

Chạy từ thư mục gốc của dự án:

```bash
# Cài đặt mongodb package (nếu chưa có)
npm install mongodb

# Chạy seed script
node seed.js
```

Script sẽ tạo:
- 5 sản phẩm mỹ phẩm (2 sản phẩm có hoàn thiện dữ liệu, 3 sản phẩm pending/processing)
- ~500 đánh giá từ các nguồn (Shopee, Tiki, Lazada, Forum)
- Dữ liệu scores, sentiment ratios, keywords tự động

Để reset dữ liệu: Chạy `node seed.js` lại
