from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(String(50), default="analyst")  # admin, analyst, viewer
    created_at = Column(DateTime, default=datetime.utcnow)


class AIModel(Base):
    __tablename__ = "ai_models"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text)
    model_type = Column(String(100))  # classification, regression, etc.
    created_at = Column(DateTime, default=datetime.utcnow)

    metrics = relationship("MonitoringMetric", back_populates="model")
    fairness_metrics = relationship("FairnessMetric", back_populates="model")
    alerts = relationship("Alert", back_populates="model")


class MonitoringMetric(Base):
    __tablename__ = "monitoring_metrics"

    id = Column(Integer, primary_key=True, index=True)
    model_id = Column(Integer, ForeignKey("ai_models.id"), nullable=False)
    timestamp = Column(DateTime, nullable=False)
    accuracy = Column(Float)
    f1_score = Column(Float)
    drift_score = Column(Float)
    p95_latency_ms = Column(Float)
    missing_rate = Column(Float)
    total_predictions = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow)

    model = relationship("AIModel", back_populates="metrics")


class FairnessMetric(Base):
    __tablename__ = "fairness_metrics"

    id = Column(Integer, primary_key=True, index=True)
    model_id = Column(Integer, ForeignKey("ai_models.id"), nullable=False)
    timestamp = Column(DateTime, nullable=False)
    segment_name = Column(String(100), nullable=False)   # e.g. "age_group", "gender"
    segment_value = Column(String(100), nullable=False)   # e.g. "18-30", "female"
    accuracy = Column(Float)
    error_rate = Column(Float)
    false_positive_rate = Column(Float)
    false_negative_rate = Column(Float)
    prediction_count = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow)

    model = relationship("AIModel", back_populates="fairness_metrics")


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    model_id = Column(Integer, ForeignKey("ai_models.id"), nullable=False)
    metric_name = Column(String(100), nullable=False)
    threshold = Column(Float, nullable=False)
    actual_value = Column(Float, nullable=False)
    severity = Column(String(20), nullable=False)  # low, medium, high, critical
    status = Column(String(20), default="active")   # active, acknowledged, resolved
    message = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    acknowledged_by = Column(String(255))
    acknowledged_at = Column(DateTime)
    notes = Column(Text)

    model = relationship("AIModel", back_populates="alerts")
