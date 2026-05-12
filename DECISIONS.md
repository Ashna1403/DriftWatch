# Architectural Decisions — DriftWatch

This file documents key design decisions and their tradeoffs.
Written for interviews: every choice here is something I can defend.

---

## 1. Why FastAPI over Flask or Django?

**Chose:** FastAPI  
**Rejected:** Flask, Django

Flask would work fine but lacks native async support and auto-generated OpenAPI docs.
Django gives you an ORM and admin panel I don't need — it's built for full CRUD apps,
not a monitoring API. FastAPI's Pydantic validation caught several bugs during
development (wrong field types in my ingest payloads) that Flask would have silently
accepted.

**Tradeoff accepted:** FastAPI has a smaller ecosystem than Django and fewer
ready-made auth solutions. For a monitoring API with no user accounts, that's fine.

---

## 2. Why raw SQL over SQLAlchemy ORM?

**Chose:** psycopg2 with raw SQL  
**Rejected:** SQLAlchemy ORM

I write DISTINCT ON queries for latest-per-group and window functions for rolling stats.
These are hard to express cleanly in ORM syntax and I'd end up dropping to raw SQL anyway.
Writing SQL directly forced me to learn the index design — I know exactly why the
`(model_id, checked_at DESC)` composite index makes my queries fast.

**Tradeoff accepted:** Migrations are manual. In production I'd add Alembic.

---

## 3. Why two drift methods (KS + PSI)?

**Chose:** Both KS-test AND PSI  
**Rejected:** Just one

They catch different things. KS-test is sensitive to any distributional difference
(shape, tails, bimodality). PSI is interpretable and threshold-stable — a PSI of 0.15
means something concrete to a data scientist. Using both means fewer missed drift events
and a clearer severity signal. A feature that triggers both is definitely drifting.

**Tradeoff accepted:** Two metrics mean two thresholds to configure and two values to
explain to stakeholders. I documented the standard industry thresholds with citations.

---

## 4. Why polling (SWR 30s) over WebSockets?

**Chose:** SWR polling every 30 seconds  
**Rejected:** WebSocket / SSE

Model drift doesn't change in real-time — it changes over hours or days. A 30-second
poll gives a good enough "live" feel without the complexity of managing WebSocket
connections, reconnection logic, and server-side event broadcasting.

**Tradeoff accepted:** 30s delay before an alert appears on screen. Acceptable for
drift detection. Would reconsider for real-time fraud monitoring dashboards.

---

## 5. Why synthetic baseline data instead of storing training set?

**Chose:** Synthetic reproducible baseline via `generate_synthetic_baseline()`  
**Rejected:** Uploading and storing the actual training dataset

The training set can be gigabytes. Storing raw feature distributions as percentile
breakpoints would be the production approach (the PSI binning naturally compresses them).
For this project, synthetic data with a fixed seed produces stable, realistic baselines
that demonstrate the drift engine correctly.

**Production upgrade path:** Add a `baseline_snapshots` table. At model registration,
store the 10th/20th/...90th percentile breakpoints per feature. PSI computation can
then use stored breakpoints instead of recomputing from raw data.

---

## 6. Why no Kubernetes / microservices?

**Chose:** Monolith — one FastAPI app, one Postgres  
**Rejected:** Separate drift-service, metrics-service, alert-service

The monitoring engine processes at most a few thousand data points per request.
There is no scaling problem that requires distributing this. Microservices would add
network latency between services, complex service discovery, and deployment overhead
that obscures what the project is actually doing.

Simple architecture + exceptional execution beats complex architecture + shallow execution.

---

## What I Would Do Differently in Production

1. **Baseline storage:** Store feature percentile breakpoints in DB at model registration time
2. **Async drift computation:** Run drift checks as background tasks (FastAPI BackgroundTasks or Celery)
3. **Auth:** Add API key middleware — currently the API is open
4. **Migrations:** Use Alembic for DB schema versioning
5. **Alert channels:** Webhook / Slack integration for alert notifications
6. **Adaptive PSI bins:** Use adaptive binning (Freedman-Diaconis) instead of fixed 10 bins
