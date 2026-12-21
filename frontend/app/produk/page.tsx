"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { catalog, formatPrice, NO_INCI, type CatalogItem } from "@/lib/api";
import ProfileBanner from "@/components/ProfileBanner";
import { loadProfile, loadShelf, loadSkin, saveProfile, saveShelf, type Skin } from "@/lib/storage";

const TYPES = [["all", "Semua"], ["cleanser", "Pembersih"], ["toner", "Toner"], ["moisturizer", "Pelembap"], ["sunscreen", "Sunscreen"], ["treatment", "Treatment"], ["mask", "Masker"]] as const;
const TYPE_LABEL: Record<string, string> = { cleanser: "Pembersih", toner: "Toner", moisturizer: "Pelembap", sunscreen: "Sunscreen", treatment: "Treatment", mask: "Masker" };
const SLOT = { cleanser: "both", toner: "both", moisturizer: "both", sunscreen: "AM", treatment: "PM", mask: "PM" } as const;
const BUDGETS = [["bebas", "Semua harga"], ["hemat", "Hemat"], ["sedang", "Menengah"]] as const;
const MARKETS = [["all", "Semua"], ["ID", "Indonesia"], ["US", "Amerika"]] as const;
const SKIN_ID: Record<Skin["type"], string> = { oily: "berminyak", dry: "kering", normal: "normal", combination: "kombinasi" };
const VCLASS: Record<string, string> = { Cocok: "v-ok", "Cocok dengan catatan": "v-warn", "Kurang disarankan saat ini": "v-orange", Hindari: "v-bad" };

export default function Produk() {
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [type, setType] = useState("all");
  const [budget, setBudget] = useState("bebas");
  const [market, setMarket] = useState("all");
  const [skin, setSkin] = useState<Skin["type"] | null>(null);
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
    setSkin(loadSkin()?.type ?? null);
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
      const r = await catalog({ q: dq, type, budget, market, cursor: from, hide_unfit: hide && !profile.red_flag, profile });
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
  }, [dq, type, budget, market, hide]);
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
        <div className="chips" role="group" aria-label="Asal produk">
          {MARKETS.map(([v, l]) => <button key={v} className="chip" aria-pressed={market === v} onClick={() => setMarket(v)}>{l}</button>)}
        </div>
        {!redFlag && (
          <label className="check">
            <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />
            <span>Sembunyikan produk yang tidak cocok untukku (alergi, kehamilan, bahan terlarang)</span>
          </label>
        )}
        <p className="muted">Anggaran relatif terhadap harga di dalam jenis produk dan asal produknya (rupiah dan dolar tidak dibandingkan langsung).</p>
      </section>

      {err && <p role="alert" style={{ color: "var(--bad-bd)" }}>{err}</p>}
      {!busy && !err && items.length === 0 && (
        <div className="card"><p>Tidak ada produk yang cocok dengan pencarian ini. Coba kata kunci lain atau longgarkan filter.</p></div>
      )}

      <div className="prod-list">
        {items.map((i) => {
          const name = fullName(i);
          const noInci = i.verdict === NO_INCI;
          const stat = skin ? i.fd?.[skin] : undefined;
          return (
            <article key={i.id} className="card prod">
              <p className="eyebrow">{i.brand} · {TYPE_LABEL[i.type] ?? i.type} · {i.market === "ID" ? "Indonesia" : "AS"}</p>
              <h3>{i.name}</h3>
              <p className="prod-meta">
                <span className="muted">{formatPrice(i)}</span>
                {noInci ? <span className="vbadge">Bahan belum tersedia, tidak bisa dicek</span>
                  : i.verdict !== "Tidak ada verdict" && <span className={`vbadge ${VCLASS[i.verdict] ?? ""}`}>{i.verdict}{i.score !== null ? ` · ${i.score}` : ""}</span>}
              </p>
              {(i.bpom || i.rating != null) && (
                <p className="muted">
                  {i.bpom && <>BPOM {i.bpom}{i.bpom_registry ? " (tercatat di registry pihak ketiga, belum dicek ke cekbpom)" : " (belum dicek ke cekbpom)"}</>}
                  {i.bpom && i.rating != null && " · "}
                  {i.rating != null && <>Rating Sociolla {i.rating}{i.reviews ? ` dari ${i.reviews} ulasan` : ""}</>}
                </p>
              )}
              {stat && stat.n >= 10 && skin && (
                <p className="muted">{Math.round(stat.rec * 100)}% pengulas kulit {SKIN_ID[skin]} merekomendasikan (n={stat.n}, Female Daily/Sociolla)</p>
              )}
              {i.for_skin && <p className="muted">Untuk kulit {i.for_skin.toLowerCase()}{i.concern ? `, masalah: ${i.concern.toLowerCase()}` : ""} (label dataset)</p>}
              {i.reasons.length > 0 && <p className="muted">{i.reasons[0]}</p>}
              {!noInci && (
                <details>
                  <summary className="muted" style={{ cursor: "pointer" }}>Daftar bahan ({i.ingredients.length})</summary>
                  <p className="muted" style={{ marginTop: "0.4rem" }}>{i.ingredients.join(", ")}</p>
                </details>
              )}
              <div className="btn-row">
                {noInci ? (
                  i.url && <a className="btn" href={i.url} target="_blank" rel="noopener noreferrer">Lihat di Sociolla</a>
                ) : (
                  <>
                    <button className="btn btn-primary" disabled={inShelf.includes(name)} onClick={() => addToShelf(i)}>{inShelf.includes(name) ? "Di rak" : "Ke rak"}</button>
                    <Link href="/cek" className="btn" onClick={() => { try { sessionStorage.setItem("beeuty.prefill", i.ingredients.join(", ")); } catch {} }}>Cek detail</Link>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {busy && <p className="muted" role="status">Memuat produk...</p>}
      {!busy && !done && items.length > 0 && <div className="btn-row"><button className="btn" onClick={() => void load(cursor, false)}>Muat lebih banyak</button></div>}
      {!busy && items.length > 0 && <p className="muted">{done ? "Semua hasil sudah tampil." : `Dari sekitar ${matches} produk yang cocok dengan filter.`}</p>}

      <p className="muted">Sumber data (dataset publik di Kaggle dan GitHub): 91 produk Sociolla dengan daftar bahan dan nomor BPOM, sekitar 2.800 produk katalog Sociolla tanpa daftar bahan, 185 produk dataset skincare Kaggle, dan 620 produk Sephora AS. Statistik pengulas diringkas dari ulasan Female Daily dan Sociolla; teks ulasan tidak ditampilkan. Tidak ada data halal. Verdict hanya membaca daftar bahan dan bukan rekomendasi medis.</p>
    </main>
  );
}
