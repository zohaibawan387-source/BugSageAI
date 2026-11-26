from fastapi import APIRouter, HTTPException, status
from datetime import datetime
from backend.app.models import DoctorDiagnosisRequest, DoctorDiagnosisResponse
from backend.app.services.ml_service import ml_service
from backend.app.database import get_collection

router = APIRouter(prefix="/api/doctor", tags=["AI Bug Doctor"])

@router.post("/diagnose", response_model=DoctorDiagnosisResponse)
def diagnose_bug(req: DoctorDiagnosisRequest):
    try:
        diagnosis = ml_service.diagnose_bug(
            title=req.title,
            description=req.description or "",
            product=req.product or "Unknown",
            component=req.component or "Unknown",
            top_k=req.top_k or 5
        )
        return DoctorDiagnosisResponse(**diagnosis)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Diagnostic error: {e}")

@router.post("/confirm")
def confirm_solution(bug_id: int, confirmed: bool, resolution_notes: str = ""):
    bugs_col = get_collection("bugs")
    feedback_col = get_collection("feedback")

    bug = bugs_col.find_one({"id": bug_id})
    if not bug:
        raise HTTPException(status_code=404, detail=f"Bug #{bug_id} not found.")

    now_iso = datetime.utcnow().isoformat()

    if confirmed:
        bugs_col.update_one(
            {"id": bug_id},
            {
                "$set": {
                    "status": "RESOLVED",
                    "resolution": "FIXED",
                    "resolution_notes": resolution_notes
                }
            }
        )

    feedback_col.insert_one({
        "bug_id": bug_id,
        "feedback_type": "RESOLUTION_CONFIRMATION",
        "human_decision": "CONFIRMED" if confirmed else "REJECTED",
        "notes": resolution_notes,
        "created_at": now_iso
    })

    return {
        "status": "SUCCESS",
        "bug_id": bug_id,
        "confirmed": confirmed,
        "message": "Resolution feedback recorded successfully."
    }
