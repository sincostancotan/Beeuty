# Desain frontend Beeuty

Spesifikasi lengkap: [PRD-desain.md](PRD-desain.md).

## Acuan
- `referensiDesign1.jpeg`: palet (Cream Beige `#F7F4EB`, Sage Green `#DDE6D2`, Soft Cream `#FAFAF8`, Sage Gray `#C9D1BC`), tombol pill, sudut membulat.
- Landing page (22 Des 2026), dilihat langsung di browser:
  - overlay.com: wajah dipindai saat scroll, elips tipis dengan empat titik fitur, banyak ruang kosong.
  - 108.supply: kartu miring mengorbit judul di tengah, wordmark titik di dasar halaman.
  - cnsl404.com: bola-bola mengilap yang membentuk huruf, bergeser seperti lensa di sekitar kursor dan bereaksi saat diklik.
- Yang ditiru hanya pola gerak dan komposisi. Warna, font, teks, merek, dan gambar acuan tidak dipakai.

## Keputusan
- **Tanpa italic dan serif.** Judul memakai Outfit (tegak), isi memakai Geist. Kata penekanan hanya diberi warna `--accent`.
- **Aksen `#5E6B4D`**, lebih gelap dari sage acuan agar teks putih dan teks di atas krem lolos kontras WCAG AA (≥ 4,5:1).
- **Mode gelap** diturunkan dari palet yang sama (zaitun gelap `#1E201B`, sage `#36402F`). Warna status verdict tetap hijau, kuning, oranye, dan merah.
- **Alur:**
  - kartu "Langkah berikutnya" (`components/NextStep.tsx`) di akhir tiap halaman;
  - strip "Ringkasan kamu" untuk pengguna yang kembali (`components/Summary.tsx`);
  - banner profil (`components/ProfileBanner.tsx`);
  - tombol "Simpan ke rak" di hasil Cek.

## Tema, latar, dan kartu
- **Tema:** terang adalah bawaan dan tidak mengikuti pengaturan OS, karena warna dasar hijau muda harus terlihat dulu.
  - Tombol di navigasi mengganti tema, dan pilihannya disimpan di `localStorage` (`beeuty.theme`).
  - Skrip kecil di `<head>` memasang tema sebelum cat pertama supaya tidak berkedip.
- **Latar polos** di seluruh situs (22 Des 2026). Grid kotak dan cahaya yang mengikuti kursor dihapus karena membuat pusing.
- **Hover kartu tanpa cahaya:** kartu naik 3 px dan garisnya berganti ke `--accent`.
- **Kartu vs latar:** kartu putih (`#FFFFFF`), garis `#9FBA86`, dan bayangan tipis (`--lift`) agar terpisah jelas dari latar hijau muda.
- **Mode gelap kartu:** latar `#151712`, kartu `#2F362A`, garis `#66735A`, ditambah sorotan atas.

## Landing page (22 Des 2026)
Satu motif dipakai di seluruh landing page: **titik data**, yaitu titik landmark di wajah, titik penanda di demo, dan titik pada wordmark footer. Urutan section mengarahkan pengunjung dari melihat, ke mencoba, lalu ke halaman aplikasi.

1. **Hook scan wajah** (`components/FaceHook.tsx`):
   - Judul "Kenali kulitmu. Pilih bahan yang cocok." dengan tombol Foto wajah dan Scan label.
   - Saat scroll, foto wajah naik, garis scan menyapu, dan 478 titik landmark muncul mengikuti garis.
   - Elips tipis lalu membawa empat fitur: hitung jerawat per area, baca label, cek bentrok di rak, dan jadwal pagi dan malam.
   - Pengunjung bisa menyentuh atau mengarahkan kursor ke satu area wajah (dahi, hidung, pipi kiri, pipi kanan, dagu). Titik area itu menyala, dan keterangan menjelaskan apa yang diukur Beeuty di sana.
   - Titiknya hasil nyata MediaPipe pada foto stok, dihitung sekali dan disimpan di `lib/landing_face.json`.
   - Foto: StockSnap.io, lisensi CC0 (`public/landing/face.webp`). Nama fotografer tidak diketahui. Keterangan di bawah foto menyebut bahwa tidak ada jerawat yang dinilai.
