"""Beeuty model B v3: skin type from face photo, trained on every public skin-type set we found.

Why v3: B2 (ConvNeXt-tiny, face crop) reached acc 0.487 / macro-F1 0.478 on the deduplicated
shakyadissanayake test split (n=117) and was not shipped (docs/keputusan.md A1). v3 asks whether
pooling 11 more public sets (Kaggle + Hugging Face, see SOURCES) helps, without fooling ourselves:

1. The B2 test split is rebuilt with B2's exact logic and frozen (test_i).
2. Every pool image within dHash <= 6 bits or DINOv2 cosine >= 0.95 of a test_i image is dropped,
   and the pool is deduplicated against itself the same way (the Kaggle copies overlap heavily).
3. Pool is split by group (source dataset family + Roboflow base name) into train/valid/test_pool.
4. Leave-one-source-out (LOSO): train on all other families, test on the held-out family.
5. Selection, temperature and the confidence threshold tau use valid only.

Variants: a = dry/normal/oily (comparable to B2), b = +combination (report only: test_i has no
combination class), c = oily vs not-oily (Youn et al. 2002: only oily vs dry differ by Sebumeter).

Pre-registered ship gates (written before any test number was seen), all must hold:
  a: test_i macro-F1 95% CI lower bound > 0.487
  c: test_i macro-F1 95% CI lower bound > 0.65
  both: LOSO median (macro-F1 - majority-class macro-F1) > 0
  both: at tau, test_i selective accuracy >= 0.70 with coverage >= 0.40
  deployable only: backbone <= ~60 MB in fp16 (dinov2-small probe or convnext-tiny fine-tune)
"""
import glob, json, os, random, re, shutil, subprocess, time, zipfile

import cv2

if not hasattr(cv2, "CascadeClassifier"):  # OpenCV 5 dropped Haar cascades; pipeline is built on 4.x
    subprocess.run(["pip", "install", "-q", "opencv-python-headless<5"], check=True)
    raise SystemExit("re-run: OpenCV downgraded")
import joblib
import numpy as np
import torch
import torchvision.transforms as T
from PIL import Image, ImageFile
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score
from sklearn.model_selection import GroupShuffleSplit
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from transformers import (AutoImageProcessor, AutoModel, AutoModelForImageClassification,
                          get_cosine_schedule_with_warmup)

ImageFile.LOAD_TRUNCATED_IMAGES = True
SEED, OUT, TMP = 42, "/kaggle/working", "/kaggle/temp"
DEV = "cuda" if torch.cuda.is_available() else "cpu"
ALL = ["dry", "normal", "oily", "combination"]
VARIANTS = {"a": ["dry", "normal", "oily"], "b": ALL, "c": ["not_oily", "oily"]}
GATE_F1 = {"a": 0.487, "c": 0.65}
CAP = 1500  # max images per (family, class) after dedup, keeps one family from dominating
LOGF = open(f"{OUT}/train_log.txt", "a", encoding="utf-8")

# Kaggle slug -> family (LOSO unit). Copies by the same uploader are one family: they overlap.
KAGGLE = {
    "oily-dry-and-normal-skin-types-dataset": "shakyadissanayake",
    "dataset-klasifikasi-kulit-wajah": "igecko",
    "14032025-1315-klasifikasikulitwajah7kelas": "igecko",
    "dataset-klasifikasi-wajah-face-after-cropping": "igecko",
    "dataset-klasifikasi-wajah-face-after-cropping-nius": "igecko",
    "klasifikasi-kulit-wajah-roboflow-ebn3-vers": "igecko",
    "dataset-skintype-capstone": "dilaaurafutri",
    "skin-type-combination-dry-normal-oily": "dilaaurafutri",
    "7-masalah-kulit-indonesia": "deayulianisabrina",
    "skin-classification-oily-dry-combination": "omkar5266",
    "normaldryoily-skin-type": "ritikasinghkatoch",
    "image-dataset-for-skindiseases-dry-oily-normalskin": "sd20co001",
}
# parmod0126/skin-type-dataset is empty on the Hub (no data files), so it is not listed.
HF = {"akage99/skin_type_classification": "akage99", "Prajantha/skintype2": "prajantha"}


def log(*a):
    s = " ".join(str(x) for x in a)
    print(s, flush=True)
    LOGF.write(s + "\n")
    LOGF.flush()


def seed_all():
    random.seed(SEED); np.random.seed(SEED); torch.manual_seed(SEED); torch.cuda.manual_seed_all(SEED)


