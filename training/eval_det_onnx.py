"""Evaluate the DEPLOYED int8 ONNX detector on ACNE04 fold 0 and recalibrate its thresholds.

int8 quantisation shifts lesion counts (about -10% vs fp32), so the score threshold and the Hayashi count thresholds are re-chosen
on the validation split with the int8 model in the loop; the test split is read once. Writes frontend/lib/acne_det_metrics.json
(keeps the training-time fp32 numbers under "fp32_training"). Usage: python training/eval_det_onnx.py
"""
import json, re
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image
from sklearn.metrics import accuracy_score, f1_score, confusion_matrix
from sklearn.model_selection import train_test_split

ROOT = Path(__file__).resolve().parents[1]
MJ = ROOT / "frontend/lib/acne_det_metrics.json"
M = json.loads(MJ.read_text())
LONG, SEED = M["input_long"], 42
sess = ort.InferenceSession(str(ROOT / "frontend/public/models/acne_det.int8.onnx"))
RAW = ROOT / "data/raw/acne04"
SETS = RAW / "Detection/VOC2007/ImageSets/Main"
ANN = RAW / "Detection/VOC2007/Annotations"


def gt(n):
    x = (ANN / n.replace(".jpg", ".xml")).read_text(encoding="utf-8", errors="ignore")
    return np.array([list(map(float, b)) for b in re.findall(r"<name>fore</name>.*?<xmin>(\d+)</xmin>\s*<ymin>(\d+)</ymin>\s*<xmax>(\d+)</xmax>\s*<ymax>(\d+)</ymax>", x, re.S)], dtype=np.float32).reshape(-1, 4)


def read(p):
    return [(l.split()[0], int(l.split()[1])) for l in open(p) if l.strip()]


def iou(a, b):
    x0, y0 = np.maximum(a[:, None, 0], b[None, :, 0]), np.maximum(a[:, None, 1], b[None, :, 1])
    x1, y1 = np.minimum(a[:, None, 2], b[None, :, 2]), np.minimum(a[:, None, 3], b[None, :, 3])
    inter = np.clip(x1 - x0, 0, None) * np.clip(y1 - y0, 0, None)
    ar = lambda z: (z[:, 2] - z[:, 0]) * (z[:, 3] - z[:, 1])
    return inter / (ar(a)[:, None] + ar(b)[None] - inter)


def run(items):
    out = {}
    for n, _ in items:
        im = Image.open(RAW / "Classification/JPEGImages" / n).convert("RGB")
        k = LONG / max(im.size)
        x = (np.asarray(im.resize((round(im.size[0] * k), round(im.size[1] * k)), Image.BILINEAR)).astype(np.float32) / 255).transpose(2, 0, 1)
        b, s = sess.run(None, {"image": x})
        out[n] = (b / k, s)  # back to original pixel coordinates (ground truth is in original pixels)
    return out


def ap(pred, items, t):
    dets, ng = [], 0
    for n, _ in items:
        g = gt(n)
        ng += len(g)
        b, s = pred[n]
        used = set()
        io = iou(b, g) if len(b) and len(g) else None
        for i in np.argsort(-s):
            ok = False
            if io is not None:
                j = int(io[i].argmax())
                if io[i, j] >= t and j not in used:
                    used.add(j)
                    ok = True
            dets.append((float(s[i]), ok))
    dets.sort(key=lambda d: -d[0])
    tp = np.cumsum([d[1] for d in dets])
    rec, prec = tp / max(ng, 1), tp / (np.arange(len(dets)) + 1)
    prec = np.maximum.accumulate(prec[::-1])[::-1]
    return float(np.sum(np.diff(np.concatenate([[0], rec])) * prec))


def prf(pred, items, thr, t=0.5):
    tp = fp = fn = 0
    for n, _ in items:
        b, s = pred[n]
        b = b[s >= thr]
        g = gt(n)
        m = len({int(j) for i, j in enumerate(iou(b, g).argmax(1)) if iou(b, g)[i, j] >= t}) if len(b) and len(g) else 0
        tp, fp, fn = tp + m, fp + len(b) - m, fn + len(g) - m
    return tp / max(tp + fn, 1), tp / max(tp + fp, 1)


trval, test = read(SETS / "NNEW_trainval_0.txt"), read(SETS / "NNEW_test_0.txt")
_, val = train_test_split(trval, test_size=0.15, stratify=[y for _, y in trval], random_state=SEED)
pv, pt = run(val), run(test)
cnt = lambda p, items, t: np.array([int((p[n][1] >= t).sum()) for n, _ in items])
gn = lambda items: np.array([len(gt(n)) for n, _ in items])
yv, yt = np.array([l for _, l in val]), np.array([l for _, l in test])
thr = float(min(np.arange(0.2, 0.95, 0.05), key=lambda t: np.abs(cnt(pv, val, t) - gn(val)).mean()))
cv, ct = cnt(pv, val, thr), cnt(pt, test, thr)
best, th = -1, None
for a in range(1, 15):
    for b in range(a + 1, 40):
        for c in range(b + 1, 70):
            f = f1_score(yv, np.digitize(cv, (a + .5, b + .5, c + .5)), average="macro")
            if f > best:
                best, th = f, (a + .5, b + .5, c + .5)
pr = np.digitize(ct, th)
rng = np.random.default_rng(SEED)
boots = [f1_score(yt[i], pr[i], average="macro") for i in (rng.integers(0, len(test), len(test)) for _ in range(1000))]
rec, pre = prf(pt, test, thr)
rec3, pre3 = prf(pt, test, thr, 0.3)
gate = (yt >= 1) == (pr >= 1)
new = {**{k: M[k] for k in ("split", "n", "model", "input_long")},
       "model": M["model"] + ", int8 ONNX as deployed", "score_threshold": thr, "count_thresholds": [float(t) for t in th],
       "val_macro_f1": best, "test_map50": ap(pt, test, 0.5), "test_map30": ap(pt, test, 0.3),
       "test_precision@0.5": pre, "test_recall@0.5": rec, "test_precision@0.3": pre3, "test_recall@0.3": rec3,
       "test_count_mae": float(np.abs(ct - gn(test)).mean()), "test_count_corr": float(np.corrcoef(ct, gn(test))[0, 1]),
       "test_acc": float(accuracy_score(yt, pr)), "test_macro_f1": float(f1_score(yt, pr, average="macro")),
       "test_macro_f1_ci95": [float(np.percentile(boots, 2.5)), float(np.percentile(boots, 97.5))],
       "test_within_one_grade": float((np.abs(pr - yt) <= 1).mean()), "test_confusion": confusion_matrix(yt, pr).tolist(),
       "test_gate_moderate_plus_acc": float(gate.mean()),
       "test_gate_moderate_plus_recall": float(((pr >= 1) & (yt >= 1)).sum() / max((yt >= 1).sum(), 1)),
       "fp32_training": {k: M[k] for k in M if k not in ("previous",) and k.startswith(("test_", "val_", "score", "count", "best"))},
       "previous": M["previous"]}
MJ.write_text(json.dumps(new, indent=1), encoding="utf-8")
print(json.dumps({k: v for k, v in new.items() if k not in ("fp32_training", "previous")}, indent=1))
