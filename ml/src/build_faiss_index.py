"""
BugSage AI - FAISS Index Builder
Encodes bug corpus using sentence-transformers/all-MiniLM-L6-v2,
builds an exact L2-normalized Inner Product FAISS index for sub-millisecond semantic retrieval,
and saves the index binary and metadata lookup.
"""
import os
import json
import logging
import argparse
import numpy as np
import faiss
from sentence_transformers import SentenceTransformer

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("build_faiss")

CORPUS_PATH = os.path.join("ml", "data", "processed", "bug_corpus.json")
MODEL_DIR = os.path.join("ml", "models", "all-MiniLM-L6-v2")
INDEX_OUTPUT_PATH = os.path.join("ml", "models", "faiss_index.bin")
METADATA_OUTPUT_PATH = os.path.join("ml", "models", "corpus_metadata.json")

def build_index(max_records=6000, batch_size=128):
    os.makedirs(os.path.join("ml", "models"), exist_ok=True)
    logger.info("Loading bug corpus...")
    with open(CORPUS_PATH, "r", encoding="utf-8") as f:
        corpus = json.load(f)

    if max_records and len(corpus) > max_records:
        logger.info(f"Subsampling {max_records} items from {len(corpus)} total bug reports for efficient CPU indexing...")
        corpus = corpus[:max_records]

    logger.info(f"Loading embedding model from {MODEL_DIR}...")
    model = SentenceTransformer(MODEL_DIR)

    texts = [item["text"] for item in corpus]
    logger.info(f"Encoding {len(texts)} bug reports into dense embeddings...")
    embeddings = model.encode(
        texts,
        batch_size=batch_size,
        show_progress_bar=True,
        normalize_embeddings=True,
        convert_to_numpy=True
    )

    dim = embeddings.shape[1]
    logger.info(f"Building FAISS IndexFlatIP (dim={dim})...")
    index = faiss.IndexFlatIP(dim)
    index.add(embeddings.astype(np.float32))

    logger.info(f"Saving FAISS index to {INDEX_OUTPUT_PATH} (total indexed: {index.ntotal})...")
    faiss.write_index(index, INDEX_OUTPUT_PATH)

    logger.info(f"Saving corpus metadata to {METADATA_OUTPUT_PATH}...")
    with open(METADATA_OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(corpus, f, indent=2)

    logger.info("FAISS index and metadata successfully created!")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--max-records", type=int, default=6000)
    parser.add_argument("--batch-size", type=int, default=128)
    args = parser.parse_args()
    build_index(max_records=args.max_records, batch_size=args.batch_size)
