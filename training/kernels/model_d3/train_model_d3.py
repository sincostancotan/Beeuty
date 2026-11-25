"""Model D3 (v3: same architecture as D2, better training for selfie-like photos; D2 docstring follows)
Changes vs D2: (a) selfie-like augmentation: random zoom crops, blur, down/up-scale (phone compression), per-channel white balance, noise;
(b) EMA weights; (c) metrics also at IoU 0.3 (ACNE04 boxes are loose); (d) 26 epochs, up to 200 detections.

Model D2 (v2 of model D): acne LESION detector on ACNE04 (Detection annotations, 18,983 'fore' boxes), then lesion count -> Hayashi grade.

Why: model C (ViT) grades a whole photo and cannot say "no acne". Counting lesions gives 0 for clean skin, a visual
explanation (boxes), and is how the Hayashi grades are defined. Official NNEW fold-0 split (same as model C), validation
carved from trainval (15%, stratified, seed 42). Count thresholds and score threshold are chosen on validation only.
Detector: torchvision Faster R-CNN, MobileNetV3-Large backbone with FPN over strides 8/16/32 (+pool) and small-object anchors,
ImageNet-pretrained backbone (BSD licence). v1 (strides 16/32 only, COCO head) reached test mAP50 0.26 / grade macro-F1 0.705.
Outputs (/kaggle/working): det_best.pt, metrics.json, viz/*.jpg
"""
import glob
import json
import os
import random
import re
import subprocess
import sys
import tarfile
import time

import numpy as np
import torch
from PIL import Image, ImageDraw

SMOKE = bool(os.environ.get("SMOKE"))  # local CPU dry run on a handful of images to catch bugs before spending GPU time
SEED, LONG, EPOCHS, BS = 42, (512 if SMOKE else 1280), (2 if SMOKE else 26), 4
OUT = "smoke_out" if SMOKE else "/kaggle/working"
os.makedirs(OUT, exist_ok=True)
t0 = time.time()


def log(*a):
    print(f"[{time.time() - t0:6.0f}s]", *a, flush=True)


def seed_all(s):
    random.seed(s), np.random.seed(s), torch.manual_seed(s), torch.cuda.manual_seed_all(s)


seed_all(SEED)
subprocess.run([sys.executable, "-m", "pip", "install", "-q", "gdown"], check=True)
import gdown  # noqa: E402
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score  # noqa: E402
from sklearn.model_selection import train_test_split  # noqa: E402
from torchvision.ops import box_iou  # noqa: E402
from torch import nn  # noqa: E402
from torchvision.models import MobileNet_V3_Large_Weights, mobilenet_v3_large  # noqa: E402
from torchvision.models.detection import FasterRCNN  # noqa: E402
from torchvision.models.detection.anchor_utils import AnchorGenerator  # noqa: E402
from torchvision.models.detection.backbone_utils import _mobilenet_extractor  # noqa: E402
from torchvision.ops import MultiScaleRoIAlign  # noqa: E402
from torchvision.ops.misc import FrozenBatchNorm2d  # noqa: E402


def build_detector(long_side, pretrained=True):
    """Keep identical to training/export_acne_det_onnx.py."""
    bb = mobilenet_v3_large(weights=MobileNet_V3_Large_Weights.IMAGENET1K_V2 if pretrained else None, norm_layer=FrozenBatchNorm2d)
    stages = [0] + [i for i, b in enumerate(bb.features) if getattr(b, "_is_cn", False)] + [len(bb.features) - 1]
    n = len(stages)
    backbone = _mobilenet_extractor(bb, True, 6, returned_layers=[n - 3, n - 2, n - 1])  # strides 8, 16, 32 (+ max-pool level)
    anchors = AnchorGenerator(sizes=((16, 24, 32), (32, 48, 64), (64, 96, 128), (128, 192, 256)), aspect_ratios=((0.75, 1.0, 1.33),) * 4)
    return FasterRCNN(backbone, num_classes=2, min_size=long_side, max_size=long_side, rpn_anchor_generator=anchors,
                      box_roi_pool=MultiScaleRoIAlign(["0", "1", "2"], 7, 2), box_detections_per_img=200,
                      rpn_pre_nms_top_n_test=1000, rpn_post_nms_top_n_test=800, box_score_thresh=0.05)

