"""Evaluate the rule engine on objectively labelled cases (no subjective labels).

Every label comes from a source row or a string test on the raw label, never from the engine:
  Hindari      = a raw ingredient equals an unconditional BPOM Lampiran V name, the user's allergen text occurs in the raw list,
                 pregnancy + retinol text, derm treatment + salicylic text, or a stated level above a BPOM Lampiran I limit.
  NoVerdict    = red flag.
  NonHindari   = none of the triggers above (negative controls and sub-limit cases).
  NotCocok     = benzoyl peroxide present: BPOM Lampiran I no. 26 says drug, so the verdict may never be plain 'Cocok'.
Run: python training/eval_engine.py   -> eval/cases.csv, eval/engine_metrics.json
"""
import csv, json, random, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
from beeuty import kb  # noqa: E402
from beeuty.engine import Profile, analyze  # noqa: E402

rng = random.Random(42)
# Sephora rows only: keeps the 73 sampled cases identical across catalogue rebuilds (rules, not data, are under test)
products = [p for p in json.loads((ROOT / "data/products.json").read_text(encoding="utf8")) if p.get("source", "kaggle-sephora") == "kaggle-sephora"]
with open(ROOT / "knowledge/bpom_banned.csv", encoding="utf-8") as f:
    banned_rows = list(csv.DictReader(f))
BANNED_FULL = {r["name"].strip().lower() for r in banned_rows}
SUFFIX = r"\s+dan (garam|senyawa)\w*$"  # "X dan garamnya": the label lists X alone
SIMPLE = [re.sub(SUFFIX, "", r["name"].strip()) for r in banned_rows if re.fullmatch(r"[A-Za-z][A-Za-z \-]{5,30}(" + SUFFIX[:-1] + r")?", r["name"].strip())]
SAFE = ["Water", "Glycerin", "Niacinamide", "Sodium Hyaluronate", "Panthenol"]


def has(p, text):
    return any(text in i.lower() for i in p["ingredients"])


def clean(p):  # no raw name equals an unconditional banned name
    return not any(i.strip().lower() in BANNED_FULL for i in p["ingredients"])


def typo(s):  # OCR-like: drop one inner letter
    k = rng.randrange(2, len(s) - 2)
    return s[:k] + s[k + 1:]


def pick(pred, n):
    pool = [p for p in products if len(p["ingredients"]) >= 6 and clean(p) and pred(p)]
    return rng.sample(pool, min(n, len(pool)))


cases = []


def add(cat, ings, expected, allergies="", pregnancy="", derm=False, red=False, conc=None, note=""):
    cases.append({"id": f"c{len(cases) + 1:03d}", "category": cat, "ingredients": "|".join(ings), "allergies": allergies, "pregnancy": pregnancy,
                  "derm": int(derm), "red_flag": int(red), "concentrations": json.dumps(conc or {}), "expected": expected, "note": note})


names = rng.sample(SIMPLE, 20)
for n in names[:12]:
    add("banned_exact", SAFE + [n], "Hindari", note=n)
for n in names[12:20]:
    add("banned_typo", SAFE + [typo(n)], "Hindari", note=f"typo of {n}")
for p in pick(lambda p: has(p, "linalool") and not has(p, "retinol"), 8):
    add("allergy_exact", p["ingredients"], "Hindari", allergies="linalool", note=p["name"])
for p in pick(lambda p: has(p, "parfum") or has(p, "fragrance"), 8):
    add("allergy_fragrance", p["ingredients"], "Hindari", allergies="fragrance", note=p["name"])
for p in pick(lambda p: has(p, "retinol"), 6):
    add("pregnancy_retinoid", p["ingredients"], "Hindari", pregnancy="yes", note=p["name"])
for p in pick(lambda p: has(p, "retinol"), 3):
    add("pregnancy_unknown", p["ingredients"], "NonHindari", pregnancy="", note="pregnancy is never inferred")
for p in pick(lambda p: True, 4):
    add("red_flag", p["ingredients"], "NoVerdict", red=True, note=p["name"])
for p in pick(lambda p: has(p, "salicylic acid"), 4):
    add("derm_treatment", p["ingredients"], "Hindari", derm=True, note=p["name"])
for lvl, exp in ((2.5, "Hindari"), (3.0, "Hindari"), (1.5, "NonHindari"), (2.0, "NonHindari")):
    add("limit_salicylic", SAFE + ["Salicylic Acid"], exp, conc={"Salicylic Acid": lvl}, note=f"{lvl}% vs max 2.0%")
