"use client";
import Link from "next/link";
import { useState } from "react";
import DEMO from "@/lib/landing_demo.json";

// Every verdict and reason below is real rule-engine output, baked by scripts/bake_landing_demo.py (no Pyodide on the landing page).
const L = DEMO.label;
const CHIP_TEXT: Record<string, string> = { pewangi: "Alergi pewangi", hamil: "Sedang hamil", iritasi: "Kulit sedang iritasi" };
const TONE: Record<string, string> = { Cocok: "v-ok", "Cocok dengan catatan": "v-warn", Hindari: "v-bad" };
type Res = { verdict: string; score: number | null; reasons: string[]; info: string[]; per: Record<string, { why: string[]; hard: boolean }> };

export default function LabelDemo() {
  const [on, setOn] = useState<string[]>([]);
  const [pick, setPick] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const key = L.chips.filter((c) => on.includes(c)).join("+") || "none";
  const r = (L.results as Record<string, Res>)[key];
  const toggle = (c: string) => {
    setOn(on.includes(c) ? on.filter((x) => x !== c) : [...on, c]);
    setTried(true);
  };
  const detail = pick ? r.per[pick] : null;
  return (
    <div className="ld">
      <div className="ld-label">
        <p className="ld-cap">Contoh label serum</p>
        <ul className="ld-ings" aria-label="Daftar bahan">
          {L.ingredients.map((ing) => {
            const flag = r.per[ing] ? (r.per[ing].hard ? "bad" : "warn") : "";
            return (
              <li key={ing}>
                <button type="button" className={flag} aria-pressed={pick === ing} onClick={() => { setPick(pick === ing ? null : ing); setTried(true); }}>
                  <span>{ing}</span>
                  {flag && <i aria-label={flag === "bad" ? "penyebab Hindari" : "ada catatan"} />}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="ld-detail" aria-live="polite">
          {pick ? (
            <>
              <b>{pick}</b> · {(L.fn as Record<string, string[]>)[pick]?.join(", ").toLowerCase() || "fungsi tidak tercatat"}
              <br />
              {detail ? detail.why.join(" ") : "Tidak ada catatan untuk profil ini."}
            </>
          ) : "Ketuk satu bahan untuk melihat fungsinya dan alasannya."}
        </p>
      </div>

      <div className="ld-side">
        <p className="ld-cap">Tentang kamu</p>
        <div className="chips" role="group" aria-label="Profil contoh">
          {L.chips.map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={on.includes(c)} onClick={() => toggle(c)}>{CHIP_TEXT[c]}</button>
          ))}
        </div>
        <div className={`ld-verdict ${TONE[r.verdict] ?? ""}`} aria-live="polite" key={key}>
          <p className="title">{r.verdict}</p>
          <ul>
            {(r.verdict === "Hindari" ? r.reasons : [...r.reasons, ...r.info]).slice(0, 3).map((s) => <li key={s}>{s}</li>)}
          </ul>
        </div>
        <div className="ld-next" data-show={tried || undefined}>
          <Link href="/cek" className="btn btn-accent">Coba dengan produkmu</Link>
          <Link href="/scan" className="btn">Scan label</Link>
        </div>
      </div>
    </div>
  );
}
