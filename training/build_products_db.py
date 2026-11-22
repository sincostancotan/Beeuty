"""Build data/products.json from the Kaggle 'Cosmetics datasets' CSV (1,472 Sephora products, license GPL-2).

Demo seed only: US market, USD prices, no halal flag. The file is gitignored (data/ is); rebuild with this script.
Run: python training/build_products_db.py
"""
import json
import sys
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
from skinmatch import kb  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "data/raw/cosmetics/cosmetics.csv"
OUT = ROOT / "data/products.json"
TYPE = {"Cleanser": "cleanser", "Moisturizer": "moisturizer", "Sun protect": "sunscreen", "Treatment": "treatment"}


def main():
    df = pd.read_csv(SRC, encoding="utf-8-sig")
    df = df[df.Label.isin(TYPE)].dropna(subset=["Ingredients"])
    df = df[~df.Ingredients.str.contains("Visit the ", na=False)]  # rows without a real INCI list
    # Kaggle labels are noisy (toners under Cleanser, body sprays under Sun protect): drop names that are clearly another product form.
    df = df[~df.Name.str.contains(r"(?<![a-z])(?:toner|body|eyes?|spray|mask|kit|set|cc|tinted?|lip|hand|neck|mist|water|oil|balm|stick|powder)(?![a-z])", case=False, regex=True)]  # whole words only
    df = df[df.Ingredients.str.count(",") >= 3].drop_duplicates(["Brand", "Name"])
    rows = [{"type": TYPE[r.Label], "brand": r.Brand, "name": r.Name, "price_usd": float(r.Price), "ingredients": [i.strip() for i in r.Ingredients.split(",") if i.strip()]} for r in df.itertuples()]
    counts = {t: sum(r["type"] == t for r in rows) for t in TYPE.values()}
    assert len(rows) > 600, counts  # self-check: cleaning must not wipe the data
    OUT.write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    # Precompute normalisation for every catalogue token (native rapidfuzz) so the in-browser engine can skip fuzzy search.
    kb._norm_cache.cache_clear()
    (ROOT / "data/norm_cache.json").unlink(missing_ok=True)
    kb._norm_cache.cache_clear()
    kb._normalise.cache_clear()
    toks = sorted({i for r in rows for i in r["ingredients"]})
    (ROOT / "data/norm_cache.json").write_text(json.dumps({t: kb.normalise(t) for t in toks}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(counts, len(toks), "tokens cached ->", OUT)


if __name__ == "__main__":
    sys.exit(main())
