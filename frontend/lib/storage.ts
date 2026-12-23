// DEMO ONLY: health data lives in this browser's localStorage. Replace with Supabase (RLS) before real users.
import type { Product, Profile } from "./api";
import type { Times } from "./calendar";
import { DEFAULT_TIMES } from "./calendar";
import { localIso } from "./dates";

export const emptyProfile: Profile = {
  allergies: [],
  pregnancy: null,
  derm_treatment: false,
  irritated: false,
  acne_level: null,
  red_flag: false,
};

function read<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {}
}

export const loadProfile = () => ({ ...emptyProfile, ...read<Partial<Profile>>("sm.profile", {}) });
export const saveProfile = (p: Profile) => write("sm.profile", p);
export const hasConsent = () => read<boolean>("sm.consent", false);
export const saveConsent = (v: boolean) => write("sm.consent", v);
export type Skin = { type: "normal" | "dry" | "oily" | "combination"; sensitive: boolean };
export const loadSkin = () => read<Skin | null>("sm.skin", null);
export const saveSkin = (s: Skin) => write("sm.skin", s);

// Daily check-in: tags are only valid on the day they were saved.
export const IRRITATION_TAGS = ["perih", "panas", "gatal", "kemerahan"] as const;
const today = () => localIso(new Date());
export const loadCheckin = (): string[] => {
  const c = read<{ date: string; tags: string[] }>("sm.checkin", { date: "", tags: [] });
  return c.date === today() ? c.tags : [];
};
export const saveCheckin = (tags: string[]) => write("sm.checkin", { date: today(), tags });

// Checklist: ticked items per date, key "AM|Product name".
export const loadChecks = () => read<Record<string, string[]>>("sm.checks", {});
export const saveChecks = (c: Record<string, string[]>) => write("sm.checks", c);

export const loadShelf = () => read<Product[]>("sm.shelf", []);
export const saveShelf = (s: Product[]) => write("sm.shelf", s);

// Face scan history (newest last, max 60): lesion count, Hayashi grade (null = none found) and shine/redness readings, for the progress chart.
export type Scan = { date: string; total: number; level: number | null; oilOk?: boolean; tzoneShine: number; cheekShine: number; cheekRedness: number };
export const loadScans = () => read<Scan[]>("sm.scans", []);
export const saveScan = (s: Scan) => write("sm.scans", [...loadScans().filter((x) => x.date !== s.date), s].slice(-60)); // one entry per day

// Per-region skin baseline from the user's first face scan (shine and redness are compared with it, never read as absolute values).
export type SkinBase = { tzoneShine: number; cheekShine: number; cheekRedness: number };
export const loadSkinBase = () => read<SkinBase | null>("sm.skinBase", null);
export const saveSkinBase = (v: SkinBase) => write("sm.skinBase", v);

// Times of day for the morning and night routine, used by the calendar and the exported reminders.
export const loadTimes = (): Times => ({ ...DEFAULT_TIMES, ...read<Partial<Times>>("sm.times", {}) });
export const saveTimes = (t: Times) => write("sm.times", t);

/** Remove everything Beeuty stored in this browser (profile, quiz, shelf, checklist, scans). The theme choice is kept. */
export function clearAll() {
  try {
    Object.keys(localStorage).filter((k) => k.startsWith("sm.")).forEach((k) => localStorage.removeItem(k));
  } catch {}
}

// Set when the user presses Save on the health form, so an empty allergy list still counts as "filled in".
export const isProfileSaved = () => read<boolean>("sm.profileSaved", false);
export const markProfileSaved = () => write("sm.profileSaved", true);

// Guided start (face photo, 2 questions, routine). Present only while the visitor is walking it; cleared at the end or on "Keluar".
export type FlowStep = 1 | 2 | 3;
export const loadFlow = () => read<FlowStep | null>("sm.flow", null);
export const saveFlow = (s: FlowStep) => write("sm.flow", s);
export const clearFlow = () => { try { localStorage.removeItem("sm.flow"); } catch {} };
