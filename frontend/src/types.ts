export type Severity = "blocker" | "critical" | "major" | "normal" | "minor" | "trivial";
export type BugStatus = "NEW" | "IN_PROGRESS" | "RESOLVED" | "CLOSED" | "ASSIGNED";
export type UserRole = "admin" | "triage_lead" | "engineer";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface Bug {
  id: number;
  title: string;
  description: string;
  product: string;
  component: string;
  version: string;
  priority: string;
  severity: Severity;
  predicted_severity?: Severity;
  severity_confidence?: number;
  status: BugStatus;
  resolution: string;
  is_duplicate: boolean;
  duplicate_of?: number | null;
  duplicate_confidence?: number | null;
  created_at: string;
  assigned_to?: string;
  human_verified?: boolean;
}

export interface ClassProbability {
  severity: string;
  probability: number;
}

export interface SeverityPredictionResult {
  predicted_severity: Severity;
  confidence: number;
  triage_tier: string;
  class_probabilities: ClassProbability[];
  model_version: string;
  inference_time_ms: number;
}

export interface DuplicateMatch {
  bug_id: number;
  title: string;
  product: string;
  component: string;
  severity: string;
  status: string;
  resolution: string;
  similarity_score: number;
  is_probable_duplicate: boolean;
  reranker_confidence: number;
}

export interface DuplicateCheckResult {
  is_duplicate: boolean;
  top_candidate?: DuplicateMatch;
  candidates: DuplicateMatch[];
  total_evaluated: number;
}

export interface HistoricalFix {
  historical_bug_id: number;
  product: string;
  component: string;
  fix_summary: string;
  historical_title: string;
  similarity: string;
}

export interface DoctorDiagnosisResult {
  query: {
    title: string;
    product: string;
    component: string;
  };
  suggested_category: string;
  root_cause_suggestions: string[];
  troubleshooting_steps: string[];
  verified_historical_fixes: HistoricalFix[];
  similar_bug_evidence: any[];
  human_confirmation: {
    confirmed_by_developer: boolean;
    notes: string;
    status: string;
  };
}

export interface DashboardMetrics {
  total_bugs: number;
  open_bugs: number;
  resolved_bugs: number;
  duplicates_detected: number;
  high_severity_alerts: number;
  model_accuracy: number;
  avg_triage_time_hours: number;
  severity_distribution: Record<string, number>;
  status_distribution: Record<string, number>;
  recent_activity: any[];
}

export interface SystemHealth {
  status: string;
  database_connected: boolean;
  database_type: string;
  faiss_index_loaded: boolean;
  faiss_total_vectors: number;
  severity_model_loaded: boolean;
  duplicate_model_loaded: boolean;
  app_version: string;
}

export interface HumanFeedback {
  id: string;
  bug_id: number;
  feedback_type: string;
  machine_prediction?: string;
  human_decision: string;
  actual_resolution?: string;
  user_email: string;
  created_at: string;
  verified: boolean;
}
