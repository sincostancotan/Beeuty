"""Product examples for F3 from the local JSON seed (training/build_products_db.py).

Selection = the same rule engine as F1 (so allergies, BPOM bans and pregnancy filters apply), then price.
Core steps never include retinoid/exfoliant/BP (PRD F3 acceptance). Budget is relative: price tercile within the step type,
because the seed has USD prices from the US market, not Rupiah. No halal data exists in the seed.
"""
import json
from functools import lru_cache

from . import kb
from .engine import IRRITANT_CLASSES, Profile, analyze

DB = kb.ROOT / "data" / "products.json"
BUDGET = {"hemat": (0, 1 / 3), "sedang": (1 / 3, 2 / 3), "bebas": (0, 1)}


@lru_cache(maxsize=1)
def _all():
    if not DB.exists():
        return {}
    out = {}
    for i, r in enumerate(json.loads(DB.read_text(encoding="utf-8"))):
        out.setdefault(r["type"], []).append({"id": i, **{k: r[k] for k in ("brand", "name", "price_usd", "ingredients")}})
    return out


def available():
    return bool(_all())


def find(step_type, profile: Profile, budget="bebas", k=3, must_contain=None):
    """Up to k products for a step. must_contain: INCI name that has to be present (e.g. 'salicylic acid')."""
    cands = _all().get(step_type, [])
    if must_contain:
        cands = [c for c in cands if any(kb.normalise(i)[0] == must_contain for i in c["ingredients"])]
    if not cands:
        return []
    prices = sorted(c["price_usd"] for c in cands)
    lo, hi = BUDGET.get(budget, BUDGET["bebas"])
    pmin, pmax = prices[int(lo * (len(prices) - 1))], prices[int(hi * (len(prices) - 1))]
    ok = []
    for c in cands:
        if not pmin <= c["price_usd"] <= pmax:
            continue
        r = analyze(c["ingredients"], profile)
        if r["verdict"] in ("Hindari", "Tidak ada verdict") or r.get("data_kurang"):
            continue
        cls = {i["cls"] for i in r["ingredients"] if i["cls"]}
        allowed = {"bha", "niacinamide"} if must_contain else set()  # salicylic treatment: no other active besides niacinamide
        if (cls - allowed) & (IRRITANT_CLASSES | {"vitamin_c", "copper_peptide"}):
            continue
        ok.append((-(r["score"] or 0), c["price_usd"], c))
    ok.sort(key=lambda x: x[:2])
    return [{"brand": c["brand"], "name": c["name"], "price_usd": c["price_usd"], "score": -s, "ingredients": c["ingredients"]} for s, _, c in ok[:k]]


TYPE_ORDER = ["cleanser", "moisturizer", "sunscreen", "treatment"]


@lru_cache(maxsize=1)
def _bounds():
    """Price tercile bounds per type and budget, the same relative rule find() uses."""
    out = {}
    for t, lst in _all().items():
        prices = sorted(c["price_usd"] for c in lst)
        out[t] = {b: (prices[int(lo * (len(prices) - 1))], prices[int(hi * (len(prices) - 1))]) for b, (lo, hi) in BUDGET.items()}
    return out


def search(q="", step_type="all", budget="bebas", profile=None, cursor=0, limit=12, hide_unfit=True):
    """Browse the seed catalogue (PRD F1 'cari di database', P1). Filters first, then the rule engine runs only on the products shown,
    walking from `cursor` until `limit` products are collected; 'Hindari' products are skipped when hide_unfit. Returns the next cursor."""
    profile = profile or Profile()
    toks = [t for t in q.lower().split() if t]
    bounds = _bounds()
    cands = []
    for t in TYPE_ORDER:
        if step_type not in ("all", t):
            continue
        lo, hi = bounds.get(t, {}).get(budget) or (0, float("inf"))
        for c in _all().get(t, []):
            hay = f'{c["brand"]} {c["name"]}'.lower()
            if lo <= c["price_usd"] <= hi and all(tok in hay for tok in toks):
                cands.append({**c, "type": t})
    cands.sort(key=lambda c: (c["brand"].lower(), c["name"].lower()))
    items, i = [], max(0, int(cursor))
    while i < len(cands) and len(items) < limit:
        c = cands[i]
        i += 1
        r = analyze(c["ingredients"], profile)
        if hide_unfit and r["verdict"] == "Hindari":
            continue
        items.append({"id": c["id"], "type": c["type"], "brand": c["brand"], "name": c["name"], "price_usd": c["price_usd"], "verdict": r["verdict"], "score": r.get("score"),
                      "reasons": (r.get("hard_rules") or r.get("reasons") or [])[:2], "unknown_count": r.get("unknown_count", 0), "ingredients": c["ingredients"]})
    return {"items": items, "next": i, "done": i >= len(cands), "matches": len(cands), "red_flag": profile.red_flag}
