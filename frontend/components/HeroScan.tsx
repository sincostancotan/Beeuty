"use client";
import { useState } from "react";

// Real output of backend/skinmatch/engine.analyze for this list with the allergy "fragrance" (verdict Hindari, hard rules for Parfum and Linalool).
const ROWS: [string, boolean][] = [
  ["Aqua", false], ["Niacinamide", false], ["Glycerin", false], ["Parfum", true], ["Linalool", true], ["Panthenol", false], ["Tocopherol", false],
];

/** Label-scan demo. The timeline is CSS only (see .scan in globals.css); changing `run` remounts the list to replay it. */
export default function HeroScan() {
  const [run, setRun] = useState(0);
  return (
    <div className="scan" aria-label="Contoh hasil pemeriksaan bahan">
      <div className="scan-head">
        <div>
          <p className="eyebrow">Contoh label</p>
          <p className="muted">Profil: alergi pewangi</p>
        </div>
        <button type="button" onClick={() => setRun(run + 1)}>Putar ulang</button>
      </div>
      <div key={run}>
        <ul className="scan-list">
          <li className="scan-beam" aria-hidden />
          {ROWS.map(([name, bad], i) => (
            <li key={name} className={`scan-row${bad ? " bad" : ""}`} style={{ ["--i" as string]: i }}>
              <span>{name}</span>
              <span className="mark">{bad ? "alergen" : "lolos"}</span>
            </li>
          ))}
        </ul>
        <div className="scan-result" role="status">
          <p className="eyebrow">Hasil</p>
          <p className="title">Hindari</p>
          <p className="muted"><b className="scan-count" /> bahan ada di daftar alergimu: Parfum dan Linalool.</p>
        </div>
      </div>
    </div>
  );
}
