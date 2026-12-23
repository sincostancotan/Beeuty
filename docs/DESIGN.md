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
- **Teks dan garis mode terang dipertegas (23 Des 2026):** `--text #3F3932` (9,5:1 di latar), `--muted #5F584E` (5,9:1 di latar, 4,9:1 di sage), `--border #76895F` (3,2:1 di latar, lolos 3:1 untuk batas kontrol). Elips orbit memakai `--accent` 75 %.
- **Mode gelap** diturunkan dari palet yang sama (zaitun gelap `#1E201B`, sage `#36402F`). Warna status verdict tetap hijau, kuning, oranye, dan merah.
- **Alur:**
  - kartu "Langkah berikutnya" (`components/NextStep.tsx`) di akhir tiap halaman;
  - banner profil (`components/ProfileBanner.tsx`);
  - tombol "Simpan ke rak" di hasil Cek.

## Tema, latar, dan kartu
- **Tema:** terang adalah bawaan dan tidak mengikuti pengaturan OS, karena warna dasar hijau muda harus terlihat dulu.
  - Tombol di navigasi mengganti tema, dan pilihannya disimpan di `localStorage` (`beeuty.theme`).
  - Skrip kecil di `<head>` memasang tema sebelum cat pertama supaya tidak berkedip.
- **Latar polos** di seluruh situs (22 Des 2026). Grid kotak dan cahaya yang mengikuti kursor dihapus karena membuat pusing.
- **Latar putih dengan wash palet di semua halaman** (23 Des 2026): `--bg` terang `#FFFFFF`. `.wash` (di `app/layout.tsx`) berisi empat gradasi radial besar dari palet: sage green `#BFDBA3`, sage mint `#C2E3C9`, cream beige `#F1E1B8`, dan sage gray `#C6CFB8`. Keempatnya muncul dan memudar bergantian (siklus 16 detik, selang 4 detik) sambil bergeser, jadi warna yang dominan terlihat berganti. Mode gelap memakai versi zaitun gelapnya. Hanya `transform` dan `opacity` yang dianimasikan, dan animasi berhenti bila gerak dikurangi.
- **Hover kartu tanpa cahaya:** kartu naik 3 px dan garisnya berganti ke `--accent`.
- **Kartu vs latar:** kartu putih (`#FFFFFF`), garis `#76895F`, dan bayangan tipis (`--lift`) agar terpisah dari latar putih yang diwarnai wash.
- **Mode gelap kartu:** latar `#151712`, kartu `#2F362A`, garis `#66735A`, ditambah sorotan atas.

## Landing page (22 Des 2026)
Satu motif dipakai di seluruh landing page: **titik data**, yaitu titik landmark di wajah, titik penanda di demo, dan titik pada wordmark footer. Urutan section mengarahkan pengunjung dari melihat, ke mencoba, lalu ke halaman aplikasi.

1. **Hook scan wajah** (`components/FaceHook.tsx`):
   - Judul "Kenali kulitmu. Pilih skincare yang cocok." dengan kalimat pembuka untuk pemula "Belum paham skincare? Foto saja komposisi di kemasannya. …" (kata "label", "bentrok", "rak", dan nama bahan aktif dihindari di hero) dan tombol Foto wajah dan Scan kemasan.
   - Kepala tanpa kartu, melayang di latar halaman. Latarnya dibuang dari gambar asli, dan leher memudar ke bawah.
   - **Ukuran dan posisi (23 Des 2026):** saat mulai, wajah 25 % lebih besar dan puncak rambutnya tepat di bawah tombol. Saat scroll, wajah naik dan mengecil (`scale`) sampai komposisi akhir (puncak rambut sampai label fitur terbawah) pas di tengah ruang di bawah navbar, tidak tertutup navbar. Lebar akhir `--fw = min((100dvh − 13rem) / 1,154, 54vw)`. Semua posisi dihitung dari `--fw` dan angka wajah di `lib/landing_face.json`: puncak rambut 5,1 % tinggi gambar, mata 46,2 %.
   - Saat scroll, kepala naik, garis scan menyapu, lalu 478 titik landmark dan kilau pelangi muncul mengikuti garis. Garis scan dipotong mengikuti alpha gambar, jadi tidak tampil sebagai kotak.
   - **Kilau hijau:** pita gradasi mint, daun, dan toska (`--sheen`) yang terus turun di kulit (7 detik per tinggi wajah), blend `screen` 45 %. Mask-nya oval wajah dari 36 titik MediaPipe yang diburamkan, dibuat sebagai gambar SVG sehingga hanya dirender sekali dan pitanya cukup bergeser dengan `transform`. Berhenti bila gerak dikurangi. `soft-light` dan `overlay` dicoba lalu ditolak karena kulit tampak hijau zaitun dan kekuningan.
   - Elips tipis di belakang kepala (div ber-border `border-radius: 50%` yang digambar dengan mask `conic-gradient`, supaya garis tetap rata dan tertutup penuh di rasio layar apa pun), berpusat sedikit di bawah mulut, lalu membawa empat fitur di busur bawah (sudut 143°, 105,6°, 74,4°, 37°): "Lihat jerawat di wajah", "Cek isi produk", "Boleh dipakai bareng?", dan "Pagi atau malam?". Label tergantung 2,4rem di bawah titiknya supaya busur lewat di atas label.
   - **Titik wajah menyala bergantian tanpa interaksi:** titik dikelompokkan per area MediaPipe (dahi, hidung, pipi kiri, pipi kanan, dagu). Tiap area menyala hijau (`--scan`, titik membesar lewat `stroke-width`) selama sekitar 3 detik, berurutan dalam siklus 15 detik. Titik oval wajah yang tidak punya area di data diberi area titik berlabel terdekat, jadi semua titik ikut menyala. Titik di bibir (kontur luar bibir MediaPipe dan semua titik di dalamnya, 80 titik) tidak digambar. Label area dan garis penunjuknya dihapus (23 Des 2026). Berhenti bila gerak dikurangi.
   - Titiknya hasil nyata MediaPipe pada foto stok, dihitung sekali dan disimpan di `lib/landing_face.json`.
   - Gambar: ilustrasi buatan AI dengan FLUX.1-schnell (lisensi Apache-2.0) lewat Hugging Face Space, prompt perempuan Asia Timur dengan mata terpejam dan latar putih (`public/landing/face.webp`, 760×950, latar transparan). Lingkar abu-abu sisa latar putih di sekitar sanggul dibuang: piksel abu-abu terang yang dekat rambut gelap dan dekat area transparan dijadikan transparan, lalu warna tepi diambil dari piksel padat terdekat. Keterangan ilustrasi AI ada di footer (catatan di bawah gambar dihapus atas permintaan, 23 Des 2026).
