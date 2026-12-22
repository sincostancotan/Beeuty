import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fastapi.testclient import TestClient

from beeuty.api import app
from beeuty.schedule import build_week
from beeuty.starter import starter

c = TestClient(app)


def names(r):
    return [s["name"] for s in r["steps"]["PM"]]


def test_breakout_gets_salicylic_never_benzoyl_peroxide_or_retinoid():
    r = starter("oily", ["breakout"])
    text = str(r).lower()
    assert "salicylic" in text and "benzoyl" not in text and "retinol" not in text and "aha" not in text


def test_never_more_than_four_products():
    for t in ("oily", "dry", "combination", "normal"):
        r = starter(t, ["breakout", "dull"])
        assert len({s["type"] for s in r["steps"]["AM"] + r["steps"]["PM"]}) <= 4


def test_sensitive_pregnant_or_derm_gets_no_treatment():
    for kw in ({"sensitive": True}, {"pregnancy": "yes"}, {"derm_treatment": True}, {"acne_level": 2}):
        r = starter("oily", ["breakout"], **kw)
        assert all(s["type"] != "treatment" for s in r["steps"]["PM"]) and r["notes"]


def test_red_flag_gives_no_routine_and_allergy_filters_support():
    assert starter("dry", red_flag=True)["status"] == "dokter"
    r = starter("dry", [], allergies=["glycerin", "fragrance"])
    moist = [s for s in r["steps"]["AM"] if s["type"] == "moisturizer"][0]
    assert "glycerin" not in moist["look_for"] and "fragrance" in moist["avoid"]


RET = {"name": "Retinol", "ingredients": ["Water", "Retinol"], "slot": "PM"}
AHA = {"name": "AHA toner", "ingredients": ["Water", "Glycolic Acid"], "slot": "PM"}
BP = {"name": "BP gel", "ingredients": ["Water", "Benzoyl Peroxide"], "slot": "both"}
SUN = {"name": "Sunscreen", "ingredients": ["Water", "Zinc Oxide"], "slot": "AM", "has_sunscreen": True}
CLN = {"name": "Cleanser", "ingredients": ["Water", "Glycerin"], "slot": "both"}


def test_schedule_separates_retinoid_and_exfoliant_nights():
    w = build_week([RET, AHA, SUN, CLN])
    ret = {d["day"] for d in w["days"] if any(x["name"] == "Retinol" for x in d["PM"])}
    aha = {d["day"] for d in w["days"] if any(x["name"] == "AHA toner" for x in d["PM"])}
    assert ret == {"Senin", "Rabu", "Jumat"} and aha == {"Sabtu"} and not w["warnings"]
    assert w["days"][0]["AM"][-1]["name"] == "Sunscreen"


def test_schedule_moves_bp_to_morning_and_warns_without_sunscreen():
    w = build_week([RET, BP])
    assert all(x["name"] != "BP gel" for d in w["days"] for x in d["PM"])
    assert any("sunscreen" in x["problem"] for x in w["warnings"])


def test_schedule_flags_two_retinoids_same_night():
    w = build_week([RET, {**RET, "name": "Retinal 2"}, SUN])
    assert any("retinoid" in x["problem"] and x["day"] == "Senin" for x in w["warnings"])


def test_endpoints():
    assert c.post("/analyses/starter", json={"skin_type": "oily", "concerns": ["breakout"]}).json()["status"] == "ok"
    assert c.post("/analyses/starter", json={"skin_type": "alien"}).status_code == 422
    assert len(c.post("/schedule", json={"shelf": [RET]}).json()["days"]) == 7


def test_examples_respect_allergy_and_never_contain_strong_actives():
    from beeuty import products

    if not products.available():  # DB is built locally by training/build_products_db.py
        return
    r = c.post("/analyses/starter", json={"skin_type": "oily", "concerns": ["breakout"], "allergies": ["fragrance"]}).json()
    seen = 0
    for step in r["steps"]["AM"] + r["steps"]["PM"]:
        for ex in step.get("examples", []):
            seen += 1
            text = " ".join(ex["ingredients"]).lower()
            assert "parfum" not in text and "fragrance" not in text and "retinol" not in text and "benzoyl" not in text and "glycolic" not in text
            if step["type"] != "treatment":
                assert "salicylic" not in text
            assert ex["bpom"] and ex["contains"] and ex["verdict"] != "Hindari"  # by ingredient, BPOM-numbered, never 'Hindari'
    assert seen > 0


def test_mild_acne_keeps_treatment_but_moderate_blocks_it():
    assert any(s["type"] == "treatment" for s in starter("oily", ["breakout"], acne_level=0)["steps"]["PM"])
    assert all(s["type"] != "treatment" for s in starter("oily", ["breakout"], acne_level=1)["steps"]["PM"])


def test_csp_moves_exfoliant_off_retinoid_night_when_preferred_day_clashes():
    # Retinol on Mon/Wed/Fri plus an AHA: AHA must land on a non-retinoid night and the solver must report csp.
    w = build_week([RET, AHA, SUN])
    assert w["solver"] == "csp" and not w["warnings"]


def test_csp_solution_has_no_clash_in_any_cell():
    w = build_week([RET, AHA, BP, SUN, CLN])
    assert w["solver"] == "csp" and not [x for x in w["warnings"] if x["day"] is not None]


def test_csp_falls_back_and_warns_when_no_layout_exists():
    w = build_week([RET, {**RET, "name": "Retinal 2"}])
    assert w["solver"] == "fallback" and any("retinoid" in x["problem"] for x in w["warnings"])


def test_csp_two_different_exfoliants_have_no_warning():
    w = build_week([AHA, {**AHA, "name": "BHA", "ingredients": ["Water", "Salicylic Acid"]}, SUN])
    assert w["solver"] == "csp" and not w["warnings"]
