"""Scoring of label-photo OCR text against eval/ocr/labels.json (shared by score.py and score_lab.py).

A ground-truth token counts as FOUND when some OCR token
  raw    : matches it after lower-casing/whitespace cleanup with similarity >= 90 (what the user sees in the text box), or
  engine : matches it after the app's own normaliser maps both to the same known INCI name (the correction the app applies).
Precision is only reported for photos whose whole list is in the key (scope "full"); with a partial key the OCR may legitimately read more than was keyed.
"unknown" = share of OCR tokens the normaliser cannot map to a known INCI name; the app flags those for the user (PRD: <= 30% edited).
Bootstrap = resampling images (not tokens), 2000 draws, seed 42.
"""
import json
import random
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))
from beeuty import kb  # noqa: E402

try:
    from rapidfuzz import fuzz
    ratio = lambda a, b: fuzz.ratio(a, b)
except ImportError:  # same scoring as rapidfuzz, pure python
    ratio = kb._indel_ratio

LABELS = json.loads((ROOT / "eval/ocr/labels.json").read_text(encoding="utf-8"))
TAGS = ["dark", "curved", "glare", "exp_overlap", "tilted", "small", "reverse", "blur", "lowc"]
_cache = {}


def clean(s):
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9/\-(),.+ ]", " ", s.lower())).strip()


def inci(tok):
    if tok not in _cache:
        _cache[tok] = kb.normalise(tok)
    return _cache[tok]


def tokens(text):
    return [t.strip() for t in text.split(",") if t.strip()]


def known_count(text):
    """How many OCR tokens the engine maps to a known INCI name: a dictionary-based quality signal usable at runtime (no ground truth)."""
    return sum(inci(t)[1] != "unknown" for t in tokens(text))


def score_image(label, text):
    gt, ocr = label["gt"], tokens(text)
    og = [(clean(t), inci(t)) for t in ocr]
    gg = [(clean(t), inci(t)) for t in gt]
    rf, ef = [], []
    for gc, (gi, _) in gg:
        r = any(ratio(gc, oc) >= 90 for oc, _ in og)
        e = r or any(oi == gi and ohow != "unknown" for _, (oi, ohow) in og) or any(ratio(clean(gi), clean(oi)) >= 94 for _, (oi, ohow) in og if ohow != "unknown")
        rf.append(r)
        ef.append(e)
    supported = [any(oc2 and (ratio(oc2, gc) >= 90 or (oi == gi and ohow != "unknown" and ghow != "unknown")) for gc, (gi, ghow) in gg) for oc2, (oi, ohow) in og]
    unknown = [ohow == "unknown" for _, (oi, ohow) in og]
    n = len(gt)
    return {"file": label["file"], "product": label["product"], "tags": label["tags"], "scope": label["scope"], "n_gt": n, "n_ocr": len(ocr),
            "recall_raw": sum(rf) / n if n else None, "recall_engine": sum(ef) / n if n else None,
            "precision": (sum(supported) / len(ocr) if ocr else 0.0) if label["scope"] == "full" else None,
            "unknown_rate": sum(unknown) / len(ocr) if ocr else None, "known": len(ocr) - sum(unknown),
            "missed": [g for g, f in zip(gt, ef) if not f][:12]}


mean = lambda v: sum(v) / len(v) if v else None


def boot(rows, key, seed=42):
    rng = random.Random(seed)
    v = [x[key] for x in rows if x[key] is not None]
    if not v:
        return None
    ms = sorted(mean([rng.choice(v) for _ in v]) for _ in range(2000))
    return {"mean": round(mean(v), 3), "ci95": [round(ms[50], 3), round(ms[1949], 3)], "n_images": len(v)}


def summary(rows):
    gt = sum(x["n_gt"] for x in rows)
    return {"recall_raw": boot(rows, "recall_raw"), "recall_engine": boot(rows, "recall_engine"), "precision_full_only": boot(rows, "precision"), "unknown_rate": boot(rows, "unknown_rate"),
            "micro_recall_engine": round(sum(x["recall_engine"] * x["n_gt"] for x in rows) / gt, 3) if gt else None,
            "usable_ge_50": round(mean([x["recall_engine"] >= 0.5 for x in rows]), 3) if rows else None,
            "usable_ge_80": round(mean([x["recall_engine"] >= 0.8 for x in rows]), 3) if rows else None}


def evaluate(texts, labels=None):
    """texts: {"img3.jpeg": "tok1, tok2, ..."} -> (per-image rows, aggregate dict)."""
    labels = labels or LABELS
    rows = [score_image(r, texts.get(r["file"], "")) for r in labels if r["file"] in texts]
    pos = [x for x in rows if x["n_gt"]]
    res = {"n_images": len(rows), "n_with_key": len(pos), "n_products": len({x["product"] for x in rows}), "overall": summary(pos),
           "clean_photos": summary([x for x in pos if not x["tags"]]) if any(not x["tags"] for x in pos) else None,
           "by_condition": {t: summary([x for x in pos if t in x["tags"]]) for t in TAGS if any(t in x["tags"] for x in pos)},
           "no_list_photo": [{"file": x["file"], "tokens_read": x["n_ocr"], "unknown_rate": x["unknown_rate"]} for x in rows if not x["n_gt"]]}
    return rows, res


fmt = lambda b: f"{b['mean']:.2f} [{b['ci95'][0]:.2f}-{b['ci95'][1]:.2f}]" if b else "-"
