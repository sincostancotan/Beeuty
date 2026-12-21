"use client";
import Link from "next/link";
import NextStep from "@/components/NextStep";
import ProfileBanner from "@/components/ProfileBanner";
import { useEffect, useState } from "react";
import { formatPrice, starter, type Example, type Starter, type Step } from "@/lib/api";
import { loadProfile, loadShelf, loadSkin, saveProfile, saveShelf, type Skin } from "@/lib/storage";

const CONCERNS = [
  ["breakout", "Jerawat ringan"],
  ["redness", "Kemerahan / mudah iritasi"],
  ["dull", "Kusam / noda bekas jerawat"],
] as const;

const SLOT = { cleanser: "both", moisturizer: "both", sunscreen: "AM", treatment: "PM" } as const;

function addToShelf(step: Step, ex: Example) {
  const shelf = loadShelf();
  const name = `${ex.brand} ${ex.name}`;
  if (shelf.some((p) => p.name === name)) return;
  saveShelf([...shelf, { name, ingredients: ex.ingredients, slot: SLOT[step.type as keyof typeof SLOT] ?? "both", has_sunscreen: step.type === "sunscreen" }]);
}

function Steps({ title, steps }: { title: string; steps: Step[] }) {
  const [added, setAdded] = useState<string[]>([]);
  return (
    <section className="card">
      <h2>{title}</h2>
      <ol className="list" style={{ listStyle: "decimal" }}>
        {steps.map((s, i) => (
          <li key={i}>
            <b>{s.name}</b> <span className="muted">({s.texture})</span>
            {s.look_for.length > 0 && <div>Cari: {s.look_for.join(", ")}</div>}
            {s.avoid.length > 0 && <div className="muted">Hindari dulu: {s.avoid.join(", ")}</div>}
            <div style={{ marginTop: "0.25rem" }}><Link href={`/produk?jenis=${s.type}`}>Lihat semua pilihan {s.name.toLowerCase()} di katalog</Link></div>
            {s.examples && s.examples.length > 0 && (
              <div className="muted" style={{ marginTop: "0.25rem" }}>
                Contoh dari data seed:
                {s.examples.map((ex) => {
                  const id = `${ex.brand} ${ex.name}`;
                  return (
                    <div key={id} style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", alignItems: "center" }}>
                      <span>{ex.brand} {ex.name} ({formatPrice(ex)})</span>
                      <button className="btn" disabled={added.includes(id)} onClick={() => { addToShelf(s, ex); setAdded([...added, id]); }}>
                        {added.includes(id) ? "Di rak" : "Ke rak"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function Pemula() {
  const [skin, setSkin] = useState<Skin | null>(null);
  const [concerns, setConcerns] = useState<string[]>([]);
  const [budget, setBudget] = useState("bebas");
  const [res, setRes] = useState<Starter | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage only readable after mount
  useEffect(() => setSkin(loadSkin()), []);

  async function run() {
    if (!skin) return;
    setBusy(true);
    setErr("");
    try {
      const p = loadProfile();
      setRes(await starter({ skin_type: skin.type, concerns, sensitive: skin.sensitive, allergies: p.allergies, pregnancy: p.pregnancy, derm_treatment: p.derm_treatment, red_flag: p.red_flag, budget }));
    } catch {
      setErr("Mesin analisis belum siap atau gagal dimuat. Muat ulang halaman dan coba lagi.");
    }
    setBusy(false);
  }

  return (
    <main className="page">
      <h1>Rutinitas pemula</h1>
      <ProfileBanner />
      {!skin ? (
        <div className="card">
          <p>Jenis kulitmu belum diketahui.</p>
          <Link href="/kuis" className="btn btn-primary">Ikuti kuis dulu</Link>
        </div>
      ) : (
        <section className="card">
          <h2>Apa yang ingin diatasi?</h2>
          <div className="chips" role="group" aria-label="Keluhan">
            {CONCERNS.map(([v, label]) => (
              <button key={v} className="chip" aria-pressed={concerns.includes(v)} onClick={() => setConcerns(concerns.includes(v) ? concerns.filter((x) => x !== v) : [...concerns, v])}>
                {label}
              </button>
            ))}
          </div>
          <label className="field">
            <span>Anggaran</span>
            <select className="input" value={budget} onChange={(e) => setBudget(e.target.value)}>
              <option value="bebas">Bebas</option>
              <option value="sedang">Sedang</option>
              <option value="hemat">Hemat</option>
            </select>
            <small className="muted">Relatif terhadap harga produk di data seed, bukan nilai rupiah.</small>
          </label>
          <p className="muted">Boleh kosong. Rutinitas inti selalu sama: cleanser lembut, pelembap, sunscreen.</p>
          <button className="btn btn-primary" disabled={busy} onClick={run}>{busy ? "Menyusun..." : "Susun rutinitas"}</button>
          {err && <p role="alert" style={{ color: "var(--bad-bd)" }}>{err}</p>}
        </section>
      )}

      {res?.status === "dokter" && (
        <div className="verdict v-bad" role="status">
          <div className="title">Temui dokter kulit</div>
          <p>{res.notes[0]}</p>
          <p className="muted">Karena itu rutinitas dan contoh produk tidak ditampilkan. Kamu tetap bisa menjelajah katalog sebagai daftar produk saja.</p>
          <div className="btn-row" style={{ marginTop: "0.5rem" }}>
            <Link href="/produk" className="btn btn-primary">Lihat katalog produk</Link>
            <button className="btn" onClick={() => { saveProfile({ ...loadProfile(), red_flag: false }); setRes(null); }}>Kondisi itu sudah tidak ada</button>
          </div>
        </div>
      )}
      {res?.status === "ok" && (
        <>
          {res.notes.map((n, i) => <div key={i} className="verdict v-warn" role="status">{n}</div>)}
          <Steps title="Pagi" steps={res.steps.AM} />
          <Steps title="Malam" steps={res.steps.PM} />
          <section className="card">
            <h2>Urutan pengenalan</h2>
            <ul className="list">{res.timeline.map((t, i) => <li key={i}><b>Minggu {t.week}:</b> {t.add.join(", ")}</li>)}</ul>
            <p className="muted">Kenalkan satu produk baru per 1 sampai 2 minggu agar penyebab reaksi jelas.</p>
          </section>
          <section className="card">
            <h2>Tips</h2>
            <ul className="list">{res.education.map((t, i) => <li key={i}>{t}</li>)}</ul>
          </section>
          <p className="muted">Contoh produk diambil dari dataset publik (Sociolla Indonesia lebih dulu, lalu Sephora AS) hanya untuk demo, bukan rekomendasi merek. Tidak ada data halal. Hasil ini informasi edukatif, bukan diagnosis medis.</p>
          <NextStep title="Simpan produknya ke rak" text="Tekan Ke rak pada produk yang kamu pilih. Di rak kamu bisa cek bentrok, lalu jadwal pagi dan malam tersusun otomatis." actions={[{ href: "/rak", label: "Lihat rak" }, { href: "/produk", label: "Jelajahi katalog" }]} />
        </>
      )}
    </main>
  );
}
