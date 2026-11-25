"""Feature code for model F, shared by training and the backend (must stay identical)."""
import re

LABELS = ["Combination", "Dry", "Normal", "Oily", "Sensitive"]


def clean(s):
    s = re.sub(r"\s+", " ", str(s).lower())
    s = re.sub(r"^.*?ingredients?:", "", s).strip()
    return re.sub(r"\s*,\s*", ",", s).strip(" .,")


def position_weight(i):
    """PRD section 8: INCI order as a concentration proxy (1-5: 1.0, 6-10: 0.7, rest: 0.4)."""
    return 1.0 if i < 5 else 0.7 if i < 10 else 0.4


def featurize(text, positional=True):
    feats = {}
    for i, tok in enumerate(t.strip() for t in text.split(",")):
        if tok:
            feats[tok] = max(feats.get(tok, 0.0), position_weight(i) if positional else 1.0)
    return feats


assert featurize("water,glycerin,a,b,c,d") == {"water": 1.0, "glycerin": 1.0, "a": 1.0, "b": 1.0, "c": 1.0, "d": 0.7}
