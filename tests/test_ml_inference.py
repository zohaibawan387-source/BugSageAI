import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)

def test_predict_severity_endpoint():
    payload = {
        "title": "Kernel crash and memory corruption during high volume packet processing",
        "description": "Buffer overrun in packet handler leads to instant kernel panic and system restart.",
        "product": "Linux Kernel",
        "component": "Networking"
    }
    res = client.post("/api/ml/predict-severity", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert "predicted_severity" in data
    assert data["predicted_severity"] in ("blocker", "critical", "major", "normal", "minor", "trivial")
    assert "confidence" in data
    assert data["confidence"] > 0
    assert "class_probabilities" in data
    assert len(data["class_probabilities"]) == 6
    assert "inference_time_ms" in data

def test_detect_duplicates_endpoint():
    payload = {
        "title": "SocketAppender hangs when remote logging server unreachable",
        "description": "Connection times out and worker thread blocks indefinitely without reconnecting.",
        "product": "Log4j",
        "component": "Appender",
        "top_k": 5
    }
    res = client.post("/api/ml/detect-duplicates", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert "is_duplicate" in data
    assert "candidates" in data
    assert isinstance(data["candidates"], list)
    assert len(data["candidates"]) > 0

    top = data["candidates"][0]
    assert "similarity_score" in top
    assert "reranker_confidence" in top
    assert 0.0 <= top["similarity_score"] <= 100.0

def test_review_duplicate_action():
    # Submit a bug first to get a valid bug ID
    sub = client.post("/api/bugs/submit", json={
        "title": "Duplicate review test target",
        "product": "Log4j",
        "component": "Appender"
    })
    bug_id = sub.json()["id"]

    review_payload = {
        "bug_id": bug_id,
        "target_duplicate_id": 1001,
        "decision": "CONFIRM_DUPLICATE",
        "reviewer_notes": "Identical root cause confirmed in SocketAppender.java"
    }
    res = client.post("/api/ml/review-duplicate", json=review_payload)
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "SUCCESS"
    assert data["decision"] == "CONFIRM_DUPLICATE"
