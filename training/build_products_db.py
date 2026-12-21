"""Build data/products.json (catalogue) and data/norm_cache.json.

Sources (raw files under data/raw/, gitignored; provenance in each folder's SOURCE.md, made by import_sources.py):
- Sephora 'Cosmetics datasets' (Kaggle, GPL-2): 620 US products with INCI, USD.
- rama87 Sociolla sample (Kaggle, CC0): 91 Indonesian products with INCI, IDR, BPOM number, claims.
- ibrahimhafizhan Sociolla catalogue (Kaggle, research use): skincare rows, IDR, no INCI -> browse only.
- muhammadrefki dataset_skic (Kaggle, license unknown): no INCI, no price -> browse only.
- Female Daily reviews (syarahsyafitri GitHub, hafidahmusthaanah Kaggle) and Sociolla COSRX reviews:
  aggregated per product and reviewer skin type (n, share recommending, mean rating). Review text and
  usernames are never written out (Female Daily terms forbid republishing content).
- israhabibi BPOM registry (Kaggle, third-party scrape of cekbpom): only flags whether a BPOM number appears.

Products without an INCI list carry has_inci=False: the rule engine never gives them a verdict.
Run: python training/import_sources.py && python training/build_products_db.py
"""
import glob
import json
import re
import sys
from pathlib import Path

import pandas as pd
from rapidfuzz import fuzz

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
from beeuty import kb  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data/raw"
OUT = ROOT / "data/products.json"
SEPHORA = {"Cleanser": "cleanser", "Moisturizer": "moisturizer", "Sun protect": "sunscreen", "Treatment": "treatment"}
SOCIOLLA_TYPE = {"facial wash": "cleanser", "toner": "toner", "serum": "treatment"}
CATALOG_TYPE = {  # Sociolla default_category -> step type (skincare rows only)
    **dict.fromkeys(["Face Wash", "Cleansing Gel", "Cleansing Balm", "Cleansing Oil", "Micellar Water", "Cleansing Cream",
                     "Cleansing Bar", "Makeup Remover", "Cleansing Wipes"], "cleanser"),
    **dict.fromkeys(["Toner", "Face Mist", "Essence"], "toner"),
    **dict.fromkeys(["Face Cream & Lotion", "Face Gel", "Sleeping Mask"], "moisturizer"),
    "Sunscreen": "sunscreen",
    **dict.fromkeys(["Face Serum", "Ampoule", "Booster", "Acne Treatment / Sealing gel / Cream", "Peeling",
                     "Scrub & Exfoliator", "Face Oil", "Eye Cream", "Eye Serum"], "treatment"),
    **dict.fromkeys(["Sheet Mask", "Wash off Mask", "Clay Mask", "Peel Off Mask", "Eye Mask", "Nose Pack"], "mask"),
}
SKIC_TYPE = {"Cleanser": "cleanser", "Toner": "toner", "Moisturizer": "moisturizer", "Cream": "moisturizer",
             "Gel": "moisturizer", "Sunscreen": "sunscreen", "Serum": "treatment", "Essence": "treatment"}
SKIN = {"oily": "oily", "berminyak": "oily", "dry": "dry", "kering": "dry", "normal": "normal",
        "combination": "combination", "kombinasi": "combination"}
FD_MIN_N = 5  # per skin type; smaller groups are dropped, the UI shows only n >= 10


def bkey(brand):
    """Brand join key: 'L'Oreal Paris', '125_loreal-paris' and 'LOREAL PARIS' all -> 'lorealparis'."""
    return re.sub(r"[^a-z0-9]", "", re.sub(r"^\d+_", "", str(brand).lower()))


def same_name(a, b):
    """Fuzzy product-name match inside one brand. Guards: the length ratio stops 'Toner' matching 'Glow Toner',
    token_sort stops a subset ('Facial Moisturiser' vs 'Sensitive Facial Moisturiser'), and numbers must agree
    (SPF 33 is not SPF 30)."""
    a, b = str(a).lower(), str(b).lower()
    ta, tb = a.split(), b.split()
    if not ta or not tb or min(len(ta), len(tb)) / max(len(ta), len(tb)) < 0.5:
        return False
    na, nb = set(re.findall(r"\d+", a)), set(re.findall(r"\d+", b))
    if na and nb and na != nb:
        return False
    return fuzz.token_set_ratio(a, b) >= 90 and fuzz.token_sort_ratio(a, b) >= 80


