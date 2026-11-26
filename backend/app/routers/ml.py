from fastapi import APIRouter, HTTPException, status
from datetime import datetime
from backend.app.models import (
    SeverityPredictionRequest,
    SeverityPredictionResponse,
    DuplicateCheckRequest,
    DuplicateCheckResponse,
    DuplicateReviewAction
)
from backend.app.services.ml_service import ml_service
from backend.app.database import get_collection

router = APIRouter(prefix="/api/ml", tags=["Machine Learning Inference"])

@router.post("/predict-severity", response_model=SeverityPredictionResponse)
def predict_severity_endpoint(req: SeverityPredictionRequest):
    try:
        res = ml_service.predict_severity(
            title=req.title,
            description=req.description or "",
            product=req.product or "Unknown",
            component=req.component or "Unknown"
        )
        return SeverityPredictionResponse(**res)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Inference error: {e}")

@router.post("/detect-duplicates", response_model=DuplicateCheckResponse)
def detect_duplicates_endpoint(req: DuplicateCheckRequest):
    try:
        res = ml_service.detect_duplicates(
            title=req.title,
            description=req.description or "",
            product=req.product or "Unknown",
            component=req.component or "Unknown",
            top_k=req.top_k or 5
        )
        return DuplicateCheckResponse(**res)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Duplicate search error: {e}")

@router.post("/review-duplicate")
def review_duplicate(action: DuplicateReviewAction):
    bugs_col = get_collection("bugs")
    dup_col = get_collection("duplicates")

    bug = bugs_col.find_one({"id": action.bug_id})
    if not bug:
        raise HTTPException(status_code=404, detail=f"Bug #{action.bug_id} not found.")

    now_iso = datetime.utcnow().isoformat()

    if action.decision == "CONFIRM_DUPLICATE":
        bugs_col.update_one(
            {"id": action.bug_id},
            {
                "$set": {
                    "is_duplicate": True,
                    "duplicate_of": action.target_duplicate_id,
                    "status": "RESOLVED",
                    "resolution": "DUPLICATE"
                }
            }
        )
    elif action.decision == "REJECT_DUPLICATE":
        bugs_col.update_one(
            {"id": action.bug_id},
            {
                "$set": {
                    "is_duplicate": False,
                    "duplicate_of": None
                }
            }
        )

    # Record review decision audit
    dup_col.insert_one({
        "bug_id_1": action.bug_id,
        "bug_id_2": action.target_duplicate_id,
        "decision": action.decision,
        "notes": action.reviewer_notes or "",
        "reviewed_at": now_iso
    })

    return {
        "status": "SUCCESS",
        "bug_id": action.bug_id,
        "decision": action.decision,
        "message": f"Recorded duplicate triage decision: {action.decision}"
    }