Sejak 23 Des 2026, section setelah hero disusun untuk pemula, termasuk yang belum kenal skincare. Urutannya: kenapa perlu, cara kerja, teknis, langkah memulai, lalu kamus, batasan, dan tanya jawab. Ilustrasi garis meniru gaya Lokavest dan ada di `components/LandingArt.tsx` (garis `currentColor` 1,5 px, isian `--sage`, tanda bahaya `--bad-bd`, tanpa gambar raster). Kata "label", "bentrok", "rak", "INCI", dan "mesin aturan" tidak dipakai di teks utama.

2. **"Kenapa perlu cek dulu?"**: tiga kartu, masing-masing dengan panel visual di atas, satu kalimat, dan sumber.
   - Produk berbahaya masih beredar: grid botol, tiga ditandai merah (bertanda "ilustrasi"). Sumber: siaran pers BPOM Okt 2025 (23 produk) dan Jan 2026 (26 produk).
   - Alergi kulit itu umum: lima orang, satu disorot. Sumber: Alinaghi dkk., Contact Dermatitis 2019, gabungan 28 studi, 20,1 %. Pewangi tidak disebut karena abstraknya tidak menyebutnya.
   - Nama bahan seperti bahasa asing: Aqua, Glycerin, Parfum, Phenoxyethanol beserta artinya. Tiap baris menyala bergantian (8 s).
3. **"Cara kerjanya sederhana."**: jalur bernomor 1 sampai 4 (foto wajah, foto komposisi, pencocokan bahan, hasil), ilustrasi dan teks berselang kiri-kanan di layar lebar. Garis jalur tergambar saat di-scroll (`animation-timeline: view()` di dalam `@supports`; tanpa dukungan, garis tampil penuh).
4. **"Di balik layar."**: diagram alir dalam bingkai putus-putus "Di HP-mu": Fotomu, dua pembaca AI (penghitung jerawat, pembaca tulisan), pemeriksa bahan, hasil dan alasan. Penghubungnya garis putus-putus yang mengalir. Inti section angka lama pindah ke sini tanpa angka: foto tidak dikirim ke server, dan keputusan Cocok atau Hindari selalu dari aturan bersumber. Tombol ke halaman Model.
5. ~~"Mulai dari sini."~~: dihapus 23 Des 2026 (alur awal kini lewat tombol Scan wajah di navbar).
6. **Kamus istilah**: enam kartu dengan visual mini (komposisi, alergen, zona T, nomor BPOM, retinol, dipakai bareng).
7. **Batasan**: bukan dokter, jenis kulit belum dari foto, foto komposisi kadang salah baca, katalog produk Indonesia masih sedikit.
8. **Tanya jawab**: enam `<details>` tanpa JS. Akurasi dijawab jujur dengan sedikit angka: aturan 96 %, OCR sekitar 4 dari 10 bahan, model jerawat dilatih dengan foto klinis.
9. **Orbit kartu** (`components/OrbitCards.tsx`), dirombak 23 Des 2026. Enam kartu tiruan layar Beeuty, ukuran sama (13 × 10 rem), masing-masing miring −7° sampai 8° dan tegak saat di-hover. Tiap kartu menunjukkan satu hal dengan visual sendiri: kata Parfum bergaris merah di komposisi lalu badge Hindari; wajah mini dengan titik jerawat per area (contoh); tiga langkah pagi bernomor; titik pagi/malam seminggu; pertanyaan kuis dengan pilihan radio; pasangan yang jangan dipakai bersamaan dengan ikon matahari/bulan dan sumber.
   - Orbit hanya aktif di layar ≥ 1240 × 700 px dengan mouse dan gerak diizinkan (`useStage(ref, query)`). Tepi dalam kartu mengikuti elips `--rx`/`--ry` yang dihitung dari ruang bebas, dan pusat kartu didorong setengah kartu keluar searah sudutnya. Hasil ukur di 1240×700 sampai 1920×1080: tidak ada kartu yang menutupi judul, tombol, navbar, atau tepi layar.
   - Di layar lebih kecil, kartu tampil 3 per baris (≥ 700 px) atau baris geser (HP).
   - Kalimat "bukan diagnosis medis" dipindah dari section ini; tetap ada di footer dan di section Batasan.