# ---------- data ----------
T = "data/raw" if SMOKE else "/kaggle/temp"
os.makedirs(T, exist_ok=True)
for fid, name in ([] if SMOKE else [("1NqsL5mlI3iTsPmjvVX7y6GUileM7oL5v", "Detection.tar"), ("1ysutxP3IHKhQA8brdwPlhwbduo-kYt1x", "Classification.tar")]):
    gdown.download(id=fid, output=f"{T}/{name}", quiet=True)
    tarfile.open(f"{T}/{name}").extractall(f"{T}/acne04")
log("downloaded + extracted")
IMG = {os.path.basename(f): f for f in glob.glob(f"{T}/acne04/Classification/JPEGImages/*.jpg")}
ANN = f"{T}/acne04/Detection/VOC2007/Annotations"
SETS = f"{T}/acne04/Detection/VOC2007/ImageSets/Main"


def parse(name):
    x = open(f"{ANN}/{name.replace('.jpg', '.xml')}", encoding="utf-8", errors="ignore").read()
    W, H = int(re.search(r"<width>(\d+)", x).group(1)), int(re.search(r"<height>(\d+)", x).group(1))
    boxes = [tuple(map(float, b)) for b in re.findall(
        r"<name>fore</name>.*?<xmin>(\d+)</xmin>\s*<ymin>(\d+)</ymin>\s*<xmax>(\d+)</xmax>\s*<ymax>(\d+)</ymax>", x, re.S)]
    return W, H, boxes


def load(name):
    """Image resized to long side LONG (boxes scaled the same). 'xiaoxianyu' boxes are ignored (not acne lesions)."""
    W, H, boxes = parse(name)
    im = Image.open(IMG[name])
    im.draft("RGB", (LONG, LONG))
    im = im.convert("RGB")
    assert abs(im.size[0] / im.size[1] - W / H) < 0.01
    k = LONG / max(W, H)
    im = im.resize((round(W * k), round(H * k)), Image.BILINEAR)
    b = np.array(boxes, dtype=np.float32).reshape(-1, 4) * k
    return np.asarray(im), b


def read_set(p):
    return [(l.split()[0], int(l.split()[1])) for l in open(p) if l.strip()]


trval = read_set(f"{SETS}/NNEW_trainval_0.txt")
test = read_set(f"{SETS}/NNEW_test_0.txt")
train, val = train_test_split(trval, test_size=0.15, stratify=[y for _, y in trval], random_state=SEED)
if SMOKE:
    train, val, test = train[:8], val[:4], test[:4]
log("split", len(train), len(val), len(test))
cache = {n: load(n) for n, _ in train + val + test}
log("images cached")


class DS(torch.utils.data.Dataset):
    def __init__(self, items, aug):
        self.items, self.aug = items, aug

    def __len__(self):
        return len(self.items)

    def __getitem__(self, i):
        name, _ = self.items[i]
        a, b = cache[name]
        img = torch.from_numpy(a.copy()).permute(2, 0, 1).float() / 255
        b = torch.from_numpy(b.copy())
        if self.aug:
            if random.random() < 0.5:
                img = img.flip(-1)
                w = img.shape[-1]
                b = torch.stack([w - b[:, 2], b[:, 1], w - b[:, 0], b[:, 3]], 1) if len(b) else b
            if random.random() < 0.6:  # zoom crop: lesions look bigger, like a close selfie
                H, W = img.shape[-2:]
                s_ = random.uniform(0.55, 1.0)
                ch, cw = int(H * s_), int(W * s_)
                y0, x0 = random.randint(0, H - ch), random.randint(0, W - cw)
                img = img[:, y0:y0 + ch, x0:x0 + cw]
                if len(b):
                    c = torch.stack([(b[:, 0] + b[:, 2]) / 2, (b[:, 1] + b[:, 3]) / 2], 1)
                    keep = (c[:, 0] > x0) & (c[:, 0] < x0 + cw) & (c[:, 1] > y0) & (c[:, 1] < y0 + ch)
                    b = (b[keep] - torch.tensor([x0, y0, x0, y0])).clamp(min=0)
                    b[:, [0, 2]] = b[:, [0, 2]].clamp(max=cw)
                    b[:, [1, 3]] = b[:, [1, 3]].clamp(max=ch)
                    b = b[((b[:, 2] - b[:, 0]) > 4) & ((b[:, 3] - b[:, 1]) > 4)]
            if random.random() < 0.5:  # phone-like softness: down/up-scale (+ optional blur)
                H, W = img.shape[-2:]
                f_ = random.uniform(0.4, 0.8)
                small = torch.nn.functional.interpolate(img[None], scale_factor=f_, mode="bilinear", align_corners=False)
                img = torch.nn.functional.interpolate(small, size=(H, W), mode="bilinear", align_corners=False)[0]
                if random.random() < 0.4:
                    k = torch.tensor([1., 2., 1.]) / 4
                    k2 = (k[:, None] * k[None, :])[None, None].repeat(3, 1, 1, 1)
                    img = torch.nn.functional.conv2d(img[None], k2, padding=1, groups=3)[0]
            img = img * torch.tensor([random.uniform(0.9, 1.1) for _ in range(3)])[:, None, None]  # white balance
            img = (img * random.uniform(0.7, 1.3) + random.uniform(-0.1, 0.1)).clamp(0, 1)
            if random.random() < 0.3:
                img = (img + torch.randn_like(img) * random.uniform(0.005, 0.03)).clamp(0, 1)
        return img, {"boxes": b.reshape(-1, 4), "labels": torch.ones(len(b), dtype=torch.int64)}


