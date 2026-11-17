"""SkinMatch model B v2: skin type (dry/normal/oily) with leakage-free evaluation.

Findings behind v2 (see docs/progress.md):
- train/ has 2,756 files but only 1,112 unique source images (Roboflow 3-6x augmented copies).
- dima806's 65.3% is leaked: splits merged + oversampled before a random split, checkpoint picked on
  the test set, and training resumed from its own checkpoint. Its public weights have seen our test images.
- v1 fine-tunes overfit (train loss 0.33, val macro-F1 ~0.42). Images are web-scraped with black
  letterbox padding, ads and varied framing.

Experiments (all on the same deduplicated official split, selection on valid only):
  1. dima806 recipe retrained from google/vit-base-patch16-224-in21k (fair baseline).
  2. DINOv2 frozen features + logistic regression (linear probe), raw vs face-crop preprocessing.
  3. ConvNeXt-tiny fine-tune on face-crop images, lower LR.
Reports bootstrap 95% CI on test and 5-fold group CV for the probe.
"""
import glob, json, os, random, re, subprocess, time

import cv2

if not hasattr(cv2, "CascadeClassifier"):  # OpenCV 5 dropped Haar cascades; pipeline is built on 4.x
    subprocess.run(["pip", "install", "-q", "opencv-python-headless<5"], check=True)
    raise SystemExit("re-run: OpenCV downgraded")
import joblib
import numpy as np
import torch
import torchvision.transforms as T
from PIL import Image
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score
from sklearn.model_selection import GroupKFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from transformers import (AutoImageProcessor, AutoModel, AutoModelForImageClassification,
                          get_cosine_schedule_with_warmup)

SEED, OUT = 42, "/kaggle/working"
DEV = "cuda" if torch.cuda.is_available() else "cpu"
CLASSES = ["dry", "normal", "oily"]
LOGF = open(f"{OUT}/train_log.txt", "a", encoding="utf-8")


def log(*a):
    s = " ".join(str(x) for x in a)
    print(s, flush=True)
    LOGF.write(s + "\n")
    LOGF.flush()


def seed_all():
    random.seed(SEED); np.random.seed(SEED); torch.manual_seed(SEED); torch.cuda.manual_seed_all(SEED)


# ---------- preprocessing (copy this function into the backend unchanged) ----------
FACE = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")


