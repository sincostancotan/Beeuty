"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { ACNE_LABELS, MIN_CONFIDENCE, classifyAcne, photoQuality, shineIndex, squareCanvas } from "@/lib/face";
import { loadProfile, loadShineBase, saveProfile, saveScan, saveShineBase } from "@/lib/storage";

type Result = { level: number | null; confidence: number | null; probs: number[]; shine: number; base: number; issues: string[] };

export default function Foto() {
  const input = useRef<HTMLInputElement>(null);
  const [consent, setConsent] = useState(false);
  const [acne, setAcne] = useState<boolean | null>(null);
  const [redFlag, setRedFlag] = useState<boolean | null>(null);
  const [preview, setPreview] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  const [saved, setSaved] = useState(false);

  async function analyse(file: File) {
    setBusy(true);
    setRes(null);
    setSaved(false);
    try {
      const bmp = await createImageBitmap(file);
      const face = squareCanvas(bmp, 448);
      setPreview(face.toDataURL("image/jpeg", 0.7));
      const q = photoQuality(face);
      const shine = shineIndex(face);
      let r: Pick<Result, "level" | "confidence" | "probs"> = { level: null, confidence: null, probs: [] };
      if (acne) {
        setStatus("Mengunduh model analisis (sekali saja, lalu tersimpan di browser)...");
        r = await classifyAcne(bmp, (mb) => setStatus(`Mengunduh model... ${mb.toFixed(0)} MB`));
      }
      const stored = loadShineBase();
      if (stored === null) saveShineBase(shine); // first scan becomes the user's own reference
      setRes({ ...r, shine, base: stored ?? shine, issues: q.issues });
      setStatus("");
    } catch {
      setStatus("Gagal memproses foto atau model. Muat ulang halaman dan coba lagi.");
    }
    setBusy(false);
  }

  const trusted = !!res && res.level !== null && (res.confidence ?? 0) >= MIN_CONFIDENCE;

  function save() {
    if (!res) return;
    const p = loadProfile();
    saveProfile({ ...p, acne_level: acne ? (trusted ? res.level : p.acne_level) : null, red_flag: redFlag === true ? true : p.red_flag });
    saveScan({ date: new Date().toISOString().slice(0, 10), level: res.level, confidence: res.confidence, shine: res.shine });
    setSaved(true);
  }

  const ready = consent && acne !== null && redFlag !== null;
  const shineDelta = res ? res.shine - res.base : 0;

  return (
    <main className="page">
      <h1>Foto <span className="serif">wajah</span></h1>
      <p className="muted">Analisis jerawat dan kilap kulit dari foto selfie. Semua diproses di perangkatmu: foto tidak diunggah dan tidak disimpan.</p>

      <section className="card">
        <h2>1. Persetujuan dan pertanyaan singkat</h2>
        <label className="check">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>Saya setuju foto wajah saya dianalisis di perangkat ini.</span>
        </label>
        <div role="group" aria-label="Ada jerawat">
          <p style={{ fontWeight: 500 }}>Apakah ada jerawat di wajahmu sekarang?</p>
          <div className="chips">
            <button className="chip" aria-pressed={acne === true} onClick={() => setAcne(true)}>Ada</button>
            <button className="chip" aria-pressed={acne === false} onClick={() => setAcne(false)}>Tidak ada</button>
          </div>
          <p className="muted">Model dilatih hanya pada wajah berjerawat, jadi analisis jerawat hanya dijalankan bila kamu menjawab &quot;Ada&quot;.</p>
        </div>
        <div role="group" aria-label="Tanda bahaya">
          <p style={{ fontWeight: 500 }}>Ada benjolan besar yang nyeri/bernanah dalam, atau luka terbuka?</p>
          <div className="chips">
            <button className="chip" aria-pressed={redFlag === true} onClick={() => setRedFlag(true)}>Ya</button>
            <button className="chip" aria-pressed={redFlag === false} onClick={() => setRedFlag(false)}>Tidak</button>
          </div>
        </div>
      </section>

      <section className="card">
        <h2>2. Ambil foto</h2>
        <p className="muted">Wajah menghadap depan, cahaya terang dan merata (dekat jendela), tanpa filter, rambut tidak menutupi dahi dan pipi.</p>
        <input
          ref={input}
          type="file"
          accept="image/*"
          capture="user"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void analyse(f);
            e.target.value = "";
          }}
        />
        <button className="btn btn-primary" disabled={!ready || busy} onClick={() => input.current?.click()}>
          {busy ? "Memproses..." : "Ambil / pilih foto"}
        </button>
        {!ready && <p className="muted">Lengkapi persetujuan dan dua pertanyaan di atas dulu.</p>}
        {status && <p className="muted" role="status">{status}</p>}
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Pratinjau foto" style={{ width: "100%", maxWidth: "18rem", borderRadius: "1.25rem", aspectRatio: "1" }} />
        )}
      </section>

      {res && (
        <>
          {res.issues.length > 0 && (
            <div className="verdict v-warn" role="status">
              {res.issues.map((i) => <p key={i}>{i}</p>)}
            </div>
          )}
          {acne && res.level !== null && (
            <section className="card">
              <h2>Tingkat jerawat</h2>
              <p style={{ fontSize: "1.6rem", fontWeight: 600, letterSpacing: "-0.03em" }}>
                {trusted ? `Perkiraan: ${ACNE_LABELS[res.level]}` : "Model kurang yakin"}
              </p>
              <p className="muted">
                Keyakinan {Math.round((res.confidence ?? 0) * 100)}%
                {!trusted && ` (di bawah ${MIN_CONFIDENCE * 100}%, hasil tidak dipakai otomatis; coba foto ulang dengan cahaya lebih baik)`}.
              </p>
              <div className="table-wrap">
                <table>
                  <tbody>
                    {res.probs.map((p, i) => <tr key={i}><td>{ACNE_LABELS[i]}</td><td>{Math.round(p * 100)}%</td></tr>)}
                  </tbody>
                </table>
              </div>
              {trusted && res.level >= 1 && (
                <p>Jerawat tingkat sedang atau lebih: sebaiknya temui dokter spesialis kulit. Rutinitas pemula tidak akan menyertakan treatment.</p>
              )}
              <p className="muted">
                Model ini (ViT, data ACNE04) mencapai F1 makro 0,74 pada data uji: bisa salah, terutama pada kulit gelap atau foto yang berbeda dari datanya. Bukan diagnosis medis.
              </p>
            </section>
          )}
          <section className="card">
            <h2>Kilap kulit</h2>
            <p style={{ fontSize: "1.6rem", fontWeight: 600, letterSpacing: "-0.03em" }}>{res.shine.toFixed(1)}%</p>
            <p className="muted">
              {Math.abs(shineDelta) < 0.01
                ? "Ini foto pertamamu, jadi menjadi patokan. Foto berikutnya dibandingkan dengan ini."
                : shineDelta > 1.5
                  ? `Lebih berkilap dari patokanmu (${res.base.toFixed(1)}%).`
                  : shineDelta < -1.5
                    ? `Kurang berkilap dari patokanmu (${res.base.toFixed(1)}%).`
                    : `Mirip patokanmu (${res.base.toFixed(1)}%).`}{" "}
              Perbandingan hanya berarti bila cahaya dan sudut fotonya mirip.
            </p>
          </section>
          <div className="btn-row">
            <button className="btn btn-primary" onClick={save} disabled={saved}>{saved ? "Tersimpan di profil" : "Simpan ke profil"}</button>
            <Link href="/pemula" className="btn">Susun rutinitas</Link>
            <Link href="/cek" className="btn">Cek produk</Link>
          </div>
        </>
      )}
    </main>
  );
}
