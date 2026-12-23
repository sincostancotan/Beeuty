"use client";
import { useEffect, useState } from "react";
import { conflict, parseIngredients, type Conflict, type Product } from "@/lib/api";
import LabelScanner from "@/components/LabelScanner";
import NextStep from "@/components/NextStep";
import { loadShelf, saveShelf } from "@/lib/storage";

const blank = { name: "", text: "", slot: "both" as Product["slot"], sun: false };
const DAY: Record<string, string> = { Mon: "Senin", Wed: "Rabu", Fri: "Jumat", daily: "setiap hari" };
const SLOT: Record<string, string> = { AM: "pagi", PM: "malam", both: "pagi & malam" };

export default function Rak() {
  const [shelf, setShelf] = useState<Product[]>([]);
  const [f, setF] = useState(blank);
  const [res, setRes] = useState<Conflict | null>(null);
  const [err, setErr] = useState("");

  // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage only readable after mount
  useEffect(() => setShelf(loadShelf()), []);
  const update = (s: Product[]) => {
    setShelf(s);
    saveShelf(s);
  };

  async function build(): Promise<Product> {
    const pr = await parseIngredients(f.text);
    return { name: f.name.trim(), ingredients: pr.items.map((i) => i.raw), slot: f.slot, has_sunscreen: f.sun };
  }
  async function act(fn: (p: Product) => Promise<void>) {
    setErr("");
    try {
      await fn(await build());
    } catch {
      setErr("Mesin analisis belum siap atau gagal dimuat. Muat ulang halaman dan coba lagi.");
    }
  }

  const ok = f.name.trim() && f.text.trim();
  return (
    <main className="page">
      <h1>Rak skincare &amp; cek konflik</h1>

      <section className="card">
        <h2>Rak kamu ({shelf.length})</h2>
        {shelf.length === 0 && <p className="muted">Belum ada produk.</p>}
        {shelf.map((p, i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
            <span>
              {p.name} <span className="muted">({SLOT[p.slot]}{p.has_sunscreen ? ", sunscreen" : ""})</span>
            </span>
            <button className="btn btn-danger" aria-label={`Hapus ${p.name}`} onClick={() => update(shelf.filter((_, k) => k !== i))}>
              Hapus
            </button>
          </div>
        ))}
      </section>

      <section className="card">
        <h2>Produk baru</h2>
        <label className="field">
          <span>Nama produk</span>
          <input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </label>
        <label className="field">
          <span>Daftar bahan (INCI)</span>
          <textarea className="input" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} />
        </label>
        <LabelScanner onText={(t) => setF((x) => ({ ...x, text: t }))} />
        <label className="field">
          <span>Dipakai</span>
          <select className="input" value={f.slot} onChange={(e) => setF({ ...f, slot: e.target.value as Product["slot"] })}>
            <option value="both">Pagi &amp; malam</option>
            <option value="AM">Pagi</option>
            <option value="PM">Malam</option>
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={f.sun} onChange={(e) => setF({ ...f, sun: e.target.checked })} />
          <span>Ini sunscreen</span>
        </label>
        <div className="btn-row">
          <button className="btn btn-primary" disabled={!ok} onClick={() => act(async (p) => setRes(await conflict(shelf, p)))}>
            Cek konflik
          </button>
          <button
            className="btn"
            disabled={!ok}
            onClick={() => act(async (p) => { update([...shelf, p]); setF(blank); setRes(null); })}
          >
            Tambah ke rak
          </button>
        </div>
        {err && <p role="alert" style={{ color: "var(--bad-bd)" }}>{err}</p>}
      </section>

      {res && (
        <>
          <div className={`verdict ${res.status === "Ada konflik" ? "v-bad" : res.status.startsWith("Aman") ? "v-warn" : "v-ok"}`} role="status">
            <div className="title">{res.status}</div>
          </div>
          {res.conflicts.map((c, i) => (
            <section key={i} className="card">
              <h2>vs {c.shelf_item} <span className="muted">({c.conflict_if})</span></h2>
              <p>{c.problem}</p>
              <p><b>Saran:</b> {c.solution}</p>
              <p className="muted">Sumber: {c.source}</p>
            </section>
          ))}
          {res.info.length > 0 && (
            <section className="card">
              <h2>Catatan (belum diverifikasi penuh)</h2>
              <ul className="list muted">{res.info.map((x, i) => <li key={i}>{x.problem} {x.solution}</li>)}</ul>
            </section>
          )}
          <section className="card">
            <h2>Usulan jadwal</h2>
            <p>
              Pakai <b>{SLOT[res.schedule.candidate_slot]}</b>, {res.schedule.candidate_days.map((d) => DAY[d] ?? d).join(", ")}.
            </p>
            <p className="muted">{res.schedule.note}</p>
          </section>
        </>
      )}
      {shelf.length > 0 ? (
        <NextStep title="Lihat kalender mingguan" text="Dari produk di rakmu, jadwal pagi dan malam disusun otomatis supaya bahan aktif yang bentrok tidak bertemu." actions={[{ href: "/jadwal", label: "Lihat kalender" }, { href: "/cek", label: "Cek produk lain" }]} />
      ) : (
        <NextStep title="Rakmu masih kosong" text="Cek produk yang kamu punya lalu simpan ke rak, atau mulai dari rutinitas pemula." actions={[{ href: "/cek", label: "Cek produk" }, { href: "/pemula", label: "Rutinitas pemula" }]} />
      )}
    </main>
  );
}