def preprocess(img, face_crop=True):
    """Trim black letterbox borders, then crop the largest frontal face (x1.6) if one is found."""
    a = np.asarray(img.convert("RGB"))
    mask = a.max(2) > 15
    rows, cols = np.where(mask.any(1))[0], np.where(mask.any(0))[0]
    if len(rows) and len(cols) and (rows[-1] - rows[0]) * (cols[-1] - cols[0]) > 0.3 * mask.size:
        a = a[rows[0]:rows[-1] + 1, cols[0]:cols[-1] + 1]
    found = False
    if face_crop:
        g = cv2.cvtColor(a, cv2.COLOR_RGB2GRAY)
        faces = FACE.detectMultiScale(g, 1.1, 5, minSize=(max(40, min(g.shape) // 8),) * 2)
        if len(faces):
            x, y, w, h = max(faces, key=lambda f: f[2] * f[3])
            cx, cy, s = x + w / 2, y + h / 2, max(w, h) * 1.6 / 2
            x0, y0 = int(max(0, cx - s)), int(max(0, cy - s))
            x1, y1 = int(min(a.shape[1], cx + s)), int(min(a.shape[0], cy + s))
            a, found = a[y0:y1, x0:x1], True
    return Image.fromarray(a), found


# ---------- data ----------
def dhash(img, n=8):
    x = np.asarray(img.convert("L").resize((n + 1, n)), dtype=np.int16)
    return (x[:, 1:] > x[:, :-1]).flatten()


def source_id(path):
    return re.sub(r"\.rf\.[0-9a-f]+\.(jpg|jpeg|png)$", "", os.path.basename(path).lower())


def load():
    root = glob.glob("/kaggle/input/**/Oily-Dry-Skin-Types", recursive=True)[0]
    sp = {s: [(f, CLASSES.index(c)) for c in CLASSES for f in sorted(glob.glob(f"{root}/{s}/{c}/*"))
              if f.lower().endswith((".jpg", ".jpeg", ".png"))] for s in ["train", "valid", "test"]}
    raw = {s: len(v) for s, v in sp.items()}
    seen_src = {source_id(f) for f, _ in sp["train"]}
    seen_h = [dhash(Image.open(f)) for f, _ in sp["train"]]
    for s in ["valid", "test"]:
        keep = []
        for f, y in sp[s]:
            h = dhash(Image.open(f))
            if source_id(f) in seen_src or (np.stack(seen_h) != h).sum(1).min() <= 4:
                continue
            keep.append((f, y))
        sp[s] = keep
        seen_src |= {source_id(f) for f, _ in keep}
        seen_h += [dhash(Image.open(f)) for f, _ in keep]
    info = {"raw": raw, "clean": {s: len(v) for s, v in sp.items()},
            "unique_train_sources": len({source_id(f) for f, _ in sp["train"]}),
            "class_counts": {s: np.bincount([y for _, y in v], minlength=3).tolist() for s, v in sp.items()}}
    return sp, info


# ---------- metrics ----------
def scores(y, pred):
    return {"accuracy": float(accuracy_score(y, pred)), "macro_f1": float(f1_score(y, pred, average="macro")),
            "confusion_matrix": confusion_matrix(y, pred, labels=[0, 1, 2]).tolist()}


def bootstrap_ci(y, pred, n=2000):
    rng = np.random.default_rng(SEED)
    acc, f1 = [], []
    for _ in range(n):
        i = rng.integers(0, len(y), len(y))
        acc.append(accuracy_score(y[i], pred[i]))
        f1.append(f1_score(y[i], pred[i], average="macro"))
    return {"accuracy_95ci": np.percentile(acc, [2.5, 97.5]).round(4).tolist(),
            "macro_f1_95ci": np.percentile(f1, [2.5, 97.5]).round(4).tolist()}


# ---------- image datasets ----------
class DS(torch.utils.data.Dataset):
    def __init__(self, items, tf, face_crop):
        self.items, self.tf, self.face_crop = items, tf, face_crop
        self.cache = {}

    def __len__(self):
        return len(self.items)

    def __getitem__(self, i):
        f, y = self.items[i]
        if f not in self.cache:
            self.cache[f] = preprocess(Image.open(f), self.face_crop)[0]
        return self.tf(self.cache[f]), y


def make_loader(items, tf, face_crop, shuffle, bs=32, sampler=None):
    return torch.utils.data.DataLoader(DS(items, tf, face_crop), batch_size=bs, shuffle=shuffle and sampler is None,
                                       sampler=sampler, num_workers=0, pin_memory=DEV == "cuda")


@torch.no_grad()
def predict(model, loader):
    model.eval()
    ps, ys = [], []
    for x, y in loader:
        with torch.autocast(DEV, enabled=DEV == "cuda"):
            ps.append(model(pixel_values=x.to(DEV)).logits.float().softmax(-1).cpu())
        ys.append(y)
    return torch.cat(ps).numpy(), torch.cat(ys).numpy()


def finetune(name, sp, face_crop, lr, epochs, train_tf, oversample, patience, label_smoothing, wd, warmup_steps=None):
    seed_all()
    proc = AutoImageProcessor.from_pretrained(name)
    model = AutoModelForImageClassification.from_pretrained(
        name, num_labels=3, id2label=dict(enumerate(CLASSES)), label2id={c: i for i, c in enumerate(CLASSES)},
        ignore_mismatched_sizes=True).to(DEV)
    norm = T.Normalize(proc.image_mean, proc.image_std)
    ev_tf = T.Compose([T.Resize((224, 224)), T.ToTensor(), norm])
    ys = np.array([y for _, y in sp["train"]])
    sampler = None
    if oversample:  # dima806 used RandomOverSampler: equalise classes by sampling with replacement
        w = 1.0 / np.bincount(ys)[ys]
        sampler = torch.utils.data.WeightedRandomSampler(w, num_samples=int(np.bincount(ys).max() * 3), replacement=True)
    tr = make_loader(sp["train"], T.Compose(train_tf + [T.ToTensor(), norm]), face_crop, True,
                     bs=64 if oversample else 32, sampler=sampler)
    va = make_loader(sp["valid"], ev_tf, face_crop, False)
    opt = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=wd)
    steps = epochs * len(tr)
    sched = get_cosine_schedule_with_warmup(opt, warmup_steps if warmup_steps is not None else int(0.1 * steps), steps)
    lossf = torch.nn.CrossEntropyLoss(label_smoothing=label_smoothing)
    scaler = torch.cuda.amp.GradScaler(enabled=DEV == "cuda")
    best, best_state, bad = -1.0, None, 0
    for ep in range(epochs):
        model.train()
        t0, tot = time.time(), 0.0
        for x, y in tr:
            opt.zero_grad(set_to_none=True)
            with torch.autocast(DEV, enabled=DEV == "cuda"):
                loss = lossf(model(pixel_values=x.to(DEV)).logits.float(), y.to(DEV))
            scaler.scale(loss).backward(); scaler.step(opt); scaler.update(); sched.step()
            tot += loss.item()
        p, y = predict(model, va)
        f1 = f1_score(y, p.argmax(1), average="macro")
        log(f"  {name} crop={face_crop} ep{ep + 1}/{epochs} loss={tot / len(tr):.4f} val_F1={f1:.4f} ({time.time() - t0:.0f}s)")
        if f1 > best:
            best, bad = f1, 0
            best_state = {k: v.detach().cpu().clone() for k, v in model.state_dict().items()}
        else:
            bad += 1
            if bad >= patience:
                break
    model.load_state_dict(best_state)
    te = make_loader(sp["test"], ev_tf, face_crop, False)
    p, y = predict(model, te)
    return model, proc, best, p.argmax(1), y


# ---------- linear probe ----------
@torch.no_grad()
def features(name, items, face_crop):
    proc = AutoImageProcessor.from_pretrained(name)
    model = AutoModel.from_pretrained(name).to(DEV).eval()
    out = []
    for i in range(0, len(items), 32):
        imgs = [preprocess(Image.open(f), face_crop)[0] for f, _ in items[i:i + 32]]
        feats = 0
        for flip in (False, True):  # test-time augmentation: average with horizontal flip
            batch = [im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im for im in imgs]
            x = proc(images=batch, return_tensors="pt")["pixel_values"].to(DEV)
            with torch.autocast(DEV, enabled=DEV == "cuda"):
                h = model(pixel_values=x).last_hidden_state.float()
            feats = feats + torch.cat([h[:, 0], h[:, 1:].mean(1)], 1).cpu().numpy() / 2
        out.append(feats)
    del model
    torch.cuda.empty_cache()
    return np.concatenate(out)


def probe(F, sp):
    y = {s: np.array([l for _, l in sp[s]]) for s in sp}
    best = None
    for C in (0.003, 0.01, 0.03, 0.1, 0.3):
        clf = make_pipeline(StandardScaler(), LogisticRegression(C=C, max_iter=5000, class_weight="balanced"))
        clf.fit(F["train"], y["train"])
        vf1 = f1_score(y["valid"], clf.predict(F["valid"]), average="macro")
        if best is None or vf1 > best[0]:
            best = (vf1, C, clf)
    return best


def main():
    seed_all()
    log(f"device={DEV} torch={torch.__version__}")
    sp, info = load()
    face_rate = {s: float(np.mean([preprocess(Image.open(f))[1] for f, _ in sp[s]])) for s in sp}
    info["face_detected_rate"] = face_rate
    log("data:", json.dumps(info))
    yte = np.array([y for _, y in sp["test"]])
    R = {"data": info, "experiments": {}}

    def record(key, val_f1, pred, extra=None):
        r = {"val_macro_f1": float(val_f1), "test": scores(yte, pred), "test_bootstrap": bootstrap_ci(yte, pred)}
        r.update(extra or {})
        R["experiments"][key] = r
        log(f"RESULT {key}: val_F1={val_f1:.4f} test_acc={r['test']['accuracy']:.4f} test_F1={r['test']['macro_f1']:.4f}"
            f" CI_F1={r['test_bootstrap']['macro_f1_95ci']}")
        json.dump(R, open(f"{OUT}/metrics.json", "w"), indent=2)

    # 1. fair baseline: dima806 recipe retrained from in21k on our clean split (raw images)
    dima_tf = [T.Resize((224, 224)), T.RandomRotation(90), T.RandomAdjustSharpness(2), T.RandomHorizontalFlip(0.5)]
    _, _, vf1, pred, _ = finetune("google/vit-base-patch16-224-in21k", sp, False, 5e-7, 5, dima_tf, True, 99, 0.0, 0.02,
                                  warmup_steps=50)
    record("dima806_recipe_retrained", vf1, pred)

    # 2. DINOv2 linear probes
    probes = {}
    for name in ["facebook/dinov2-base", "facebook/dinov2-large"]:
        for crop in (False, True):
            F = {s: features(name, sp[s], crop) for s in sp}
            vf1, C, clf = probe(F, sp)
            key = f"probe_{name.split('/')[1]}_crop={crop}"
            record(key, vf1, clf.predict(F["test"]), {"C": C})
            probes[key] = (vf1, name, crop, C, clf, F)

    # 3. ConvNeXt fine-tune on face-crop images
    ft_tf = [T.RandomResizedCrop(224, scale=(0.6, 1.0)), T.RandomHorizontalFlip(), T.ColorJitter(0.2, 0.2, 0.1, 0.02)]
    cmodel, cproc, vf1, pred, _ = finetune("facebook/convnext-tiny-224", sp, True, 1e-5, 25, ft_tf, False, 8, 0.1, 0.05)
    record("finetune_convnext-tiny_crop=True", vf1, pred)

    # 5-fold group CV (by Roboflow source) on train+valid for the best probe: more stable than 117 test images
    bk = max(probes, key=lambda k: probes[k][0])
    _, name, crop, C, clf, F = probes[bk]
    X = np.concatenate([F["train"], F["valid"]])
    y = np.array([l for _, l in sp["train"] + sp["valid"]])
    groups = [source_id(f) for f, _ in sp["train"] + sp["valid"]]
    cv = []
    for tr, te in GroupKFold(5).split(X, y, groups):
        m = make_pipeline(StandardScaler(), LogisticRegression(C=C, max_iter=5000, class_weight="balanced")).fit(X[tr], y[tr])
        cv.append(f1_score(y[te], m.predict(X[te]), average="macro"))
    R["best_probe_group_cv_macro_f1"] = {"key": bk, "mean": float(np.mean(cv)), "std": float(np.std(cv))}
    log("group CV", bk, np.mean(cv), np.std(cv))

    # select on validation only, save artifacts
    sel = max(R["experiments"], key=lambda k: R["experiments"][k]["val_macro_f1"])
    R["selected"] = sel
    if sel.startswith("probe_"):
        joblib.dump({"backbone": probes[sel][1], "face_crop": probes[sel][2], "head": probes[sel][4], "classes": CLASSES},
                    f"{OUT}/model_b_probe.joblib")
    else:
        cmodel.save_pretrained(f"{OUT}/model_B"); cproc.save_pretrained(f"{OUT}/model_B")
    json.dump(R, open(f"{OUT}/metrics.json", "w"), indent=2)
    log("DONE selected", sel)


if __name__ == "__main__":
    main()
