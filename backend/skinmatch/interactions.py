"""Feature 2: conflicts between a candidate product and the shelf (PRD section 5).

Only rules with status 'sourced' set the overall status; 'needs_review' rules are returned as `info`.
Same-class duplicates (same active in two products) and missing sunscreen are rule-independent checks.
"""
import csv

from . import kb

ACTIVE_FOR_SUN = {"retinoid", "aha", "bha"}  # sun-sensitising: AHA (FDA; Kaidbey 2003). Retinoid/BHA included, needs_review.
EXFOLIANTS = {"aha", "bha", "pha"}


def _rules():
    with open(kb.KB / "interaction_rules.csv", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def _classes(ingredients):
    """Active classes present in an ingredient list (normalised)."""
    ac = kb.active_class()
    return {ac[n] for n in (kb.normalise(i)[0] for i in ingredients) if n in ac}


def _slots(slot):
    return {"AM", "PM"} if slot == "both" else {slot}


def check_conflicts(shelf, candidate):
    """shelf: [{'name','ingredients','slot':'AM'|'PM'|'both','has_sunscreen':bool?}]; candidate: {'name','ingredients','slot'?}."""
    cand_cls = _classes(candidate["ingredients"])
    cand_slots = _slots(candidate.get("slot", "both"))
    conflicts, info = [], []
    for item in shelf:
        item_cls = _classes(item["ingredients"])
        shared_slots = cand_slots & _slots(item.get("slot", "both"))
        for r in _rules():
            pair = (r["class_a"], r["class_b"])
            hit = (pair[0] in cand_cls and pair[1] in item_cls) or (pair[1] in cand_cls and pair[0] in item_cls)
            if not hit:
                continue
            same_slot = bool(shared_slots)
            entry = {"candidate": candidate["name"], "shelf_item": item["name"], "classes": list(pair), "severity": r["severity"],
                     "problem": r["problem"], "solution": r["solution"], "source": r["source"], "status": r["status"],
                     "conflict_if": "dipakai bersamaan" if r["same_slot_only"] == "true" else "kapan pun",
                     "same_slot_now": same_slot}
            (conflicts if r["status"] == "sourced" else info).append(entry)
        dup = (cand_cls & item_cls) - {"niacinamide"}
        for c in sorted(dup):
            info.append({"candidate": candidate["name"], "shelf_item": item["name"], "classes": [c], "severity": "medium",
                         "problem": f"Dua produk sama-sama mengandung {c}: dosis bisa menumpuk.", "solution": "Pilih salah satu.",
                         "status": "rule_independent"})
    shelf_cls = set().union(*[_classes(i["ingredients"]) for i in shelf]) if shelf else set()
    has_sun = any(i.get("has_sunscreen") for i in shelf)
    if (cand_cls | shelf_cls) & ACTIVE_FOR_SUN and not has_sun:
        info.append({"severity": "high", "problem": "Bahan aktif (retinoid/AHA/BHA) membuat kulit lebih sensitif terhadap matahari dan rutinitas belum punya sunscreen.",
                     "solution": "Tambah sunscreen pagi. Untuk AHA: FDA dan Kaidbey 2003 (PMID 12713551).", "status": "sourced_for_aha"})
    status = "Ada konflik" if any(c["same_slot_now"] for c in conflicts) else ("Aman dengan penyesuaian jadwal" if conflicts else "Tidak ada konflik tersumber")
    return {"status": status, "conflicts": conflicts, "info": info, "schedule": propose_schedule(shelf, candidate, cand_cls)}


def propose_schedule(shelf, candidate, cand_cls):
    """Minimal proposal: retinoid -> PM 2-3 nights/week (Mon/Wed/Fri); benzoyl peroxide/vitamin C -> AM; keep shelf slots."""
    slot = "PM" if "retinoid" in cand_cls else "AM" if cand_cls & {"vitamin_c", "benzoyl_peroxide"} else candidate.get("slot", "both")
    days = ["Mon", "Wed", "Fri"] if "retinoid" in cand_cls or cand_cls & EXFOLIANTS else ["daily"]
    return {"candidate_slot": slot, "candidate_days": days,
            "note": "Mulai saat kulit tidak sedang iritasi; frekuensi awal rendah, naikkan bertahap."}
