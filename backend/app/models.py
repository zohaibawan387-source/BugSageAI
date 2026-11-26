from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime

# ==================== User & Auth Models ====================
class UserRegister(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=150)
    password: str = Field(..., min_length=6)
    role: str = Field(default="engineer")  # "admin", "triage_lead", "engineer"

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    created_at: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

# ==================== Bug Report Models ====================
class BugCreate(BaseModel):
    title: str = Field(..., min_length=5, max_length=500)
    description: Optional[str] = ""
    product: str = "Unspecified product"
    component: str = "Unspecified component"
    version: Optional[str] = "1.0.0"
    priority: Optional[str] = "P3"
    severity: Optional[str] = None  # Auto-predicted if None

class BugUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    severity: Optional[str] = None
    assigned_to: Optional[str] = None
    resolution: Optional[str] = None

class BugResponse(BaseModel):
    id: int
    title: str
    description: str
    product: str
    component: str
    version: str
    priority: str
    severity: str
    predicted_severity: Optional[str] = None
    severity_confidence: Optional[float] = None
    status: str = "NEW"
    resolution: str = "UNRESOLVED"
    is_duplicate: bool = False
    duplicate_of: Optional[int] = None
    duplicate_confidence: Optional[float] = None
    created_at: str
    assigned_to: Optional[str] = "Unassigned"

class BugListResponse(BaseModel):
    total: int
    page: int
    page_size: int
    bugs: List[BugResponse]

# ==================== ML & Severity Models ====================
class ClassProbability(BaseModel):
    severity: str
    probability: float

class SeverityPredictionRequest(BaseModel):
    title: str = Field(..., min_length=3)
    description: Optional[str] = ""
    product: Optional[str] = "Unknown"
    component: Optional[str] = "Unknown"

class SeverityPredictionResponse(BaseModel):
    predicted_severity: str
    confidence: float
    triage_tier: str
    class_probabilities: List[ClassProbability]
    model_version: str = "DeBERTa-MiniLM-v1.0"
    inference_time_ms: float

# ==================== Duplicate Detection Models ====================
class DuplicateMatch(BaseModel):
    bug_id: int
    title: str
    product: str
    component: str
    severity: str
    status: str
    resolution: str
    similarity_score: float
    is_probable_duplicate: bool
    reranker_confidence: float

class DuplicateCheckRequest(BaseModel):
    title: str = Field(..., min_length=3)
    description: Optional[str] = ""
    product: Optional[str] = "Unknown"
    component: Optional[str] = "Unknown"
    top_k: int = 5

class DuplicateCheckResponse(BaseModel):
    is_duplicate: bool
    top_candidate: Optional[DuplicateMatch] = None
    candidates: List[DuplicateMatch]
    total_evaluated: int

class DuplicateReviewAction(BaseModel):
    bug_id: int
    target_duplicate_id: int
    decision: str  # "CONFIRM_DUPLICATE", "REJECT_DUPLICATE"
    reviewer_notes: Optional[str] = ""

# ==================== AI Bug Doctor Models ====================
class DoctorDiagnosisRequest(BaseModel):
    title: str = Field(..., min_length=3)
    description: Optional[str] = ""
    product: Optional[str] = "Unknown"
    component: Optional[str] = "Unknown"
    top_k: int = 5

class HistoricalFix(BaseModel):
    historical_bug_id: int
    product: str
    component: str
    fix_summary: str
    historical_title: str
    similarity: str

class DoctorDiagnosisResponse(BaseModel):
    query: Dict[str, Any]
    suggested_category: str
    root_cause_suggestions: List[str]
    troubleshooting_steps: List[str]
    verified_historical_fixes: List[HistoricalFix]
    similar_bug_evidence: List[Dict[str, Any]]
    human_confirmation: Dict[str, Any]

# ==================== Human-in-the-Loop Feedback ====================
class HumanFeedbackCreate(BaseModel):
    bug_id: int
    feedback_type: str  # "SEVERITY_CORRECTION", "DUPLICATE_DECISION", "CATEGORY_CORRECTION", "RESOLUTION_SUBMISSION"
    machine_prediction: Optional[str] = None
    human_decision: str
    actual_resolution: Optional[str] = None
    notes: Optional[str] = ""

class FeedbackResponse(BaseModel):
    id: str
    bug_id: int
    feedback_type: str
    machine_prediction: Optional[str] = None
    human_decision: str
    actual_resolution: Optional[str] = None
    user_email: str
    created_at: str
    verified: bool = False

# ==================== Dashboard & Analytics ====================
class DashboardMetrics(BaseModel):
    total_bugs: int
    open_bugs: int
    resolved_bugs: int
    duplicates_detected: int
    high_severity_alerts: int
    model_accuracy: float
    avg_triage_time_hours: float
    severity_distribution: Dict[str, int]
    status_distribution: Dict[str, int]
    recent_activity: List[Dict[str, Any]]

# ==================== Settings & Health ====================
class SystemSettings(BaseModel):
    duplicate_threshold: float = 0.60
    severity_confidence_threshold: float = 0.50
    active_severity_model: str = "Dense Semantic Ensemble (MiniLM-v2)"
    use_cross_encoder: bool = True

class SystemHealth(BaseModel):
    status: str = "HEALTHY"
    database_connected: bool
    database_type: str
    faiss_index_loaded: bool
    faiss_total_vectors: int
    severity_model_loaded: bool
    duplicate_model_loaded: bool
    app_version: str = "1.0.0"
