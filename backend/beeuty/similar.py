"""Alternative products: content-based retrieval over INCI lists (TF-IDF with INCI-position weights, cosine), then the rule engine.

Retrieval proposes look-alikes; the same engine as F1 disposes: a candidate that is 'Hindari', has no verdict, or has too many
unknown ingredients is never returned. Pure Python (no numpy) so it also runs in the browser (Pyodide).
Evaluation: training/eval_similar.py (leave-one-out precision@5 of the same product type vs baselines).
"""
import math
from functools import lru_cache

from . import kb, products
from .engine import Profile, analyze, position_weight


def vectorise(ingredients, idf, positional=True):
    """Ingredient list -> L2-normalised sparse vector {inci: weight}. Position weight: early ingredients dominate the formula."""
    v = {}
    for i, raw in enumerate(ingredients):
        t = kb.normalise(raw)[0]
        w = (position_weight(i) if positional else 1.0) * idf.get(t, math.log(1 + len(idf)))  # unseen token: treat as rare
        v[t] = max(v.get(t, 0.0), w)
    n = math.sqrt(sum(x * x for x in v.values())) or 1.0
    return {t: x / n for t, x in v.items()}


def cosine(a, b):
    if len(a) > len(b):
        a, b = b, a
    return sum(x * b.get(t, 0.0) for t, x in a.items())


@lru_cache(maxsize=1)
def index(positional=True):
    flat = [(t, p) for t, ps in products._all().items() for p in ps]
    toks = [{kb.normalise(i)[0] for i in p["ingredients"]} for _, p in flat]
    df = {}
    for s in toks:
        for t in s:
            df[t] = df.get(t, 0) + 1
    idf = {t: math.log((1 + len(flat)) / (1 + c)) + 1 for t, c in df.items()}
    return idf, [(t, p, vectorise(p["ingredients"], idf, positional)) for t, p in flat]


def neighbours(ingredients, k=10, exclude_id=None, positional=True):
    idf, rows = index(positional)
    q = vectorise(ingredients, idf, positional)
    sims = sorted(((cosine(q, v), t, p) for t, p, v in rows if p["id"] != exclude_id), key=lambda x: -x[0])
    return sims[:k]


def predict_type(ingredients, k=10):
    """Product type by similarity-weighted vote of the k nearest products."""
    votes = {}
    for s, t, _ in neighbours(ingredients, k):
        votes[t] = votes.get(t, 0.0) + s
    return max(votes, key=votes.get) if votes else None


def alternatives(ingredients, profile: Profile, k=5, step_type=None):
    """Look-alike products the engine accepts for this profile. step_type=None: inferred from the nearest products."""
    if not products.available():
        return {"type": None, "items": [], "note": "Basis data produk belum tersedia."}
    mine = analyze(ingredients, profile)
    bad = {it["raw"] for it in mine["ingredients"] if any(h.startswith(it["raw"] + ":") for h in mine.get("hard_rules", []))}
    flagged = [it["inci"] for it in mine["ingredients"] if it["raw"] in bad]
    query = [i for i in ingredients if i not in bad] or ingredients  # search for what the user wants minus what the rules reject
    step_type = step_type or predict_type(query)
    out = []
    for s, t, p in neighbours(query, 200):
        if t != step_type or s > 0.999:  # same type; skip the product itself
            continue
        r = analyze(p["ingredients"], profile)
        if r["verdict"] in ("Hindari", "Tidak ada verdict") or r.get("data_kurang"):
            continue
        mine_set = {kb.normalise(i)[0] for i in query}
        shared = [kb.normalise(i)[0] for i in p["ingredients"][:12] if kb.normalise(i)[0] in mine_set][:4]
        out.append({"brand": p["brand"], "name": p["name"], "price_usd": p["price_usd"], "similarity": round(s, 3), "verdict": r["verdict"],
                    "score": r["score"], "shared": shared, "ingredients": p["ingredients"]})
        if len(out) == k:
            break
    return {"type": step_type, "avoided": flagged, "items": out}
