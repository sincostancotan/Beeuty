"""Product examples for F3 from the local SQLite seed (training/build_products_db.py).

Selection = the same rule engine as F1 (so allergies, BPOM bans and pregnancy filters apply), then price.
Core steps never include retinoid/exfoliant/BP (PRD F3 acceptance). Budget is relative: price tercile within the step type,
because the seed has USD prices from the US market, not Rupiah. No halal data exists in the seed.
"""
import sqlite3
from functools import lru_cache

from . import kb
from .engine import IRRITANT_CLASSES, Profile, analyze

DB = kb.ROOT / "data" / "products.sqlite"
BUDGET = {"hemat": (0, 1 / 3), "sedang": (1 / 3, 2 / 3), "bebas": (0, 1)}


@lru_cache(maxsize=1)
def _all():
    if not DB.exists():
        return {}
    con = sqlite3.connect(DB)
    rows = con.execute("SELECT id, type, brand, name, price_usd, ingredients FROM products").fetchall()
    out = {}
    for id_, t, brand, name, price, ing in rows:
        out.setdefault(t, []).append({"id": id_, "brand": brand, "name": name, "price_usd": price, "ingredients": [i.strip() for i in ing.split(",") if i.strip()]})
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
