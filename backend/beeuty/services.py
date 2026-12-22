"""Endpoint logic as plain dict -> dict functions, shared by the FastAPI app (api.py) and the in-browser Pyodide bridge.
Validation lives in api.py (pydantic); the browser caller is our own typed frontend."""
import json
import re

from . import interactions, kb, products, schedule, similar, starter
from .engine import RULES_VERSION, Profile, analyze


def health(_body=None):
    return {"ok": True, "rules_version": RULES_VERSION}


def parse(body):
    """Text -> normalised INCI list. OCR output must go through here and be confirmed by the user."""
    text = re.sub(r"^\s*(ingredients?|komposisi)\s*:?", "", body["text"], flags=re.I).replace("\n", " ")
    items = []
    for r in kb.split_inci(text):
        inci, how = kb.normalise(r)
        items.append({"raw": r, "inci": inci, "match": how})
    return {"items": items, "unknown": sum(i["match"] == "unknown" for i in items)}


def compatibility(body):
    return analyze(body["ingredients"], Profile(**(body.get("profile") or {})), body.get("concentrations"))


def conflict(body):
    return {**interactions.check_conflicts(body["shelf"], body["candidate"]), "rules_version": RULES_VERSION}


def starter_routine(body):
    args = body
    out = starter.starter(**args)
    if out["status"] == "ok" and products.available():
        prof = Profile(allergies=args.get("allergies", []), pregnancy=args.get("pregnancy"), derm_treatment=args.get("derm_treatment", False), acne_level=args.get("acne_level"))
        cache = {}
        for step in out["steps"]["AM"] + out["steps"]["PM"]:
            # products are only proposed by ingredient: at least one ingredient the step asks for, a BPOM number, and not 'Hindari'
            must = {"treatment": ["salicylic acid"], "sunscreen": []}.get(step["type"], step["look_for"])
            if step["type"] not in cache:
                cache[step["type"]] = products.find(step["type"], prof, 5, must, args.get("skin_type"), bpom_only=True) if must else []
            step["examples"] = cache[step["type"]]
    return out


def schedule_week(body):
    return schedule.build_week(body["shelf"])


def alternatives(body):
    return similar.alternatives(body["ingredients"], Profile(**(body.get("profile") or {})), body.get("k", 5))


def catalog(body):
    return products.search(body.get("q", ""), body.get("type", "all"), body.get("budget", "bebas"), Profile(**(body.get("profile") or {})),
                           body.get("cursor", 0), min(int(body.get("limit", 12)), 30), body.get("hide_unfit", True),
                           body.get("market", "all"))


ROUTES = {
    "/products/search": catalog,
    "/analyses/alternatives": alternatives,
    "/health": health,
    "/ingredients/parse": parse,
    "/analyses/compatibility": compatibility,
    "/analyses/conflict": conflict,
    "/analyses/starter": starter_routine,
    "/schedule": schedule_week,
}


def call(path, body_json):
    """Entry point for the browser: JSON string in, JSON string out."""
    return json.dumps(ROUTES[path](json.loads(body_json) if body_json else {}), ensure_ascii=False)
