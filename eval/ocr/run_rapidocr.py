"""Run PaddleOCR PP-OCRv4 (ONNX, via rapidocr_onnxruntime) on the labelled photos and store the text as lab variants,
so score_lab.py compares it with the Tesseract variants on the same photos and the same answer key.

usage: python eval/ocr/run_rapidocr.py [variant ...]   (photos in data/raw/labels/, answer key eval/ocr/labels.json)
Variants: R_pp_default (library defaults, Chinese recogniser), R_pp_1600 (detector input up to 1600 px on the long side),
R_en (English PP-OCRv3 recogniser), R_en_det (English detector + recogniser), R_en_1600 (English, 1600 px).
English models: SWHL/RapidOCR on Hugging Face, PP-OCRv3/en_PP-OCRv3_rec_infer.onnx and PP-OCRv4/en_PP-OCRv3_det_infer.onnx,
downloaded to eval/ocr/models/ (charset is embedded in the ONNX metadata).
R_en_det_prep: same as R_en_det but fed the app's preprocessing (frontend/lib/ocrprep.ts polarityScore + lightNormalise, long side
2400 px), so the engines are compared on equal input. Deskew is left out: the PP-OCR detector returns rotated boxes.
*_blk: lines are grouped into columns before reading (block_text), so two side-by-side paragraphs are not interleaved.
Lines are joined top-to-bottom, left-to-right, with spaces: INCI lists wrap across lines and commas carry the split.
"""
import json
import sys
import time
from pathlib import Path

import cv2
import numpy as np
from rapidocr_onnxruntime import RapidOCR

ROOT = Path(__file__).resolve().parents[2]
LAB = ROOT / "eval/ocr/lab"
PHOTOS = ROOT / "data/raw/labels"


def box_blur(g, r):
    return cv2.blur(g, (2 * r + 1, 2 * r + 1), borderType=cv2.BORDER_REPLICATE)


def prep(path, target=2400):
    """Python port of ocrprep.ts: polarityScore (flip light-on-dark print), lightNormalise (divide by local background, stretch 1..99%)."""
    g = cv2.imread(str(path), cv2.IMREAD_GRAYSCALE).astype(np.float32)
    k = min(3, target / max(g.shape))
    g = cv2.resize(g, None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC)
    dv = g - box_blur(g, max(4, round(max(g.shape) / 60)))
    dv = dv[np.abs(dv) > 10]
    if (dv ** 3).sum() / (np.abs(dv ** 3).sum() + 1e-6) > 0:
        g = 255 - g
    g = np.minimum(255, g / np.maximum(box_blur(g, round(max(g.shape) / 16)), 8) * 225)
    lo, hi = np.percentile(g, [1, 99])
    hi = max(hi, lo + 8)
    g = np.clip((g - lo) / (hi - lo) * 255, 0, 255).astype(np.uint8)
    return cv2.cvtColor(g, cv2.COLOR_GRAY2BGR)


def ordered_text(result):
    if not result:
        return ""
    boxes = []
    for box, text, _conf in result:
        ys = [p[1] for p in box]
        xs = [p[0] for p in box]
        boxes.append((sum(ys) / 4, min(xs), max(ys) - min(ys), text))
    boxes.sort()
    lines, cur, cur_y, cur_h = [], [], None, None
    for y, x, h, t in boxes:  # same line if vertical centres are within half a box height
        if cur and abs(y - cur_y) > 0.5 * max(h, cur_h):
            lines.append(" ".join(t for _, t in sorted(cur)))
            cur = []
        if not cur:
            cur_y, cur_h = y, h
        cur.append((x, t))
    if cur:
        lines.append(" ".join(t for _, t in sorted(cur)))
    return " ".join(lines)


def block_text(result):
    """Reading order for multi-column labels: a box joins the column whose last box overlaps it horizontally by >= 50% of the
    narrower width and ends within 1.5 line heights above it; columns are read whole, ordered by their top, then left edge."""
    if not result:
        return ""
    boxes = sorted(((min(p[1] for p in b), max(p[1] for p in b), min(p[0] for p in b), max(p[0] for p in b), t) for b, t, _ in result))
    cols = []
    for y0, y1, x0, x1, t in boxes:
        h = y1 - y0
        best = None
        for c in cols:
            _, ly1, lx0, lx1, _ = c[-1]
            ov = min(x1, lx1) - max(x0, lx0)
            if ov >= 0.5 * min(x1 - x0, lx1 - lx0) and -0.5 * h <= y0 - ly1 <= 1.5 * h and (best is None or ly1 > best[-1][1]):
                best = c
        (best.append if best is not None else lambda b: cols.append([b]))((y0, y1, x0, x1, t))
    cols.sort(key=lambda c: (round(c[0][0] / 50), c[0][2]))
    return " ".join(" ".join(b[4] for b in c) for c in cols)


assert block_text([([[0, 0], [10, 0], [10, 5], [0, 5]], "a1", 1), ([[20, 0], [30, 0], [30, 5], [20, 5]], "b1", 1),
                   ([[0, 6], [10, 6], [10, 11], [0, 11]], "a2", 1), ([[20, 6], [30, 6], [30, 11], [20, 11]], "b2", 1)]) == "a1 a2 b1 b2"


def main():
    en_rec = str(ROOT / "eval/ocr/models/PP-OCRv3/en_PP-OCRv3_rec_infer.onnx")
    en_det = str(ROOT / "eval/ocr/models/PP-OCRv4/en_PP-OCRv3_det_infer.onnx")
    configs = {
        "R_pp_default": {},
        "R_pp_1600": {"det_limit_side_len": 1600, "det_limit_type": "max"},
        "R_en": {"rec_model_path": en_rec},
        "R_en_det": {"rec_model_path": en_rec, "det_model_path": en_det},
        "R_en_1600": {"rec_model_path": en_rec, "det_limit_side_len": 1600, "det_limit_type": "max"},
        "R_en_det_prep": {"rec_model_path": en_rec, "det_model_path": en_det},
        "R_en_det_blk": {"rec_model_path": en_rec, "det_model_path": en_det},
        "R_en_det_prep_blk": {"rec_model_path": en_rec, "det_model_path": en_det},
    }
    engines = {k: RapidOCR(**configs[k]) for k in (sys.argv[1:] or configs)}
    times = {k: [] for k in engines}
    for lab in sorted(LAB.glob("img*.json")):
        photo = PHOTOS / f"{lab.stem}.jpeg"
        if not photo.exists():
            continue
        d = json.loads(lab.read_text(encoding="utf-8"))
        for name, eng in engines.items():
            t0 = time.time()
            res, _ = eng(prep(photo) if "_prep" in name else str(photo))
            times[name].append(time.time() - t0)
            d[name] = {"text": (block_text if name.endswith("_blk") else ordered_text)(res)}
        lab.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
        print(lab.stem, {k: round(v[-1], 1) for k, v in times.items()}, flush=True)
    print("mean seconds per photo (laptop CPU):", {k: round(sum(v) / len(v), 2) for k, v in times.items()})


if __name__ == "__main__":
    main()
