"""Turn the downloaded third-party files into plain CSVs under data/raw/ and record where each came from.

Inputs (all gitignored, fetched by hand; see SOURCES below):
  data/archive_1.zip -> data/raw/sociolla/*.xlsx, data/archive_2.zip -> data/raw/skic/dataset_skic.csv,
  Kaggle downloads in data/raw/<slug>/, the Female Daily CSV from GitHub, and the satudata CSV export.
Outputs: data/raw/sociolla/{products,ingredients_category,claim_category}.csv,
  data/raw/bpom/kategori_skincare.csv and a SOURCE.md in every source folder.
Run: python training/import_sources.py
"""
import csv
from datetime import date
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data/raw"

SOURCES = {
    "sociolla": ("https://www.kaggle.com/datasets/rama87/indonesian-skincare-sample-dataset", "CC0-1.0",
                 "91 Sociolla products (serum, toner, facial wash). The creator normalised INCI names/order, filled "
                 "missing values, and generated the ingredient function/warning labels with AI."),
    "skic": ("https://www.kaggle.com/datasets/muhammadrefki/dataset-skincare", "Unknown",
             "185 rows; 20 product names x 10 brands combined. Used as browse-only items without INCI."),
    "sociolla-all-brands-products-catalog": (
        "https://www.kaggle.com/datasets/ibrahimhafizhan/sociolla-all-brands-products-catalog",
        "Other (research use; commercial use subject to Sociolla terms)", "7,636 Sociolla products, no INCI."),
    "female-daily": ("https://github.com/syarahsyafitri/female-daily-dashboard (female_daily_reviews_final.csv)",
                     "None stated; Female Daily T&C forbid republishing content",
                     "92,986 reviews with reviewer skin type. Only aggregate statistics are shipped, never text."),
    "skincare-review": ("https://www.kaggle.com/datasets/hafidahmusthaanah/skincare-review",
                        "Unknown; scraped from Female Daily on 2020-09-18", "8,646 reviews. Aggregates only."),
    "cosrx-products-catalog-and-reviews": (
        "https://www.kaggle.com/datasets/ibrahimhafizhan/cosrx-products-catalog-and-reviews", "Other",
        "Sociolla reviews for 2 COSRX products with reviewer skin types. Aggregates only."),
    "bpom-indonesia-product-registry": (
        "https://www.kaggle.com/datasets/israhabibi/bpom-indonesia-product-registry", "CC0-1.0 (set by uploader)",
        "Third-party scrape of cekbpom. Used only to flag whether a BPOM number appears in the registry."),
    "bpom": ("https://satudata.pom.go.id/datasets/8-jumlah-produk-kosmetik-berdasarkan-kategori-produk",
             "Open government data (Satu Data BPOM)", "Registered cosmetics per category, data year 2020."),
}

# Satu Data BPOM category -> Beeuty step type. Facial skincare only; body, hair, make-up, fragrance are dropped.
SKINCARE = {
    "Pembersih Kulit Muka": "cleanser", "Eye Make-up Remover": "cleanser", "Lip Make Up Remover": "cleanser",
    "Penyegar Kulit Muka": "toner", "Penyegar Kulit": "toner", "Astringent": "toner",
    "Moisturizer": "moisturizer", "Night Cream": "moisturizer", "Day Cream": "moisturizer",
    "Nutritive Cream": "moisturizer", "Cold Cream": "moisturizer", "Vanishing Cream": "moisturizer",
    "Eye Moisturizer": "moisturizer",
    "Sediaan Tabir Surya": "sunscreen",
    "Skin Lightener": "treatment", "Acne Skin Product": "treatment", "Acne skin product": "treatment",
    "Antijerawat": "treatment", "Skin Aging Product": "treatment", "Anti Aging Cream": "treatment",
    "Peeling": "treatment", "Chemical Peeling": "treatment", "Skin Soothing Product": "treatment",
    "Wrinkle Smoothing": "treatment", "Wriinkle Smoothing Remover": "treatment", "Eye Wrinkle Product": "treatment",
    "Eye Cream": "treatment", "Eye Cream (antiwrinkle)": "treatment", "Eye Cream (whitening)": "treatment",
    "Eye Cream (whitener)": "treatment", "Sediaan Perawatan Kulit lainnya": "treatment",
    "Masker": "mask", "Masker Mata": "mask",
}


def ingredient_info(df):
    """knowledge/ingredient_info.csv: function and warning labels keyed by our normalised INCI name (exact/alias/fuzzy)."""
    import sys
    sys.path.insert(0, str(ROOT / "backend"))
    from beeuty import kb

    def clean(*vals):
        return ";".join(dict.fromkeys(str(v).strip() for v in vals if isinstance(v, str) and str(v).strip()))

    out = {}
    for r in df.itertuples():
        inci, how = kb.normalise(str(r.ingredient_name))
        if how == "unknown" or inci in out:
            continue
        out[inci] = (clean(r.function1, r.function2), clean(r.warning1, r.warning2))
    with open(ROOT / "knowledge/ingredient_info.csv", "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["inci", "fungsi", "peringatan"])
        w.writerows([k, *v] for k, v in sorted(out.items()))
    print(len(out), "ingredients with function labels ->", "knowledge/ingredient_info.csv")


def main():
    soc = RAW / "sociolla"
    for x, out in [("product.xlsx", "products.csv"), ("ingredients_category.xlsx", "ingredients_category.csv"),
                   ("product_claim_category.xlsx", "claim_category.csv")]:
        pd.read_excel(soc / x).to_csv(soc / out, index=False, encoding="utf-8")

    ingredient_info(pd.read_csv(soc / "ingredients_category.csv"))

    cats = pd.read_csv(RAW / "bpom/satudata_kategori_kosmetik.csv")
    cats.columns = ["kategori_kosmetik", "jumlah"]
    sk = cats[cats.kategori_kosmetik.isin(SKINCARE)].copy()
    sk["beeuty_type"] = sk.kategori_kosmetik.map(SKINCARE)
    missing = set(SKINCARE) - set(sk.kategori_kosmetik)
    assert not missing, missing  # every mapped name must exist in the export (catches typos)
    sk.to_csv(RAW / "bpom/kategori_skincare.csv", index=False, encoding="utf-8", quoting=csv.QUOTE_MINIMAL)

    for folder, (url, lic, note) in SOURCES.items():
        d = RAW / folder
        assert d.exists(), d
        (d / "SOURCE.md").write_text(f"# {folder}\n\n- URL: {url}\n- License: {lic}\n- Retrieved: {date.today()}\n"
                                     f"- Note: {note}\n", encoding="utf-8")
    print(f"{len(sk)} skincare categories, {int(sk.jumlah.sum())} registered products;",
          sk.groupby("beeuty_type").jumlah.sum().to_dict())


if __name__ == "__main__":
    main()
