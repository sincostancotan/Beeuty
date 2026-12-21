# Catatan keputusan Beeuty

Format: **Keputusan**, **Alternatif**, **Alasan**, **Konsekuensi / syarat tinjau ulang**. Tambahkan entri baru di bawah setiap kali ada pilihan desain. Status: `final`, `sementara` (menunggu sumber/saran), atau `diusulkan`.

## A. Data, model, dan evaluasi

### A1. Jenis kulit dari kuis, bukan dari foto (final, 18 Nov 2026)
- **Alternatif:** terus memperbaiki model B (klasifikasi jenis kulit dari foto).
- **Alasan:** B v1 (ConvNeXt-tiny acc 0,444) dan v2 (crop wajah, acc 0,487, CI 0,38 sampai 0,57) tidak mengalahkan baseline publik dima806 (0,538). Baseline itu sendiri bocor: dilatih ulang dengan resep yang sama hasilnya 0,27, dan sebagian data tumpang-tindih. Dataset pengganti dicari di Kaggle, HF, dan literatur: 60% tumpang-tindih, tertutup, atau tanpa lisensi.
- **Cara menyajikannya di laporan:** sebagai hasil negatif terdokumentasi (kita mengukur, menemukan kebocoran pada baseline publik, lalu memilih kuis). Ini lebih kuat daripada memasang model yang skornya terlihat bagus tetapi tidak bisa dipertanggungjawabkan: penilai bisa menelusuri alasan keputusan, dan angka kita jujur.
- **Konsekuensi:** model B dicatat sebagai hasil negatif di laporan. Foto hanya dipakai untuk kondisi harian (model C, indeks kilap). Tinjau ulang jika ada dataset jenis kulit berlisensi jelas dan tanpa duplikasi.
- **Ditinjau ulang 21 Des 2026 (K2):** model B3 dengan 8 keluarga dataset tambahan juga tidak lolos gerbang. A1 tetap berlaku.

### A2. Model C memakai split resmi ACNE04 dan backbone yang dipilih lewat validasi (final)
- **Alternatif:** memakai mirror HF `ManuelHettich/acne04`, atau memilih backbone berdasarkan skor test.
- **Alasan:** mirror HF hanya berisi sekitar 386 gambar, bukan ACNE04 penuh (1.457). Split resmi NNEW fold 0 menghindari kebocoran. Pemilihan ViT dilakukan di validasi supaya test tidak ikut dipakai memilih (ConvNeXt di test sedikit lebih tinggi, 0,765 vs 0,740, tetapi tidak dipakai sebagai dasar pilihan).
- **Konsekuensi:** F1 makro 0,740 lolos target 0,70. Tingkat keparahan tidak dipakai sebagai diagnosis.

### A3. Model F (bahan ke jenis kulit) hanya sinyal lemah, bukan penentu (final)
- **Alternatif:** menjadikan model F sebagai penentu verdict, atau DistilBERT.
- **Alasan:** label positif 90 sampai 97%, jadi baseline "semua cocok" sudah F1 0,939. TF-IDF + LogReg hanya AUC 0,694 (p = 0,02 uji permutasi). DistilBERT AUC 0,628 dan tidak lebih baik. Label "semua nol" berarti data kosong, bukan "tidak cocok".
- **Konsekuensi:** verdict ditentukan rule engine yang deterministik dan bisa dijelaskan. Model F belum tersambung ke skor.

### A4. Higiene evaluasi (final)
- Dedup berdasarkan id sumber dan dHash. Pemilihan model hanya di validasi. Bootstrap CI, group CV, uji permutasi, dan AUC untuk label yang 90% positif. **Alasan:** hasil awal terlihat bagus karena kebocoran dan baseline trivial; tanpa langkah ini klaim di laporan tidak bisa dipertanggungjawabkan.

### A5. Model dipublikasikan private di HF dengan model card jujur (final)
- **Alasan:** hasil lemah dan lisensi dataset belum semuanya jelas untuk publik. Bisa dibuka nanti untuk lomba setelah lisensi dicek.

## B. Rule engine dan basis pengetahuan

### B1. Hard rule dulu, baru skor; LLM tidak pernah menentukan verdict (final)
- **Alternatif:** satu skor gabungan, atau LLM yang menilai.
- **Alasan:** bahan dilarang BPOM, alergi pengguna, dan kehamilan tidak boleh "ditutupi" skor tinggi dari bahan lain. Aturan deterministik bisa ditelusuri ke sumber dan diuji.
- **Konsekuensi:** bobot skor (penalti 8 atau 25 dikali bobot posisi INCI, alergen 4 atau 10) masih hipotesis, perlu disetel dengan 50 kasus uji.

### B2. Daftar larangan BPOM dicocokkan persis (exact match) dari Lampiran V (final)
- **Alternatif:** pencocokan fuzzy.
- **Alasan:** fuzzy pada daftar larangan bisa menuduh bahan aman (false positive) dan memberi dampak besar. Fuzzy (RapidFuzz >= 85) hanya dipakai untuk menormalkan ejaan bahan, lalu hasil normalisasi baru dicocokkan persis.
- **Konsekuensi:** parser punya self-check (lebih dari 1.600 baris, paling banyak 5 hilang). 402 dari 437 entri adalah catatan "dipindah", bukan bahan.

### B3. Batas kadar BPOM hanya dicek jika pengguna mengisi persentase dari label; subset Lampiran I dikurasi (sementara)
- **Alternatif:** memuat seluruh Lampiran I, atau menebak kadar dari posisi INCI.
- **Alasan:** daftar INCI tidak memuat persentase, jadi menebak berisiko menuduh atau meloloskan salah. Lampiran I besar dan butuh persetujuan substansi; yang dikurasi hanya salicylic acid (2%, no. 124), AHA (10% total, no. 52), benzoyl peroxide (no. 26).
- **Konsekuensi:** halaman 48 (syarat AHA pemakaian profesional) dan 196 belum dicek. Perluas bertahap dan tinjau lagi dengan pembimbing.

