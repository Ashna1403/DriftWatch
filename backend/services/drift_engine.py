# services/drift_engine.py
# THE MOST IMPORTANT FILE — know every line for interviews.
#
# Two drift detection methods:
#   1. KS-test  — detects distributional shift without assuming shape (non-parametric)
#   2. PSI      — industry-standard stability index from banking/credit risk
#
# Why two methods? They catch different things:
#   KS is sensitive to any distributional difference.
#   PSI is interpretable and threshold-stable — easier to action.

import numpy as np
import pandas as pd
from scipy import stats
from dataclasses import dataclass, asdict
from typing import Optional


# ──────────────────────────────────────────────
# Result data classes (Pydantic-serializable)
# ──────────────────────────────────────────────

@dataclass
class DriftResult:
    feature: str
    ks_statistic: float
    ks_pvalue: float
    psi_score: float
    status: str          # "ok" | "warn" | "drift"
    baseline_mean: float
    current_mean: float
    baseline_std: float
    current_std: float

    def to_dict(self):
        return asdict(self)


@dataclass
class MetricResult:
    accuracy: float
    precision: float
    recall: float
    f1_score: float
    roc_auc: float
    confusion_matrix: list  # [[TP, FP], [FN, TN]]


# ──────────────────────────────────────────────
# PSI — Population Stability Index
# ──────────────────────────────────────────────

def compute_psi(
    baseline: np.ndarray,
    current: np.ndarray,
    bins: int = 10
) -> float:
    """
    PSI = Σ (current% - baseline%) × ln(current% / baseline%)

    Interpretation:
        PSI < 0.10  → stable, no action needed
        PSI 0.10–0.20 → mild shift, monitor closely  (warn)
        PSI > 0.20  → significant drift, retrain likely (drift)

    Why percentile-based bins?
        Equal-width bins are skewed by outliers (e.g., income with 1 billionaire).
        Percentile bins ensure each bin has equal baseline population — statistically fairer.

    Why bins=10?
        Literature standard for PSI. More bins = sensitive to noise.
        Fewer bins = misses real distributional shape changes.
    """
    # Use baseline percentiles to define bin edges
    breakpoints = np.nanpercentile(baseline, np.linspace(0, 100, bins + 1))
    # De-duplicate edge case (constant feature)
    breakpoints = np.unique(breakpoints)
    if len(breakpoints) < 2:
        return 0.0  # constant feature — no drift possible

    baseline_counts, _ = np.histogram(baseline, bins=breakpoints)
    current_counts, _  = np.histogram(current,  bins=breakpoints)

    # Convert to proportions
    baseline_pct = baseline_counts / len(baseline)
    current_pct  = current_counts  / len(current)

    # Clip to avoid log(0) — standard practice
    baseline_pct = np.clip(baseline_pct, 1e-6, None)
    current_pct  = np.clip(current_pct,  1e-6, None)

    psi = np.sum(
        (current_pct - baseline_pct) * np.log(current_pct / baseline_pct)
    )
    return round(float(psi), 5)


# ──────────────────────────────────────────────
# KS Test — Kolmogorov-Smirnov
# ──────────────────────────────────────────────

def compute_ks(
    baseline: np.ndarray,
    current: np.ndarray
) -> tuple[float, float]:
    """
    Two-sample KS test: compares empirical CDFs of two distributions.
    Returns (statistic, p-value).

    statistic: max absolute difference between the two CDFs (0 to 1)
    p-value:   probability that this difference occurred by chance

    Decision rule: p_value < 0.05 → reject null (distributions are the same)
                   i.e., drift is statistically significant at 5% confidence

    Why KS over t-test?
        t-test assumes normality. Income, age, transaction amounts are NOT Gaussian.
        KS is non-parametric — works on any continuous distribution.
    """
    stat, pvalue = stats.ks_2samp(baseline, current)
    return round(float(stat), 5), round(float(pvalue), 5)


# ──────────────────────────────────────────────
# Drift status classification
# ──────────────────────────────────────────────

def classify_drift(psi: float, ks_pvalue: float) -> str:
    """
    Combines PSI and KS signals.
    Either metric breaching its threshold triggers the status.
    Conservative design: prefer false positives over missed drift.
    """
    if psi > 0.20 or ks_pvalue < 0.05:
        return "drift"
    elif psi > 0.10 or ks_pvalue < 0.10:
        return "warn"
    return "ok"


# ──────────────────────────────────────────────
# Main drift check — called by API router
# ──────────────────────────────────────────────

