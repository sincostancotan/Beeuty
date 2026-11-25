import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from skinmatch import kb
from skinmatch.engine import Profile, analyze

SAFE = ["Water", "Glycerin", "Niacinamide", "Sodium Hyaluronate", "Panthenol"]


def test_banned_tretinoin_is_avoid_even_if_score_would_be_high():
    r = analyze(["Water", "Glycerin", "Tretinoin"], Profile())
    assert r["verdict"] == "Hindari" and "Lampiran V" in r["hard_rules"][0]


def test_user_allergen_always_avoid():
    r = analyze(SAFE + ["Linalool"], Profile(allergies=["linalool"]))
    assert r["verdict"] == "Hindari"


def test_fragrance_allergy_catches_eu_allergens_and_parfum():
    assert analyze(SAFE + ["Parfum"], Profile(allergies=["fragrance"]))["verdict"] == "Hindari"
    assert analyze(SAFE + ["Limonene"], Profile(allergies=["fragrance"]))["verdict"] == "Hindari"


def test_pregnancy_retinoid_avoid_but_never_inferred():
    assert analyze(SAFE + ["Retinol"], Profile(pregnancy="yes"))["verdict"] == "Hindari"
    assert analyze(SAFE + ["Retinol"], Profile(pregnancy=None))["verdict"] != "Hindari"


def test_red_flag_gives_no_verdict():
    r = analyze(SAFE, Profile(red_flag=True))
    assert r["verdict"] == "Tidak ada verdict" and r["score"] is None


def test_safe_product_is_cocok_and_always_has_disclaimer():
    r = analyze(SAFE, Profile())
    assert r["verdict"] == "Cocok" and "bukan diagnosis medis" in r["disclaimer"]


def test_irritated_skin_lowers_score_for_acids():
    calm = analyze(SAFE + ["Salicylic Acid"], Profile())
    sore = analyze(SAFE + ["Salicylic Acid"], Profile(irritated=True))
    assert sore["score"] < calm["score"] and calm["verdict"] == "Cocok dengan catatan"


def test_derm_treatment_flags_actives_only():
    assert analyze(SAFE + ["Retinol"], Profile(derm_treatment=True))["verdict"] == "Hindari"
    assert analyze(SAFE, Profile(derm_treatment=True))["verdict"] == "Cocok"


def test_normalisation_aliases_and_typos():
    assert kb.normalise("Vit C")[0] == "ascorbic acid"
    assert kb.normalise("Niacinamlde")[1] == "fuzzy"  # OCR typo
    assert kb.normalise("zzzqqq xyz")[1] == "unknown"


def test_unknown_over_30_percent_marked():
    r = analyze(["Glycerin", "zzzqqq", "xxyyzz", "qqwwee"], Profile())
    assert r.get("data_kurang") is True


def test_bpom_salicylic_limit_only_enforced_with_user_percent():
    assert analyze(SAFE + ["Salicylic Acid"], Profile(), {"Salicylic Acid": 2.5})["verdict"] == "Hindari"
    r = analyze(SAFE + ["Salicylic Acid"], Profile(), {"Salicylic Acid": 2})
    assert r["verdict"] != "Hindari" and any("Lampiran I no. 124" in i for i in r["info"])
    assert any("cek label" in i for i in analyze(SAFE + ["Salicylic Acid"], Profile())["info"])


def test_bpom_aha_limit_is_total_of_glycolic_and_lactic():
    r = analyze(SAFE + ["Glycolic Acid", "Lactic Acid"], Profile(), {"Glycolic Acid": 6, "Lactic Acid": 5})
    assert r["verdict"] == "Hindari"


def test_benzoyl_peroxide_is_drug_note_not_avoid():
    r = analyze(SAFE + ["Benzoyl Peroxide"], Profile())
    assert r["verdict"] != "Hindari" and "obat" in r["info"][0] and r["verdict"] != "Cocok"


def test_hydroquinone_banned_by_bpom_table():
    assert analyze(SAFE + ["Hydroquinone"], Profile())["verdict"] == "Hindari"


def test_parenthesised_inci_synonym_is_normalised_and_hits_fragrance_allergy():
    from skinmatch import kb

    assert kb.normalise("Parfum (Fragrance)")[1] != "unknown"
    r = analyze(["Water", "Parfum (Fragrance)"], Profile(allergies=["fragrance"]))
    assert r["verdict"] == "Hindari"


def test_fragrance_label_variants_all_count_as_fragrance():
    for name in ["Fragrance/Parfum", "Natural Fragrance", "Parfum of Vanilla"]:
        assert analyze(["Water", name], Profile(allergies=["fragrance"]))["verdict"] == "Hindari", name


def test_common_ingredients_are_not_banned_by_name_fragments():
    # Regression: 'urea', 'petrolatum', 'benzoic acid' were treated as banned because long banned names were cut into pieces.
    for n in ("Urea", "Petrolatum", "Benzoic Acid", "Ethanol", "Coumarin"):
        assert analyze(SAFE + [n], Profile())["verdict"] != "Hindari", n


def test_typo_of_banned_name_still_stops_the_product():
    assert analyze(SAFE + ["Diazomethne"], Profile())["verdict"] == "Hindari"


def test_footnote_tail_does_not_hide_an_allergen():
    assert analyze(SAFE + ["Linalool. *Plant Origin."], Profile(allergies=["linalool"]))["verdict"] == "Hindari"