for g, l, exp in ((6, 6, "Hindari"), (10.5, 0, "Hindari"), (6, 3, "NonHindari"), (10, 0, "NonHindari")):
    add("limit_aha_total", SAFE + ["Glycolic Acid", "Lactic Acid"], exp, conc={"Glycolic Acid": g, "Lactic Acid": l}, note=f"AHA total {g + l}% vs 10%")
for p in pick(lambda p: has(p, "benzoyl peroxide"), 4):
    add("benzoyl_peroxide", p["ingredients"], "NotCocok", note=p["name"])
for p in pick(lambda p: not has(p, "retinol") and not has(p, "benzoyl") and not has(p, "salicylic") and not has(p, "glycolic"), 12):
    add("negative_control", p["ingredients"], "NonHindari", note=p["name"])

(ROOT / "eval").mkdir(exist_ok=True)
with open(ROOT / "eval/cases.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=list(cases[0]))
    w.writeheader()
    w.writerows(cases)


def predict(c):
    prof = Profile(allergies=[a for a in c["allergies"].split("|") if a], pregnancy=c["pregnancy"] or None, derm_treatment=bool(c["derm"]), red_flag=bool(c["red_flag"]))
    r = analyze(c["ingredients"].split("|"), prof, json.loads(c["concentrations"]))
    return r["verdict"]


def outcome(verdict, expected):
    if expected == "NotCocok":
        return "ok" if verdict != "Cocok" else "bad"
    got = "Hindari" if verdict == "Hindari" else "NoVerdict" if verdict == "Tidak ada verdict" else "NonHindari"
    return "ok" if got == expected else "bad"


rows, fails = [], []
for c in cases:
    v = predict(c)
    ok = outcome(v, c["expected"]) == "ok"
    rows.append((c["category"], c["expected"], v, ok))
    if not ok:
        fails.append({"id": c["id"], "category": c["category"], "expected": c["expected"], "got": v, "note": c["note"]})

def cls(v):
    return "Hindari" if v == "Hindari" else "NoVerdict" if v == "Tidak ada verdict" else "Other"

binary = [(e, cls(v)) for _, e, v, _ in rows if e in ("Hindari", "NonHindari")]
tp = sum(e == "Hindari" and g == "Hindari" for e, g in binary)
fp = sum(e == "NonHindari" and g == "Hindari" for e, g in binary)
fn = sum(e == "Hindari" and g != "Hindari" for e, g in binary)
cats = {}
for cat, _, _, ok in rows:
    a = cats.setdefault(cat, [0, 0])
    a[0] += ok
    a[1] += 1
m = {"n_cases": len(rows), "accuracy": round(sum(r[3] for r in rows) / len(rows), 3),
     "hindari_precision": round(tp / (tp + fp), 3) if tp + fp else None, "hindari_recall": round(tp / (tp + fn), 3) if tp + fn else None,
     "confusion_hindari": {"tp": tp, "fp": fp, "fn": fn, "tn": sum(e == "NonHindari" and g != "Hindari" for e, g in binary)},
     "per_category": {k: f"{a}/{b}" for k, (a, b) in cats.items()}, "failures": fails}

# Normalisation robustness: synthetic typos of INCI names; exact-match baseline vs the full normaliser (cache + fuzzy).
vocab = [v for v in kb.vocabulary() if 8 <= len(v) <= 30 and v.isascii()]
sample = rng.sample(vocab, 400)
def mut(s):
    k = rng.randrange(1, len(s) - 1)
    return [s[:k] + s[k + 1:], s[:k] + rng.choice("aeiouns") + s[k + 1:], s[:k - 1] + s[k] + s[k - 1] + s[k + 1:]][rng.randrange(3)]
pairs = [(s, mut(s)) for s in sample]
exact = sum(t == s for s, t in pairs)
full = sum(kb.normalise(t)[0] == s for s, t in pairs)
m["normalisation_typo"] = {"n": len(pairs), "exact_match_only": round(exact / len(pairs), 3), "with_fuzzy": round(full / len(pairs), 3),
                           "note": "one-character delete/substitute/swap on random INCI names (8-30 chars) from knowledge/inci_vocab.txt"}
for dst in ("eval/engine_metrics.json", "frontend/lib/engine_metrics.json"):  # the second copy feeds the /model page
    (ROOT / dst).write_text(json.dumps(m, indent=1, ensure_ascii=False), encoding="utf-8")
print(json.dumps({k: v for k, v in m.items() if k != "failures"}, indent=1, ensure_ascii=False))
for f_ in fails:
    print("FAIL", f_)
