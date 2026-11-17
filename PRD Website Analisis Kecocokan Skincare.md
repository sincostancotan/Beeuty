# PRD — Website Analisis Kecocokan Skincare

Oct 15, 2026 · @Steve · Revisi 16 Nov 2026: konteks website, deadline Desember 2026, koreksi baseline, aturan BPOM, sumber literatur terverifikasi

## 1. Ringkasan & tujuan

**SkinMatch** (nama kerja) adalah **website** responsif (mobile-first, bisa dibuka di browser HP dan laptop; bukan aplikasi native) yang menjawab satu pertanyaan: *"Apakah skincare ini aman dan cocok untuk kondisi kulitku hari ini?"* Jawabannya menggabungkan foto wajah, daftar ingredients produk, rutinitas yang sedang dipakai, dan konteks personal user (pekerjaan, aktivitas harian, alergi, HPHT).

### Masalah yang diselesaikan

- **Kondisi kulit berubah-ubah.** Kulit bisa normal, lalu iritasi karena panas-lembap dan polusi, berminyak, atau breakout menjelang haid. Produk yang cocok minggu lalu bisa memperparah kondisi minggu ini.
- **Ingredients sulit dibaca.** Label INCI berisi nama kimia yang tidak dipahami orang awam, termasuk alergen tersembunyi seperti fragrance.
- **Kombinasi bahan aktif berisiko.** Contoh: retinol dipakai bersama AHA/BHA atau benzoyl peroxide bisa memicu iritasi, dan user tidak tahu sebelum membeli.
- **Pemula bingung mulai dari mana.** Sering membeli terlalu banyak produk sekaligus tanpa tahu kebutuhan dasarnya.

### Tujuan produk

| ID | Tujuan | Ukuran keberhasilan |
| --- | --- | --- |
| G1 | User mendapat verdict kecocokan produk vs kondisi kulit | Waktu dari upload foto sampai hasil ≤ 60 detik |
| G2 | User tahu bahan mana yang bentrok dengan rutinitasnya, dan alasannya | 100% konflik di rule base terdeteksi pada test set internal |
| G3 | Pemula mendapat rutinitas dasar yang minimal | Rekomendasi 3–4 langkah, bukan 10 produk |
| G4 | Kebiasaan pakai sunscreen meningkat | ≥ 60% user aktif mengonfirmasi reminder sunscreen per minggu |

### Non-goals (di luar scope)

- **Bukan alat diagnosis medis.** Tidak mendiagnosis eksim, rosacea, infeksi jamur, atau kanker kulit. Tanda kondisi berat → arahkan ke dokter spesialis kulit (SpKK/SpDVE).
- Tidak meresepkan obat keras (tretinoin, antibiotik oral/topikal).
- Tidak ada e-commerce atau affiliate di MVP.

### Konteks proyek

SkinMatch dibangun sebagai proyek AOL mata kuliah Artificial Intelligence (COMP6892051, semester 3): tim 3–5 orang, MVP berupa **website yang berjalan**, terkait **SDG 3 (Good Health and Well-being)**, memakai dataset Kaggle, repo GitHub referensi, dan model Hugging Face yang benar-benar di-train/fine-tune. Kaitan SDG 3: mencegah iritasi dan dermatitis kontak akibat pemakaian produk yang salah, serta edukasi pemakaian sunscreen.

- **Deadline:** Desember 2026 (sekitar 4 minggu dari revisi ini). Roadmap di bagian 12 sudah disesuaikan.
- **Luaran AOL:** source code + manual, form kontribusi, laporan format PKM (minimal 5 sitasi terpercaya), presentasi live, video demo.
- **Training:** Kaggle Notebooks (GPU, kuota 30 jam/minggu). Development lokal memakai Python 3.11.
- **Rencana lanjutan:** kemungkinan diikutkan lomba. Karena itu semua rule harus bersumber dari pedoman klinis, regulasi resmi, atau jurnal peer-reviewed (lihat bagian Sumber), dan lisensi data perlu dicek ulang sebelum dipakai di luar konteks akademik (bagian 12).

## 2. Target user & user journey

Target utama: usia 18–30 tahun di kota tropis Indonesia, aktif di luar ruangan atau komuter, dan pernah ragu apakah suatu produk aman untuk kulitnya.

### Persona

| Persona | Profil singkat | Masalah utama | Fitur utama |
| --- | --- | --- | --- |
| **Rina, 24 — pekerja lapangan** | Sales, naik motor 2–3 jam/hari, pakai helm dan masker | Kulit berminyak, sering perih dan kemerahan karena panas dan polusi | F1, F4 |
| **Dita, 21 — skincare enthusiast** | Mahasiswi, sudah pakai sunscreen, moisturizer, serum vitamin C | Ingin menambah retinol, takut bentrok | F2 |
| **Bima, 19 — pemula** | Belum pernah skincare, jerawat di dahi dan dagu | Tidak tahu harus beli apa, takut salah produk | F3, F4 |
| **Sari, 27 — kulit sensitif** | Alergi fragrance, pernah breakout karena produk viral | Butuh filter alergen sebelum membeli | F1, F2 |

### User journey utama

1. **Onboarding** — daftar akun, beri persetujuan pemrosesan data, isi profil personalisasi (bagian 3). Bisa dilewati sebagian dan dilengkapi nanti.
2. **Pilih tujuan** di dashboard:
   - *"Cek produk ini cocok atau tidak"* → Fitur 1
   - *"Aman digabung dengan rutinitasku?"* → Fitur 2
   - *"Aku pemula, mulai dari mana?"* → Fitur 3
3. **Ambil foto wajah** (F1, F3) dengan panduan pencahayaan dan posisi, plus check-in kondisi hari ini (berminyak, perih, gatal, jerawat baru).
4. **Input produk** (F1, F2) lewat teks, scan foto label ingredients, atau pilih dari database produk.
5. **Lihat hasil** — verdict, alasan per ingredient, dan rekomendasi alternatif.
6. **Simpan ke rutinitas** — produk yang dipakai masuk ke "Rak Skincare" dan otomatis membentuk jadwal AM/PM (Fitur 4).
7. **Kembali berkala** — reminder sunscreen harian, check-in kondisi kulit mingguan untuk melihat tren.

## 3. Profil personalisasi

Profil tidak menentukan verdict sendirian; profil menjadi **risk modifier** yang menaikkan atau menurunkan skor risiko tiap ingredient (lihat bagian 8). Semua field selain jenis kulit bersifat opsional.

### Data yang dikumpulkan

| Field | Contoh input | Dipakai untuk | Wajib? |
| --- | --- | --- | --- |
| Rentang usia | 18–20, 21–25, 26–30, 30+ | Relevansi bahan anti-aging; batas usia akun | Ya |
| Jenis kulit (self-report) | Normal, kering, berminyak, kombinasi, sensitif | Baseline; dibandingkan dengan hasil analisis foto | Ya |
| Pekerjaan & lingkungan kerja | Indoor ber-AC, outdoor, campuran | Estimasi paparan UV, polusi, dehidrasi karena AC | Opsional |
| Jam di luar ruangan per hari | < 1, 1–3, > 3 jam | SPF yang disarankan dan interval reapply sunscreen | Opsional |
| Transportasi harian | Motor, mobil, transportasi umum, jalan kaki | Paparan polusi; helm/masker memicu breakout di dagu dan rahang | Opsional |
| Aktivitas harian | Olahraga outdoor, renang, banyak berkeringat, makeup harian, jam tidur | Kebutuhan double cleansing, sunscreen water-resistant, tekstur produk | Opsional |
| Kota domisili | Semarang | Ambil UV index, kelembapan, dan AQI harian | Opsional |
| Alergi & sensitivitas | Fragrance, essential oil, lanolin, methylisothiazolinone, alcohol denat | **Hard filter**: produk dengan alergen ini langsung "Hindari" | Opsional, sangat dianjurkan |
| Riwayat produk yang bikin reaksi | "Toner X bikin perih" | Cari ingredient yang sering muncul di produk-produk tersebut sebagai *suspected trigger* | Opsional |
| HPHT + rata-rata panjang siklus | 1 Okt 2026, 28 hari | Estimasi fase siklus untuk prediksi risiko breakout hormonal | Opsional, hanya untuk yang menstruasi |
| Status hamil / menyusui / program hamil | Ya / tidak / tidak ingin menjawab | **Safety flag** untuk retinoid dan hydroquinone | Opsional, ditanya ulang saat relevan |
| Sedang dalam perawatan dokter kulit | Ya + nama obat topikal/oral | Menghindari kombinasi dengan obat dari dokter | Opsional |
| Preferensi | Halal, fragrance-free, budget per produk | Filter rekomendasi | Opsional |

