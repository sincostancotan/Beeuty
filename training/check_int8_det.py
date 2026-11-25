"""fp32 vs int8 ONNX detector on N ACNE04 test images: lesion counts at the chosen score threshold. Usage: python training/check_int8_det.py N"""
import json, sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
N = int(sys.argv[1]) if len(sys.argv) > 1 else 30
M = json.loads((ROOT / "frontend/lib/acne_det_metrics.json").read_text())
LONG, THR = M["input_long"], M["score_threshold"]
fp, i8 = (ort.InferenceSession(str(ROOT / f"frontend/public/models/{n}")) for n in ("acne_det.onnx", "acne_det.fp16.onnx"))
test = [l.split()[0] for l in open(ROOT / "data/raw/acne04/Detection/VOC2007/ImageSets/Main/NNEW_test_0.txt") if l.strip()]
sel = [test[i] for i in np.random.default_rng(0).choice(len(test), N, replace=False)]
a, b = [], []
for n in sel:
    im = Image.open(ROOT / "data/raw/acne04/Classification/JPEGImages" / n).convert("RGB")
    k = LONG / max(im.size)
    x = (np.asarray(im.resize((round(im.size[0] * k), round(im.size[1] * k)))).astype(np.float32) / 255).transpose(2, 0, 1)
    a.append(int((fp.run(None, {"image": x})[1] >= THR).sum()))
    b.append(int((i8.run(None, {"image": x})[1] >= THR).sum()))
print("fp32 mean", np.mean(a), "int8 mean", np.mean(b), "corr", round(float(np.corrcoef(a, b)[0, 1]), 4), "MAE", float(np.abs(np.array(a) - b).mean()))