def sephora():
    df = pd.read_csv(RAW / "cosmetics/cosmetics.csv", encoding="utf-8-sig")
    df = df[df.Label.isin(SEPHORA)].dropna(subset=["Ingredients"])
    df = df[~df.Ingredients.str.contains("Visit the ", na=False)]  # rows without a real INCI list
    # Kaggle labels are noisy (toners under Cleanser, body sprays under Sun protect): drop names that are clearly another product form.
    df = df[~df.Name.str.contains(r"(?<![a-z])(?:toner|body|eyes?|spray|mask|kit|set|cc|tinted?|lip|hand|neck|mist|water|oil|balm|stick|powder)(?![a-z])", case=False, regex=True)]  # whole words only
    df = df[df.Ingredients.str.count(",") >= 3].drop_duplicates(["Brand", "Name"])
    return [{"type": SEPHORA[r.Label], "brand": r.Brand, "name": r.Name, "market": "US", "price": float(r.Price),
             "currency": "USD", "ingredients": [i.strip() for i in r.Ingredients.split(",") if i.strip()],
             "source": "kaggle-sephora", "has_inci": True} for r in df.itertuples()]


def sociolla(registry):
    df = pd.read_csv(RAW / "sociolla/products.csv")
    claim = pd.read_csv(RAW / "sociolla/claim_category.csv")
    cmap = {str(k).strip().lower(): v for k, v in zip(claim.description_product, claim.claim_category)}
    rows = []
    for r in df.drop_duplicates(["brand", "product_name"]).itertuples():
        claims = sorted({cmap[c.strip().lower()] for c in str(r.description_product).split(",") if c.strip().lower() in cmap})
        bpom = r.bpom_id.strip() if isinstance(r.bpom_id, str) and r.bpom_id.strip() else None
        rows.append({"type": SOCIOLLA_TYPE[r.product_type.strip().lower()], "brand": r.brand, "name": r.product_name,
                     "market": "ID", "price": float(r.discount_price or r.normal_price), "currency": "IDR",
                     "ingredients": kb.split_inci(r.ingredients_list), "source": "kaggle-sociolla", "has_inci": True,
                     "size": r.size, "rating": float(r.rating) if pd.notna(r.rating) and r.rating > 0 else None, "reviews": int(r.review_count), "url": r.product_url,
                     "claims": claims, "bpom": bpom, "bpom_registry": bool(bpom and bpom.upper() in registry)})
    return rows


def sociolla_catalog(existing):
    df = pd.read_csv(RAW / "sociolla-all-brands-products-catalog/products_all_brands.csv")
    df = df[df.categories.str.startswith("Skincare", na=False) & df.default_category.isin(CATALOG_TYPE)]
    by_brand = {}
    for p in existing:
        by_brand.setdefault(bkey(p["brand"]), []).append(p["name"])
    rows = []
    for r in df.drop_duplicates(["brand_name", "product_name"]).itertuples():
        brand = re.sub(r"^\d+_", "", r.brand_name).replace("-", " ").title()
        if any(same_name(r.product_name, n) for n in by_brand.get(bkey(r.brand_name), [])):
            continue  # already in the catalogue with its INCI list
        prices = [int(x.replace(".", "")) for x in re.findall(r"Rp\s*([\d.]+)", str(r.price_range))]
        rows.append({"type": CATALOG_TYPE[r.default_category], "brand": brand, "name": r.product_name.strip(),
                     "market": "ID", "price": float(min(prices)) if prices else None, "currency": "IDR",
                     "ingredients": [], "source": "kaggle-sociolla-catalog", "has_inci": False,
                     "rating": round(float(r.average_rating), 2) if pd.notna(r.average_rating) and r.average_rating > 0 else None,
                     "reviews": int(r.total_reviews) if pd.notna(r.total_reviews) else None, "url": r.url})
    return rows


def skic():
    df = pd.read_csv(RAW / "skic/dataset_skic.csv")
    return [{"type": SKIC_TYPE[r["Jenis Produk"]], "brand": r["Brand"], "name": r["Produk"], "market": "ID", "price": None,
             "currency": "IDR", "ingredients": [], "source": "kaggle-skic", "has_inci": False, "size": r["Ukuran"],
             "for_skin": r["Untuk Kulit"], "concern": r["Masalah Kulit"], "active": r["Tipe Bahan Aktif"]}
            for r in df.to_dict("records")]


def reviews():
    """One row per review: brand, name, skin (oily/dry/normal/combination), rec (0/1), rating. No text kept."""
    out = []
    fd = pd.read_csv(RAW / "female-daily/female_daily_reviews_final.csv",
                     usecols=["brand", "product_name", "skin_type_clean", "recommend", "reviewer_rating", "main_category"])
    fd = fd[fd.main_category == "Skincare"]
    for r in fd.itertuples():
        out.append((r.brand, r.product_name, SKIN.get(str(r.skin_type_clean).lower()), int(r.recommend), r.reviewer_rating, "femaledaily"))
    info = pd.read_csv(RAW / "skincare-review/00. InfoProduct.csv").drop_duplicates("Product", keep=False)  # ambiguous names dropped
    merk = dict(zip(info.Product, info.Merk))
    rv = pd.read_csv(RAW / "skincare-review/00. Review.csv")
    for r in rv.itertuples():
        if r.Product in merk:
            skin = SKIN.get(str(r.SkinCond_Age).split(",")[0].strip().lower())
            out.append((merk[r.Product], r.Product, skin, int("doesn't" not in str(r.Recommend)), r.Rating, "femaledaily-2020"))
    for f in glob.glob(str(RAW / "cosrx-products-catalog-and-reviews/review_*.csv")):
        c = pd.read_csv(f)
        for r in c.itertuples():
            types = {SKIN[w] for w in re.findall(r"kulit (\w+)", str(r.skin_types).lower()) if w in SKIN}
            out.append(("COSRX", r.product_name, types.pop() if len(types) == 1 else None, int(r.is_recommended == "yes"),
                        r.star_effectiveness, "sociolla"))
    return pd.DataFrame(out, columns=["brand", "name", "skin", "rec", "rating", "src"])