### Cara HPHT dipakai

HPHT dan panjang siklus dipakai untuk memperkirakan fase siklus hari ini. Ini **estimasi**, bukan deteksi hormon, dan harus ditulis begitu di UI.

| Fase (siklus 28 hari) | Perkiraan hari | Kecenderungan kulit | Penyesuaian di sistem |
| --- | --- | --- | --- |
| Menstruasi | 1–5 | Lebih sensitif dan kering | Turunkan toleransi terhadap exfoliant kuat |
| Folikular | 6–13 | Paling stabil | Waktu terbaik mencoba produk baru |
| Ovulasi | sekitar 14 | Sebum mulai naik | Netral |
| Luteal | 15–28 | Sebum naik, risiko breakout hormonal | Naikkan bobot risiko bahan comedogenic dan tekstur berat |

Untuk siklus selain 28 hari, panjang fase luteal dianggap tetap sekitar 14 hari dan fase lain disesuaikan. Sistem **tidak boleh** menyimpulkan kehamilan dari HPHT; status hamil hanya berasal dari jawaban eksplisit user.

### Check-in kondisi harian

Karena kondisi kulit berubah, setiap analisis F1 dan F3 meminta check-in cepat (pilih tag): *berminyak, kering/ketarik, perih/panas, gatal, kemerahan, jerawat baru, normal*. Tag ini digabung dengan hasil analisis foto.

## 4. Fitur 1 — Scan wajah + cek kecocokan produk (P0)

User memotret wajah, memasukkan ingredients satu produk, lalu mendapat verdict kecocokan dengan alasan per ingredient dan rekomendasi jika tidak cocok.

### User stories

- Sebagai user berkulit berminyak dan sedang breakout, saya ingin tahu apakah moisturizer ini akan memperparah jerawat, agar tidak buang uang.
- Sebagai user dengan alergi fragrance, saya ingin produk yang mengandung alergen saya langsung ditandai, agar tidak terkena reaksi.
- Sebagai user, saya ingin memotret label ingredients di kemasan, agar tidak perlu mengetik nama kimia yang panjang.

### Alur

1. **Foto wajah** — kamera atau upload. Panduan di layar: wajah menghadap depan, cahaya alami, tanpa makeup dan filter. Foto samping kiri/kanan opsional.
2. **Quality check otomatis** — tolak foto jika: tidak ada wajah, lebih dari satu wajah, blur, terlalu gelap/terang. Tampilkan alasan dan minta foto ulang.
3. **Analisis kulit** — model mengeluarkan kondisi per zona wajah (dahi, hidung, pipi, dagu): tingkat minyak, jerawat, kemerahan/iritasi, plus confidence.
4. **Check-in kondisi** — user memilih tag kondisi hari ini (bagian 3).
5. **Input ingredients**, salah satu dari:
   - Ketik/paste daftar ingredients (dipisah koma).
   - Scan foto label kemasan → OCR → daftar hasil OCR **wajib bisa diedit dan dikonfirmasi user** sebelum dianalisis.
   - Cari nama produk di database (jika tersedia).
6. **Normalisasi** — setiap nama dicocokkan ke nama INCI standar (contoh: "Vit C", "Ascorbic Acid" → *Ascorbic Acid*). Typo OCR dikoreksi dengan fuzzy matching.
7. **Scoring & verdict** — rule engine + model menghitung skor (bagian 8).
8. **Hasil** ditampilkan; user bisa menyimpan produk ke Rak Skincare.

### Output yang ditampilkan

| Komponen | Isi |
| --- | --- |
| Ringkasan kondisi kulit | Contoh: "Berminyak di T-zone, jerawat ringan di dagu, kemerahan ringan di pipi" + confidence |
| Verdict | Salah satu dari 4 level di bawah, dengan skor 0–100 |
| Alasan utama | Maksimal 3 alasan dalam bahasa sederhana |
| Tabel ingredients | Tiap ingredient: fungsi, flag (aman / perhatian / berisiko / alergen), relevansi ke kondisimu |
| Konteks hari ini | Contoh: "Kamu kemungkinan di fase luteal", "UV index Semarang hari ini 11 (ekstrem)" |
| Cara pakai | Patch test 24–48 jam, frekuensi awal, AM/PM |
| Rekomendasi (jika tidak cocok) | Bahan pengganti yang lebih aman + 2–3 produk alternatif dari database |

### Level verdict

| Verdict | Kondisi | Contoh |
| --- | --- | --- |
| **Cocok** | Skor ≥ 75, tidak ada flag berisiko | Gel moisturizer niacinamide untuk kulit berminyak |
| **Cocok dengan catatan** | Skor 50–74, atau ada bahan aktif yang perlu dikenalkan bertahap | AHA 5% untuk kulit normal: pakai 2x seminggu dulu |
| **Kurang disarankan saat ini** | Skor < 50, biasanya karena kondisi sementara (iritasi, breakout) | Exfoliant saat kulit sedang perih |
| **Hindari** | Hard rule terpicu, skor diabaikan | Mengandung alergen user; retinoid saat user menyatakan hamil; mengandung bahan yang dilarang BPOM untuk kosmetik (mis. tretinoin, merkuri) |

### Edge cases

- **Ingredient tidak dikenal** → tandai "tidak dikenal", keluarkan dari skor, tampilkan jumlahnya. Jika > 30% tidak dikenal, verdict diberi label "data kurang".
- **Confidence analisis foto rendah** (< 0,6) → hasil foto diberi bobot kecil, sistem bergantung pada check-in dan profil, dan memberitahu user.
- **Tanda kondisi berat** (jerawat nodul/kistik luas, luka terbuka, bercak tidak biasa) → tidak memberi verdict produk; tampilkan saran ke dokter spesialis kulit.
- **Produk yang bukan skincare** (obat, suplemen) → tolak dengan pesan jelas.

### Acceptance criteria

- [ ] Foto tanpa wajah, multi-wajah, atau blur ditolak dengan pesan alasan.
- [ ] Hasil OCR selalu ditampilkan sebagai daftar yang bisa diedit sebelum analisis.
- [ ] Produk yang mengandung alergen dari profil selalu mendapat verdict "Hindari", berapa pun skornya.
- [ ] Setiap flag berisiko menampilkan alasan yang bisa dibaca orang awam.
- [ ] Waktu dari submit sampai hasil ≤ 60 detik (p90).
- [ ] Disclaimer "bukan diagnosis medis" tampil di setiap halaman hasil.

## 5. Fitur 2 — Cek bentrok ingredients dengan rutinitas (P0)

