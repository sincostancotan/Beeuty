import det from "@/lib/acne_det_metrics.json";
import eng from "@/lib/engine_metrics.json";

export const metadata = { title: "Transparansi model | SkinMatch" };
const pct = (v: number) => `${Math.round(v * 100)}%`;

export default function Model() {
  const cats = Object.entries(eng.per_category);
  return (
    <main className="page">
      <h1>Transparansi <span className="serif">model</span></h1>
      <p className="muted">Apa yang diukur, pada data apa, dan di mana sistem ini lemah. Angka di bawah dihitung ulang oleh skrip di repositori, bukan diketik tangan.</p>

      <section className="card">
        <h2>Pembagian kerja: aturan dan ML</h2>
        <ul className="list">
          <li><strong>Keputusan produk (Cocok / Hindari)</strong> memakai sistem pakar berbasis aturan, bukan ML: daftar bahan terlarang BPOM 25/2025 Lampiran V, batas kadar Lampiran I, alergen EU 1223/2009 Annex III, dan matriks interaksi. Aturan harus bisa dijelaskan dan diaudit.</li>
          <li><strong>Foto wajah</strong> memakai detektor jerawat (jaringan saraf) dan MediaPipe Face Landmarker untuk membagi area wajah.</li>
          <li><strong>Foto label</strong> memakai Tesseract.js (OCR), lalu nama bahan dikoreksi dengan pencocokan teks terhadap kosakata INCI.</li>
          <li><strong>Jadwal mingguan</strong> memakai pencarian backtracking (constraint satisfaction) dengan heuristik MRV.</li>
          <li>Semuanya berjalan di browser. Foto tidak diunggah.</li>
        </ul>
      </section>

      <section className="card">
        <h2>Detektor jerawat</h2>
        <p>{det.model}. Dilatih pada ACNE04 (Wu dkk., ICCV 2019), lipatan resmi 0: latih {det.n.train}, validasi {det.n.val}, uji {det.n.test} foto. Ambang dipilih di validasi, angka di bawah dari data uji.</p>
        <div className="table-wrap">
          <table>
            <tbody>
              <tr><td>Akurasi tingkat 4 kelas (Hayashi)</td><td>{pct(det.test_acc)}</td></tr>
              <tr><td>F1 makro (selang kepercayaan 95%)</td><td>{det.test_macro_f1.toFixed(2)} ({det.test_macro_f1_ci95[0].toFixed(2)} sampai {det.test_macro_f1_ci95[1].toFixed(2)})</td></tr>
              <tr><td>Meleset paling jauh satu tingkat</td><td>{(det.test_within_one_grade * 100).toFixed(1)}%</td></tr>
              <tr><td>Recall lesi (IoU 0,5)</td><td>{pct(det["test_recall@0.5"])}</td></tr>
              <tr><td>Presisi lesi (IoU 0,5)</td><td>{pct(det["test_precision@0.5"])}</td></tr>
              <tr><td>mAP@0,5</td><td>{det.test_map50.toFixed(2)}</td></tr>
              <tr><td>Selisih hitungan rata-rata dengan dokter</td><td>{det.test_count_mae.toFixed(1)} lesi (korelasi {det.test_count_corr.toFixed(2)})</td></tr>
            </tbody>
          </table>
        </div>
        <p className="muted">Keterbatasan: data latih foto klinis, bukan selfie, jadi akurasi pada foto HP bisa lebih rendah. Detektor melewatkan sekitar dua pertiga lesi kecil, sehingga jumlah jerawat cenderung terhitung kurang. Hanya satu lipatan yang dievaluasi, selang kepercayaan lebar. ACNE04 berlisensi untuk penggunaan akademik: model ini hanya untuk demonstrasi tugas.</p>
      </section>

      <section className="card">
        <h2>Mesin aturan: {eng.n_cases} kasus berlabel objektif</h2>
        <p>
          Label tiap kasus ditentukan sumber (daftar BPOM, teks alergi pengguna, batas kadar), bukan pendapat. Akurasi {pct(eng.accuracy)}; untuk kelas Hindari: presisi {pct(eng.hindari_precision ?? 0)}, recall {pct(eng.hindari_recall ?? 0)}
          ({eng.confusion_hindari.tp} benar, {eng.confusion_hindari.fp} salah tandai, {eng.confusion_hindari.fn} terlewat).
        </p>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Kategori</th><th>Benar</th></tr></thead>
            <tbody>{cats.map(([k, v]) => <tr key={k}><td>{k.replaceAll("_", " ")}</td><td>{v}</td></tr>)}</tbody>
          </table>
        </div>
        <p>
          Normalisasi nama bahan pada salah ketik satu huruf ({eng.normalisation_typo.n} bahan acak): hanya cocok persis {pct(eng.normalisation_typo.exact_match_only)}, dengan pencocokan fuzzy {pct(eng.normalisation_typo.with_fuzzy)}.
        </p>
        <p className="muted">
          Keterbatasan: salah ketik pada nama bahan terlarang yang pendek (di bawah 9 huruf) tidak dikoreksi, sehingga lolos. Skor 0 sampai 100 memakai bobot buatan tangan (belum dipelajari dari data), dan 10 dari 11 aturan interaksi masih berstatus needs_review: hanya yang bersumber yang memengaruhi verdict. Kasus uji dibuat dari 620 produk Sephora (pasar AS), bukan produk Indonesia.
        </p>
      </section>

      <section className="card">
        <h2>Yang belum diukur</h2>
        <ul className="list">
          <li>Akurasi OCR pada foto label asli (baru ada tes pada teks sintetis dan perbaikan nama bahan).</li>
          <li>Kilap dan kemerahan kulit: perkiraan sederhana dari warna piksel, belum divalidasi secara klinis.</li>
          <li>Hasil pada foto selfie (bukan foto klinis ACNE04).</li>
        </ul>
        <p className="muted">Sistem ini bukan alat diagnosis. Kondisi kulit yang mengganggu perlu diperiksa dokter spesialis kulit.</p>
      </section>
    </main>
  );
}
