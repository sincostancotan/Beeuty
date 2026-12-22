"use client";
import Link from "next/link";
import { useState } from "react";
import DEMO from "@/lib/landing_demo.json";

// Conflicts and the weekly layout are real engine output for every combination (scripts/bake_landing_demo.py).
const S = DEMO.shelf;
type Note = { problem: string; solution: string; source: string };
const PAIRS = S.pairs as Record<string, { sourced: Note[]; review: Note[] }>;
const WEEKS = S.weeks as Record<string, { day: string; AM: string[]; PM: string[] }[]>;
const NAME = Object.fromEntries(S.products.map((p) => [p.id, p.name]));

export default function ShelfDemo() {
  const [sel, setSel] = useState<string[]>(["retinol", "bpo"]);
  const [day, setDay] = useState(0);
  const ids = S.products.map((p) => p.id).filter((id) => sel.includes(id));
  const notes = ids.flatMap((a, i) => ids.slice(i + 1).flatMap((b) => {
    const p = PAIRS[`${a}+${b}`];
    return p ? [...p.sourced.map((n) => ({ ...n, a, b, hard: true })), ...p.review.map((n) => ({ ...n, a, b, hard: false }))] : [];
  }));
  const week = ids.length ? WEEKS[ids.join("+")] : null;
  const d = week?.[day];
  return (
    <div className="sd">
      <div>
        <p className="ld-cap">Ketuk untuk menaruh di rak</p>
        <div className="sd-shelf" role="group" aria-label="Produk contoh">
          {S.products.map((p) => (
            <button key={p.id} type="button" aria-pressed={sel.includes(p.id)} onClick={() => setSel(sel.includes(p.id) ? sel.filter((x) => x !== p.id) : [...sel, p.id])}>
              <b>{p.name}</b>
              <span>{p.key}</span>
            </button>
          ))}
        </div>
        <ul className="sd-notes" aria-live="polite">
          {notes.length === 0 && <li className="ok">{ids.length < 2 ? "Taruh dua produk atau lebih untuk melihat apakah ada yang bentrok." : "Tidak ada bentrok di antara produk ini."}</li>}
          {notes.map((n) => (
            <li key={`${n.a}${n.b}${n.problem}`} className={n.hard ? "bad" : "warn"}>
              <b>{n.hard ? "Bentrok" : "Catatan"}: {NAME[n.a]} + {NAME[n.b]}</b>
              <span>{n.problem}. {n.solution}.</span>
              <small>{n.hard ? n.source : "Belum ada sumber primer, jadi hanya catatan."}</small>
            </li>
          ))}
        </ul>
      </div>
      <div className="sd-week">
        <div className="sd-days" role="tablist" aria-label="Hari">
          {(week ?? WEEKS["retinol"]).map((w, k) => (
            <button key={w.day} type="button" role="tab" aria-selected={day === k} onClick={() => setDay(k)}>{w.day.slice(0, 3)}</button>
          ))}
        </div>
        <div className="sd-slots">
          {(["AM", "PM"] as const).map((s) => (
            <div key={s}>
              <p className="ld-cap">{s === "AM" ? "Pagi" : "Malam"}</p>
              <ul>
                {d?.[s].length ? d[s].map((id) => <li key={id}>{NAME[id]}</li>) : <li className="empty">Kosong</li>}
              </ul>
            </div>
          ))}
        </div>
        <div className="ld-next" data-show>
          <Link href="/rak" className="btn btn-accent">Isi rakmu sendiri</Link>
          <Link href="/jadwal" className="btn">Lihat jadwal</Link>
        </div>
      </div>
    </div>
  );
}
