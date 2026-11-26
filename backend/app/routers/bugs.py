from fastapi import APIRouter, HTTPException, status, Query, UploadFile, File, Depends
from typing import Optional, List
from datetime import datetime
import io
import csv
import pandas as pd
from backend.app.models import BugCreate, BugUpdate, BugResponse, BugListResponse
from backend.app.database import get_collection
from backend.app.services.ml_service import ml_service

router = APIRouter(prefix="/api/bugs", tags=["Bug Management"])

def get_next_bug_id():
    col = get_collection("bugs")
    highest = col.find_one(sort=[("id", -1)])
    if highest and "id" in highest:
        return int(highest["id"]) + 1
    return 10001

@router.post("/submit", response_model=BugResponse)
def submit_bug(bug_in: BugCreate):
    bugs_col = get_collection("bugs")
    bug_id = get_next_bug_id()
    now_iso = datetime.utcnow().isoformat()

    # 1. Run Automated Severity Prediction
    sev_result = ml_service.predict_severity(
        title=bug_in.title,
        description=bug_in.description or "",
        product=bug_in.product,
        component=bug_in.component
    )
    predicted_sev = sev_result["predicted_severity"]
    confidence = sev_result["confidence"]

    # Use manual severity if provided, else predicted
    final_sev = bug_in.severity if bug_in.severity else predicted_sev

    # 2. Run Duplicate Check
    dup_result = ml_service.detect_duplicates(
        title=bug_in.title,
        description=bug_in.description or "",
        product=bug_in.product,
        component=bug_in.component,
        top_k=3
    )

    is_dup = dup_result["is_duplicate"]
    dup_id = None
    dup_conf = None
    if is_dup and dup_result["top_candidate"]:
        dup_id = dup_result["top_candidate"]["bug_id"]
        dup_conf = dup_result["top_candidate"]["reranker_confidence"]

    bug_doc = {
        "id": bug_id,
        "title": bug_in.title,
        "description": bug_in.description or "",
        "product": bug_in.product,
        "component": bug_in.component,
        "version": bug_in.version or "1.0.0",
        "priority": bug_in.priority or "P3",
        "severity": final_sev,
        "predicted_severity": predicted_sev,
        "severity_confidence": confidence,
        "status": "NEW",
        "resolution": "UNRESOLVED",
        "is_duplicate": is_dup,
        "duplicate_of": dup_id,
        "duplicate_confidence": dup_conf,
        "created_at": now_iso,
        "assigned_to": "Unassigned"
    }

    bugs_col.insert_one(bug_doc)
    return BugResponse(**bug_doc)

@router.get("", response_model=BugListResponse)
def list_bugs(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    severity: Optional[str] = None,
    status: Optional[str] = None,
    product: Optional[str] = None,
    is_duplicate: Optional[bool] = None,
    search: Optional[str] = None
):
    bugs_col = get_collection("bugs")
    query = {}

    if severity:
        query["severity"] = severity
    if status:
        query["status"] = status
    if product:
        query["product"] = product
    if is_duplicate is not None:
        query["is_duplicate"] = is_duplicate
    if search:
        query["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}},
            {"component": {"$regex": search, "$options": "i"}}
        ]

    total = bugs_col.count_documents(query)
    skip = (page - 1) * page_size
    cursor = bugs_col.find(query).sort("id", -1).skip(skip).limit(page_size)

    bugs = []
    for doc in cursor:
        doc.pop("_id", None)
        bugs.append(BugResponse(**doc))

    return BugListResponse(total=total, page=page, page_size=page_size, bugs=bugs)

@router.get("/{bug_id}", response_model=BugResponse)
def get_bug(bug_id: int):
    bugs_col = get_collection("bugs")
    doc = bugs_col.find_one({"id": bug_id})
    if not doc:
        raise HTTPException(status_code=404, detail=f"Bug #{bug_id} not found.")
    doc.pop("_id", None)
    return BugResponse(**doc)

@router.put("/{bug_id}", response_model=BugResponse)
def update_bug(bug_id: int, bug_up: BugUpdate):
    bugs_col = get_collection("bugs")
    doc = bugs_col.find_one({"id": bug_id})
    if not doc:
        raise HTTPException(status_code=404, detail=f"Bug #{bug_id} not found.")

    update_fields = {}
    if bug_up.title is not None:
        update_fields["title"] = bug_up.title
    if bug_up.description is not None:
        update_fields["description"] = bug_up.description
    if bug_up.status is not None:
        update_fields["status"] = bug_up.status
    if bug_up.severity is not None:
        update_fields["severity"] = bug_up.severity
    if bug_up.assigned_to is not None:
        update_fields["assigned_to"] = bug_up.assigned_to
    if bug_up.resolution is not None:
        update_fields["resolution"] = bug_up.resolution

    if update_fields:
        bugs_col.update_one({"id": bug_id}, {"$set": update_fields})

    updated_doc = bugs_col.find_one({"id": bug_id})
    updated_doc.pop("_id", None)
    return BugResponse(**updated_doc)