2. **"Kamu yang mana?"** (`components/PersonaPicker.tsx`): empat persona dari PRD (Rina, Dita, Bima, Sari) plus "Aku belum tahu". Tiap persona menampilkan keluhannya dan tiga langkah bertautan.
3. **"Coba cek satu label."** (`components/LabelDemo.tsx`):
   - Sembilan bahan contoh, ditambah chip profil: alergi pewangi, sedang hamil, dan kulit sedang iritasi.
   - Verdict berubah langsung saat chip diketuk.
   - Tombol menuju Cek dan Scan baru muncul setelah interaksi pertama.
4. **"Satu rak, tanpa bentrok."** (`components/ShelfDemo.tsx`):
   - Lima produk contoh bisa dimasukkan ke rak.
   - Bentrok yang punya sumber (retinol + benzoyl peroxide, Martin dkk. 1998) tampil merah. Pasangan tanpa sumber primer hanya tampil sebagai catatan kuning.
   - Jadwal Senin sampai Minggu membagi produk ke pagi dan malam.
5. **Dasar yang bisa diperiksa:** angka 1.701 bahan dilarang, 81 alergen, 0 foto dikirim, dan tautan ke halaman Model.
6. **Orbit kartu** (`components/OrbitCards.tsx`): enam kartu tiruan UI Beeuty (verdict Hindari, jerawat per area, rutinitas pemula, jadwal, pertanyaan kuis, bentrok) mengorbit judul "Semua dimulai dari satu foto atau satu label." Ring 3D memakai `sin()` dan `cos()` di CSS.

**Data demo:** label dan rak memakai keluaran asli mesin aturan, bukan teks karangan.
- `frontend/scripts/bake_landing_demo.py` menjalankan `analyze`, `check_conflicts`, dan `build_week` untuk semua kombinasi, lalu menyimpannya ke `lib/landing_demo.json`.
- Pyodide tidak dimuat di beranda.
- Jalankan ulang skrip itu bila aturan berubah.

**Gerak:**
- Hook dan orbit memakai panggung `position: sticky` dengan progres scroll `--p` dari `lib/useStage.ts`. Fasenya diturunkan di CSS dengan `clamp(calc())`.
- Saat scroll, hanya `transform` dan `opacity` yang berubah.
- Hanya aktif bila layar ≥ 860 px, memakai mouse, dan pengguna tidak meminta gerak dikurangi. Selain itu semua section tampil statis, dan area wajah tetap bisa diketuk.

## Footer
- `components/Footer.tsx` dipakai di semua halaman. Isinya:
  - tagline;
  - tautan pintasan;
  - "Analisis berjalan di perangkatmu. Bukan diagnosis medis.";
  - kredit foto.
- **Wordmark titik** (`components/DotWordmark.tsx`) di dasar halaman, terpotong di bawah seperti 108.supply:
  - Canvas berisi bola kecil mengilap berwarna `--accent`, disampel dari teks "Beeuty" (Outfit 700). Titik kecil mengisi sisa bidang.
  - **Hover:** bola di sekitar kursor menjauh dan membesar seperti lensa, lalu kembali dengan pegas.
  - **Klik atau ketuk:** bola meledak menyebar, lalu berkumpul lagi.
  - Animasi hanya jalan saat bola bergerak dan footer terlihat. Warna mengikuti tema.
  - Diam bila `prefers-reduced-motion`. `aria-hidden`.

## Yang diuji (22 Des 2026, build statis)
- Tidak ada scroll horizontal di 360, 390, 768, 1024, dan 1440 px.
- Mode terang dan gelap, serta `prefers-reduced-motion` (hook dan orbit tampil statis).
- Interaksi: area wajah (hover dan tombol), persona, chip label (alergi pewangi menjadi Hindari), rak dan hari, hover dan klik wordmark.
- Halaman Cek, Rak, Pemula, Foto, Scan, Profil, Produk, Jadwal, Kuis, dan Model tampil dengan latar polos tanpa error konsol.
- `impeccable detect` tanpa temuan kontras. Tiga temuan sisa disengaja:
  - Geist adalah font merek;
  - dua kartu di dalam kartu adalah tiruan UI aplikasi.

## Yang belum diuji
- Perangkat sungguhan (HP), Safari, dan Firefox.
- Kelancaran animasi di HP kelas bawah.
- Garis kiri pada `.verdict` di halaman lain (bukan landing) masih ada dan belum diganti.
