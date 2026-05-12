-- db/init.sql
-- All tables use IF NOT EXISTS — safe to run on every startup.
-- Why PostgreSQL: joins between models/metrics/drift, window functions,
-- and concurrent write safety. SQLite can't handle concurrent API writes.

CREATE TABLE IF NOT EXISTS models (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    created_at  TIMESTAMP DEFAULT NOW()
);

-- One row per periodic evaluation of a deployed model
CREATE TABLE IF NOT EXISTS metric_snapshots (
    id           SERIAL PRIMARY KEY,
    model_id     VARCHAR(100) NOT NULL,
    snapshot_at  TIMESTAMP DEFAULT NOW(),
    accuracy     FLOAT CHECK (accuracy BETWEEN 0 AND 1),
    precision_sc FLOAT CHECK (precision_sc BETWEEN 0 AND 1),
    recall       FLOAT CHECK (recall BETWEEN 0 AND 1),
    f1_score     FLOAT CHECK (f1_score BETWEEN 0 AND 1),
    roc_auc      FLOAT CHECK (roc_auc BETWEEN 0 AND 1),
    sample_count INTEGER
);

-- Stores batches of production feature values for drift comparison
CREATE TABLE IF NOT EXISTS inference_logs (
    id          SERIAL PRIMARY KEY,
    model_id    VARCHAR(100) NOT NULL,
    logged_at   TIMESTAMP DEFAULT NOW(),
    feature_name VARCHAR(100) NOT NULL,
    value       FLOAT NOT NULL
);

-- One row per feature per drift check run
CREATE TABLE IF NOT EXISTS drift_results (
    id           SERIAL PRIMARY KEY,
    model_id     VARCHAR(100) NOT NULL,
    feature_name VARCHAR(100) NOT NULL,
    checked_at   TIMESTAMP DEFAULT NOW(),
    ks_statistic FLOAT,
    ks_pvalue    FLOAT,
    psi_score    FLOAT,
    status       VARCHAR(10) CHECK (status IN ('ok', 'warn', 'drift'))
);

-- Alert log — written when thresholds are breached
CREATE TABLE IF NOT EXISTS alerts (
    id           SERIAL PRIMARY KEY,
    model_id     VARCHAR(100) NOT NULL,
    alert_type   VARCHAR(50)  NOT NULL,
    feature_name VARCHAR(100),
    message      TEXT         NOT NULL,
    severity     VARCHAR(10)  CHECK (severity IN ('info', 'warn', 'critical')),
    created_at   TIMESTAMP    DEFAULT NOW(),
    resolved_at  TIMESTAMP    -- NULL = still active
);

-- Indexes for time-series queries — critical for dashboard responsiveness
-- Why: without indexes, "last 30 days of drift for model X" does a full table scan
CREATE INDEX IF NOT EXISTS idx_drift_model_time
    ON drift_results(model_id, checked_at DESC);

CREATE INDEX IF NOT EXISTS idx_metrics_model_time
    ON metric_snapshots(model_id, snapshot_at DESC);

CREATE INDEX IF NOT EXISTS idx_inference_model_feature
    ON inference_logs(model_id, feature_name, logged_at DESC);

CREATE INDEX IF NOT EXISTS idx_alerts_model_active
    ON alerts(model_id, resolved_at, created_at DESC);

-- Seed baseline models (idempotent via ON CONFLICT DO NOTHING)
INSERT INTO models (name, description)
VALUES
    ('credit-risk-v2',  'Binary classifier for credit default prediction'),
    ('churn-classifier','Predicts 30-day customer churn probability'),
    ('fraud-detector',  'Real-time transaction fraud detection'),
    ('recommend-v1',    'Collaborative filtering recommendation engine')
ON CONFLICT (name) DO NOTHING;
