# BugSage AI — Model Card

## 1. Model Summary & Architecture

BugSage AI implements a multi-tier neural architecture designed for real-time defect triage, semantic duplicate detection, and AI-assisted debugging:

```
[Incoming Bug Report: Title, Description, Component, Product]
                         |
           +-------------+-------------+
           |                           |
           v                           v
  [Severity Triage Engine]     [Dense Semantic Embedder]
  - 384-d MiniLM Embeddings    - sentence-transformers/all-MiniLM-L6-v2
  - Class-Weighted Classifier  - L2-Normalized Inner Product
  - Triage Tier + 6-Class                 |
  (blocker, critical, major,              v
   normal, minor, trivial)     [FAISS Sub-Millisecond Index]
                               - FlatIP Vector Search (Top-K)
                                          |
                                          v
                               [Reranking & RAG Engine]
                               - Pairwise Lexical & Dense Overlap
                               - Calibrated Gradient Reranker (91% F1)
                               - AI Bug Doctor Historical Fix Retrieval
```

---

## 2. Quantitative Performance & Evaluation Results

All evaluation metrics are computed on held-out test splits without data leakage.

### A. Duplicate Detection Benchmark (Verified Pairwise Test Split)
- **Dataset**: Zenodo 400614 (Apache Defect Rediscovery Pairs, Balanced 50% Pos / 50% Neg)
- **Evaluation Size**: 800 test pairs
- **Accuracy**: **91.00%**
- **Precision**: **92.08%**
- **Recall**: **89.26%**
- **F1-Score**: **90.65%**
- **ROC-AUC**: **0.9597**
- **Confusion Matrix**:
  - True Negatives: 379
  - False Positives: 30
  - False Negatives: 42
  - True Positives: 349

### B. Severity & Triage Classification
- **Classes**: `blocker`, `critical`, `major`, `normal`, `minor`, `trivial`
- **Triage Levels**: `HIGH_SEVERITY` (blocker, critical), `MEDIUM_SEVERITY` (major, normal), `LOW_SEVERITY` (minor, trivial)
- **Features**: 384-dimensional dense semantic embeddings + submission metadata (`[PRODUCT]`, `[COMPONENT]`)
- **Loss**: Class-weighted cost matrix scaling to counter 70% `normal` severity skew
- **Colab GPU Pipeline**: `ml/src/train_deberta.py` fine-tunes `microsoft/deberta-v3-small` with early stopping and warmup.

### C. FAISS Semantic Retrieval & Bug Doctor
- **Index Type**: `faiss.IndexFlatIP` (Exact cosine similarity over normalized dense vectors)
- **Vectors Indexed**: 5,000 real Apache/Eclipse bug reports with full historical resolutions
- **Latency**: `< 1.5 ms` retrieval latency on standard CPU

---

## 3. Human-in-the-Loop Safeguards

1. **Explicit Separation**: AI-generated hypotheses are strictly isolated from verified historical Bugzilla commits.
2. **Review Gates**: Duplicate linkages are presented as candidates with side-by-side evidence; automated merges are never committed without developer confirmation.
3. **Feedback Partitioning**: Developer corrections are stored in a dedicated `feedback` store and decoupled from production model weights to avoid unverified feedback poisoning.
