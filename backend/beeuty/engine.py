"""Rule engine v0 (PRD section 8). Deterministic and explainable; an LLM never decides the verdict.

Order: red flags -> hard rules (override score) -> score. Weights are hypotheses to be tuned on the 50 labelled cases.
Comedogenic/irritancy ratings are NOT used yet: no machine-readable sourced table exists (Fulton 1984 is a PDF).
Interaction rules marked needs_review never change the verdict; they are returned as info only.
"""
from dataclasses import dataclass, field

from . import kb

RULES_VERSION = "0.1"
IRRITANT_CLASSES = {"retinoid", "aha", "bha", "benzoyl_peroxide", "pha"}
PREGNANCY_CLASSES = {"retinoid", "hydroquinone"}  # Rau 2024 (PMID 38453786); Alali 2026 (PMID 42564875)
DISCLAIMER = "Hasil ini informasi edukatif, bukan diagnosis medis. Konsultasikan ke dokter spesialis kulit untuk kondisi yang mengganggu."


def _is_fragrance(n):
    """Label variants: parfum, fragrance, fragrance/parfum, natural fragrance, parfum of vanilla."""
    return "parfum" in n or "fragrance" in n


def position_weight(i):
    """PRD: INCI order as a concentration proxy (positions 1-5: 1.0, 6-10: 0.7, rest: 0.4)."""
    return 1.0 if i < 5 else 0.7 if i < 10 else 0.4


@dataclass
class Profile:
    allergies: list = field(default_factory=list)  # free text, e.g. ["fragrance", "linalool"]
    pregnancy: str = None  # "yes" | "no" | None (prefer not to say). Never inferred from HPHT.
    derm_treatment: bool = False
    irritated: bool = False  # from check-in tags: perih/panas/gatal/kemerahan
    acne_level: int = None  # model C class (Hayashi): 0 mild, 1 moderate, 2 severe, 3 very severe; None = no acne or unknown
    red_flag: bool = False  # nodular/cystic acne, open wounds, ...


