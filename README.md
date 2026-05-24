# GoldLens AI

GoldLens AI is a free, deployable MVP for AI-powered gold transaction analytics. It lets users upload Excel or CSV transaction files, cleans and normalizes the data, detects gold purchases, calculates GST, renders analytics dashboards, and answers natural language questions through an Ollama-backed tool-calling assistant.

## Features

- Excel and CSV upload
- Duplicate removal and missing-value handling
- Automatic column detection for common shuffled transaction files
- Merchant normalization
- Gold transaction detection for Google Pay Gold, MMTC Gold, SafeGold, and PhonePe Gold
- Automatic 3% GST calculation
- SQLite persistence through SQLAlchemy
- FastAPI APIs for upload, analytics, transactions, monthly summaries, and AI chat
- React, Vite, TailwindCSS dashboard with Recharts visualizations
- Ollama `qwen2.5-coder` tool-calling assistant with deterministic fallback

## Project Structure

```text
goldlens-ai/
├── frontend/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── analytics.py
│   │   ├── tools.py
│   │   ├── database.py
│   │   ├── models.py
│   │   ├── ai_agent.py
│   │   └── uploads/
├── dataset/
│   └── transactions.xlsx
├── README.md
└── requirements.txt
```

## Backend Setup

```powershell
cd "E:\AI tools\gold_lens\backend"
.\.venv\Scripts\Activate.ps1
pip install -r ..\requirements.txt
uvicorn app.main:app --reload
```

You can also install from the backend-local requirements file:

```powershell
pip install -r requirements.txt
```

The backend runs at:

```text
http://localhost:8000
```

API docs:

```text
http://localhost:8000/docs
```

## Frontend Setup

```powershell
cd "E:\AI tools\gold_lens\frontend"
npm install
npm run dev
```

The frontend runs at:

```text
http://localhost:5173
```

For a deployed backend, set:

```text
VITE_API_URL=https://your-render-backend.onrender.com
```

## Ollama Setup

Install Ollama and pull the model:

```powershell
ollama pull qwen2.5-coder
```

The assistant uses this model by default. If Ollama is not running, the backend still returns grounded tool-based answers through a safe fallback.

## Required APIs

- `POST /upload`
- `GET /analytics`
- `GET /transactions`
- `GET /monthly-summary`
- `POST /ask-ai`
- `GET /health`

## Deployment

### Frontend on Vercel

1. Push the repo to GitHub.
2. Import the `frontend` directory in Vercel.
3. Build command: `npm run build`
4. Output directory: `dist`
5. Add `VITE_API_URL` pointing to the Render backend URL.

### Backend on Render

1. Create a new Render Web Service from the GitHub repo.
2. Root directory: `backend`
3. Build command: `pip install -r requirements.txt`
4. Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`

SQLite works for demos on Render, but persisted uploaded data may reset on redeploy unless a disk is attached.

## Dataset

Use `dataset/transactions.xlsx` to test the upload flow.