### B4. Benzoyl peroxide diperlakukan sebagai obat, tidak pernah "Cocok" (final)
- **Alasan:** Lampiran I no. 26 membatasinya untuk kuku pada kosmetik. Merekomendasikannya di rutinitas kosmetik bertentangan dengan sumber kita sendiri. Karena itu F3 hanya menawarkan salicylic acid sebagai treatment jerawat.

### B5. Alergen: daftar lengkap Annex III, bukan hanya perubahan 2023/1545 (final, 18 Nov 2026)
- **Alasan:** parser pertama hanya memuat entri baru atau yang diganti (132 baris), sehingga linalool dan geraniol tidak ada. Daftar konsolidasi Reg. 1223/2009 (versi 2023-08-16) memberi 81 entri. Parser punya assert untuk alergen kunci.

### B6. Matriks interaksi: hanya aturan `sourced` yang menentukan status (final)
- **Alasan:** hanya retinoid + benzoyl peroxide yang punya sumber primer (Martin 1998, PMID 9990414). Sembilan aturan lain berasal dari PRD awal tanpa sumber. Menyatakan "konflik" tanpa sumber berisiko salah. Aturan itu tetap ditampilkan sebagai catatan.
- **Konsekuensi:** `needs_review` menunggu sumber atau saran pembimbing.

### B7. Tidak memakai skor comedogenic atau iritasi per bahan (final)
- **Alasan:** tidak ada tabel yang bisa dibaca mesin dan bersumber jelas (Fulton 1984 hanya PDF). Skor tanpa sumber akan terlihat ilmiah padahal tebakan.

### B8. Kehamilan hanya dari jawaban eksplisit, tidak ditebak dari HPHT (final)
- **Alasan:** menyimpulkan kehamilan dari data haid itu sensitif dan bisa salah. Jawaban "tidak ingin menjawab" tidak memblokir bahan apa pun.

### B9. Niacinamide tidak dihitung sebagai "bahan aktif" pada aturan perawatan dokter (sementara)
- **Alasan:** niacinamide ada di banyak pelembap; menandai semuanya akan membuat aturan itu tidak berguna (ditemukan lewat tes yang gagal).
- **Konsekuensi:** perlu dikonfirmasi pembimbing.

### B10. Nilai di bawah 75 skor, kurang dari 30% bahan tidak dikenal, dan tanda bahaya (final)
- Skor >= 75 "Cocok", 50 sampai 74 "Cocok dengan catatan", di bawah itu "Kurang disarankan". Bahan aktif pengiritasi selalu membatasi hasil ke "Cocok dengan catatan". Lebih dari 30% bahan tidak dikenal diberi label "data kurang". Tanda bahaya (red flag) membuat sistem tidak memberi verdict sama sekali dan mengarahkan ke dokter.

## C. Produk dan arsitektur

### C1. Fusi kondisi: kuis + check-in harian + foto (final untuk desain)
- Jenis kulit dari kuis dan pengakuan sendiri; kondisi harian dari check-in, indeks kilap relatif terhadap pindai pertama pengguna, dan model C (bobot 0,6 / 0,4, hanya jika keyakinan >= 0,6). Foto tidak dipakai menentukan jenis kulit (lihat A1).

### C2. Kuis jenis kulit memakai kriteria Cleveland Clinic (sementara, 19 Nov 2026)
- **Alternatif:** AAD, atau instrumen berjurnal (mis. Baumann).
- **Alasan:** halaman AAD yang dicari mengembalikan 404. Cleveland Clinic adalah institusi medis dan halamannya bisa dibaca langsung. Kriterianya: pengamatan 30 menit setelah cuci muka.
- **Konsekuensi:** itu bukan sumber peer-reviewed. UI menyebutnya penilaian mandiri. Ganti jika ada sumber yang lebih kuat untuk laporan.

### C3. Stack: Next.js 16 + TypeScript + Tailwind 4, FastAPI tanpa status (final)
- **Alternatif:** Vite + React, Streamlit, shadcn/ui, TanStack Query, react-hook-form + zod, Redux/Zustand.
- **Alasan:** PRD memilih Next.js dan Vercel. Streamlit kurang cocok untuk alur multi-halaman. Untuk demo, state form dan fetch biasa sudah cukup, jadi pustaka tambahan ditunda (kurangi kode dan dependensi). Versi paket diambil dari `npm view` (Next 16.4.6), bukan dari asumsi 15.
- **Konsekuensi:** tinjau ulang bila form makin kompleks. Tes otomatis frontend (Vitest/Playwright) belum ada.

### C4. localStorage dulu, Supabase nanti (sementara, hanya demo)
- **Alasan:** tidak terblokir menunggu proyek Supabase. Semua akses lewat `frontend/lib/storage.ts` sehingga mudah diganti.
- **Risiko:** data kesehatan di browser tidak boleh dipakai pengguna sungguhan. Sebelum rilis: Supabase dengan RLS, persetujuan tersimpan di server.

### C5. API tanpa status: klien mengirim rak dan profil di setiap permintaan (sementara)
- **Alasan:** rak dan profil belum punya database. Endpoint bisa diuji tanpa setup apa pun.

### C6. Desain berbasis token CSS di satu berkas, tab bar bawah di HP (sementara)
- **Alasan:** pengguna akan mengirim preferensi desain. Semua warna dan ukuran ada di `frontend/app/globals.css`, jadi pergantian tema tidak menyentuh halaman. Target sentuh >= 44 px dan font input 16 px (mencegah zoom otomatis iOS).

### C7. CORS hanya untuk `http://localhost:3000` (sementara)
- **Alasan:** prinsip hak akses minimum. Ganti ke origin hasil deploy sebelum rilis.

## D. Proses

### D1. Sumber harus resmi dan terverifikasi (final)
- Peraturan BPOM 25/2025, Regulation (EC) 1223/2009, 2023/1545, dan literatur ber-PMID. Sumber yang tidak bisa dibuka (mis. AAD 404) dicatat apa adanya, tidak ditebak.

