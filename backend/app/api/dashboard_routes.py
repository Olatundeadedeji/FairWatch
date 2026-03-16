from datetime import datetime, timedelta
from typing import List

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models import AIModel, MonitoringMetric, Alert, User
from app.schemas import AIModelResponse, MonitoringMetricResponse, DashboardSummary
from app.auth import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/models", response_model=List[AIModelResponse])
def list_models(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all registered AI models.

    Args:
        db: The database session.
        current_user: The authenticated user (required for access control).

    Returns:
        A list of all AIModel records.
    """
    return db.query(AIModel).all()


@router.get("/summary", response_model=List[DashboardSummary])
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate a health summary for all monitored AI models.

    Aggregates the latest metrics (accuracy, drift, latency, missing rate),
    active alert count, and prediction volume over the last 24 hours for
    each model.

    Args:
        db: The database session.
        current_user: The authenticated user (required for access control).

    Returns:
        A list of DashboardSummary objects, one per model.
    """
    models = db.query(AIModel).all()
    summaries = []

    for model in models:
        latest = (
            db.query(MonitoringMetric)
            .filter(MonitoringMetric.model_id == model.id)
            .order_by(MonitoringMetric.timestamp.desc())
            .first()
        )
        active_alerts = (
            db.query(func.count(Alert.id))
            .filter(Alert.model_id == model.id, Alert.status == "active")
            .scalar()
        )
        # Sum predictions in last 24h
        cutoff = datetime.utcnow() - timedelta(hours=24)
        preds_24h = (
            db.query(func.sum(MonitoringMetric.total_predictions))
            .filter(
                MonitoringMetric.model_id == model.id,
                MonitoringMetric.timestamp >= cutoff,
            )
            .scalar()
        )

        summaries.append(
            DashboardSummary(
                model_name=model.name,
                model_id=model.id,
                latest_accuracy=latest.accuracy if latest else None,
                latest_drift=latest.drift_score if latest else None,
                latest_latency=latest.p95_latency_ms if latest else None,
                latest_missing_rate=latest.missing_rate if latest else None,
                active_alerts=active_alerts or 0,
                total_predictions_24h=preds_24h,
            )
        )

    return summaries


@router.get("/metrics/{model_id}", response_model=List[MonitoringMetricResponse])
def get_model_metrics(
    model_id: int,
    days: int = Query(default=7, ge=1, le=90),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve time-series monitoring metrics for a specific model.

    Args:
        model_id: The ID of the AI model to query.
        days: Number of days of history to return (1-90, default 7).
        db: The database session.
        current_user: The authenticated user (required for access control).

    Returns:
        A list of MonitoringMetric records ordered by timestamp ascending.
    """
    cutoff = datetime.utcnow() - timedelta(days=days)
    return (
        db.query(MonitoringMetric)
        .filter(
            MonitoringMetric.model_id == model_id,
            MonitoringMetric.timestamp >= cutoff,
        )
        .order_by(MonitoringMetric.timestamp.asc())
        .all()
    )
