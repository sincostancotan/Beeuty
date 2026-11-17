# Progress SkinMatch

Target selesai: 30 Nov 2026. Update terakhir: 16 Nov 2026.

## Training (Kaggle, akun `triplethree`) - selesai 17 Nov 2026

| Model | Kernel | Hasil test | Status |
| --- | --- | --- | --- |
| B jenis kulit | `skinmatch-model-b` | ConvNeXt-tiny acc 0,444 / F1 0,438; ViT 0,385 / 0,384; baseline dima806 (dijalankan ulang) 0,538 / 0,536. Test = 117 gambar setelah dedup | **Belum mengalahkan baseline.** Perbaikan: lr lebih kecil (~1e-5), crop wajah, backbone lain |
| C jerawat | `skinmatch-model-c` | ViT (terpilih via validasi) acc 0,767 / F1 0,740; ConvNeXt 0,777 / 0,765. ACNE04 penuh (1.457 gambar), split resmi NNEW fold 0 | Lolos target F1 >= 0,70 |
| F ingredients | `skinmatch-model-f` | Semua-cocok F1 0,939; TF-IDF 0,929 (AUC 0,710); DistilBERT 0,939 (AUC 0,628) | Lemah; bobot kecil atau lepas dari skor |

Ambil hasil: `kaggle kernels output triplethree/skinmatch-model-<b|c|f> -p training/out_<x>` (bobot model tidak di Git; akan di HF Hub).

### Temuan untuk laporan
- Model F: label positif 90–97% setelah buang produk tanpa label. Baseline "semua cocok" macro-F1 0,939 > TF-IDF 0,929; ROC-AUC TF-IDF 0,71. Label Sephora lemah → model F hanya sinyal tambahan (bobot 0,3), rule engine tetap utama.
- Mirror HF `ManuelHettich/acne04` hanya ±400 gambar, bukan ACNE04 penuh.
- dima806 baseline tidak memakai split test resmi (lihat PRD bagian 8).

## Langkah berikutnya
1. Push model C (dan F) ke HF Hub; perbaiki B dulu (`Sincostancotan/skinmatch-*`) + model card.
2. Knowledge base: parse Lampiran V BPOM (`data/regulasi/peraturan-bpom-25-2025.pdf`) → tabel bahan terlarang; daftar alergen EU 2023/1545; 300 ingredient umum.
3. Backend FastAPI: `/ingredients/parse`, `/analyses/compatibility`, `/analyses/conflict`, `/analyses/starter`, `/scans`.
4. Frontend Next.js: onboarding/profil, F1, F2 Rak, F3, F4 jadwal.
