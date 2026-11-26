"""
BugSage AI - AI Bug Doctor (RAG Pipeline)
Intelligent debugging assistant combining FAISS vector search over historical defects,
empirical resolution extraction, root-cause diagnostic heuristics,
and structured evidence citations.
Never fabricates fixes; strictly separates verified history from AI suggestions.
"""
import os
import json
import logging
import faiss
import numpy as np
from sentence_transformers import SentenceTransformer

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("bug_doctor")

INDEX_PATH = os.path.join("ml", "models", "faiss_index.bin")
METADATA_PATH = os.path.join("ml", "models", "corpus_metadata.json")
MODEL_DIR = os.path.join("ml", "models", "all-MiniLM-L6-v2")

CATEGORY_KEYWORDS = {
    "Concurrency & Deadlock": ["deadlock", "thread", "synchronize", "lock", "race condition", "atomic", "concurrent", "mutex"],
    "Memory & Resource Leak": ["outofmemory", "oom", "leak", "heap", "garbage collection", "gc", "buffer overflow", "exhausted"],
    "Null Pointer & Crash": ["nullpointer", "npe", "segfault", "segmentation", "crash", "core dump", "panic", "exception"],
    "I/O & Network": ["socket", "timeout", "connection refused", "econnreset", "stream", "ioexception", "packet", "port"],
    "Configuration & Build": ["build", "maven", "gradle", "classpath", "dependency", "config", "xml", "yaml", "properties"],
    "UI & Rendering": ["render", "layout", "font", "display", "button", "color", "widget", "paint", "view", "gui"],
    "Data Validation & Parsing": ["parse", "format", "malformed", "syntax", "validation", "invalid input", "regex", "schema"]
}

class BugDoctor:
    _instance = None

    def __init__(self, embedder=None, index=None, metadata=None):
        logger.info("Initializing AI Bug Doctor RAG engine...")
        if embedder is not None:
            self.model = embedder
        elif os.path.exists(MODEL_DIR):
            self.model = SentenceTransformer(MODEL_DIR)
        else:
            self.model = None

        if index is not None and metadata is not None:
            self.index = index
            self.metadata = metadata
        elif os.path.exists(INDEX_PATH) and os.path.exists(METADATA_PATH):
            self.index = faiss.read_index(INDEX_PATH)
            with open(METADATA_PATH, "r", encoding="utf-8") as f:
                self.metadata = json.load(f)
            logger.info(f"Loaded FAISS index with {self.index.ntotal} records.")
        else:
            self.index = None
            self.metadata = []
            logger.warning("FAISS index or metadata not found.")

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = BugDoctor()
        return cls._instance

    def infer_category(self, text: str) -> str:
        text_lower = text.lower()
        scores = {}
        for cat, keywords in CATEGORY_KEYWORDS.items():
            matches = sum(1 for kw in keywords if kw in text_lower)
            if matches > 0:
                scores[cat] = matches
        if scores:
            return max(scores, key=scores.get)
        return "General Software Defect"

    def diagnose(self, title: str, description: str = "", product: str = "Unknown", component: str = "Unknown", top_k: int = 5):
        query_text = f"{title}. {description}".strip()
        category = self.infer_category(query_text)

        # Encode query
        query_vec = self.model.encode([query_text], normalize_embeddings=True).astype(np.float32)

        similar_bugs = []
        verified_fixes = []

        if self.index is not None and self.index.ntotal > 0:
            k_search = min(top_k * 2, self.index.ntotal)
            similarities, indices = self.index.search(query_vec, k_search)

            for sim, idx in zip(similarities[0], indices[0]):
                if idx < 0 or idx >= len(self.metadata):
                    continue
                item = self.metadata[idx]
                sim_score = float(sim)
                record = {
                    "bug_id": item.get("bug_id"),
                    "title": item.get("title"),
                    "product": item.get("product"),
                    "component": item.get("component"),
                    "severity": item.get("severity"),
                    "status": item.get("status"),
                    "resolution": item.get("resolution"),
                    "similarity_score": round(sim_score * 100, 2),
                    "resolution_summary": item.get("resolution_summary"),
                    "root_cause": item.get("root_cause")
                }
                similar_bugs.append(record)

                if item.get("resolution") == "FIXE" and len(verified_fixes) < top_k:
                    verified_fixes.append({
                        "historical_bug_id": item.get("bug_id"),
                        "product": item.get("product"),
                        "component": item.get("component"),
                        "fix_summary": item.get("resolution_summary"),
                        "historical_title": item.get("title"),
                        "similarity": f"{record['similarity_score']}%"
                    })

        # Top similar bugs trimmed to top_k
        similar_bugs = similar_bugs[:top_k]

        # Generate rule-informed diagnostic recommendations based on evidence
        recommendations = [
            f"Inspect stack trace and source location in subsystem [{component}] within {product}.",
            f"Review recent commits associated with category '{category}' in component codebase.",
            "Verify edge cases against null values, resource boundary conditions, or concurrency locks."
        ]

        if any("null" in s.get("title", "").lower() for s in similar_bugs):
            recommendations.append("Apply defensive guard clauses and check object instantiation prior to invoking methods.")
        if any("leak" in s.get("title", "").lower() or "memory" in s.get("title", "").lower() for s in similar_bugs):
            recommendations.append("Ensure try-with-resources or explicit finally blocks to close allocated streams/descriptors.")

        root_causes = [
            f"Potential regression or unhandled state in {product} [{component}].",
            f"Pattern aligns with historical defects observed in '{category}'."
        ]
        if similar_bugs:
            top_match = similar_bugs[0]
            root_causes.append(f"High similarity ({top_match['similarity_score']}%) with verified Bug #{top_match['bug_id']}: '{top_match['title']}'.")

        return {
            "query": {
                "title": title,
                "product": product,
                "component": component
            },
            "suggested_category": category,
            "root_cause_suggestions": root_causes,
            "troubleshooting_steps": recommendations,
            "verified_historical_fixes": verified_fixes,
            "similar_bug_evidence": similar_bugs,
            "human_confirmation": {
                "confirmed_by_developer": False,
                "notes": "",
                "status": "AWAITING_REVIEW"
            }
        }
