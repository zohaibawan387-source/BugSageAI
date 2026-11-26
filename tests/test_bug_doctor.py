import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)

def test_doctor_diagnose_endpoint():
    payload = {
        "title": "Deadlock in worker thread when acquiring pool lock",
        "description": "Thread 1 holds mutex A waiting for B, thread 2 holds B waiting for A.",
        "product": "Apache HTTP Server",
        "component": "Core",
        "top_k": 3
    }
    res = client.post("/api/doctor/diagnose", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert "suggested_category" in data
    assert "root_cause_suggestions" in data
    assert isinstance(data["root_cause_suggestions"], list)
    assert len(data["root_cause_suggestions"]) > 0
    assert "troubleshooting_steps" in data
    assert isinstance(data["troubleshooting_steps"], list)
    assert len(data["troubleshooting_steps"]) > 0
    assert "verified_historical_fixes" in data
    assert isinstance(data["verified_historical_fixes"], list)

def test_doctor_confirm_solution():
    # Submit a bug first to get a valid bug_id
    sub = client.post("/api/bugs/submit", json={
        "title": "Deadlock test for confirm",
        "product": "Apache",
        "component": "Core"
    })
    bug_id = sub.json()["id"]

    res = client.post(f"/api/doctor/confirm?bug_id={bug_id}&confirmed=true&resolution_notes=FixVerifiedByDev")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] in ("SUCCESS", "CONFIRMED")
    assert data["bug_id"] == bug_id
