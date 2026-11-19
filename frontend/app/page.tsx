"use client";
import { useEffect, useState } from "react";
import type { Profile } from "@/lib/api";
import { emptyProfile, hasConsent, loadProfile, saveConsent, saveProfile } from "@/lib/storage";

export default function ProfilePage() {
  const [ready, setReady] = useState(false);
  const [consent, setConsent] = useState(false);
  const [adult, setAdult] = useState(false);
  const [agree, setAgree] = useState(false);
  const [p, setP] = useState<Profile>(emptyProfile);
  const [allergyText, setAllergyText] = useState("");
  const [saved, setSaved] = useState(false);

  /* eslint-disable react-hooks/set-state-in-effect -- localStorage only readable after mount */
  useEffect(() => {
    setConsent(hasConsent());
    const prof = loadProfile();
    setP(prof);
    setAllergyText(prof.allergies.join(", "));
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  if (!ready) return null;

  if (!consent)
    return (
      <main className="mx-auto max-w-xl space-y-4 p-4">
        <h1 className="text-2xl font-bold">Analisis Kecocokan Skincare</h1>
        <p>
          SkinMatch membantu membaca daftar bahan (INCI) produk skincare terhadap profil kulitmu. Hasilnya{" "}
          <b>informasi edukatif, bukan diagnosis medis</b>.
        </p>
        <p className="text-sm text-neutral-600">
          Versi demo: data profil disimpan hanya di browser ini, tidak dikirim ke server mana pun selain untuk
          dihitung oleh API lokal.
        </p>
        <label className="flex gap-2">
          <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
          Saya berusia 18 tahun atau lebih.
        </label>
        <label className="flex gap-2">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          Saya setuju data kesehatan yang saya isi (alergi, kehamilan, perawatan dokter) dipakai untuk analisis.
        </label>
        <button
          disabled={!adult || !agree}
          onClick={() => {
            saveConsent(true);
            setConsent(true);
          }}
          className="rounded bg-black px-4 py-2 text-white disabled:opacity-40"
        >
          Lanjut
        </button>
      </main>
    );

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => {
    setP({ ...p, [k]: v });
    setSaved(false);
  };

  return (
    <main className="mx-auto max-w-xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">Profil kamu</h1>
      <label className="block">
        Alergi/bahan yang dihindari (pisahkan koma; tulis &quot;fragrance&quot; bila alergi pewangi)
        <input
          className="mt-1 w-full rounded border p-2"
          value={allergyText}
          onChange={(e) => {
            setAllergyText(e.target.value);
            setSaved(false);
          }}
          placeholder="fragrance, linalool"
        />
      </label>
      <label className="block">
        Sedang hamil/menyusui?
        <select
          className="mt-1 w-full rounded border p-2"
          value={p.pregnancy ?? ""}
          onChange={(e) => set("pregnancy", (e.target.value || null) as Profile["pregnancy"])}
        >
          <option value="">Tidak ingin menjawab</option>
          <option value="no">Tidak</option>
          <option value="yes">Ya</option>
        </select>
      </label>
      <label className="flex gap-2">
        <input type="checkbox" checked={p.derm_treatment} onChange={(e) => set("derm_treatment", e.target.checked)} />
        Sedang dalam perawatan dokter kulit
      </label>
      <label className="flex gap-2">
        <input type="checkbox" checked={p.irritated} onChange={(e) => set("irritated", e.target.checked)} />
        Kulit sedang perih/panas/gatal/kemerahan hari ini
      </label>
      <label className="flex gap-2">
        <input type="checkbox" checked={p.red_flag} onChange={(e) => set("red_flag", e.target.checked)} />
        Ada jerawat bernanah dalam/nodul besar atau luka terbuka
      </label>
      <button
        onClick={() => {
          saveProfile({ ...p, allergies: allergyText.split(",").map((s) => s.trim()).filter(Boolean) });
          setSaved(true);
        }}
        className="rounded bg-black px-4 py-2 text-white"
      >
        Simpan
      </button>
      {saved && <span className="ml-3 text-green-700">Tersimpan.</span>}
    </main>
  );
}