### D2. Commit hanya atas nama pengguna, tanpa atribusi Claude (final, 19 Nov 2026)
- **Alasan:** permintaan pengguna; repo adalah karya mata kuliah. Riwayat lama ditulis ulang dan di-force-push. Deklarasi penggunaan GenAI tetap ditulis pengguna di formulir AOL.

### D3. Prioritas bila waktu mepet (diusulkan, 19 Nov 2026)
- **Dipotong dulu:** foto/model C di web, OCR, Supabase. **Dipertahankan:** F1, F2, F3, F4, kuis. **Alasan:** demo tetap utuh tanpa ketiganya; dicatat sebagai pengembangan lanjutan. Menunggu persetujuan pengguna.

## E. Fitur 3 dan 4 (20 Nov 2026)

### E1. Contoh produk F3 dari database seed lokal SQLite (sementara, 20 Nov 2026)
- **Alternatif:** tanpa contoh merek; Supabase/Postgres langsung; dataset Skincare Products Clean (UK, lisensi "Unknown"); scraping toko Indonesia.
- **Alasan:** PRD meminta 2 sampai 3 contoh per langkah. Dataset Kaggle "Cosmetics datasets" (1.472 produk Sephora, lisensi GPL-2) punya INCI, harga, dan label jenis produk. SQLite (modul bawaan Python) tidak butuh server, skemanya mudah dipindah ke Postgres/Supabase, dan dibangun ulang oleh `training/build_products_db.py`. Scraping toko Indonesia berisiko hukum dan tidak bersumber resmi.
- **Pembersihan:** label Kaggle berisik (toner di Cleanser, body spray di Sun protect), jadi nama berisi toner/body/eye/spray/mask/tint/dll dibuang; 620 produk tersisa (cleanser 163, pelembap 165, sunscreen 99, treatment 193). Seleksi memakai rule engine yang sama dengan F1 (alergi, larangan BPOM, kehamilan), langkah inti tidak boleh mengandung aktif kuat, treatment hanya salicylic (+ niacinamide), lalu diurutkan skor dan harga.
- **Konsekuensi:** pasar AS, harga USD, tanpa data halal. "Anggaran" memakai tingkat harga relatif (hemat = sepertiga termurah per jenis), bukan rupiah. Berkas DB tidak di-commit (GPL-2, mudah dibangun ulang); saat deploy perlu langkah build. Label jenis produk bisa salah, hasilnya contoh demo, bukan rekomendasi. Ganti dengan database produk Indonesia bersumber (mis. data BPOM) untuk rilis.

### E2. Treatment jerawat di F3 hanya salicylic acid, dan diblokir pada kondisi tertentu (final)
- **Alternatif:** salicylic atau benzoyl peroxide seperti di PRD; retinoid/AHA.
- **Alasan:** benzoyl peroxide berstatus obat di KB kita (B4). Treatment ditahan bila kulit sensitif, kemerahan, hamil, perawatan dokter, atau jerawat tingkat >= 2: tidak ada sumber yang menyatakan aman, jadi default-nya tidak merekomendasikan. Red flag tidak menghasilkan rutinitas sama sekali, sama seperti engine.
- **Konsekuensi:** pada kehamilan "tidak ingin menjawab" treatment tetap boleh (konsisten dengan B8). Tinjau dengan pembimbing.

### E3. Tipe kulit "normal" di F3 adalah asumsi (sementara)
- Tabel PRD tidak punya baris untuk kulit normal. Dipakai lotion ringan dengan glycerin dan hyaluronic acid, tanpa treatment kecuali dipilih. Perlu konfirmasi.

