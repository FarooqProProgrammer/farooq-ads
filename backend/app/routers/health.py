from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import require_admin
from app.services.data_sync import run_full_sync

router = APIRouter(tags=["health"])


def _health_payload() -> dict[str, str]:
    return {
        "status": "ok",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "service": "OmniAds Backend",
        "version": "1.0.0",
    }


@router.get("/")
def root_health():
    return _health_payload()


@router.get("/health")
def docker_health():
    return _health_payload()


@router.get("/api/v1/health")
def api_health():
    return _health_payload()


@router.post("/api/v1/sync")
def trigger_sync(
    _admin: dict = Depends(require_admin),
    db: Session = Depends(get_db),
):
    try:
        stats = run_full_sync(db)
        return {
            "success": True,
            "message": "Data sync completed successfully",
            "stats": stats,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
    except Exception as exc:
        return {
            "success": False,
            "message": "Data sync failed",
            "error": str(exc),
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
