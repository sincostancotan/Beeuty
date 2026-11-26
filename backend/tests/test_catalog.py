import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fastapi.testclient import TestClient

from beeuty.api import app
from beeuty.products import BUDGET, _all, _bounds

c = TestClient(app)


def search(**kw):
    r = c.post("/products/search", json=kw)
    assert r.status_code == 200
    return r.json()


def test_type_filter_and_query():
    r = search(type="sunscreen", limit=30)
    assert r["items"] and all(i["type"] == "sunscreen" for i in r["items"])
    brand = r["items"][0]["brand"].split()[0].lower()
    r2 = search(q=brand, limit=30)
    assert r2["items"] and all(brand in (i["brand"] + " " + i["name"]).lower() for i in r2["items"])


def test_cursor_walks_through_without_repeats():
    a = search(type="cleanser", limit=5, hide_unfit=False)
    b = search(type="cleanser", limit=5, hide_unfit=False, cursor=a["next"])
    assert not {i["id"] for i in a["items"]} & {i["id"] for i in b["items"]}
    assert a["matches"] == b["matches"] and not a["done"]


def test_budget_is_a_relative_price_band_inside_the_type():
    lo, hi = _bounds()["moisturizer"]["hemat"]
    items = search(type="moisturizer", budget="hemat", limit=30, hide_unfit=False)["items"]
    assert items and all(lo <= i["price_usd"] <= hi for i in items)


def test_fragrance_allergy_hides_unfit_products_but_not_when_asked_to_show():
    prof = {"allergies": ["fragrance"]}
    hidden = search(type="moisturizer", limit=30, profile=prof)["items"]
    shown = search(type="moisturizer", limit=30, hide_unfit=False, profile=prof)["items"]
    assert all(i["verdict"] != "Hindari" for i in hidden)
    assert any(i["verdict"] == "Hindari" for i in shown)  # some seed moisturisers contain parfum


def test_red_flag_gives_no_verdict_and_nothing_is_hidden():
    r = search(type="cleanser", limit=10, profile={"red_flag": True})
    assert r["red_flag"] and r["items"] and all(i["verdict"] == "Tidak ada verdict" and i["score"] is None for i in r["items"])


def test_seed_is_loaded():
    assert sum(len(v) for v in _all().values()) == 620 and set(BUDGET) == {"hemat", "sedang", "bebas"}
