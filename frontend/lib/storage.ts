// DEMO ONLY: health data lives in this browser's localStorage. Replace with Supabase (RLS) before real users.
import type { Product, Profile } from "./api";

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
export const loadShelf = () => read<Product[]>("sm.shelf", []);
export const saveShelf = (s: Product[]) => write("sm.shelf", s);
