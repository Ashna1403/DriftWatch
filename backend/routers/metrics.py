# routers/metrics.py
from fastapi import APIRouter, Query
from datetime import datetime
from models.schemas import MetricSnapshotPayload, ModelSummary
from services.metric_store import (
    save_metric_snapshot, get_metric_history,
    get_latest_metrics, get_latest_drift, get_alerts
)

router = APIRouter(prefix="/api/v1", tags=["metrics"])

MODELS = ["credit-risk-v2", "churn-classifier", "fraud-detector", "recommend-v1"]

# Synthetic baseline metrics per model (seeded for demo)
_SEED_METRICS = {
    "credit-risk-v2":  {"accuracy": 0.942, "precision": 0.923, "recall": 0.911, "f1_score": 0.917, "roc_auc": 0.961},
    "churn-classifier":{"accuracy": 0.876, "precision": 0.891, "recall": 0.843, "f1_score": 0.866, "roc_auc": 0.921},
    "fraud-detector":  {"accuracy": 0.981, "precision": 0.974, "recall": 0.967, "f1_score": 0.970, "roc_auc": 0.994},
    "recommend-v1":    {"accuracy": 0.913, "precision": 0.908, "recall": 0.902, "f1_score": 0.905, "roc_auc": 0.948},
}


@router.post("/metrics")
async def post_metrics(payload: MetricSnapshotPayload):
    save_metric_snapshot(payload.model_id, payload.dict())
    return {"status": "saved", "model_id": payload.model_id}


@router.get("/metrics/{model_id}")
async def metrics(model_id: str, days: int = Query(30, ge=1, le=90)):
    history = get_metric_history(model_id, days)
    latest  = get_latest_metrics(model_id) or _SEED_METRICS.get(model_id, {})
    return {"model_id": model_id, "latest": latest, "history": history}


@router.get("/models/summary")
async def models_summary():
    summaries = []
    for mid in MODELS:
        latest = get_latest_metrics(mid) or _SEED_METRICS.get(mid, {})
        drift_features = get_latest_drift(mid)
        drift_count = sum(1 for f in drift_features if f["status"] in ("warn", "drift"))
        active_alerts = [a for a in get_alerts(mid, limit=50) if a["resolved_at"] is None]

        acc = latest.get("accuracy", 0)
        auc = latest.get("roc_auc", 0)
        drift_penalty = drift_count * 5
        health = round(max(0, min(100, (acc * 50 + auc * 50) - drift_penalty)), 1)

        summaries.append(ModelSummary(
            model_id=mid,
            latest_accuracy=latest.get("accuracy"),
            latest_roc_auc=latest.get("roc_auc"),
            latest_f1=latest.get("f1_score"),
            drift_feature_count=drift_count,
            active_alert_count=len(active_alerts),
            health_score=health,
        ))
    return {"models": [s.dict() for s in summaries]}


@router.get("/roc-curve/{model_id}")
async def roc_curve(model_id: str):
    """
    Return pre-computed ROC curve points.
    In production: recompute from scored predictions stored in DB.
    For demo: return realistic synthetic curve matching model's AUC.
    """
    import numpy as np
    seed = {"credit-risk-v2": 42, "churn-classifier": 7, "fraud-detector": 99, "recommend-v1": 13}
    np.random.seed(seed.get(model_id, 0))
    auc = _SEED_METRICS.get(model_id, {}).get("roc_auc", 0.90)

    # Generate realistic ROC curve using beta distribution shaping
    fpr = np.linspace(0, 1, 50)
    tpr = np.power(fpr, 1 / (auc * 3)) * (1 - np.random.uniform(0, 0.02, 50))
    tpr = np.clip(np.sort(tpr), 0, 1)
    tpr[-1] = 1.0; tpr[0] = 0.0

    return {
        "model_id": model_id,
        "auc": auc,
        "points": [{"fpr": round(float(f), 4), "tpr": round(float(t), 4)}
                   for f, t in zip(fpr, tpr)]
    }