def analyze(raw_ingredients, profile: Profile, concentrations=None):
    """concentrations: optional {raw or INCI name: percent} that the user copied from the label.
    INCI lists carry no percentages, so BPOM maximum levels are only enforced when the user supplies them."""
    items, unknown = [], 0
    for i, raw in enumerate(raw_ingredients):
        inci, how = kb.normalise(raw)
        unknown += how == "unknown"
        items.append({"raw": raw, "inci": inci, "match": how, "pos": i, "cls": kb.active_class().get(inci),
                      **({"info": kb.ingredient_info()[inci]} if inci in kb.ingredient_info() else {})})
    out = {"rules_version": RULES_VERSION, "disclaimer": DISCLAIMER, "ingredients": items,
           "unknown_count": unknown, "reasons": [], "info": []}

    if profile.red_flag:  # no product verdict at all
        return {**out, "verdict": "Tidak ada verdict", "score": None,
                "reasons": ["Terdeteksi tanda kondisi berat. Temui dokter spesialis kulit (SpKK/SpDVE); sistem tidak memberi verdict produk."]}

    hard, drug_note = [], []
    ban, allg, lim = kb.banned(), kb.allergens(), kb.restricted()
    conc = {kb.normalise(k)[0]: float(v) for k, v in (concentrations or {}).items()}
    aha_total = sum(v for k, v in conc.items() if k in lim and lim[k]["bpom_no"] == "52")  # entry 52 limits AHA as a total
    for it in items:
        row = lim.get(it["inci"])
        if not row:
            continue
        ref = f"BPOM 25/2025 Lampiran I no. {row['bpom_no']}, hlm. {row['page']}"
        if row["rule"] == "nails_only":
            drug_note.append(f"{it['raw']}: {row['note']} ({ref}). Tanyakan apoteker/dokter sebelum memakai.")
            continue
        level = aha_total if row["bpom_no"] == "52" else conc.get(it["inci"])
        if level is not None and level > float(row["max_pct"]):
            hard.append(f"{it['raw']}: kadar {level}% melebihi batas {row['max_pct']}% ({ref}).")
        else:
            out["info"].append(f"{it['raw']}: {row['note']} ({ref}). Kadar tidak tertulis di daftar INCI; cek label.")
    user_allergies = {kb.ALIASES.get(kb.norm(a), kb.norm(a)) for a in profile.allergies}
    wants_fragrance = bool(user_allergies & {"parfum", "fragrance"})
    for it in items:
        n = it["inci"]
        if n in ban:
            hard.append(f"{it['raw']}: bahan dilarang untuk kosmetik di Indonesia (Peraturan BPOM 25/2025, Lampiran V no. {ban[n]}).")
        if n in user_allergies:
            hard.append(f"{it['raw']}: ada di daftar alergi kamu.")
        elif wants_fragrance and (_is_fragrance(n) or n in allg):
            hard.append(f"{it['raw']}: bagian dari fragrance/pewangi, yang kamu catat sebagai alergi.")
        if profile.pregnancy == "yes" and it["cls"] in PREGNANCY_CLASSES:
            hard.append(f"{it['raw']}: {it['cls']} tidak direkomendasikan saat hamil/menyusui. Konsultasikan ke dokter.")
        # PRD says "any active". Niacinamide is excluded because it is in most moisturisers; needs_review by the advisor.
        if profile.derm_treatment and it["cls"] and it["cls"] != "niacinamide":
            hard.append(f"{it['raw']}: bahan aktif; kamu sedang dalam perawatan dokter kulit, tanyakan ke dokter yang meresepkan.")
    if hard:
        return {**out, "verdict": "Hindari", "score": None, "reasons": hard[:3], "hard_rules": hard}
    if drug_note:  # a drug in a cosmetic-style product: not "Hindari", but never "Cocok" without a pharmacist
        out["info"] = drug_note + out["info"]

    score, notes = 100.0, []
    for it in items:
        if it["match"] == "unknown":
            continue
        w = position_weight(it["pos"])
        if it["cls"] in IRRITANT_CLASSES:
            score -= (25 if profile.irritated else 8) * w
            notes.append(f"{it['raw']} ({it['cls']}): bisa mengiritasi{', kulitmu sedang iritasi' if profile.irritated else ''}; kenalkan bertahap.")
        if it["inci"] in allg or _is_fragrance(it["inci"]):
            score -= (10 if profile.irritated else 4) * w
            notes.append(f"{it['raw']}: pewangi/alergen umum, wajib tercantum di label (EU 1223/2009 Annex III).")
        if it["cls"] == "niacinamide":
            score += 3 * w
    if profile.acne_level is not None and profile.acne_level >= 1 and any(i["cls"] in IRRITANT_CLASSES for i in items):
        score -= 10
        notes.append("Jerawat tingkat sedang-berat terdeteksi: hindari menambah bahan aktif kuat tanpa saran dokter.")
    score = max(0.0, min(100.0, score))
    if any(i["cls"] in {"retinoid", "aha", "bha"} for i in items):
        out["info"].append("Bahan ini membuat kulit lebih sensitif terhadap matahari: wajib sunscreen pagi (FDA AHA; Kaidbey 2003, PMID 12713551).")
    verdict = "Cocok" if score >= 75 else "Cocok dengan catatan" if score >= 50 else "Kurang disarankan saat ini"
    if verdict == "Cocok" and (drug_note or any(i["cls"] in IRRITANT_CLASSES for i in items)):
        verdict = "Cocok dengan catatan"  # PRD: active ingredients need gradual introduction
    if items and unknown / len(items) > 0.30:
        out["info"].append("Lebih dari 30% bahan tidak dikenal: verdict diberi label 'data kurang'.")
        out["data_kurang"] = True
    return {**out, "verdict": verdict, "score": round(score, 1), "reasons": notes[:3]}
