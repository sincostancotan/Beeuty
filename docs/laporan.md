# Beeuty: Analisis Kecocokan Bahan Skincare Berbasis Aturan dan Kecerdasan Buatan di Browser

> DRAF untuk disunting tim. Format: proposal PKM (latar belakang, rumusan masalah, solusi, hasil, pembahasan, kesimpulan). Semua angka berasal dari `docs/keputusan.md`, `docs/progress.md`, dan `eval/ocr/`. Bagian bertanda **[ISI]** harus diisi tim; draf ini tidak boleh dikumpulkan tanpa ditinjau dan diverifikasi anggota tim (aturan penggunaan GenAI mata kuliah).

**Mata kuliah:** COMP6892051 Artificial Intelligence, semester 3. **Topik SDG:** SDG-3 Good Health and Well-being. **Tim:** [ISI nama dan NIM].

## 1. Latar belakang

Pengguna skincare di Indonesia membeli produk dengan daftar bahan (INCI) yang sulit dibaca. Bahan yang dilarang BPOM, alergen pewangi, atau kombinasi bahan aktif yang saling mengiritasi tidak mudah dikenali konsumen. Akibatnya risiko iritasi dan pemakaian produk tidak aman meningkat. Beeuty dibuat untuk membantu membaca daftar bahan secara edukatif, bukan sebagai diagnosis medis. [ISI: data pendukung dengan sumber resmi; belum ada angka prevalensi yang kami verifikasi.]

## 2. Rumusan masalah

1. Bagaimana menilai kecocokan sebuah produk dengan profil kulit pengguna dari daftar bahannya, dengan hasil yang bisa dijelaskan dan ditelusuri ke sumber resmi?
2. Bagaimana mendeteksi konflik antar produk dalam satu rutinitas dan menyusun jadwal pemakaian?
3. Seberapa baik teknik AI (klasifikasi gambar, OCR, model teks) dapat membantu, dan di mana teknik itu gagal?

## 3. Solusi yang diusulkan

Sistem hibrida: **mesin aturan deterministik** sebagai penentu verdict, dan **model AI** sebagai pembantu yang dievaluasi secara jujur.

- **Mesin aturan** (Python, jalan di browser lewat Pyodide): bahan dilarang BPOM (Peraturan BPOM 25/2025, Lampiran V, 1.701 entri, pencocokan persis), alergen pewangi (Annex III Reg. (EC) 1223/2009, 81 entri), alergi dan kehamilan sebagai aturan keras, skor posisi INCI, matriks interaksi (hanya aturan bersumber yang menentukan status), pemula (F3), dan jadwal (F4). Rutinitas pemula disusun otomatis tanpa formulir: jenis kulit dan sensitivitas dari kuis, tingkat jerawat dari foto wajah terakhir. Tiap langkah ditulis sebagai "Skincare yang mengandung bahan ..." lalu diikuti produk yang mengandung minimal satu bahan itu, punya nomor BPOM, dan tidak bertanda Hindari, lengkap dengan harga dan daftar bahannya. Normalisasi ejaan bahan memakai pencocokan fuzzy (RapidFuzz); pencocokan larangan tetap persis agar tidak menuduh bahan aman.
- **Model C (tingkat jerawat dari foto):** ViT dan ConvNeXt dilatih pada ACNE04 (split resmi) dan dibandingkan; yang dipasang di situs adalah detektor lesi Faster R-CNN MobileNetV3-FPN (ONNX fp16, onnxruntime-web) yang menghitung lesi per area wajah lalu menurunkan tingkat Hayashi, karena ViT tidak punya kelas wajah bersih.
- **Model B (jenis kulit dari foto):** dicoba dua kali (B2, lalu B3 dengan 10 dataset Kaggle dan Hugging Face tambahan, deduplikasi, dan evaluasi leave-one-source-out); keduanya tidak lolos gerbang, sehingga jenis kulit tetap dari kuis.
- **Data produk:** 620 produk Sephora (USD, dengan daftar bahan), 91 produk Sociolla (Kaggle rama87, CC0; Rp, nomor BPOM, daftar bahan), 2.825 produk katalog Sociolla dan 185 produk dataset_skic hanya untuk dijelajahi (tanpa daftar bahan, tidak diberi verdict). Statistik ulasan Female Daily dipakai hanya sebagai angka agregat per jenis kulit; teks ulasan tidak ditampilkan.
- **Gerbang kualitas foto:** foto yang terlalu buram (variansi Laplacian < 18) atau terlalu gelap (rata-rata < 35) ditolak sebelum model diunduh; foto yang kurang baik tetap dianalisis dengan peringatan. Ambang dipilih dari eksperimen: hanya buram yang menurunkan akurasi detektor secara nyata.
- **Efisiensi di browser:** model jerawat (37 MB) disimpan di Cache Storage sehingga hanya diunduh sekali; model wajah dan detektor (bila sudah tersimpan) dimuat saat halaman Foto dibuka. Mesin aturan berjalan di Web Worker.
- **Model F (bahan ke jenis kulit):** TF-IDF + regresi logistik; sinyal lemah, dievaluasi tetapi tidak dipasang di situs.
- **OCR label:** Tesseract.js di browser dengan prapemrosesan (normalisasi cahaya, pelurusan kemiringan, skala 3200 px, pemilihan polaritas teks).
- **Privasi:** semua analisis di browser; foto tidak diunggah; data profil di localStorage; tersedia tombol hapus semua data.