User menyimpan produk yang sedang dipakai di **Rak Skincare**, lalu menanyakan produk baru; sistem mengecek setiap pasangan bahan aktif, menjelaskan yang bentrok, dan menyusun ulang jadwal AM/PM agar tetap aman.

### User stories

- Sebagai user yang sudah pakai sunscreen, moisturizer, dan serum vitamin C, saya ingin tahu apakah retinol aman ditambahkan, dan kapan memakainya.
- Sebagai user, saya ingin tahu bahan mana persisnya yang bentrok dan kenapa, bukan hanya "tidak cocok".

### Alur

1. User mengisi Rak Skincare: nama produk, ingredients (teks/scan/database), waktu pakai (AM/PM/keduanya), frekuensi (setiap hari / x kali seminggu).
2. User memasukkan produk kandidat yang akan dibeli.
3. Sistem mengekstrak **bahan aktif** dan mengelompokkannya ke kelas (retinoid, AHA, BHA, vitamin C, benzoyl peroxide, dll).
4. Setiap pasangan kelas antara kandidat dan Rak dicek ke matriks interaksi, dengan memperhitungkan apakah keduanya dipakai di slot waktu yang sama.
5. Sistem juga mengecek: profil (alergi, status hamil), kondisi kulit terakhir dari Fitur 1, dan apakah rutinitas sudah punya sunscreen.
6. Hasil: status keseluruhan, daftar konflik + penjelasan, usulan jadwal baru, dan alternatif jika konflik tidak bisa diatasi dengan jadwal.

### Matriks interaksi awal (rule base MVP)

| Kombinasi | Tingkat | Masalah | Solusi yang disarankan |
| --- | --- | --- | --- |
| Retinoid + AHA/BHA | Tinggi | Iritasi berlebih, skin barrier melemah | Pakai di malam berbeda (selang-seling) |
| Retinoid + benzoyl peroxide | Tinggi | Iritasi; BP dapat mengoksidasi sebagian retinoid (mis. tretinoin) | BP pagi, retinoid malam |
| Lebih dari 1 exfoliant kimia/fisik di slot yang sama | Tinggi | Over-exfoliation | Pilih satu per slot, kurangi frekuensi |
| Retinoid + vitamin C (ascorbic acid) | Sedang | Sama-sama berpotensi iritasi, pH berbeda | Vitamin C pagi, retinoid malam |
| Vitamin C (ascorbic acid) + AHA/BHA | Sedang | Tumpukan pH rendah → perih | Pisah AM/PM atau hari berbeda |
| Benzoyl peroxide + AHA/BHA | Sedang | Kering dan iritasi | Pisah waktu, mulai dari frekuensi rendah |
| Vitamin C + benzoyl peroxide | Rendah | BP mengoksidasi vitamin C, efektivitas turun | Pisah AM/PM |
| Copper peptide + vitamin C / AHA | Rendah | Efektivitas bisa berkurang | Pisah AM/PM |
| Dua produk dengan bahan aktif sama | Sedang | Dosis menumpuk | Pilih salah satu |
| Niacinamide + vitamin C | Info (mitos) | Umumnya aman; kemerahan sesaat jarang terjadi | Boleh digabung; tampilkan sebagai edukasi |
| Retinoid / AHA / BHA tanpa sunscreen di rutinitas | Tinggi | Kulit lebih sensitif terhadap matahari | Wajib tambah sunscreen pagi |
| Retinoid / hydroquinone + user menyatakan hamil/menyusui | Hard rule | Tidak direkomendasikan saat hamil/menyusui | "Hindari", sarankan konsultasi dokter |
| Bahan aktif apa pun + sedang pakai obat dari dokter kulit | Hard rule | Bisa bentrok dengan terapi | Konsultasikan ke dokter yang meresepkan |

Matriks ini disimpan sebagai **data** (tabel di database), bukan hard-code, supaya mudah ditambah. Setiap rule menyimpan sumber referensinya. Sumber awal yang sudah diverifikasi:

| Rule | Sumber |
| --- | --- |
| Retinoid + benzoyl peroxide (oksidasi tretinoin) | Martin dkk., Br J Dermatol 1998 (PMID 9990414); Reynolds dkk., JAAD 2024 (PMID 38300170) |
| AHA → sensitivitas UV naik, wajib sunscreen | FDA, *Alpha Hydroxy Acids*; Kaidbey dkk., Photodermatol Photoimmunol Photomed 2003 (PMID 12713551) |
| Retinoid / hydroquinone saat hamil | Rau, Keri & Murase, Am J Clin Dermatol 2024 (PMID 38453786); Alali dkk., Front Drug Saf Regul 2026 (PMID 42564875) |
| Bahan dilarang / dibatasi di kosmetik Indonesia | Peraturan BPOM No. 25 Tahun 2025: tretinoin di Lampiran V (dilarang, no. 1307); hydroquinone di Lampiran I hanya untuk kuku artifisial 0,02% (no. 59) |
| Rule lain (vitamin C + AHA, copper peptide, niacinamide + vitamin C) | **Belum ada sumber primer.** Ditandai `needs_review` dan tidak boleh memicu verdict sampai sumbernya ditemukan atau divalidasi penasihat | Urutan INCI dipakai sebagai proksi konsentrasi: bahan aktif di urutan atas diberi bobot lebih besar.

### Contoh output (kasus Dita)

Rak: Sunscreen A (AM), Moisturizer B (AM+PM), Serum vitamin C (AM). Kandidat: serum retinol.

- **Status:** Aman dengan penyesuaian jadwal.
- **Konflik:** Retinol + vitamin C (sedang) — jangan dipakai di slot yang sama.
- **Jadwal baru:** AM = cleanser → vitamin C → Moisturizer B → Sunscreen A. PM = cleanser → retinol (mulai 2–3 malam/minggu) → Moisturizer B.
- **Catatan:** sunscreen sudah ada di rutinitas; wajib dipakai setiap pagi selama memakai retinol. Mulai saat kulit tidak sedang iritasi.

### Acceptance criteria

- [ ] Setiap konflik menampilkan: dua produk yang terlibat, nama bahan, tingkat, alasan, dan solusi.
- [ ] Sistem membedakan "bentrok jika dipakai bersamaan" vs "aman jika dipisah waktunya".
- [ ] Jadwal yang diusulkan bisa disimpan langsung ke Fitur 4.
- [ ] Tidak ada konflik dari matriks yang terlewat pada test set 50 kombinasi rutinitas.

## 6. Fitur 3 — Rekomendasi basic skincare untuk pemula (P0)

Pemula memotret wajah dan mengisi profil singkat; sistem memberi rutinitas dasar maksimal 4 produk (cleanser, moisturizer, sunscreen, dan paling banyak satu treatment), lengkap dengan urutan pengenalan produk.

### User stories

- Sebagai pemula, saya ingin tahu produk minimal yang benar-benar saya butuhkan, agar tidak membeli terlalu banyak.
- Sebagai pemula dengan budget terbatas, saya ingin rekomendasi sesuai budget dan preferensi (halal, tanpa fragrance).

### Prinsip rekomendasi

- **Inti selalu sama:** cleanser lembut, moisturizer, sunscreen. Variasinya hanya di tekstur dan bahan pendukung.
- **Satu treatment saja**, dan baru dikenalkan setelah 2–4 minggu rutinitas inti berjalan tanpa reaksi.
- **Satu produk baru per 1–2 minggu**, dengan patch test, supaya jika ada reaksi penyebabnya jelas.
- Jika foto menunjukkan jerawat sedang–berat atau tanda kondisi medis → tidak merekomendasikan treatment, arahkan ke dokter.

