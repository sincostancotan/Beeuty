"""Knowledge base loading + ingredient name normalisation (PRD sections 4 and 9)."""
import csv, json, re
from functools import lru_cache
from pathlib import Path

try:
    from rapidfuzz import fuzz, process
except ImportError:  # Pyodide (in-browser) has no rapidfuzz wheel: pure-Python fallback with identical scoring
    fuzz = process = None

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
    """Known INCI names for fuzzy matching: KB tables + knowledge/inci_vocab.txt (built by training/build_vocab.py)."""
    v = set(active_class()) | set(allergens())
    p = KB / "inci_vocab.txt"
    if p.exists():
        v |= {norm(t) for t in p.read_text(encoding="utf-8").splitlines()}
    v.discard("")
    return sorted(v)


@lru_cache(maxsize=1)
def _vocab_set():
    return frozenset(vocabulary())


def _indel_ratio(a, b):
    """Same score as rapidfuzz.fuzz.ratio: 100 * 2 * LCS / (len a + len b)."""
    if not a or not b:
        return 0.0
    prev = [0] * (len(b) + 1)
    for ca in a:
        cur = [0]
        for j, cb in enumerate(b, 1):
            cur.append(prev[j - 1] + 1 if ca == cb else max(prev[j], cur[j - 1]))
        prev = cur
    return 100.0 * 2 * prev[-1] / (len(a) + len(b))


def _best_fuzzy(n):
    """Best vocabulary match with score >= FUZZY_MIN, first one wins ties (like rapidfuzz.process.extractOne)."""
    if process is not None:
        hit = process.extractOne(n, vocabulary(), scorer=fuzz.ratio, score_cutoff=FUZZY_MIN)
        return hit[0] if hit else None
    best, best_s = None, FUZZY_MIN - 1e-9
    for c in vocabulary():
        la, lb = len(n), len(c)
        if min(la, lb) * 2 * 100 < FUZZY_MIN * (la + lb):  # LCS <= min length: cheap length filter
            continue
        sc = _indel_ratio(n, c)
        if sc > best_s:
            best, best_s = c, sc
    return best


ALIASES = {"parfum (fragrance)": "parfum", "parfum/fragrance": "parfum", "fragrance (parfum)": "parfum", "vitamin c": "ascorbic acid", "l-ascorbic acid": "ascorbic acid", "vit c": "ascorbic acid", "fragrance": "parfum",
           "vitamin b3": "niacinamide", "vitamin a": "retinol", "bha": "salicylic acid", "bp": "benzoyl peroxide"}


def normalise(raw: str):
    """Return (inci, how) where how in {'exact','alias','fuzzy','unknown'}.
    Banned substances are matched exactly (hard rule); they count as known so they are never 'unknown'."""
    if raw in _norm_cache():
        return _norm_cache()[raw]
    if "(" in raw and not raw.strip().startswith("("):
        # INCI often lists synonyms: "Parfum (Fragrance)". Try the whole text, then each part; whole-text hit wins.
        whole = _normalise(raw)
        if whole[1] != "unknown":
            return whole
        parts = [_normalise(p) for p in re.split(r"[()]", raw) if norm(p)]
        known = [h for h in parts if h[1] != "unknown"]
        return known[0] if known else whole
    return _normalise(raw)


@lru_cache(maxsize=1)
def _norm_cache():
    """raw token -> (inci, how), precomputed for the product seed by training/build_products_db.py so the browser never
    runs the slow pure-Python fuzzy search over thousands of catalogue tokens. Optional file."""
    p = ROOT / "data" / "norm_cache.json"
    return {k: tuple(v) for k, v in json.loads(p.read_text(encoding="utf-8")).items()} if p.exists() else {}


@lru_cache(maxsize=20000)
def _normalise(raw: str):
    n = ALIASES.get(norm(raw), norm(raw))
    if n in banned():
        return n, "exact"
    if n in _vocab_set():
        return n, "exact" if n == norm(raw) else "alias"
    hit = _best_fuzzy(n)
    return (hit, "fuzzy") if hit else (n, "unknown")
