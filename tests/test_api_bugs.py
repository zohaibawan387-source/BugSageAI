import io
import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)

def test_get_bugs_list():
    res = client.get("/api/bugs?page=1&page_size=10")
    assert res.status_code == 200
    data = res.json()
    assert "total" in data
    assert "bugs" in data
    assert isinstance(data["bugs"], list)

def test_submit_bug_with_ai_prediction():
    payload = {
        "title": "Segmentation fault during worker child process initialization",
        "description": "ap_run_child_init causes SIGSEGV when shared scoreboard memory is unmapped.",
        "product": "Apache HTTP Server",
        "component": "Core",
        "version": "2.4.50",
        "priority": "P1"
    }
    res = client.post("/api/bugs/submit", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["id"] > 0
    assert data["title"] == payload["title"]
    assert data["predicted_severity"] in ("blocker", "critical", "major", "normal", "minor", "trivial")
    assert "severity_confidence" in data

    # Clean up or check get
    bug_id = data["id"]
    get_res = client.get(f"/api/bugs/{bug_id}")
    assert get_res.status_code == 200
    assert get_res.json()["id"] == bug_id

def test_update_bug_status_and_severity():
    # Submit first
    res = client.post("/api/bugs/submit", json={
        "title": "Temporary bug for update test",
        "product": "TestProd",
        "component": "TestComp"
    })
    bug_id = res.json()["id"]

    # Update
    update_res = client.put(f"/api/bugs/{bug_id}", json={
        "status": "RESOLVED",
        "severity": "critical",
        "resolution": "Fixed via commit 99abcde"
    })
    assert update_res.status_code == 200
    updated_data = update_res.json()
    assert updated_data["status"] == "RESOLVED"
    assert updated_data["severity"] == "critical"
    assert updated_data["resolution"] == "Fixed via commit 99abcde"

def test_upload_csv_batch():
    csv_content = (
        "title,description,product,component,severity\n"
        "Batch Bug 1,Pool allocator leak,Apache,Core,major\n"
        "Batch Bug 2,Null pointer in filter,Tomcat,Catalina,critical\n"
    )
    file_bytes = io.BytesIO(csv_content.encode("utf-8"))
    files = {"file": ("test_batch.csv", file_bytes, "text/csv")}

    res = client.post("/api/bugs/upload-csv", files=files)
    assert res.status_code == 200
    data = res.json()
    assert data["total_processed"] >= 2
    assert data["inserted_count"] >= 2

def test_delete_bug():
    res = client.post("/api/bugs/submit", json={
        "title": "Bug to be deleted",
        "product": "Trash",
        "component": "Cleanup"
    })
    bug_id = res.json()["id"]

    del_res = client.delete(f"/api/bugs/{bug_id}")
    assert del_res.status_code == 200

    # Verify not found or 404
    get_res = client.get(f"/api/bugs/{bug_id}")
    assert get_res.status_code == 404
