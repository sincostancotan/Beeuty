"use client";
import { useEffect, useState } from "react";
import { conflict, parseIngredients, type Conflict, type Product } from "@/lib/api";
import { loadShelf, saveShelf } from "@/lib/storage";

const blank = { name: "", text: "", slot: "both" as Product["slot"], sun: false };

export default function Rak() {
  const [shelf, setShelf] = useState<Product[]>([]);
  const [f, setF] = useState(blank);
  const [res, setRes] = useState<Conflict | null>(null);
  const [err, setErr] = useState("");

  // localStorage is only readable after mount (SSR-safe hydration)
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setShelf(loadShelf()), []);
  const update = (s: Product[]) => {
    setShelf(s);
    saveShelf(s);
  };

  async function build(): Promise<Product> {
    const pr = await parseIngredients(f.text);
    return { name: f.name.trim(), ingredients: pr.items.map((i) => i.raw), slot: f.slot, has_sunscreen: f.sun };
  }

  async function check() {
    setErr("");
    try {
      setRes(await conflict(shelf, await build()));
    } catch {
      setErr("Gagal menghubungi API. Pastikan backend jalan di port 8000.");
    }
  }
  async function add() {
    try {
      update([...shelf, await build()]);
      setF(blank);
      setRes(null);
    } catch {
      setErr("Gagal menghubungi API.");
    }
  }

  const ok = f.name.trim() && f.text.trim();
  return (
    <main className="mx-auto max-w-xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">Rak skincare &amp; cek konflik</h1>
      <section>
        <h2 className="font-semibold">Rak kamu ({shelf.length})</h2>
        {shelf.length === 0 && <p className="text-sm text-neutral-600">Belum ada produk.</p>}
        <ul className="divide-y">
          {shelf.map((p, i) => (
            <li key={i} className="flex justify-between py-1">
              <span>{p.name} <span className="text-sm text-neutral-500">({p.slot}{p.has_sunscreen ? ", sunscreen" : ""})</span></span>
              <button className="text-sm text-red-700" onClick={() => update(shelf.filter((_, k) => k !== i))}>Hapus</button>
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-2 rounded border p-3">
        <h2 className="font-semibold">Produk baru</h2>
        <input className="w-full rounded border p-2" placeholder="Nama produk" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <textarea className="h-24 w-full rounded border p-2" placeholder="Daftar bahan (INCI)" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} />
        <select className="w-full rounded border p-2" value={f.slot} onChange={(e) => setF({ ...f, slot: e.target.value as Product["slot"] })}>
          <option value="both">Pagi &amp; malam</option>
          <option value="AM">Pagi</option>
          <option value="PM">Malam</option>
        </select>
        <label className="flex gap-2"><input type="checkbox" checked={f.sun} onChange={(e) => setF({ ...f, sun: e.target.checked })} />Ini sunscreen</label>
        <div className="flex gap-2">
          <button disabled={!ok} onClick={check} className="rounded bg-black px-4 py-2 text-white disabled:opacity-40">Cek konflik</button>
          <button disabled={!ok} onClick={add} className="rounded border px-4 py-2 disabled:opacity-40">Tambah ke rak</button>
        </div>
      </section>
      {err && <p className="text-red-700">{err}</p>}
      {res && (
        <section className="space-y-3">
          <div className="rounded border-l-4 border-neutral-600 bg-neutral-100 p-3 text-xl font-bold">{res.status}</div>
          {res.conflicts.map((c, i) => (
            <div key={i} className="rounded border border-red-300 p-2 text-sm">
              <b>vs {c.shelf_item}</b> ({c.conflict_if}): {c.problem}
              <div>Saran: {c.solution}</div>
              <div className="text-neutral-500">Sumber: {c.source}</div>
            </div>
          ))}
          {res.info.length > 0 && (
            <div>
              <h2 className="font-semibold">Catatan (belum diverifikasi penuh)</h2>
              <ul className="list-disc pl-5 text-sm">{res.info.map((x, i) => <li key={i}>{x.problem} {x.solution}</li>)}</ul>
            </div>
          )}
          <p className="text-sm">
            Usulan: pakai <b>{res.schedule.candidate_slot}</b> ({res.schedule.candidate_days.map((d) => ({ Mon: "Senin", Wed: "Rabu", Fri: "Jumat", daily: "setiap hari" }[d] ?? d)).join(", ")}). {res.schedule.note}
          </p>
        </section>
      )}
    </main>
  );
}
