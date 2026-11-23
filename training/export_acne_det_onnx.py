"""Export the acne lesion detector (Faster R-CNN MobileNetV3-FPN, one class) to ONNX for in-browser inference.

Usage: python training/export_acne_det_onnx.py [path/to/det_best.pt]   (no path = untrained head, only to test the export)
Output: frontend/public/models/acne_det.onnx (gitignored). Input: float32 [3,H,W] in 0..1, any H,W (long side ~1024).
Outputs: boxes [N,4] xyxy in input pixels, scores [N]. Verifies ONNX Runtime output against PyTorch on a real image.
"""
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
import torch
from PIL import Image
from torchvision.models.detection import fasterrcnn_mobilenet_v3_large_fpn
from torchvision.models.detection.faster_rcnn import FastRCNNPredictor

ROOT = Path(__file__).resolve().parents[1]
LONG = 1024
model = fasterrcnn_mobilenet_v3_large_fpn(weights=None, weights_backbone=None, min_size=LONG, max_size=LONG,
                                          box_detections_per_img=150, rpn_post_nms_top_n_test=500, box_score_thresh=0.05)
model.roi_heads.box_predictor = FastRCNNPredictor(model.roi_heads.box_predictor.cls_score.in_features, 2)
if len(sys.argv) > 1:
    model.load_state_dict(torch.load(sys.argv[1], map_location="cpu"))
model.eval()


class Wrap(torch.nn.Module):
    def __init__(self, m):
        super().__init__()
        self.m = m

    def forward(self, img):
        r = self.m([img])[0]
        return r["boxes"], r["scores"]


w = Wrap(model).eval()
sample = sorted((ROOT / "data/raw/acne04/Classification/JPEGImages").glob("*.jpg"))[5]
im = Image.open(sample)
im.draft("RGB", (LONG, LONG))
im = im.convert("RGB")
k = LONG / max(im.size)
im = im.resize((round(im.size[0] * k), round(im.size[1] * k)))
x = torch.from_numpy(np.asarray(im).copy()).permute(2, 0, 1).float() / 255
out = ROOT / "frontend/public/models/acne_det.onnx"
out.parent.mkdir(parents=True, exist_ok=True)
torch.onnx.export(w, (x,), str(out), input_names=["image"], output_names=["boxes", "scores"], opset_version=17, dynamo=False,
                  dynamic_axes={"image": {1: "h", 2: "w"}, "boxes": {0: "n"}, "scores": {0: "n"}})
print("exported", out.stat().st_size // 2**20, "MB")

with torch.no_grad():
    rb, rs = w(x)
sess = ort.InferenceSession(str(out))
ob, os_ = sess.run(None, {"image": x.numpy()})
print("torch dets", len(rs), "onnx dets", len(os_), "max score diff", float(np.abs(rs.numpy()[: len(os_)] - os_[: len(rs)]).max()) if len(rs) and len(os_) else "n/a")
# different image size must work too (dynamic axes)
x2 = torch.nn.functional.interpolate(x[None], size=(x.shape[1] - 100, x.shape[2] - 60))[0]
print("dynamic size ok:", [a.shape for a in sess.run(None, {"image": x2.numpy()})])
