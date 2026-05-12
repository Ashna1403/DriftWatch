# routers/drift.py
from fastapi import APIRouter, HTTPException, Query
from datetime import datetime
from models.schemas import IngestPayload, IngestResponse, DriftResponse, DriftResultSchema
from services.drift_engine import run_drift_check
from services.metric_store import (
    store_inference_batch, get_baseline, get_recent_inferences,
    save_drift_results, get_drift_history, get_latest_drift
)

router = APIRouter(prefix="/api/v1", tags=["drift"])


@router.post("/ingest", response_model=IngestResponse)
async def ingest(payload: IngestPayload):
    store_inference_batch(payload.model_id, payload.features)
    return IngestResponse(
        status="accepted",
        model_id=payload.model_id,
        features_received=len(payload.features),
        values_per_feature={k: len(v) for k, v in payload.features.items()},
    )


@router.get("/drift/{model_id}", response_model=DriftResponse)
async def get_drift(model_id: str, window_days: int = Query(7, ge=1, le=90)):
    baseline = get_baseline(model_id)
    current  = get_recent_inferences(model_id, days=window_days)

    # Fall back to slightly drifted synthetic data for demo
    if current is None:
        from services.drift_engine import generate_synthetic_baseline, inject_drift
        import numpy as np
        current = generate_synthetic_baseline(model_id, n=500)
        # Inject realistic drift on one feature for demo purposes
        features = list(current.columns)
        if features:
            current = inject_drift(current, features[1], drift_magnitude=0.6)

    results = run_drift_check(baseline, current)
    save_drift_results(model_id, results)

    summary = {"ok": 0, "warn": 0, "drift": 0}
    for r in results:
        summary[r.status] += 1

    return DriftResponse(
        model_id=model_id,
        window_days=window_days,
        checked_at=datetime.utcnow(),
        results=[DriftResultSchema(**r.to_dict()) for r in results],
        summary=summary,
    )


@router.get("/drift/{model_id}/history")
async def drift_history(model_id: str, feature: str, days: int = 30):
    rows = get_drift_history(model_id, feature, days)
    return {"model_id": model_id, "feature": feature, "history": rows}


@router.get("/drift/{model_id}/latest")
async def latest_drift(model_id: str):
    return {"model_id": model_id, "features": get_latest_drift(model_id)}
