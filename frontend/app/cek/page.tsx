"use client";
import { useEffect, useState } from "react";
import { compatibility, parseIngredients, type Compat, type ParseResult } from "@/lib/api";
import LabelScanner from "@/components/LabelScanner";
import { IRRITATION_TAGS, loadCheckin, loadProfile, saveCheckin } from "@/lib/storage";

const CLASS: Record<string, string> = {
  Cocok: "v-ok",
  "Cocok dengan catatan": "v-warn",
  "Kurang disarankan saat ini": "v-orange",
  Hindari: "v-bad",
};

export default function Cek() {
  const [text, setText] = useState("");
  const [bpom, setBpom] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [parsed, setParsed] = useState<ParseResult | null>(null);
  const [res, setRes] = useState<Compat | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage only readable after mount
  useEffect(() => setTags(loadCheckin()), []);

  const toggle = (t: string) => {
    const next = tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t];
    setTags(next);
    saveCheckin(next);
  };

  async function run() {
    setBusy(true);
    setErr("");
    setRes(null);
    try {
      const pr = await parseIngredients(text);
      setParsed(pr);
      setRes(await compatibility(pr.items.map((i) => i.raw), { ...loadProfile(), irritated: tags.length > 0 }));
    } catch {
      setErr("Mesin analisis belum siap atau gagal dimuat. Muat ulang halaman dan coba lagi.");
    }
    setBusy(false);
  }

  return (
    <main className="page">
      <h1>Cek produk</h1>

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

      <section className="card">
        <label className="field">
          <span>Daftar bahan (INCI)</span>
          <textarea
            className="input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Aqua, Glycerin, Niacinamide, Parfum"
          />
        </label>
        <LabelScanner onText={setText} onBpom={setBpom} />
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
          <p className="muted">{res.disclaimer}</p>
        </>
      )}
    </main>
  );
}
