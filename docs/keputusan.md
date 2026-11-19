# Catatan keputusan SkinMatch

Format: **Keputusan**, **Alternatif**, **Alasan**, **Konsekuensi / syarat tinjau ulang**. Tambahkan entri baru di bawah setiap kali ada pilihan desain. Status: `final`, `sementara` (menunggu sumber/saran), atau `diusulkan`.

## A. Data, model, dan evaluasi

### A1. Jenis kulit dari kuis, bukan dari foto (final, 18 Nov 2026)
- **Alternatif:** terus memperbaiki model B (klasifikasi jenis kulit dari foto).
- **Alasan:** B v1 (ConvNeXt-tiny acc 0,444) dan v2 (crop wajah, acc 0,487, CI 0,38 sampai 0,57) tidak mengalahkan baseline publik dima806 (0,538). Baseline itu sendiri bocor: dilatih ulang dengan resep yang sama hasilnya 0,27, dan sebagian data tumpang-tindih. Dataset pengganti dicari di Kaggle, HF, dan literatur: 60% tumpang-tindih, tertutup, atau tanpa lisensi.
- **Konsekuensi:** model B dicatat sebagai hasil negatif di laporan. Foto hanya dipakai untuk kondisi harian (model C, indeks kilap). Tinjau ulang jika ada dataset jenis kulit berlisensi jelas dan tanpa duplikasi.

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

### E1. F3 hanya memberi panduan bahan, tanpa contoh merek (sementara)
- **Alternatif:** membuat daftar produk contoh seperti di PRD (2 sampai 3 per langkah).
- **Alasan:** belum ada database produk bersumber (seed 300 bahan pun belum). Menulis merek dari ingatan berisiko salah dan tidak bisa diverifikasi.
- **Konsekuensi:** acceptance "tersimpan satu klik ke Rak" belum bisa karena belum ada produk. Tambahkan setelah database produk ada.

### E2. Treatment jerawat di F3 hanya salicylic acid, dan diblokir pada kondisi tertentu (final)
- **Alternatif:** salicylic atau benzoyl peroxide seperti di PRD; retinoid/AHA.
- **Alasan:** benzoyl peroxide berstatus obat di KB kita (B4). Treatment ditahan bila kulit sensitif, kemerahan, hamil, perawatan dokter, atau jerawat tingkat >= 2: tidak ada sumber yang menyatakan aman, jadi default-nya tidak merekomendasikan. Red flag tidak menghasilkan rutinitas sama sekali, sama seperti engine.
- **Konsekuensi:** pada kehamilan "tidak ingin menjawab" treatment tetap boleh (konsisten dengan B8). Tinjau dengan pembimbing.

### E3. Tipe kulit "normal" di F3 adalah asumsi (sementara)
- Tabel PRD tidak punya baris untuk kulit normal. Dipakai lotion ringan dengan glycerin dan hyaluronic acid, tanpa treatment kecuali dipilih. Perlu konfirmasi.

### E4. Panduan sunscreen "dua ruas jari" berasal dari PRD, belum diverifikasi sumbernya (sementara)
- Ditampilkan sebagai "panduan umum" dengan anjuran mengikuti label. Cari sumber (mis. AAD/FDA) sebelum laporan.

### E5. Jadwal F4 dibentuk dari aturan penempatan sederhana, bukan optimasi (final untuk MVP)
- **Alternatif:** solver batasan atau memakai konflik penuh sebagai pembatas.
- **Alasan:** aturan tetap mudah dijelaskan dan diuji: retinoid malam Senin/Rabu/Jumat; exfoliant malam terpisah (Sabtu, lalu Selasa, Minggu) agar tidak sama malam dengan retinoid; benzoyl peroxide dan vitamin C hanya pagi (retinoid + BP bersumber Martin 1998). Produk tanpa bahan aktif mengikuti slot pilihan pengguna.
- **Konsekuensi:** lebih dari 3 exfoliant akan berputar ke hari yang sama. Konflik tetap dicek setelah penempatan dan diberi peringatan; tidak ada pergeseran manual dengan peringatan (belum). Urutan dalam slot mengikuti urutan rak dengan sunscreen terakhir karena produk belum punya kategori.

### E6. `POST /schedule` tanpa status, bukan `GET/PUT /schedule` (sementara)
- PRD mendefinisikan jadwal tersimpan di database. Tanpa Supabase, klien mengirim rak dan server menghitung ulang. Checklist dan streak disimpan di localStorage per tanggal.

### E7. Pengingat sunscreen, UV/AQI, dan catatan fase luteal ditunda (diusulkan)
- Pengingat butuh Web Push dan layanan UV/AQI (P1 di PRD). Catatan fase luteal butuh HPHT, yang sengaja tidak kita kumpulkan (B8). Ditunda tanpa memengaruhi demo.
