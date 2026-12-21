"""Product catalogue from the local JSON seed (training/build_products_db.py).

Two kinds of rows: products with an INCI list (Sephora US, Sociolla ID) go through the rule engine; browse-only rows
(Sociolla catalogue, dataset_skic) have no INCI list, so they are listed with "Bahan belum tersedia" and never get a verdict
or appear as F3 examples. Selection = the same rule engine as F1 (allergies, BPOM bans, pregnancy filters), then price.
Core steps never include retinoid/exfoliant/BP (PRD F3 acceptance). Budget is relative: price tercile within the step type
and market, because USD and IDR prices cannot be compared. Indonesian products are listed first. Review statistics (fd)
only break ties after the rule score; they never override a rule. No halal data exists in the seed.
"""
import json
from functools import lru_cache

from . import kb
from .engine import IRRITANT_CLASSES, Profile, analyze

DB = kb.ROOT / "data" / "products.json"
BUDGET = {"hemat": (0, 1 / 3), "sedang": (1 / 3, 2 / 3), "bebas": (0, 1)}
TYPE_ORDER = ["cleanser", "toner", "moisturizer", "sunscreen", "treatment", "mask"]
NO_INCI = "Bahan belum tersedia"


@lru_cache(maxsize=1)
def _rows():
    if not DB.exists():
        return []
    return [{"id": i, **r} for i, r in enumerate(json.loads(DB.read_text(encoding="utf-8")))]


@lru_cache(maxsize=1)
def _all():
    """Products with an INCI list, grouped by type (the rule engine and similar-products only see these)."""
    out = {}
    for r in _rows():
        if r.get("has_inci", True):
            out.setdefault(r["type"], []).append(r)
    return out


def available():
    return bool(_all())


@lru_cache(maxsize=1)
def _bounds():
    """Price tercile bounds per (type, market) and budget, the same relative rule find() and search() use."""
    prices = {}
    for r in _rows():
        if r.get("price") is not None:
            prices.setdefault((r["type"], r["market"]), []).append(r["price"])
    out = {}
    for key, ps in prices.items():
        ps.sort()
        out[key] = {b: (ps[int(lo * (len(ps) - 1))], ps[int(hi * (len(ps) - 1))]) for b, (lo, hi) in BUDGET.items()}
    return out


def in_budget(r, budget):
    if budget == "bebas" or budget not in BUDGET:
        return True
    if r.get("price") is None:  # unknown price: only shown without a budget filter
        return False
    lo, hi = _bounds()[(r["type"], r["market"])][budget]
    return lo <= r["price"] <= hi


def fd_rec(r, skin_type):
    """Share of reviewers with this skin type who recommend the product (Female Daily/Sociolla), 0 if unknown."""
    s = (r.get("fd") or {}).get(skin_type or "")
    return s["rec"] if s and s["n"] >= 10 else 0.0


def public(r):
    """Fields the frontend needs."""
    keys = ("brand", "name", "market", "price", "currency", "ingredients", "source", "bpom", "bpom_registry", "rating",
            "reviews", "url", "claims", "size", "fd", "for_skin", "concern")
    return {k: r[k] for k in keys if k in r}


def find(step_type, profile: Profile, budget="bebas", k=3, must_contain=None, skin_type=None):
    """Up to k products for a step, Indonesian first. must_contain: INCI name that has to be present (e.g. 'salicylic acid').
    skin_type: tie-break by the share of reviewers with that skin type who recommend the product."""
    cands = _all().get(step_type, [])
    if must_contain:
        cands = [c for c in cands if any(kb.normalise(i)[0] == must_contain for i in c["ingredients"])]
    ok = []
    for c in cands:
        if not in_budget(c, budget):
            continue
        r = analyze(c["ingredients"], profile)
        if r["verdict"] in ("Hindari", "Tidak ada verdict") or r.get("data_kurang"):
            continue
        cls = {i["cls"] for i in r["ingredients"] if i["cls"]}
        allowed = {"bha", "niacinamide"} if must_contain else set()  # salicylic treatment: no other active besides niacinamide
        if (cls - allowed) & (IRRITANT_CLASSES | {"vitamin_c", "copper_peptide"}):
            continue
        ok.append(((c["market"] != "ID", -(r["score"] or 0), -fd_rec(c, skin_type), c["price"]), r["score"] or 0, c))
    ok.sort(key=lambda x: x[0])
    return [{**public(c), "score": s} for _, s, c in ok[:k]]


def search(q="", step_type="all", budget="bebas", profile=None, cursor=0, limit=12, hide_unfit=True, market="all"):
    """Browse the catalogue (PRD F1 'cari di database', P1). Filters first, then the rule engine runs only on the products shown,
    walking from `cursor` until `limit` products are collected; 'Hindari' products are skipped when hide_unfit. Returns the next cursor.
    market: 'all' | 'ID' | 'US'. Rows without INCI are listed with verdict NO_INCI."""
    profile = profile or Profile()
    toks = [t for t in q.lower().split() if t]
    cands = [r for r in _rows()
             if step_type in ("all", r["type"]) and market in ("all", r["market"]) and in_budget(r, budget)
             and all(tok in f'{r["brand"]} {r["name"]}'.lower() for tok in toks)]
    order = {t: i for i, t in enumerate(TYPE_ORDER)}
    cands.sort(key=lambda c: (c["market"] != "ID", not c.get("has_inci", True), order.get(c["type"], 99),
                              c["brand"].lower(), c["name"].lower()))
    items, i = [], max(0, int(cursor))
    while i < len(cands) and len(items) < limit:
        c = cands[i]
        i += 1
        base = {"id": c["id"], "type": c["type"], **public(c)}
        if not c.get("has_inci", True):
            items.append({**base, "verdict": NO_INCI, "score": None, "reasons": [], "unknown_count": 0})
            continue
        r = analyze(c["ingredients"], profile)
        if hide_unfit and r["verdict"] == "Hindari":
            continue
        items.append({**base, "verdict": r["verdict"], "score": r.get("score"),
                      "reasons": (r.get("hard_rules") or r.get("reasons") or [])[:2], "unknown_count": r.get("unknown_count", 0)})
    return {"items": items, "next": i, "done": i >= len(cands), "matches": len(cands), "red_flag": profile.red_flag}