def attach_stats(rows, rv):
    """Per catalogue product: review stats per skin type (n >= FD_MIN_N). Returns matched (review product -> catalogue) pairs."""
    groups = rv.dropna(subset=["skin"]).groupby(["brand", "name"])
    idx = {}
    for i, p in enumerate(rows):
        idx.setdefault(bkey(p["brand"]), []).append(i)
    pairs = []
    for (brand, name), g in groups:
        name = re.sub(r"\s+\d{1,2}$", "", name) if not re.search(r"(spf|pa|no\.?)\s*\d{1,2}$", name.lower()) else name
        hits = [i for i in idx.get(bkey(brand), []) if same_name(name, rows[i]["name"])]
        if len(hits) != 1:  # none, or ambiguous: skip rather than guess
            continue
        p = rows[hits[0]]
        stats = p.setdefault("fd", {})
        for skin, s in g.groupby("skin"):
            old = stats.get(skin, {"n": 0, "rec": 0.0, "rating": 0.0})
            n = old["n"] + len(s)
            stats[skin] = {"n": n, "rec": (old["rec"] * old["n"] + s.rec.sum()) / n,
                           "rating": (old["rating"] * old["n"] + s.rating.fillna(0).sum()) / n}
        pairs.append((f"{brand} | {name}", f'{p["brand"]} | {p["name"]}', len(g)))
    for p in rows:
        if "fd" in p:
            p["fd"] = {k: {"n": v["n"], "rec": round(v["rec"], 3), "rating": round(v["rating"], 2)}
                       for k, v in p["fd"].items() if v["n"] >= FD_MIN_N}
            if not p["fd"]:
                del p["fd"]
    return pairs


def main():
    registry = set(pd.read_csv(RAW / "bpom-indonesia-product-registry/bpom_data.csv", usecols=["product_register"])
                   .product_register.dropna().str.strip().str.upper())
    us, idn = sephora(), sociolla(registry)
    inci = us + idn
    browse = sociolla_catalog(inci) + skic()
    rows = inci + browse
    pairs = attach_stats(rows, reviews())
    rows = [{k: v for k, v in r.items() if v is not None} for r in rows]

    counts = {s: sum(r["source"] == s for r in rows) for s in sorted({r["source"] for r in rows})}
    # self-checks: cleaning must not wipe a source, and the comma fix must hold
    assert counts["kaggle-sephora"] > 600 and counts["kaggle-sociolla"] > 85, counts
    assert counts["kaggle-sociolla-catalog"] > 2000 and counts["kaggle-skic"] == 185, counts
    assert not any(t == "1" for r in idn for t in r["ingredients"]), "INCI split broke '1,2-Hexanediol'"
    OUT.write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    # Precompute normalisation for every catalogue token (native rapidfuzz) so the in-browser engine can skip fuzzy search.
    kb._norm_cache.cache_clear()
    (ROOT / "data/norm_cache.json").unlink(missing_ok=True)
    kb._norm_cache.cache_clear()
    kb._normalise.cache_clear()
    toks = sorted({i for r in rows for i in r["ingredients"]})
    cache = {t: kb.normalise(t) for t in toks}
    (ROOT / "data/norm_cache.json").write_text(json.dumps(cache, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    id_toks = [t for r in idn for t in r["ingredients"]]
    known = sum(cache[t][1] != "unknown" for t in id_toks) / len(id_toks)
    print(json.dumps({"counts": counts, "tokens_cached": len(toks), "sociolla_inci_known": round(known, 3),
                      "sociolla_bpom_in_registry": sum(r.get("bpom_registry", False) for r in idn),
                      "review_products_matched": len(pairs), "reviews_matched": sum(n for *_, n in pairs),
                      "with_fd_stats": sum("fd" in r for r in rows)}, indent=1))
    for a, b, n in sorted(pairs, key=lambda x: -x[2])[:20]:
        print(f"  match n={n}: {a}  ->  {b}")
    assert known >= 0.90, known


if __name__ == "__main__":
    sys.exit(main())
