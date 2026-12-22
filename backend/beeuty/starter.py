"""Feature 3: beginner routine (PRD section 6). Rule-based, at most 4 products, never retinoid/AHA.

Only generic product guidance (texture, ingredients to look for/avoid). There is no product database yet, so no brand examples.
Ingredient mapping follows the PRD table (condition -> texture/support/avoid); it is a design hypothesis, not a cited guideline.
"""
from . import kb

# skin type -> (texture, supporting ingredients, avoid)
BY_TYPE = {
    "oily": ("gel / berbasis air, non-comedogenic", ["niacinamide", "zinc"], ["minyak berat", "butter di wajah"]),
    "dry": ("krim", ["ceramide", "glycerin", "hyaluronic acid"], ["cleanser dengan SLS", "alcohol denat tinggi"]),
    "combination": ("gel-cream", ["niacinamide", "hyaluronic acid"], ["produk sangat oklusif di T-zone"]),
    "normal": ("lotion / gel-cream ringan", ["glycerin", "hyaluronic acid"], []),  # not in PRD table: assumption
}
GENTLE = ("krim ringan, fragrance-free", ["centella asiatica", "panthenol", "ceramide"], ["semua exfoliant", "fragrance", "essential oil"])
EDU = [
    "Patch test: oles sedikit produk baru di lipatan siku atau belakang telinga, tunggu 24 jam sebelum ke wajah.",
    "Sunscreen untuk wajah: pakai sedikitnya 1 sendok teh (sepanjang jari telunjuk dan jari tengah), dan jangan lupa leher serta telinga (AAD, \"How to apply sunscreen\").",
    "Pakai ulang sunscreen setiap dua jam, dan segera setelah berenang atau berkeringat (AAD).",
]


def _allowed(items, allergies):
    """Drop supporting ingredients the user listed as an allergy."""
    bad = {kb.normalise(a)[0] for a in allergies} | {a.strip().lower() for a in allergies}
    return [i for i in items if i not in bad and kb.normalise(i)[0] not in bad]


def starter(skin_type, concerns=(), sensitive=False, allergies=(), pregnancy=None, derm_treatment=False, acne_level=None, red_flag=False):
    if red_flag:
        return {"status": "dokter", "steps": {"AM": [], "PM": []}, "timeline": [], "education": [],
                "notes": ["Terdeteksi tanda kondisi berat. Temui dokter spesialis kulit (SpKK/SpDVE); sistem tidak memberi rutinitas."]}
    concerns = set(concerns)
    gentle = sensitive or "redness" in concerns
    texture, support, avoid = GENTLE if gentle else BY_TYPE[skin_type]
    support = _allowed(support, allergies)
    avoid = list(avoid)
    wants_free = gentle or any(a.strip().lower() in {"fragrance", "parfum"} for a in allergies)
    if wants_free and "fragrance" not in avoid:
        avoid.append("fragrance")

    notes, treatment = [], None
    blocked = (gentle or pregnancy == "yes" or derm_treatment or (acne_level or 0) >= 1)
    if blocked and concerns & {"breakout", "dull"}:
        notes.append("Treatment tidak disarankan sekarang (kulit sensitif/kemerahan, hamil, perawatan dokter, atau jerawat sedang-berat). Mulai dari rutinitas inti dan tanyakan dokter.")
    elif "breakout" in concerns:  # salicylic only: benzoyl peroxide is a drug per BPOM Lampiran I no. 26 (docs/keputusan.md B4)
        treatment = {"type": "treatment", "name": "salicylic acid (BHA)", "texture": "gel, non-comedogenic",
                     "look_for": ["salicylic acid, kadar tidak lebih dari 2% (BPOM Lampiran I no. 124)"], "avoid": ["scrub fisik", "produk berminyak"]}
    elif "dull" in concerns and _allowed(["niacinamide"], allergies):
        treatment = {"type": "treatment", "name": "niacinamide", "texture": "serum ringan", "look_for": ["niacinamide"], "avoid": ["menumpuk banyak bahan aktif"]}
    if (acne_level or 0) >= 1:
        notes.append("Jerawat sedang-berat terdeteksi: temui dokter kulit, tidak ada treatment di rutinitas ini.")

    cleanser = {"type": "cleanser", "name": "cleanser lembut", "texture": "gel/krim, tanpa sabun keras", "look_for": support, "avoid": avoid}  # same supporting ingredients as the moisturiser
    moist = {"type": "moisturizer", "name": "pelembap", "texture": texture, "look_for": support, "avoid": avoid}
    sun = {"type": "sunscreen", "name": "sunscreen", "texture": "ringan, nyaman dipakai tiap hari", "look_for": ["SPF 30 atau lebih, broad spectrum"], "avoid": ["fragrance"] if wants_free else []}
    am = [cleanser, moist, sun]
    pm = [cleanser, moist] + ([treatment] if treatment else [])
    timeline = [{"week": "1", "add": ["cleanser", "sunscreen"]}, {"week": "2", "add": ["pelembap"]}]
    if treatment:
        timeline.append({"week": "3-4", "add": [treatment["name"] + " (malam, mulai 2x seminggu, setelah rutinitas inti tanpa reaksi)"]})
    products = {s["type"] for s in am + pm}
    assert len(products) <= 4  # PRD acceptance: never more than 4 products
    return {"status": "ok", "steps": {"AM": am, "PM": pm}, "timeline": timeline, "education": EDU, "notes": notes}
