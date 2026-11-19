"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { starter, type Starter, type Step } from "@/lib/api";
import { loadProfile, loadSkin, type Skin } from "@/lib/storage";

const CONCERNS = [
  ["breakout", "Jerawat ringan"],
  ["redness", "Kemerahan / mudah iritasi"],
  ["dull", "Kusam / noda bekas jerawat"],
] as const;

function Steps({ title, steps }: { title: string; steps: Step[] }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <ol className="list" style={{ listStyle: "decimal" }}>
        {steps.map((s, i) => (
          <li key={i}>
            <b>{s.name}</b> <span className="muted">({s.texture})</span>
            {s.look_for.length > 0 && <div>Cari: {s.look_for.join(", ")}</div>}
            {s.avoid.length > 0 && <div className="muted">Hindari dulu: {s.avoid.join(", ")}</div>}
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function Pemula() {
  const [skin, setSkin] = useState<Skin | null>(null);
  const [concerns, setConcerns] = useState<string[]>([]);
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
      setRes(await starter({ skin_type: skin.type, concerns, sensitive: skin.sensitive, allergies: p.allergies, pregnancy: p.pregnancy, derm_treatment: p.derm_treatment, red_flag: p.red_flag }));
    } catch {
      setErr("Gagal menghubungi API. Pastikan backend berjalan di port 8000.");
    }
    setBusy(false);
  }

  return (
    <main className="page">
      <h1>Rutinitas pemula</h1>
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
          <p className="muted">Boleh kosong. Rutinitas inti selalu sama: cleanser lembut, pelembap, sunscreen.</p>
          <button className="btn btn-primary" disabled={busy} onClick={run}>{busy ? "Menyusun..." : "Susun rutinitas"}</button>
          {err && <p role="alert" style={{ color: "var(--bad-bd)" }}>{err}</p>}
        </section>
      )}

      {res?.status === "dokter" && (
        <div className="verdict v-bad" role="status">
          <div className="title">Temui dokter kulit</div>
          <p>{res.notes[0]}</p>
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
          <p className="muted">Panduan bahan, bukan rekomendasi merek. Hasil ini informasi edukatif, bukan diagnosis medis.</p>
        </>
      )}
    </main>
  );
}
