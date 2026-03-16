from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Alert, User
from app.schemas import AlertResponse, AlertUpdate
from app.auth import get_current_user

router = APIRouter(prefix="/api/alerts", tags=["alerts"])


@router.get("/", response_model=List[AlertResponse])
def list_alerts(
    model_id: int = Query(default=None),
    status: str = Query(default=None),
    severity: str = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List alerts with optional filtering by model, status, and severity.

    Args:
        model_id: Optional model ID to filter alerts by.
        status: Optional status filter ("active", "acknowledged", "resolved").
        severity: Optional severity filter ("critical", "high", "medium", "low").
        db: The database session.
        current_user: The authenticated user (required for access control).

    Returns:
        A list of Alert records ordered by creation date descending.
    """
    query = db.query(Alert)
    if model_id:
        query = query.filter(Alert.model_id == model_id)
    if status:
        query = query.filter(Alert.status == status)
    if severity:
        query = query.filter(Alert.severity == severity)

    return query.order_by(Alert.created_at.desc()).all()


@router.patch("/{alert_id}", response_model=AlertResponse)
def update_alert(
    alert_id: int,
    payload: AlertUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update an alert's status and/or notes.

    When status is set to "acknowledged", the current user's email and
    timestamp are recorded automatically.

    Args:
        alert_id: The ID of the alert to update.
        payload: The update data containing optional status and notes fields.
        db: The database session.
        current_user: The authenticated user (used for acknowledgment tracking).

    Returns:
        The updated Alert record.

    Raises:
        HTTPException: 404 if the alert is not found, 400 if the status
            value is invalid.
    """
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    if payload.status:
        if payload.status not in ("active", "acknowledged", "resolved"):
            raise HTTPException(status_code=400, detail="Invalid status")
        alert.status = payload.status
        if payload.status == "acknowledged":
            alert.acknowledged_by = current_user.email
            alert.acknowledged_at = datetime.utcnow()

    if payload.notes is not None:
        alert.notes = payload.notes

    db.commit()
    db.refresh(alert)
    return alert