Implementasi: Next.js 16 (ekspor statis) di Firebase Hosting gratis, https://beeuty.web.app.

### 3.1 Ringkasan algoritma AI dan machine learning

Semua komponen di tabel pertama berjalan di browser pengguna. Keputusan Cocok, Hati-hati, atau Hindari selalu berasal dari mesin aturan, bukan dari model.

**Dipasang di situs**

| No | Fitur | Algoritma | Kategori | Hasil uji |
| --- | --- | --- | --- | --- |
| 1 | Hitung jerawat dari foto wajah | Faster R-CNN MobileNetV3-FPN, fine-tune pada ACNE04, ONNX fp16; jumlah lesi diubah ke tingkat Hayashi dengan ambang yang dipilih pada data validasi | Deep learning, deteksi objek (supervised, transfer learning) | Akurasi tingkat 0,774; macro-F1 0,711 (CI 95% 0,64–0,77); mAP@0,5 0,328 (n = 292) |
| 2 | Area wajah (dahi, hidung, pipi, dagu) dan cek wajah menghadap lurus | MediaPipe Face Landmarker (478 titik), model pralatih tanpa pelatihan ulang | Computer vision, deteksi landmark | Tidak dievaluasi tersendiri |
| 3 | Membaca daftar bahan dari foto label | Tesseract.js (LSTM) dengan prapemrosesan: deteksi polaritas teks (momen ketiga), normalisasi cahaya, pelurusan kemiringan, skala 3200 px | OCR (model sekuens deep learning) dan pengolahan citra | Recall 0,41; F1 0,42 (CI 95% 0,28–0,58; n = 23 foto berkunci lengkap) |
| 4 | Verdict kecocokan produk | Sistem pakar berbasis aturan: aturan keras (larangan BPOM, alergi, kehamilan) lalu skor berbobot posisi INCI; normalisasi nama bahan dengan pencocokan string fuzzy (rasio Indel) | AI berbasis pengetahuan (expert system) | Akurasi 0,959 pada 73 kasus; presisi Hindari 1,00 |
| 5 | Produk alternatif yang mirip | TF-IDF berbobot posisi INCI dan cosine similarity, lalu disaring mesin aturan | Information retrieval, rekomendasi berbasis konten | Precision@5 0,521 (leave-one-out, 711 produk) |
| 6 | Jadwal pemakaian pagi dan malam | Constraint satisfaction problem: backtracking dengan heuristik MRV | AI klasik (pencarian) | Tidak ada metrik |

Pendukung yang bukan machine learning: gerbang kualitas foto (variansi Laplacian dan kecerahan, ambang dari eksperimen pada foto ACNE04 yang dirusak sintetis), kilap dan kemerahan kulit (statistik warna piksel, belum divalidasi), dan jenis kulit dari kuis berbasis kriteria Cleveland Clinic.

**Dicoba tetapi tidak dipasang (hasil negatif terdokumentasi)**