@router.delete("/{bug_id}")
def delete_bug(bug_id: int):
    bugs_col = get_collection("bugs")
    res = bugs_col.delete_one({"id": bug_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail=f"Bug #{bug_id} not found.")
    return {"message": f"Bug #{bug_id} deleted successfully."}

@router.post("/upload-csv")
async def upload_bugs_csv(file: UploadFile = File(...)):
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files (.csv) are accepted.")

    content = await file.read()
    try:
        df = pd.read_csv(io.StringIO(content.decode("utf-8", errors="ignore")))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Malformed CSV content: {e}")

    # Standardize column names
    col_map = {}
    for col in df.columns:
        c_clean = col.strip().lower()
        if c_clean in ["title", "short_desc", "summary"]:
            col_map[col] = "title"
        elif c_clean in ["description", "desc", "details"]:
            col_map[col] = "description"
        elif c_clean in ["product", "project"]:
            col_map[col] = "product"
        elif c_clean in ["component", "subsystem"]:
            col_map[col] = "component"
        elif c_clean in ["severity", "bug_severity"]:
            col_map[col] = "severity"
        elif c_clean in ["priority"]:
            col_map[col] = "priority"
        elif c_clean in ["version"]:
            col_map[col] = "version"

    df = df.rename(columns=col_map)
    if "title" not in df.columns:
        raise HTTPException(status_code=400, detail="CSV must contain at least a 'title', 'short_desc', or 'summary' column.")

    bugs_col = get_collection("bugs")
    cur_id = get_next_bug_id()
    now_iso = datetime.utcnow().isoformat()

    inserted = 0
    duplicates_flagged = 0
    high_sev_count = 0
    records = []

    # Process up to 500 rows per batch
    for _, row in df.head(500).iterrows():
        title = str(row.get("title", "")).strip()
        if len(title) < 4:
            continue

        desc = str(row.get("description", "")).strip() if pd.notna(row.get("description")) else ""
        prod = str(row.get("product", "Unspecified product")).strip() if pd.notna(row.get("product")) else "Unspecified product"
        comp = str(row.get("component", "Unspecified component")).strip() if pd.notna(row.get("component")) else "Unspecified component"
        ver = str(row.get("version", "1.0.0")).strip() if pd.notna(row.get("version")) else "1.0.0"
        prio = str(row.get("priority", "P3")).strip() if pd.notna(row.get("priority")) else "P3"
        raw_sev = str(row.get("severity", "")).strip().lower() if pd.notna(row.get("severity")) else None

        # Predict severity
        sev_res = ml_service.predict_severity(title=title, description=desc, product=prod, component=comp)
        pred_sev = sev_res["predicted_severity"]
        conf = sev_res["confidence"]

        final_sev = raw_sev if raw_sev in ["blocker", "critical", "major", "normal", "minor", "trivial"] else pred_sev
        if final_sev in ["blocker", "critical"]:
            high_sev_count += 1

        # Check duplicate
        dup_res = ml_service.detect_duplicates(title=title, description=desc, product=prod, component=comp, top_k=1)
        is_dup = dup_res["is_duplicate"]
        dup_id = dup_res["top_candidate"]["bug_id"] if is_dup and dup_res["top_candidate"] else None
        dup_conf = dup_res["top_candidate"]["reranker_confidence"] if is_dup and dup_res["top_candidate"] else None

        if is_dup:
            duplicates_flagged += 1

        doc = {
            "id": cur_id,
            "title": title,
            "description": desc,
            "product": prod,
            "component": comp,
            "version": ver,
            "priority": prio,
            "severity": final_sev,
            "predicted_severity": pred_sev,
            "severity_confidence": conf,
            "status": "NEW",
            "resolution": "UNRESOLVED",
            "is_duplicate": is_dup,
            "duplicate_of": dup_id,
            "duplicate_confidence": dup_conf,
            "created_at": now_iso,
            "assigned_to": "Unassigned"
        }
        records.append(doc)
        cur_id += 1
        inserted += 1

    if records:
        bugs_col.insert_many(records)

    return {
        "status": "SUCCESS",
        "total_rows_processed": len(df),
        "total_processed": len(df),
        "total_bugs_inserted": inserted,
        "inserted_count": inserted,
        "duplicates_detected": duplicates_flagged,
        "high_severity_alerts": high_sev_count,
        "message": f"Successfully ingested {inserted} bug reports with automated AI triage."
    }
