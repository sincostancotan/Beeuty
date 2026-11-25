"""Export the acne lesion detector (Faster R-CNN MobileNetV3-FPN, one class) to ONNX for in-browser inference.

Usage: python training/export_acne_det_onnx.py v1|v2 [path/to/det_best.pt]   (no path = untrained head, only to test the export)
v1 = torchvision mobilenet FPN (kernel model_d); v2 = strides 8/16/32 + small anchors (kernel model_d2, build_detector below).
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
ARCH = sys.argv[1]
if ARCH == "v1":
    LONG = 1024
    model = fasterrcnn_mobilenet_v3_large_fpn(weights=None, weights_backbone=None, min_size=LONG, max_size=LONG,
                                              box_detections_per_img=150, rpn_post_nms_top_n_test=500, box_score_thresh=0.05)
    model.roi_heads.box_predictor = FastRCNNPredictor(model.roi_heads.box_predictor.cls_score.in_features, 2)
else:
    from torchvision.models import mobilenet_v3_large
    from torchvision.models.detection import FasterRCNN
    from torchvision.models.detection.anchor_utils import AnchorGenerator
    from torchvision.models.detection.backbone_utils import _mobilenet_extractor
    from torchvision.ops import MultiScaleRoIAlign
    from torchvision.ops.misc import FrozenBatchNorm2d

    LONG = 1280  # identical to build_detector in training/kernels/model_d2/train_model_d2.py

    def build_detector(long_side):
        bb = mobilenet_v3_large(weights=None, norm_layer=FrozenBatchNorm2d)
        stages = [0] + [i for i, b in enumerate(bb.features) if getattr(b, "_is_cn", False)] + [len(bb.features) - 1]
        n = len(stages)
        backbone = _mobilenet_extractor(bb, True, 6, returned_layers=[n - 3, n - 2, n - 1])
        anchors = AnchorGenerator(sizes=((16, 24, 32), (32, 48, 64), (64, 96, 128), (128, 192, 256)), aspect_ratios=((0.75, 1.0, 1.33),) * 4)
        return FasterRCNN(backbone, num_classes=2, min_size=long_side, max_size=long_side, rpn_anchor_generator=anchors,
                          box_roi_pool=MultiScaleRoIAlign(["0", "1", "2"], 7, 2), box_detections_per_img=150,
                          rpn_pre_nms_top_n_test=1000, rpn_post_nms_top_n_test=500, box_score_thresh=0.05)

    model = build_detector(LONG)
if len(sys.argv) > 2:
    model.load_state_dict(torch.load(sys.argv[2], map_location="cpu"))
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

# Browser build: weights stored as fp16 (half the size), cast to fp32 at load so all arithmetic stays fp32.
# int8 dynamic quantisation was tried first and cost accuracy on v3 (grade F1 0.71 -> 0.65), see docs/keputusan.md H4.
import onnx
from onnx import TensorProto, helper, numpy_helper

m = onnx.load(str(out))
nodes, keep = [], []
for t in m.graph.initializer:
    if t.data_type == TensorProto.FLOAT and int(np.prod(t.dims)) >= 1024:
        w16 = numpy_helper.from_array(numpy_helper.to_array(t).astype(np.float16), t.name + "_fp16")
        keep.append(w16)
        nodes.append(helper.make_node("Cast", [w16.name], [t.name], to=TensorProto.FLOAT, name=t.name + "_cast"))
    else:
        keep.append(t)
del m.graph.initializer[:]
m.graph.initializer.extend(keep)
for i, n in enumerate(nodes):
    m.graph.node.insert(i, n)
q = ROOT / "frontend/public/models/acne_det.fp16.onnx"
onnx.save(m, str(q))
print("fp16-weights", q.stat().st_size // 2**20, "MB")