def run_drift_check(
    baseline_df: pd.DataFrame,
    current_df: pd.DataFrame,
    features: Optional[list[str]] = None
) -> list[DriftResult]:
    """
    Run KS + PSI for every feature.
    Returns list of DriftResult — one per feature.

    Args:
        baseline_df: DataFrame captured at training time
        current_df:  DataFrame from recent production inferences
        features:    Which columns to check (defaults to all shared columns)
    """
    if features is None:
        features = list(set(baseline_df.columns) & set(current_df.columns))

    results = []
    for feat in features:
        base = baseline_df[feat].dropna().values
        curr = current_df[feat].dropna().values

        if len(base) < 30 or len(curr) < 30:
            # Not enough data for reliable statistics — skip
            # Threshold of 30 is a common statistical convention (CLT)
            continue

        psi              = compute_psi(base, curr)
        ks_stat, ks_pval = compute_ks(base, curr)
        status           = classify_drift(psi, ks_pval)

        results.append(DriftResult(
            feature=feat,
            ks_statistic=ks_stat,
            ks_pvalue=ks_pval,
            psi_score=psi,
            status=status,
            baseline_mean=round(float(np.mean(base)), 4),
            current_mean=round(float(np.mean(curr)), 4),
            baseline_std=round(float(np.std(base)), 4),
            current_std=round(float(np.std(curr)), 4),
        ))

    # Sort: worst drift first — most actionable at top
    status_order = {"drift": 0, "warn": 1, "ok": 2}
    results.sort(key=lambda r: (status_order[r.status], -r.psi_score))
    return results


# ──────────────────────────────────────────────
# Metric computation helpers
# ──────────────────────────────────────────────

def compute_metrics(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    y_prob: Optional[np.ndarray] = None
) -> MetricResult:
    """
    Compute classification metrics from predictions.
    Used when ground truth labels become available (delayed feedback).
    """
    from sklearn.metrics import (
        accuracy_score, precision_score, recall_score,
        f1_score, roc_auc_score, confusion_matrix
    )

    acc  = accuracy_score(y_true, y_pred)
    prec = precision_score(y_true, y_pred, zero_division=0)
    rec  = recall_score(y_true, y_pred, zero_division=0)
    f1   = f1_score(y_true, y_pred, zero_division=0)
    auc  = roc_auc_score(y_true, y_prob) if y_prob is not None else 0.0
    cm   = confusion_matrix(y_true, y_pred).tolist()

    return MetricResult(
        accuracy=round(acc, 4),
        precision=round(prec, 4),
        recall=round(rec, 4),
        f1_score=round(f1, 4),
        roc_auc=round(auc, 4),
        confusion_matrix=cm,
    )


def generate_synthetic_baseline(model_id: str, n: int = 1000) -> pd.DataFrame:
    """
    Generate realistic synthetic baseline data for demo/testing.
    In production, this would be replaced by your actual training set statistics.

    Interview note: "I used synthetic data to validate the drift engine
    before connecting real inference logs. This let me unit-test the
    statistical functions independently of the database."
    """
    np.random.seed(42)

    if "credit" in model_id:
        return pd.DataFrame({
            "age_bucket":    np.random.normal(42, 12, n).clip(18, 80),
            "income_log":    np.random.normal(10.8, 0.6, n),
            "credit_util":   np.random.beta(2, 5, n),
            "payment_hist":  np.random.normal(0.92, 0.08, n).clip(0, 1),
            "debt_ratio":    np.random.beta(1.5, 4, n),
        })
    elif "churn" in model_id:
        return pd.DataFrame({
            "tenure_months": np.random.exponential(24, n).clip(1, 120),
            "monthly_spend": np.random.lognormal(4.2, 0.5, n),
            "support_calls": np.random.poisson(1.2, n).astype(float),
            "login_freq":    np.random.normal(8, 3, n).clip(0, 30),
        })
    else:
        return pd.DataFrame({
            "feature_1": np.random.normal(0, 1, n),
            "feature_2": np.random.normal(5, 2, n),
            "feature_3": np.random.beta(2, 3, n),
        })


def inject_drift(df: pd.DataFrame, feature: str, drift_magnitude: float = 0.5) -> pd.DataFrame:
    """
    Simulate drift by shifting a feature's distribution.
    Used for testing — not deployed in production.

    drift_magnitude: fraction of std to shift the mean by
    """
    drifted = df.copy()
    std = drifted[feature].std()
    drifted[feature] = drifted[feature] + drift_magnitude * std
    return drifted
