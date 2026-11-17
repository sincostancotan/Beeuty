"""Model F v2: ingredients -> P(suitable | skin type), evaluated by ranking (ROC-AUC).

Why v2: the score formula in the PRD uses the model PROBABILITY, so ranking quality (AUC) is the
right metric, not F1 at 0.5 (labels are 76-97% positive, so "all suitable" already gets F1 0.94).
Rows with all-zero labels are missing data (ordinary products, 32% of rows), not "unsuitable".

Run: .venv/Scripts/python -I training/train_f_v2.py   (CPU, ~1 min)
Output: models/model_f/ (joblib + metrics.json)
"""
import json, os, re, sys

import joblib
import numpy as np
import pandas as pd
from sklearn.feature_extraction import DictVectorizer
from sklearn.feature_extraction.text import TfidfTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import KFold
from sklearn.multiclass import OneVsRestClassifier
from sklearn.pipeline import make_pipeline

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from skinmatch_f import LABELS, clean, featurize  # shared with backend so inference = training

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "models", "model_f")
SEED = 42

df = pd.read_csv(os.path.join(ROOT, "data/raw/cosmetics/cosmetics.csv"))
n_raw = len(df)
df["text"] = df.Ingredients.map(clean)
df = df[(df.text.str.len() > 20) & ~df.text.str.contains("no info|visit the", regex=True)]
df = df[df[LABELS].sum(1) > 0].drop_duplicates("text").reset_index(drop=True)
Y = df[LABELS].values
info = {"raw": n_raw, "used": len(df), "positive_rate": dict(zip(LABELS, Y.mean(0).round(3).tolist())),
        "rows_all_labels_positive": int((Y.sum(1) == 5).sum())}
print(info)


def model(C):
    return make_pipeline(DictVectorizer(), TfidfTransformer(sublinear_tf=True),
                         OneVsRestClassifier(LogisticRegression(C=C, max_iter=3000, class_weight="balanced")))


def macro_auc(y, p):
    return float(np.mean([roc_auc_score(y[:, i], p[:, i]) for i in range(y.shape[1]) if 0 < y[:, i].sum() < len(y)]))


def cv_auc(C, positional, y=Y, repeats=3):
    X = [featurize(t, positional) for t in df.text]
    scores = []
    for r in range(repeats):
        for tr, te in KFold(5, shuffle=True, random_state=SEED + r).split(X):
            m = model(C).fit([X[i] for i in tr], y[tr])
            scores.append(macro_auc(y[te], m.predict_proba([X[i] for i in te])))
    return float(np.mean(scores)), float(np.std(scores))


grid = {}
for positional in (False, True):
    for C in (0.1, 0.3, 1.0, 3.0):
        grid[f"positional={positional},C={C}"] = cv_auc(C, positional)
        print(f"positional={positional} C={C}: AUC {grid[f'positional={positional},C={C}'][0]:.4f}"
              f" ± {grid[f'positional={positional},C={C}'][1]:.4f}")
best = max(grid, key=lambda k: grid[k][0])
pos_best = best.startswith("positional=True")
C_best = float(best.split("C=")[1])

# Permutation test: same pipeline on shuffled labels must fall to ~0.5 if the signal is real.
rng = np.random.default_rng(SEED)
perm = [cv_auc(C_best, pos_best, y=Y[rng.permutation(len(Y))], repeats=1)[0] for _ in range(49)]
p_value = (1 + sum(a >= grid[best][0] for a in perm)) / (1 + len(perm))
print(f"best {best}: {grid[best][0]:.4f}; permuted mean {np.mean(perm):.4f}, p={p_value:.3f}")

final = model(C_best).fit([featurize(t, pos_best) for t in df.text], Y)
os.makedirs(OUT, exist_ok=True)
joblib.dump({"pipeline": final, "positional": pos_best, "labels": LABELS}, os.path.join(OUT, "model_f.joblib"))
metrics = {"data": info, "metric": "macro ROC-AUC, 5-fold x 3 repeats", "grid": grid, "selected": best,
           "cv_auc_mean": grid[best][0], "cv_auc_std": grid[best][1],
           "permutation": {"n": len(perm), "mean_auc": float(np.mean(perm)), "p_value": p_value},
           "v1_reference": {"tfidf_test_auc": 0.7097, "distilbert_test_auc": 0.6278, "note": "single 134-row test split"}}
json.dump(metrics, open(os.path.join(OUT, "metrics.json"), "w"), indent=2)

# Self-check: saved model loads and gives probabilities for a raw ingredient string.
m = joblib.load(os.path.join(OUT, "model_f.joblib"))
p = m["pipeline"].predict_proba([featurize(clean("Water, Glycerin, Niacinamide, Zinc PCA, Fragrance"), m["positional"])])
assert p.shape == (1, 5) and np.all((p >= 0) & (p <= 1)), p
print("saved", OUT, dict(zip(LABELS, p[0].round(3))))
