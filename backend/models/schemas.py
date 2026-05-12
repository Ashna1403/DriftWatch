# models/schemas.py
# Pydantic models for API request/response validation.
# Why Pydantic: FastAPI uses it natively. Gives us:
#   - Automatic type validation (wrong type → 422 with clear error)
#   - Auto-generated OpenAPI schema (visible at /docs)
#   - Clean serialization without manual dict construction

from pydantic import BaseModel, Field, validator
from typing import Optional
from datetime import datetime


# ─────────────── Ingest ───────────────

class IngestPayload(BaseModel):
    model_id: str = Field(..., example="credit-risk-v2")
    features: dict[str, list[float]] = Field(
        ...,
        description="Map of feature_name → list of float values (one per inference in batch)",
        example={"age_bucket": [34.0, 52.0, 28.0], "income_log": [10.2, 11.4, 9.8]}
    )

    @validator("features")
    def features_not_empty(cls, v):
        if not v:
            raise ValueError("features dict must not be empty")
        for name, vals in v.items():
            if len(vals) == 0:
                raise ValueError(f"Feature '{name}' has no values")
        return v


class IngestResponse(BaseModel):
    status: str
    model_id: str
    features_received: int
    values_per_feature: dict[str, int]


# ─────────────── Drift ───────────────

class DriftResultSchema(BaseModel):
    feature: str
    ks_statistic: float
    ks_pvalue: float
    psi_score: float
    status: str                  # "ok" | "warn" | "drift"
    baseline_mean: float
    current_mean: float
    baseline_std: float
    current_std: float


class DriftResponse(BaseModel):
    model_id: str
    window_days: int
    checked_at: datetime
    results: list[DriftResultSchema]
    summary: dict                # {"ok": N, "warn": N, "drift": N}


class DriftHistoryPoint(BaseModel):
    checked_at: datetime
    ks_statistic: float
    ks_pvalue: float
    psi_score: float
    status: str


# ─────────────── Metrics ───────────────

class MetricSnapshotPayload(BaseModel):
    model_id: str
    accuracy: float   = Field(..., ge=0, le=1)
    precision: float  = Field(..., ge=0, le=1)
    recall: float     = Field(..., ge=0, le=1)
    f1_score: float   = Field(..., ge=0, le=1)
    roc_auc: float    = Field(..., ge=0, le=1)
    sample_count: int = Field(default=0, ge=0)


class MetricHistoryPoint(BaseModel):
    snapshot_at: datetime
    accuracy: Optional[float]
    precision_sc: Optional[float]
    recall: Optional[float]
    f1_score: Optional[float]
    roc_auc: Optional[float]


class ModelSummary(BaseModel):
    model_id: str
    latest_accuracy: Optional[float]
    latest_roc_auc: Optional[float]
    latest_f1: Optional[float]
    drift_feature_count: int
    active_alert_count: int
    health_score: float          # 0-100 composite score


# ─────────────── Alerts ───────────────

class AlertSchema(BaseModel):
    id: int
    model_id: str
    alert_type: str
    feature_name: Optional[str]
    message: str
    severity: str
    created_at: datetime
    resolved_at: Optional[datetime]
    is_active: bool = True

    @validator("is_active", always=True, pre=False)
    def set_active(cls, v, values):
        return values.get("resolved_at") is None


class ResolveAlertPayload(BaseModel):
    alert_id: int
