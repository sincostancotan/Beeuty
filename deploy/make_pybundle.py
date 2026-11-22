"""Zip the rule engine for the in-browser Pyodide runtime -> frontend/public/py/skinmatch.zip (gitignored).
Layout mirrors the repo (backend/skinmatch, knowledge, data) because kb.py resolves ROOT from its own location.
Run from the repo root after training/build_products_db.py. api.py is excluded: FastAPI is not needed in the browser."""
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "frontend/public/py/skinmatch.zip"
OUT.parent.mkdir(parents=True, exist_ok=True)
files = [p for p in (ROOT / "backend/skinmatch").glob("*.py") if p.name != "api.py"]
files += [p for p in (ROOT / "knowledge").iterdir() if p.suffix in (".csv", ".txt")]
files += [ROOT / "data/products.json", ROOT / "data/norm_cache.json"]
with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for p in files:
        z.write(p, p.relative_to(ROOT).as_posix())
print(len(files), "files,", OUT.stat().st_size // 1024, "KB ->", OUT)
