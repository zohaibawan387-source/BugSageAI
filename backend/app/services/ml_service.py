"""
BugSage AI - Central Machine Learning Service
Loads models on startup, manages inference lifecycle,
and provides unified interfaces for Severity Prediction, Duplicate Detection, and RAG Diagnosis.
"""
import os
import time
import json
import logging
import joblib
import numpy as np
import faiss
from sentence_transformers import SentenceTransformer
from ml.src.bug_doctor import BugDoctor

logger = logging.getLogger("ml_service")

MODELS_DIR = os.path.join("ml", "models")
EMBEDDING_DIR = os.path.join("ml", "models", "all-MiniLM-L6-v2")
FAISS_INDEX_PATH = os.path.join("ml", "models", "faiss_index.bin")
METADATA_PATH = os.path.join("ml", "models", "corpus_metadata.json")
SEVERITY_MODEL_PATH = os.path.join("ml", "models", "severity_dense_model.joblib")
SEVERITY_FAST_PATH = os.path.join("ml", "models", "severity_model.joblib")
DUPLICATE_MODEL_PATH = os.path.join("ml", "models", "duplicate_classifier.joblib")

class MLService:
    _instance = None

    def __init__(self):
        self.embedder = None
        self.faiss_index = None
        self.metadata = []
        self.severity_artifact = None
        self.duplicate_artifact = None
        self.bug_doctor = None
        self._load_all()

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = MLService()
        return cls._instance

    def _load_all(self):
        logger.info("Initializing MLService resources...")
        # 1. Load SentenceTransformer
        if os.path.exists(EMBEDDING_DIR):
            try:
                self.embedder = SentenceTransformer(EMBEDDING_DIR)
                logger.info("Loaded SentenceTransformer embedder.")
            except Exception as e:
                logger.error(f"Failed to load embedder: {e}")

        # 2. Load FAISS index & metadata
        if os.path.exists(FAISS_INDEX_PATH) and os.path.exists(METADATA_PATH):
            try:
                self.faiss_index = faiss.read_index(FAISS_INDEX_PATH)
                with open(METADATA_PATH, "r", encoding="utf-8") as f:
                    self.metadata = json.load(f)
                logger.info(f"Loaded FAISS index with {self.faiss_index.ntotal} records.")
            except Exception as e:
                logger.error(f"Failed to load FAISS index: {e}")

        # 3. Load Severity Model
        if os.path.exists(SEVERITY_MODEL_PATH):
            try:
                self.severity_artifact = joblib.load(SEVERITY_MODEL_PATH)
                logger.info("Loaded dense severity model artifact.")
            except Exception as e:
                logger.error(f"Failed to load dense severity model: {e}")
        elif os.path.exists(SEVERITY_FAST_PATH):
            try:
                self.severity_artifact = joblib.load(SEVERITY_FAST_PATH)
                logger.info("Loaded fast severity model artifact.")
            except Exception as e:
                logger.error(f"Failed to load fast severity model: {e}")

        # 4. Load Duplicate Classifier
        if os.path.exists(DUPLICATE_MODEL_PATH):
            try:
                self.duplicate_artifact = joblib.load(DUPLICATE_MODEL_PATH)
                logger.info("Loaded duplicate classifier artifact.")
            except Exception as e:
                logger.error(f"Failed to load duplicate classifier: {e}")

        # 5. Load AI Bug Doctor (sharing single embedder & FAISS index to conserve RAM)
        try:
            self.bug_doctor = BugDoctor(embedder=self.embedder, index=self.faiss_index, metadata=self.metadata)
            logger.info("Loaded AI Bug Doctor instance with shared embedder.")
        except Exception as e:
            logger.error(f"Failed to load Bug Doctor: {e}")

    def predict_severity(self, title: str, description: str = "", product: str = "Unknown", component: str = "Unknown"):
        t0 = time.time()
        combined_text = f"[PRODUCT] {product} [COMPONENT] {component} [SUMMARY] {title} {description}".strip()

        default_classes = ["blocker", "critical", "major", "normal", "minor", "trivial"]

        # If dense severity model is available
        if self.severity_artifact and "tier_classifier" in self.severity_artifact and self.embedder:
            emb = self.embedder.encode([combined_text], normalize_embeddings=True)
            tier_clf = self.severity_artifact["tier_classifier"]
            sev_clf = self.severity_artifact["granular_classifier"]

            tier = tier_clf.predict(emb)[0]
            sev_pred = sev_clf.predict(emb)[0]
            probs = sev_clf.predict_proba(emb)[0]
            classes = list(sev_clf.classes_)

            class_probs = []
            for cls_name, p in zip(classes, probs):
                class_probs.append({
                    "severity": str(cls_name),
                    "probability": round(float(p), 4)
                })
            class_probs = sorted(class_probs, key=lambda x: x["probability"], reverse=True)
            top_prob = class_probs[0]["probability"]

            t1 = time.time()
            return {
                "predicted_severity": str(sev_pred),
                "confidence": round(float(top_prob), 4),
                "triage_tier": str(tier),
                "class_probabilities": class_probs,
                "model_version": "Dense MiniLM-v2 Dual-Head",
                "inference_time_ms": round((t1 - t0) * 1000, 2)
            }

        # Fallback heuristic / simple model
        heuristic_sev = "normal"
        t_lower = combined_text.lower()
        if any(w in t_lower for w in ["blocker", "deadlock", "data loss", "corruption"]):
            heuristic_sev = "blocker"
        elif any(w in t_lower for w in ["crash", "nullpointer", "fatal", "oom", "segfault"]):
            heuristic_sev = "critical"
        elif any(w in t_lower for w in ["major", "cannot", "failed", "broken"]):
            heuristic_sev = "major"
        elif any(w in t_lower for w in ["minor", "slow", "warning"]):
            heuristic_sev = "minor"
        elif any(w in t_lower for w in ["trivial", "typo", "cosmetic"]):
            heuristic_sev = "trivial"

        probs = []
        for c in default_classes:
            probs.append({"severity": c, "probability": 0.70 if c == heuristic_sev else 0.06})

        t1 = time.time()
        return {
            "predicted_severity": heuristic_sev,
            "confidence": 0.70,
            "triage_tier": "HIGH_SEVERITY" if heuristic_sev in ["blocker", "critical"] else "MEDIUM_SEVERITY",
            "class_probabilities": probs,
            "model_version": "Heuristic Rule-Engine",
            "inference_time_ms": round((t1 - t0) * 1000, 2)
        }

    def detect_duplicates(self, title: str, description: str = "", product: str = "Unknown", component: str = "Unknown", top_k: int = 5, threshold: float = 0.55):
        query_text = f"{title}. {description}".strip()
        candidates = []
        total_eval = 0

        if self.embedder is not None and self.faiss_index is not None and self.faiss_index.ntotal > 0:
            q_emb = self.embedder.encode([query_text], normalize_embeddings=True).astype(np.float32)
            search_k = min(top_k * 3, self.faiss_index.ntotal)
            similarities, indices = self.faiss_index.search(q_emb, search_k)

            reranker = self.duplicate_artifact.get("reranker") if self.duplicate_artifact else None

            for sim, idx in zip(similarities[0], indices[0]):
                if idx < 0 or idx >= len(self.metadata):
                    continue
                item = self.metadata[idx]
                cos_sim = float(sim)
                total_eval += 1

                # Compute lexical features
                cand_title = str(item.get("title", ""))
                w1 = set(query_text.lower().split())
                w2 = set(cand_title.lower().split())
                union_len = len(w1 | w2)
                jaccard = len(w1 & w2) / union_len if union_len > 0 else 0.0
                dice = (2.0 * len(w1 & w2)) / (len(w1) + len(w2)) if (len(w1) + len(w2)) > 0 else 0.0
                l1, l2 = len(query_text), len(cand_title)
                len_ratio = min(l1, l2) / max(l1, l2) if max(l1, l2) > 0 else 0.0

                if reranker:
                    feat = np.array([[cos_sim, jaccard, dice, len_ratio]])
                    rerank_prob = float(reranker.predict_proba(feat)[:, 1][0])
                else:
                    rerank_prob = cos_sim

                is_dup = (rerank_prob >= threshold) or (cos_sim >= 0.75)

                candidates.append({
                    "bug_id": item.get("bug_id"),
                    "title": item.get("title"),
                    "product": item.get("product"),
                    "component": item.get("component"),
                    "severity": item.get("severity"),
                    "status": item.get("status"),
                    "resolution": item.get("resolution"),
                    "similarity_score": round(cos_sim * 100, 2),
                    "reranker_confidence": round(rerank_prob * 100, 2),
                    "is_probable_duplicate": is_dup
                })

        candidates = sorted(candidates, key=lambda x: x["reranker_confidence"], reverse=True)[:top_k]
        is_dup_overall = any(c["is_probable_duplicate"] for c in candidates)
        top_cand = candidates[0] if candidates else None

        return {
            "is_duplicate": is_dup_overall,
            "top_candidate": top_cand,
            "candidates": candidates,
            "total_evaluated": total_eval
        }

    def diagnose_bug(self, title: str, description: str = "", product: str = "Unknown", component: str = "Unknown", top_k: int = 5):
        if self.bug_doctor:
            return self.bug_doctor.diagnose(title=title, description=description, product=product, component=component, top_k=top_k)
        return {
            "query": {"title": title, "product": product, "component": component},
            "suggested_category": "General Defect",
            "root_cause_suggestions": ["Unable to initialize BugDoctor instance."],
            "troubleshooting_steps": ["Check logs and model paths."],
            "verified_historical_fixes": [],
            "similar_bug_evidence": [],
            "human_confirmation": {"confirmed_by_developer": False, "status": "PENDING"}
        }

ml_service = MLService.get_instance()
