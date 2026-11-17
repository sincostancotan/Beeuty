"""SkinMatch image training (Kaggle Notebooks, GPU).

TASK = "B": skin type (dry/normal/oily) - Kaggle Oily, Dry and Normal Skin Types Dataset.
TASK = "C": acne severity 0-3 (Hayashi) - ACNE04 (Classification.tar from authors Google Drive).

Outputs in /kaggle/working: best model (save_pretrained), metrics.json, train_log.txt.
"""
import glob, json, os, random, re, time

import numpy as np
import torch
import torchvision.transforms as T
from PIL import Image
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score
from sklearn.model_selection import train_test_split
from transformers import AutoImageProcessor, AutoModelForImageClassification, get_cosine_schedule_with_warmup

TASK = os.environ.get("SKINMATCH_TASK", "C")
SEED = 42
OUT = "/kaggle/working"
DEV = "cuda" if torch.cuda.is_available() else "cpu"
BACKBONES = ["google/vit-base-patch16-224-in21k", "facebook/convnext-tiny-224"]
EPOCHS = 15 if TASK == "B" else 20
BATCH = 32
LOG = open(f"{OUT}/train_log.txt", "a", encoding="utf-8")
IMG_EXT = (".jpg", ".jpeg", ".png")


def log(*a):
    s = " ".join(str(x) for x in a)
    print(s, flush=True)
    LOG.write(s + "\n")
    LOG.flush()


def seed_all():
    random.seed(SEED)
    np.random.seed(SEED)
    torch.manual_seed(SEED)
    torch.cuda.manual_seed_all(SEED)


def dhash(path, n=8):
    a = np.asarray(Image.open(path).convert("L").resize((n + 1, n)), dtype=np.int16)
    return (a[:, 1:] > a[:, :-1]).flatten()


def near_dup_mask(ref_hashes, query_hashes, max_dist=4):
    """True for each query hash within max_dist bits of any ref hash."""
    if len(ref_hashes) == 0:
        return np.zeros(len(query_hashes), dtype=bool)
    ref = np.stack(ref_hashes)
    return np.array([(ref != q).sum(1).min() <= max_dist for q in query_hashes])


def load_b():
    root = glob.glob("/kaggle/input/**/Oily-Dry-Skin-Types", recursive=True)[0]
    classes = ["dry", "normal", "oily"]
    splits = {}
    for s in ["train", "valid", "test"]:
        splits[s] = [(f, classes.index(c)) for c in classes
                     for f in sorted(glob.glob(f"{root}/{s}/{c}/*")) if f.lower().endswith(IMG_EXT)]
    raw = {s: len(v) for s, v in splits.items()}
    # Roboflow export: drop valid/test images that are near-duplicates of train (leakage), and test vs valid.
    h = {s: [dhash(f) for f, _ in v] for s, v in splits.items()}
    keep_v = ~near_dup_mask(h["train"], h["valid"])
    keep_t = ~near_dup_mask(h["train"] + [x for x, k in zip(h["valid"], keep_v) if k], h["test"])
    splits["valid"] = [x for x, k in zip(splits["valid"], keep_v) if k]
    splits["test"] = [x for x, k in zip(splits["test"], keep_t) if k]
    info = {"raw_counts": raw, "after_dedup": {s: len(v) for s, v in splits.items()},
            "class_counts": {s: np.bincount([y for _, y in v], minlength=3).tolist() for s, v in splits.items()}}
    return splits, classes, info