| Model | Algoritma | Alasan tidak dipasang |
| --- | --- | --- |
| B, B2, B3: jenis kulit dari foto | ConvNeXt-tiny fine-tune; linear probe DINOv2 (small, base, large); temperature scaling; prediksi selektif; deduplikasi dHash dan cosine embedding; evaluasi leave-one-source-out | Tidak lolos gerbang yang ditetapkan sebelum pengujian. Terbaik: berminyak vs tidak berminyak, macro-F1 0,634 (CI 0,53–0,73), syarat batas bawah > 0,65 |
| C: tingkat jerawat langsung dari foto | Vision Transformer (ViT) classifier | Diganti detektor lesi karena hitungan per area lebih bisa dijelaskan dan ViT tidak punya kelas wajah bersih |
| F: bahan ke jenis kulit | TF-IDF dan regresi logistik atas daftar INCI | ROC-AUC 0,694, sinyal lemah; tidak dipakai di kode situs |
| OCR alternatif | PaddleOCR PP-OCRv3/v4 lewat RapidOCR (deteksi DB, pengenal SVTR) | F1 0,23, di bawah Tesseract |

## 4. Hasil

| Komponen | Hasil | Catatan |
| --- | --- | --- |
| C: tingkat jerawat (detektor di situs) | mAP@0,5 0,328, recall 0,417; tingkat 4 kelas dari hitungan lesi: akurasi 0,774, macro-F1 0,711 (CI 0,64–0,77), meleset ≤ 1 tingkat pada 99,7% (n = 292, split resmi fold 0). Pembanding ViT 4 kelas: F1 0,740, akurasi 0,767 | Lolos target F1 ≥ 0,70 tetapi ViT tidak dipasang. Foto klinis ACNE04, bukan selfie; belum divalidasi klinis |
| B: jenis kulit dari foto | B2 (ConvNeXt-tiny + crop wajah): acc 0,487, F1 0,478 (CI 0,38–0,57; n = 117 setelah dedup). B3 (data tambahan): 3 kelas F1 0,451 (CI 0,36–0,54); berminyak vs tidak F1 0,634 (CI 0,53–0,73) | Tidak lolos gerbang (B3 biner butuh batas bawah > 0,65). F1 di data campuran 0,79–0,85 turun jauh di test terpisah: model mengenali sumber dataset, bukan jenis kulit. Baseline publik bocor (dilatih ulang: 0,27). Hasil negatif terdokumentasi |
| F: kecocokan bahan | ROC-AUC 0,694 ± 0,038, p = 0,02 (uji permutasi); DistilBERT 0,628 | Label lemah; tidak dipasang di situs dan tidak menentukan verdict |
| OCR label | Recall bahan 0,22 → 0,41 setelah prapemrosesan baru (28 foto, 21 produk; CI 95% 0,27–0,54); presisi 0,44, F1 0,42 (CI 0,28–0,58). Pembanding PaddleOCR (RapidOCR, model bahasa Inggris): F1 0,23 | Kunci jawaban dari daftar tercetak; 4 foto kunci parsial; varian dipilih pada foto yang sama (optimistis). PaddleOCR tidak dipakai |
| Gerbang kualitas foto | 120 foto uji ACNE04 dirusak sintetis: akurasi tingkat 0,758 (bersih) turun ke 0,29 saat buram berat; gelap, miring sampai 30°, cahaya samping, dan wajah kecil menurunkan ≤ 0,10. Foto yang ditolak gerbang: akurasi 0,40; foto lolos tanpa peringatan: 0,76 | Kerusakan sintetis pada foto klinis, bukan selfie asli; ambang perlu dicek ulang dengan selfie |
| Produk mirip | Precision@5 0,521 (TF-IDF berbobot posisi INCI + cosine) | Label kemiripan dari kategori produk, bukan penilaian ahli |
| Rule engine | 73 kasus berlabel dari sumber: akurasi 0,959, presisi Hindari 1,00, recall 0,94; 48 tes otomatis lulus | Label larangan berasal dari daftar yang sama dengan mesin (menguji normalisasi, bukan kebenaran daftar); bukan label ahli |

Pengujian yang **belum** dilakukan: kesepakatan verdict dengan penasihat farmasi atau dermatologi (target PRD ≥ 80%, 50 kasus), kuis jenis kulit dengan penilaian ahli, 50 foto label lokal (baru 28), selfie relawan Indonesia untuk menguji gerbang kualitas dan konsistensi hitungan jerawat, fairness warna kulit pada model C, kecepatan di HP, pengujian pengguna, uji di HP, Safari, dan Firefox. [ISI bila sempat dilakukan.]

## 5. Pembahasan