- Pyodide tidak dimuat di beranda.
- Jalankan ulang skrip itu bila aturan berubah.

**Gerak:**
- Hook dan orbit memakai panggung `position: sticky` dengan progres scroll `--p` dari `lib/useStage.ts`. Fasenya diturunkan di CSS dengan `clamp(calc())`.
- Saat scroll, hanya `transform` dan `opacity` yang berubah.
- Hanya aktif bila layar ≥ 1024 px, memakai mouse, dan pengguna tidak meminta gerak dikurangi. Selain itu semua section tampil statis.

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
- Interaksi: hover dan klik wordmark, `<details>` tanya jawab buka-tutup, empat tautan langkah benar, semua animasi section baru berhenti saat gerak dikurangi.
- Halaman Cek, Rak, Pemula, Foto, Scan, Profil, Produk, Jadwal, Kuis, dan Model tampil dengan latar polos tanpa error konsol.
- `impeccable detect` tanpa temuan kontras. Tiga temuan sisa disengaja:
  - Geist adalah font merek;
  - dua kartu di dalam kartu adalah tiruan UI aplikasi.

## Yang belum diuji
- Perangkat sungguhan (HP), Safari, dan Firefox.
- Kelancaran animasi di HP kelas bawah.
- Garis kiri pada `.verdict` di halaman lain (bukan landing) masih ada dan belum diganti.

## Navigasi dan alur terpandu (23 Des 2026)
- **Footer:** hanya Katalog, Rutinitas pemula, dan Cara kerja model (halaman yang tidak ada di navbar).
- **Navbar:** Dashboard (`/profil`), Cek produk, Produkku (`/rak`), Kalender (`/jadwal`), lalu dua tombol: "Scan kemasan" (pill bergaris dengan ikon kamera, ke `/cek?kamera=1`, tampil mulai 900 px) dan "Scan wajah" (utama, mulai alur terpandu). Katalog, Rutinitas pemula, dan Model pindah ke footer; Katalog juga ditautkan dari halaman Cek. HP: Dashboard, Cek, tombol bulat Scan wajah, Produkku, Kalender.
- **Alur terpandu** (`sm.flow` di localStorage, helper di `lib/storage.ts`): Foto wajah → 2 pertanyaan → Rutinitas. Dimulai dari tombol "Scan wajah" mana pun (`StartLink` di `components/FlowBar.tsx`). `FlowBar` menampilkan kemajuan di atas /foto, /kuis, dan /pemula, dengan tombol "Keluar". `FlowNext` menyimpan foto otomatis, lalu menuju kuis, atau langsung ke /pemula bila kuis sudah diisi. Di /pemula, "Simpan semua dan buat kalender" memasukkan produk pertama tiap langkah ke Produkku, menghapus `sm.flow`, dan membuka Kalender.
- **Diuji:** dari localStorage kosong, foto wajah → kuis → pemula → simpan semua; rak terisi, `sm.flow` terhapus, halaman Kalender terbuka. Tidak ada scroll ke samping di 390, 800, dan 1024 px.

## Gerbang profil (23 Des 2026)

- `/foto` dan `/cek` dibungkus `ProfileGate`: bila profil kesehatan belum pernah disimpan (`sm.profileSaved`), pengunjung diarahkan ke `/profil/?next=<halaman asal>`. Halaman profil menampilkan catatan "Lengkapi profil dulu", dan setelah Simpan langsung kembali ke halaman asal. `next` hanya diterima bila berupa path di situs ini.
- Section "Mulai dari sini" dihapus dari beranda; label "Di HP-mu" dan subjudul section "Di balik layar" juga dihapus. Semua "Scan label" diganti "Scan kemasan".
