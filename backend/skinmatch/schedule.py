"""Feature 4: weekly AM/PM schedule from the shelf (PRD section 7). Placement uses active classes; conflicts reuse the F2 matrix.

Product order inside a slot follows shelf order with sunscreen last: shelf items have no category field yet.
"""
from . import interactions

DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]
RETINOID_DAYS = [0, 2, 4]  # Mon/Wed/Fri
EXFOLIANT_POOL = [5, 1, 6]  # Sat first (PRD example), then Tue, Sun: never on a retinoid night
ALL = list(range(7))


def _place(cls, slot, exfo_i):
    """-> (slots, days, next exfoliant index). Retinoid/exfoliant PM only; BP and vitamin C AM only (Martin 1998 for BP/retinoid)."""
    if "retinoid" in cls:
        return {"PM"}, RETINOID_DAYS, exfo_i
    if cls & {"aha", "bha", "pha"}:
        return {"PM"}, [EXFOLIANT_POOL[exfo_i % len(EXFOLIANT_POOL)]], exfo_i + 1
    if cls & {"benzoyl_peroxide", "vitamin_c"}:
        return {"AM"}, ALL, exfo_i
    return interactions._slots(slot), ALL, exfo_i


def build_week(shelf):
    week = [{"day": d, "AM": [], "PM": []} for d in DAYS]
    exfo_i = 0
    for p in shelf:
        cls = interactions._classes(p["ingredients"])
        slots, days, exfo_i = _place(cls, p.get("slot", "both"), exfo_i)
        for s in slots:
            for d in days:
                week[d][s].append({"name": p["name"], "classes": sorted(cls), "sunscreen": bool(p.get("has_sunscreen"))})
    for day in week:
        for s in ("AM", "PM"):
            day[s].sort(key=lambda x: x["sunscreen"])  # stable: sunscreen last
    return {"days": week, "warnings": _warnings(week, shelf)}


def _warnings(week, shelf):
    out, rules, seen = [], interactions._rules(), set()
    for day in week:
        for s in ("AM", "PM"):
            items = day[s]
            for i, a in enumerate(items):
                for b in items[i + 1:]:
                    for c in sorted((set(a["classes"]) & set(b["classes"])) - {"niacinamide"}):
                        key = (a["name"], b["name"], s, c)
                        if key not in seen:
                            seen.add(key)
                            out.append({"day": day["day"], "slot": s, "products": [a["name"], b["name"]], "status": "rule_independent",
                                        "problem": f"Dua produk sama-sama mengandung {c} pada waktu yang sama: dosis bisa menumpuk.", "source": ""})
                    for r in rules:
                        pair = {r["class_a"], r["class_b"]}
                        if (r["class_a"] in a["classes"] and r["class_b"] in b["classes"]) or (r["class_b"] in a["classes"] and r["class_a"] in b["classes"]):
                            key = (a["name"], b["name"], s, tuple(sorted(pair)))
                            if key not in seen:
                                seen.add(key)
                                out.append({"day": day["day"], "slot": s, "products": [a["name"], b["name"]], "problem": r["problem"],
                                            "status": r["status"], "source": r["source"]})
    cls = set().union(*[interactions._classes(p["ingredients"]) for p in shelf]) if shelf else set()
    if cls & interactions.ACTIVE_FOR_SUN and not any(p.get("has_sunscreen") for p in shelf):
        out.append({"day": None, "slot": "AM", "products": [], "problem": "Ada bahan aktif yang membuat kulit lebih sensitif terhadap matahari, tetapi rak belum punya sunscreen.",
                    "status": "rule_independent", "source": "FDA AHA; Kaidbey 2003 (PMID 12713551)"})
    return out
