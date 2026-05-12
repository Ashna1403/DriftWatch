# main.py — DriftWatch FastAPI entry point
# Why FastAPI: async support, auto OpenAPI docs, Pydantic validation built-in

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import metrics, drift, alerts
from db.connection import init_db

app = FastAPI(
    title="DriftWatch API",
    description="ML Monitoring and Drift Detection System",
    version="1.0.0",
)

# CORS — allows React dev server (port 5173) to call the API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers — each handles a logical domain
app.include_router(metrics.router)
app.include_router(drift.router)
app.include_router(alerts.router)


@app.on_event("startup")
async def startup():
    """Initialize DB tables on first run."""
    init_db()


@app.get("/health")
def health():
    return {"status": "ok", "service": "driftwatch"}