### Pemetaan kondisi → fokus bahan

| Kondisi terdeteksi | Tekstur yang disarankan | Bahan pendukung | Hindari dulu |
| --- | --- | --- | --- |
| Berminyak | Gel / water-based, non-comedogenic | Niacinamide, zinc | Minyak berat, butter di wajah |
| Kering | Krim | Ceramide, glycerin, hyaluronic acid | Cleanser dengan SLS, alcohol denat tinggi |
| Kombinasi | Gel-cream | Niacinamide, hyaluronic acid | Produk sangat oklusif di T-zone |
| Breakout ringan | Gel, non-comedogenic | Treatment opsional: salicylic acid (BHA) atau benzoyl peroxide konsentrasi rendah | Scrub fisik, produk berminyak |
| Kemerahan / iritasi | Krim ringan, fragrance-free | Centella asiatica, panthenol, ceramide | Semua exfoliant, fragrance, essential oil |
| Kusam / noda bekas jerawat | Sesuai jenis kulit | Treatment opsional: niacinamide atau vitamin C | Kombinasi banyak bahan aktif |

### Output

- Rutinitas **AM**: cleanser (atau bilas air) → moisturizer → sunscreen.
- Rutinitas **PM**: cleanser (double cleansing jika memakai sunscreen tebal atau makeup) → moisturizer → treatment (jika ada, mulai minggu ke-3).
- Per langkah: jenis produk, bahan yang dicari, bahan yang dihindari, dan 2–3 contoh produk dari database sesuai filter budget/halal/alergi.
- Timeline pengenalan: minggu 1 cleanser + sunscreen, minggu 2 moisturizer, minggu 3–4 treatment opsional.
- Edukasi singkat: cara patch test, jumlah sunscreen yang cukup (sekitar 2 ruas jari untuk wajah dan leher), kapan reapply.

### Acceptance criteria

- [ ] Rekomendasi tidak pernah lebih dari 4 produk.
- [ ] Tidak ada retinoid atau exfoliant konsentrasi tinggi di rekomendasi pemula.
- [ ] Semua produk yang direkomendasikan lolos filter alergi dan preferensi user.
- [ ] Rutinitas bisa disimpan satu klik ke Rak Skincare dan Jadwal (Fitur 4).

## 7. Fitur 4 — Jadwal skincare & pengingat sunscreen (jadwal P0, pengingat P1)

Jadwal AM/PM dibuat otomatis dari Rak Skincare dan aturan Fitur 2; pengingat sunscreen menyesuaikan pekerjaan, aktivitas, dan UV index kota user hari itu.

### Jadwal skincare

- Tampilan kalender mingguan, slot **AM** dan **PM** per hari.
- Bahan aktif yang tidak boleh berdekatan otomatis diselang-seling. Contoh: retinol Senin–Rabu–Jumat, AHA hari Sabtu, malam lain hanya hidrasi.
- Checklist harian: user mencentang langkah yang sudah dilakukan; tampilkan streak.
- User boleh menggeser jadwal manual, tetapi sistem memberi peringatan jika perubahan memicu konflik dari matriks Fitur 2.
- Saat fase luteal (dari HPHT), tampilkan catatan ringan, contoh: "Minggu ini kulit mungkin lebih berminyak; pertahankan rutinitas, jangan tambah produk baru."

### Logika pengingat sunscreen

| Kondisi user | Pengingat pagi | Reapply |
| --- | --- | --- |
| Indoor ber-AC, < 1 jam di luar | 15 menit sebelum jam berangkat | Satu kali siang hari jika duduk dekat jendela atau keluar makan siang |
| Campuran, 1–3 jam di luar | 15 menit sebelum jam berangkat | Sebelum keluar ruangan berikutnya |
| Outdoor, > 3 jam di luar | 15 menit sebelum jam berangkat | Setiap 2 jam selama jam kerja outdoor |
| Olahraga outdoor / renang | Sebelum sesi | Setelah berkeringat banyak atau berenang |

Aturan tambahan:

- **UV index** per jam diambil dari Open-Meteo Air Quality API. Jika UV ≥ 3 di jam aktivitas user, pengingat wajib dikirim; jika ≥ 8, pesannya lebih tegas.
- Hari mendung atau hujan tetap mendapat pengingat pagi, karena UV tetap menembus awan.
- Jika rutinitas berisi retinoid, AHA, atau BHA, setiap pengingat menyebutkan bahwa kulit sedang lebih sensitif terhadap matahari.
- **Polusi:** jika US AQI > 100 di kota user, kirim pengingat malam untuk double cleansing.

### Kanal notifikasi

- Web Push (website dibuat sebagai PWA agar bisa di-"install" di HP).
- Email sebagai cadangan jika push tidak diizinkan.
- Pusat notifikasi di dalam aplikasi.
- Pengaturan: on/off per jenis pengingat, jam tenang, jam berangkat.

### Acceptance criteria

- [ ] Jadwal yang dihasilkan tidak pernah menaruh dua bahan berkonflik "Tinggi" di slot yang sama.
- [ ] Pengingat pagi terkirim sesuai jam berangkat user (toleransi ± 5 menit).
- [ ] Interval reapply mengikuti tabel di atas berdasarkan profil.
- [ ] Jika API cuaca gagal, pengingat tetap dikirim dengan pesan umum (tanpa angka UV).

## 8. Desain AI/ML

Verdict dihasilkan oleh **rule engine yang bisa dijelaskan**, diberi input oleh tiga model yang di-fine-tune (jenis kulit, tingkat jerawat, kecocokan ingredients) plus OCR. LLM hanya menulis penjelasan, tidak pernah menentukan verdict.

### Komponen AI

| # | Komponen | Tugas | Pendekatan & alat | Data |
| --- | --- | --- | --- | --- |
| A | Deteksi wajah & quality check | Hitung wajah, crop zona (dahi, hidung, pipi, dagu), cek blur dan cahaya | MediaPipe Face Landmarker; OpenCV (variance of Laplacian untuk blur, histogram untuk cahaya) | — |
| B | **Klasifikasi jenis kulit (eksperimen, tidak dipakai untuk verdict)** | Oily / dry / normal dari foto | Fine-tune ConvNeXt-tiny + crop wajah; juga dicoba ViT, resep dima806, linear probe DINOv2 | Kaggle *Oily, Dry and Normal Skin Types Dataset* (Apache 2.0): 2.756 file = hanya **1.112 gambar unik** (salinan augmentasi Roboflow); valid/test di-dedup terhadap train. Hasil: akurasi 0,487 (CI 95% F1 0,38–0,57) sehingga hampir tidak lebih baik dari tebakan acak. Jenis kulit **diambil dari kuis**, bukan model ini |
| C | **Tingkat jerawat** | Severity 0–3 (Hayashi: ringan, sedang, berat, sangat berat) | Fine-tune image classifier pada crop wajah | ACNE04 (Wu dkk., ICCV 2019; hanya untuk akademik), dimuat dari mirror HF `ManuelHettich/acne04` |
| D | Skor kemerahan | Indikasi iritasi per zona | Heuristik: rata-rata kanal a\* (ruang warna LAB) per zona, dibandingkan dengan **scan pertama user sendiri** agar tidak bias warna kulit | — |
| E | OCR ingredients | Teks label → daftar ingredients | PaddleOCR atau EasyOCR; split koma, buang kata "Ingredients/Komposisi", fuzzy match ke kamus INCI (RapidFuzz, threshold ≥ 85) | Kamus INCI dari knowledge base |
| F | **Model kecocokan ingredients** | Daftar ingredients → probabilitas cocok untuk tiap jenis kulit | Baseline TF-IDF + Logistic Regression; lalu fine-tune `distilbert/distilbert-base-uncased` sebagai multi-label classifier | Kaggle *Cosmetics datasets* (1.472 produk Sephora, lisensi GPL 2; kolom label jenis kulit dicek setelah download). Data kecil → hasil "DistilBERT tidak mengalahkan TF-IDF" tetap sah dilaporkan |
| G | Rule engine & scoring | Gabungkan kondisi + ingredients + profil → skor & verdict | Python, rule disimpan di database | Knowledge base ingredients + matriks interaksi |
| H | Penjelasan bahasa natural | Ubah hasil terstruktur jadi penjelasan Bahasa Indonesia | LLM via API, prompt dibatasi: hanya menjelaskan JSON hasil, tidak boleh mengubah verdict | Output G |

