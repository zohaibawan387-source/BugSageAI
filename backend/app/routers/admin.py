from fastapi import APIRouter
import os
import json
from datetime import datetime
from backend.app.models import SystemSettings, SystemHealth
from backend.app.database import get_collection, Database
from backend.app.services.ml_service import ml_service

router = APIRouter(prefix="/api/admin", tags=["Admin Settings & System Health"])

SETTINGS_FILE = os.path.join("ml", "configs", "admin_settings.json")
CORPUS_PATH = os.path.join("ml", "data", "processed", "bug_corpus.json")

@router.get("/settings", response_model=SystemSettings)
def get_settings():
    if os.path.exists(SETTINGS_FILE):
        try:
            with open(SETTINGS_FILE, "r") as f:
                d = json.load(f)
                return SystemSettings(**d)
        except Exception:
            pass
    return SystemSettings()

@router.post("/settings", response_model=SystemSettings)
def update_settings(new_settings: SystemSettings):
    os.makedirs(os.path.dirname(SETTINGS_FILE), exist_ok=True)
    with open(SETTINGS_FILE, "w") as f:
        json.dump(new_settings.dict(), f, indent=2)
    return new_settings

@router.get("/health", response_model=SystemHealth)
def get_system_health():
    db = Database.db or Database.connect() or Database.db
    db_ok = Database.db is not None
    db_type = "Embedded mongomock" if Database.is_embedded else "MongoDB Server"

    faiss_ok = ml_service.faiss_index is not None
    faiss_count = ml_service.faiss_index.ntotal if faiss_ok else 0

    sev_ok = ml_service.severity_artifact is not None
    dup_ok = ml_service.duplicate_artifact is not None

    return SystemHealth(
        status="HEALTHY" if (db_ok and faiss_ok and sev_ok) else "DEGRADED",
        database_connected=db_ok,
        database_type=db_type,
        faiss_index_loaded=faiss_ok,
        faiss_total_vectors=faiss_count,
        severity_model_loaded=sev_ok,
        duplicate_model_loaded=dup_ok,
        app_version="1.0.0"
    )

@router.post("/seed-sample-data")
def seed_sample_data(count: int = 25):
    bugs_col = get_collection("bugs")
    if bugs_col.count_documents({}) > 0:
        return {"status": "SKIPPED", "message": "Database already contains bug records."}

    if not os.path.exists(CORPUS_PATH):
        return {"status": "ERROR", "message": "Corpus file not found."}

    with open(CORPUS_PATH, "r", encoding="utf-8") as f:
        corpus = json.load(f)

    samples = corpus[:count]
    now_iso = datetime.utcnow().isoformat()
    docs = []

    for item in samples:
        sev = str(item.get("severity", "normal")).lower()
        if sev not in ["blocker", "critical", "major", "normal", "minor", "trivial"]:
            sev = "normal"

        docs.append({
            "id": int(item["bug_id"]),
            "title": item["title"],
            "description": f"Encountered in {item.get('product') or 'Unspecified product'} version {item.get('version', '1.0')} [{item.get('component') or 'Unspecified component'}].",
            "product": item.get("product") or "Unspecified product",
            "component": item.get("component") or "Unspecified component",
            "version": item.get("version", "1.0.0"),
            "priority": "P2" if sev in ["blocker", "critical"] else "P3",
            "severity": sev,
            "predicted_severity": sev,
            "severity_confidence": 0.88,
            "status": "RESOLVED" if item.get("resolution") == "FIXE" else "NEW",
            "resolution": item.get("resolution", "UNRESOLVED"),
            "is_duplicate": item.get("resolution") == "DUPL",
            "duplicate_of": None,
            "duplicate_confidence": 0.92 if item.get("resolution") == "DUPL" else 0.0,
            "created_at": now_iso,
            "assigned_to": "Engineering Triage"
        })

    if docs:
        bugs_col.insert_many(docs)

    return {
        "status": "SUCCESS",
        "seeded_count": len(docs),
        "message": f"Seeded {len(docs)} empirical software defects from historical corpus."
    }
