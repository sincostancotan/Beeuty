"""Download the two runtime files that are not in Git, so a fresh clone runs without retraining or the raw datasets.
Run from anywhere: python deploy/fetch_assets.py"""
import io
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://beeuty.web.app"
MODEL, ENGINE = "models/acne_det.fp16.onnx", "py/beeuty.zip"

for name in (MODEL, ENGINE):
    out = ROOT / "frontend/public" / name
    if not out.exists():
        out.parent.mkdir(parents=True, exist_ok=True)
        print("downloading", name)
        data = urllib.request.urlopen(f"{SITE}/{name}", timeout=300).read()
        if name == ENGINE:  # the host answers unknown paths with HTML, so check before saving
            assert zipfile.is_zipfile(io.BytesIO(data)), "beeuty.zip is not a zip file"
        else:
            assert len(data) > 30_000_000, "acne model is incomplete"
        out.write_bytes(data)
    print("ready:", out.relative_to(ROOT))

catalogue = ROOT / "data/products.json"  # used by the Python tests and the optional API
if not catalogue.exists():
    with zipfile.ZipFile(ROOT / "frontend/public" / ENGINE) as z:
        catalogue.write_bytes(z.read("data/products.json"))
print("ready:", catalogue.relative_to(ROOT))
