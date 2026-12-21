"""Evaluate the alternative-product retriever (backend/beeuty/similar.py) on the 620-product seed. Leave-one-out.

Metrics: precision@5 = share of the 5 nearest other products that have the same type (cleanser/moisturizer/sunscreen/treatment);
type accuracy of the similarity-weighted kNN vote; coverage = share of queries for which >=3 acceptable alternatives exist when the
user avoids fragrance. Baselines: random neighbours, unweighted Jaccard, TF-IDF without INCI-position weights.
Run: python training/eval_similar.py  -> eval/similar_metrics.json (+ frontend/lib/similar_metrics.json)
"""
import json, random, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
from beeuty import kb, products, similar  # noqa: E402
from beeuty.engine import Profile  # noqa: E402

rng = random.Random(42)
flat = [(t, p) for t, ps in products._all().items() for p in ps]
types = [t for t, _ in flat]
share = {t: types.count(t) / len(types) for t in set(types)}


def toks(p):
    return {kb.normalise(i)[0] for i in p["ingredients"]}


TOK = {p["id"]: toks(p) for _, p in flat}
BYID = {p["id"]: t for t, p in flat}


def jaccard_neighbours(p, k=5):
    a = TOK[p["id"]]
    s = sorted(((len(a & TOK[q["id"]]) / len(a | TOK[q["id"]]), q["id"]) for _, q in flat if q["id"] != p["id"]), reverse=True)
    return [i for _, i in s[:k]]


def tfidf_neighbours(p, positional, k=5):
    return [n[2]["id"] for n in similar.neighbours(p["ingredients"], k, exclude_id=p["id"], positional=positional)]


res = {"tfidf_position": [], "tfidf_flat": [], "jaccard": [], "random": []}
type_ok = 0
for t, p in flat:
    for name, ids in (("tfidf_position", tfidf_neighbours(p, True)), ("tfidf_flat", tfidf_neighbours(p, False)), ("jaccard", jaccard_neighbours(p)),
                      ("random", rng.sample([q["id"] for _, q in flat if q["id"] != p["id"]], 5))):
        res[name].append(sum(BYID[i] == t for i in ids) / 5)
    votes = {}
    for s, tt, _ in similar.neighbours(p["ingredients"], 10, exclude_id=p["id"]):
        votes[tt] = votes.get(tt, 0) + s
    type_ok += max(votes, key=votes.get) == t

# coverage: user avoids fragrance; query = random product containing fragrance; leave itself out via similarity < 0.999
prof = Profile(allergies=["fragrance"])
queries = rng.sample([p for _, p in flat if any("parfum" in kb.normalise(i)[0] or "fragrance" in kb.normalise(i)[0] for i in p["ingredients"])], 60)
alt_counts = [len(similar.alternatives(p["ingredients"], prof, 5)["items"]) for p in queries]
m = {"n_products": len(flat), "n_types": len(share),
     "precision_at_5_same_type": {k: round(sum(v) / len(v), 3) for k, v in res.items()},
     "type_accuracy_knn": round(type_ok / len(flat), 3), "majority_class_share": round(max(share.values()), 3),
     "coverage_ge3_alternatives_fragrance_free": round(sum(c >= 3 for c in alt_counts) / len(alt_counts), 3), "n_coverage_queries": len(queries),
     "note": "leave-one-out on every catalogue product with an INCI list (Sephora US + Sociolla ID); the 'same type' label comes from the datasets, not from our rules"}
for dst in ("eval/similar_metrics.json", "frontend/lib/similar_metrics.json"):
    (ROOT / dst).write_text(json.dumps(m, indent=1), encoding="utf-8")
print(json.dumps(m, indent=1))
