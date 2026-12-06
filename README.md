# Beeuty (BINUS Beauty)

Website yang membantu membaca daftar bahan skincare: cek kecocokan produk dengan profil pengguna, cek konflik antar produk di rak, rutinitas untuk pemula, jadwal pemakaian, scan label (OCR), dan foto wajah (tingkat jerawat). Hasilnya informasi edukatif, **bukan diagnosis medis**.

Situs: https://beeuty.web.app (gratis, semua analisis berjalan di browser; foto tidak diunggah).

## Struktur

| Folder | Isi |
| --- | --- |
| `frontend/` | Next.js 16 (ekspor statis), TypeScript, Tailwind 4. Mesin aturan Python jalan di browser lewat Pyodide, OCR lewat Tesseract.js, model jerawat lewat onnxruntime-web |
| `backend/beeuty/` | Mesin aturan (verdict, konflik, pemula, jadwal) dan API FastAPI opsional untuk pengujian |
| `knowledge/` | Basis pengetahuan: larangan BPOM (Lampiran V), alergen EU, aturan interaksi, vocabulary INCI |
| `training/` | Skrip pelatihan model dan pembangun data (dijalankan di Kaggle) |
| `eval/ocr/` | Evaluasi OCR pada 28 foto label asli (kunci jawaban, skrip penilaian, hasil) |
| `docs/` | Catatan keputusan (`keputusan.md`), progres, sumber referensi, desain |

## Menjalankan di komputer sendiri

Prasyarat: Python 3.11, Node.js 20+.

```bash
# 1. Mesin aturan dan tes (46 tes)
python -m venv .venv
.venv/Scripts/python -m pip install -r backend/requirements.txt    # Linux/Mac: .venv/bin/python
.venv/Scripts/python -m pytest backend/tests -q

# 2. (opsional) API FastAPI untuk uji manual: http://localhost:8000/docs
cd backend && ../.venv/Scripts/python -m uvicorn beeuty.api:app

# 3. Frontend
cd frontend
npm install
npm run dev          # http://localhost:3000
npm run build        # ekspor statis ke frontend/out
```

Catatan: `data/products.json` (katalog contoh) dan `frontend/public/py/beeuty.zip` (mesin untuk browser) dibangun lewat `training/build_products_db.py` dan `deploy/make_pybundle.py`; keduanya tidak ada di Git karena lisensi data (GPL-2). Model jerawat (`*.onnx`) juga tidak di Git; bobotnya ada di repo Hugging Face privat.

## Deploy

`cd frontend && npm run build && npx firebase-tools deploy --only hosting` (Firebase Hosting, paket gratis).

## Batasan yang perlu diketahui

- Bukan alat diagnosis. Kondisi kulit yang mengganggu perlu diperiksa dokter spesialis kulit.
- OCR label masih terbatas: rata-rata 41% bahan terbaca benar pada 28 foto uji (lihat `docs/keputusan.md` J1). Hasilnya selalu perlu diperiksa pengguna.
- Katalog contoh berasal dari produk Sephora AS (harga USD, tanpa data halal atau nomor BPOM).
- Data profil disimpan di browser pengguna (localStorage), tidak ada akun atau server.
