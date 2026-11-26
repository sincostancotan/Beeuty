"""Score the label-photo OCR against eval/ocr/labels.json.

usage: python eval/ocr/score.py [raw_dir] [out_json]      (default: eval/ocr/raw_base -> eval/ocr/metrics_base.json)

A ground-truth token counts as FOUND when some OCR token
  raw    : matches it after lower-casing/whitespace cleanup with similarity >= 90 (what the user sees in the text box), or
  engine : normalises to the same INCI name through the app's own normaliser (fuzzy vocabulary match), i.e. after the correction the app applies.
Precision is only reported for photos whose whole list is in the key (scope "full"); for partial keys the OCR may read more than was keyed.
"unknown" is the share of OCR tokens the normaliser cannot map to a known INCI name: the app flags those for the user to fix (PRD: <= 30% edited).
Bootstrap = resampling images (not tokens), 2000 draws, seed 42.
"""
import json
import random
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))
from beeuty import kb  # noqa: E402

try:
    from rapidfuzz import fuzz
    ratio = lambda a, b: fuzz.ratio(a, b)
except ImportError:  # same scoring as rapidfuzz, pure python
    ratio = kb._indel_ratio

RAW = ROOT / (sys.argv[1] if len(sys.argv) > 1 else "eval/ocr/raw_base")
OUT = ROOT / (sys.argv[2] if len(sys.argv) > 2 else "eval/ocr/metrics_base.json")
labels = json.loads((ROOT / "eval/ocr/labels.json").read_text(encoding="utf-8"))


def clean(s):
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9/\-(),.+ ]", " ", s.lower())).strip()


def inci(tok):
    n, how = kb.normalise(tok)
    return n, how


rows = []
for r in labels:
    p = RAW / (r["file"].replace(".jpeg", ".json"))
    if not p.exists():
        continue
    o = json.loads(p.read_text(encoding="utf-8"))
    ocr = [t.strip() for t in o["text"].split(",") if t.strip()]
    gt = r["gt"]
    og = [(t, clean(t), inci(t)) for t in ocr]
    gg = [(t, clean(t), inci(t)) for t in gt]
    raw_found, eng_found = [], []
    for g, gc, (gi, ghow) in gg:
        rf = any(ratio(gc, oc) >= 90 for _, oc, _ in og)
        ef = rf or any(oi == gi and ohow != "unknown" for _, _, (oi, ohow) in og) or any(ratio(clean(gi), clean(oi)) >= 94 for _, _, (oi, ohow) in og if ohow != "unknown")
        raw_found.append(rf)
        eng_found.append(ef)
    supported = [any(ratio(oc, gc) >= 90 or (oi == gi and ohow != "unknown" and ghow != "unknown") for _, gc, (gi, ghow) in gg) for _, oc, (oi, ohow) in og]
    unknown = [ohow == "unknown" for _, _, (oi, ohow) in og]
    rows.append({
        "file": r["file"], "product": r["product"], "tags": r["tags"], "scope": r["scope"], "n_gt": len(gt), "n_ocr": len(ocr), "seconds": o["seconds"],
        "recall_raw": sum(raw_found) / len(gt) if gt else None, "recall_engine": sum(eng_found) / len(gt) if gt else None,
        "precision": (sum(supported) / len(ocr) if ocr else 0.0) if r["scope"] == "full" else None,
        "unknown_rate": sum(unknown) / len(ocr) if ocr else None, "status": o["status"][:30],
        "missed": [g for (g, _, _), f in zip(gg, eng_found) if not f][:12],
    })

pos = [x for x in rows if x["n_gt"]]
mean = lambda v: sum(v) / len(v) if v else None
rng = random.Random(42)


def boot(sel, key):
    v = [x[key] for x in sel if x[key] is not None]
    if not v:
        return None
    ms = sorted(mean([rng.choice(v) for _ in v]) for _ in range(2000))
    return {"mean": round(mean(v), 3), "ci95": [round(ms[50], 3), round(ms[1949], 3)], "n_images": len(v)}


def summary(sel):
    gt = sum(x["n_gt"] for x in sel)
    return {
        "recall_raw": boot(sel, "recall_raw"), "recall_engine": boot(sel, "recall_engine"), "precision_full_only": boot(sel, "precision"), "unknown_rate": boot(sel, "unknown_rate"),
        "micro_recall_engine": round(sum(x["recall_engine"] * x["n_gt"] for x in sel) / gt, 3) if gt else None,
        "usable_ge_50": round(mean([x["recall_engine"] >= 0.5 for x in sel]), 3) if sel else None, "usable_ge_80": round(mean([x["recall_engine"] >= 0.8 for x in sel]), 3) if sel else None,
    }


tags = ["dark", "curved", "glare", "exp_overlap", "tilted", "small", "reverse", "blur", "lowc"]
by_tag = {t: summary([x for x in pos if t in x["tags"]]) for t in tags if any(t in x["tags"] for x in pos)}
clean_set = [x for x in pos if not x["tags"]]
neg = [x for x in rows if not x["n_gt"]]
res = {"n_images": len(rows), "n_with_key": len(pos), "n_products": len({x["product"] for x in rows}), "overall": summary(pos), "clean_photos": summary(clean_set) if clean_set else None,
       "by_condition": by_tag, "no_list_photo": [{"file": x["file"], "tokens_read": x["n_ocr"], "unknown_rate": x["unknown_rate"]} for x in neg],
       "median_seconds": sorted(x["seconds"] for x in rows)[len(rows) // 2] if rows else None, "per_image": rows}
OUT.write_text(json.dumps(res, indent=1, ensure_ascii=False), encoding="utf-8")

f = lambda b: f"{b['mean']:.2f} [{b['ci95'][0]:.2f}-{b['ci95'][1]:.2f}]" if b else "-"
print(f"{res['n_images']} foto, {res['n_with_key']} dengan kunci, {res['n_products']} produk, median {res['median_seconds']} s/foto")
o = res["overall"]
print(f"OVERALL  recall mentah {f(o['recall_raw'])} | recall setelah koreksi {f(o['recall_engine'])} | presisi {f(o['precision_full_only'])} | tak dikenal {f(o['unknown_rate'])} | >=50%: {o['usable_ge_50']} >=80%: {o['usable_ge_80']}")
for t, s in by_tag.items():
    print(f"  {t:12} n={s['recall_engine']['n_images']:2}  recall mentah {f(s['recall_raw'])}  koreksi {f(s['recall_engine'])}  tak dikenal {f(s['unknown_rate'])}")
print("foto tanpa daftar:", res["no_list_photo"])
print(f"{'file':11}{'produk':26}{'gt':>4}{'ocr':>5}{'raw':>6}{'eng':>6}{'prec':>6}{'unk':>6}  tags")
for x in rows:
    print(f"{x['file']:11}{x['product'][:25]:26}{x['n_gt']:>4}{x['n_ocr']:>5}{(x['recall_raw'] if x['recall_raw'] is not None else -1):>6.2f}{(x['recall_engine'] if x['recall_engine'] is not None else -1):>6.2f}{(x['precision'] if x['precision'] is not None else -1):>6.2f}{(x['unknown_rate'] if x['unknown_rate'] is not None else -1):>6.2f}  {','.join(x['tags'])}")
