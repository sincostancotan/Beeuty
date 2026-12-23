"use client";
import ProfileGate from "@/components/ProfileGate";
import { useEffect, useState } from "react";
import CameraCapture from "@/components/CameraCapture";
import { photoQuality } from "@/lib/face";
import { DET_METRICS, DET_URL, type Lesion, detectLesions, gradeFromCount } from "@/lib/lesions";
import { cropFace, detectFace, loadLandmarker } from "@/lib/landmarks";
import { isCached, loadSession } from "@/lib/ort";
import type { Region } from "@/lib/landmarks";
import { REGIONS, type SkinMetrics, skinMetrics } from "@/lib/skin";
import { loadProfile, loadScans, loadSkinBase, saveProfile, saveScan, saveSkinBase, loadSkin, type Scan } from "@/lib/storage";
import FlowBar, { FlowNext } from "@/components/FlowBar";
import NextStep from "@/components/NextStep";
import ProfileBanner from "@/components/ProfileBanner";
import Trend from "@/components/Trend";

const GRADES = ["ringan", "sedang", "berat", "sangat berat"];
type Result = {
  overlay: string;
  total: number;
  perRegion: Record<Region, number>;
  grade: number;
  metrics: SkinMetrics;
  base: ReturnType<typeof loadSkinBase>;
  issues: string[];
  oilOk: boolean; // shine can be read as skin oil (no sweat, products or fresh wash)
  oilWhy: string;
};

/** Decode the photo and shrink it so landmark detection stays fast on phones. */
async function load(file: Blob) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d", { willReadFrequently: true })!.drawImage(bmp, 0, 0, c.width, c.height);
  return c;
}

function overlay(crop: HTMLCanvasElement, lesions: Lesion[]) {
  const k = Math.min(1, 720 / Math.max(crop.width, crop.height));
  const c = document.createElement("canvas");
  c.width = Math.round(crop.width * k);
  c.height = Math.round(crop.height * k);
  const ctx = c.getContext("2d")!;
  ctx.drawImage(crop, 0, 0, c.width, c.height);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#e5783b";
  for (const l of lesions) ctx.strokeRect(l.x0 * k, l.y0 * k, (l.x1 - l.x0) * k, (l.y1 - l.y0) * k);
  return c.toDataURL("image/jpeg", 0.85);
}

const delta = (v: number, base: number | undefined, unit: number) =>
  base === undefined ? "patokan pertamamu" : v - base > unit ? "lebih tinggi dari patokanmu" : v - base < -unit ? "lebih rendah dari patokanmu" : "mirip patokanmu";

