# Progress Beeuty

Target selesai: 20 Des 2026 (diundur dari 30 Nov). Update terakhir: 18 Nov 2026.

## Training (Kaggle, akun `triplethree`) - selesai 17 Nov 2026

| Model | Kernel | Hasil test | Status |
| --- | --- | --- | --- |
| B jenis kulit | `skinmatch-model-b` | ConvNeXt-tiny acc 0,444 / F1 0,438; ViT 0,385 / 0,384; baseline dima806 (dijalankan ulang) 0,538 / 0,536. Test = 117 gambar setelah dedup | **Belum mengalahkan baseline.** Perbaikan: lr lebih kecil (~1e-5), crop wajah, backbone lain |
| C jerawat | `skinmatch-model-c` | ViT (terpilih via validasi) acc 0,767 / F1 0,740; ConvNeXt 0,777 / 0,765. ACNE04 penuh (1.457 gambar), split resmi NNEW fold 0 | Lolos target F1 >= 0,70 |
| F ingredients | `skinmatch-model-f` | Semua-cocok F1 0,939; TF-IDF 0,929 (AUC 0,710); DistilBERT 0,939 (AUC 0,628) | Lemah; bobot kecil atau lepas dari skor |

Ambil hasil: `kaggle kernels output triplethree/beeuty-model-<b|c|f> -p training/out_<x>` (bobot model tidak di Git; akan di HF Hub).

### Temuan untuk laporan
- Model F: label positif 90–97% setelah buang produk tanpa label. Baseline "semua cocok" macro-F1 0,939 > TF-IDF 0,929; ROC-AUC TF-IDF 0,71. Label Sephora lemah → model F hanya sinyal tambahan (bobot 0,3), rule engine tetap utama.
- Mirror HF `ManuelHettich/acne04` hanya ±400 gambar, bukan ACNE04 penuh.
- dima806 baseline tidak memakai split test resmi (lihat PRD bagian 8).

## Update 18 Nov 2026

- **B v2** (`skinmatch-model-b2`): ConvNeXt-tiny + crop wajah acc 0,487 / F1 0,478 (CI 0,38-0,57); resep dima806 dilatih ulang 0,27; DINOv2 probe 0,34-0,38. Baseline publik dima806 bocor. **Keputusan: jenis kulit dari kuis; B = hasil negatif terdokumentasi.**
- **F v2** (`training/train_f_v2.py`): TF-IDF + LogReg, AUC 0,694 +- 0,038, p = 0,02 (permutasi). Label "semua nol" = data kosong, bukan "tidak cocok".
- Dataset pengganti B dicari (Kaggle, HF, literatur): tidak ada yang lebih baik (60% tumpang-tindih dengan dataset lama, atau tertutup, atau tanpa lisensi).
- Model dipublikasikan **private** di HF: `Sincostancotan/skinmatch-acne`, `-skintype`, `-ingredients` (dengan model card jujur).
- PRD bagian 8 dan 11 diperbarui. Skill terpasang: bahasa-bayi, find-skills, firecrawl-website-design-clone, agent-browser.

## Langkah berikutnya (target 30 Nov)
1. Knowledge base: parse Lampiran I dan V BPOM (`data/regulasi/peraturan-bpom-25-2025.pdf`), alergen EU 2023/1545, 300 ingredient.
2. Backend FastAPI + rule engine + unit test.
3. Sumber resmi kuis jenis kulit + indeks kilap.
4. Frontend Next.js: onboarding/profil, F1, F2 Rak, F3, F4 jadwal.
5. 50 kasus uji, deploy, laporan PKM, video demo, form kontribusi, deklarasi AI.

## Update 18 Nov 2026 (2): knowledge base
- `knowledge/bpom_banned.csv`: 1.701 bahan dilarang, Lampiran V Peraturan BPOM 25/2025 (`training/parse_bpom.py`, ada self-check). 402 dan 437 adalah entri "dipindah pada nomor ...", bukan bahan. Tretinoin no. 1307, hydroquinone dilarang kecuali no. 59 Lampiran I, mercury, glukokortikoid.
- `knowledge/allergens_eu.csv`: 132 baris dari Annex Regulation (EU) 2023/1545 (`training/parse_allergens.py`). **Hanya entri baru/diganti**; alergen lama yang tidak berubah (mis. linalool, geraniol) belum ada. Perlu ditambah dari Annex III Reg. (EC) 1223/2009 / CosIng (belum diverifikasi).
- Belum: Lampiran I (bahan dibatasi), 300 ingredient, backend, frontend.

