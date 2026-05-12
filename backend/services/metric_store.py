# services/metric_store.py
# Database access layer — keeps SQL out of routers.
# Single responsibility: translate between Python objects and DB rows.

import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from db.connection import get_db
from services.drift_engine import generate_synthetic_baseline


# ──────────────────────────────────────────────
# Metric snapshots
# ──────────────────────────────────────────────

def save_metric_snapshot(model_id: str, metrics: dict):
    """Write one row of performance metrics for a model."""
    with get_db() as db:
        db.execute("""
            INSERT INTO metric_snapshots
                (model_id, accuracy, precision_sc, recall, f1_score, roc_auc, sample_count)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
        """, (
            model_id,
            metrics.get("accuracy"),
            metrics.get("precision"),
            metrics.get("recall"),
            metrics.get("f1_score"),
            metrics.get("roc_auc"),
            metrics.get("sample_count", 0),
        ))


def get_metric_history(model_id: str, days: int = 30) -> list[dict]:
    """
    Return metric snapshots for a model over the last N days.
    Ordered ascending for chart rendering (oldest first).
    """
    since = datetime.utcnow() - timedelta(days=days)
    with get_db() as db:
        db.execute("""
            SELECT snapshot_at, accuracy, precision_sc, recall, f1_score, roc_auc
            FROM metric_snapshots
            WHERE model_id = %s AND snapshot_at >= %s
            ORDER BY snapshot_at ASC
        """, (model_id, since))
        rows = db.fetchall()
    return [dict(r) for r in rows] if rows else []


def get_latest_metrics(model_id: str) -> dict | None:
    """Single latest metric snapshot for the model card."""
    with get_db() as db:
        db.execute("""
            SELECT accuracy, precision_sc AS precision, recall, f1_score, roc_auc, snapshot_at
            FROM metric_snapshots
            WHERE model_id = %s
            ORDER BY snapshot_at DESC
            LIMIT 1
        """, (model_id,))
        row = db.fetchone()
    return dict(row) if row else None


# ──────────────────────────────────────────────
# Inference logs (production feature values)
# ──────────────────────────────────────────────

def store_inference_batch(model_id: str, features: dict[str, list[float]]):
    """
    Bulk insert production inference feature values.
    Each call represents one batch of N inferences.

    We store long-format (one row per value) rather than wide-format
    because it allows flexible feature-level queries without schema changes
    when new features are added to a model.
    """
    rows = []
    for feature_name, values in features.items():
        for v in values:
            rows.append((model_id, feature_name, float(v)))

    with get_db() as db:
        db.executemany("""
            INSERT INTO inference_logs (model_id, feature_name, value)
            VALUES (%s, %s, %s)
        """, rows)


def get_recent_inferences(model_id: str, days: int = 7) -> pd.DataFrame | None:
    """
    Fetch recent production feature values as a wide DataFrame.
    Pivot from long-format storage to wide-format for drift comparison.
    """
    since = datetime.utcnow() - timedelta(days=days)
    with get_db() as db:
        db.execute("""
            SELECT feature_name, value
            FROM inference_logs
            WHERE model_id = %s AND logged_at >= %s
        """, (model_id, since))
        rows = db.fetchall()

    if not rows or len(rows) < 50:
        return None  # Not enough data for reliable statistics

    df_long = pd.DataFrame(rows, columns=["feature_name", "value"])
    # Pivot: rows become samples, columns become features
    # Each feature may have slightly different counts — that's fine
    df_wide = df_long.groupby("feature_name")["value"].apply(list).to_dict()
    # Find minimum length across features for alignment
    min_len = min(len(v) for v in df_wide.values())
    return pd.DataFrame({k: v[:min_len] for k, v in df_wide.items()})


def get_baseline(model_id: str) -> pd.DataFrame:
    """
    Return baseline distribution for a model.
    In this implementation, uses synthetic data seeded to be reproducible.

    Production upgrade: load from a 'baseline_snapshots' table
    populated at model training/registration time.
    """
    # For demo, generate stable synthetic baseline
    return generate_synthetic_baseline(model_id, n=1000)


