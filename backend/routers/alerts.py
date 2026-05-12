# routers/alerts.py
from fastapi import APIRouter
from models.schemas import ResolveAlertPayload
from services.metric_store import get_alerts, resolve_alert

router = APIRouter(prefix="/api/v1", tags=["alerts"])


@router.get("/alerts")
async def alerts(model_id: str = None, limit: int = 20):
    rows = get_alerts(model_id, limit)
    active = [r for r in rows if r["resolved_at"] is None]
    return {"alerts": rows, "active_count": len(active), "total": len(rows)}


@router.post("/alerts/resolve")
async def resolve(payload: ResolveAlertPayload):
    resolve_alert(payload.alert_id)
    return {"status": "resolved", "alert_id": payload.alert_id}
