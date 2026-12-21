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


def test_budget_is_a_relative_price_band_inside_the_type_and_market():
    for market in ("ID", "US"):
        lo, hi = _bounds()[("moisturizer", market)]["hemat"]
        items = search(type="moisturizer", budget="hemat", market=market, limit=30, hide_unfit=False)["items"]
        assert items and all(i["market"] == market and lo <= i["price"] <= hi for i in items)
    assert _bounds()[("moisturizer", "ID")]["hemat"][1] > 1000  # rupiah, not dollars


def test_indonesian_products_first_and_browse_only_rows_have_no_verdict():
    items = search(type="toner", limit=30, hide_unfit=False)["items"]
    assert items[0]["market"] == "ID" and items[0]["currency"] == "IDR"
    cat = search(q="sheet", type="mask", market="ID", limit=5, hide_unfit=False)["items"]
    assert cat and all(i["verdict"] == "Bahan belum tersedia" and i["score"] is None for i in cat)


def test_split_inci_keeps_hexanediol_whole():
    from beeuty.kb import split_inci
    assert split_inci("Water, 1,2-Hexanediol, 1, 2-Hexanediol, Glycerin.") == ["Water", "1,2-Hexanediol", "1,2-Hexanediol", "Glycerin"]
    r = c.post("/ingredients/parse", json={"text": "Ingredients: Water, 1,2-Hexanediol, Niacinamide"}).json()
    assert [i["raw"] for i in r["items"]] == ["Water", "1,2-Hexanediol", "Niacinamide"]


def test_fragrance_allergy_hides_unfit_products_but_not_when_asked_to_show():
    prof = {"allergies": ["fragrance"]}
    hidden = search(type="moisturizer", market="US", limit=30, profile=prof)["items"]
    shown = search(type="moisturizer", market="US", limit=30, hide_unfit=False, profile=prof)["items"]
    assert all(i["verdict"] != "Hindari" for i in hidden)
    assert any(i["verdict"] == "Hindari" for i in shown)  # some US seed moisturisers contain parfum (ID moisturisers have no INCI list)


def test_red_flag_gives_no_verdict_and_nothing_is_hidden():
    r = search(type="cleanser", limit=10, profile={"red_flag": True})
    assert r["red_flag"] and r["items"] and all(i["verdict"] == "Tidak ada verdict" and i["score"] is None for i in r["items"])


def test_seed_is_loaded():
    srcs = {}
    for v in _all().values():
        for p in v:
            srcs[p["source"]] = srcs.get(p["source"], 0) + 1
    assert srcs == {"kaggle-sephora": 620, "kaggle-sociolla": 91}, srcs  # only rows with INCI reach the engine
    assert set(BUDGET) == {"hemat", "sedang", "bebas"}
