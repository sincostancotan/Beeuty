"use client";
import { useState } from "react";

const RULES = [
  ["Larangan BPOM", "1.701 bahan pada Lampiran V Peraturan BPOM 25/2025 dicocokkan persis. Satu saja ditemukan, hasilnya Hindari."],
  ["Alergi", "Alergi yang kamu catat, termasuk pewangi dan 81 alergen EU (Annex III), langsung membuat hasil Hindari."],
  ["Interaksi", "Retinoid dan benzoyl peroxide bentrok bila dipakai bersamaan (Martin 1998). Aturan lain baru jadi catatan sampai ada sumbernya."],
  ["Kehamilan", "Bila kamu menjawab hamil, retinoid dan hydroquinone ditandai (Rau 2024). Jawabannya hanya dari kamu, tidak ditebak."],
] as const;

export default function RuleTabs() {
  const [i, setI] = useState(0);
  return (
    <div style={{ marginTop: "1.25rem" }}>
      <div className="chips" role="tablist" aria-label="Aturan pemeriksaan">
        {RULES.map(([t], k) => (
          <button key={t} role="tab" aria-selected={i === k} className="pill" onClick={() => setI(k)}>{t}</button>
        ))}
      </div>
      <p key={i} role="tabpanel" className="rule-panel">{RULES[i][1]}</p>
    </div>
  );
}