# ---------- preprocessing (identical to B2) ----------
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


def dhash(img, n=8):
    x = np.asarray(img.convert("L").resize((n + 1, n)), dtype=np.int16)
    return (x[:, 1:] > x[:, :-1]).flatten()


def source_id(path):
    return re.sub(r"\.rf\.[0-9a-f]+\.(jpg|jpeg|png)$", "", os.path.basename(path).lower())


def label_of(path):
    """Class from the nearest folder that names exactly one skin type; None for acne, vitiligo, etc."""
    names = {"combination": {"combination", "kombinasi"}, "dry": {"dry", "kering"},
             "oily": {"oily", "berminyak"}, "normal": {"normal"}}
    for part in reversed(os.path.dirname(path).lower().split("/")):
        tok = set(re.sub(r"[^a-z]+", " ", part).split())
        hit = [c for c, words in names.items() if tok & words]
        if len(hit) == 1:
            return hit[0]
        if len(hit) > 1:  # e.g. "Oily-Dry-Skin-Types": a parent folder, not a class
            return None
    return None


IMG = (".jpg", ".jpeg", ".png", ".webp", ".bmp")


# ---------- data ----------
def b2_split():
    """B2's exact split and dedup of shakyadissanayake, so test_i is the same 117 images."""
    root = glob.glob("/kaggle/input/**/Oily-Dry-Skin-Types", recursive=True)[0]
    cls = VARIANTS["a"]
    sp = {s: [(f, c) for c in cls for f in sorted(glob.glob(f"{root}/{s}/{c}/*")) if f.lower().endswith(IMG[:3])]
          for s in ["train", "valid", "test"]}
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
    return root, sp


def find_slug(slug):
    hits = [p for p in glob.glob(f"/kaggle/input/**/{slug}", recursive=True) if os.path.isdir(p)]
    return hits[0] if hits else None


def hf_root(repo):
    from huggingface_hub import snapshot_download
    d = snapshot_download(repo, repo_type="dataset", local_dir=f"{TMP}/hf/{repo.replace('/', '__')}")
    for z in glob.glob(f"{d}/**/*.zip", recursive=True):
        with zipfile.ZipFile(z) as zf:
            zf.extractall(z[:-4])
        os.remove(z)
    return d


def collect():
    shaky_root, sp = b2_split()
    test_i = [{"f": f, "y": y, "fam": "shakyadissanayake"} for f, y in sp["test"]]
    test_files = {r["f"] for r in test_i}
    pool, counts = [], {}
    roots = {}
    for slug, fam in KAGGLE.items():
        r = find_slug(slug)
        if r is None:
            log(f"WARN missing kaggle input {slug}")
            continue
        roots[slug] = (r, fam)
    for repo, fam in HF.items():
        try:
            roots[repo] = (hf_root(repo), fam)
        except Exception as e:  # noqa: BLE001  a missing optional source must not kill the run
            log(f"WARN hf {repo} failed: {e}")
    for key, (r, fam) in roots.items():
        n = 0
        for f in glob.glob(f"{r}/**/*", recursive=True):
            if not f.lower().endswith(IMG) or f in test_files:
                continue
            y = label_of(os.path.relpath(f, r))
            if y is None:
                continue
            pool.append({"f": f, "y": y, "fam": fam})
            n += 1
        counts[key] = n
    log("raw pool per source:", json.dumps(counts))
    return test_i, pool, counts


def read_ok(f):
    try:
        im = Image.open(f)
        im.load()
        return im.convert("RGB")
    except Exception:  # noqa: BLE001
        return None


def cache_images(rows, tag):
    """Preprocess once (both crop modes) to small JPEGs; later passes read these."""
    os.makedirs(f"{TMP}/pp", exist_ok=True)
    keep = []
    for i, r in enumerate(rows):
        im = read_ok(r["f"])
        if im is None:
            continue
        r["h"] = dhash(im)
        for crop in (False, True):
            p, found = preprocess(im, crop)
            p.thumbnail((320, 320))
            out = f"{TMP}/pp/{tag}_{i}_{int(crop)}.jpg"
            p.save(out, quality=92)
            r[f"pp{int(crop)}"] = out
            if crop:
                r["face"] = found
        keep.append(r)
    return keep


