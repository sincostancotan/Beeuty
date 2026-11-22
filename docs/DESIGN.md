# Desain frontend SkinMatch

**Referensi:** [Calmora, Botanical Wellness Landing Page](https://me.muz.li/mohamoodulla/calmora-botanical-wellness-landing-page-2) oleh Mohamoodulla Siddik di Muzli (dibaca 22 Nov 2026). Halaman itu adalah galeri (satu video dan tiga gambar konsep Figma), bukan situs hidup, jadi tidak ada CSS atau animasi untuk diekstrak. Firecrawl CLI belum punya API key di mesin ini, sehingga evidence diambil dengan agent-browser: screenshot penuh dan teks deskripsi proyek. Yang ditiru adalah **gaya** (palet, tipografi, komposisi, nuansa gerak), bukan teks, logo, atau gambar milik pembuat.

## Yang diamati langsung
- Deskripsi pembuat: warna off-white `#F3F0EA`, ink `#121110`, amber `#E5783B`, sage `#DDE4D0`. Tipografi Geist dengan aksen Instrument Serif Italic. Gerak: bagian muncul saat scroll dan strip kata berjalan.
- Screenshot: hero foto penuh dengan kartu produk melayang dan sudut sangat bulat, bar kata berjalan, bento grid (kartu foto, kartu statistik gelap, kartu sage), bagian langkah bernomor, kartu bahan dengan tag, kartu testimoni, dan wordmark raksasa di footer.

## Yang saya perkirakan atau pilih sendiri (bukan hasil ekstraksi)
- Radius (1,5 sampai 2 rem), durasi dan easing gerak (0,9 detik, cubic-bezier(.2,.7,.2,1)), kekuatan blur (nav 18px, reveal 10px, kartu kaca 20px), kecepatan marquee (32 detik), dan seluruh tata letak responsif. Video referensi tidak bisa saya putar, jadi gerak aslinya belum dibandingkan.

## Implementasi
- Token warna dan kelas ada di `frontend/app/globals.css`. Mode terang dan gelap otomatis (`prefers-color-scheme`).
- Gerak: `components/Reveal.tsx` (IntersectionObserver, blur-in dan geser), marquee CSS, kaca buram (`backdrop-filter`) pada nav dan kartu hero, blob berwarna yang bergerak pelan. `prefers-reduced-motion` mematikan semuanya, dan konten tetap terlihat tanpa JavaScript.
- Foto: hero memakai foto Pexels (botol minyak dengan bunga kering, `pexels.com/photo/932577`, lisensi Pexels). Foto kedua yang sempat dicoba (`2566853`) memperlihatkan merek pihak ketiga di botolnya, jadi tidak dipakai. Pencarian foto skincare bebas lisensi lewat mesin pencari sangat terbatas; tambah foto lain secara manual dari Pexels atau Unsplash bila perlu.
