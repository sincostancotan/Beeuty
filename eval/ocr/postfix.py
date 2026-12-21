"""Post-processing of OCR text before the comma split, applied the same way to every engine, plus F1 per variant.

Rules (each repairs an error seen in the OCR output, not in the answer key):
  1. line-break hyphen: "Acr- ylate" -> "Acrylate" (INCI lists wrap mid-word on small labels)
  2. dropped comma between glued names: "WaterDibutyl" -> "Water, Dibutyl", "Clycerin1.2-Hexanediol" -> "Clycerin, 1.2-Hexanediol",
     "Crosspolymer-5Ethyhexylglycerin" -> "Crosspolymer-5, Ethyhexylglycerin". INCI names never glue a lower-case letter to a capital
     or a digit, so a glue point is a missing ", ".
  3. cut to the ingredient list: keep text after the first "ingredients" heading when there is one (drops marketing copy).
Caveat: the rules were written after looking at OCR output of these same 28 photos, so the scores below are optimistic until a
held-out photo set is scored.

usage: python eval/ocr/postfix.py   (reads eval/ocr/lab/img*.json, writes <variant>+fix entries, prints the table)
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import scorelib as S  # noqa: E402

LAB = S.ROOT / "eval/ocr/lab"
VARIANTS = ["L_skew3200_bothpol", "R_pp_default", "R_en", "R_en_det", "R_en_det_prep", "R_en_det_blk", "R_en_det_prep_blk"]


def fix(text):
    t = re.sub(r"([a-z])- ([a-z])", r"\1\2", text)
    t = re.sub(r"([a-z])(?=[A-Z][a-z])", r"\1, ", t)
    t = re.sub(r"([a-z])(?=\d)", r"\1, ", t)
    t = re.sub(r"(\d)(?=[A-Z][a-z])", r"\1, ", t)
    m = list(re.finditer(r"in[cg]red[il1]ents?\s*[:;.]?\s*", t, re.I))
    return t[m[0].end():] if m else t


assert fix("WaterDibutyl Adipate") == "Water, Dibutyl Adipate"
assert fix("Clycerin1.2-Hexanediol") == "Clycerin, 1.2-Hexanediol"
assert fix("Poly C10-30 Alkyl Acr- ylate") == "Poly C10-30 Alkyl Acrylate"
assert fix("Crosspolymer-5Ethyhexylglycerin") == "Crosspolymer-5, Ethyhexylglycerin"
assert fix("Sun serum INGREDIENTS Water, Glycerin") == fix("Sun INCREDIENTS: Water, Glycerin") == "Water, Glycerin"


def f1(r):
    p, rc = r["precision"], r["recall_engine"]
    return None if p is None or rc is None else (0.0 if p + rc == 0 else 2 * p * rc / (p + rc))


def main():
    rows, key = {}, {l["file"].split(".")[0]: l for l in S.LABELS if l["scope"] != "none"}
    for lab in sorted(LAB.glob("img*.json")):
        d = json.loads(lab.read_text(encoding="utf-8"))
        for v in VARIANTS:
            if v in d:
                d[v + "+fix"] = {"text": fix(d[v]["text"])}
        lab.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
        if lab.stem not in key:
            continue
        for v in VARIANTS + [v + "+fix" for v in VARIANTS]:
            if v in d:
                r = S.score_image(key[lab.stem], d[v]["text"])
                r["f1"] = f1(r)
                rows.setdefault(v, []).append(r)
    print(f"{'variant':24}{'recall':>22}{'presisi (full)':>22}{'F1 (full)':>22}")
    for v, rs in rows.items():
        cells = [S.boot(rs, k) for k in ("recall_engine", "precision", "f1")]
        print(f"{v:24}" + "".join(f"{c['mean']:.2f} [{c['ci95'][0]:.2f}-{c['ci95'][1]:.2f}] n={c['n_images']:<3}".rjust(22) for c in cells))


if __name__ == "__main__":
    main()
