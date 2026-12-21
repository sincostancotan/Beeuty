"""How much does a bad selfie hurt the DEPLOYED acne detector, and where should the photo-quality gate cut?

Takes a seeded random subset of the ACNE04 fold-0 TEST split (clinical photos), degrades it in five ways a phone selfie can be degraded,
runs the deployed fp16 detector with the deployed score threshold and Hayashi count thresholds, and records, per image and condition,
the measured quality numbers the browser gate sees (sharpness = variance of the Laplacian at 192 px, mean brightness, left/right
brightness ratio, long side in pixels) next to the detector's count and grade. Nothing is fitted on the test labels: the gate rule below
was written before the first run.

Degradations (synthetic, so they are an approximation of a real phone, not a replacement for a local selfie test set):
  blur   Gaussian, sigma = 0.3/0.6/1.2/2 % of the long side        dark  gain 0.6/0.4/0.25/0.15 in linear light
  tilt   in-plane rotation 5/10/20/30 deg (sign alternates)          small downscale to 50/33/20 % then back up (a far-away face)
  side   one side lit, the other dimmed to 0.5/0.25 (window light)

Gate rule (pre-registered): a condition level is "reject" when grade accuracy falls >= 0.15 below the clean subset, "warn" when it falls
>= 0.07. n is small (120 images), so a level is judged on this drop AND on mean signed count error; both are printed.

usage: python training/eval_quality_gate.py   -> eval/quality_gate.json (+ table on stdout)
"""
import json
import time
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
M = json.loads((ROOT / "frontend/lib/acne_det_metrics.json").read_text())
LONG, THR, CT = M["input_long"], M["score_threshold"], M["count_thresholds"]
RAW = ROOT / "data/raw/acne04"
sess = ort.InferenceSession(str(ROOT / "frontend/public/models/acne_det.fp16.onnx"))
SEED, N = 42, 120


def read(p):
    return [(l.split()[0], int(l.split()[1])) for l in open(p) if l.strip()]


def gt_count(n):
    import re
    x = (RAW / "Detection/VOC2007/Annotations" / n.replace(".jpg", ".xml")).read_text(encoding="utf-8", errors="ignore")
    return len(re.findall(r"<name>fore</name>", x))


