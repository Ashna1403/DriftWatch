# DriftWatch — ML Monitoring & Drift Detection System

> Real-time drift detection using KS-test and PSI. Performance monitoring for production ML models. Built to be understood, defended, and shipped.

![Python](https://img.shields.io/badge/Python-3.11-blue?style=flat-square)
![FastAPI](https://img.shields.io/badge/FastAPI-0.111-green?style=flat-square)
![React](https://img.shields.io/badge/React-18-61dafb?style=flat-square)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791?style=flat-square)

---

## What It Does

DriftWatch detects when a deployed ML model's input distribution shifts away from its training distribution — a phenomenon called **data drift** that silently degrades model accuracy in production.

**Core features:**
- **KS-test** (Kolmogorov-Smirnov) per feature — non-parametric distributional comparison
- **PSI** (Population Stability Index) per feature — industry-standard drift magnitude
- **Performance metrics** — accuracy, precision, recall, F1, ROC-AUC with 30-day history
- **Alert system** — threshold-based alerts with severity levels
- **3D observability dashboard** — React + Three.js, interactive drift charts, feature heatmap

---

## Architecture

```
React (Vite) → FastAPI → PostgreSQL
                  ↓
         Drift Engine (NumPy/Pandas/SciPy)
         KS-test · PSI · metric compute
```

Three layers. Every component has one job. See `DECISIONS.md` for why.

---

## Quick Start

### 1. Start Postgres

```bash
docker-compose up postgres -d
```

Or manually:
```bash
createdb driftwatch
createuser driftwatch
```

### 2. Backend

```bash
cd backend
pip install -r requirements.txt
cp ../.env.example .env        # edit DATABASE_URL if needed
uvicorn main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

App: http://localhost:5173

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/ingest` | Ingest production inference batch |
| GET | `/api/v1/drift/{model_id}` | Run drift check, get results |
| GET | `/api/v1/drift/{model_id}/history` | Per-feature drift timeline |
| GET | `/api/v1/metrics/{model_id}` | Performance metric history |
| GET | `/api/v1/models/summary` | All models health summary |
| GET | `/api/v1/roc-curve/{model_id}` | ROC curve points |
| GET | `/api/v1/alerts` | Recent alerts feed |
| POST | `/api/v1/alerts/resolve` | Resolve an alert |

### Example: Ingest a batch

```bash
curl -X POST http://localhost:8000/api/v1/ingest \
  -H "Content-Type: application/json" \
  -d '{
    "model_id": "credit-risk-v2",
    "features": {
      "age_bucket":   [34, 52, 28, 61, 45],
      "income_log":   [10.2, 11.4, 9.8, 10.9, 10.1],
      "payment_hist": [0.91, 0.88, 0.95, 0.72, 0.89]
    }
  }'
```

### Example: Check drift

```bash
curl http://localhost:8000/api/v1/drift/credit-risk-v2?window_days=7
```

---

## Project Structure

```
driftwatch/
├── backend/
│   ├── main.py                  # FastAPI app
│   ├── routers/
│   │   ├── drift.py             # Drift endpoints
│   │   ├── metrics.py           # Performance endpoints
│   │   └── alerts.py            # Alert endpoints
│   ├── services/
│   │   ├── drift_engine.py      # KS-test + PSI logic ← read this first
│   │   └── metric_store.py      # DB access layer
│   ├── models/schemas.py        # Pydantic schemas
│   ├── db/
│   │   ├── connection.py        # psycopg2 pool
│   │   └── init.sql             # Schema + indexes
│   └── requirements.txt
│
├── frontend/
│   └── src/
│       ├── pages/
│       │   ├── Landing.jsx      # Marketing/intro page
│       │   └── Dashboard.jsx    # Main monitoring view
│       ├── components/
│       │   ├── MetricCard.jsx
│       │   ├── DriftChart.jsx
│       │   ├── FeatureHeatmap.jsx
│       │   ├── ROCCurve.jsx
│       │   ├── GlobeScene.jsx   # React Three Fiber
│       │   ├── AlertFeed.jsx
│       │   ├── PrecisionRecallChart.jsx
│       │   ├── ConsoleLog.jsx
│       │   └── ModelHealthNodes.jsx
│       └── hooks/useDriftData.js  # SWR polling hooks
│
├── notebooks/drift_analysis.ipynb  # Validates drift engine with plots
├── DECISIONS.md                     # Why every choice was made
├── docker-compose.yml
└── README.md
```

---

## The Math

**KS Statistic:**
```
D = max |F_baseline(x) - F_current(x)|
```
Where F is the empirical CDF. D near 0 = same distribution. p-value < 0.05 = drift.

**PSI:**
```
PSI = Σ (current% - baseline%) × ln(current% / baseline%)
```
Uses percentile-based bins (10 bins) to be robust against outliers.

| PSI | Interpretation |
|-----|----------------|
| < 0.10 | Stable |
| 0.10–0.20 | Mild drift — monitor |
| > 0.20 | Significant drift — retrain |

---

## Environment Variables

```env
DATABASE_URL=postgresql://driftwatch:driftwatch@localhost:5432/driftwatch
```

---

## What I Would Do Differently in Production

See `DECISIONS.md` for full context. Short version:
- Store feature percentile breakpoints at model registration time
- Add Celery for async background drift jobs
- Add API key authentication
- Use Alembic for DB migrations
- Add Slack/webhook alert channels

---

## Built With

- **FastAPI** — async Python API, auto OpenAPI docs
- **PostgreSQL** — relational storage, window functions, composite indexes
- **NumPy / SciPy** — KS-test, PSI computation
- **Pandas** — feature data manipulation
- **React 18 + Vite** — fast frontend build
- **React Three Fiber** — 3D globe scene
- **Recharts** — drift timeline, precision/recall charts
- **SWR** — data fetching with auto-revalidation
- **Tailwind CSS** — utility-first dark theme
