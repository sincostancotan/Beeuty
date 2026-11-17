"""SkinMatch model F: ingredients list -> suitable skin types (multi-label).

Data: Kaggle kingabzpro/cosmetics-datasets (1,472 Sephora products, GPL-2).
Compares TF-IDF + Logistic Regression baseline vs fine-tuned DistilBERT on the same split.
Outputs in /kaggle/working: model_F/ (DistilBERT), tfidf_logreg.joblib, metrics.json.
"""
import glob, json, random, re

import joblib
import numpy as np
import pandas as pd
import torch
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.multiclass import OneVsRestClassifier
from transformers import AutoModelForSequenceClassification, AutoTokenizer, get_linear_schedule_with_warmup

SEED, OUT = 42, "/kaggle/working"
LABELS = ["Combination", "Dry", "Normal", "Oily", "Sensitive"]
BASE = "distilbert/distilbert-base-uncased"
DEV = "cuda" if torch.cuda.is_available() else "cpu"
random.seed(SEED); np.random.seed(SEED); torch.manual_seed(SEED)


def clean(s):
    s = re.sub(r"\s+", " ", str(s).lower())
    s = re.sub(r"^.*?ingredients?:", "", s).strip()
    return re.sub(r"\s*,\s*", ",", s).strip(" .,")


df = pd.read_csv(glob.glob("/kaggle/input/**/cosmetics.csv", recursive=True)[0])
df["text"] = df["Ingredients"].map(clean)
n_raw = len(df)
df = df[(df.text.str.len() > 20) & ~df.text.str.contains("no info|visit the", regex=True)]
df = df.drop_duplicates("text")  # identical lists in two splits would leak
df = df[df[LABELS].sum(1) > 0]  # products with no skin-type label carry no signal
tr, rest = train_test_split(df, test_size=0.3, random_state=SEED)
va, te = train_test_split(rest, test_size=0.5, random_state=SEED)
Y = {k: v[LABELS].values.astype(np.float32) for k, v in {"train": tr, "valid": va, "test": te}.items()}
res = {"data": {"raw": n_raw, "used": len(df), "train": len(tr), "valid": len(va), "test": len(te),
                "label_rate_train": dict(zip(LABELS, Y["train"].mean(0).round(3).tolist()))}}
print(res, flush=True)


def f1s(y, p, prob=None):
    r = {"macro_f1": float(f1_score(y, p, average="macro", zero_division=0)),
         "per_label_f1": dict(zip(LABELS, f1_score(y, p, average=None, zero_division=0).round(4).tolist()))}
    if prob is not None:  # labels are ~90% positive, so F1 alone is misleading; AUC shows ranking skill
        r["macro_roc_auc"] = float(np.mean([roc_auc_score(y[:, i], prob[:, i]) for i in range(len(LABELS))
                                            if 0 < y[:, i].sum() < len(y)]))
    return r


res["all_positive_baseline"] = {s: f1s(Y[s], np.ones_like(Y[s])) for s in ["valid", "test"]}


# Baseline: ingredients are comma-separated tokens, so tokenise on commas.
vec = TfidfVectorizer(token_pattern=r"[^,]+", min_df=2, sublinear_tf=True)  # picklable, no lambda
Xtr = vec.fit_transform(tr.text)
clf = OneVsRestClassifier(LogisticRegression(C=2.0, max_iter=2000, class_weight="balanced")).fit(Xtr, Y["train"])
res["tfidf_logreg"] = {s: f1s(Y[s], clf.predict(vec.transform(d.text)), clf.predict_proba(vec.transform(d.text)))
                       for s, d in [("valid", va), ("test", te)]}
joblib.dump({"vec": vec, "clf": clf, "labels": LABELS}, f"{OUT}/tfidf_logreg.joblib")
print("tfidf", res["tfidf_logreg"]["test"], flush=True)

tok = AutoTokenizer.from_pretrained(BASE)
model = AutoModelForSequenceClassification.from_pretrained(
    BASE, num_labels=len(LABELS), problem_type="multi_label_classification",
    id2label=dict(enumerate(LABELS)), label2id={l: i for i, l in enumerate(LABELS)}).to(DEV)


def batches(texts, y, bs, shuffle):
    idx = np.random.permutation(len(texts)) if shuffle else np.arange(len(texts))
    for i in range(0, len(idx), bs):
        j = idx[i:i + bs]
        enc = tok([texts[k] for k in j], truncation=True, max_length=512, padding=True, return_tensors="pt")
        yield {k: v.to(DEV) for k, v in enc.items()}, torch.tensor(y[j], device=DEV)


@torch.no_grad()
def probs(texts, y):
    model.eval()
    return np.concatenate([torch.sigmoid(model(**x).logits).cpu().numpy() for x, _ in batches(texts, y, 32, False)])


texts = {k: v.text.tolist() for k, v in {"train": tr, "valid": va, "test": te}.items()}
EPOCHS, BS = 10, 16
opt = torch.optim.AdamW(model.parameters(), lr=4e-5, weight_decay=0.01)
steps = EPOCHS * ((len(tr) + BS - 1) // BS)
sched = get_linear_schedule_with_warmup(opt, int(0.1 * steps), steps)
best, best_state = -1.0, None
for ep in range(EPOCHS):
    model.train()
    for x, y in batches(texts["train"], Y["train"], BS, True):
        loss = model(**x, labels=y).loss
        loss.backward()
        opt.step(); sched.step(); opt.zero_grad()
    f1 = f1s(Y["valid"], probs(texts["valid"], Y["valid"]) > 0.5)["macro_f1"]
    print(f"ep{ep + 1} val_macroF1={f1:.4f}", flush=True)
    if f1 > best:
        best, best_state = f1, {k: v.detach().cpu().clone() for k, v in model.state_dict().items()}
model.load_state_dict(best_state)
res["distilbert"] = {}
for s in ["valid", "test"]:
    pr = probs(texts[s], Y[s])
    res["distilbert"][s] = f1s(Y[s], pr > 0.5, pr)
model.save_pretrained(f"{OUT}/model_F"); tok.save_pretrained(f"{OUT}/model_F")
json.dump(res, open(f"{OUT}/metrics.json", "w"), indent=2)
print("distilbert", res["distilbert"]["test"], "DONE", flush=True)