# ──────────────────────────────────────────────
# Drift results
# ──────────────────────────────────────────────

def save_drift_results(model_id: str, results: list):
    """Persist drift check results and create alerts for drifted features."""
    with get_db() as db:
        for r in results:
            db.execute("""
                INSERT INTO drift_results
                    (model_id, feature_name, ks_statistic, ks_pvalue, psi_score, status)
                VALUES (%s, %s, %s, %s, %s, %s)
            """, (
                model_id, r.feature, r.ks_statistic,
                r.ks_pvalue, r.psi_score, r.status
            ))

            # Auto-create alert for warn/drift features
            if r.status in ("warn", "drift"):
                severity = "critical" if r.status == "drift" else "warn"
                message = (
                    f"Feature '{r.feature}' has {r.status.upper()}: "
                    f"PSI={r.psi_score:.3f}, KS p-value={r.ks_pvalue:.3f}. "
                    f"Mean shifted from {r.baseline_mean:.3f} to {r.current_mean:.3f}."
                )
                db.execute("""
                    INSERT INTO alerts (model_id, alert_type, feature_name, message, severity)
                    VALUES (%s, 'drift', %s, %s, %s)
                """, (model_id, r.feature, message, severity))


def get_drift_history(model_id: str, feature: str, days: int = 30) -> list[dict]:
    """Time-series of drift values for a specific feature — used by drift chart."""
    since = datetime.utcnow() - timedelta(days=days)
    with get_db() as db:
        db.execute("""
            SELECT checked_at, ks_statistic, ks_pvalue, psi_score, status
            FROM drift_results
            WHERE model_id = %s AND feature_name = %s AND checked_at >= %s
            ORDER BY checked_at ASC
        """, (model_id, feature, since))
        rows = db.fetchall()
    return [dict(r) for r in rows] if rows else []


def get_latest_drift(model_id: str) -> list[dict]:
    """
    Latest drift result per feature for a model.
    Uses DISTINCT ON — PostgreSQL-specific but very efficient.
    Interview Q: "How did you get the latest row per group?"
    Answer: "DISTINCT ON (feature_name) ORDER BY feature_name, checked_at DESC
             is a PostgreSQL idiom for latest-per-group. It's equivalent to
             a correlated subquery but much more readable and faster with our index."
    """
    with get_db() as db:
        db.execute("""
            SELECT DISTINCT ON (feature_name)
                feature_name, ks_statistic, ks_pvalue, psi_score, status, checked_at
            FROM drift_results
            WHERE model_id = %s
            ORDER BY feature_name, checked_at DESC
        """, (model_id,))
        rows = db.fetchall()
    return [dict(r) for r in rows] if rows else []


# ──────────────────────────────────────────────
# Alerts
# ──────────────────────────────────────────────

def get_alerts(model_id: str | None = None, limit: int = 20) -> list[dict]:
    """Fetch recent alerts, optionally filtered by model."""
    with get_db() as db:
        if model_id:
            db.execute("""
                SELECT id, model_id, alert_type, feature_name, message,
                       severity, created_at, resolved_at
                FROM alerts
                WHERE model_id = %s
                ORDER BY created_at DESC
                LIMIT %s
            """, (model_id, limit))
        else:
            db.execute("""
                SELECT id, model_id, alert_type, feature_name, message,
                       severity, created_at, resolved_at
                FROM alerts
                ORDER BY created_at DESC
                LIMIT %s
            """, (limit,))
        rows = db.fetchall()
    return [dict(r) for r in rows] if rows else []


def resolve_alert(alert_id: int):
    """Mark an alert as resolved."""
    with get_db() as db:
        db.execute("""
            UPDATE alerts SET resolved_at = NOW()
            WHERE id = %s AND resolved_at IS NULL
        """, (alert_id,))