# ---------- features ----------
@torch.no_grad()
def features(name, rows, crop):
    proc = AutoImageProcessor.from_pretrained(name)
    model = AutoModel.from_pretrained(name).to(DEV).eval()
    out = []
    for i in range(0, len(rows), 64):
        imgs = [Image.open(r[f"pp{int(crop)}"]).convert("RGB") for r in rows[i:i + 64]]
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


# ---------- dedup ----------
def dedup(test_i, pool, emb_t, emb_p):
    """Drop pool images near any test image, then drop each pool image near an earlier one
    (dHash <= 6 bits or cosine >= 0.95). Blockwise on GPU; hamming via two matmuls."""
    norm = torch.nn.functional.normalize
    Ht = torch.tensor(np.stack([r["h"] for r in test_i]), device=DEV, dtype=torch.float32)
    Hp = torch.tensor(np.stack([r["h"] for r in pool]), device=DEV, dtype=torch.float32)
    et = norm(torch.tensor(emb_t, device=DEV, dtype=torch.float32), dim=1)
    ep = norm(torch.tensor(emb_p, device=DEV, dtype=torch.float32), dim=1)

    def ham(a, b):
        return a @ (1 - b).T + (1 - a) @ b.T

    n = len(pool)
    near_test = torch.zeros(n, dtype=torch.bool, device=DEV)
    dup = torch.zeros(n, dtype=torch.bool, device=DEV)
    cols = torch.arange(n, device=DEV)
    for i in range(0, n, 1024):
        hb, eb = Hp[i:i + 1024], ep[i:i + 1024]
        near_test[i:i + 1024] = ((ham(hb, Ht) <= 6) | (eb @ et.T >= 0.95)).any(1)
        near = (ham(hb, Hp) <= 6) | (eb @ ep.T >= 0.95)
        rows = torch.arange(i, min(i + 1024, n), device=DEV)[:, None]
        dup[i:i + 1024] = (near & (cols[None] < rows)).any(1)
    keep_mask = (~near_test & ~dup).cpu().numpy()
    kept = np.where(keep_mask)[0]
    return [pool[i] for i in kept], kept, int(near_test.sum().item())


# ---------- labels, metrics ----------
def ylab(rows, v):
    cls = VARIANTS[v]
    if v == "c":  # combination is excluded: its T-zone is oily, its cheeks are not
        return np.array([-1 if r["y"] == "combination" else int(r["y"] == "oily") for r in rows])
    return np.array([cls.index(r["y"]) if r["y"] in cls else -1 for r in rows])


def scores(y, pred, k):
    return {"n": int(len(y)), "accuracy": float(accuracy_score(y, pred)),
            "macro_f1": float(f1_score(y, pred, average="macro", labels=list(range(k)))),
            "confusion_matrix": confusion_matrix(y, pred, labels=list(range(k))).tolist()}


def bootstrap_ci(y, pred, k, n=2000):
    rng = np.random.default_rng(SEED)
    acc, f1 = [], []
    for _ in range(n):
        i = rng.integers(0, len(y), len(y))
        acc.append(accuracy_score(y[i], pred[i]))
        f1.append(f1_score(y[i], pred[i], average="macro", labels=list(range(k))))
    return {"accuracy_95ci": np.percentile(acc, [2.5, 97.5]).round(4).tolist(),
            "macro_f1_95ci": np.percentile(f1, [2.5, 97.5]).round(4).tolist()}


def majority_f1(ytr, yte, k):
    return float(f1_score(yte, np.full(len(yte), np.bincount(ytr, minlength=k).argmax()), average="macro",
                          labels=list(range(k))))


def fit_temperature(logp, y):
    """Scalar T minimising NLL of softmax(logp / T) on validation."""
    lp = torch.tensor(logp, dtype=torch.float64)
    yt = torch.tensor(y)
    best = (1e9, 1.0)
    for t in np.exp(np.linspace(np.log(0.25), np.log(8), 80)):
        nll = torch.nn.functional.cross_entropy(lp / t, yt).item()
        best = min(best, (nll, float(t)))
    return best[1]


def calibrated(logp, t):
    z = logp / t
    z = z - z.max(1, keepdims=True)
    p = np.exp(z)
    return p / p.sum(1, keepdims=True)


def pick_tau(p, y, min_acc=0.70):
    """Lowest confidence threshold whose validation selective accuracy >= min_acc (max coverage)."""
    conf, ok = p.max(1), p.argmax(1) == y
    for tau in np.round(np.arange(0.34, 0.995, 0.01), 2):
        m = conf >= tau
        if m.sum() >= 10 and ok[m].mean() >= min_acc:
            return float(tau)
    return None


