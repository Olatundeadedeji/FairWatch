from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_summary_endpoint():
    response = client.get("/summary")
    assert response.status_code == 200
    data = response.json()
    assert data["model_name"] == "credit-risk-v1"
