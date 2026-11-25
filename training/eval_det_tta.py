"""Test-time augmentation for the lesion detector: does flip and/or 2x2 tiling raise grade accuracy on ACNE04 fold 0?

Usage: python training/eval_det_tta.py v1|v2 path/to/det_best.pt [n_val n_test]   (random subsets, seed 42; CPU needs ~35 s per image)
Score and grade thresholds are chosen on the validation split only; the test split is read once at the end.
Writes training/out_tta_<arch>.json. Merge = concatenate boxes from all passes, then NMS at IoU 0.5.
"""
import json, re, sys, time
from pathlib import Path

import numpy as np
import torch
from PIL import Image
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import train_test_split
from torchvision.models.detection import FasterRCNN, fasterrcnn_mobilenet_v3_large_fpn
from torchvision.models.detection.anchor_utils import AnchorGenerator
from torchvision.models.detection.backbone_utils import _mobilenet_extractor
from torchvision.models.detection.faster_rcnn import FastRCNNPredictor
from torchvision.models import mobilenet_v3_large
from torchvision.ops import MultiScaleRoIAlign, box_iou, nms
from torchvision.ops.misc import FrozenBatchNorm2d

ROOT = Path(__file__).resolve().parents[1]
ARCH, WEIGHTS = sys.argv[1], sys.argv[2]
NV, NT = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (None, None)
LONG = 1024 if ARCH == "v1" else 1280
SEED = 42
torch.set_num_threads(12)


def build(long_side):
    if ARCH == "v1":
        m = fasterrcnn_mobilenet_v3_large_fpn(weights=None, weights_backbone=None, min_size=long_side, max_size=long_side,
                                              box_detections_per_img=150, rpn_post_nms_top_n_test=500, box_score_thresh=0.05)
        m.roi_heads.box_predictor = FastRCNNPredictor(m.roi_heads.box_predictor.cls_score.in_features, 2)
        return m
    bb = mobilenet_v3_large(weights=None, norm_layer=FrozenBatchNorm2d)
    stages = [0] + [i for i, b in enumerate(bb.features) if getattr(b, "_is_cn", False)] + [len(bb.features) - 1]
    n = len(stages)
    backbone = _mobilenet_extractor(bb, True, 6, returned_layers=[n - 3, n - 2, n - 1])
    anchors = AnchorGenerator(sizes=((16, 24, 32), (32, 48, 64), (64, 96, 128), (128, 192, 256)), aspect_ratios=((0.75, 1.0, 1.33),) * 4)
    return FasterRCNN(backbone, num_classes=2, min_size=long_side, max_size=long_side, rpn_anchor_generator=anchors,
                      box_roi_pool=MultiScaleRoIAlign(["0", "1", "2"], 7, 2), box_detections_per_img=150,
                      rpn_pre_nms_top_n_test=1000, rpn_post_nms_top_n_test=500, box_score_thresh=0.05)


model = build(LONG)
model.load_state_dict(torch.load(WEIGHTS, map_location="cpu"))
model.eval()

RAW = ROOT / "data/raw/acne04"
IMG = {p.name: p for p in (RAW / "Classification/JPEGImages").glob("*.jpg")}
ANN, SETS = RAW / "Detection/VOC2007/Annotations", RAW / "Detection/VOC2007/ImageSets/Main"


def gt_boxes(name):
    x = (ANN / name.replace(".jpg", ".xml")).read_text(encoding="utf-8", errors="ignore")
    return np.array([list(map(float, b)) for b in re.findall(
        r"<name>fore</name>.*?<xmin>(\d+)</xmin>\s*<ymin>(\d+)</ymin>\s*<xmax>(\d+)</xmax>\s*<ymax>(\d+)</ymax>", x, re.S)], dtype=np.float32).reshape(-1, 4)


def read_set(p):
    return [(l.split()[0], int(l.split()[1])) for l in open(p) if l.strip()]


trval, test = read_set(SETS / "NNEW_trainval_0.txt"), read_set(SETS / "NNEW_test_0.txt")
_, val = train_test_split(trval, test_size=0.15, stratify=[y for _, y in trval], random_state=SEED)  # same split as the training kernels
if NV:
    r = np.random.default_rng(SEED)
    val = [val[i] for i in sorted(r.choice(len(val), NV, replace=False))]
    test = [test[i] for i in sorted(r.choice(len(test), NT, replace=False))]


@torch.no_grad()
def run(arr):
    r = model([torch.from_numpy(arr.copy()).permute(2, 0, 1).float().div(255)])[0]
    return r["boxes"], r["scores"]


