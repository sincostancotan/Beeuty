import { callEngine } from "./engine";

export type Profile = {
  allergies: string[];
  pregnancy: "yes" | "no" | null;
  derm_treatment: boolean;
  irritated: boolean;
  acne_level: number | null;
  red_flag: boolean;
};

export type Product = { name: string; ingredients: string[]; slot: "AM" | "PM" | "both"; has_sunscreen: boolean };

const post = <T>(path: string, body: unknown) => callEngine<T>(path, body);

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
  ingredients: { raw: string; inci: string; match: string; cls: string | null; info?: { fn: string[]; warn: string[] } }[];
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

export type SkinStat = { n: number; rec: number; rating: number };
// Catalogue fields shared by examples, alternatives and catalogue items. Price is IDR for market ID, USD for US; absent = unknown.
export type Priced = {
  brand: string; name: string; market: "ID" | "US"; price?: number; currency: "IDR" | "USD"; ingredients: string[]; source: string;
  bpom?: string; bpom_registry?: boolean; rating?: number; reviews?: number; url?: string; claims?: string[]; size?: string;
  fd?: Partial<Record<"oily" | "dry" | "normal" | "combination", SkinStat>>; for_skin?: string; concern?: string;
};
export const formatPrice = (p: Pick<Priced, "price" | "currency">) =>
  p.price == null ? "harga belum ada" : p.currency === "IDR" ? `Rp${p.price.toLocaleString("id-ID")}` : `US$${p.price}`;
export type Example = Priced & { score: number; verdict: string; contains: string[] };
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
  acne_level: number | null;
}) => post<Starter>("/analyses/starter", body);

export type Slot = { name: string; classes: string[]; sunscreen: boolean };
export type Week = {
  days: { day: string; AM: Slot[]; PM: Slot[] }[];
  warnings: { day: string | null; slot: string; products: string[]; problem: string; status: string; source: string }[];
  solver?: "csp" | "fallback";
};
export const schedule = (shelf: Product[]) => post<Week>("/schedule", { shelf });

export type Alternative = Priced & { similarity: number; verdict: string; score: number | null; shared: string[] };
export type Alternatives = { type: string | null; avoided?: string[]; items: Alternative[]; note?: string };
export const alternatives = (ingredients: string[], profile: Profile, k = 5) => post<Alternatives>("/analyses/alternatives", { ingredients, profile, k });

export type CatalogItem = Priced & { id: number; type: string; verdict: string; score: number | null; reasons: string[]; unknown_count: number };
export const NO_INCI = "Bahan belum tersedia";
export type Catalog = { items: CatalogItem[]; next: number; done: boolean; matches: number; red_flag: boolean };
export const catalog = (body: { q: string; type: string; budget: string; market?: string; cursor: number; limit?: number; hide_unfit: boolean; profile: Profile }) => post<Catalog>("/products/search", { limit: 12, ...body });
