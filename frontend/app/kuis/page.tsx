"use client";
import { useState } from "react";
import FlowBar, { FlowNext } from "@/components/FlowBar";
import NextStep from "@/components/NextStep";
import { saveSkin, type Skin } from "@/lib/storage";

// Criteria follow Cleveland Clinic, "Understanding Skin Types" (bare-face observation ~30 min after washing).
// Not a peer-reviewed instrument and not AAD wording: shown to the user as self-assessment.
const Q1 = [
  ["dry", "Terasa tertarik/kencang atau kering di seluruh wajah"],
  ["oily", "Tampak berminyak/mengilap di seluruh wajah"],
  ["combination", "Berminyak di dahi, hidung, dagu, tapi pipi kering/normal (atau sebaliknya)"],
  ["normal", "Tidak terasa kencang dan tidak berminyak"],
] as const;
const Q2 = [
  [true, "Ya, sering kemerahan, perih, panas, atau gatal"],
  [false, "Tidak atau jarang"],
] as const;
const TYPE_ID = { normal: "Normal", dry: "Kering", oily: "Berminyak", combination: "Kombinasi" };

export default function Kuis() {
  const [t, setT] = useState<Skin["type"] | null>(null);
  const [s, setS] = useState<boolean | null>(null);
  const [done, setDone] = useState(false);

  if (done && t !== null && s !== null)
    return (
      <main className="page">
        <FlowBar />
        <h1>Hasil kuis</h1>
        <div className="card">
          <p>
            Kulit kamu kemungkinan <b>{TYPE_ID[t]}</b>
            {s && <> dan <b>sensitif</b></>}.
          </p>
          <p className="muted">
            Ini penilaian mandiri dari pengamatan, bukan diagnosis. Jenis kulit bisa berubah menurut musim dan hormon.
          </p>
        </div>
        <FlowNext from={2} />
        <NextStep title="Lengkapi alergimu" text="Catat alergi dan kondisi kesehatan di profil supaya setiap produk diperiksa dengan benar. Lalu susun rutinitas pertamamu." actions={[{ href: "/profil", label: "Lengkapi profil" }, { href: "/pemula", label: "Susun rutinitas pemula" }]} />
      </main>
    );

  return (
    <main className="page">
      <FlowBar />
      <h1>Kuis jenis kulit</h1>
      <p className="muted">
        Cuci muka dengan pembersih lembut, jangan pakai produk apa pun, tunggu sekitar 30 menit, lalu amati kulitmu.
      </p>
      <section className="card">
        <h2>1. Bagaimana kulitmu setelah 30 menit?</h2>
        {Q1.map(([v, label]) => (
          <button key={v} className="option" aria-pressed={t === v} onClick={() => setT(v)}>{label}</button>
        ))}
      </section>
      <section className="card">
        <h2>2. Apakah kulitmu mudah bereaksi?</h2>
        {Q2.map(([v, label]) => (
          <button key={String(v)} className="option" aria-pressed={s === v} onClick={() => setS(v)}>{label}</button>
        ))}
      </section>
      <button
        className="btn btn-primary"
        disabled={t === null || s === null}
        onClick={() => {
          saveSkin({ type: t!, sensitive: s! });
          setDone(true);
        }}
      >
        Lihat hasil
      </button>
      <p className="muted">Sumber kriteria: Cleveland Clinic, &quot;Understanding Skin Types&quot;.</p>
    </main>
  );
}
