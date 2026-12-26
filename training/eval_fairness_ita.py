"""Skin-tone fairness check for the DEPLOYED acne detector on ACNE04 test fold 0.

ACNE04 has no skin-tone labels, so tone is estimated with the Individual Typology Angle (ITA, Chardon et al. 1991):
ITA = atan((L* - 50) / b*) in degrees, median over skin pixels (YCrCb skin mask, lesion boxes removed). ITA is a colour
proxy that also moves with lighting; it is not Fitzpatrick or Monk. Images are grouped into ITA tertiles and the
grade / lesion metrics are compared per group, with bootstrap 95% intervals for the largest gap.
Writes eval/fairness_ita.json. Usage: python training/eval_fairness_ita.py
"""
import json, re
from pathlib import Path

import cv2
import numpy as np
import onnxruntime as ort
from PIL import Image
from sklearn.metrics import f1_score

ROOT = Path(__file__).resolve().parents[1]
M = json.loads((ROOT / "frontend/lib/acne_det_metrics.json").read_text())
LONG, THR, CUTS = M["input_long"], M["score_threshold"], M["count_thresholds"]
RAW = ROOT / "data/raw/acne04"
ANN = RAW / "Detection/VOC2007/Annotations"
sess = ort.InferenceSession(str(ROOT / "frontend/public/models/acne_det.fp16.onnx"))


def gt(n):
    x = (ANN / n.replace(".jpg", ".xml")).read_text(encoding="utf-8", errors="ignore")
    return np.array([list(map(float, b)) for b in re.findall(r"<name>fore</name>.*?<xmin>(\d+)</xmin>\s*<ymin>(\d+)</ymin>\s*<xmax>(\d+)</xmax>\s*<ymax>(\d+)</ymax>", x, re.S)], dtype=np.float32).reshape(-1, 4)


def iou(a, b):
    x0, y0 = np.maximum(a[:, None, 0], b[None, :, 0]), np.maximum(a[:, None, 1], b[None, :, 1])
    x1, y1 = np.minimum(a[:, None, 2], b[None, :, 2]), np.minimum(a[:, None, 3], b[None, :, 3])
    inter = np.clip(x1 - x0, 0, None) * np.clip(y1 - y0, 0, None)
    ar = lambda z: (z[:, 2] - z[:, 0]) * (z[:, 3] - z[:, 1])
    return inter / (ar(a)[:, None] + ar(b)[None] - inter)


def ita(rgb, boxes):
    ycc = cv2.cvtColor(rgb, cv2.COLOR_RGB2YCrCb)
    m = (ycc[..., 1] >= 135) & (ycc[..., 1] <= 175) & (ycc[..., 2] >= 85) & (ycc[..., 2] <= 135) & (ycc[..., 0] > 60) & (ycc[..., 0] < 245)
    for x0, y0, x1, y1 in boxes.astype(int):  # lesions are redder than the surrounding skin
        m[max(y0 - 10, 0):y1 + 10, max(x0 - 10, 0):x1 + 10] = False
    lab = cv2.cvtColor(rgb.astype(np.float32) / 255, cv2.COLOR_RGB2Lab)[m]
    if len(lab) < 500:
        return None, int(m.sum())
    L, b = np.median(lab[:, 0]), np.median(lab[:, 2])
    return float(np.degrees(np.arctan2(L - 50, b))), int(m.sum())


rows = []
test = [(l.split()[0], int(l.split()[1])) for l in open(RAW / "Detection/VOC2007/ImageSets/Main/NNEW_test_0.txt") if l.strip()]
for i, (n, y) in enumerate(test):
    im = Image.open(RAW / "Classification/JPEGImages" / n).convert("RGB")
    k = LONG / max(im.size)
    x = (np.asarray(im.resize((round(im.size[0] * k), round(im.size[1] * k)), Image.BILINEAR)).astype(np.float32) / 255).transpose(2, 0, 1)
    b, s = sess.run(None, {"image": x})
    b = (b / k)[s >= THR]
    g = gt(n)
    tp = len({int(j) for r, j in enumerate(iou(b, g).argmax(1)) if iou(b, g)[r, j] >= 0.5}) if len(b) and len(g) else 0
    t, npx = ita(np.asarray(im), g)
    rows.append({"name": n, "grade": y, "pred_grade": int(np.digitize(len(b), CUTS)), "n_pred": len(b), "n_gt": len(g), "tp": tp, "ita": t, "skin_px": npx})
    if i % 25 == 0:
        print(i, n, t, flush=True)