def passes(name):
    """Raw detections of every pass, in coordinates of the image resized to long side LONG."""
    im = Image.open(IMG[name]).convert("RGB")
    k = LONG / max(im.size)
    a = np.asarray(im.resize((round(im.size[0] * k), round(im.size[1] * k)), Image.BILINEAR))
    H, W = a.shape[:2]
    out = {"base": run(a)}
    fb, fs = run(a[:, ::-1])
    out["flip"] = (torch.stack([W - fb[:, 2], fb[:, 1], W - fb[:, 0], fb[:, 3]], 1), fs)
    tb, ts = [], []
    ox, oy = round(W * 0.575), round(H * 0.575)  # 2x2 tiles of 57.5% -> 15% overlap
    for x0 in (0, W - ox):
        for y0 in (0, H - oy):
            b, s = run(a[y0:y0 + oy, x0:x0 + ox])
            keep = torch.ones(len(b), dtype=torch.bool)  # drop boxes cut by an inner tile edge: they are fragments of a lesion seen whole elsewhere
            for e, lim in ((b[:, 0], x0 > 0), (b[:, 1], y0 > 0)):
                if lim:
                    keep &= e > 3
            if x0 == 0:
                keep &= b[:, 2] < ox - 3
            if y0 == 0:
                keep &= b[:, 3] < oy - 3
            b = b[keep] + torch.tensor([x0, y0, x0, y0])
            tb.append(b)
            ts.append(s[keep])
    out["tiles"] = (torch.cat(tb), torch.cat(ts))
    return out, k


def merge(p, parts):
    b = torch.cat([p[x][0] for x in parts])
    s = torch.cat([p[x][1] for x in parts])
    keep = nms(b, s, 0.5)
    return b[keep], s[keep]


VARIANTS = {"base": ["base"], "flip": ["base", "flip"], "tiles": ["base", "tiles"], "flip+tiles": ["base", "flip", "tiles"]}


def collect(items):
    res = {}
    t0 = time.time()
    for i, (n, _) in enumerate(items):
        p, k = passes(n)
        res[n] = {v: merge(p, parts) for v, parts in VARIANTS.items()}
        res[n]["k"] = k
        if i % 20 == 0:
            print(f"{i}/{len(items)} {time.time() - t0:.0f}s", flush=True)
    return res


def counts(res, items, v, thr):
    return np.array([int((res[n][v][1] >= thr).sum()) for n, _ in items])


def recall_precision(res, items, v, thr):
    tp = fp = fn = 0
    for n, _ in items:
        b, s = res[n][v]
        b = b[s >= thr] / res[n]["k"]
        g = torch.from_numpy(gt_boxes(n))
        if len(b) and len(g):
            m = len(set(int(j) for i, j in enumerate(box_iou(b, g).argmax(1)) if box_iou(b, g)[i, j] >= 0.5))
        else:
            m = 0
        tp, fp, fn = tp + m, fp + len(b) - m, fn + len(g) - m
    return tp / max(tp + fn, 1), tp / max(tp + fp, 1)


def best_thresholds(c, y):
    best_s, best_t = -1, None
    for a in range(1, 15):
        for b in range(a + 1, 40):
            for cc in range(b + 1, 70):
                s = f1_score(y, np.digitize(c, (a + 0.5, b + 0.5, cc + 0.5)), average="macro")
                if s > best_s:
                    best_s, best_t = s, (a + 0.5, b + 0.5, cc + 0.5)
    return best_t, best_s


gt_n = lambda items: np.array([len(gt_boxes(n)) for n, _ in items])
yv, yt = np.array([l for _, l in val]), np.array([l for _, l in test])
rv, rt = collect(val), collect(test)
rng = np.random.default_rng(SEED)
report = {"arch": ARCH, "n_val": len(val), "n_test": len(test), "variants": {}}
for v in VARIANTS:
    thr = min(np.arange(0.2, 0.95, 0.05), key=lambda t: np.abs(counts(rv, val, v, t) - gt_n(val)).mean())  # chosen on validation
    th, vf1 = best_thresholds(counts(rv, val, v, thr), yv)
    ct = counts(rt, test, v, thr)
    pt = np.digitize(ct, th)
    rec, prec = recall_precision(rt, test, v, thr)
    boots = [f1_score(yt[i], pt[i], average="macro") for i in (rng.integers(0, len(test), len(test)) for _ in range(500))]
    # decision that gates treatment: moderate-or-worse (grade >= 1) vs mild
    gate_true, gate_pred = yt >= 1, pt >= 1
    report["variants"][v] = {
        "score_thr": float(thr), "count_thr": list(th), "val_macro_f1": vf1, "test_acc": float(accuracy_score(yt, pt)),
        "test_macro_f1": float(f1_score(yt, pt, average="macro")), "f1_ci95": [float(np.percentile(boots, 2.5)), float(np.percentile(boots, 97.5))],
        "test_count_mae": float(np.abs(ct - gt_n(test)).mean()), "test_count_corr": float(np.corrcoef(ct, gt_n(test))[0, 1]),
        "test_recall@0.5": rec, "test_precision@0.5": prec,
        "gate_moderate_plus_acc": float((gate_true == gate_pred).mean()),
        "gate_moderate_plus_recall": float((gate_pred & gate_true).sum() / max(gate_true.sum(), 1)),
    }
    print(v, json.dumps(report["variants"][v]), flush=True)
Path(ROOT / f"training/out_tta_{ARCH}.json").write_text(json.dumps(report, indent=1), encoding="utf-8")