### E4. Panduan sunscreen mengikuti AAD (final, 20 Nov 2026)
- Diverifikasi di halaman AAD "How to apply sunscreen" (https://www.aad.org/dermatology-a-to-z/health-and-beauty/general-skin-care/sun-protection/how-to-apply-sunscreen): minimal 1 sendok teh (sepanjang jari telunjuk dan jari tengah) untuk wajah, leher dan telinga ikut dilindungi, ulangi setiap dua jam dan segera setelah berenang atau berkeringat. Teks "dua ruas jari" dari PRD diganti karena tidak sama dengan sumber.

### E5. Jadwal F4 dibentuk dari aturan penempatan sederhana, bukan optimasi (final untuk MVP)
- **Alternatif:** solver batasan atau memakai konflik penuh sebagai pembatas.
- **Alasan:** aturan tetap mudah dijelaskan dan diuji: retinoid malam Senin/Rabu/Jumat; exfoliant malam terpisah (Sabtu, lalu Selasa, Minggu) agar tidak sama malam dengan retinoid; benzoyl peroxide dan vitamin C hanya pagi (retinoid + BP bersumber Martin 1998). Produk tanpa bahan aktif mengikuti slot pilihan pengguna.
- **Konsekuensi:** lebih dari 3 exfoliant akan berputar ke hari yang sama. Konflik tetap dicek setelah penempatan dan diberi peringatan; tidak ada pergeseran manual dengan peringatan (belum). Urutan dalam slot mengikuti urutan rak dengan sunscreen terakhir karena produk belum punya kategori.

### E6. `POST /schedule` tanpa status, bukan `GET/PUT /schedule` (sementara)
- PRD mendefinisikan jadwal tersimpan di database. Tanpa Supabase, klien mengirim rak dan server menghitung ulang. Checklist dan streak disimpan di localStorage per tanggal.

### E7. Pengingat sunscreen, UV/AQI, dan catatan fase luteal ditunda (diusulkan)
- Pengingat butuh Web Push dan layanan UV/AQI (P1 di PRD). Catatan fase luteal butuh HPHT, yang sengaja tidak kita kumpulkan (B8). Ditunda tanpa memengaruhi demo.

### E8. Perbaikan normalisasi INCI bersinonim dalam kurung (final, 20 Nov 2026)
- **Temuan:** contoh produk dengan "Parfum (Fragrance)" lolos filter alergi pewangi karena teks itu tidak dikenali sebagai parfum. Ini bug nyata di F1 juga, karena format INCI dengan sinonim dalam kurung sangat umum.
- **Perbaikan:** `kb.normalise` mencoba teks utuh, lalu tiap bagian di dalam dan di luar kurung. Ada tes regresi. Catatan: bagian yang tidak dikenal tidak menurunkan kepercayaan, hanya yang dikenal yang dipakai.

## F. Desain dan hosting (22 Nov 2026)

### F1. Desain mengikuti referensi Calmora: landing page, kaca buram, gerak halus (sementara)
- **Alternatif:** tetap desain polos sebelumnya; tunggu preferensi desain pengguna.
- **Alasan:** pengguna meminta desain ini. Referensinya hanya galeri gambar, jadi yang ditiru gaya (palet, tipografi, komposisi, nuansa gerak), bukan teks atau gambar pembuatnya. Semua nilai ada di satu berkas token, sehingga mudah diganti bila pengguna mengirim preferensi lain. Detail dan batasannya di `docs/DESIGN.md`.
- **Konsekuensi:** beranda berpindah ke `/`, profil ke `/profil`. Navigasi: pil kaca di atas, tab bar kaca di bawah untuk HP. Gerak dimatikan oleh `prefers-reduced-motion`.

### F2. Foto: satu foto Pexels, selebihnya gradien dan blob blur (sementara)
- **Alasan:** pencarian foto skincare bebas lisensi hanya menghasilkan dua kandidat. Satu memperlihatkan merek pihak ketiga pada botol, jadi dibuang. Bagian yang butuh foto lain memakai gradien dan blob blur yang selaras dengan tema. Tambah foto bersumber jelas nanti.

### F3. Hosting: semuanya statis di Firebase Hosting Spark; mesin Python berjalan di browser lewat Pyodide (final untuk demo, 23 Nov 2026)
- **Percobaan gagal:** Space Docker di Hugging Face dengan akun gratis ditolak HTTP 402 ("Docker Spaces on free cpu-basic requires a PRO subscription"). Tidak ada yang terbentuk atau terunggah. Cloud Run/Functions ditolak karena wajib Blaze (kartu).
- **Alternatif yang dipertimbangkan:** Render free (tidur 15 menit, syarat kartu belum diverifikasi, butuh data produk di repo); tulis ulang mesin ke TypeScript (sekitar 500 baris, risiko hasil berbeda).
- **Keputusan:** Pyodide (Python 3.14 di WebAssembly) menjalankan `backend/beeuty/services.py` di Web Worker. Kode Python dan tes tetap satu-satunya sumber kebenaran. Bundel Python 266 KB (`deploy/make_pybundle.py`), runtime Pyodide di-host sendiri (`scripts/copy-pyodide.mjs`).
- **Temuan yang memaksa perubahan:** (1) rapidfuzz tidak punya wheel Pyodide, jadi `kb.py` punya fallback Python murni dengan skor identik (LCS, indel ratio). (2) Fuzzy murni Python di wasm lambat (satu pemanggilan starter 32 detik), jadi normalisasi token katalog dihitung di build dengan rapidfuzz native dan disimpan di `data/norm_cache.json`; sesudahnya 28 ms. (3) CDN jsdelivr hanya 110 KB/s dari jaringan ini (wasm 9,6 MB butuh 86 detik) sedangkan Firebase memberi 2,4 MB/s, jadi runtime di-host sendiri. (4) Vocabulary INCI sebelumnya membaca file di `data/raw` yang di-gitignore, sehingga deployment mana pun akan menganggap hampir semua bahan "tidak dikenal"; sekarang `knowledge/inci_vocab.txt` (3.523 nama, `training/build_vocab.py`) di-commit. (5) sqlite3 tidak ada di Pyodide, jadi seed produk berpindah ke JSON.
- **Konsekuensi:** muat pertama sekitar 13 MB (sekali, lalu cache browser). Backend FastAPI (`api.py`) tetap ada dan memakai `services.py` yang sama, berguna untuk pengujian dan host Docker mana pun.

### G1. Foto label bahan: OCR Tesseract.js di browser (sementara, 23 Nov 2026)
- **Alternatif:** OCR server (Cloud Vision, berbayar), pengetikan manual saja.
- **Alasan:** pengguna meminta agar bahan tidak dimasukkan satu per satu. Tesseract.js (Apache-2.0) berjalan di perangkat, jadi foto tidak diunggah. Teks hasil OCR selalu ditampilkan di kotak yang bisa diedit sebelum dianalisis, karena OCR bisa salah baca (aturan sejak PRD).
- **Batas yang diketahui:** diuji hanya pada label sintetis yang bersih (terbaca sempurna). Label asli yang melengkung, kecil, atau mengilap hampir pasti kurang akurat; data bahasa dan worker Tesseract diunduh dari CDN publik saat pertama dipakai.

### G2. Foto wajah: model C (ViT) int8 ONNX dijalankan di browser (sementara, 23 Nov 2026)
- **Alternatif:** endpoint `/scans` di server (butuh host berbayar), tanpa foto wajah.
- **Alasan:** pengguna ingin fitur foto wajah. ONNX Runtime Web (MIT, wasm) menjalankan model di perangkat, sehingga foto wajah tidak meninggalkan perangkat (kuat untuk privasi). Model diekspor dengan `training/export_acne_onnx.py` dan dikuantisasi dinamis int8: 327 MB menjadi 82 MB. Pemeriksaan: argmax sama dengan fp32 pada 40/40 foto wajah (selisih probabilitas rata-rata 0,0056), dan keluaran browser sama dengan PyTorch fp32 pada satu foto uji (66/11/9/14% vs 65,3/11,4/9,0/14,2%).
- **Batas yang diketahui:** (1) pemeriksaan kuantisasi memakai foto wajah dari dataset jenis kulit, bukan gambar ACNE04, jadi F1 versi int8 belum diukur ulang; F1 0,74 adalah angka fp32. (2) Model dilatih hanya pada wajah berjerawat dan tidak punya kelas "tanpa jerawat", sehingga analisis hanya dijalankan bila pengguna menjawab ada jerawat. (3) Preprocessing meniru evaluasi (seluruh gambar di-resize 224x224, tanpa crop). (4) Indeks kilap adalah heuristik (piksel hampir putih berkejenuhan rendah di oval tengah) relatif terhadap foto pertama pengguna, belum divalidasi. (5) Tidak ada deteksi wajah: pemeriksaan kualitas hanya soal terang dan ketajaman.
- **Risiko lisensi (perlu keputusan sebelum situs dibuka untuk umum):** bobot model berlisensi "hanya akademik" mengikuti ACNE04, dan situs menyajikan berkas model ke siapa pun yang membuka halaman Foto. Untuk demo mata kuliah ini masih masuk akal, tetapi untuk lomba atau rilis umum, minta izin penulis ACNE04 atau hapus `public/models/acne.int8.onnx` dan nonaktifkan halaman Foto.
- **Kuota:** Firebase Spark membatasi transfer data bulanan; satu pengguna baru mengunduh sekitar 82 MB model (sekali, lalu cache).

### G3. Ambang jerawat disesuaikan dengan kelas Hayashi (final, 23 Nov 2026)
- **Temuan:** kelas model C adalah ringan(0), sedang(1), berat(2), sangat berat(3), tanpa kelas bersih, tetapi engine dan F3 memblokir treatment mulai level 2 dengan pesan "sedang-berat". PRD menulis "sedang sampai berat", jadi ambang yang benar adalah level 1 ke atas.
- **Perbaikan:** ambang menjadi `acne_level >= 1`; `None` berarti tidak ada jerawat atau tidak diketahui. Hasil model dipakai hanya bila keyakinan >= 0,6. Ada tes untuk level 0 (treatment tetap) dan level 1 (treatment diblokir).

### H1. Foto wajah: detektor lesi menggantikan ViT (25 Nov 2026)
- **Alasan:** ViT 4 kelas selalu "kurang yakin" pada wajah bersih (tidak ada kelas bersih, dilatih foto klinis). Detektor Faster R-CNN MobileNetV3-FPN menghitung lesi per area wajah (MediaPipe 478 titik), lalu hitungan diubah menjadi tingkat Hayashi dengan ambang yang dipilih di validasi.
- **v1 vs v2 (lipatan 0, uji 292 foto):** v2 (stride 8/16/32, 1280 px) lebih baik di kualitas deteksi (mAP@0,5 0,319 vs 0,259; recall 0,409 vs 0,355) tetapi tingkat jerawat setara dalam selang kepercayaan (F1 makro 0,695 vs 0,705) dan selisih hitungan lebih besar (5,1 vs 4,4). **Keputusan:** v1 tetap dipakai di situs; v2 dilaporkan sebagai perbandingan arsitektur. Keduanya di bawah ViT untuk 4 kelas (F1 0,74), tetapi detektor menunjukkan lesi dan tidak memaksa kelas pada wajah bersih.
- **TTA (`training/eval_det_tta.py`, v2, sampel acak 60 val + 150 uji, CPU):** flip tidak mengubah hasil; tiling 2x2 menurunkannya (F1 makro 0,51 vs 0,63 dasar; presisi 0,26 vs 0,44; korelasi hitungan 0,34 vs 0,82) karena kotak ganda dan potongan di tepi ubin. **Keputusan:** TTA tidak dipakai. Hasil mentah di `eval/det_tta_v2_subset.json`. Sampel kecil: F1 dasar pada sampel (0,63) lebih rendah dari seluruh uji (0,695).
- **Belum dikerjakan:** pelatihan ulang dengan augmentasi mirip selfie, evaluasi IoU 0,3, validasi silang 5 lipatan (butuh GPU Kaggle, beberapa jam).

### H2. Evaluasi mesin aturan pada kasus berlabel objektif (25 Nov 2026)
- **Metode:** `training/eval_engine.py` membuat `eval/cases.csv` (73 kasus, seed 42) dengan label dari sumber, bukan pendapat: nama persis di Lampiran V, teks alergi pengguna, batas kadar Lampiran I, hamil + retinol, perawatan dokter + salicylic, red flag, benzoyl peroxide tidak boleh "Cocok", dan kontrol negatif dari produk nyata.
- **Temuan (dua bug nyata):** (1) `kb._aliases` memotong nama kimia panjang di tanda kurung dan titik koma, sehingga "urea", "benzoic acid", "coumarin", "ethanol" menjadi alias terlarang dan 117 dari 620 produk seed ditandai Hindari secara keliru; entri bersyarat ("kecuali bila...", "pewarna rambut") diperlakukan sebagai larangan mutlak (petrolatum). Setelah perbaikan tersisa 3 produk (styrene dan chromium dari data sumber). (2) Catatan kaki "Linalool. *Plant Origin." meloloskan alergi pengguna.
- **Hasil setelah perbaikan:** akurasi 0,959; Hindari presisi 1,00, recall 0,94 (3 terlewat: salah ketik pada nama terlarang pendek di bawah 9 huruf, sengaja tidak di-fuzzy agar tidak salah tandai). Normalisasi salah ketik 1 huruf: 3,7% (persis) vs 99,5% (fuzzy), 400 bahan acak.
- **Batas:** kasus dibuat dari produk Sephora (AS). Label untuk nama terlarang bersumber dari daftar yang sama dengan mesin, jadi kategori itu menguji normalisasi, bukan kebenaran daftar. Bobot skor belum dipelajari.

### H3. Jadwal mingguan sebagai CSP (25 Nov 2026)
- Backtracking dengan MRV (`schedule.solve`): variabel = produk, domain = pola (slot, hari) berurut menurut preferensi, kendala = aturan interaksi + kelas aktif sama + retinoid maksimal 3 malam tidak berurutan. Bila tidak ada solusi (mis. dua retinoid), tata letak lama dipakai dan konflik muncul sebagai peringatan (`solver: "fallback"`).

### H4. Detektor v3 dipasang, format fp16 bukan int8 (25 Nov 2026)
- **Pelatihan:** kernel `model_d3` (arsitektur v2 + augmentasi mirip selfie: zoom, turun-naik resolusi, blur, white balance, noise; EMA bobot; 26 epoch). Uji ACNE04 lipatan 0, fp32: mAP@0,5 0,328 (v2 0,319; v1 0,259), mAP@0,3 0,633, recall 0,417, akurasi 4 kelas 0,774, F1 makro 0,711 (selang 0,64 sampai 0,77), meleset paling jauh satu tingkat 99,7%. Selisih F1 antar v1, v2, v3 masih di dalam selang kepercayaan; hitungan lesi sedikit lebih jauh dari dokter daripada v1 (MAE 5,2 vs 4,4). Dipilih karena membaik di mAP, recall, dan akurasi.
- **int8 ditolak:** kuantisasi dinamis int8 membuat hitungan turun ~10% dan, setelah ambang dikalibrasi ulang di validasi (`training/eval_det_onnx.py`), akurasi 0,747 dan F1 makro 0,654. Bobot fp16 (cast ke fp32 saat dipakai, 37 MB) menghasilkan hitungan identik dengan fp32 pada 30 foto uji (`training/check_int8_det.py`). Situs memakai fp16.
- **Koreksi atas klaim lama:** versi v1 yang sebelumnya terpasang adalah int8 dengan angka fp32 dari pelatihan, dan tidak pernah diukur ulang sebagai int8. Angka v1 di atas karena itu bisa terlalu optimistis untuk apa yang dulu berjalan di situs.
- **Batas:** foto klinis ACNE04 yang dipotong dekat tidak lolos filter area wajah (MediaPipe), jadi pada foto seperti itu aplikasi bisa melaporkan 0 jerawat padahal detektor menemukannya; aplikasi dirancang untuk selfie.

### H5. HTML tidak di-cache, aset tetap immutable (26 Nov 2026)
HTML di Firebase Hosting bawaannya `max-age=3600`. Setelah deploy desain baru, browser yang masih memegang HTML lama menampilkan tampilan lama selama sekitar satu jam, karena HTML lama menunjuk ke berkas CSS lama yang tersimpan sebagai immutable. Sekarang semua halaman HTML memakai `Cache-Control: no-cache` (tetap divalidasi lewat ETag), sedangkan `/_next/static/**`, `/models/**`, dan `/pyodide/**` tetap immutable.

### I1. Jadwal sebagai kalender, tersambung ke Google Calendar lewat tautan (26 Nov 2026)
Jadwal ditampilkan sebagai kalender bulanan (PRD F4: "kalender mingguan, slot AM dan PM per hari"). Pengguna mengatur jam pagi dan malam (bawaan 07:00 dan 21:00, tersimpan di perangkat). Hari yang isi slotnya identik digabung menjadi satu acara berulang, sehingga rak biasa menghasilkan 2 sampai 4 acara. Penyambungan memakai tautan template Google Calendar (`action=TEMPLATE` dengan `recur=RRULE:...`) dan unduhan .ics, **bukan** Google Calendar API. Alasannya: tanpa login atau OAuth, gratis, datanya hanya dikirim ke Google saat tombol ditekan. Konsekuensinya satu klik per acara dan tidak ada sinkronisasi otomatis. Perbaikan kecil: tanggal lokal (`localIso`) menggantikan `toISOString()` yang memakai UTC dan menampilkan tanggal kemarin di pagi hari WIB.

### I2. Katalog produk dan pemula yang terblokir tanda bahaya (26 Nov 2026)
PRD memuat contoh produk di F3, pencarian database di F1, dan database produk sebagai P1. Sebelumnya contoh produk hanya muncul setelah rutinitas disusun, dan hilang bila profil menyimpan tanda bahaya. Sekarang ada halaman `/produk` (620 produk seed, pencarian, filter jenis dan anggaran, verdict per produk dari mesin aturan, tombol Ke rak dan Cek detail). Mesin hanya dijalankan pada produk yang tampil (penomoran berbasis kursor). **Aturan keselamatan PRD tetap berlaku:** bila tanda bahaya dicentang, rutinitas dan verdict tidak diberikan dan katalog hanya menjadi daftar produk tanpa verdict dengan peringatan dokter. Pengguna bisa menghapus tanda itu lewat tombol "Kondisi itu sudah tidak ada". Data tetap produk Sephora AS (USD, tanpa halal dan BPOM). Diperbarui di K1: produk Indonesia ditambahkan.

### I3. Kamera menjadi pintu masuk utama (26 Nov 2026)
Tab bar HP memiliki tombol kamera bulat di tengah menuju `/scan` (pilih Scan label produk atau Foto wajah). Di desktop ada tombol Scan berwarna di navigasi, dan tombol kedua di hero menjadi Scan label. `/cek?kamera=1` langsung membuka kamera.

### I4. Profil menjadi dashboard (26 Nov 2026)
Profil menampilkan daftar langkah awal dengan kemajuan, jadwal hari ini yang bisa dicentang, ringkasan kulit dan foto terakhir, isi rak, data kesehatan, dan pintasan. Formulir data kesehatan dipindah ke bagian "Ubah data". Ditambahkan tombol "Hapus semua data saya" (kebutuhan UU PDP di PRD bagian 10).


### J1. Evaluasi dan perbaikan OCR pada foto label asli (27 Nov 2026)
28 foto dari 21 produk (kriteria: gelap, melengkung, kilap, tanggal kedaluwarsa menimpa daftar bahan). Kunci jawaban ditranskripsi dari daftar bahan yang tercetak (foto paling terbaca per kemasan); daftar parsial tidak ditebak. Metrik: recall bahan (mentah dan setelah koreksi mesin), presisi (hanya foto dengan daftar penuh), tingkat tidak dikenal; selang kepercayaan bootstrap atas foto (2000 kali, seed 42). **Tidak ada penyetelan pada data uji terpisah**: semua 28 foto dipakai untuk memilih varian, jadi angka bersifat optimistis. Pemilihan hanya memakai satu varian akhir yang sederhana, bukan hasil pencarian luas.
- Produksi lama (grayscale + Otsu): recall 0,22 [0,11-0,33], tidak dikenal 0,74, foto dengan recall >= 80%: 4%.
- Produksi baru (normalisasi cahaya, luruskan kemiringan, skala 3200 px, dua pembacaan bila polaritas teks meragukan, pilih yang paling terbaca): recall 0,41 [0,27-0,54], presisi 0,44, tidak dikenal 0,52, recall >= 80%: 22%.
- Terbaik pada kemasan terbalik (teks terang di latar gelap), miring, dan kilap. Gagal pada foto sangat gelap, huruf kecil, dan kemasan melengkung.
- **Hasil negatif:** deteksi blok teks (potong paragraf lalu baca terpisah) gagal menemukan paragraf bahan (kotak menutup tangan dan kemasan), tidak dipakai. Pemilihan varian otomatis berdasarkan jumlah bahan dikenal mendekati batas atas (0,45 vs 0,45) tetapi butuh pencocokan fuzzy yang terlalu lambat di browser, jadi produksi memakai ukuran keterbacaan tanpa kamus.
- Kunci jawaban: foto 1 tidak berisi daftar (kontrol negatif), 4 foto daftar parsial.
Skrip dan data: `eval/ocr/`.

### K1. Data produk Indonesia ditambahkan ke katalog (21 Des 2026)
- **Masuk katalog dengan daftar bahan (verdict mesin aturan berlaku):** Sephora 620 (tetap) dan Sociolla 91 (Kaggle rama87, CC0; harga Rp, nomor BPOM, rating, klaim). Token INCI Sociolla dikenali 94,9%. Pembuat dataset menormalisasi urutan dan nama bahan, jadi skor posisi untuk 91 produk ini bisa meleset.
- **Masuk sebagai item jelajah tanpa verdict** (badge "Bahan belum tersedia, tidak bisa dicek"): katalog Sociolla 2.825 produk skincare (Kaggle, lisensi riset) dan Dataset_Skincare 185 baris (Kaggle muhammadrefki, lisensi tidak diketahui). Dataset_Skincare dimasukkan atas keputusan pengguna walau terlihat dikombinasikan acak (20 nama, 10 merek).
- **Statistik ulasan, bukan teks:** Female Daily (GitHub, 92.986 ulasan) dan ulasan COSRX Sociolla diagregasi per produk dan jenis kulit. 11.132 ulasan cocok ke 133 produk (fuzzy brand+nama: token_set >= 90, token_sort >= 80, angka harus sama; 20 pasangan teratas dicek manual). Tampil sebagai "X% pengulas kulit {jenis} merekomendasikan (n=...)" bila n >= 10, dan dipakai hanya sebagai penentu urutan setelah skor aturan. Teks ulasan dan nama pengguna tidak pernah tampil, karena syarat Female Daily melarang penyalinan ulang.
- **Info bahan:** fungsi dan peringatan 610 bahan dari dataset rama87 tampil di halaman Cek dengan catatan "dilabel AI oleh pembuat dataset". Info ini tidak mengubah verdict (B7 tetap).
- **Nomor BPOM:** 40 nomor Sociolla ditemukan di registry BPOM pihak ketiga (Kaggle). Ditampilkan sebagai "tercatat di registry pihak ketiga, belum dicek ke cekbpom".
- **Angka latar belakang:** satudata BPOM dataset 8 (152 kategori kosmetik; 98.268 produk di kategori skincare), diambil lewat tombol ekspor CSV situsnya.
- **Tidak dipakai:** cekbpom.pom.go.id (robots.txt melarang agen AI dan tidak memuat daftar bahan), yosefppaskah (terbukti data buatan), HF shobrunjb (55-60% duplikat, tanpa lisensi).
- **Kode:** anggaran dihitung per (jenis, pasar); produk Indonesia diurutkan lebih dulu; `find()` hanya memilih produk berdaftar bahan; `price_usd` diganti `price` + `currency`. Pemisah INCI memakai `kb.split_inci` sehingga "1,2-Hexanediol" tidak terpecah (bug lama di halaman Cek).
- **Dampak terukur:** mesin aturan tetap 0,959 (73 kasus, hanya produk Sephora). Kemiripan produk p@5 0,513 (620 produk) menjadi 0,521 (711 produk); selisihnya kecil dan basis produknya berbeda, jadi bukan bukti peningkatan. Manfaat utamanya cakupan (produk lokal, Rp, BPOM, statistik pengulas), bukan akurasi.

### K2. Model foto jenis kulit B3: hasil negatif kedua (21 Des 2026)
- **Data:** 14 sumber (12 Kaggle + 2 HF), 25.197 gambar mentah. Setelah dedup global (dHash <= 6 atau cosine DINOv2 >= 0,95) dan pembatasan per sumber tersisa 10.127 gambar dari 8 keluarga. 306 gambar yang mirip test B2 dibuang dari data latih. Label diambil dari nama folder.
- **Evaluasi:** (i) test B2 yang sudah dideduplikasi (n=117, pembanding 0,487); (ii) leave-one-source-out per keluarga; bootstrap CI 95%; temperature scaling dan ambang selektif dipilih di validasi. Gerbang ditetapkan sebelum melihat test.
- **Hasil di test (i):**
  - 3 kelas (ConvNeXt-tiny fine-tune): macro-F1 0,451 [0,36-0,54]. Probe DINOv2-small 0,476 [0,38-0,56]. Gerbang (batas bawah > 0,487) gagal.
  - Berminyak vs tidak: macro-F1 0,634 [0,53-0,73], akurasi 0,72 [0,63-0,80]. Gerbang (batas bawah > 0,65) gagal tipis.
  - 4 kelas: tidak bisa diuji di test (i) karena test itu tidak punya kelas kombinasi.
  - LOSO: semua varian lebih baik dari tebakan kelas mayoritas di tiap keluarga (median +0,26 sampai +0,28).
- **Temuan penting:** macro-F1 di test pool campuran 0,79 (3 kelas) dan 0,85 (biner), jauh di atas test (i). Model belajar ciri tiap dataset, bukan jenis kulit. Crop wajah hanya berhasil pada 37-54% gambar.
- **Keputusan:** tidak dipasang. A1 tetap: jenis kulit dari kuis. Alur "foto lalu konfirmasi sekali ketuk" ditunda sampai ada test set lokal (selfie Indonesia dengan persetujuan) dan model lolos gerbang di sana. Kode: `training/kernels/model_b3/`, hasil: `training/out_b3/metrics.json`.

### K3. OCR: PaddleOCR (RapidOCR) diuji, tidak menggantikan Tesseract (22 Des 2026)
- **Diuji offline** pada 28 foto label J1, dengan kunci dan skor yang sama (`eval/ocr/run_rapidocr.py`, `eval/ocr/postfix.py`). Gerbang: batas bawah CI recall > 0,41, model <= 20 MB, <= 10 detik di HP.
- **Hasil (recall / presisi / F1, foto berkunci lengkap n=23):**
  - Tesseract produksi (J1): 0,41 / 0,44 / **0,42 [0,28-0,58]**.
  - PP-OCRv4 bawaan (pengenal Cina): 0,15 / 0,22 / 0,18.
  - PP-OCRv3 pengenal Inggris: 0,12 / 0,20 / 0,16.
  - Detektor + pengenal Inggris dengan pascaproses: 0,20 / 0,23 / 0,23. Ini yang terbaik dari 9 varian RapidOCR, dan batas atas CI recall-nya (0,31) tetap di bawah 0,41.
- **Penyebab:** huruf terbaca baik, tetapi koma antarbahan sering hilang ("WaterDibutyl"), paragraf dua kolom terbaca berselang-seling, dan foto gelap hampir tidak menghasilkan teks. Preprocessing J1 dan pengurutan per kolom tidak menutup selisihnya.
- **Pascaproses** (gabung tanda hubung pemenggalan, sisipkan koma pada titik lekat huruf kecil-kapital atau huruf-angka, potong dari judul "Ingredients"): +0,03 untuk RapidOCR, tidak berpengaruh untuk Tesseract (0,40). Tidak dipasang.
- **Keputusan:** produksi tetap Tesseract J1. Semua angka masih optimistis karena varian dipilih pada 28 foto yang sama dan kunci jawabannya belum dicek ulang anggota tim. Langkah berikutnya: 30+ foto label baru sebagai test terpisah sebelum OCR diubah lagi.


### K4. Gerbang kualitas foto wajah: tolak hanya yang terbukti merusak hitungan (22 Des 2026)
- **Pertanyaan:** seberapa jauh foto selfie yang buram, gelap, miring, atau jauh menurunkan detektor jerawat yang tayang (H4)? Eksperimen: `training/eval_quality_gate.py`, hasil per gambar di `eval/quality_gate.json`.
- **Cara:** 120 foto uji ACNE04 fold 0 (acak, seed 42) dirusak secara sintetis dalam 5 cara dan 17 tingkat, lalu dijalankan lewat detektor fp16 yang tayang dengan ambang skor dan ambang tingkat Hayashi yang tayang. Aturan ditulis sebelum menjalankan: **peringatan** bila akurasi tingkat turun >= 0,07, **tolak** bila turun >= 0,15.
- **Hasil (akurasi tingkat foto bersih 0,758):**
  - Buram: sigma 0,3% sisi panjang turun 0,07; 0,6% turun 0,28; 1,2% dan 2% turun 0,47 (detektor menghitung 10 jerawat terlalu sedikit). **Satu-satunya faktor yang merusak.**
  - Gelap (gain linear 0,6 sampai 0,15): turun 0,03 sampai 0,10. Cahaya sebelah (0,5 dan 0,25): turun <= 0,03. Miring sampai 30 derajat: turun <= 0,03. Wajah mengecil sampai 256 px: turun <= 0,04.
  - Dibagi menurut ketajaman terukur (variansi Laplacian di 192 px): >= 35 akurasi 0,73-0,75; 25-35: 0,71; 18-25: 0,65; 12-18: 0,59; di bawah 8 sekitar 0,5; di bawah 5 sekitar 0,28.
- **Keputusan (gerbang campuran):** tolak dan minta foto ulang bila ketajaman < 18 atau kecerahan rata-rata < 35; peringatan bila ketajaman < 25, kecerahan < 70, wajah < 256 px, atau silau. Analisis berhenti sebelum model 37 MB diunduh. Kode: `frontend/lib/face.ts` (`qualityGate`), tes: `frontend/lib/face.test.mjs`, termasuk pemeriksaan terhadap `eval/quality_gate.json`: foto yang diblok akurasinya 0,40, foto yang lolos tanpa peringatan 0,76.
- **Yang tidak dibangun, karena datanya tidak mendukung:** pelurusan kemiringan, penyeragaman jarak antarmata, dan pemerataan cahaya sebelum detektor. Kemiringan dan cahaya tidak merusak hitungan jerawat, jadi koreksinya hanya menambah risiko.
- **Batas:** (1) kerusakan sintetis, bukan selfie asli; ambang ketajaman dikalibrasi pada foto klinis ACNE04, jadi nilainya pada selfie HP belum terbukti sama. (2) n = 120 foto, selisih akurasi di bawah sekitar 0,08 tidak bisa dibedakan dari derau. (3) Kecerahan < 35 di luar rentang uji (terendah 40), jadi itu kehati-hatian, bukan pengukuran. (4) Menoleh ke samping (yaw) tidak disimulasikan; peringatan "tidak menghadap lurus" tetap. (5) Dampak ke kilap dan kemerahan (`skin.ts`) belum diukur. (6) Gerbang ini untuk detektor jerawat; model jenis kulit B3 tidak dipasang (K2), jadi augmentasi kerusakan foto untuk pelatihan belum dikerjakan.