collate = lambda batch: tuple(zip(*batch))
dl = torch.utils.data.DataLoader(DS(train, True), batch_size=BS, shuffle=True, collate_fn=collate, num_workers=0 if SMOKE else 2, drop_last=True)

# ---------- model ----------
dev = "cuda" if torch.cuda.is_available() else "cpu"
model = build_detector(LONG)
model.to(dev)
params = [p for p in model.parameters() if p.requires_grad]
opt = torch.optim.SGD(params, lr=0.005, momentum=0.9, weight_decay=5e-4)
total = EPOCHS * len(dl)
ema = torch.optim.swa_utils.AveragedModel(model, multi_avg_fn=torch.optim.swa_utils.get_ema_multi_avg_fn(0.998), use_buffers=True)  # EMA of weights
sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda s: min(1, (s + 1) / 500) * 0.5 * (1 + np.cos(np.pi * s / total)))


@torch.no_grad()
def predict(items, thr=0.05):
    net = ema.module
    net.eval()
    out = {}
    for i in range(0, len(items), 4):
        names = [n for n, _ in items[i:i + 4]]
        imgs = [torch.from_numpy(cache[n][0].copy()).permute(2, 0, 1).float().div(255).to(dev) for n in names]
        for n, r in zip(names, net(imgs)):
            out[n] = {k: v.cpu() for k, v in r.items()}
    return out


def ap50(pred, items, thr_iou=0.5):
    """VOC-style all-point AP at IoU 0.5 over the whole set (single class)."""
    dets, n_gt = [], 0
    for n, _ in items:
        g = torch.from_numpy(cache[n][1])
        n_gt += len(g)
        p, sc = pred[n]["boxes"], pred[n]["scores"]
        used = set()
        iou = box_iou(p, g) if len(p) and len(g) else None
        for i in sc.argsort(descending=True).tolist():
            ok = False
            if iou is not None:
                j = int(iou[i].argmax())
                if iou[i, j] >= thr_iou and j not in used:
                    used.add(j)
                    ok = True
            dets.append((float(sc[i]), ok))
    dets.sort(key=lambda d: -d[0])
    tp = np.cumsum([d[1] for d in dets])
    rec, prec = tp / max(n_gt, 1), tp / (np.arange(len(dets)) + 1)
    prec = np.maximum.accumulate(prec[::-1])[::-1]
    return float(np.sum(np.diff(np.concatenate([[0], rec])) * prec))


def map50(items):
    pred = predict(items)
    return ap50(pred, items), pred


best, best_ep = -1, -1
for ep in range(EPOCHS):
    model.train()
    tot = 0
    for imgs, tg in dl:
        imgs = [i.to(dev) for i in imgs]
        tg = [{k: v.to(dev) for k, v in t.items()} for t in tg]
        loss = sum(model(imgs, tg).values())  # fp32: v2 run 1 diverged to NaN from epoch 0 with AMP at lr 0.01
        if not torch.isfinite(loss):
            log("non-finite loss, batch skipped")
            opt.zero_grad()
            continue
        opt.zero_grad()
        loss.backward()
        torch.nn.utils.clip_grad_norm_(params, 10.0)
        opt.step()
        sched.step()
        ema.update_parameters(model)
        tot += float(loss)
    if ep % 2 == 1 or ep >= EPOCHS - 3:
        m, _ = map50(val)
        log(f"epoch {ep} loss {tot / len(dl):.3f} val mAP50 {m:.4f}")
        if m > best:
            best, best_ep = m, ep
            torch.save(ema.module.state_dict(), f"{OUT}/det_best.pt")
    else:
        log(f"epoch {ep} loss {tot / len(dl):.3f}")