def load_c():
    # Full ACNE04 from the authors' Google Drive (the HF mirror is only a ~400-image subset).
    import subprocess, tarfile
    subprocess.run(["pip", "install", "-q", "gdown"], check=True)
    import gdown
    tar = "/kaggle/temp/Classification.tar"
    os.makedirs("/kaggle/temp", exist_ok=True)
    gdown.download(id="1ysutxP3IHKhQA8brdwPlhwbduo-kYt1x", output=tar, quiet=False)
    root = "/kaggle/temp/acne04"
    tarfile.open(tar).extractall(root)
    classes = ["level0_mild", "level1_moderate", "level2_severe", "level3_very_severe"]
    imgs = {os.path.basename(f): f for f in glob.glob(f"{root}/**/*", recursive=True) if f.lower().endswith(IMG_EXT)}
    label = lambda n: int(re.match(r"levle(\d)_", n).group(1))
    log("tar files sample:", sorted(glob.glob(f"{root}/**/*.txt", recursive=True))[:12])
    tv = glob.glob(f"{root}/**/NNEW_trainval_0.txt", recursive=True)
    ts = glob.glob(f"{root}/**/NNEW_test_0.txt", recursive=True)
    if tv and ts:  # official fold-0 split from Wu et al. 2019; valid carved from trainval
        read = lambda p: [(imgs[l.split()[0]], int(l.split()[1])) for l in open(p) if l.strip() and l.split()[0] in imgs]
        trval, te = read(tv[0]), read(ts[0])
        tr, va = train_test_split(trval, test_size=0.15, stratify=[y for _, y in trval], random_state=SEED)
        splits = {"train": tr, "valid": va, "test": te}
        info = {"split": "official NNEW fold 0", "n_images": len(imgs),
                "class_counts": {s: np.bincount([y for _, y in v], minlength=4).tolist() for s, v in splits.items()}}
        return splits, classes, info
    items = sorted((f, label(n)) for n, f in imgs.items() if re.match(r"levle\d_", n))
    raw = len(items)
    # Drop exact/near duplicates before splitting so the same photo never lands in two splits.
    kept, hashes = [], []
    for f, y in items:
        hv = dhash(f)
        if hashes and (np.stack(hashes) != hv).sum(1).min() <= 2:
            continue
        kept.append((f, y))
        hashes.append(hv)
    ys = [y for _, y in kept]
    tr, rest = train_test_split(kept, test_size=0.3, stratify=ys, random_state=SEED)
    va, te = train_test_split(rest, test_size=0.5, stratify=[y for _, y in rest], random_state=SEED)
    splits = {"train": tr, "valid": va, "test": te}
    # ponytail: ACNE04 has no patient IDs, so images of the same person may still cross splits; state in report.
    info = {"raw_count": raw, "after_dedup": len(kept),
            "class_counts": {s: np.bincount([y for _, y in v], minlength=4).tolist() for s, v in splits.items()}}
    return splits, classes, info


class DS(torch.utils.data.Dataset):
    def __init__(self, items, tf):
        self.items, self.tf = items, tf

    def __len__(self):
        return len(self.items)

    def __getitem__(self, i):
        f, y = self.items[i]
        return self.tf(Image.open(f).convert("RGB")), y


def transforms(proc, train):
    norm = T.Normalize(proc.image_mean, proc.image_std)
    if train:
        return T.Compose([T.RandomResizedCrop(224, scale=(0.7, 1.0)), T.RandomHorizontalFlip(),
                          T.RandomRotation(10), T.ColorJitter(0.25, 0.25, 0.15, 0.03), T.ToTensor(), norm])
    return T.Compose([T.Resize((224, 224)), T.ToTensor(), norm])


@torch.no_grad()
def predict(model, loader):
    model.eval()
    ps, ys = [], []
    for x, y in loader:
        with torch.autocast(DEV, enabled=DEV == "cuda"):
            ps.append(model(pixel_values=x.to(DEV)).logits.float().softmax(-1).cpu())
        ys.append(y)
    return torch.cat(ps).numpy(), torch.cat(ys).numpy()


def scores(p, y, classes):
    pred = p.argmax(1)
    return {"accuracy": float(accuracy_score(y, pred)), "macro_f1": float(f1_score(y, pred, average="macro")),
            "confusion_matrix": confusion_matrix(y, pred, labels=list(range(len(classes)))).tolist(),
            "report": classification_report(y, pred, labels=list(range(len(classes))), target_names=classes,
                                            output_dict=True, zero_division=0)}


def loader(items, tf, shuffle):
    return torch.utils.data.DataLoader(DS(items, tf), batch_size=BATCH, shuffle=shuffle, num_workers=2,
                                       pin_memory=DEV == "cuda")


