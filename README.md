# Beeuty (BINUS Beauty)

> ## ▶ Coba langsung, tanpa instalasi: **https://beeuty.web.app**
> Buka dari browser HP atau laptop mana pun. Tidak perlu akun dan tidak perlu menjalankan kode.
>
> **Repository GitHub:** https://github.com/sincostancotan/skinmatch

Beeuty adalah website gratis yang membaca daftar bahan (INCI) produk skincare, lalu memberi tahu apakah produk itu cocok untuk kulit penggunanya beserta alasannya. Semua analisis berjalan di browser, jadi foto tidak dikirim ke server.

Project AOL COMP6892051 Artificial Intelligence, BINUS University. Topik: SDG 3 (Good Health and Well-being). Hasil Beeuty adalah informasi edukatif, **bukan diagnosis medis**.

![Halaman beranda Beeuty](docs/img/beranda.jpg)

## Daftar isi

- [Fitur](#fitur)
- [Teknik AI yang dipakai](#teknik-ai-yang-dipakai)
- [Teknologi](#teknologi)
- [Menjalankan di komputer sendiri](#menjalankan-di-komputer-sendiri)
- [Pengujian](#pengujian)
- [Struktur folder](#struktur-folder)
- [Sumber data dan lisensi](#sumber-data-dan-lisensi)
- [Batasan](#batasan)

## Fitur

| Fitur | Halaman | Kegunaan |
| --- | --- | --- |
| Scan wajah | [/foto](https://beeuty.web.app/foto/) | Menghitung jerawat di dahi, hidung, pipi, dan dagu |
| Kuis jenis kulit | [/kuis](https://beeuty.web.app/kuis/) | Menentukan jenis kulit dari dua pertanyaan |
| Rutinitas pemula | [/pemula](https://beeuty.web.app/pemula/) | Menyusun langkah pagi dan malam beserta contoh produk bernomor BPOM |
| Cek produk dan scan kemasan | [/cek](https://beeuty.web.app/cek/) | Memberi hasil Cocok, Cocok dengan catatan, atau Hindari, lengkap dengan alasannya |
| Produkku | [/rak](https://beeuty.web.app/rak/) | Memeriksa apakah bahan antarproduk bentrok |
| Kalender | [/jadwal](https://beeuty.web.app/jadwal/) | Menyusun jadwal pemakaian agar bahan yang bentrok tidak bertemu |
| Katalog | [/produk](https://beeuty.web.app/produk/) | Mencari produk dan menyaring yang tidak cocok |

| Hasil cek produk | Rutinitas pemula |
| --- | --- |
| ![Hasil cek produk](docs/img/hasil-cek.jpg) | ![Rutinitas pemula](docs/img/rutinitas.jpg) |

## Teknik AI yang dipakai

Keputusan akhir selalu berasal dari mesin aturan. Model AI hanya membaca foto.

| Bagian | Teknik |
| --- | --- |
| Penilaian kecocokan produk | Sistem pakar berbasis aturan, dengan pencocokan nama bahan secara fuzzy |
| Penghitung jerawat | Faster R-CNN MobileNetV3-FPN, dilatih pada ACNE04, dijalankan dalam format ONNX |
| Pembagi area wajah | MediaPipe Face Landmarker |
| Pembaca label kemasan | OCR Tesseract dengan prapemrosesan gambar |
| Pencari produk mirip | TF-IDF berbobot urutan bahan dan cosine similarity |
| Penyusun jadwal | Constraint satisfaction problem: backtracking dengan heuristik MRV |

Hasil evaluasi ada di halaman [Cara kerja model](https://beeuty.web.app/model/) dan folder [`eval/`](eval). Alasan setiap keputusan teknis, termasuk percobaan yang gagal, ada di [`docs/keputusan.md`](docs/keputusan.md).

## Teknologi

- **Frontend:** Next.js 16 (ekspor statis), React 19, TypeScript, Tailwind CSS 4
- **Mesin aturan:** Python, dijalankan di browser dengan Pyodide
- **Model di browser:** ONNX Runtime Web, MediaPipe Tasks Vision, Tesseract.js
- **Pelatihan:** PyTorch di GPU Kaggle
- **Hosting:** Firebase Hosting

## Menjalankan di komputer sendiri

Bagian ini hanya diperlukan untuk memeriksa kode. Untuk mencoba aplikasinya, cukup buka https://beeuty.web.app.

**Prasyarat:** Node.js 20.9 atau lebih baru, Python 3.11, dan koneksi internet.

```bash
git clone https://github.com/sincostancotan/skinmatch.git
cd skinmatch

# Unduh model jerawat (37 MB) dan paket mesin aturan yang tidak disimpan di Git
python deploy/fetch_assets.py

cd frontend
npm install
npm run dev
```

Buka http://localhost:3000. Untuk membuat versi produksi, jalankan `npm run build`; hasilnya ada di `frontend/out`.

Setelah mengubah kode di `backend/beeuty/` atau data di `knowledge/`, jalankan `python deploy/make_pybundle.py` dari folder utama agar browser memakai versi terbaru.

## Pengujian

```bash
# Mesin aturan (48 tes), dari folder utama
python -m venv .venv
.venv/Scripts/python -m pip install -r backend/requirements.txt    # Linux/Mac: .venv/bin/python
.venv/Scripts/python -m pytest backend/tests -q

# Pemeriksaan foto dan OCR, dari folder frontend
node --experimental-strip-types lib/face.test.mjs
node --experimental-strip-types lib/ocr.test.mjs
node --experimental-strip-types lib/ocrprep.test.mjs
```

API FastAPI tersedia untuk uji manual mesin aturan (opsional). Dari folder `backend`, jalankan `../.venv/Scripts/python -m uvicorn beeuty.api:app`, lalu buka http://localhost:8000/docs.

## Struktur folder

| Folder | Isi |
| --- | --- |
| `frontend/` | Tampilan website dan pemrosesan foto di browser |
| `backend/beeuty/` | Mesin aturan: penilaian, konflik bahan, rutinitas, jadwal, dan produk mirip |
| `backend/tests/` | Tes otomatis mesin aturan |
| `knowledge/` | Basis pengetahuan: bahan terlarang BPOM, alergen Uni Eropa, dan aturan interaksi bahan |
| `training/` | Skrip pelatihan model, ekspor ONNX, dan pembangun katalog |
| `models/` | Konfigurasi dan metrik model (bobot tidak disimpan di Git) |
| `eval/` | Kasus uji, hasil evaluasi, dan evaluasi OCR pada 28 foto label |
| `data/` | Peraturan BPOM Nomor 25 Tahun 2025 dan cache nama bahan |
| `deploy/` | Skrip pengunduh aset dan pembuat paket mesin aturan |
| `docs/` | Dokumen kebutuhan, desain, catatan keputusan, dan sumber referensi |

## Sumber data dan lisensi

- **Bahan terlarang:** Peraturan BPOM Nomor 25 Tahun 2025.
- **Alergen:** Regulation (EC) No 1223/2009 dan Regulation (EU) 2023/1545.
- **Foto jerawat:** ACNE04, hanya untuk keperluan akademik. Model jerawat di project ini mengikuti batasan yang sama.
- **Produk:** dataset publik Kaggle dan GitHub, antara lain Sephora (GPL-2) dan contoh produk Sociolla (CC0).

Daftar lengkap ada di [`docs/sumber-referensi.md`](docs/sumber-referensi.md). Project ini dibuat untuk keperluan akademik.

## Batasan

- Beeuty bukan alat diagnosis. Kondisi kulit yang mengganggu perlu diperiksa dokter spesialis kulit.
- Pembacaan label belum akurat: rata-rata 41% bahan terbaca benar pada 28 foto uji. Periksa hasil bacaan sebelum menekan Analisis.
- Penghitung jerawat dilatih dengan foto klinis dan belum diuji pada selfie.
- Produk Indonesia yang memiliki daftar bahan dan nomor BPOM baru 91, dan nomornya belum dicek langsung ke cekbpom.
- Data profil hanya tersimpan di browser. Data tidak berpindah ke perangkat lain.
