# PRD Desain SkinMatch: palet krem-sage, hero "demo scan", alur jelas

## Context
Sekarang situs memakai palet "Calmora" (hitam #121110 + oranye #E5783B) dengan hero foto gelap. Pengguna baru bingung harus mulai dari mana. Pengguna ingin:
- palet dari `referensiDesign1.jpeg` dan `referensiDesign2.jpeg`;
- hero yang memberi kesan pertama "web ini menarik";
- teks yang menjelaskan cara kerja web, bukan tugas AOL;
- alur langkah demi langkah untuk pemula, intuitif dan menyenangkan;
- tetap responsif (RWD).

Keputusan dari pengguna (sesi tanya jawab):
- visual hero: foto Pexels gratis (berubah jadi ilustrasi SVG, lihat bagian 3);
- efek wow: demo scan bahan;
- kenyamanan tambahan: kartu "Langkah berikutnya";
- mode gelap tetap ada.

Hasil: PRD ini disimpan di `docs/PRD-desain.md`, lalu diterapkan ke frontend. Mesin, model, dan logika tidak disentuh.

## 1. Tujuan dan ukuran berhasil
- Dalam 5 detik, pengunjung paham apa yang dilakukan web: memeriksa bahan skincare terhadap kulit, alergi, dan BPOM.
- Pengguna baru tahu langkah pertama dari Beranda tanpa harus membaca menu.
- Setiap halaman berakhir dengan langkah lanjut, jadi tidak ada jalan buntu.
- Tidak ada scroll horizontal di lebar 360–1440 px. Semua teks lolos kontras WCAG AA.

## 2. Sistem visual (token di `frontend/app/globals.css`)

### Palet terang
Sumber warna: ref 1 (hex tertulis di gambar) dan ref 2 (diambil dari gambar).

| Token | Nilai | Pakai untuk |
|---|---|---|
| `--bg` | `#F7F4EB` Cream Beige | latar halaman |
| `--surface` | `#FAFAF8` Soft Cream | kartu |
| `--sage` | `#DDE6D2` Sage Green | badge, tile, hover |
| `--sage-2` | `#C9D1BC` Sage Gray | tombol utama (teks gelap), garis aksen |
| `--text` | `#4A433B` coklat-abu (judul ref 2) | teks |
| `--muted` | `#6E675D` | teks sekunder (kontras ≥ 4,5:1 di atas `--bg`) |
| `--accent` | `#5E6B4D` sage tua (diganti dari #6F7D5C karena kontras teks putih hanya 4,4:1) | kata penekanan, angka, ring fokus, tombol aksen |
| `--border` | `#E6E1D4` | garis |
| `--primary` / `--primary-fg` | `#C9D1BC` / `#3F3A33` | tombol utama sesuai ref 1 |

### Warna status verdict
Hijau, kuning, oranye, dan merah tetap ada karena maknanya penting. Saturasinya diturunkan supaya serasi dengan palet krem.

### Palet gelap
Diturunkan dari palet yang sama, di bawah `@media (prefers-color-scheme: dark)`:

| Token | Nilai |
|---|---|
| `--bg` | `#1E201B` (zaitun-tinta) |
| `--surface` | `#272A23` |
| `--text` | `#EFEADF` |
| `--muted` | `#B3AC9F` |
| `--sage` | `#36402F` |
| `--primary` | `#C9D1BC` dengan teks `#1E201B` |
| `--accent` | `#B9C4A5` |

### Tipografi (tanpa italic dan tanpa serif)
- **Semua gaya italic dan serif dihapus** karena terkesan "AI slop". Font Instrument Serif dibuang dari `frontend/app/layout.tsx`, kelas `.serif` dibuang dari `frontend/app/globals.css`, dan 8 pemakaian `<span className="serif">` diganti:
  - `app/page.tsx` (6 tempat), `app/foto/page.tsx`, `app/model/page.tsx`, `app/profil/page.tsx`.
- **Judul dan merek:** Outfit (Google Fonts via `next/font`), bobot 500–600, huruf tegak, geometris dan hangat. Cocok dengan judul tegak di ref 2.
- **Isi teks:** tetap Geist.
- **Penekanan satu kata di judul** (contoh "yakin."): tegak, bobot sama dengan judul, berwarna `--accent` (sage tua). Tidak ada miring.
- Judul berwarna `--text`, bukan hitam pekat. Judul hero maksimal 2 baris di desktop.

### Sudut
Satu skala saja:
- kartu: 24 px;
- tombol dan chip: pill.

### Ikon
Tidak ada library baru. Pakai SVG garis tipis yang sudah ada polanya (contoh: `Arrow` di `page.tsx`).

## 3. Hero (Beranda), bagian terpenting

### Komposisi
Mengikuti ref 2: kartu hero besar bersudut 32 px berisi foto krem terang (bukan overlay gelap).
- **Desktop ≥ 860 px:** dibagi kiri-kanan. Kiri berisi teks, kanan berisi kartu demo scan yang melayang di atas foto.
- **HP:** urutannya teks → CTA → kartu demo di bawah. Kartu demo full-width tanpa rotasi.

### Isi (maksimal 4 elemen teks)
- **Eyebrow:** "Analisis kecocokan skincare".
- **Judul (≤ 8 kata):** "Kenali bahan, rawat dengan yakin." Kata "yakin." berwarna `--accent`, tegak, tanpa italic.
- **Subteks (≤ 25 kata):** "Foto label atau tempel daftar bahannya. SkinMatch mencocokkan tiap bahan dengan kulitmu, alergimu, dan larangan BPOM, lalu menjelaskan alasannya."
- **CTA:**
  - utama "Mulai dari profil" → `/profil` (pill `--primary`, dengan panah);
  - kedua "Cek produk" → `/cek` (pill garis).

### Efek wow: komponen baru `frontend/components/HeroScan.tsx`
Kartu "Contoh" berisi label bahan nyata. Isinya kira-kira 7 baris, contoh: Aqua, Niacinamide, Glycerin, Parfum, Linalool, Retinol, Tocopherol.

1. Garis cahaya sage menyapu label dari atas ke bawah (sekitar 2,4 detik).
2. Setiap bahan yang dilewati garis diberi tanda: alergen (Parfum, Linalool), "kenalkan bertahap" (Retinol), atau "aman".
3. Kartu verdict muncul dari bawah. Skor menghitung naik dari 0, lalu tampil badge verdict dan satu alasan.
4. Tombol kecil "Putar ulang" tersedia. Animasi tidak berulang sendiri.

**Data jujur:** verdict dan skor diambil dari menjalankan `backend/skinmatch/engine.analyze` sungguhan pada daftar itu dengan profil "alergi fragrance", lalu ditulis tetap di komponen. Tidak ada angka karangan.

**Parallax lembut:**
- Desktop: foto bergeser ±12 px mengikuti kursor dan scroll. Hanya `transform`, diatur lewat variabel CSS dalam `requestAnimationFrame`.
- HP: hanya scroll.

**Gerak dikurangi:** dengan `prefers-reduced-motion`, langsung tampil keadaan akhir yang statis.

**Render awal lengkap:** tanpa JS, kartu tetap tampil dalam keadaan akhir.

### Visual hero (diubah saat implementasi)
Pexels memblokir pengunduhan otomatis (halaman "Just a moment..."), dan pencarian Wikimedia Commons tidak menghasilkan foto produk. Karena itu hero memakai **ilustrasi SVG buatan sendiri** (`frontend/components/HeroArt.tsx`): botol dropper kaca, batu, cabang daun, dan bunga kecil dalam palet sage, tiga lapis dengan parallax. Warnanya memakai token CSS, jadi mode terang dan gelap ikut berubah. Tidak ada aset AI dan tidak ada kredit foto yang perlu dicantumkan. Bila nanti ingin foto asli, unduh manual dari Pexels dan ganti `HeroArt`.

## 4. Isi Beranda setelah hero
Setiap layout hanya dipakai sekali. Marquee kata dihapus.

1. **Cara kerjanya:** timeline horizontal 3 langkah. Di HP menjadi vertikal dengan garis penghubung.
   - (1) Kenalkan kulitmu: kuis 2 pertanyaan dan alergi.
   - (2) Masukkan bahan: foto label atau tempel.
   - (3) Baca hasil, simpan ke rak.
2. **Pilih jalurmu:** bento asimetris, 4 sel sesuai jumlah tujuan.
   - **Sel besar "Baru mulai skincare?":** stepper bernomor Kuis → Rutinitas pemula → Rak → Jadwal, masing-masing tautan. Ini jalur langkah demi langkah untuk pemula.
   - "Produk ini cocok?" → `/cek`.
   - "Rakku bentrok?" → `/rak`.
   - "Kulitku hari ini" → `/foto`.
3. **Kenapa bisa dipercaya:** baris angka besar dengan pemisah garis, bukan kartu. Isinya 1.701 bahan dilarang (BPOM 25/2025), 81 alergen pewangi (EU Annex III), dan "setiap hasil menyebut sumbernya". Ditutup tautan "Lihat cara kerja model" → `/model`.
4. **`RuleTabs` (komponen yang sudah ada):** "Hasil yang bisa ditelusuri", warnanya disesuaikan.
5. **Penutup:** satu CTA dengan label yang sama dengan hero ("Mulai dari profil"), disclaimer medis, dan footer. Footer tanpa kalimat "proyek mata kuliah", hanya disclaimer.

### Gaya bahasa
- Sapaan "kamu".
- Kalimat pendek dan aktif.
- Tanpa em-dash.
- Tanpa klaim pemasaran palsu.

## 4b. Contoh urutan halaman (user flow)

Format mengikuti contoh dari pengguna (Home → Register → Dashboard → ...), disesuaikan dengan situs ini. Perbedaan penting: situs ini **tidak punya akun atau login** (keputusan C4: data hanya di browser). "Register" digantikan persetujuan 18+ di Profil, dan "Dashboard" digantikan strip "Ringkasan kamu" di Beranda.

### Pengguna baru (jalur utama)
```
Beranda (hero + demo scan)
  → Profil: persetujuan 18+ dan data kesehatan
  → Kuis jenis kulit (2 pertanyaan)
  → Hasil kuis (badge jenis kulit)
  → Profil: alergi, hamil/menyusui, perawatan dokter → Simpan
  → Pilih jalur (kartu "Langkah berikutnya"):
      A. Cek produk
         /cek: check-in kulit hari ini
           → tempel daftar bahan atau foto label (OCR, bisa diedit)
           → Hasil: verdict, skor, alasan per bahan
           → Alternatif yang lolos aturan
           → Simpan ke rak
      B. Rutinitas pemula
         /pemula: pilih yang ingin diatasi
           → Rutinitas maksimal 4 produk + urutan pengenalan
           → Ke rak
      C. Foto wajah
         /foto: persetujuan foto → pertanyaan konteks (minyak) → ambil foto
           → Hasil jerawat, kilap, kemerahan
           → Susun rutinitas
  → Rak: daftar produk, cek bentrok untuk produk baru
  → Jadwal mingguan: hari ini, centang langkah, streak, peringatan bentrok
  → Indeks UV dan unduh pengingat (.ics)
  → Kembali ke Beranda: Ringkasan kamu
```

### Pengguna kembali
```
Beranda → strip "Ringkasan kamu"
   (profil lengkap atau belum, jenis kulit, jumlah produk di rak,
    hasil foto terakhir, streak)
  → satu tombol "Lanjutkan" ke langkah yang belum selesai:
     profil kosong → Profil; belum kuis → Kuis; rak kosong → Pemula atau Cek;
     rak ada → Jadwal
```

### Aturan alur
- Setiap halaman berakhir dengan satu kartu "Langkah berikutnya" (bagian 5), jadi tidak ada jalan buntu.
- Halaman Cek, Foto, dan Pemula tetap bisa dibuka tanpa profil, tetapi menampilkan banner "Isi profil dulu supaya hasilnya akurat".
- Komponen baru: `frontend/components/Summary.tsx` untuk strip Ringkasan. Hanya membaca `loadProfile`, `loadSkin`, `loadShelf`, `loadScans`, `loadChecks` dari `frontend/lib/storage.ts` dan tidak menyimpan apa pun.

## 5. Alur dan kartu "Langkah berikutnya"
Komponen baru `frontend/components/NextStep.tsx` berbentuk kartu sage dengan judul, satu kalimat, 1–2 tombol, dan panah. Dipasang di akhir halaman:

| Halaman | Saran berikutnya |
|---|---|
| `/profil` (setelah simpan) | Kalau jenis kulit belum ada: "Ikuti kuis". Kalau sudah ada: "Cek produk" dan "Foto wajah" |
| `/kuis` (hasil) | "Lengkapi alergi di profil", lalu "Susun rutinitas pemula" |
| `/foto` (hasil) | "Susun rutinitas" dan "Cek produk" (tombol yang sudah ada diganti kartu ini) |
| `/cek` (hasil) | **Tombol baru "Simpan ke rak"** dengan input nama produk, memakai `loadShelf`/`saveShelf` di `frontend/lib/storage.ts`, `slot: "both"`. Lalu tombol "Lihat rak" |
| `/pemula` | "Lihat rak" → "Lihat jadwal" |
| `/rak` | "Lihat jadwal mingguan" |
| `/jadwal` | "Cek produk baru" dan "Pantau kulit lewat foto" |

Navigasi tidak berubah strukturnya. Warnanya mengikuti token: item aktif berlatar `--primary` sage dengan teks gelap.

## 6. Responsif (RWD) dan dasar kenyamanan
- **Breakpoint yang diuji:** 360, 390, 768, 1024, 1440 px.
- **Grid:** semua grid multi-kolom punya aturan susun eksplisit di HP.
- **Ukuran teks:** `clamp()` untuk judul.
- **Tinggi layar:** `min-height` hero pakai `dvh` agar tidak rusak oleh bar URL di HP.
- **Target sentuh:** ≥ 44 px (`.btn` sudah 2,75rem).
- **Fokus:** ring fokus tetap terlihat.
- **Kontras:** setiap tombol dan label lolos AA di mode terang maupun gelap.
- **Gambar:** pakai `width`/`height` supaya tata letak tidak meloncat.

## 7. File yang diubah
- `docs/PRD-desain.md` (baru, isi PRD ini) dan `docs/DESIGN.md` (catat ref 1/2, kredit Pexels, alasan pemilihan font).
- `frontend/app/globals.css`: token terang dan gelap, gaya hero baru, timeline, jalur, baris angka, `.next-step`, dan `.hero-scan`. Hapus `.marquee`, `.float-card`, serta overlay gelap hero.
- `frontend/app/page.tsx`: susunan Beranda baru.
- `frontend/components/HeroScan.tsx`, `frontend/components/NextStep.tsx`, `frontend/components/Summary.tsx` (baru).
- `frontend/app/layout.tsx`: ganti Instrument_Serif dengan Outfit untuk judul. `frontend/app/globals.css`: judul memakai Outfit, hapus `.serif`.
- Halaman `frontend/app/{profil,kuis,foto,cek,pemula,rak,jadwal}/page.tsx`: pasang `NextStep`. `cek` mendapat tombol "Simpan ke rak".
- `frontend/public/img/hero.jpg` lama dihapus (tidak dipakai lagi).
- Sekitar 9 warna yang ditulis langsung di `.tsx` (#121110, #f3f0ea, dll.) diganti token.

## 8. Verifikasi
- `cd frontend && npx tsc --noEmit && npm run lint && npm run build`.
- `grep -rn "serif\|italic" frontend/app frontend/components` tidak menemukan apa pun. Tampilan di browser: judul tegak di semua halaman.
- Alur di bagian 4b dijalankan dari Beranda sampai Jadwal sebagai pengguna baru, lalu sebagai pengguna kembali (strip Ringkasan tampil dan tombol "Lanjutkan" benar).
- Skor HeroScan sama dengan keluaran `engine.analyze` (dicek dengan skrip Python sekali jalan).
- agent-browser di `npx serve out`:
  - screenshot Beranda di 360/768/1440 px, mode terang dan gelap (emulasi `prefers-color-scheme`);
  - cek tidak ada scroll horizontal (`scrollWidth <= innerWidth`);
  - jalankan alur pemula Beranda → Kuis → Pemula → Rak → Jadwal lewat kartu NextStep;
  - di `/cek`, "Simpan ke rak" menambah produk ke `/rak`;
  - emulasi reduced motion menampilkan hero statis.
- Kontras token dihitung dengan skrip kecil (rasio ≥ 4,5).
- Deploy `npx firebase-tools deploy --only hosting`. Commit atas nama pengguna tanpa atribusi Claude. Push hanya setelah ditanyakan.

## Di luar scope
- Wizard `/mulai` (tidak dipilih).
- Skeleton dan toast global.
- Ikon kustom.
- Perubahan mesin atau model.
