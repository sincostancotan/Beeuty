import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fastapi.testclient import TestClient

from skinmatch.api import app
from skinmatch.interactions import check_conflicts

c = TestClient(app)
SUN = {"name": "Sunscreen A", "ingredients": ["Water", "Zinc Oxide"], "slot": "AM", "has_sunscreen": True}
VITC = {"name": "Serum C", "ingredients": ["Water", "Ascorbic Acid"], "slot": "AM"}
RETINOL = {"name": "Retinol", "ingredients": ["Water", "Retinol"], "slot": "PM"}
BP = {"name": "BP gel", "ingredients": ["Water", "Benzoyl Peroxide"], "slot": "PM"}


def test_retinoid_vs_benzoyl_peroxide_is_sourced_conflict_same_slot():
    r = check_conflicts([BP], RETINOL)
    assert r["status"] == "Ada konflik" and r["conflicts"][0]["source"].startswith("Martin")


def test_retinol_vs_vitc_is_info_only_because_needs_review():
    r = check_conflicts([SUN, VITC], {**RETINOL, "slot": "PM"})
    assert r["conflicts"] == [] and any(i["classes"] == ["retinoid", "vitamin_c"] for i in r["info"])
    assert r["schedule"]["candidate_slot"] == "PM"


def test_missing_sunscreen_warns_for_retinoid():
    r = check_conflicts([VITC], RETINOL)
    assert any("sunscreen" in i["problem"] for i in r["info"])
    assert not any("sunscreen" in i["problem"] for i in check_conflicts([SUN, VITC], RETINOL)["info"])


def test_same_active_twice_is_flagged():
    r = check_conflicts([VITC], {"name": "Serum C 2", "ingredients": ["Ascorbic Acid"], "slot": "AM"})
    assert any("menumpuk" in i["problem"] for i in r["info"])


def test_api_endpoints():
    assert c.get("/health").json()["ok"] is True
    p = c.post("/ingredients/parse", json={"text": "Ingredients: Water, Vit C, Niacinamlde, zzzqq"}).json()
    assert [i["match"] for i in p["items"]] == ["exact", "alias", "fuzzy", "unknown"] and p["unknown"] == 1
    r = c.post("/analyses/compatibility", json={"ingredients": ["Water", "Tretinoin"], "profile": {}}).json()
    assert r["verdict"] == "Hindari"
    r = c.post("/analyses/conflict", json={"shelf": [BP], "candidate": RETINOL}).json()
    assert r["status"] == "Ada konflik"


def test_api_rejects_bad_pregnancy_value():
    assert c.post("/analyses/compatibility", json={"ingredients": ["Water"], "profile": {"pregnancy": "maybe"}}).status_code == 422


def test_alternatives_never_return_avoided_products():
    from skinmatch import products

    if not products.available():
        return
    r = c.post("/analyses/alternatives", json={"ingredients": ["Water", "Glycerin", "Parfum", "Linalool"], "profile": {"allergies": ["fragrance"]}}).json()
    assert r["type"] and len(r["items"]) >= 1
    for it in r["items"]:
        assert it["verdict"] not in ("Hindari", "Tidak ada verdict") and "parfum" not in " ".join(it["ingredients"]).lower()
