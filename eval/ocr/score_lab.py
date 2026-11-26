"""Compare every OCR variant from the lab (eval/ocr/lab/*.json) on the same photos, and simulate picking the best variant per photo without ground truth.

usage: python eval/ocr/score_lab.py
Selection rule (no ground truth needed, so it can run in the browser): among the passes, take the one whose text contains the most tokens that the
engine maps to a known INCI name ("known"). Oracle = best variant per photo with the answer key (an upper bound, not a real result).
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import scorelib as S  # noqa: E402

LAB = S.ROOT / "eval/ocr/lab"
runs = {}
for p in sorted(LAB.glob("img*.json")):
    d = json.loads(p.read_text(encoding="utf-8"))
    for v, o in d.items():
        if isinstance(o, dict) and "text" in o:
            runs.setdefault(v, {})[p.stem + ".jpeg"] = o["text"]
names = list(runs)
print("variants:", names, "| images:", len(next(iter(runs.values()))))

print(f"\n{'variant':16}{'recall mentah':>16}{'recall koreksi':>20}{'presisi':>20}{'tak dikenal':>20}{'>=50%':>7}{'>=80%':>7}")
for v in names:
    if "~alt" in v:
        continue  # exists only for photos with ambiguous polarity; used as extra candidates in the selection below
    _, r = S.evaluate(runs[v])
    o = r["overall"]
    print(f"{v:16}{S.fmt(o['recall_raw']):>16}{S.fmt(o['recall_engine']):>20}{S.fmt(o['precision_full_only']):>20}{S.fmt(o['unknown_rate']):>20}{o['usable_ge_50']:>7}{o['usable_ge_80']:>7}")

files = sorted(next(iter(runs.values())))


def pick(cands):
    out = {}
    for f in files:
        out[f] = max((runs[v][f] for v in cands if f in runs[v]), key=lambda t: S.known_count(t))
    return out


def oracle(cands):
    out = {}
    lab = {r["file"]: r for r in S.LABELS}
    for f in files:
        out[f] = max((runs[v][f] for v in cands if f in runs[v]), key=lambda t: (S.score_image(lab[f], t)["recall_engine"] or 0))
    return out


print("\nselection by known-INCI count over candidate sets:")
sets = {"A+B (kondisi sekarang)": ["A_base", "B_otsu"]} if "B_otsu" in runs else {}
if "A_base" in runs and "D_skew" in runs:
    sets["A+D"] = ["A_base", "D_skew"]
sets["semua varian"] = names
sets["E + L + alt"] = ["E_skew3200", "L_skew3200_bothpol", "L_skew3200_bothpol~alt"]
for label, cands in sets.items():
    cands = [c for c in cands if c in runs]
    if len(cands) < 2:
        continue
    _, r = S.evaluate(pick(cands))
    _, ro = S.evaluate(oracle(cands))
    o = r["overall"]
    print(f"  {label:26} dipilih otomatis: recall koreksi {S.fmt(o['recall_engine'])} presisi {S.fmt(o['precision_full_only'])} tak dikenal {S.fmt(o['unknown_rate'])} | batas atas (oracle) {ro['overall']['recall_engine']['mean']:.2f}")
