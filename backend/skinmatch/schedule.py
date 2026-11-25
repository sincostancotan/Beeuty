"""Feature 4: weekly AM/PM schedule from the shelf (PRD section 7). Placement uses active classes; conflicts reuse the F2 matrix.

Product order inside a slot follows shelf order with sunscreen last: shelf items have no category field yet.
"""
from itertools import combinations

from . import interactions

EXFOLIANTS = interactions.EXFOLIANTS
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


def _domain(cls, slot):
    """Candidate (slots, days) placements for one product, most preferred first (so the first solution equals the classic layout)."""
    if "retinoid" in cls:  # <=3 nights, no two adjacent (circular week); Mon/Wed/Fri preferred
        sets = [c for c in combinations(range(7), 3) if all((b - a) % 7 not in (1, 6) for a, b in combinations(c, 2))]
        sets.sort(key=lambda c: c != tuple(RETINOID_DAYS))
        return [(("PM",), c) for c in sets]
    if cls & EXFOLIANTS:  # one night a week, Sat first
        return [(("PM",), (d,)) for d in EXFOLIANT_POOL + [d for d in ALL if d not in EXFOLIANT_POOL]]
    if cls & {"benzoyl_peroxide", "vitamin_c"}:
        return [(("AM",), tuple(ALL))]
    return [(tuple(sorted(interactions._slots(slot))), tuple(ALL))]


def _clash(ca, cb, rules):
    """Same rule the warnings use: shared active class (not niacinamide) or a rule between the two classes."""
    if (ca & cb) - {"niacinamide"}:
        return True
    if ca & EXFOLIANTS and cb & {"retinoid"} or cb & EXFOLIANTS and ca & {"retinoid"}:
        return True
    return any((r["class_a"] in ca and r["class_b"] in cb) or (r["class_b"] in ca and r["class_a"] in cb) for r in rules)


def _compatible(pa, pb, rules):
    (ca, (sa, da)), (cb, (sb, db)) = pa, pb
    if not _clash(ca, cb, rules):
        return True
    if set(sa) & set(sb) and set(da) & set(db):
        return False
    return not ("retinoid" in ca and "retinoid" in cb and any((x - y) % 7 in (1, 6) for x in da for y in db))


def solve(items, rules, limit=20000):
    """Backtracking CSP with MRV. items: [(classes, domain)]. -> list of chosen options (one per item) or None."""
    n, chosen, nodes = len(items), {}, [0]

    def ok(i, v):
        return all(_compatible((items[i][0], v), (items[j][0], chosen[j]), rules) for j in chosen)

    def go():
        if len(chosen) == n:
            return True
        if nodes[0] > limit:
            return False
        nodes[0] += 1
        opts = {i: [v for v in items[i][1] if ok(i, v)] for i in range(n) if i not in chosen}
        i = min(opts, key=lambda k: len(opts[k]))  # most constrained product first
        for v in opts[i]:
            chosen[i] = v
            if go():
                return True
            del chosen[i]
        return False

    return [chosen[i] for i in range(n)] if go() else None


def build_week(shelf):
    week = [{"day": d, "AM": [], "PM": []} for d in DAYS]
    rules = interactions._rules()
    items = [(interactions._classes(p["ingredients"]), _domain(interactions._classes(p["ingredients"]), p.get("slot", "both"))) for p in shelf]
    plan = solve(items, rules)
    solver = "csp" if plan is not None else "fallback"
    if plan is None:  # no conflict-free layout exists: use the fixed layout and let the warnings explain what clashes
        exfo_i, plan = 0, []
        for p, (cls, _) in zip(shelf, items):
            slots, days, exfo_i = _place(cls, p.get("slot", "both"), exfo_i)
            plan.append((tuple(slots), tuple(days)))
    for p, (cls, _), (slots, days) in zip(shelf, items, plan):
        for s in slots:
            for d in days:
                week[d][s].append({"name": p["name"], "classes": sorted(cls), "sunscreen": bool(p.get("has_sunscreen"))})
    for day in week:
        for s in ("AM", "PM"):
            day[s].sort(key=lambda x: x["sunscreen"])  # stable: sunscreen last
    return {"days": week, "warnings": _warnings(week, shelf), "solver": solver}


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