Model B, C, dan F adalah bagian "training/fine-tuning nyata" untuk syarat AOL. Repo referensi GitHub yang relevan: [Skin-Care-Recommendation-System](https://github.com/aakash2khot/Skin-Care-Recommendation-System), yang menggabungkan klasifikasi jenis kulit (ResNet), deteksi kondisi kulit (ViT), dan rekomendasi berbasis ingredients.

### Baseline yang harus dikalahkan

Model publik [dima806/skin\_types\_image\_detection](https://huggingface.co/dima806/skin_types_image_detection) (ViT, base `google/vit-base-patch16-224-in21k`, Apache-2.0) mencatat akurasi 65,3% (macro-F1 0,653) pada 1.529 gambar evaluasi, 3 kelas. Artinya klasifikasi jenis kulit dari foto **sulit dan noisy**.

Catatan metodologi: [notebook dima806](https://www.kaggle.com/code/dima806/skin-types-image-detection-vit) memakai dataset Kaggle yang sama, tetapi **menggabungkan folder train/valid/test**, oversampling, split acak 60/40, dan memulai dari checkpoint-nya sendiri. Angka 65,3% itu bocor dan tidak bisa dibandingkan dengan test yang bersih: bobot publiknya hanya 53,8% di test kita (n=117), dan resep yang sama dilatih ulang dari awal hanya 27,0% macro-F1.

Hasil model B (test n=117, pemilihan model hanya di validasi, bootstrap 95%): ConvNeXt-tiny + crop wajah 0,487 akurasi / 0,478 macro-F1 (0,383–0,571); DINOv2-large probe 0,379 (0,287–0,472); tebak acak 0,333. Group 5-fold CV probe DINOv2: 0,521 ± 0,016. Penyebab dugaan (belum dibuktikan): foto web dengan filter dan cahaya studio, label subjektif, dan literatur menyebut tidak ada metode objektif standar untuk jenis kulit wajah. Karena itu:

- **Jenis kulit berasal dari kuis singkat + self-report.** Foto tidak pernah menentukan jenis kulit.
- Kondisi harian (berminyak, jerawat, iritasi) berasal dari check-in, indeks kilap per zona yang dibandingkan dengan scan pertama user sendiri (heuristik, seperti komponen D), dan model C.
- Model B tetap dipublikasikan sebagai **hasil negatif yang terdokumentasi** (HF Hub + laporan).

### Fusi kondisi kulit

Jenis kulit = kuis + self-report (bukan foto). Kondisi harian = check-in + indeks kilap + model C (jerawat). Jika confidence model C ≥ 0,6: bobot foto 0,6 dan check-in 0,4; jika < 0,6: foto diabaikan. Tag check-in "perih/panas" atau "gatal" selalu menang atas hasil foto untuk dimensi iritasi.

### Knowledge base ingredients

Setiap ingredient disimpan dengan atribut berikut:

| Atribut | Contoh | Sumber |
| --- | --- | --- |
| Nama INCI + sinonim | Ascorbic Acid; "Vitamin C", "L-AA" | CosIng (database resmi Komisi Eropa) + kurasi tim |
| Fungsi | Antioxidant, emollient, surfactant | Fungsi CosIng |
| Kelas bahan aktif | Retinoid, AHA, BHA, vitamin C, BP | Kurasi tim |
| Rating comedogenic 0–5 | Coconut oil: tinggi | Fulton dkk., JAAD 1984 (uji rabbit ear, PMID 6229554). Tampilkan caveat dari Draelos & DiNardo, JAAD 2006 (PMID 16488305): rating per bahan tidak selalu berlaku untuk produk jadi |
| Potensi iritasi | Rendah / sedang / tinggi | Literatur peer-reviewed, dicatat per bahan; kosong jika belum ada sumber |
| Alergen | Fragrance/parfum, linalool, limonene, citronellol, methylisothiazolinone | Regulation (EU) 2023/1545 (Annex III); Isufi dkk., Contact Dermatitis 2026 (PMID 41804652); Sukakul & Svedman, 2025 (PMID 41134517) |
| Flag kehamilan | Retinoid, hydroquinone | Rau dkk., 2024 (PMID 38453786); Alali dkk., 2026 (PMID 42564875) |
| Status regulasi Indonesia | Tretinoin: dilarang | Peraturan BPOM No. 25 Tahun 2025, Lampiran I (dibatasi) dan V (dilarang) |
| Bermanfaat untuk | Berminyak, kering, kemerahan, jerawat | Kurasi tim |

Target MVP: **300 ingredient paling umum** dikurasi penuh; sisanya hanya punya nama INCI dan fungsi.

### Rumus skor

Skor dimulai dari 100, dikurangi risiko dan ditambah manfaat tiap ingredient, lalu digabung dengan model F:

```latex
\begin{aligned}
S_{rule} &= \mathrm{clip}_{[0,100]}\Big(100 - \sum_i r_i \, p_i \, m_i + \sum_j b_j \, p_j\Big) \\
S_{final} &= 0{,}7 \cdot S_{rule} + 0{,}3 \cdot 100 \cdot P_{model}(\text{cocok} \mid \text{jenis kulit})
\end{aligned}
```

- r = risiko ingredient untuk kondisi saat ini (contoh: rating comedogenic × bobot jika kulit berminyak/breakout).
- p = bobot posisi INCI sebagai proksi konsentrasi: posisi 1–5 = 1,0; 6–10 = 0,7; sisanya 0,4.
- m = pengali konteks: fase luteal × 1,2 untuk bahan comedogenic; kulit iritasi × 1,5 untuk exfoliant dan fragrance; UV ≥ 8 tanpa sunscreen × 1,2 untuk bahan photosensitizing.
- b = manfaat ingredient untuk kondisi (contoh: niacinamide untuk kulit berminyak).
- **Hard rule** (alergen, kehamilan + retinoid/hydroquinone, bahan dilarang BPOM, kondisi berat) dijalankan sebelum skor dan menimpa hasilnya.
- Fase luteal sebagai pengali risiko breakout didukung Lucky, Arch Dermatol 2004 (PMID 15096370) dan Saint-Jean dkk., Eur J Dermatol 2017 (PMID 28251894).

Bobot awal ini adalah hipotesis; tim menyetelnya dengan 50 kasus uji yang diberi label manual (bagian 11).

## 9. Arsitektur, tech stack & data model

Rekomendasi: **website Next.js (responsif, PWA opsional) untuk frontend + FastAPI (Python) untuk backend dan inference model + Supabase (Postgres, Auth, Storage)**. Python di backend membuat model Hugging Face bisa dipanggil langsung tanpa service terpisah.

```text
Browser (website Next.js)
        │ HTTPS / JSON
        ▼
FastAPI backend ── modul: scan wajah · ingredients/OCR · rule engine · jadwal · pengingat
   │        │            │                 │
   ▼        ▼            ▼                 ▼
Supabase   Hugging Face  Open-Meteo        LLM API
(DB, Auth, Hub (model    (UV, AQI,         (hanya teks
 Storage)  B, C, F)      geocoding)        penjelasan)
```

Frontend hanya berbicara dengan backend; backend memuat model dari Hugging Face Hub, mengambil UV/AQI dari Open-Meteo, dan memanggil LLM hanya untuk teks penjelasan.

### Tech stack

| Layer | Pilihan | Alasan |
| --- | --- | --- |
| Frontend | Next.js + Tailwind CSS (website responsif; mode PWA opsional) | Jalan di browser HP/laptop, akses kamera; PWA dibutuhkan hanya untuk Web Push (P1) |
| Training model | Kaggle Notebooks (GPU) + `transformers`, hasil di-push ke HF Hub | Kuota 30 jam GPU/minggu, dataset Kaggle bisa langsung di-attach |
| Backend | FastAPI | Satu bahasa dengan pipeline ML; dokumentasi API otomatis (Swagger) |
| Model inference | `transformers` + ONNX Runtime (CPU) | Model ViT/DistilBERT cukup cepat di CPU setelah diekspor ke ONNX |
| Penyimpanan model | Hugging Face Hub | Versi model terlacak; sekaligus bukti fine-tuning untuk AOL |
| Database | PostgreSQL (Supabase) | Relasional cocok untuk produk–ingredient–rule |
| Auth | Supabase Auth (email + Google) | Tidak perlu membuat sistem login sendiri |
| File foto | Supabase Storage, bucket privat | Signed URL berumur pendek, auto-delete |
| Scheduler pengingat | APScheduler di backend (atau pg\_cron) + `pywebpush` (VAPID) | Kirim Web Push sesuai jadwal |
| Data eksternal | Open-Meteo Air Quality API (UV, PM2.5, AQI) + Open-Meteo Geocoding | Gratis untuk non-komersial, tanpa API key |
| Penjelasan teks | LLM via API | Hanya lapisan penjelasan |
| Deploy | Vercel (frontend), Hugging Face Spaces Docker / Railway (backend) | Gratis/murah untuk MVP |

Catatan: Streamlit tetap berguna untuk **demo model** cepat di awal (upload foto → prediksi), tetapi kurang cocok untuk PWA, push notification, dan alur multi-halaman. Gunakan Streamlit sebagai prototipe, bukan produk akhir.

### Data model (tabel inti)

| Tabel | Kolom penting | Catatan |
| --- | --- | --- |
| `users` | id, email, consent\_version, consent\_at | Jejak persetujuan |
| `profiles` | user\_id, age\_range, skin\_type\_self, work\_env, outdoor\_hours, transport, activities\[\], city, lat, lon, depart\_time, prefs (jsonb) |  |
| `sensitive_profile` | user\_id, allergies\[\], hpht, cycle\_length, pregnancy\_status, derm\_treatment | **Dienkripsi** di level kolom |
| `skin_scans` | id, user\_id, photo\_path, quality\_ok, skin\_type\_probs, acne\_level, redness (jsonb), checkin\_tags\[\], confidence, model\_versions | photo\_path dihapus setelah masa simpan |
| `ingredients` | id, inci\_name, synonyms\[\], functions\[\], active\_class, comedogenic, irritancy, is\_allergen, pregnancy\_flag, benefits\[\], source\_refs | Knowledge base |
| `products` | id, brand, name, category, price\_idr, halal, bpom\_no, source | Seed dari Kaggle + produk lokal |
| `product_ingredients` | product\_id, ingredient\_id, position | Posisi = proksi konsentrasi |
| `interaction_rules` | id, class\_a, class\_b, severity, same\_slot\_only, problem, solution, source\_ref | Matriks Fitur 2 |
| `shelf_items` | id, user\_id, product\_id atau custom\_ingredients, slot (AM/PM), freq\_per\_week, started\_at | Rak Skincare |
| `analyses` | id, user\_id, type (F1/F2/F3), scan\_id, input, result (jsonb), verdict, score, model\_versions, created\_at | Riwayat & audit |
| `schedule_items` | user\_id, day\_of\_week, slot, shelf\_item\_id, step\_order | Fitur 4 |
| `reminders` | user\_id, type, time, enabled; `push_subscriptions` | Fitur 4 |
| `feedback` | analysis\_id, helpful, reaction\_reported, note | Evaluasi kualitas |

### API endpoints (v1)

| Method & path | Fungsi | Fitur |
| --- | --- | --- |
| `GET/PUT /me/profile` | Baca/ubah profil | Semua |
| `DELETE /me` | Hapus akun dan semua data | Semua |
| `POST /scans` | Upload foto → quality check + analisis kulit | F1, F3 |
| `POST /ingredients/ocr` | Foto label → daftar ingredients + confidence per item | F1, F2 |
| `POST /ingredients/parse` | Teks → daftar INCI ternormalisasi | F1, F2 |
| `GET /products?q=` | Cari produk di database | F1, F2, F3 |
| `POST /analyses/compatibility` | Kondisi + produk → verdict | F1 |
| `GET/POST/DELETE /shelf` | Kelola Rak Skincare | F2 |
| `POST /analyses/conflict` | Produk kandidat vs Rak → konflik + jadwal usulan | F2 |
| `POST /analyses/starter` | Kondisi + budget/preferensi → rutinitas pemula | F3 |
| `GET/PUT /schedule` | Jadwal AM/PM mingguan | F4 |
| `POST /push/subscribe`, `GET/PUT /reminders` | Pengaturan pengingat | F4 |
| `POST /analyses/{id}/feedback` | Feedback user atas hasil | Semua |

Semua respons analisis menyertakan `model_versions` dan `rules_version` agar hasil bisa dilacak dan direproduksi.

## 10. Privasi, keamanan & safety

Foto wajah, alergi, HPHT, dan status kehamilan diperlakukan sebagai **data pribadi spesifik** menurut UU No. 27/2022 (UU PDP), sehingga butuh persetujuan eksplisit, bisa ditarik kapan saja, dan disimpan seminimal mungkin.

### Kepatuhan UU PDP

- UU PDP menggolongkan data kesehatan dan data biometrik sebagai data pribadi yang bersifat spesifik ([pasal.id](https://pasal.id/akn/id/act/uu/2022/27)). Alergi, HPHT, dan kehamilan termasuk data kesehatan; foto wajah diperlakukan dengan standar yang sama.
- **Persetujuan terpisah per jenis data** saat onboarding: (1) foto wajah, (2) data kesehatan, (3) lokasi kota untuk UV/AQI. Masing-masing bisa dicabut di Pengaturan.
- Subjek data berhak menarik kembali persetujuan; sediakan tombol **hapus akun dan semua data** serta **unduh data saya**.
- Siapkan prosedur pemberitahuan kebocoran data; UU PDP mewajibkan notifikasi dalam 3×24 jam ([pasal.id](https://pasal.id/akn/id/act/uu/2022/27)).
- **Batas usia:** MVP hanya untuk 18 tahun ke atas, karena data anak juga termasuk data spesifik dan butuh persetujuan orang tua.

### Minimalisasi & keamanan data

- Foto wajah dihapus otomatis setelah analisis; hanya hasil turunan (probabilitas, skor) yang disimpan. Opsi "simpan foto untuk lihat progres" harus opt-in, maksimal 90 hari.
- **Hapus metadata EXIF** (termasuk lokasi GPS) dari setiap foto saat upload.
- Foto user **tidak dipakai untuk training** kecuali ada persetujuan terpisah.
- HTTPS di semua koneksi; enkripsi kolom untuk tabel `sensitive_profile`; Row Level Security di Supabase agar user hanya bisa membaca datanya sendiri.
- Validasi upload: hanya JPEG/PNG/HEIC, maksimal 10 MB; rate limit per user untuk endpoint analisis.

### Disclaimer medis & red flags

- Setiap halaman hasil menampilkan: *"Hasil ini informasi edukatif, bukan diagnosis medis. Konsultasikan ke dokter spesialis kulit untuk kondisi yang mengganggu."*
- **Red flags** → sistem tidak memberi verdict produk dan menampilkan saran ke dokter:
  - jerawat nodul/kistik yang luas atau nyeri;
  - luka terbuka, lepuh, bernanah, atau tanda infeksi;
  - tahi lalat atau bercak yang berubah bentuk/warna;
  - reaksi setelah memakai produk berupa bengkak di wajah/bibir atau sesak napas → arahkan ke IGD.

### Aturan safety untuk AI

- LLM hanya menerima JSON hasil analisis dan menulis penjelasan; **tidak boleh** mengubah verdict, menambah produk, atau menyebut obat keras/resep.
- Status hamil **tidak pernah** disimpulkan dari HPHT; hanya dari jawaban eksplisit, dengan opsi "tidak ingin menjawab".
- **Fairness warna kulit:** evaluasi model per kelompok warna kulit (mayoritas user Indonesia berkulit sawo matang); skor kemerahan dibandingkan dengan baseline user sendiri, bukan nilai absolut.
- Semua hasil menampilkan tingkat keyakinan (confidence) dan apa saja yang menjadi dasar keputusan.

## 11. Non-functional requirements & metrik

MVP dianggap berhasil jika analisis selesai ≤ 60 detik, model mengalahkan baseline publik, dan rule engine tidak melewatkan satu pun konflik di test set.

### Non-functional requirements

| Aspek | Target |
| --- | --- |
| Kecepatan F1 end-to-end | ≤ 60 detik (p90), target tipikal ≤ 15 detik |
| OCR satu foto label | ≤ 10 detik |
| Halaman utama di 4G | LCP ≤ 2,5 detik |
| Layar | Mobile-first, tetap rapi di lebar 360 px |
| Browser | Chrome Android terbaru, Safari iOS 16.4+ (Web Push di iOS butuh PWA ditambahkan ke Home Screen) |
| Bahasa | Bahasa Indonesia default, istilah teknis/INCI tetap dalam bahasa aslinya |
| Kapasitas MVP | 100 user bersamaan |
| Ketersediaan | 99% selama minggu demo |

### Evaluasi model & sistem

| Komponen | Metrik | Target awal | Test set |
| --- | --- | --- | --- |
| B — jenis kulit (eksperimen) | Accuracy, macro-F1 + bootstrap CI | Dilaporkan apa adanya; hasil: 0,487 / 0,478 (0,38–0,57), baseline dima806 bocor | Test split Kaggle Skin Types setelah dedup (n=117) |
| Kuis jenis kulit | Kesesuaian dengan penilaian ahli | ≥ 80% | 30 kasus berlabel (perlu penasihat) |
| C — tingkat jerawat | Macro-F1 | ≥ 0,70. **Tercapai: 0,740** (acc 0,767) | Test fold-0 resmi ACNE04 (n=292) |
| F — kecocokan ingredients | Macro ROC-AUC (label 76–97% positif, F1 menyesatkan) | > 0,5 secara signifikan. **Tercapai: 0,694 ± 0,038, p = 0,02** (permutasi); DistilBERT tidak lebih baik (0,628) | 5-fold CV × 3 pada 894 produk Kaggle Cosmetics |
| E — OCR | F1 tingkat ingredient setelah normalisasi | ≥ 0,90 | 50 foto label produk lokal yang dipotret tim |
| G — konflik (F2) | Recall konflik | 100% | 50 kombinasi rutinitas berlabel manual |
| G — verdict (F1) | Kesepakatan dengan label ahli | ≥ 80% | 50 kasus kondisi + produk, dilabel oleh penasihat farmasi/dermatologi |
| Fairness | Selisih akurasi B & C antar kelompok warna kulit | ≤ 10 poin | Subset beranotasi warna kulit |

### Metrik produk

| Metrik | Definisi | Target |
| --- | --- | --- |
| Aktivasi | % user baru yang menyelesaikan 1 analisis di hari pertama | ≥ 60% |
| Kegunaan hasil | % hasil yang diberi "membantu" oleh user | ≥ 70% |
| Koreksi OCR | % hasil OCR yang perlu diedit user | ≤ 30% |
| Retensi rutinitas | % user dengan ≥ 1 produk di Rak Skincare yang kembali di minggu ke-2 | ≥ 40% |
| Sunscreen | % pengingat pagi yang dikonfirmasi "sudah pakai" | ≥ 60% |
| Laporan reaksi | Jumlah laporan "kulit bereaksi" setelah verdict "Cocok" | Dipantau; setiap laporan ditinjau manual |

## 12. Scope, roadmap, risiko & pertanyaan terbuka

MVP mencakup Fitur 1–3 lengkap dan jadwal dasar Fitur 4; pengingat push, integrasi UV/AQI, dan model kecocokan ingredients masuk P1.

### Scope per prioritas

| Item | Prioritas | Catatan |
| --- | --- | --- |
| Auth, onboarding, persetujuan per jenis data | P0 (MVP) | Wajib sebelum menyimpan data apa pun |
| Profil personalisasi (termasuk alergi, HPHT, status hamil) | P0 (MVP) |  |
| F1: foto wajah + quality check + model B, C, D | P0 (MVP) |  |
| F1/F2: input ingredients via teks dan OCR yang bisa diedit | P0 (MVP) |  |
| Knowledge base 300 ingredient + rule engine + verdict | P0 (MVP) | Jika model F belum siap, skor memakai S\_rule saja |
| F2: Rak Skincare + cek konflik + jadwal usulan | P0 (MVP) |  |
| F3: rutinitas pemula dengan filter alergi/budget/halal | P0 (MVP) |  |
| F4: tampilan jadwal AM/PM + checklist | P0 (MVP) |  |
| F4: pengingat sunscreen Web Push + UV index & AQI | P1 |  |
| Catatan fase siklus di hasil dan jadwal | P1 |  |
| Model F (kecocokan ingredients) masuk ke skor | P1 |  |
| Penjelasan LLM dalam Bahasa Indonesia | P1 | Tanpa LLM, tampilkan alasan dari template |
| Database produk lokal (±100 produk) + pencarian | P1 | Diisi manual oleh tim dari label kemasan |
| Scan barcode produk | P2 |  |
| Cek nomor registrasi BPOM | P2 |  |
| Tracking progres kulit dari waktu ke waktu | P2 | Butuh opt-in penyimpanan foto |
| Dashboard admin untuk kurasi ingredient & rule | P2 |  |

### Roadmap

Deadline AOL Desember 2026, sekitar 4 minggu dari 16 Nov 2026. Training dan pembangunan website berjalan paralel.

| Minggu | Model & data (Kaggle Notebooks) | Website | Gate |
| --- | --- | --- | --- |
| 1 (16–22 Nov) | Download & dedup data; train B dan baseline dima806; parse lampiran BPOM; mulai knowledge base | Setup repo, FastAPI, Supabase, halaman onboarding & profil | B vs baseline tercatat |
| 2 (23–29 Nov) | Train C (ACNE04); train F (TF-IDF vs DistilBERT); export ONNX | F1: upload foto, quality check, input ingredients teks/OCR, rule engine + verdict | Rule engine lulus test konflik |
| 3 (30 Nov–6 Des) | Evaluasi per kelompok warna kulit; tuning bobot skor | F2 Rak Skincare + konflik; F3 pemula; F4 jadwal + checklist | Alur F1–F3 jalan end-to-end |
| 4 (7–13 Des) | Model card di HF Hub | Deploy, disclaimer, polish mobile; video demo, laporan PKM, slide | Siap presentasi |

Jika model B gagal mengalahkan baseline, website tetap memakai skor berbasis rule + self-report, dan hasil model dilaporkan apa adanya. P1 (Web Push, UV/AQI, LLM) hanya dikerjakan jika minggu 3 selesai tepat waktu.

### Risiko & mitigasi

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Akurasi klasifikasi jenis kulit rendah (baseline publik 65,3%) | Verdict salah arah | Fusi dengan self-report dan check-in; tampilkan confidence; foto tidak pernah jadi satu-satunya dasar |
| Dataset tidak mirip foto selfie user (cahaya studio, makeup) | Performa turun di dunia nyata | Augmentasi cahaya/warna; validasi tambahan dengan foto tim (dengan persetujuan) |
| Dataset produk berasal dari pasar AS/Inggris | Produk lokal tidak ditemukan | Input teks/OCR selalu tersedia; seed manual produk lokal |
| OCR gagal di kemasan melengkung/mengkilap | User frustrasi | Panduan memotret, crop manual, daftar hasil bisa diedit |
| Rule base salah atau tidak lengkap | Rekomendasi berbahaya | Setiap rule punya sumber; ditinjau penasihat farmasi/dermatologi; hard rule untuk alergen dan kehamilan |
| Lisensi data | Tidak bisa dipakai komersial / lomba berbayar | ACNE04 hanya untuk akademik (lomba: minta izin ke penulis atau ganti dataset); Cosmetics datasets GPL 2; Skincare Products Clean lisensi "Unknown" (hanya demo); Open-Meteo free tier non-komersial + wajib atribusi CC BY 4.0; repo GitHub referensi tanpa lisensi → hanya referensi ide, kode tidak disalin |
| LLM berhalusinasi | Penjelasan menyesatkan | LLM hanya menerima JSON hasil; validasi output tidak menyebut produk/obat baru |

### Pertanyaan terbuka

- [x] Deadline: Desember 2026. Training: Kaggle Notebooks.
- [ ] Tanggal pasti presentasi, jumlah anggota tim, dan perannya?
- [ ] Siapa penasihat yang memvalidasi rule base (dosen, mahasiswa farmasi, atau dokter kulit)? Penting jika proyek dibawa ke lomba.
- [ ] Provider LLM mana yang dipakai dan berapa budget-nya?
- [ ] Apakah F1 boleh dicoba tanpa login (mode tamu, tanpa menyimpan data)?
- [ ] Berapa produk lokal yang realistis dikurasi manual untuk demo?

### Sumber

- [Oily, Dry and Normal Skin Types Dataset — Kaggle](https://www.kaggle.com/datasets/shakyadissanayake/oily-dry-and-normal-skin-types-dataset)
- [ACNE04 dataset (repo LDL, ICCV 2019)](https://github.com/xpwu95/LDL)
- [Cosmetics datasets — Kaggle](https://www.kaggle.com/datasets/kingabzpro/cosmetics-datasets)
- [Skincare Products Clean Dataset — Kaggle](https://www.kaggle.com/datasets/eward96/skincare-products-clean-dataset)
- [dima806/skin\_types\_image\_detection — Hugging Face](https://huggingface.co/dima806/skin_types_image_detection)
- [Skin-Care-Recommendation-System — GitHub](https://github.com/aakash2khot/Skin-Care-Recommendation-System)
- [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api)
- [UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi — pasal.id](https://pasal.id/akn/id/act/uu/2022/27)
- [dima806 skin types notebook — Kaggle](https://www.kaggle.com/code/dima806/skin-types-image-detection-vit)
- [ACNE04 mirror — Hugging Face](https://huggingface.co/datasets/ManuelHettich/acne04)
- [Peraturan BPOM No. 25 Tahun 2025 tentang Persyaratan Teknis Bahan Kosmetik](https://www.peraturan.go.id/filespengundangan/peraturan-bpom-no-25-tahun-2025.pdf)
- [Regulation (EU) 2023/1545 — fragrance allergens (EUR-Lex)](https://eur-lex.europa.eu/eli/reg/2023/1545)
- [CosIng — European Commission](https://single-market-economy.ec.europa.eu/sectors/cosmetics/cosmetic-ingredient-database_en)
- [FDA — Alpha Hydroxy Acids](https://www.fda.gov/cosmetics/cosmetic-ingredients/alpha-hydroxy-acids)
- [Open-Meteo Pricing & lisensi](https://open-meteo.com/en/pricing)

### Literatur ilmiah

1. Reynolds RV, Yeung H, Cheng CE, dkk. Guidelines of care for the management of acne vulgaris. *J Am Acad Dermatol.* 2024;90:1006.e1–1006.e30. doi:10.1016/j.jaad.2023.12.017
2. Nast A, Al Wattar BH, Beylot Barry M, dkk. Update of the EuroGuiDerm evidence-based guideline for the treatment of acne — short version. *J Eur Acad Dermatol Venereol.* 2026;40:1162–1172. PMID 41847993
3. Wu X, Ni W, Jie L, dkk. Joint acne image grading and counting via label distribution learning. *ICCV* 2019.
4. Fulton JE Jr, Pay SR, Fulton JE 3rd. Comedogenicity of current therapeutic products, cosmetics, and ingredients in the rabbit ear. *J Am Acad Dermatol.* 1984;10:96–105. PMID 6229554
5. Draelos ZD, DiNardo JC. A re-evaluation of the comedogenicity concept. *J Am Acad Dermatol.* 2006;54:507–512. doi:10.1016/j.jaad.2005.11.1058
6. Martin B, Meunier C, Montels D, dkk. Chemical stability of adapalene and tretinoin when combined with benzoyl peroxide in presence and in absence of visible light and ultraviolet radiation. *Br J Dermatol.* 1998;139 Suppl 52:8–11. PMID 9990414
7. Kaidbey K, Sutherland B, Bennett P, dkk. Topical glycolic acid enhances photodamage by ultraviolet light. *Photodermatol Photoimmunol Photomed.* 2003;19:21–27. PMID 12713551
8. Rau A, Keri J, Murase JE. Management of acne in pregnancy. *Am J Clin Dermatol.* 2024;25:465–471. PMID 38453786
9. Alali AB, Alhammad FA, Almohammed Saleh JA, dkk. Topical retinoids and risk of major congenital malformations and spontaneous abortion: a systematic review and meta-analysis. *Front Drug Saf Regul.* 2026;6:1864872. PMID 42564875
10. Lucky AW. Quantitative documentation of a premenstrual flare of facial acne in adult women. *Arch Dermatol.* 2004;140:423–424. PMID 15096370
11. Saint-Jean M, Khammari A, Seite S, dkk. Characteristics of premenstrual acne flare-up and benefits of a dermocosmetic treatment: a double-blind randomised trial. *Eur J Dermatol.* 2017;27:144–149. PMID 28251894
12. Sukakul T, Svedman C. What is new in contact allergy to cosmetics for physicians, cosmetologists, and cosmetic users? *Curr Allergy Asthma Rep.* 2025;25:48. PMID 41134517
13. Isufi D, Karimian K, Jensen MB, dkk. Prevalence of contact allergy to isothiazolinones in dermatitis patients from 2000 to 2025: a systematic review and meta-analysis. *Contact Dermatitis.* 2026;94:577–591. PMID 41804652
