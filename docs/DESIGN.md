# Desain frontend Beeuty

Spesifikasi lengkap: [PRD-desain.md](PRD-desain.md).

## Acuan
- `referensiDesign1.jpeg`: palet (Cream Beige `#F7F4EB`, Sage Green `#DDE6D2`, Soft Cream `#FAFAF8`, Sage Gray `#C9D1BC`), tombol pill, sudut membulat.
- `referensiDesign2.jpeg`: komposisi hero (kartu besar terang, teks kiri, visual botol dan tanaman, kartu informasi melayang).
- Gaya yang ditiru hanya palet dan komposisi. Teks, merek, dan gambar di acuan tidak dipakai.

## Keputusan
- **Tanpa italic dan serif.** Judul memakai Outfit (tegak), isi memakai Geist. Kata penekanan hanya diberi warna `--accent`.
- **Aksen `#5E6B4D`**, lebih gelap dari sage acuan agar teks putih dan teks di atas krem lolos kontras WCAG AA (≥ 4,5:1).
- **Mode gelap** diturunkan dari palet yang sama (zaitun gelap `#1E201B`, sage `#36402F`); status verdict tetap hijau/kuning/oranye/merah.
- **Hero:** ilustrasi SVG sendiri (`components/HeroArt.tsx`) dan kartu demo scan (`components/HeroScan.tsx`). Demo berjalan dengan CSS murni, tanpa JavaScript, dan berhenti di keadaan akhir bila `prefers-reduced-motion`. Isi demo adalah keluaran nyata `engine.analyze` untuk daftar yang sama dengan profil alergi pewangi (verdict Hindari, aturan keras untuk Parfum dan Linalool). Skor tidak ditampilkan karena aturan keras mengabaikan skor.
- **Parallax:** pointer di perangkat dengan mouse, scroll di layar sentuh. Hanya `transform`.
- **Alur:** kartu "Langkah berikutnya" (`components/NextStep.tsx`) di akhir tiap halaman, strip "Ringkasan kamu" untuk pengguna kembali (`components/Summary.tsx`), banner profil (`components/ProfileBanner.tsx`), dan tombol "Simpan ke rak" di hasil Cek.

## Tema, grid, dan gerak (26 Nov 2026)
- **Tema:** terang adalah bawaan, tidak lagi mengikuti pengaturan OS (alasannya: warna dasar hijau muda harus terlihat dulu). Tombol persegi membulat di navigasi mengganti ke gelap dan pilihannya disimpan di `localStorage` (`beeuty.theme`). Skrip kecil di `<head>` memasang tema sebelum cat pertama supaya tidak berkedip.
- **Grid di latar** (`.bg-grid`): kotak membulat tipis di seluruh halaman. Di sekitar kursor, kotaknya menyala lebih terang dan ada cahaya lembut. Hero dibuat semitransparan agar grid ikut terlihat di sana.
- **Hover kartu:** satu titik cahaya hijau segar (`--spot`, #6FBF3F terang / #A8E07A gelap) mengikuti kursor di dalam kartu. Sengaja berbeda dari grid latar supaya dua efek tidak terbaca sama.
- **Kartu vs latar:** kartu putih (`#FFFFFF`), garis `#9FBA86`, dan bayangan tipis (`--lift`) agar terpisah jelas dari latar hijau muda.
- **Footer** (`components/Footer.tsx`) sama di semua halaman: panel hijau sage dengan wordmark Beeuty berwarna teks (gelap di terang, terang di gelap), tautan pintasan, disclaimer, dan kredit foto.
- **Judul hero:** tiap kata naik dari balik topeng (satu kali, tanpa blur).
- Posisi kursor diteruskan ke CSS lewat `components/PointerFx.tsx` (hanya mouse, dimatikan bila `prefers-reduced-motion`). Di layar sentuh grid tetap statis.
- Idenya dari referensi pengguna (grid menyala di situs motionsites): hanya konsep grid dan cahaya yang dipakai. Warna, tipografi, dan komponen tetap milik Beeuty.

## Hero sinematik saat scroll (26 Nov 2026)
- **Cara kerja** (`components/HeroStory.tsx`): hero dibuat setinggi 280 dvh dengan panggung yang menempel (`position: sticky`). Posisi scroll `p` (0 sampai 1) diterjemahkan menjadi tiga variabel CSS `--e1`, `--e2`, `--e3`. Tahap 1: foto membesar penuh layar (transform `translate` dan `scale`, tanpa mengubah layout). Tahap 2: laser memindai dan penanda bahan muncul saat laser melewatinya. Tahap 3: stempel "HINDARI", judul kedua, dan tombol.
- **Ukuran** dibaca sekali per perubahan layout (dengan transform dimatikan sesaat lewat `data-measure`), bukan tiap frame. Saat scroll hanya `transform`, `translate`, `scale`, dan `opacity` yang berubah.
- **Hanya aktif** bila layar ≥ 860 px, perangkat memakai mouse, dan pengguna tidak meminta gerak dikurangi. Selain itu hero tampil statis seperti sebelumnya. Tanpa JavaScript juga statis. Jika foto gagal dimuat, tinggi tambahan dan semua lapisan dimatikan.
- **Tilt 3D dan kilau** pada foto dan kartu hasil (`HeroPhoto.tsx`), otomatis mati begitu foto mulai membesar. **Tombol magnetik** dengan ripple (`MagneticButton.tsx`) mendekat hingga 8 px ke kursor.
- **Kejujuran:** foto adalah foto stok dengan label karangan, jadi penanda diberi keterangan "Ilustrasi: daftar bahan contoh, bukan produk di foto". Isi kartu dan stempel Hindari tetap keluaran nyata mesin.
- **Mode gelap kartu:** latar `#151712`, kartu `#2F362A`, garis `#66735A`, ditambah sorotan atas. Pembaruan sebelumnya tidak pernah terpasang karena pola penggantian salah indentasi; sekarang diverifikasi di layar.
- Diuji: 1440, 1280, 1024, 860 (aktif) dan 768, 390 (statis), terang dan gelap, tanpa overflow horizontal.

## Yang diuji
- Tidak ada scroll horizontal di 360, 390, 768, 1024, dan 1440 px pada 9 halaman.
- Mode terang dan gelap, serta `prefers-reduced-motion`.
- Alur Cek → Simpan ke rak → Rak.

## Yang belum diuji
- Perangkat sungguhan (HP), Safari, dan Firefox.
- Rasio kontras dihitung manual untuk pasangan utama saja, belum lewat alat otomatis.
