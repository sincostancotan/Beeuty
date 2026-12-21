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


def split_inci(text: str):
    """Split an INCI list on commas that are not inside a number ('1,2-Hexanediol' and '1, 2-Hexanediol' stay whole)."""
    text = re.sub(r"\b(\d),\s+(\d)-", r"\1,\2-", str(text))
    return [t.strip(" .\n") for t in re.split(r",(?!\d)", text) if t.strip(" .\n")]


def norm(s: str) -> str:
    s = re.sub(r"\s+", " ", str(s).lower().replace("\xa0", " "))
    s = re.sub(r"\(\s*\d+\s*\)|\(\*\d\)", "", s)
    s = re.sub(r"(?<=\w)[.\s]*\*.*$", "", s)  # footnote tail: "Linalool. *Plant Origin." -> "linalool"
    return s.strip(" .,;:*")


# Entries banned only in a context that skincare is not in (hair/eyebrow dye) or unless a condition holds (e.g. petrolatum with a known refining history).
_CONDITIONAL = re.compile(r"kecuali bila|pewarna (rambut|alis|bulu mata)", re.I)
_ALIAS_GROUP = re.compile(r"\s\(([^()]*)\)(?=\s|,|$)")  # ' (alias)' with a space; 'Tris(2-chloroethyl)' is nomenclature, not an alias


def _aliases(name: str):
    """'Tretinoin (retinoic acid dan garamnya)' -> {'tretinoin', 'retinoic acid'}.
    Chemical names are never cut into pieces: 'X-yl]urea' must not yield the alias 'urea'."""
    if _CONDITIONAL.search(name):
        return set()
    out = set()
    for part in name.split(";"):
        for piece in [_ALIAS_GROUP.sub("", part), *_ALIAS_GROUP.findall(part)]:
            piece = norm(_SUFFIX.sub("", piece))
            piece = re.sub(r"\s+dan (garam|senyawa)\w*$", "", piece)
            if len(piece) > 2:
                out.add(piece)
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
def ingredient_info():
    """INCI -> {"fn": [...], "warn": [...]} from the Sociolla Kaggle set (CC0). The creator labelled these with AI:
    shown as information only, never used by a rule or the score (decision B7)."""
    path = KB / "ingredient_info.csv"
    if not path.exists():
        return {}
    with open(path, encoding="utf-8") as f:
        return {r["inci"]: {"fn": [x for x in r["fungsi"].split(";") if x], "warn": [x for x in r["peringatan"].split(";") if x]}
                for r in csv.DictReader(f)}


@lru_cache(maxsize=1)
def vocabulary():
    """Known INCI names for fuzzy matching: KB tables + knowledge/inci_vocab.txt (built by training/build_vocab.py)."""
    v = set(active_class()) | set(allergens())
    p = KB / "inci_vocab.txt"
    if p.exists():
        v |= {norm(t) for t in p.read_text(encoding="utf-8").splitlines()}
    v.discard("")
    return sorted(v)


BANNED_FUZZY, BANNED_FUZZY_MIN_LEN = 90, 9


@lru_cache(maxsize=1)
def _banned_long():
    return sorted(a for a in banned() if len(a) >= BANNED_FUZZY_MIN_LEN)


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


def _best_fuzzy(n, pool=None, cutoff=FUZZY_MIN):
    """Best match in pool (default: the vocabulary) with score >= cutoff, first one wins ties (like rapidfuzz.process.extractOne)."""
    pool = vocabulary() if pool is None else pool
    if process is not None:
        hit = process.extractOne(n, pool, scorer=fuzz.ratio, score_cutoff=cutoff)
        return hit[0] if hit else None
    best, best_s = None, cutoff - 1e-9
    for c in pool:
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
    # A typo of a banned name must still stop the product (OCR drops letters). The ban list wins only when it is at least as close as
    # the best vocabulary name, so a typo of a legitimate lookalike (benzophenone-3) is not read as a banned substance.
    hit = _best_fuzzy(n)
    if len(n) >= BANNED_FUZZY_MIN_LEN:
        ban_hit = _best_fuzzy(n, _banned_long(), BANNED_FUZZY)
        if ban_hit and (not hit or _indel_ratio(n, ban_hit) >= _indel_ratio(n, hit)):
            return ban_hit, "fuzzy"
    return (hit, "fuzzy") if hit else (n, "unknown")
