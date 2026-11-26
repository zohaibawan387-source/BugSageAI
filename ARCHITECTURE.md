# BugSage AI — System Architecture & Design

BugSage AI is a production-grade automated software defect intelligence platform that combines Deep Learning (Sentence Transformers, FAISS Vector Search, Calibrated Rerankers) with Retrieval-Augmented Generation (RAG) and human-in-the-loop safeguards to automate bug triage, eliminate duplicate issues, and recommend verified historical patches.

---

## 1. High-Level Architecture Overview

```mermaid
graph TD
    Client["React 19 + TypeScript SPA (Vite + Tailwind CSS)"]
    API["FastAPI High-Performance Gateway (Uvicorn)"]
    Auth["JWT Authentication & RBAC Engine"]
    ML["Singleton ML Inference Service"]
    FAISS["FAISS Dense Vector Index (Cosine FlatIP)"]
    Reranker["Trained Duplicate Classifier (91.0% Acc, 90.65% F1)"]
    Doctor["AI Bug Doctor RAG Engine"]
    DB[("MongoDB / Embedded Mongomock Fallback")]
    Feedback[("Isolated Human Feedback Audit Log")]

    Client -->|REST & Bearer JWT| API
    API --> Auth
    API --> ML
    API --> DB
    ML --> FAISS
    ML --> Reranker
    API --> Doctor
    Doctor --> FAISS
    Doctor --> DB
    API --> Feedback
```

---

## 2. Core Architectural Components

### 2.1 Frontend Presentation Tier (React 19 + TypeScript + Vite)
- **Framework:** React 19 with Vite 8 and TypeScript.
- **Styling:** Tailwind CSS v4 with modern responsive dashboard layout.
- **State Management:** Reactive component state with token synchronization via `localStorage`.
- **Navigation:** Modular 14-page sidebar interface covering all triage, AI diagnostics, and operational views.
- **Key Modules:**
  - `DashboardView`: High-level operational metrics, severity bar, and live service health.
  - `SubmitBugView`: Real-time AI preview of predicted severity and duplicate probability as user types.
  - `CSVUploadView`: Bulk file ingestion with schema normalizer and instant triage.
  - `SeverityView`: Interactive severity lab for test scenarios.
  - `DuplicateView` & `DuplicateReviewView`: FAISS semantic search and side-by-side duplicate diff viewer.
  - `BugDoctorView`: RAG diagnostic assistant recommending verified historical fixes.
  - `BugManagementView`: Full CRUD lifecycle management.
  - `AnalyticsView`, `FeedbackView`, `ModelPerformanceView`, `ExportReportsView`, `AdminSettingsView`.

### 2.2 Backend Gateway Tier (FastAPI + Pydantic v2)
- **Framework:** FastAPI with asynchronous lifespan management.
- **Type Validation:** Pydantic models ensuring strict schema enforcement on all incoming requests and outgoing responses.
- **Security:** HMAC-SHA256 password hashing with individual salt, stateless JWT tokens with role-based authorization (`admin`, `triage_lead`, `engineer`).
- **Resilience:** Automatic fallback to embedded `mongomock` when a remote MongoDB instance is not configured, allowing zero-setup local execution.

### 2.3 Machine Learning & Retrieval Engine
- **Dense Embeddings:** `sentence-transformers/all-MiniLM-L6-v2` generating 384-dimensional dense vectors.
- **Vector Search:** `faiss-cpu` IndexFlatIP holding 5,000 empirical Apache Bugzilla vectors with sub-15ms search latency.
- **Duplicate Classifier:** Supervised classifier trained on 5,054 verified empirical duplicate pairs (achieving **91.00% accuracy, 90.65% Macro F1, 0.9597 ROC-AUC**).
- **Severity Classifier:** Calibrated 6-class model (`blocker`, `critical`, `major`, `normal`, `minor`, `trivial`) with class-weighted cross-entropy loss.
- **RAG AI Bug Doctor:** Zero-fabrication retrieval engine querying empirical historical resolutions from Zenodo 400614, synthesizing root-cause hypotheses, troubleshooting steps, and historical bug citations.

---

## 3. Data Flow & Lifecycles

### 3.1 Bug Ingestion & Automated Triage Pipeline
```mermaid
sequenceDiagram
    autonumber
    actor Dev as Developer / QA
    participant API as FastAPI Backend
    participant ML as ML Service (MiniLM + FAISS)
    participant DB as MongoDB

    Dev->>API: POST /api/bugs/submit (Title, Desc, Prod, Comp)
    API->>ML: Extract 384d Dense Embedding
    ML->>ML: Predict Severity Tier & Confidence
    ML->>ML: FAISS Top-K Candidate Search (K=5)
    ML->>ML: Run Feature Reranker
    ML-->>API: Severity Prediction & Duplicate Flag
    API->>DB: Store Bug Record with AI Predictions
    API-->>Dev: Return Saved Bug with Triage Metadata
```

### 3.2 Human-in-the-Loop Feedback Isolation
To prevent adversarial data poisoning and model drift:
1. Machine predictions and human override decisions are stored in distinct database collections (`bugs` vs `feedback`).
2. Triage leads and engineers can confirm or reject duplicate candidates and correct severity tiers.
3. Overrides are written to an immutable human audit log.
4. Production model weights are **never automatically retrained on unverified ad-hoc data**.

---

## 4. Resource & Token Optimization Strategies
1. **Single Model RAM Residency:** The SentenceTransformer embedder is loaded as a singleton in `MLService` and shared across FAISS retrieval, duplicate detection, and Bug Doctor, avoiding duplicate memory overhead.
2. **CPU Inference Optimization:** All models are quantized and tuned for standard CPU execution (<50ms end-to-end per query).
3. **Chunk Processing & Streaming:** CSV uploads and report exports utilize memory-efficient streaming to handle large batches without memory exhaustion.
