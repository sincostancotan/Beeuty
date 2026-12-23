"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { nextPath } from "@/components/ProfileGate";
import type { Profile } from "@/lib/api";
import Dashboard from "@/components/Dashboard";
import { clearAll, emptyProfile, hasConsent, isProfileSaved, loadProfile, loadSkin, markProfileSaved, saveConsent, saveProfile, type Skin } from "@/lib/storage";

const TYPE_ID = { normal: "Normal", dry: "Kering", oily: "Berminyak", combination: "Kombinasi" };

export default function ProfilePage() {
  const [ready, setReady] = useState(false);
  const [consent, setConsent] = useState(false);
  const [adult, setAdult] = useState(false);
  const [agree, setAgree] = useState(false);
  const [p, setP] = useState<Profile>(emptyProfile);
  const [allergyText, setAllergyText] = useState("");
  const [skin, setSkin] = useState<Skin | null>(null);
  const [saved, setSaved] = useState(false);
  const [editing, setEditing] = useState(false);
  const router = useRouter();
  const [next, setNext] = useState<string | null>(null);
  const [ver, setVer] = useState(0); // remounts the dashboard after saving so it re-reads storage

  /* eslint-disable react-hooks/set-state-in-effect -- localStorage only readable after mount */
  useEffect(() => {
    setConsent(hasConsent());
    const prof = loadProfile();
    setP(prof);
    setAllergyText(prof.allergies.join(", "));
    setSkin(loadSkin());
    setNext(isProfileSaved() ? null : nextPath());
    setEditing(!isProfileSaved()); // first visit: show the health form open
    setReady(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  if (!ready) return null;

  if (!consent)
    return (
      <main className="page">
        <h1>Analisis Kecocokan Skincare</h1>
        <div className="card">
          <p>
            Beeuty membantu membaca daftar bahan (INCI) produk skincare terhadap profil kulitmu. Hasilnya{" "}
            <b>informasi edukatif, bukan diagnosis medis</b>.
          </p>
          <p className="muted">
            Versi demo: data yang kamu isi disimpan hanya di browser ini dan dikirim ke API lokal hanya untuk dihitung.
          </p>
          <label className="check">
            <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
            <span>Saya berusia 18 tahun atau lebih.</span>
          </label>
          <label className="check">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>Saya setuju data kesehatan yang saya isi (alergi, kehamilan, perawatan dokter) dipakai untuk analisis.</span>
          </label>
          <button
            className="btn btn-primary"
            disabled={!adult || !agree}
            onClick={() => {
              saveConsent(true);
              setConsent(true);
            }}
          >
            Lanjut
          </button>
        </div>
      </main>
    );

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => {
    setP({ ...p, [k]: v });
    setSaved(false);
  };

  const edit = () => {
    setEditing(true);
    setTimeout(() => document.getElementById("ubah")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };
  const wipe = () => {
    if (window.confirm("Hapus semua data Beeuty di browser ini (profil, kuis, rak, jadwal, riwayat foto)? Ini tidak bisa dibatalkan.")) {
      clearAll();
      window.location.reload();
    }
  };

  return (
    <main className="page wide">
      <h1>Profil <span className="em">kamu</span></h1>
      {next && <p className="card" role="status">Lengkapi profil dulu, supaya hasil scan menyesuaikan alergi dan kondisimu. Setelah disimpan, kamu langsung lanjut.</p>}
      <Dashboard key={ver} onEdit={edit} />

      <section className="card" id="ubah">
        <div className="card-head">
          <h2>Ubah data</h2>
          <button type="button" className="btn" aria-expanded={editing} onClick={() => setEditing(!editing)}>{editing ? "Tutup" : "Buka"}</button>
        </div>
        {editing && (
          <>
            <div>
              <p><b>Jenis kulit</b></p>
              {skin ? <p><span className="badge">{TYPE_ID[skin.type]}</span> {skin.sensitive && <span className="badge">Sensitif</span>}</p> : <p className="muted">Belum diketahui.</p>}
              <Link href="/kuis" className="btn">{skin ? "Ulangi kuis" : "Ikuti kuis jenis kulit"}</Link>
            </div>
            <label className="field">
              <span>Alergi / bahan yang dihindari</span>
              <input
                className="input"
                value={allergyText}
                onChange={(e) => {
                  setAllergyText(e.target.value);
                  setSaved(false);
                }}
                placeholder="fragrance, linalool"
              />
              <small className="muted">Pisahkan dengan koma. Tulis &quot;fragrance&quot; bila alergi pewangi.</small>
            </label>
            <label className="field">
              <span>Sedang hamil/menyusui?</span>
              <select className="input" value={p.pregnancy ?? ""} onChange={(e) => set("pregnancy", (e.target.value || null) as Profile["pregnancy"])}>
                <option value="">Tidak ingin menjawab</option>
                <option value="no">Tidak</option>
                <option value="yes">Ya</option>
              </select>
            </label>
            <label className="check">
              <input type="checkbox" checked={p.derm_treatment} onChange={(e) => set("derm_treatment", e.target.checked)} />
              <span>Sedang dalam perawatan dokter kulit</span>
            </label>
            <label className="check">
              <input type="checkbox" checked={p.red_flag} onChange={(e) => set("red_flag", e.target.checked)} />
              <span>Ada jerawat bernanah dalam/nodul besar atau luka terbuka</span>
            </label>
            <div className="btn-row">
              <button
                className="btn btn-primary"
                onClick={() => {
                  saveProfile({ ...p, allergies: allergyText.split(",").map((s) => s.trim()).filter(Boolean) });
                  markProfileSaved();
                  if (next) return router.push(next);
                  setSaved(true);
                  setVer(ver + 1);
                }}
              >
                Simpan
              </button>
            </div>
            {saved && <p role="status" style={{ color: "var(--ok-bd)" }}>Tersimpan.</p>}
          </>
        )}
      </section>

      <section className="card">
        <h2>Privasi</h2>
        <p className="muted">Semua data ini hanya ada di browser ini. Menghapusnya membuat Beeuty seperti baru dibuka.</p>
        <div className="btn-row"><button type="button" className="btn btn-danger" onClick={wipe}>Hapus semua data saya</button></div>
      </section>
    </main>
  );
}
