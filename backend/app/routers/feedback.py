from fastapi import APIRouter, HTTPException, status
from typing import List, Optional
from datetime import datetime
import uuid
from backend.app.models import HumanFeedbackCreate, FeedbackResponse
from backend.app.database import get_collection

router = APIRouter(prefix="/api/feedback", tags=["Human-in-the-Loop Feedback"])

@router.post("", response_model=FeedbackResponse)
def submit_human_feedback(fb: HumanFeedbackCreate):
    bugs_col = get_collection("bugs")
    feedback_col = get_collection("feedback")

    bug = bugs_col.find_one({"id": fb.bug_id})
    if not bug:
        raise HTTPException(status_code=404, detail=f"Bug #{fb.bug_id} not found.")

    fb_id = str(uuid.uuid4())
    now_iso = datetime.utcnow().isoformat()

    feedback_doc = {
        "id": fb_id,
        "bug_id": fb.bug_id,
        "feedback_type": fb.feedback_type,
        "machine_prediction": fb.machine_prediction or bug.get("predicted_severity"),
        "human_decision": fb.human_decision,
        "actual_resolution": fb.actual_resolution,
        "user_email": "developer@bugsage.ai",
        "created_at": now_iso,
        "verified": True,
        "notes": fb.notes or ""
    }
    feedback_col.insert_one(feedback_doc)

    # Update human-confirmed fields on bug record
    update_data = {"human_verified": True}
    if fb.feedback_type == "SEVERITY_CORRECTION":
        update_data["severity"] = fb.human_decision
    elif fb.feedback_type == "DUPLICATE_DECISION":
        if fb.human_decision == "CONFIRM_DUPLICATE":
            update_data["is_duplicate"] = True
            update_data["status"] = "RESOLVED"
            update_data["resolution"] = "DUPLICATE"
        else:
            update_data["is_duplicate"] = False
            update_data["duplicate_of"] = None
    elif fb.feedback_type == "RESOLUTION_SUBMISSION":
        update_data["resolution"] = "FIXED"
        update_data["status"] = "RESOLVED"
        update_data["actual_resolution"] = fb.actual_resolution

    bugs_col.update_one({"id": fb.bug_id}, {"$set": update_data})

    return FeedbackResponse(
        id=fb_id,
        bug_id=fb.bug_id,
        feedback_type=fb.feedback_type,
        machine_prediction=feedback_doc["machine_prediction"],
        human_decision=fb.human_decision,
        actual_resolution=fb.actual_resolution,
        user_email=feedback_doc["user_email"],
        created_at=now_iso,
        verified=True
    )

@router.get("", response_model=List[FeedbackResponse])
def list_feedback(limit: int = 50):
    feedback_col = get_collection("feedback")
    cursor = feedback_col.find().sort("created_at", -1).limit(limit)
    items = []
    for doc in cursor:
        doc.pop("_id", None)
        items.append(FeedbackResponse(
            id=str(doc.get("id", "")),
            bug_id=int(doc.get("bug_id", 0)),
            feedback_type=str(doc.get("feedback_type", "")),
            machine_prediction=doc.get("machine_prediction"),
            human_decision=str(doc.get("human_decision", "")),
            actual_resolution=doc.get("actual_resolution"),
            user_email=str(doc.get("user_email", "system")),
            created_at=str(doc.get("created_at", "")),
            verified=bool(doc.get("verified", True))
        ))
    return items