# ---------- evaluation with the best checkpoint ----------
ema.module.load_state_dict(torch.load(f"{OUT}/det_best.pt"))
val_map, val_pred = map50(val)
test_map, test_pred = map50(test)
gt_count = lambda items: np.array([len(cache[n][1]) for n, _ in items])
y = lambda items: np.array([l for _, l in items])


def counts(pred, items, thr):
    return np.array([int((pred[n]["scores"] >= thr).sum()) for n, _ in items])


# score threshold: minimise count MAE on validation
thr = min(np.arange(0.2, 0.95, 0.05), key=lambda t: np.abs(counts(val_pred, val, t) - gt_count(val)).mean())
cv, ct = counts(val_pred, val, thr), counts(test_pred, test, thr)
grade = lambda c, th: np.digitize(c, th)  # th = (a, b, c): count <= a -> 0, ...


def best_thresholds(c, yy):
    best_s, best_t = -1, None
    for a in range(1, 15):
        for b in range(a + 1, 40):
            for cc in range(b + 1, 70):
                s = f1_score(yy, np.digitize(c, (a + 0.5, b + 0.5, cc + 0.5)), average="macro")
                if s > best_s:
                    best_s, best_t = s, (a + 0.5, b + 0.5, cc + 0.5)
    return best_t, best_s


th, val_f1 = best_thresholds(cv, y(val))
pt = np.digitize(ct, th)
rng = np.random.default_rng(SEED)
boots = [f1_score(y(test)[i], pt[i], average="macro") for i in (rng.integers(0, len(test), len(test)) for _ in range(1000))]
# precision / recall at IoU 0.5 and the chosen threshold
tp = fp = fn = 0
for n, _ in test:
    p = test_pred[n]["boxes"][test_pred[n]["scores"] >= thr]
    g = torch.from_numpy(cache[n][1])
    if len(p) and len(g):
        iou = box_iou(p, g)
        matched = set()
        for i in range(len(p)):
            j = int(iou[i].argmax())
            if iou[i, j] >= 0.5 and j not in matched:
                matched.add(j), None
        tp += len(matched)
        fp += len(p) - len(matched)
        fn += len(g) - len(matched)
    else:
        fp += len(p)
        fn += len(g)
metrics = {
    "split": "official NNEW fold 0; val carved from trainval (15%, seed 42)", "n": {"train": len(train), "val": len(val), "test": len(test)},
    "best_epoch": best_ep, "val_map50": val_map, "test_map50": test_map, "score_threshold": float(thr),
    "test_precision@0.5": tp / max(tp + fp, 1), "test_recall@0.5": tp / max(tp + fn, 1),
    "test_count_mae": float(np.abs(ct - gt_count(test)).mean()), "val_count_mae": float(np.abs(cv - gt_count(val)).mean()),
    "test_count_corr": float(np.corrcoef(ct, gt_count(test))[0, 1]),
    "count_thresholds": [float(t) for t in th], "val_macro_f1": val_f1,
    "test_acc": float(accuracy_score(y(test), pt)), "test_macro_f1": float(f1_score(y(test), pt, average="macro")),
    "test_macro_f1_ci95": [float(np.percentile(boots, 2.5)), float(np.percentile(boots, 97.5))],
    "test_within_one_grade": float((np.abs(pt - y(test)) <= 1).mean()),
    "test_per_class_f1": [float(v) for v in f1_score(y(test), pt, average=None)],
    "test_confusion": confusion_matrix(y(test), pt).tolist(),
    "test_map30": ap50(test_pred, test, 0.3), "baseline_model_c_vit": {"acc": 0.767, "macro_f1": 0.740}, "baseline_d_v1": {"test_map50": 0.259, "test_macro_f1": 0.705}, "baseline_d2": {"test_map50": 0.319, "test_macro_f1": 0.695},
}
json.dump(metrics, open(f"{OUT}/metrics.json", "w"), indent=1)
log(json.dumps(metrics, indent=1))

os.makedirs(f"{OUT}/viz", exist_ok=True)
for n, lv in test[:6]:
    im = Image.fromarray(cache[n][0]).convert("RGB")
    d = ImageDraw.Draw(im)
    for b in cache[n][1]:
        d.rectangle(list(b), outline=(0, 200, 0), width=2)
    for b, s in zip(test_pred[n]["boxes"], test_pred[n]["scores"]):
        if s >= thr:
            d.rectangle(b.tolist(), outline=(255, 0, 0), width=2)
    im.thumbnail((800, 800))
    im.save(f"{OUT}/viz/{n}")
log("done")
