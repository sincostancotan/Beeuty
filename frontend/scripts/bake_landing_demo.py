"""Bakes real rule-engine output for the landing-page demos into frontend/lib/landing_demo.json,
so the landing page shows engine results without loading Pyodide.
Run from the repo root: .venv/Scripts/python.exe frontend/scripts/bake_landing_demo.py"""
import itertools
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))
from beeuty import interactions, schedule  # noqa: E402
from beeuty.engine import RULES_VERSION, Profile, analyze  # noqa: E402

# A sample serum label written for the demo (not a real product).
LABEL = ["Aqua", "Niacinamide", "Glycerin", "Retinol", "Panthenol", "Sodium Hyaluronate", "Parfum", "Linalool", "Phenoxyethanol"]
CHIPS = [("pewangi", {"allergies": ["fragrance"]}), ("hamil", {"pregnancy": "yes"}), ("iritasi", {"irritated": True})]

SHELF = [
    {"id": "retinol", "name": "Serum retinol", "ingredients": ["Aqua", "Retinol", "Squalane"], "slot": "both"},
    {"id": "bpo", "name": "Gel benzoyl peroxide", "ingredients": ["Aqua", "Benzoyl Peroxide", "Carbomer"], "slot": "both"},
    {"id": "aha", "name": "Toner AHA", "ingredients": ["Aqua", "Glycolic Acid", "Glycerin"], "slot": "both"},
    {"id": "vitc", "name": "Serum vitamin C", "ingredients": ["Aqua", "Ascorbic Acid", "Ferulic Acid"], "slot": "both"},
    {"id": "spf", "name": "Sunscreen SPF 50", "ingredients": ["Aqua", "Zinc Oxide", "Glycerin"], "slot": "AM", "has_sunscreen": True},
]


def label_demo():
    out = {}
    for mask in range(2 ** len(CHIPS)):
        on = [CHIPS[i] for i in range(len(CHIPS)) if mask >> i & 1]
        prof = {}
        for _, p in on:
            prof.update(p)
        r = analyze(LABEL, Profile(**prof))
        per = {}
        for raw in LABEL:
            hits = [s for s in r["reasons"] if s.startswith(raw + ":") or s.startswith(raw + " (")]
            if hits:
                per[raw] = {"why": hits, "hard": any(h in r.get("hard_rules", []) for h in hits)}
        out["+".join(k for k, _ in on) or "none"] = {"verdict": r["verdict"], "score": r.get("score"), "reasons": r["reasons"], "info": r["info"], "per": per}
    fn = {i["raw"]: i["info"]["fn"] for i in analyze(LABEL, Profile())["ingredients"]}
    return {"ingredients": LABEL, "fn": fn, "chips": [k for k, _ in CHIPS], "results": out}


def shelf_demo():
    pairs = {}
    for a, b in itertools.combinations(SHELF, 2):
        r = interactions.check_conflicts([a], b)
        sourced = [{"problem": c["problem"], "solution": c["solution"], "source": c["source"]} for c in r["conflicts"]]
        review = [{"problem": c["problem"], "solution": c["solution"], "source": c["source"]} for c in r["info"] if c.get("candidate")]
        if sourced or review:
            pairs[f"{a['id']}+{b['id']}"] = {"sourced": sourced, "review": review}
    weeks = {}
    for n in range(1, len(SHELF) + 1):
        for combo in itertools.combinations(SHELF, n):
            key = "+".join(p["id"] for p in combo)
            w = schedule.build_week([{k: v for k, v in p.items() if k != "id"} for p in combo])
            ids = {p["name"]: p["id"] for p in SHELF}
            weeks[key] = [{"day": d["day"], "AM": [ids[x["name"]] for x in d["AM"]], "PM": [ids[x["name"]] for x in d["PM"]]} for d in w["days"]]
    return {"products": [{"id": p["id"], "name": p["name"], "key": p["ingredients"][1]} for p in SHELF], "pairs": pairs, "weeks": weeks}


if __name__ == "__main__":
    data = {"rules_version": RULES_VERSION, "label": label_demo(), "shelf": shelf_demo()}
    assert data["label"]["results"]["pewangi"]["verdict"] == "Hindari"
    assert data["shelf"]["pairs"]["retinol+bpo"]["sourced"]
    dst = ROOT / "frontend" / "lib" / "landing_demo.json"
    dst.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(dst, dst.stat().st_size, "bytes;", len(data["shelf"]["weeks"]), "shelf combos;", sorted(data["shelf"]["pairs"]))
