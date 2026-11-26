import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)

def test_feedback_logging_and_listing():
    # Submit bug first
    sub = client.post("/api/bugs/submit", json={
        "title": "Bug for feedback logging test",
        "product": "Payment",
        "component": "Gateway"
    })
    bug_id = sub.json()["id"]

    feedback_payload = {
        "bug_id": bug_id,
        "feedback_type": "severity_override",
        "machine_prediction": "normal",
        "human_decision": "blocker",
        "actual_resolution": "Escalated to P0 hotfix",
        "notes": "Affects critical production payment pipeline."
    }
    post_res = client.post("/api/feedback", json=feedback_payload)
    assert post_res.status_code == 200
    data = post_res.json()
    assert data["bug_id"] == bug_id
    assert data["human_decision"] == "blocker"

    # List feedback
    list_res = client.get("/api/feedback")
    assert list_res.status_code == 200
    entries = list_res.json()
    assert isinstance(entries, list)
    assert any(e["bug_id"] == bug_id for e in entries)

def test_export_csv_endpoint():
    res = client.get("/api/reports/export/csv")
    assert res.status_code == 200
    assert "text/csv" in res.headers.get("content-type", "")
    assert "id,title,product" in res.text.lower()
    assert "severity" in res.text.lower()

def test_export_json_endpoint():
    res = client.get("/api/reports/export/json")
    assert res.status_code == 200
    assert "application/json" in res.headers.get("content-type", "")
    data = res.json()
    assert isinstance(data, list)

def test_summary_html_endpoint():
    res = client.get("/api/reports/summary-html")
    assert res.status_code == 200
    assert "text/html" in res.headers.get("content-type", "")
    assert "BugSage AI" in res.text

def test_admin_health_and_settings():
    # Health check
    h_res = client.get("/api/admin/health")
    assert h_res.status_code == 200
    h_data = h_res.json()
    assert h_data["status"] == "HEALTHY"
    assert h_data["faiss_index_loaded"] is True

    # Settings get
    s_res = client.get("/api/admin/settings")
    assert s_res.status_code == 200

    # Settings update
    update_res = client.post("/api/admin/settings", json={
        "duplicate_threshold": 0.80,
        "retrieval_top_k": 8
    })
    assert update_res.status_code == 200
    assert update_res.json()["duplicate_threshold"] == 0.80

def test_analytics_dashboard_and_trends():
    dash_res = client.get("/api/analytics/dashboard")
    assert dash_res.status_code == 200
    d_data = dash_res.json()
    assert "total_bugs" in d_data
    assert "severity_distribution" in d_data

    trends_res = client.get("/api/analytics/trends")
    assert trends_res.status_code == 200
    t_data = trends_res.json()
    assert "top_products" in t_data
    assert "top_components" in t_data
    assert all("product" in item for item in t_data["top_products"])
    assert all("component" in item for item in t_data["top_components"])