def quality(im):
    """Same numbers as frontend/lib/face.ts photoQuality (centre square at 192 px, Rec.709 luma, variance of the 4-neighbour Laplacian)."""
    w, h = im.size
    s = min(w, h)
    g = np.asarray(im.crop(((w - s) // 2, (h - s) // 2, (w + s) // 2, (h + s) // 2)).resize((192, 192), Image.BILINEAR)).astype(np.float32)
    g = 0.2126 * g[..., 0] + 0.7152 * g[..., 1] + 0.0722 * g[..., 2]
    lap = 4 * g[1:-1, 1:-1] - g[1:-1, :-2] - g[1:-1, 2:] - g[:-2, 1:-1] - g[2:, 1:-1]
    full = np.asarray(im).astype(np.float32)
    lum = 0.2126 * full[..., 0] + 0.7152 * full[..., 1] + 0.0722 * full[..., 2]
    half = lum.shape[1] // 2
    l, r = lum[:, :half].mean(), lum[:, half:].mean()
    return {"sharp": float(lap.var()), "mean": float(g.mean()), "side_ratio": float(min(l, r) / max(l, r, 1e-6)), "long": max(im.size)}


def detect(im):
    k = LONG / max(im.size)
    x = (np.asarray(im.resize((round(im.size[0] * k), round(im.size[1] * k)), Image.BILINEAR)).astype(np.float32) / 255).transpose(2, 0, 1)
    _, s = sess.run(None, {"image": x})
    return int((s >= THR).sum())


def lin(im, f):
    a = (np.asarray(im).astype(np.float32) / 255) ** 2.2
    return Image.fromarray((np.clip(f(a), 0, 1) ** (1 / 2.2) * 255).astype(np.uint8))


def make(im, kind, level, i):
    if kind == "clean":
        return im
    if kind == "blur":
        return im.filter(ImageFilter.GaussianBlur(level / 100 * max(im.size)))
    if kind == "dark":
        return lin(im, lambda a: a * level)
    if kind == "tilt":
        return im.rotate(level * (1 if i % 2 else -1), resample=Image.BILINEAR, fillcolor=tuple(int(v) for v in np.asarray(im).reshape(-1, 3).mean(0)))
    if kind == "small":
        return im.resize((max(8, round(im.size[0] * level)), max(8, round(im.size[1] * level))), Image.BILINEAR).resize(im.size, Image.BILINEAR)
    if kind == "side":
        ramp = np.linspace(1, level, im.size[0], dtype=np.float32)[None, :, None]
        return lin(im, lambda a: a * ramp)
    raise ValueError(kind)


CONDITIONS = [("clean", 0)] + [("blur", v) for v in (0.3, 0.6, 1.2, 2)] + [("dark", v) for v in (0.6, 0.4, 0.25, 0.15)] \
    + [("tilt", v) for v in (5, 10, 20, 30)] + [("small", v) for v in (0.5, 0.33, 0.2)] + [("side", v) for v in (0.5, 0.25)]


def main():
    test = read(RAW / "Detection/VOC2007/ImageSets/Main/NNEW_test_0.txt")
    rng = np.random.default_rng(SEED)
    items = [test[i] for i in sorted(rng.choice(len(test), N, replace=False))]
    rows = []
    t0 = time.time()
    for n, (name, y) in enumerate(items):
        im = Image.open(RAW / "Classification/JPEGImages" / name).convert("RGB")
        if max(im.size) > LONG:  # the detector resizes to LONG anyway; shrinking first is equivalent and keeps the run short
            im = im.resize((round(im.size[0] * LONG / max(im.size)), round(im.size[1] * LONG / max(im.size))), Image.LANCZOS)
        g = gt_count(name)
        for kind, level in CONDITIONS:
            d = make(im, kind, level, n)
            c = detect(d)
            q = quality(d)
            if kind == "small":
                q["long"] = round(q["long"] * level)  # the face really has this many pixels across; the upscale only restores the canvas size
            rows.append({"img": name, "kind": kind, "level": level, "gt": g, "label": y, "count": c, "grade": int(np.digitize(c, CT)), **q})
        print(f"{n + 1}/{N} {time.time() - t0:.0f}s", flush=True)
    out = ROOT / "eval/quality_gate.json"
    out.write_text(json.dumps({"n_images": N, "seed": SEED, "rows": rows}, indent=1), encoding="utf-8")
    summarise(rows)


def summarise(rows):
    base = [r for r in rows if r["kind"] == "clean"]
    a0 = np.mean([r["grade"] == r["label"] for r in base])
    print(f"\nclean: grade acc {a0:.3f}, count MAE {np.mean([abs(r['count'] - r['gt']) for r in base]):.2f}")
    print(f"{'condition':14}{'acc':>7}{'drop':>7}{'MAE':>7}{'bias':>7}{'sharp':>9}{'mean':>7}{'side':>6}{'long':>6}  verdict")
    for kind, level in CONDITIONS[1:]:
        rs = [r for r in rows if r["kind"] == kind and r["level"] == level]
        acc = np.mean([r["grade"] == r["label"] for r in rs])
        drop = a0 - acc
        v = "REJECT" if drop >= 0.15 else "warn" if drop >= 0.07 else "ok"
        print(f"{kind + ' ' + str(level):14}{acc:7.3f}{drop:7.3f}{np.mean([abs(r['count'] - r['gt']) for r in rs]):7.2f}"
              f"{np.mean([r['count'] - r['gt'] for r in rs]):7.2f}{np.median([r['sharp'] for r in rs]):9.1f}{np.median([r['mean'] for r in rs]):7.1f}"
              f"{np.median([r['side_ratio'] for r in rs]):6.2f}{int(np.median([r['long'] for r in rs])):6d}  {v}")


if __name__ == "__main__":
    main()
