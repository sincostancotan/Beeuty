import det from "@/lib/acne_det_metrics.json";
import eng from "@/lib/engine_metrics.json";
import sim from "@/lib/similar_metrics.json";

export const metadata = { title: "Transparansi model | Beeuty" };
const pct = (v: number) => `${Math.round(v * 100)}%`;

export default function Model() {
  const cats = Object.entries(eng.per_category);
  return (
    <main className="page">
      <h1>Transparansi <span className="em">model</span></h1>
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
        <p className="muted">Keterbatasan: data latih foto klinis, bukan selfie, jadi akurasi pada foto HP bisa lebih rendah. Detektor hanya menemukan sekitar {pct(det["test_recall@0.5"])} lesi yang ditandai dokter (kotak ACNE04 longgar, jadi pada IoU 0,3 recall lebih tinggi), sehingga jumlah jerawat cenderung terhitung kurang. Hanya satu lipatan yang dievaluasi, selang kepercayaan lebar. ACNE04 berlisensi untuk penggunaan akademik: model ini hanya untuk demonstrasi tugas.</p>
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
        <h2>Pencari alternatif produk</h2>
        <p>Retrieval berbasis konten: TF-IDF atas daftar bahan dengan bobot urutan INCI, kemiripan kosinus, lalu disaring mesin aturan. Leave-one-out pada {sim.n_products} produk, label jenis produk dari dataset.</p>
        <div className="table-wrap">
          <table>
            <tbody>
              <tr><td>Precision@5 jenis sama: TF-IDF + bobot posisi</td><td>{pct(sim.precision_at_5_same_type.tfidf_position)}</td></tr>
              <tr><td>TF-IDF tanpa bobot posisi</td><td>{pct(sim.precision_at_5_same_type.tfidf_flat)}</td></tr>
              <tr><td>Jaccard (tanpa bobot)</td><td>{pct(sim.precision_at_5_same_type.jaccard)}</td></tr>
              <tr><td>Acak</td><td>{pct(sim.precision_at_5_same_type.random)}</td></tr>
              <tr><td>Akurasi jenis produk (kNN) vs kelas terbanyak</td><td>{pct(sim.type_accuracy_knn)} vs {pct(sim.majority_class_share)}</td></tr>
              <tr><td>Punya 3+ alternatif bebas pewangi ({sim.n_coverage_queries} kueri)</td><td>{pct(sim.coverage_ge3_alternatives_fragrance_free)}</td></tr>
            </tbody>
          </table>
        </div>
        <p className="muted">Keterbatasan: label jenis dari Kaggle berderau (toner masuk &quot;cleanser&quot;), dan jenis produk sulit dibedakan hanya dari bahan, jadi angka absolutnya sedang. Kemiripan bahan tidak menjamin kemiripan hasil di kulit. Basis data produk AS.</p>
      </section>

      <section className="card">
        <h2>Yang belum diukur</h2>
        <ul className="list">
          <li>Akurasi OCR pada foto label: sudah diuji pada 28 foto (21 produk) dengan kunci jawaban dari daftar bahan yang tercetak. Rata-rata 41% bahan terbaca benar (selang kepercayaan 95%: 27 sampai 54%), dan 22% foto terbaca 80% atau lebih. Foto sangat gelap, huruf kecil, dan kemasan melengkung masih sering gagal, jadi hasil OCR selalu perlu diperiksa di kotak teks. Sampel kecil dan sebagian kunci jawaban hanya sebagian daftar.</li>
          <li>Kilap dan kemerahan kulit: perkiraan sederhana dari warna piksel, belum divalidasi secara klinis.</li>
          <li>Hasil pada foto selfie (bukan foto klinis ACNE04).</li>
        </ul>
        <p className="muted">Sistem ini bukan alat diagnosis. Kondisi kulit yang mengganggu perlu diperiksa dokter spesialis kulit.</p>
      </section>
    </main>
  );
}
