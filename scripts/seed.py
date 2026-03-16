"""
Seed script for FairWatch Pro - Healthcare AI Monitoring scenario.

Creates sample data for 3 healthcare AI models:
1. Patient Readmission Predictor
2. Diagnostic Imaging Classifier
3. Clinical Risk Scorer

Fairness segments: age_group, gender, insurance_type
"""

import sys
import os
import random
from datetime import datetime, timedelta

# Allow running from project root or scripts/
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from app.database import engine, SessionLocal, Base
from app.models import User, AIModel, MonitoringMetric, FairnessMetric, Alert
from app.auth import hash_password

random.seed(42)


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    # Clear existing data
    for table in [Alert, FairnessMetric, MonitoringMetric, AIModel, User]:
        db.query(table).delete()
    db.commit()

    # --- Users ---
    users = [
        User(
            email="admin@ola.ai",
            password_hash=hash_password("admin123"),
            full_name="Dr. Sarah Chen",
            role="admin",
        ),
        User(
            email="analyst@ola.ai",
            password_hash=hash_password("analyst123"),
            full_name="James Rivera",
            role="analyst",
        ),
        User(
            email="viewer@ola.ai",
            password_hash=hash_password("viewer123"),
            full_name="Maya Patel",
            role="viewer",
        ),
    ]
    db.add_all(users)
    db.commit()
    print(f"Created {len(users)} users")

    # --- AI Models ---
    models_data = [
        {
            "name": "Patient Readmission Predictor",
            "description": "Predicts 30-day hospital readmission risk for discharged patients. "
            "Used by care coordinators to prioritize follow-up interventions.",
            "model_type": "binary_classification",
        },
        {
            "name": "Diagnostic Imaging Classifier",
            "description": "Classifies chest X-ray images for pneumonia, cardiomegaly, and normal findings. "
            "Supports radiologist workflow as a second-read tool.",
            "model_type": "multi_class_classification",
        },
        {
            "name": "Clinical Risk Scorer",
            "description": "Computes a severity score (0-100) for emergency department triage. "
            "Assists nurses with prioritization of incoming patients.",
            "model_type": "regression",
        },
    ]
    models = []
    for md in models_data:
        m = AIModel(**md)
        db.add(m)
        db.commit()
        db.refresh(m)
        models.append(m)
    print(f"Created {len(models)} AI models")

    # --- Monitoring Metrics (last 30 days, every 6 hours) ---
    now = datetime.utcnow()
    intervals = 30 * 4  # 30 days * 4 intervals/day

    # Base profiles for each model (accuracy, f1, drift, latency, missing_rate, predictions)
    profiles = [
        {"acc": 0.87, "f1": 0.84, "drift": 0.08, "lat": 120, "miss": 0.02, "preds": 450},
        {"acc": 0.92, "f1": 0.90, "drift": 0.05, "lat": 850, "miss": 0.01, "preds": 200},
        {"acc": 0.81, "f1": 0.78, "drift": 0.12, "lat": 45, "miss": 0.04, "preds": 800},
    ]

    metric_count = 0
    for model, profile in zip(models, profiles):
        for i in range(intervals):
            ts = now - timedelta(hours=6 * (intervals - i))

            # Simulate gradual drift increase over time
            drift_trend = profile["drift"] + (i / intervals) * 0.10
            # Simulate slight accuracy degradation with drift
            acc_noise = random.gauss(0, 0.015)
            acc = max(0.5, min(1.0, profile["acc"] - (i / intervals) * 0.03 + acc_noise))
            f1 = max(0.4, min(1.0, profile["f1"] - (i / intervals) * 0.04 + random.gauss(0, 0.02)))

            metric = MonitoringMetric(
                model_id=model.id,
                timestamp=ts,
                accuracy=round(acc, 4),
                f1_score=round(f1, 4),
                drift_score=round(drift_trend + random.gauss(0, 0.02), 4),
                p95_latency_ms=round(profile["lat"] + random.gauss(0, profile["lat"] * 0.1), 1),
                missing_rate=round(max(0, profile["miss"] + random.gauss(0, 0.005)), 4),
                total_predictions=int(profile["preds"] + random.gauss(0, profile["preds"] * 0.1)),
            )
            db.add(metric)
            metric_count += 1

    db.commit()
    print(f"Created {metric_count} monitoring metrics")

    # --- Fairness Metrics ---
    segments = {
        "age_group": ["18-30", "31-50", "51-65", "65+"],
        "gender": ["male", "female", "non-binary"],
        "insurance_type": ["private", "medicare", "medicaid", "uninsured"],
    }

    # Bias profiles: slight disadvantage for certain groups
    bias_map = {
        ("age_group", "65+"): -0.06,
        ("age_group", "18-30"): 0.02,
        ("gender", "non-binary"): -0.04,
        ("insurance_type", "uninsured"): -0.08,
        ("insurance_type", "medicaid"): -0.05,
    }

    fairness_count = 0
    fairness_intervals = 30  # daily
    for model, profile in zip(models, profiles):
        for day in range(fairness_intervals):
            ts = now - timedelta(days=fairness_intervals - day)
            for seg_name, seg_values in segments.items():
                for seg_val in seg_values:
                    bias = bias_map.get((seg_name, seg_val), 0)
                    base_acc = profile["acc"] + bias + random.gauss(0, 0.02)
                    base_acc = max(0.5, min(1.0, base_acc))
                    err = 1.0 - base_acc

                    fm = FairnessMetric(
                        model_id=model.id,
                        timestamp=ts,
                        segment_name=seg_name,
                        segment_value=seg_val,
                        accuracy=round(base_acc, 4),
                        error_rate=round(err, 4),
                        false_positive_rate=round(max(0, err * 0.6 + random.gauss(0, 0.01)), 4),
                        false_negative_rate=round(max(0, err * 0.4 + random.gauss(0, 0.01)), 4),
                        prediction_count=int(profile["preds"] / len(seg_values) + random.gauss(0, 20)),
                    )
                    db.add(fm)
                    fairness_count += 1

    db.commit()
    print(f"Created {fairness_count} fairness metrics")

    # --- Alerts ---
    alerts_data = [
        {
            "model_id": models[0].id,
            "metric_name": "drift_score",
            "threshold": 0.15,
            "actual_value": 0.19,
            "severity": "high",
            "status": "active",
            "message": "Input feature drift exceeded threshold for Patient Readmission Predictor. "
            "Distribution shift detected in lab_results and vital_signs features.",
            "created_at": now - timedelta(hours=3),
        },
        {
            "model_id": models[0].id,
            "metric_name": "fairness_gap",
            "threshold": 0.05,
            "actual_value": 0.08,
            "severity": "critical",
            "status": "active",
            "message": "Accuracy gap between insured and uninsured patients exceeds 8% for readmission model. "
            "Uninsured patients show significantly higher false negative rates.",
            "created_at": now - timedelta(hours=1),
        },
        {
            "model_id": models[1].id,
            "metric_name": "p95_latency_ms",
            "threshold": 1000,
            "actual_value": 1150,
            "severity": "medium",
            "status": "acknowledged",
            "message": "P95 latency for Diagnostic Imaging Classifier exceeded 1000ms. "
            "May affect radiologist workflow during peak hours.",
            "created_at": now - timedelta(days=1),
            "acknowledged_by": "analyst@ola.ai",
            "acknowledged_at": now - timedelta(hours=18),
            "notes": "Investigating GPU utilization on inference server. May need to scale horizontally.",
        },
        {
            "model_id": models[2].id,
            "metric_name": "missing_rate",
            "threshold": 0.05,
            "actual_value": 0.07,
            "severity": "medium",
            "status": "active",
            "message": "Missing data rate increased for Clinical Risk Scorer. "
            "New EHR integration may have schema mismatches in medication_history field.",
            "created_at": now - timedelta(hours=6),
        },
        {
            "model_id": models[2].id,
            "metric_name": "accuracy",
            "threshold": 0.80,
            "actual_value": 0.77,
            "severity": "high",
            "status": "resolved",
            "message": "Accuracy for Clinical Risk Scorer dropped below 80%. "
            "Root cause: seasonal flu surge changed patient population distribution.",
            "created_at": now - timedelta(days=5),
            "acknowledged_by": "admin@ola.ai",
            "acknowledged_at": now - timedelta(days=4),
            "notes": "Resolved after retraining with updated seasonal data. Accuracy restored to 82%.",
        },
        {
            "model_id": models[1].id,
            "metric_name": "fairness_gap",
            "threshold": 0.05,
            "actual_value": 0.06,
            "severity": "high",
            "status": "active",
            "message": "Age-based accuracy gap detected in Imaging Classifier. "
            "Patients 65+ show 6% lower classification accuracy, particularly for cardiomegaly.",
            "created_at": now - timedelta(hours=12),
        },
    ]

    for ad in alerts_data:
        db.add(Alert(**ad))
    db.commit()
    print(f"Created {len(alerts_data)} alerts")

    db.close()
    print("\nSeed complete! Login credentials:")
    print("  admin@ola.ai / admin123")
    print("  analyst@ola.ai / analyst123")
    print("  viewer@ola.ai / viewer123")


if __name__ == "__main__":
    seed()
