"""Prototype: locate the ingredient list in raw OCR text WITHOUT relying on the word "Ingredients", then compare with the keyword method.

Window method: split the text into comma/bullet segments, give every segment a score (+ when its words are INCI names, - when it is not),
and take the contiguous run of segments with the largest total (maximum-subarray). Uses only a word list built from the app's INCI vocabulary,
so it can be shipped to the browser (no engine call, no fuzzy search).

usage: python eval/ocr/extract_proto.py            (reads eval/ocr/lab/*.json raw outputs)
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import scorelib as S  # noqa: E402

vocab = S.kb.vocabulary()
WORDS = {w for v in vocab for w in re.findall(r"[a-z0-9][a-z0-9\-]{2,}", v.lower())}
NAMES = {re.sub(r"\s+", " ", v.lower()) for v in vocab}


def keyword_method(raw):
    """Python port of extractIngredients + cleanTokens (frontend/lib/ocr.ts)."""
    t = re.sub(r"-\s*\n\s*", "", raw)
    t = re.sub(r"\s*\n\s*", " ", t)
    t = re.sub(r"\s+", " ", t).strip()
    m = re.search(r"(ingredients?|komposisi|bahan)\s*[:;.]?\s*", t, re.I)
    if m:
        t = t[m.end():]
    e = re.search(r"\b(warning|caution|peringatan|how to use|cara pakai|directions|dist(ributed)? by|made in|batch|exp\b|best before)", t, re.I)
    if e:
        t = t[:e.start()]
    t = re.sub(r"[|_]+", " ", t)
    t = re.sub(r"\s+,", ",", t)
    t = re.sub(r"\s+", " ", t)
    t = re.sub(r"[.\s]+$", "", t).strip()
    toks = re.split(r"[,;·•]|\.\s(?=[A-Z])", t)
    out = []
    for x in toks:
        x = re.sub(r"[^\w\s\-/().'+]", " ", x)
        x = re.sub(r"\s+", " ", x).strip()
        if len(x) >= 3 and re.search(r"[A-Za-z]{3}", x):
            out.append(x)
    return out


def segments(raw):
    t = re.sub(r"-\s*\n\s*", "", raw)  # hyphenated line breaks
    t = re.sub(r"[•·●▪◦*�|]", ",", t)  # bullets and OCR debris used as separators
    t = re.sub(r"\n{2,}", ",", t)  # paragraph breaks end a list
    t = re.sub(r"\s*\n\s*", " ", t)
    parts = re.split(r"[,;]|\.\s(?=[A-Z])", t)
    segs = []
    for p in parts:
        p = re.sub(r"[^\w\s\-/().'+%]", " ", p)
        p = re.sub(r"\s+", " ", p).strip(" .-")
        if p:
            segs.append(p)
    return segs


def seg_score(s):
    low = s.lower()
    if low in NAMES or re.sub(r"\s*\(.*?\)", "", low).strip() in NAMES:
        return 1.0
    words = re.findall(r"[a-z0-9][a-z0-9\-]{2,}", low)
    if not words:
        return -1.0
    hit = sum(w in WORDS for w in words) / len(words)
    letters = sum(c.isalpha() for c in s) / max(1, len(s))
    if hit >= 0.99:
        return 0.8
    if hit >= 0.5:
        return 0.3
    if letters >= 0.85 and 3 <= len(s) <= 45 and len(words) <= 5 and hit > 0:
        return -0.2
    return -1.0


def window_method(raw, min_total=3.0):
    segs = segments(raw)
    if not segs:
        return []
    sc = [seg_score(s) for s in segs]
    best, bs, be, cur, cs = -1e9, 0, 0, 0.0, 0
    for i, v in enumerate(sc):
        if cur <= 0:
            cur, cs = 0.0, i
        cur += v
        if cur > best:
            best, bs, be = cur, cs, i
    if best < min_total:
        return []
    # trim leading/trailing weak segments
    while bs < be and sc[bs] < 0.3:
        bs += 1
    while be > bs and sc[be] < 0.3:
        be -= 1
    return segs[bs:be + 1]


def hybrid(raw):
    """Keyword list when it looks like a list (most tokens are INCI-like), otherwise the window."""
    k = keyword_method(raw)
    if k:
        good = sum(seg_score(t) >= 0.3 for t in k)
        if good >= 8 and good / len(k) >= 0.6:
            return k
    w = window_method(raw)
    return w if len(w) >= 4 else k


if __name__ == "__main__":
    runs = {}
    for p in sorted((S.ROOT / "eval/ocr/lab").glob("img*.json")):
        d = json.loads(p.read_text(encoding="utf-8"))
        for v, o in d.items():
            if isinstance(o, dict) and "raw" in o:
                runs.setdefault(v, {})[p.stem + ".jpeg"] = o["raw"]
    methods = {"keyword (sekarang)": keyword_method, "window": window_method, "hybrid": hybrid}
    print(f"{'varian':16}" + "".join(f"{m:>34}" for m in methods))
    for v in runs:
        cells = []
        for m, fn in methods.items():
            _, r = S.evaluate({f: ", ".join(fn(raw)) for f, raw in runs[v].items()})
            o = r["overall"]
            cells.append(f"R {o['recall_engine']['mean']:.2f} P {o['precision_full_only']['mean']:.2f} U {o['unknown_rate']['mean']:.2f}")
        print(f"{v:16}" + "".join(f"{c:>34}" for c in cells))
    files = sorted(next(iter(runs.values())))
    print("\nPilih otomatis (varian dengan token terkenal terbanyak) per metode ekstraksi:")
    for m, fn in methods.items():
        texts = {v: {f: ", ".join(fn(raw)) for f, raw in runs[v].items()} for v in runs}
        pick = {f: max((texts[v][f] for v in texts), key=S.known_count) for f in files}
        _, r = S.evaluate(pick)
        o = r["overall"]
        print(f"  {m:20} recall {S.fmt(o['recall_engine'])} presisi {S.fmt(o['precision_full_only'])} tak dikenal {S.fmt(o['unknown_rate'])} >=50%: {o['usable_ge_50']} >=80%: {o['usable_ge_80']}")
