"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { catalog, type CatalogItem } from "@/lib/api";
import ProfileBanner from "@/components/ProfileBanner";
import { loadProfile, loadShelf, saveProfile, saveShelf } from "@/lib/storage";

const TYPES = [["all", "Semua"], ["cleanser", "Pembersih"], ["moisturizer", "Pelembap"], ["sunscreen", "Sunscreen"], ["treatment", "Treatment"]] as const;
const TYPE_LABEL: Record<string, string> = { cleanser: "Pembersih", moisturizer: "Pelembap", sunscreen: "Sunscreen", treatment: "Treatment" };
const SLOT = { cleanser: "both", moisturizer: "both", sunscreen: "AM", treatment: "PM" } as const;
const BUDGETS = [["bebas", "Semua harga"], ["hemat", "Hemat"], ["sedang", "Menengah"]] as const;
const VCLASS: Record<string, string> = { Cocok: "v-ok", "Cocok dengan catatan": "v-warn", "Kurang disarankan saat ini": "v-orange", Hindari: "v-bad" };

export default function Produk() {
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [type, setType] = useState("all");
  const [budget, setBudget] = useState("bebas");
  const [hide, setHide] = useState(true);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [cursor, setCursor] = useState(0);
  const [done, setDone] = useState(false);
  const [matches, setMatches] = useState(0);
  const [busy, setBusy] = useState(true);
  const [err, setErr] = useState("");
  const [redFlag, setRedFlag] = useState(false);
  const [inShelf, setInShelf] = useState<string[]>([]);
  const req = useRef(0);

  /* eslint-disable react-hooks/set-state-in-effect -- URL and localStorage are only readable after mount */
  useEffect(() => {
    const u = new URLSearchParams(window.location.search);
    if (u.get("jenis")) setType(u.get("jenis")!);
    if (u.get("q")) setQ(u.get("q")!);
    setInShelf(loadShelf().map((p) => p.name));
    setRedFlag(loadProfile().red_flag);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */
  useEffect(() => {
    const t = setTimeout(() => setDq(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(async (from: number, replace: boolean) => {
    const id = ++req.current;
    setBusy(true);
    setErr("");
    try {
      const profile = loadProfile();
      const r = await catalog({ q: dq, type, budget, cursor: from, hide_unfit: hide && !profile.red_flag, profile });
      if (id !== req.current) return;
      setItems((prev) => (replace ? r.items : [...prev, ...r.items]));
      setCursor(r.next);
      setDone(r.done);
      setMatches(r.matches);
      setRedFlag(r.red_flag);
    } catch {
      if (id === req.current) setErr("Mesin analisis belum siap atau gagal dimuat. Muat ulang halaman dan coba lagi.");
    }
    if (id === req.current) setBusy(false);
  }, [dq, type, budget, hide]);
  useEffect(() => {
    void load(0, true); // eslint-disable-line react-hooks/set-state-in-effect -- refetch whenever a filter changes
  }, [load]);

  const fullName = (i: CatalogItem) => `${i.brand} ${i.name}`;
  function addToShelf(i: CatalogItem) {
    const name = fullName(i);
    saveShelf([...loadShelf().filter((p) => p.name !== name), { name, ingredients: i.ingredients, slot: SLOT[i.type as keyof typeof SLOT] ?? "both", has_sunscreen: i.type === "sunscreen" }]);
    setInShelf((s) => [...s, name]);
  }
  function clearFlag() {
    saveProfile({ ...loadProfile(), red_flag: false });
    setRedFlag(false);
    void load(0, true);
  }

  return (
    <main className="page">
      <h1>Katalog <span className="em">produk</span></h1>
      <p className="muted">Jelajahi pilihan produk, lihat mana yang cocok untukmu, lalu simpan ke rak. Hasilnya dihitung dari daftar bahan oleh mesin aturan yang sama dengan halaman Cek.</p>
      <ProfileBanner />

      {redFlag && (
        <div className="verdict v-bad" role="status">
          <div className="title">Temui dokter kulit dulu</div>
          <p>Kamu menandai kondisi yang perlu dilihat dokter, jadi katalog ini hanya daftar produk tanpa verdict. Konsultasikan dulu sebelum mencoba produk baru.</p>
          <div className="btn-row" style={{ marginTop: "0.5rem" }}>
            <button className="btn" onClick={clearFlag}>Kondisi itu sudah tidak ada</button>
          </div>
        </div>
      )}

      <section className="card">
        <label className="field">
          <span>Cari nama atau merek</span>
          <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Contoh: gel cleanser, niacinamide" />
        </label>
        <div className="chips" role="group" aria-label="Jenis produk">
          {TYPES.map(([v, l]) => <button key={v} className="chip" aria-pressed={type === v} onClick={() => setType(v)}>{l}</button>)}
        </div>
        <div className="chips" role="group" aria-label="Anggaran">
          {BUDGETS.map(([v, l]) => <button key={v} className="chip" aria-pressed={budget === v} onClick={() => setBudget(v)}>{l}</button>)}
        </div>
        {!redFlag && (
          <label className="check">
            <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />
            <span>Sembunyikan produk yang tidak cocok untukku (alergi, kehamilan, bahan terlarang)</span>
          </label>
        )}
        <p className="muted">Anggaran relatif terhadap harga di dalam jenis produknya, bukan nilai rupiah.</p>
      </section>

      {err && <p role="alert" style={{ color: "var(--bad-bd)" }}>{err}</p>}
      {!busy && !err && items.length === 0 && (
        <div className="card"><p>Tidak ada produk yang cocok dengan pencarian ini. Coba kata kunci lain atau longgarkan filter.</p></div>
      )}

      <div className="prod-list">
        {items.map((i) => {
          const name = fullName(i);
          return (
            <article key={i.id} className="card prod">
              <p className="eyebrow">{i.brand} · {TYPE_LABEL[i.type] ?? i.type}</p>
              <h3>{i.name}</h3>
              <p className="prod-meta">
                <span className="muted">US${i.price_usd}</span>
                {i.verdict !== "Tidak ada verdict" && <span className={`vbadge ${VCLASS[i.verdict] ?? ""}`}>{i.verdict}{i.score !== null ? ` · ${i.score}` : ""}</span>}
              </p>
              {i.reasons.length > 0 && <p className="muted">{i.reasons[0]}</p>}
              <details>
                <summary className="muted" style={{ cursor: "pointer" }}>Daftar bahan ({i.ingredients.length})</summary>
                <p className="muted" style={{ marginTop: "0.4rem" }}>{i.ingredients.join(", ")}</p>
              </details>
              <div className="btn-row">
                <button className="btn btn-primary" disabled={inShelf.includes(name)} onClick={() => addToShelf(i)}>{inShelf.includes(name) ? "Di rak" : "Ke rak"}</button>
                <Link href="/cek" className="btn" onClick={() => { try { sessionStorage.setItem("beeuty.prefill", i.ingredients.join(", ")); } catch {} }}>Cek detail</Link>
              </div>
            </article>
          );
        })}
      </div>

      {busy && <p className="muted" role="status">Memuat produk...</p>}
      {!busy && !done && items.length > 0 && <div className="btn-row"><button className="btn" onClick={() => void load(cursor, false)}>Muat lebih banyak</button></div>}
      {!busy && items.length > 0 && <p className="muted">{done ? "Semua hasil sudah tampil." : `Dari sekitar ${matches} produk yang cocok dengan filter.`}</p>}

      <p className="muted">Data contoh: 620 produk Sephora (pasar AS), harga dalam USD, bukan produk Indonesia, dan tanpa data halal atau nomor BPOM. Verdict hanya membaca daftar bahan dan bukan rekomendasi medis.</p>
    </main>
  );
}
