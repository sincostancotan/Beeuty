"""Build knowledge/inci_vocab.txt: INCI names used to recognise and spell-correct ingredients.

Sources: Kaggle 'Skincare Products Clean' (CosIng-normalised, licence unknown) and the Sephora 'Cosmetics datasets' (GPL-2).
Only ingredient *names* are kept (factual nomenclature, no product data). Sephora tokens must appear in >= 3 products,
which drops typos and one-off marketing text. The file is committed so the API and the in-browser engine need no raw data.
Run: python training/build_vocab.py
"""
import csv
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
from skinmatch.kb import norm  # noqa: E402


def split_tokens(text):
    out = []
    for t in str(text).split(","):
        if "(" in t:  # "Parfum (Fragrance)" -> both names
            out += [p for p in re.split(r"[()]", t) if p.strip()]
        else:
            out.append(t)
    return [norm(t) for t in out]


def ok(t):
    return 2 < len(t) <= 60 and re.search(r"[a-z]", t) and not re.search(r"https?:|visit|\.com|may contain|^\W", t)


def main():
    vocab = set()
    p = ROOT / "data/raw/skincare_clean/skincare_products_clean.csv"
    for r in csv.DictReader(open(p, encoding="utf-8")):
        vocab |= {t for t in split_tokens(re.sub(r"[\[\]']", "", r.get("clean_ingreds", ""))) if ok(t)}
    cnt = Counter()
    for r in csv.DictReader(open(ROOT / "data/raw/cosmetics/cosmetics.csv", encoding="utf-8-sig")):
        cnt.update({t for t in split_tokens(r["Ingredients"]) if ok(t)})
    vocab |= {t for t, c in cnt.items() if c >= 3}
    for must in ("water", "glycerin", "niacinamide", "retinol", "parfum", "salicylic acid", "zinc oxide"):
        assert must in vocab, must  # self-check: common names survived
    out = ROOT / "knowledge/inci_vocab.txt"
    out.write_text("\n".join(sorted(vocab)) + "\n", encoding="utf-8")
    print(len(vocab), "names ->", out)


if __name__ == "__main__":
    main()