function Foto() {
  const [consent, setConsent] = useState(false);
  const [redFlag, setRedFlag] = useState<boolean | null>(null);
  // Context that confounds a shine reading: sweat/outdoor heat, products on the face, and a face washed too recently (skin is oiliest to read 30+ min after washing).
  const [outdoor, setOutdoor] = useState<boolean | null>(null);
  const [product, setProduct] = useState<boolean | null>(null);
  const [washed, setWashed] = useState<boolean | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  const [saved, setSaved] = useState(false);
  const [scans, setScans] = useState<Scan[]>([]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage only exists after mount
  useEffect(() => setScans(loadScans()), []);
  // Warm up while the user reads the consent questions: the small face model always, the 37 MB detector only if it is already on this device (no surprise data use).
  useEffect(() => {
    loadLandmarker().catch(() => {});
    isCached(DET_URL).then((hit) => { if (hit) return loadSession(DET_URL); }).catch(() => {});
  }, []);

  async function analyse(file: Blob) {
    setBusy(true);
    setRes(null);
    setSaved(false);
    try {
      const src = await load(file);
      setStatus("Mendeteksi wajah...");
      const face = await detectFace(src);
      if (!face) {
        setStatus("Wajah tidak terdeteksi. Hadapkan wajah ke depan dengan cahaya terang, lalu coba lagi.");
        setBusy(false);
        return;
      }
      const { canvas: crop, ox, oy } = cropFace(src, face);
      const q = photoQuality(crop, Math.max(face.box.w, face.box.h));
      if (q.block) {
        setStatus(q.block);
        setBusy(false);
        return;
      }
      const issues = q.warn;
      if (!face.frontal) issues.push("Wajah tidak menghadap lurus ke depan. Hasil per area bisa kurang tepat.");
      setStatus("Mengunduh model deteksi jerawat (sekali saja, 37 MB)...");
      const lesions = await detectLesions(crop, (mb) => setStatus(`Mengunduh model... ${mb.toFixed(0)} MB`));
      setStatus("Menghitung...");
      // Keep only lesions whose centre lies inside the face oval; count them per region.
      const perRegion = Object.fromEntries(REGIONS.map((r) => [r, 0])) as Record<Region, number>;
      const inside = lesions.filter((l) => {
        const r = face.region({ x: ox + (l.x0 + l.x1) / 2, y: oy + (l.y0 + l.y1) / 2 });
        if (r) perRegion[r]++;
        return r !== null;
      });
      const metrics = skinMetrics(src, face);
      const base = loadSkinBase();
      if (!base && reliable) saveSkinBase({ tzoneShine: metrics.tzoneShine, cheekShine: metrics.cheekShine, cheekRedness: metrics.cheekRedness });
      setRes({
        overlay: overlay(crop, inside.map((l) => ({ ...l }))),
        total: inside.length,
        perRegion,
        grade: gradeFromCount(inside.length, DET_METRICS.count_thresholds),
        metrics,
        base,
        issues,
        oilOk: reliable,
        oilWhy: why,
      });
      setStatus("");
    } catch {
      setStatus("Gagal memproses foto atau model. Muat ulang halaman dan coba lagi.");
    }
    setBusy(false);
  }

  function save() {
    if (!res) return;
    const p = loadProfile();
    // acne_level: null = no lesions found; otherwise the Hayashi grade 0..3 (0 = mild)
    saveProfile({ ...p, acne_level: res.total === 0 ? null : res.grade, red_flag: redFlag === true ? true : p.red_flag });
    saveScan({ date: new Date().toISOString().slice(0, 10), total: res.total, level: res.total === 0 ? null : res.grade, oilOk: res.oilOk, tzoneShine: res.metrics.tzoneShine, cheekShine: res.metrics.cheekShine, cheekRedness: res.metrics.cheekRedness });
    setScans(loadScans());
    setSaved(true);
  }

  const ready = consent && redFlag !== null && outdoor !== null && product !== null && washed !== null;
  const reliable = outdoor === false && product === false && washed === false; // shine can be read as skin oil only when none of these apply
  const why = [outdoor && "baru dari luar ruangan, berkeringat, atau olahraga", product && "ada makeup, sunscreen, atau skincare di wajah", washed && "baru cuci muka (kurang dari 30 menit)"].filter(Boolean).join("; ");
  const few = res && res.total <= 3;
  return (
    <main className="page">
      <FlowBar />
      <h1>Foto <span className="em">wajah</span></h1>
      <ProfileBanner />
      <p className="muted">Menghitung jerawat per area wajah dan membaca kilap serta kemerahan kulit. Semua diproses di perangkatmu: foto tidak diunggah dan tidak disimpan.</p>

      <section className="card">
        <h2>1. Persetujuan</h2>
        <label className="check">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>Saya setuju foto wajah saya dianalisis di perangkat ini.</span>
        </label>
        <div role="group" aria-label="Tanda bahaya">
          <p style={{ fontWeight: 500 }}>Ada benjolan besar yang nyeri/bernanah dalam, atau luka terbuka?</p>
          <div className="chips">
            <button className="chip" aria-pressed={redFlag === true} onClick={() => setRedFlag(true)}>Ya</button>
            <button className="chip" aria-pressed={redFlag === false} onClick={() => setRedFlag(false)}>Tidak</button>
          </div>
        </div>
        {([
          ["Dalam 30 menit terakhir, kamu dari luar ruangan, berkeringat, atau olahraga?", outdoor, setOutdoor],
          ["Sekarang ada makeup, sunscreen, atau skincare di wajahmu?", product, setProduct],
          ["Kamu baru cuci muka dalam 30 menit terakhir?", washed, setWashed],
        ] as const).map(([q, v, set]) => (
          <div key={q} role="group" aria-label={q}>
            <p style={{ fontWeight: 500 }}>{q}</p>
            <div className="chips">
              <button className="chip" aria-pressed={v === true} onClick={() => set(true)}>Ya</button>
              <button className="chip" aria-pressed={v === false} onClick={() => set(false)}>Tidak</button>
            </div>
          </div>
        ))}
        <p className="muted">Tiga pertanyaan terakhir menentukan apakah kilap di foto bisa dibaca sebagai minyak kulit. Jerawat tetap dihitung apa pun jawabanmu.</p>
      </section>

      <section className="card">
        <h2>2. Ambil foto</h2>
        <p className="muted">Wajah menghadap lurus ke depan, cahaya terang dan merata (dekat jendela), tanpa filter, rambut tidak menutupi dahi dan pipi.</p>
        <CameraCapture facing="user" disabled={!ready || busy} onCapture={(b) => void analyse(b)} />
        {!ready && <p className="muted">Lengkapi persetujuan dan pertanyaan di atas dulu.</p>}
        {status && <p className="muted" role="status">{status}</p>}
      </section>

      {scans.length >= 2 && (
        <section className="card">
          <h2>Perkembangan</h2>
          <Trend label="Jumlah jerawat" unit="" points={scans.map((s) => ({ date: s.date, v: s.total }))} />
          {scans.filter((s) => s.oilOk !== false).length >= 2 && <Trend label="Kilap zona T (hanya foto dengan kondisi wajar)" unit="%" points={scans.filter((s) => s.oilOk !== false).map((s) => ({ date: s.date, v: s.tzoneShine }))} />}
          <Trend label="Kemerahan pipi" unit="" points={scans.map((s) => ({ date: s.date, v: s.cheekRedness }))} />
          <p className="muted">Bandingkan hanya bila cahaya dan jarak fotonya mirip. Data tersimpan di perangkat ini saja.</p>
        </section>
      )}
      {res && (
        <>
          {res.issues.length > 0 && (
            <div className="verdict v-warn" role="status">
              {res.issues.map((i) => <p key={i}>{i}</p>)}
            </div>
          )}
          <section className="card">
            <h2>Jerawat terdeteksi</h2>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={res.overlay} alt="Wajah dengan kotak di setiap jerawat yang terdeteksi" style={{ width: "100%", maxWidth: "26rem", borderRadius: "1.25rem" }} />
            <p style={{ fontSize: "1.6rem", fontWeight: 600, letterSpacing: "-0.03em" }}>
              {res.total} jerawat{" "}
              <span className="muted" style={{ fontSize: "1rem" }}>
                {few ? "(tidak ada jerawat yang jelas, atau sangat sedikit)" : `(tingkat perkiraan: ${GRADES[res.grade]})`}
              </span>
            </p>
            <div className="table-wrap">
              <table>
                <tbody>
                  {REGIONS.map((r) => <tr key={r}><td style={{ textTransform: "capitalize" }}>{r}</td><td>{res.perRegion[r]}</td></tr>)}
                </tbody>
              </table>
            </div>
            {res.grade >= 1 && !few && <p>Jerawat tingkat sedang atau lebih: sebaiknya temui dokter spesialis kulit. Rutinitas pemula tidak akan menyertakan treatment.</p>}
            <p className="muted">
              Pada data uji ACNE04 ({DET_METRICS.n.test} foto klinis), tingkat yang diturunkan dari hitungan ini tepat {Math.round(DET_METRICS.test_acc * 100)}% dan
              meleset paling jauh satu tingkat pada {(DET_METRICS.test_within_one_grade * 100).toFixed(1)}% foto. Detektor menemukan sekitar {Math.round(DET_METRICS["test_recall@0.5"] * 100)}% jerawat
              yang ditandai dokter, jadi jumlah sebenarnya bisa lebih banyak. Foto selfie bisa menurunkan akurasi. Bukan diagnosis medis.
            </p>
          </section>
          <section className="card">
            <h2>Kilap dan kemerahan</h2>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Area</th><th>Kilap</th><th>Kemerahan</th></tr></thead>
                <tbody>
                  {REGIONS.map((r) => <tr key={r}><td style={{ textTransform: "capitalize" }}>{r}</td><td>{res.metrics.shine[r].toFixed(1)}%</td><td>{res.metrics.redness[r].toFixed(1)}</td></tr>)}
                </tbody>
              </table>
            </div>
            {res.oilOk ? (
              <p>
                Kilap zona T (dahi dan hidung) {res.metrics.tzoneShine.toFixed(1)}% vs pipi {res.metrics.cheekShine.toFixed(1)}%:{" "}
                {res.metrics.tzoneShine > res.metrics.cheekShine * 1.5 + 1 ? "zona T lebih berkilap dari pipi (pola kombinasi/berminyak)." : "tidak ada perbedaan menonjol antara zona T dan pipi."}
              </p>
            ) : (
              <div className="verdict v-warn" role="status">
                <p>Kilap di foto ini belum bisa dibaca sebagai minyak kulit karena {res.oilWhy}. Angka di tabel tetap ditampilkan, tetapi tidak dipakai sebagai patokan.</p>
                <p>Untuk pembacaan minyak yang adil: cuci muka dengan pembersih lembut, tunggu 30 menit di dalam ruangan tanpa produk apa pun, lalu foto ulang.</p>
              </div>
            )}
            <p className="muted">
              Dibanding foto pertamamu: kilap zona T {delta(res.metrics.tzoneShine, res.base?.tzoneShine, 1.5)}, kemerahan pipi {delta(res.metrics.cheekRedness, res.base?.cheekRedness, 1.5)}.
              Kilap dan kemerahan adalah perkiraan sederhana dari warna piksel yang belum divalidasi secara klinis. Bandingkan hanya bila cahaya fotonya mirip.
            </p>
          </section>
          <div className="btn-row">
            <button className="btn btn-primary" onClick={save} disabled={saved}>{saved ? "Tersimpan di profil" : "Simpan ke profil"}</button>
          </div>
          <FlowNext from={1} before={() => { if (!saved) save(); }} />
          <NextStep title="Pakai hasil ini" text="Susun rutinitas yang cocok dengan kondisi kulitmu hari ini, atau cek produk yang sedang kamu pertimbangkan." actions={[loadSkin() ? { href: "/pemula", label: "Susun rutinitas" } : { href: "/kuis", label: "Jawab 2 pertanyaan dulu" }, { href: "/cek", label: "Cek produk" }]} />
        </>
      )}
    </main>
  );
}

export default function FotoPage() {
  return <ProfileGate><Foto /></ProfileGate>;
}
