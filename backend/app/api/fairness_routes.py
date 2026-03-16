from datetime import datetime, timedelta
from typing import List

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models import FairnessMetric, User
from app.schemas import FairnessMetricResponse
from app.auth import get_current_user

router = APIRouter(prefix="/api/fairness", tags=["fairness"])


@router.get("/{model_id}", response_model=List[FairnessMetricResponse])
def get_fairness_metrics(
    model_id: int,
    segment_name: str = Query(default=None),
    days: int = Query(default=7, ge=1, le=90),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve fairness metrics for a model, optionally filtered by segment.

    Args:
        model_id: The ID of the AI model to query.
        segment_name: Optional demographic segment name to filter by
            (e.g., "age_group", "gender").
        days: Number of days of history to return (1-90, default 7).
        db: The database session.
        current_user: The authenticated user (required for access control).

    Returns:
        A list of FairnessMetric records ordered by timestamp descending.
    """
    cutoff = datetime.utcnow() - timedelta(days=days)
    query = db.query(FairnessMetric).filter(
        FairnessMetric.model_id == model_id,
        FairnessMetric.timestamp >= cutoff,
    )
    if segment_name:
        query = query.filter(FairnessMetric.segment_name == segment_name)

    return query.order_by(FairnessMetric.timestamp.desc()).all()


@router.get("/{model_id}/segments")
def get_available_segments(
    model_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all distinct demographic segments and their values for a model.

    Args:
        model_id: The ID of the AI model to query.
        db: The database session.
        current_user: The authenticated user (required for access control).

    Returns:
        A dict mapping segment names to lists of segment values,
        e.g. {"age_group": ["18-30", "31-50", "51+"]}.
    """
    rows = (
        db.query(FairnessMetric.segment_name, FairnessMetric.segment_value)
        .filter(FairnessMetric.model_id == model_id)
        .distinct()
        .all()
    )
    segments = {}
    for name, value in rows:
        segments.setdefault(name, []).append(value)
    return segments


@router.get("/{model_id}/latest-comparison")
def get_latest_fairness_comparison(
    model_id: int,
    segment_name: str = Query(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get the most recent fairness metrics for cross-segment comparison.

    Retrieves the latest fairness snapshot for all values within a given
    segment, enabling side-by-side equity comparison.

    Args:
        model_id: The ID of the AI model to query.
        segment_name: The demographic segment to compare across
            (e.g., "gender", "ethnicity").
        db: The database session.
        current_user: The authenticated user (required for access control).

    Returns:
        A list of FairnessMetric records from the most recent timestamp,
        one per segment value. Returns an empty list if no data exists.
    """
    # Find latest timestamp for this model & segment
    latest_ts = (
        db.query(func.max(FairnessMetric.timestamp))
        .filter(
            FairnessMetric.model_id == model_id,
            FairnessMetric.segment_name == segment_name,
        )
        .scalar()
    )
    if not latest_ts:
        return []

    return (
        db.query(FairnessMetric)
        .filter(
            FairnessMetric.model_id == model_id,
            FairnessMetric.segment_name == segment_name,
            FairnessMetric.timestamp == latest_ts,
        )
        .all()
    )
