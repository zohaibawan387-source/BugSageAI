"""
BugSage AI - DeBERTa-v3 Fine-Tuning Pipeline
Reproducible training script designed for Google Colab GPU / CUDA,
with CPU fallback mode. Fine-tunes microsoft/deberta-v3-small on 6 severity classes.
"""
import os
import argparse
import logging
import torch
import pandas as pd
import numpy as np
from torch.utils.data import Dataset, DataLoader
from transformers import (
    AutoTokenizer,
    AutoModelForSequenceClassification,
    get_linear_schedule_with_warmup
)
from sklearn.metrics import classification_report, f1_score, accuracy_score
from sklearn.utils.class_weight import compute_class_weight

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("train_deberta")

LABEL_LIST = ["blocker", "critical", "major", "normal", "minor", "trivial"]
LABEL2ID = {lbl: i for i, lbl in enumerate(LABEL_LIST)}
ID2LABEL = {i: lbl for i, lbl in enumerate(LABEL_LIST)}

class BugReportDataset(Dataset):
    def __init__(self, texts, labels, tokenizer, max_len=128):
        self.texts = list(texts)
        self.labels = list(labels)
        self.tokenizer = tokenizer
        self.max_len = max_len

    def __len__(self):
        return len(self.texts)

    def __getitem__(self, idx):
        text = str(self.texts[idx])
        encoding = self.tokenizer(
            text,
            truncation=True,
            padding="max_length",
            max_length=self.max_len,
            return_tensors="pt"
        )
        item = {k: v.squeeze(0) for k, v in encoding.items()}
        item["labels"] = torch.tensor(self.labels[idx], dtype=torch.long)
        return item

def train_deberta(
    model_name="microsoft/deberta-v3-small",
    epochs=3,
    batch_size=16,
    lr=2e-5,
    max_len=128,
    sample_limit=None
):
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    logger.info(f"Using device: {device} for training {model_name}")

    train_df = pd.read_csv("ml/data/processed/severity_train.csv")
    val_df = pd.read_csv("ml/data/processed/severity_val.csv")

    if sample_limit:
        train_df = train_df.sample(n=min(sample_limit, len(train_df)), random_state=42)
        val_df = val_df.sample(n=min(sample_limit // 4, len(val_df)), random_state=42)

    train_df = train_df[train_df["severity"].isin(LABEL_LIST)]
    val_df = val_df[val_df["severity"].isin(LABEL_LIST)]

    tokenizer = AutoTokenizer.from_pretrained(model_name)
    model = AutoModelForSequenceClassification.from_pretrained(
        model_name,
        num_labels=len(LABEL_LIST),
        id2label=ID2LABEL,
        label2id=LABEL2ID
    ).to(device)

    train_dataset = BugReportDataset(
        train_df["combined_text"], train_df["severity"].map(LABEL2ID), tokenizer, max_len
    )
    val_dataset = BugReportDataset(
        val_df["combined_text"], val_df["severity"].map(LABEL2ID), tokenizer, max_len
    )

    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True)
    val_loader = DataLoader(val_dataset, batch_size=batch_size, shuffle=False)

    # Class-weighted loss
    class_weights = compute_class_weight(
        "balanced",
        classes=np.arange(len(LABEL_LIST)),
        y=train_df["severity"].map(LABEL2ID).values
    )
    weight_tensor = torch.tensor(class_weights, dtype=torch.float).to(device)
    loss_fn = torch.nn.CrossEntropyLoss(weight=weight_tensor)

    optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=0.01)
    total_steps = len(train_loader) * epochs
    scheduler = get_linear_schedule_with_warmup(optimizer, num_warmup_steps=int(total_steps * 0.1), num_training_steps=total_steps)

    logger.info("Beginning fine-tuning...")
    best_val_f1 = 0.0
    output_dir = "ml/models/deberta_severity"
    os.makedirs(output_dir, exist_ok=True)

    for epoch in range(epochs):
        model.train()
        total_loss = 0
        for step, batch in enumerate(train_loader):
            optimizer.zero_grad()
            input_ids = batch["input_ids"].to(device)
            attention_mask = batch["attention_mask"].to(device)
            labels = batch["labels"].to(device)

            outputs = model(input_ids=input_ids, attention_mask=attention_mask)
            loss = loss_fn(outputs.logits, labels)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            scheduler.step()

            total_loss += loss.item()
            if (step + 1) % 50 == 0:
                logger.info(f"Epoch {epoch+1}/{epochs} | Step {step+1}/{len(train_loader)} | Loss: {total_loss/(step+1):.4f}")

        # Validation
        model.eval()
        val_preds, val_targets = [], []
        with torch.no_grad():
            for batch in val_loader:
                input_ids = batch["input_ids"].to(device)
                attention_mask = batch["attention_mask"].to(device)
                logits = model(input_ids=input_ids, attention_mask=attention_mask).logits
                preds = torch.argmax(logits, dim=-1).cpu().numpy()
                val_preds.extend(preds)
                val_targets.extend(batch["labels"].numpy())

        val_acc = accuracy_score(val_targets, val_preds)
        val_f1 = f1_score(val_targets, val_preds, average="macro")
        logger.info(f"Epoch {epoch+1} Validation | Acc: {val_acc:.4f} | Macro F1: {val_f1:.4f}")

        if val_f1 > best_val_f1:
            best_val_f1 = val_f1
            logger.info(f"New best model! Saving to {output_dir}")
            model.save_pretrained(output_dir)
            tokenizer.save_pretrained(output_dir)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--epochs", type=int, default=3)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--sample-limit", type=int, default=None)
    args = parser.parse_args()
    train_deberta(epochs=args.epochs, batch_size=args.batch_size, sample_limit=args.sample_limit)
