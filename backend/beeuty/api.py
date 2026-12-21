"""FastAPI app (PRD section 9, v1 subset). Stateless for now: shelf is sent by the client until Supabase is wired."""
import os
from typing import Dict, List, Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from . import services

app = FastAPI(title="Beeuty API", version="0.1")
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
    return services.starter_routine(body.model_dump())


@app.post("/schedule")
def schedule_week(body: ScheduleIn):
    return services.schedule_week(body.model_dump())


@app.get("/health")
def health():
    return services.health()


@app.post("/ingredients/parse")
def parse(body: ParseIn):
    return services.parse(body.model_dump())


@app.post("/analyses/compatibility")
def compatibility(body: CompatIn):
    return services.compatibility(body.model_dump())


@app.post("/analyses/conflict")
def conflict(body: ConflictIn):
    return services.conflict(body.model_dump())


class AlternativesIn(BaseModel):
    ingredients: List[str] = Field(..., min_length=1, max_length=200)
    profile: ProfileIn = ProfileIn()
    k: int = Field(5, ge=1, le=10)


class CatalogIn(BaseModel):
    q: str = Field("", max_length=80)
    type: str = Field("all", pattern="^(all|cleanser|toner|moisturizer|sunscreen|treatment|mask)$")
    budget: str = Field("bebas", pattern="^(bebas|sedang|hemat)$")
    market: str = Field("all", pattern="^(all|ID|US)$")
    cursor: int = Field(0, ge=0)
    limit: int = Field(12, ge=1, le=30)
    hide_unfit: bool = True
    profile: ProfileIn = ProfileIn()


@app.post("/products/search")
def catalog(body: CatalogIn):
    return services.catalog(body.model_dump())


@app.post("/analyses/alternatives")
def alternatives(body: AlternativesIn):
    return services.alternatives(body.model_dump())
