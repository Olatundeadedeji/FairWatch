from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import engine, Base
from app.api.auth_routes import router as auth_router
from app.api.dashboard_routes import router as dashboard_router
from app.api.fairness_routes import router as fairness_router
from app.api.alert_routes import router as alert_router

# Create tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(title="FairWatch Pro API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(dashboard_router)
app.include_router(fairness_router)
app.include_router(alert_router)


@app.get("/health")
def health():
    """Check API server health status.

    Returns:
        dict: A JSON object with service status and name.
    """
    return {"status": "ok", "service": "FairWatch Pro"}
