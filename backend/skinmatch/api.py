"""FastAPI app (PRD section 9, v1 subset). Stateless for now: shelf is sent by the client until Supabase is wired."""
import os
from typing import Dict, List, Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from . import interactions, kb, products, schedule, starter
from .engine import RULES_VERSION, Profile, analyze

app = FastAPI(title="SkinMatch API", version="0.1")
# Comma-separated origins allowed to call the API. Default: local dev only; set to the Firebase Hosting origin when deployed.
ORIGINS = [o.strip() for o in os.environ.get("ALLOWED_ORIGINS", "http://localhost:3000").split(",") if o.strip()]
app.add_middleware(CORSMiddleware, allow_origins=ORIGINS, allow_methods=["POST", "GET"], allow_headers=["content-type"])


class ProfileIn(BaseModel):
    allergies: List[str] = []
    pregnancy: Optional[str] = Field(None, pattern="^(yes|no)$")  # explicit answer only; never from HPHT
    derm_treatment: bool = False
    irritated: bool = False
    acne_level: Optional[int] = Field(None, ge=0, le=3)
    red_flag: bool = False


class ParseIn(BaseModel):
    text: str = Field(..., max_length=5000)


class CompatIn(BaseModel):
    ingredients: List[str] = Field(..., min_length=1, max_length=200)
    profile: ProfileIn = ProfileIn()
    concentrations: Optional[Dict[str, float]] = None


class ProductIn(BaseModel):
    name: str
    ingredients: List[str] = Field(..., min_length=1, max_length=200)
    slot: str = Field("both", pattern="^(AM|PM|both)$")
    has_sunscreen: bool = False


class ConflictIn(BaseModel):
    shelf: List[ProductIn] = Field(..., max_length=30)
    candidate: ProductIn


class StarterIn(BaseModel):
    skin_type: str = Field(..., pattern="^(normal|dry|oily|combination)$")
    concerns: List[str] = Field([], max_length=5)
    sensitive: bool = False
    allergies: List[str] = Field([], max_length=30)
    pregnancy: Optional[str] = Field(None, pattern="^(yes|no)$")
    derm_treatment: bool = False
    acne_level: Optional[int] = Field(None, ge=0, le=3)
    red_flag: bool = False
    budget: str = Field("bebas", pattern="^(hemat|sedang|bebas)$")


class ScheduleIn(BaseModel):
    shelf: List[ProductIn] = Field(..., max_length=30)


@app.post("/analyses/starter")
def starter_routine(body: StarterIn):
    args = body.model_dump()
    budget = args.pop("budget")
    out = starter.starter(**args)
    if out["status"] == "ok" and products.available():
        prof = Profile(allergies=args["allergies"], pregnancy=args["pregnancy"], derm_treatment=args["derm_treatment"], acne_level=args["acne_level"])
        cache = {}
        for step in out["steps"]["AM"] + out["steps"]["PM"]:
            must = "salicylic acid" if step["type"] == "treatment" else None
            if step["type"] not in cache:
                cache[step["type"]] = products.find(step["type"], prof, budget, 3, must)
            step["examples"] = cache[step["type"]]
    return out


@app.post("/schedule")
def schedule_week(body: ScheduleIn):
    return schedule.build_week([p.model_dump() for p in body.shelf])


@app.get("/health")
def health():
    return {"ok": True, "rules_version": RULES_VERSION}


@app.post("/ingredients/parse")
def parse(body: ParseIn):
    """Text -> normalised INCI list. OCR output must go through here and be confirmed by the user."""
    import re
    raw = [t.strip() for t in re.sub(r"^\s*(ingredients?|komposisi)\s*:?", "", body.text, flags=re.I).replace("\n", " ").split(",") if t.strip()]
    items = []
    for r in raw:
        inci, how = kb.normalise(r)
        items.append({"raw": r, "inci": inci, "match": how})
    return {"items": items, "unknown": sum(i["match"] == "unknown" for i in items)}


@app.post("/analyses/compatibility")
def compatibility(body: CompatIn):
    return analyze(body.ingredients, Profile(**body.profile.model_dump()), body.concentrations)


@app.post("/analyses/conflict")
def conflict(body: ConflictIn):
    return {**interactions.check_conflicts([p.model_dump() for p in body.shelf], body.candidate.model_dump()),
            "rules_version": RULES_VERSION}
