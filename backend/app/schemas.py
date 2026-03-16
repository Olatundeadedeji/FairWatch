from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class AppBaseModel(BaseModel):
    model_config = {"from_attributes": True, "protected_namespaces": ()}


# --- Auth ---
class UserCreate(BaseModel):
    email: str
    password: str
    full_name: str


class UserResponse(AppBaseModel):
    id: int
    email: str
    full_name: str
    role: str
    created_at: datetime


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class LoginRequest(BaseModel):
    email: str
    password: str


# --- Models ---
class AIModelResponse(AppBaseModel):
    id: int
    name: str
    description: Optional[str]
    model_type: Optional[str]
    created_at: datetime


# --- Monitoring Metrics ---
class MonitoringMetricResponse(AppBaseModel):
    id: int
    model_id: int
    timestamp: datetime
    accuracy: Optional[float]
    f1_score: Optional[float]
    drift_score: Optional[float]
    p95_latency_ms: Optional[float]
    missing_rate: Optional[float]
    total_predictions: Optional[int]


class DashboardSummary(AppBaseModel):
    model_name: str
    model_id: int
    latest_accuracy: Optional[float]
    latest_drift: Optional[float]
    latest_latency: Optional[float]
    latest_missing_rate: Optional[float]
    active_alerts: int
    total_predictions_24h: Optional[int]


# --- Fairness ---
class FairnessMetricResponse(AppBaseModel):
    id: int
    model_id: int
    timestamp: datetime
    segment_name: str
    segment_value: str
    accuracy: Optional[float]
    error_rate: Optional[float]
    false_positive_rate: Optional[float]
    false_negative_rate: Optional[float]
    prediction_count: Optional[int]


# --- Alerts ---
class AlertResponse(AppBaseModel):
    id: int
    model_id: int
    metric_name: str
    threshold: float
    actual_value: float
    severity: str
    status: str
    message: Optional[str]
    created_at: datetime
    acknowledged_by: Optional[str]
    acknowledged_at: Optional[datetime]
    notes: Optional[str]


class AlertUpdate(BaseModel):
    status: Optional[str] = None
    notes: Optional[str] = None
