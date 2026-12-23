"use client";
import ProfileGate from "@/components/ProfileGate";
import Link from "next/link";
import { useEffect, useState } from "react";
import { alternatives, compatibility, formatPrice, parseIngredients, type Alternatives, type Compat, type ParseResult, type Product } from "@/lib/api";
import LabelScanner from "@/components/LabelScanner";
import NextStep from "@/components/NextStep";
import ProfileBanner from "@/components/ProfileBanner";
import { IRRITATION_TAGS, loadCheckin, loadProfile, loadShelf, saveCheckin, saveShelf } from "@/lib/storage";

const CLASS: Record<string, string> = {
  Cocok: "v-ok",
  "Cocok dengan catatan": "v-warn",
  "Kurang disarankan saat ini": "v-orange",
  Hindari: "v-bad",
};

function Cek() {
  const [text, setText] = useState("");
  const [bpom, setBpom] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [parsed, setParsed] = useState<ParseResult | null>(null);
  const [res, setRes] = useState<Compat | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [alt, setAlt] = useState<Alternatives | null>(null);
  const [altBusy, setAltBusy] = useState(false);
  const [prodName, setProdName] = useState("");
  const [autoCam, setAutoCam] = useState(false);
  const [shelved, setShelved] = useState<string | null>(null);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage only readable after mount
  useEffect(() => setTags(loadCheckin()), []);

  /* eslint-disable react-hooks/set-state-in-effect -- URL and sessionStorage are only readable after mount */
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("kamera") === "1") {
      setAutoCam(true);
      document.getElementById("scanner")?.scrollIntoView({ block: "center" });
    }
    try {
      const pre = sessionStorage.getItem("beeuty.prefill"); // set by the catalogue's "Cek detail"
      if (pre) {
        setText(pre);
        sessionStorage.removeItem("beeuty.prefill");
      }
    } catch {}
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const toggle = (t: string) => {
    const next = tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t];
    setTags(next);
    saveCheckin(next);
  };

  function saveToShelf() {
    if (!parsed) return;
    const name = prodName.trim();
    const item: Product = { name, ingredients: parsed.items.map((i) => i.raw), slot: "both", has_sunscreen: /spf|sunscreen|sunblock/i.test(name) };
    saveShelf([...loadShelf().filter((p) => p.name !== name), item]);
    setShelved(name);
  }

  async function run() {
    setBusy(true);
    setErr("");
    setRes(null);
    setAlt(null);
    setShelved(null);
    try {
      const pr = await parseIngredients(text);
      setParsed(pr);
      setRes(await compatibility(pr.items.map((i) => i.raw), { ...loadProfile(), irritated: tags.length > 0 }));
    } catch {
      setErr("Mesin analisis belum siap atau gagal dimuat. Muat ulang halaman dan coba lagi.");
    }
    setBusy(false);
  }

  async function findAlt() {
    if (!parsed) return;
    setAltBusy(true);
    try {
      setAlt(await alternatives(parsed.items.map((i) => i.raw), { ...loadProfile(), irritated: tags.length > 0 }));
    } catch {
      setErr("Gagal mencari alternatif. Muat ulang halaman dan coba lagi.");
    }
    setAltBusy(false);
  }

  const info = Object.fromEntries((res?.ingredients ?? []).filter((i) => i.info).map((i) => [i.inci, i.info!]));
  return (
    <main className="page">
      <h1>Cek produk</h1>
      <p className="muted">Belum punya produknya? <Link href="/produk">Cari di katalog</Link>.</p>
      <ProfileBanner />

      <section className="card">
        <h2>Kulitmu hari ini</h2>
        <div className="chips" role="group" aria-label="Keluhan hari ini">
          {IRRITATION_TAGS.map((t) => (
            <button key={t} className="chip" aria-pressed={tags.includes(t)} onClick={() => toggle(t)}>
              {t}
            </button>
          ))}
        </div>
        <p className="muted">Kosongkan bila kulit terasa baik. Pilihan ini berlaku hari ini saja.</p>
      </section>

      <section className="card" id="scanner">
        <label className="field">
          <span>Daftar bahan (INCI)</span>
          <textarea
            className="input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Aqua, Glycerin, Niacinamide, Parfum"
          />
        </label>
        <LabelScanner onText={setText} onBpom={setBpom} autoOpen={autoCam} />
        {bpom && (
          <p className="muted">
            Nomor notifikasi BPOM terbaca: <strong>{bpom}</strong>. Cek keasliannya di{" "}
            <a href="https://cekbpom.pom.go.id/" target="_blank" rel="noreferrer">cekbpom.pom.go.id</a> (salin nomor ini). Aplikasi tidak memeriksanya otomatis.
          </p>
        )}
        <button className="btn btn-primary" disabled={!text.trim() || busy} onClick={run}>
          {busy ? "Menghitung..." : "Analisis"}
        </button>
        {err && <p role="alert" style={{ color: "var(--bad-bd)" }}>{err}</p>}
      </section>

      {res && (
        <>
          <div className={`verdict ${CLASS[res.verdict] ?? ""}`} role="status">
            <div className="title">{res.verdict}</div>
            {res.score !== null && <div className="muted">Skor {res.score}/100</div>}
            {res.data_kurang && <div className="muted">Data kurang: banyak bahan tidak dikenal.</div>}
          </div>
          {res.reasons.length > 0 && (
            <section className="card">
              <h2>Alasan</h2>
              <ul className="list">{res.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>
            </section>
          )}
          {res.info.length > 0 && (
            <section className="card">
              <h2>Catatan</h2>
              <ul className="list muted">{res.info.map((r, i) => <li key={i}>{r}</li>)}</ul>
            </section>
          )}
          {(res.verdict === "Hindari" || res.verdict === "Kurang disarankan saat ini") && (
            <section className="card">
              <h2>Alternatif yang mirip</h2>
              {!alt && <button className="btn" disabled={altBusy} onClick={findAlt}>{altBusy ? "Mencari..." : "Cari produk mirip yang lolos aturan"}</button>}
              {alt && alt.items.length === 0 && <p className="muted">{alt.note ?? "Tidak ada produk mirip yang lolos aturan di basis data contoh."}</p>}
              {alt && alt.items.length > 0 && (
                <ul className="list">
                  {alt.items.map((a, i) => (
                    <li key={i}>
                      <b>{a.brand} {a.name}</b> ({a.verdict}, skor {a.score}, kemiripan {Math.round(a.similarity * 100)}%, {formatPrice(a)})
                      {a.shared.length > 0 && <span className="muted"> Bahan sama: {a.shared.join(", ")}.</span>}
                    </li>
                  ))}
                </ul>
              )}
              <p className="muted">Kemiripan dihitung dari daftar bahan (TF-IDF dengan bobot urutan INCI), lalu setiap kandidat diperiksa mesin aturan yang sama. Basis data contoh: 620 produk Sephora (AS) dan 91 produk Sociolla (Indonesia) yang punya daftar bahan. Bukan rekomendasi medis.</p>
            </section>
          )}
          {parsed && (
            <details className="card" open={parsed.unknown > 0}>
              <summary style={{ cursor: "pointer", fontWeight: 600 }}>
                Bahan terbaca ({parsed.items.length}, tidak dikenal {parsed.unknown})
              </summary>
              <div className="table-wrap">
                <table>
                  <tbody>
                    {parsed.items.map((i, k) => (
                      <tr key={k}>
                        <td>{i.raw}</td>
                        <td>{i.inci}</td>
                        <td className="muted">{i.match === "unknown" ? "tidak dikenal: periksa ejaan" : i.match}</td>
                        <td>
                          {(info[i.inci]?.fn ?? []).map((f) => <span key={f} className="chip chip-static">{f}</span>)}
                          {(info[i.inci]?.warn ?? []).map((w) => <span key={w} className="chip chip-static chip-warn">{w}</span>)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {Object.keys(info).length > 0 && <p className="muted">Fungsi dan label (Allergen, Irritant, dsb.) dari dataset Sociolla di Kaggle yang dilabel AI oleh pembuatnya. Hanya informasi: tidak memengaruhi verdict atau skor.</p>}
            </details>
          )}
          {res.verdict !== "Hindari" && res.verdict !== "Tidak ada verdict" && parsed && (
            <section className="card">
              <h2>Simpan ke rak</h2>
              {shelved ? (
                <p role="status" style={{ color: "var(--ok-bd)" }}>Tersimpan di rakmu: {shelved}.</p>
              ) : (
                <>
                  <label className="field">
                    <span>Nama produk</span>
                    <input className="input" value={prodName} onChange={(e) => setProdName(e.target.value)} placeholder="Contoh: Serum niacinamide" />
                  </label>
                  <div className="btn-row">
                    <button className="btn btn-primary" disabled={!prodName.trim()} onClick={saveToShelf}>Simpan ke rak</button>
                  </div>
                </>
              )}
            </section>
          )}
          <p className="muted">{res.disclaimer}</p>
          <NextStep title="Lanjut ke rakmu" text="Produk yang kamu pakai disimpan di rak. Dari sana kamu bisa cek bentrok antarproduk dan melihat jadwal pagi dan malam." actions={[{ href: "/rak", label: "Lihat rak" }, { href: "/jadwal", label: "Lihat jadwal" }]} />
        </>
      )}
    </main>
  );
}

export default function CekPage() {
  return <ProfileGate><Cek /></ProfileGate>;
}