def selective(p, y, tau):
    if tau is None:
        return {"tau": None, "coverage": 0.0, "accuracy": None}
    m = p.max(1) >= tau
    return {"tau": tau, "coverage": float(m.mean()),
            "accuracy": float((p.argmax(1)[m] == y[m]).mean()) if m.any() else None}


# ---------- probe ----------
def fit_probe(X, y):
    return make_pipeline(StandardScaler(), LogisticRegression(C=0.03, max_iter=5000, class_weight="balanced")).fit(X, y)


def probe_select(Ftr, ytr, Fva, yva, k):
    best = None
    for C in (0.003, 0.01, 0.03, 0.1, 0.3):
        clf = make_pipeline(StandardScaler(), LogisticRegression(C=C, max_iter=5000, class_weight="balanced"))
        clf.fit(Ftr, ytr)
        vf1 = f1_score(yva, clf.predict(Fva), average="macro", labels=list(range(k)))
        if best is None or vf1 > best[0]:
            best = (vf1, C, clf)
    return best


# ---------- fine-tune ----------
class DS(torch.utils.data.Dataset):
    def __init__(self, rows, y, tf):
        self.rows, self.y, self.tf = rows, y, tf

    def __len__(self):
        return len(self.rows)

    def __getitem__(self, i):
        return self.tf(Image.open(self.rows[i]["pp1"]).convert("RGB")), int(self.y[i])


@torch.no_grad()
def predict_logp(model, loader):
    model.eval()
    out = []
    for x, _ in loader:
        with torch.autocast(DEV, enabled=DEV == "cuda"):
            out.append(model(pixel_values=x.to(DEV)).logits.float().log_softmax(-1).cpu())
    return torch.cat(out).numpy()


def finetune(rows_tr, ytr, rows_va, yva, k, labels, epochs=15, patience=4):
    seed_all()
    name = "facebook/convnext-tiny-224"
    proc = AutoImageProcessor.from_pretrained(name)
    model = AutoModelForImageClassification.from_pretrained(
        name, num_labels=k, id2label=dict(enumerate(labels)), label2id={c: i for i, c in enumerate(labels)},
        ignore_mismatched_sizes=True).to(DEV)
    norm = T.Normalize(proc.image_mean, proc.image_std)
    ev_tf = T.Compose([T.Resize((224, 224)), T.ToTensor(), norm])
    tr_tf = T.Compose([T.RandomResizedCrop(224, scale=(0.6, 1.0)), T.RandomHorizontalFlip(),
                       T.ColorJitter(0.2, 0.2, 0.1, 0.02), T.ToTensor(), norm])
    w = 1.0 / np.bincount(ytr, minlength=k)[ytr]
    sampler = torch.utils.data.WeightedRandomSampler(w, num_samples=len(ytr), replacement=True)
    tr = torch.utils.data.DataLoader(DS(rows_tr, ytr, tr_tf), batch_size=32, sampler=sampler, num_workers=2)
    va = torch.utils.data.DataLoader(DS(rows_va, yva, ev_tf), batch_size=64, num_workers=2)
    opt = torch.optim.AdamW(model.parameters(), lr=1e-5, weight_decay=0.05)
    steps = epochs * len(tr)
    sched = get_cosine_schedule_with_warmup(opt, int(0.1 * steps), steps)
    lossf = torch.nn.CrossEntropyLoss(label_smoothing=0.1)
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
        f1 = f1_score(yva, predict_logp(model, va).argmax(1), average="macro", labels=list(range(k)))
        log(f"  convnext ep{ep + 1}/{epochs} loss={tot / len(tr):.4f} val_F1={f1:.4f} ({time.time() - t0:.0f}s)")
        if f1 > best:
            best, bad = f1, 0
            best_state = {kk: v.detach().cpu().clone() for kk, v in model.state_dict().items()}
        else:
            bad += 1
            if bad >= patience:
                break
    model.load_state_dict(best_state)

    def logp_of(rows, y):
        return predict_logp(model, torch.utils.data.DataLoader(DS(rows, y, ev_tf), batch_size=64, num_workers=2))
    return model, proc, best, logp_of