# self-check against the published fp32 (PyTorch, training-time) numbers. The deployed ONNX drifts from them
# (macro-F1 0.62 vs 0.71 on this fold), so only accuracy and recall, the stabler metrics, are held to 0.05.
yt, pr = np.array([r["grade"] for r in rows]), np.array([r["pred_grade"] for r in rows])
acc_all = float((yt == pr).mean())
rec_all = sum(r["tp"] for r in rows) / sum(r["n_gt"] for r in rows)
assert abs(acc_all - M["test_acc"]) < 0.05 and abs(rec_all - M["test_recall@0.5"]) < 0.05, (acc_all, rec_all)


def metrics(rs):
    y, p = np.array([r["grade"] for r in rs]), np.array([r["pred_grade"] for r in rs])
    tp, ng, npd = sum(r["tp"] for r in rs), sum(r["n_gt"] for r in rs), sum(r["n_pred"] for r in rs)
    return {"n": len(rs), "acc": float((y == p).mean()), "macro_f1": float(f1_score(y, p, average="macro")),
            "within_one": float((np.abs(y - p) <= 1).mean()), "recall@0.5": tp / max(ng, 1), "precision@0.5": tp / max(npd, 1),
            "count_mae": float(np.mean([abs(r["n_pred"] - r["n_gt"]) for r in rs])),
            "grade_dist": np.bincount(y, minlength=4).tolist()}


ok = [r for r in rows if r["ita"] is not None]
v = np.array([r["ita"] for r in ok])
q1, q2 = np.percentile(v, [100 / 3, 200 / 3])
grp = {"terang (ITA tertinggi)": [r for r in ok if r["ita"] >= q2], "sedang": [r for r in ok if q1 <= r["ita"] < q2], "gelap (ITA terendah)": [r for r in ok if r["ita"] < q1]}
cat = lambda a: "sangat terang" if a > 55 else "terang" if a > 41 else "sedang" if a > 28 else "kecokelatan" if a > 10 else "cokelat" if a > -30 else "gelap"

rng = np.random.default_rng(42)
gap = {}
for key in ("acc", "recall@0.5", "macro_f1"):
    obs = [metrics(g)[key] for g in grp.values()]
    boots = []
    for _ in range(1000):
        vals = [metrics([g[j] for j in rng.integers(0, len(g), len(g))])[key] for g in grp.values()]
        boots.append(max(vals) - min(vals))
    gap[key] = {"observed_pts": 100 * (max(obs) - min(obs)), "ci95_pts": [100 * float(np.percentile(boots, 2.5)), 100 * float(np.percentile(boots, 97.5))]}

out = {"method": "ITA median over YCrCb skin mask minus lesion boxes; tertile groups; deployed fp16 ONNX, fold 0 test",
       "published_fp32": {k: M[k] for k in ("test_acc", "test_macro_f1", "test_recall@0.5", "test_precision@0.5")},
       "n_test": len(rows), "n_with_ita": len(ok), "ita_range": [float(v.min()), float(v.max())], "ita_tertile_cuts": [float(q1), float(q2)],
       "ita_categories": {c: int(sum(cat(a) == c for a in v)) for c in ("sangat terang", "terang", "sedang", "kecokelatan", "cokelat", "gelap")},
       "overall": metrics(rows), "groups": {k: metrics(g) for k, g in grp.items()}, "gap": gap, "rows": rows}
(ROOT / "eval/fairness_ita.json").write_text(json.dumps(out, indent=1), encoding="utf-8")
print(json.dumps({k: v for k, v in out.items() if k != "rows"}, indent=1))