def train_one(name, splits, classes):
    seed_all()
    proc = AutoImageProcessor.from_pretrained(name)
    model = AutoModelForImageClassification.from_pretrained(
        name, num_labels=len(classes), id2label=dict(enumerate(classes)),
        label2id={c: i for i, c in enumerate(classes)}, ignore_mismatched_sizes=True).to(DEV)
    tr = loader(splits["train"], transforms(proc, True), True)
    va = loader(splits["valid"], transforms(proc, False), False)
    counts = np.bincount([y for _, y in splits["train"]], minlength=len(classes))
    weight = torch.tensor(counts.sum() / (len(classes) * np.maximum(counts, 1)), dtype=torch.float, device=DEV)
    lossf = torch.nn.CrossEntropyLoss(weight=weight, label_smoothing=0.1)
    opt = torch.optim.AdamW(model.parameters(), lr=3e-5, weight_decay=0.05)
    steps = EPOCHS * len(tr)
    sched = get_cosine_schedule_with_warmup(opt, int(0.1 * steps), steps)
    scaler = torch.cuda.amp.GradScaler(enabled=DEV == "cuda")
    best, best_state, patience = -1.0, None, 0
    for ep in range(EPOCHS):
        model.train()
        t0, tot = time.time(), 0.0
        for x, y in tr:
            opt.zero_grad(set_to_none=True)
            with torch.autocast(DEV, enabled=DEV == "cuda"):
                loss = lossf(model(pixel_values=x.to(DEV)).logits.float(), y.to(DEV))
            scaler.scale(loss).backward()
            scaler.step(opt)
            scaler.update()
            sched.step()
            tot += loss.item()
        p, y = predict(model, va)
        f1 = f1_score(y, p.argmax(1), average="macro")
        log(f"[{TASK}] {name} ep{ep + 1}/{EPOCHS} loss={tot / len(tr):.4f} val_macroF1={f1:.4f} ({time.time() - t0:.0f}s)")
        if f1 > best:
            best, patience = f1, 0
            best_state = {k: v.detach().cpu().clone() for k, v in model.state_dict().items()}
        else:
            patience += 1
            if patience >= 5:
                log("early stop")
                break
    model.load_state_dict(best_state)
    return model, proc, best


def baseline_dima806(splits, classes):
    """Re-run public baseline on OUR deduped test split (its label order may differ, so map by name)."""
    name = "dima806/skin_types_image_detection"
    proc = AutoImageProcessor.from_pretrained(name)
    model = AutoModelForImageClassification.from_pretrained(name).to(DEV)
    id2 = {i: l.lower() for i, l in model.config.id2label.items()}
    log("dima806 id2label:", id2)
    p, y = predict(model, loader(splits["test"], transforms(proc, False), False))
    order = [next(i for i, l in id2.items() if c in l) for c in classes]
    return scores(p[:, order], y, classes)


def main():
    seed_all()
    log(f"TASK={TASK} device={DEV} torch={torch.__version__}")
    splits, classes, info = (load_b if TASK == "B" else load_c)()
    log("data:", json.dumps(info))
    result = {"task": TASK, "seed": SEED, "data": info, "backbones": {}}
    if TASK == "B":
        try:
            result["baseline_dima806_test"] = baseline_dima806(splits, classes)
            log("baseline:", {k: result["baseline_dima806_test"][k] for k in ["accuracy", "macro_f1"]})
        except Exception as e:  # baseline must never kill training
            log("baseline failed:", repr(e))
    best_name, best_f1 = None, -1.0
    for name in BACKBONES:
        model, proc, vf1 = train_one(name, splits, classes)
        p, y = predict(model, loader(splits["test"], transforms(proc, False), False))
        sc = scores(p, y, classes)
        sc["val_macro_f1"] = float(vf1)
        result["backbones"][name] = sc
        log(f"TEST {name}: acc={sc['accuracy']:.4f} macroF1={sc['macro_f1']:.4f}")
        if vf1 > best_f1:  # select on validation, never on test
            best_name, best_f1 = name, vf1
            model.save_pretrained(f"{OUT}/model_{TASK}")
            proc.save_pretrained(f"{OUT}/model_{TASK}")
        del model
        torch.cuda.empty_cache()
        json.dump(result, open(f"{OUT}/metrics.json", "w"), indent=2)
    result["selected_backbone"] = best_name
    json.dump(result, open(f"{OUT}/metrics.json", "w"), indent=2)
    log("DONE selected:", best_name)


if __name__ == "__main__":
    main()