# ---------- main ----------
def main():
    seed_all()
    log(f"device={DEV} torch={torch.__version__}")
    test_i, pool, raw_counts = collect()
    test_i = cache_images(test_i, "t")
    pool = cache_images(pool, "p")
    log(f"readable: test_i={len(test_i)} pool={len(pool)}")

    E_t = features("facebook/dinov2-base", test_i, True)
    E_p = features("facebook/dinov2-base", pool, True)
    pool, kept, n_near = dedup(test_i, pool, E_t, E_p)
    log(f"dedup: dropped {n_near} near test_i; pool after dedup={len(pool)}")

    rng = random.Random(SEED)
    by = {}
    for r in pool:
        by.setdefault((r["fam"], r["y"]), []).append(r)
    pool = []
    for key in sorted(by):
        rows = by[key]
        rng.shuffle(rows)
        pool += rows[:CAP]
    fam_counts = {}
    for r in pool:
        fam_counts.setdefault(r["fam"], {}).setdefault(r["y"], 0)
        fam_counts[r["fam"]][r["y"]] += 1
    log("pool per family/class after cap:", json.dumps(fam_counts))

    groups = [f"{r['fam']}|{source_id(r['f'])}" for r in pool]
    idx = np.arange(len(pool))
    tr_i, rest = next(GroupShuffleSplit(1, test_size=0.3, random_state=SEED).split(idx, groups=groups))
    va_rel, te_rel = next(GroupShuffleSplit(1, test_size=0.5, random_state=SEED).split(
        rest, groups=[groups[i] for i in rest]))
    split = {"train": [pool[i] for i in tr_i], "valid": [pool[i] for i in rest[va_rel]],
             "test_pool": [pool[i] for i in rest[te_rel]], "test_i": test_i}
    R = {"data": {"raw_per_source": raw_counts, "near_test_dropped": n_near, "pool_after_cap": fam_counts,
                  "split_sizes": {k: len(v) for k, v in split.items()},
                  "face_detected_rate": {k: float(np.mean([r["face"] for r in v])) for k, v in split.items()}},
         "gates_preregistered": {"a_f1_ci_low_gt": 0.487, "c_f1_ci_low_gt": 0.65, "loso_median_gain_gt": 0,
                                 "selective_acc_ge": 0.70, "selective_cov_ge": 0.40},
         "experiments": {}}
    log("data:", json.dumps(R["data"]))

    feats = {}
    for name, crop in [("facebook/dinov2-small", True), ("facebook/dinov2-small", False),
                       ("facebook/dinov2-base", True), ("facebook/dinov2-large", True)]:
        feats[(name, crop)] = {s: features(name, split[s], crop) for s in split}
    deployable = {("facebook/dinov2-small", True), ("facebook/dinov2-small", False)}

    def evaluate(key, v, logp, k, val_f1, extra):
        """logp: dict split -> log-probabilities. Calibrate + tau on valid, report on both tests."""
        y = {s: ylab(split[s], v) for s in split}
        m = {s: y[s] >= 0 for s in split}
        t = fit_temperature(logp["valid"][m["valid"]], y["valid"][m["valid"]])
        pv = calibrated(logp["valid"][m["valid"]], t)
        tau = pick_tau(pv, y["valid"][m["valid"]])
        r = {"variant": v, "val_macro_f1": float(val_f1), "temperature": t, **extra}
        for s in ("test_pool", "test_i"):
            if v == "b" and s == "test_i":
                continue
            yy, lp = y[s][m[s]], logp[s][m[s]]
            pred = lp.argmax(1)
            p = calibrated(lp, t)
            r[s] = {**scores(yy, pred, k), **bootstrap_ci(yy, pred, k), "selective": selective(p, yy, tau),
                    "majority_macro_f1": majority_f1(y["train"][m["train"]], yy, k)}
        R["experiments"][key] = r
        ti = r.get("test_i", {})
        log(f"RESULT {key}: val_F1={val_f1:.4f} pool_F1={r['test_pool']['macro_f1']:.4f}"
            + (f" test_i_F1={ti['macro_f1']:.4f} CI={ti['macro_f1_95ci']} sel={ti['selective']}" if ti else ""))
        json.dump(R, open(f"{OUT}/metrics.json", "w"), indent=2)
        return r

    best_models = {}
    for v in VARIANTS:
        k = len(VARIANTS[v])
        y = {s: ylab(split[s], v) for s in split}
        m = {s: y[s] >= 0 for s in split}
        for (name, crop), F in feats.items():
            vf1, C, clf = probe_select(F["train"][m["train"]], y["train"][m["train"]],
                                       F["valid"][m["valid"]], y["valid"][m["valid"]], k)
            logp = {s: np.log(np.clip(clf.predict_proba(F[s]), 1e-9, 1)) for s in split}
            key = f"{v}_probe_{name.split('/')[1]}_crop={crop}"
            evaluate(key, v, logp, k, vf1, {"C": C, "deployable": (name, crop) in deployable})
            if (name, crop) in deployable and (v not in best_models or vf1 > best_models[v][0]):
                best_models[v] = (vf1, key, {"kind": "probe", "backbone": name, "face_crop": crop, "head": clf,
                                             "classes": VARIANTS[v]})

        # LOSO with the best deployable probe features of this variant
        _, bkey, bm = best_models[v]
        Fall = np.concatenate([feats[(bm["backbone"], bm["face_crop"])][s] for s in ("train", "valid", "test_pool")])
        rows_all = split["train"] + split["valid"] + split["test_pool"]
        yall = ylab(rows_all, v)
        fams = np.array([r["fam"] for r in rows_all])
        loso = {}
        for fam in sorted(set(fams)):
            te = (fams == fam) & (yall >= 0)
            tr = (fams != fam) & (yall >= 0)
            if te.sum() < 20 or len(set(yall[te])) < 2 or len(set(yall[tr])) < k:
                continue
            clf = make_pipeline(StandardScaler(), LogisticRegression(C=bm["head"][-1].C, max_iter=5000,
                                                                     class_weight="balanced")).fit(Fall[tr], yall[tr])
            f1 = float(f1_score(yall[te], clf.predict(Fall[te]), average="macro", labels=list(range(k))))
            loso[fam] = {"n": int(te.sum()), "macro_f1": f1, "majority_macro_f1": majority_f1(yall[tr], yall[te], k)}
        gains = [d["macro_f1"] - d["majority_macro_f1"] for d in loso.values()]
        R[f"loso_{v}"] = {"probe": bkey, "per_family": loso, "median_gain": float(np.median(gains)) if gains else None}
        log(f"LOSO {v}: {json.dumps(R[f'loso_{v}'])}")

        if v in ("a", "c"):  # ConvNeXt fine-tune only for the shippable variants (time budget)
            tr_rows = [r for r, ok in zip(split["train"], m["train"]) if ok]
            va_rows = [r for r, ok in zip(split["valid"], m["valid"]) if ok]
            model, proc, vf1, logp_of = finetune(tr_rows, y["train"][m["train"]], va_rows, y["valid"][m["valid"]],
                                                 k, VARIANTS[v])
            logp = {s: logp_of(split[s], np.maximum(y[s], 0)) for s in split}
            key = f"{v}_finetune_convnext-tiny_crop=True"
            evaluate(key, v, logp, k, vf1, {"deployable": True})
            if vf1 > best_models[v][0]:
                d = f"{OUT}/model_B3_{v}"
                model.save_pretrained(d); proc.save_pretrained(d)
                best_models[v] = (vf1, key, {"kind": "convnext", "path": d, "classes": VARIANTS[v]})
            del model
            torch.cuda.empty_cache()

    # gates: on the deployable candidate chosen by validation only
    G = {}
    for v in ("a", "c"):
        _, key, art = best_models[v]
        ti = R["experiments"][key]["test_i"]
        sel = ti["selective"]
        checks = {"f1_ci_low": ti["macro_f1_95ci"][0] > GATE_F1[v],
                  "loso": (R[f"loso_{v}"]["median_gain"] or -1) > 0,
                  "selective": sel["accuracy"] is not None and sel["accuracy"] >= 0.70 and sel["coverage"] >= 0.40}
        G[v] = {"selected": key, "checks": checks, "pass": all(checks.values())}
        if art["kind"] == "probe":
            joblib.dump({**art, "temperature": R["experiments"][key]["temperature"], "tau": sel["tau"]},
                        f"{OUT}/model_b3_{v}_probe.joblib")
        else:
            json.dump({"temperature": R["experiments"][key]["temperature"], "tau": sel["tau"],
                       "classes": art["classes"]}, open(f"{art['path']}/beeuty_calibration.json", "w"))
    R["gates"] = G
    json.dump(R, open(f"{OUT}/metrics.json", "w"), indent=2)
    shutil.rmtree(f"{TMP}/pp", ignore_errors=True)
    log("DONE gates", json.dumps(G))


if __name__ == "__main__":
    main()