## Update 19 Nov 2026
- Subset BPOM Lampiran I (`knowledge/bpom_restricted_curated.csv`: salicylic 2%, AHA 10% total, benzoyl peroxide = obat) tersambung ke engine; batas kadar hanya dicek jika user mengisi persen dari label.
- Matriks interaksi F2 (`knowledge/interaction_rules.csv`): hanya retinoid + benzoyl peroxide yang `sourced` (Martin 1998, PMID 9990414); sisanya `needs_review` dan hanya jadi info. `backend/beeuty/interactions.py`.
- API FastAPI `backend/beeuty/api.py`: `/health`, `/ingredients/parse`, `/analyses/compatibility`, `/analyses/conflict` (stateless). 20 tes lulus. Jalankan: `uvicorn beeuty.api:app` dari folder `backend`.
- Belum: frontend, DB Supabase, kuis jenis kulit, F3 pemula, F4 jadwal, OCR, integrasi model C.

## Update 19 Nov 2026 (2): frontend v0
- `frontend/` (Next.js 16, TypeScript, Tailwind 4): `/` consent + profil, `/kuis` kuis jenis kulit, `/cek` F1 + check-in harian, `/rak` F2. Responsif (tab bar bawah di HP, bar atas di desktop), mode gelap/terang otomatis, target sentuh >= 44 px. Desain placeholder; token warna di `app/globals.css`.
- Kuis jenis kulit memakai kriteria Cleveland Clinic "Understanding Skin Types" (pengamatan 30 menit setelah cuci muka; kering/berminyak/kombinasi/normal + sensitif). Halaman AAD tidak ditemukan (404), jadi sumber ini **bukan** AAD dan bukan instrumen peer-reviewed; UI menyebutnya penilaian mandiri.
- Jenis kulit baru disimpan di browser; rule engine belum memakainya.
- Data di localStorage hanya untuk demo (ganti Supabase).

## Update 20 Nov 2026
- `docs/keputusan.md`: catatan keputusan dan alasan (A model/data, B engine, C arsitektur, D proses, E F3/F4).
- F3 `/analyses/starter` (`backend/beeuty/starter.py`) dan F4 `/schedule` (`schedule.py`) + halaman `/pemula` dan `/jadwal` (checklist dan streak). 28 tes backend lulus.
- Belum: contoh produk F3 (butuh database), pengingat sunscreen, foto/model C, OCR, Supabase, deploy, 50 kasus uji, dokumen.

## Update 20 Nov 2026 (2): database produk seed
- `training/build_products_db.py` membangun `data/products.sqlite` (620 produk Sephora, GPL-2, tidak di-commit). `backend/beeuty/products.py` memilih contoh untuk F3 lewat rule engine; `/analyses/starter` menerima `budget` (hemat/sedang/bebas); halaman Pemula punya tombol "Ke rak".
- Sumber panduan sunscreen diverifikasi ke AAD dan teks diperbarui.
- Bug engine ditemukan dan diperbaiki: "Parfum (Fragrance)" tidak dikenali. 30 tes lulus.

## Update 23 Nov 2026
- Situs online: https://beeuty.web.app (Firebase Hosting Spark). Mesin aturan Python jalan di browser lewat Pyodide; tidak ada server.
- Baru: foto label bahan (OCR), foto wajah (model C int8 ONNX + indeks kilap + kuis singkat), ambang jerawat Hayashi diperbaiki, vocabulary INCI di-commit. 32 tes backend lulus.
- Detail dan alasan: docs/keputusan.md bagian F3, G1 sampai G3. Risiko lisensi bobot model C (hanya akademik) perlu keputusan sebelum rilis umum.

## Update 27 Nov 2026
- OCR diuji pada 28 foto label asli (eval/ocr). Recall bahan naik 0,22 menjadi 0,41 dengan prapemrosesan baru (normalisasi cahaya, luruskan, skala 3200). Angka dan batasan di docs/keputusan.md J1 dan halaman /model.
