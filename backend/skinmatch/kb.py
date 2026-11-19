"""Knowledge base loading + ingredient name normalisation (PRD sections 4 and 9)."""
import csv, re
from functools import lru_cache
from pathlib import Path

from rapidfuzz import fuzz, process

ROOT = Path(__file__).resolve().parents[2]
KB = ROOT / "knowledge"
FUZZY_MIN = 85  # PRD component E threshold
_SUFFIX = re.compile(r"\s*(,|\bdan\b)\s*(dengan pengecualian|bila digunakan|kecuali|dan garam|dan senyawa|dan esternya).*$", re.I)


def norm(s: str) -> str:
    s = re.sub(r"\s+", " ", str(s).lower().replace("\xa0", " "))
    return re.sub(r"\(\s*\d+\s*\)|\(\*\d\)", "", s).strip(" .,;:*")


def _aliases(name: str):
    """'Tretinoin (retinoic acid dan garamnya)' -> {'tretinoin', 'retinoic acid'}."""
    out = set()
    for part in re.split(r"[;()]", name):
        part = norm(_SUFFIX.sub("", part))
        part = re.sub(r"\s+dan (garam|senyawa)\w*$", "", part)
        if len(part) > 2:
            out.add(part)
    return out


@lru_cache(maxsize=1)
def banned():
    """alias -> BPOM Lampiran V row number (exact-match hard rule, never fuzzy)."""
    d = {}
    with open(KB / "bpom_banned.csv", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            for a in _aliases(r["name"]):
                d.setdefault(a, r["no"])
    return d


@lru_cache(maxsize=1)
def allergens():
    """alias -> EU Annex III entry number."""
    d = {}
    with open(KB / "allergens_eu.csv", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            for a in _aliases(r["inci"]) | _aliases(r["chemical_name"]):
                d.setdefault(a, r["annex_iii_entry"])
    return d


@lru_cache(maxsize=1)
def restricted():
    """Curated BPOM 25/2025 Lampiran I entries for facial actives (inci -> row). Hydroquinone is handled by Lampiran V."""
    with open(KB / "bpom_restricted_curated.csv", encoding="utf-8") as f:
        return {norm(r["inci"]): r for r in csv.DictReader(f)}


@lru_cache(maxsize=1)
def active_class():
    with open(KB / "active_classes.csv", encoding="utf-8") as f:
        return {norm(r["inci"]): r["active_class"] for r in csv.DictReader(f)}


@lru_cache(maxsize=1)
def vocabulary():
    """Known INCI names for fuzzy matching: KB tables + the cleaned Kaggle skincare vocabulary if present."""
    v = set(active_class()) | set(allergens())
    p = ROOT / "data/raw/skincare_clean/skincare_products_clean.csv"
    if p.exists():
        with open(p, encoding="utf-8") as f:
            for r in csv.DictReader(f):
                v |= {norm(t) for t in re.sub(r"[\[\]']", "", r.get("clean_ingreds", "")).split(",") if t.strip()}
    v.discard("")
    return sorted(v)


ALIASES = {"vitamin c": "ascorbic acid", "l-ascorbic acid": "ascorbic acid", "vit c": "ascorbic acid", "fragrance": "parfum",
           "vitamin b3": "niacinamide", "vitamin a": "retinol", "bha": "salicylic acid", "bp": "benzoyl peroxide"}


def normalise(raw: str):
    """Return (inci, how) where how in {'exact','alias','fuzzy','unknown'}.
    Banned substances are matched exactly (hard rule); they count as known so they are never 'unknown'."""
    if "(" in raw and not raw.strip().startswith("("):
        # INCI often lists synonyms: "Parfum (Fragrance)". Try the whole text, then each part; whole-text hit wins.
        whole = _normalise(raw)
        if whole[1] != "unknown":
            return whole
        parts = [_normalise(p) for p in re.split(r"[()]", raw) if norm(p)]
        known = [h for h in parts if h[1] != "unknown"]
        return known[0] if known else whole
    return _normalise(raw)


def _normalise(raw: str):
    n = ALIASES.get(norm(raw), norm(raw))
    if n in banned():
        return n, "exact"
    voc = vocabulary()
    if n in set(voc):
        return n, "exact" if n == norm(raw) else "alias"
    hit = process.extractOne(n, voc, scorer=fuzz.ratio, score_cutoff=FUZZY_MIN)
    return (hit[0], "fuzzy") if hit else (n, "unknown")
