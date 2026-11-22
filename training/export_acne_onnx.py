"""Export the acne ViT (HF: Sincostancotan/skinmatch-acne, private) to int8 ONNX for in-browser inference.

Writes frontend/public/models/acne.int8.onnx (gitignored). Checks the int8 model against the fp32 PyTorch model on face
photos (argmax agreement, mean probability gap). This measures quantisation damage only; it is NOT a re-evaluation on ACNE04.
Run: python training/export_acne_onnx.py
"""
import sys
from pathlib import Path

import numpy as np
import torch
from huggingface_hub import snapshot_download
from onnxruntime import InferenceSession
from onnxruntime.quantization import QuantType, quantize_dynamic
from PIL import Image
from transformers import ViTForImageClassification

ROOT = Path(__file__).resolve().parents[1]
SRC = Path(snapshot_download("Sincostancotan/skinmatch-acne", local_dir=ROOT / "models/model_c_hf"))
OUT = ROOT / "frontend/public/models"
OUT.mkdir(parents=True, exist_ok=True)
FP32, INT8 = ROOT / "models/model_c_hf/acne.fp32.onnx", OUT / "acne.int8.onnx"

model = ViTForImageClassification.from_pretrained(SRC).eval()
torch.onnx.export(model, torch.zeros(1, 3, 224, 224), str(FP32), input_names=["pixel_values"], output_names=["logits"],
                  opset_version=17, dynamo=False)
quantize_dynamic(str(FP32), str(INT8), weight_type=QuantType.QInt8)
print("fp32", FP32.stat().st_size // 2**20, "MB; int8", INT8.stat().st_size // 2**20, "MB")


def prep(path):  # same as the browser: whole image squashed to 224x224, mean=std=0.5
    a = np.asarray(Image.open(path).convert("RGB").resize((224, 224), Image.BILINEAR), dtype=np.float32) / 255
    return ((a - 0.5) / 0.5).transpose(2, 0, 1)[None]


imgs = sorted((ROOT / "data/raw/skintypes").rglob("*.jpg"))[::37][:40]
assert imgs, "no sample face photos found"
sess = InferenceSession(str(INT8))
agree, gap = 0, []
for p in imgs:
    x = prep(p)
    with torch.no_grad():
        ref = torch.softmax(model(torch.from_numpy(x)).logits, -1).numpy()[0]
    q = sess.run(None, {"pixel_values": x})[0][0]
    q = np.exp(q - q.max()) / np.exp(q - q.max()).sum()
    agree += ref.argmax() == q.argmax()
    gap.append(np.abs(ref - q).mean())
print(f"argmax agreement int8 vs fp32: {agree}/{len(imgs)}; mean |dp| = {np.mean(gap):.4f}")
sys.exit(0 if agree / len(imgs) >= 0.9 else 1)