- **Hasil negatif dilaporkan apa adanya.** Model jenis kulit tidak dipakai karena baseline publik bocor dan model kami tidak lebih baik; keputusan ini membuat sistem lebih jujur daripada memasang model dengan skor yang tampak bagus.
- **Mengapa aturan, bukan model, menentukan verdict:** label data produk lemah (90–97% positif), sedangkan larangan BPOM dan alergi pengguna tidak boleh tertutup skor tinggi. Aturan bisa ditelusuri ke sumber dan diuji.
- **OCR:** gagal pada foto sangat gelap, huruf kecil, dan kemasan melengkung. Deteksi blok teks dicoba dan gagal, sehingga tidak dipakai. Hasil OCR selalu ditampilkan dalam kotak teks agar pengguna dapat memperbaikinya.
- **Etika (LO 6):** aplikasi tidak mendiagnosis; kehamilan hanya dari jawaban eksplisit; data kesehatan tidak keluar dari perangkat; aturan tanpa sumber (`needs_review`) hanya menjadi informasi, tidak pernah menentukan konflik; model jerawat dilatih pada data berlisensi akademik, sehingga penggunaan di luar akademik perlu izin penulis dataset.
- **Keterbatasan:** produk Indonesia dengan nomor BPOM dan daftar bahan baru 91 (pembersih, toner, serum); untuk pelembap dan sunscreen tidak ditemukan dataset Indonesia yang memuat daftar bahan, sehingga situs hanya menampilkan bahan yang disarankan; nomor BPOM berasal dari data Sociolla dan belum dicek ke cekbpom; harga adalah harga saat data diambil; batas kadar BPOM hanya dicek bila pengguna mengisi persentase; bobot skor masih hipotesis dan belum disetel dengan label ahli; sebagian sumber (kuis jenis kulit) bukan peer-reviewed.

## 6. Kesimpulan

Beeuty berhasil menjadi MVP yang berjalan penuh di browser dan gratis, dengan verdict yang dapat ditelusuri ke sumber resmi. Model AI membantu pada deteksi tingkat jerawat dan OCR, tetapi masih terbatas; keterbatasan itu dilaporkan dengan angka. Langkah berikut: validasi verdict dengan penasihat ahli, lebih banyak foto label, dan sumber peer-reviewed untuk aturan interaksi yang belum bersumber.

## Daftar pustaka (semua sudah dibuka dan diverifikasi; lihat `docs/sumber-referensi.md`)

1. Badan Pengawas Obat dan Makanan. Peraturan BPOM Nomor 25 Tahun 2025 (Lampiran I dan V). Berkas: `data/regulasi/peraturan-bpom-25-2025.pdf`. [ISI: judul resmi dan tautan.]
2. European Commission. Regulation (EU) 2023/1545 amending Regulation (EC) No 1223/2009 on fragrance allergen labelling. https://eur-lex.europa.eu/eli/reg/2023/1545
3. Martin B, dkk. Interaksi tretinoin dan benzoyl peroxide. Br J Dermatol, 1998. PMID 9990414. [ISI: judul lengkap dan penulis dari PubMed.]
4. ACNE04: Wu X, dkk. Label Distribution Learning untuk penilaian jerawat, ICCV 2019. https://github.com/xpwu95/LDL (lisensi akademik).
5. American Academy of Dermatology. How to apply sunscreen. https://www.aad.org/dermatology-a-to-z/health-and-beauty/general-skin-care/sun-protection/how-to-apply-sunscreen
6. Cleveland Clinic. Understanding Skin Types. https://health.clevelandclinic.org/understanding-skin-types (sumber sekunder, bukan peer-reviewed).
7. Smith R. Tesseract OCR engine (lewat Tesseract.js 7.0.0, Apache-2.0). https://github.com/naptha/tesseract.js [ISI: rujukan paper Tesseract bila dipakai.]

## Lampiran (dikerjakan tim, bukan oleh draf ini)

- **Formulir kontribusi** per anggota: harus diisi dan disetujui semua anggota.
- **Deklarasi penggunaan GenAI:** harus jujur. Proyek ini memakai asisten AI untuk menulis dan memperbaiki kode, mengusulkan arsitektur, membuat draf dokumen, serta menjalankan evaluasi OCR; tim memverifikasi, menyunting, dan bertanggung jawab atas hasilnya. Batas aturan: AI maksimal 50% proses kerja dan tidak boleh menggantikan analisis masalah, formulasi masalah AI, desain solusi, keputusan, evaluasi, dan pemikiran kritis tim. Tim perlu menilai sendiri apakah proporsinya memenuhi batas itu.
