"""Build data/products.sqlite from the Kaggle 'Cosmetics datasets' CSV (1,472 Sephora products, license GPL-2).

Demo seed only: US market, USD prices, no halal flag. The DB is gitignored (data/ is); rebuild with this script.
Run: python training/build_products_db.py
"""
import sqlite3
import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "data/raw/cosmetics/cosmetics.csv"
OUT = ROOT / "data/products.sqlite"
TYPE = {"Cleanser": "cleanser", "Moisturizer": "moisturizer", "Sun protect": "sunscreen", "Treatment": "treatment"}


def main():
    df = pd.read_csv(SRC, encoding="utf-8-sig")
    df = df[df.Label.isin(TYPE)].dropna(subset=["Ingredients"])
    df = df[~df.Ingredients.str.contains("Visit the ", na=False)]  # rows without a real INCI list
    # Kaggle labels are noisy (toners under Cleanser, body sprays under Sun protect): drop names that are clearly another product form.
    df = df[~df.Name.str.contains(r"(?<![a-z])(?:toner|body|eyes?|spray|mask|kit|set|cc|tinted?|lip|hand|neck|mist|water|oil|balm|stick|powder)(?![a-z])", case=False, regex=True)]  # whole words only
    df = df[df.Ingredients.str.count(",") >= 3].drop_duplicates(["Brand", "Name"])
    OUT.unlink(missing_ok=True)
    con = sqlite3.connect(OUT)
    con.execute("CREATE TABLE products (id INTEGER PRIMARY KEY, type TEXT, brand TEXT, name TEXT, price_usd REAL, ingredients TEXT)")
    con.executemany(
        "INSERT INTO products (type, brand, name, price_usd, ingredients) VALUES (?,?,?,?,?)",
        [(TYPE[r.Label], r.Brand, r.Name, float(r.Price), r.Ingredients) for r in df.itertuples()],
    )
    con.commit()
    n = con.execute("SELECT type, COUNT(*) FROM products GROUP BY type").fetchall()
    assert sum(c for _, c in n) > 600, n  # self-check: cleaning must not wipe the data
    print(n)


if __name__ == "__main__":
    sys.exit(main())
