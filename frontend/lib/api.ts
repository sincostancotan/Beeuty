const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export type Profile = {
  allergies: string[];
  pregnancy: "yes" | "no" | null;
  derm_treatment: boolean;
  irritated: boolean;
  acne_level: number | null;
  red_flag: boolean;
};

export type Product = { name: string; ingredients: string[]; slot: "AM" | "PM" | "both"; has_sunscreen: boolean };

async function post<T>(path: string, body: unknown): Promise<T> {
  const r = await fetch(BASE + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`API ${r.status}`);
  return r.json();
}

export type ParseResult = { items: { raw: string; inci: string; match: string }[]; unknown: number };
export const parseIngredients = (text: string) => post<ParseResult>("/ingredients/parse", { text });

export type Compat = {
  verdict: string;
  score: number | null;
  reasons: string[];
  info: string[];
  hard_rules?: string[];
  data_kurang?: boolean;
  unknown_count: number;
  disclaimer: string;
  ingredients: { raw: string; inci: string; match: string; cls: string | null }[];
};
export const compatibility = (ingredients: string[], profile: Profile) =>
  post<Compat>("/analyses/compatibility", { ingredients, profile });

export type Conflict = {
  status: string;
  conflicts: { shelf_item: string; problem: string; solution: string; source: string; conflict_if: string }[];
  info: { problem: string; solution: string; shelf_item?: string }[];
  schedule: { candidate_slot: string; candidate_days: string[]; note: string };
};
export const conflict = (shelf: Product[], candidate: Product) =>
  post<Conflict>("/analyses/conflict", { shelf, candidate });

export type Example = { brand: string; name: string; price_usd: number; ingredients: string[] };
export type Step = { type: string; name: string; texture: string; look_for: string[]; avoid: string[]; examples?: Example[] };
export type Starter = {
  status: "ok" | "dokter";
  steps: { AM: Step[]; PM: Step[] };
  timeline: { week: string; add: string[] }[];
  education: string[];
  notes: string[];
};
export const starter = (body: {
  skin_type: string;
  concerns: string[];
  sensitive: boolean;
  allergies: string[];
  pregnancy: string | null;
  derm_treatment: boolean;
  red_flag: boolean;
  budget: string;
}) => post<Starter>("/analyses/starter", body);

export type Slot = { name: string; classes: string[]; sunscreen: boolean };
export type Week = {
  days: { day: string; AM: Slot[]; PM: Slot[] }[];
  warnings: { day: string | null; slot: string; products: string[]; problem: string; status: string; source: string }[];
};
export const schedule = (shelf: Product[]) => post<Week>("/schedule", { shelf });
