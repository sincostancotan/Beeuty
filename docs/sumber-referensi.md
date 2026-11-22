# Sumber Referensi SkinMatch — hasil verifikasi

Dicek: 16 Nov 2026. Status: ✅ terverifikasi langsung dari sumber · ⚠️ ada catatan · ❓ belum bisa dicek (cek setelah download).

## 1. Dataset

| Komponen PRD | Sumber | Status | Fakta terverifikasi | Catatan |
| --- | --- | --- | --- | --- |
| B — jenis kulit | [Kaggle: Oily, Dry and Normal Skin Types Dataset](https://www.kaggle.com/datasets/shakyadissanayake/oily-dry-and-normal-skin-types-dataset) | ⚠️ | Lisensi Apache 2.0; ±137 MB; update 20 Feb 2024; folder `train/`, `test/`, `valid/` per kelas dry/normal/oily | Nama file berpola Roboflow (`*_jpg.rf.<hash>.jpg`) → kemungkinan ada gambar augmentasi/duplikat lintas split. **Wajib dedup (perceptual hash) sebelum split.** Jumlah gambar per kelas ❓ |
| C — tingkat jerawat | [ACNE04 (repo LDL, ICCV 2019)](https://github.com/xpwu95/LDL) | ✅ | Download via Google Drive / Baidu (pw `fbrm`); "free for academic usage", selain itu hubungi penulis; grading global berdasar Hayashi criterion | Jumlah gambar & protokol split ❓ (PDF paper gagal diakses). Foto wajah orang Tiongkok → relevan untuk isu fairness |
| C — alternatif | [HF mirror ManuelHettich/acne04](https://huggingface.co/datasets/ManuelHettich/acne04) | ✅ | Versi ACNE04 tanpa gambar ber-watermark kuat; folder `acne0_1024`…`acne3_1024`; tidak gated | Lisensi ikut ACNE04 (akademik). Lebih mudah di-load dari Colab |
| C — label lebih bersih | [Acne04-v2 (GitHub AIpourlapeau)](https://github.com/AIpourlapeau/acne04v2) | ✅ | 1.204 gambar, 32.443 anotasi lesi (format mirip COCO), subset ACNE04; paper MICCAI 2024 (Gazeau dkk.) | Isinya anotasi lesi, bukan label severity baru — opsional |
| F — kecocokan ingredients | [Kaggle: Cosmetics datasets](https://www.kaggle.com/datasets/kingabzpro/cosmetics-datasets) | ⚠️ | 1 file `cosmetics.csv` (1,1 MB); 1.472 produk Sephora; **lisensi GPL 2**; sumber asli DataCamp | Kolom label skin type ❓ (cek setelah download). 1.472 baris kecil untuk fine-tune DistilBERT → baseline TF-IDF bisa menang |
| Seed produk / kosakata INCI | [Kaggle: Skincare Products Clean Dataset](https://www.kaggle.com/datasets/eward96/skincare-products-clean-dataset) | ⚠️ | 1 file `skincare_products_clean.csv`; >1.000 produk; kolom nama, url, tipe, ingredients, harga; ingredients dinormalisasi pakai CosIng; air dihapus | **Lisensi "Unknown"** → hanya untuk riset/demo, sebut sumbernya. Tidak ada label jenis kulit |

## 2. Model & baseline

| Item | Sumber | Status | Fakta |
| --- | --- | --- | --- |
| Baseline publik B | [dima806/skin_types_image_detection](https://huggingface.co/dima806/skin_types_image_detection) | ⚠️ | ViT dari `google/vit-base-patch16-224-in21k`, Apache-2.0, accuracy 0,6534 pada 1.529 gambar eval (dry 509 / normal 510 / oily 510), macro-F1 0,6532 |
| Cara baseline di-train | [Notebook Kaggle dima806](https://www.kaggle.com/code/dima806/skin-types-image-detection-vit) | ⚠️ | Data source = dataset Kaggle di atas. **Semua folder train/test/valid digabung**, oversampling, lalu split acak 60/40; 5 epoch, lr 5e-7, batch 64 |
| Base model B | `google/vit-base-patch16-224-in21k`, `facebook/convnext-tiny-224`, `google/efficientnet-b0` | ✅ | Ada di HF Hub, semua Apache-2.0 |
| Base model F | `distilbert/distilbert-base-uncased` | ✅ | Nama lama `distilbert-base-uncased` sekarang redirect ke ID ini |
| Repo referensi | [aakash2khot/Skin-Care-Recommendation-System](https://github.com/aakash2khot/Skin-Care-Recommendation-System) | ⚠️ | LightFM (collaborative + content), ResNet jenis kulit, ViT kondisi kulit, data Sephora Kaggle. **Tidak ada file lisensi**, hanya 5 commit → pakai sebagai referensi ide, jangan salin kode |

**Implikasi untuk PRD bagian 8:** klaim "akurasi > 65,3% pada test split yang sama" tidak tepat. dima806 tidak memakai split `test/` resmi. Dua pilihan yang jujur:
1. Reproduksi protokol dima806 (gabung + split 60/40 stratified, seed tetap) lalu bandingkan; atau
2. Pakai split resmi setelah dedup, dan **jalankan ulang model dima806** di test set kita sebagai baseline.

Opsi 2 lebih kuat secara metodologi (tanpa leakage).

## 3. Library

| Library | Versi PyPI terbaru | Lisensi | Python |
| --- | --- | --- | --- |
| mediapipe | 1.2.3 | Apache 2.0 | — |
| paddleocr | 3.7.0 | Apache 2.0 | ≥ 3.8 |
| easyocr | 1.7.2 | Apache 2.0 | — |
| rapidfuzz | 3.14.6 | MIT | ≥ 3.11 |

## 4. Knowledge base & regulasi

| Item | Sumber | Status | Catatan |
| --- | --- | --- | --- |
| Nama INCI + fungsi | [CosIng (Komisi Eropa)](https://single-market-economy.ec.europa.eu/sectors/cosmetics/cosmetic-ingredient-database_en) | ❓ | Bulk download belum terkonfirmasi; panduan lama menyebut ekspor CSV/XLS per hasil pencarian. Perlu dicek manual di browser |
| Alergen fragrance | [Regulation (EU) 2023/1545 — EUR-Lex](https://eur-lex.europa.eu/eli/reg/2023/1545) | ✅ | Memperluas daftar alergen fragrance di Annex III (dari 24 → ±80; angka pasti ambil dari teks resmi OJ L 188, 27.7.2023). Wajib dicantumkan jika > 0,001% (leave-on) / > 0,01% (rinse-off) |
| UV & AQI | [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) | ✅ | Variabel hourly `uv_index` dan `us_aqi` tersedia; tanpa API key untuk non-komersial |
| Syarat Open-Meteo | [Open-Meteo Pricing](https://open-meteo.com/en/pricing) | ✅ | Free tier hanya non-komersial; 10.000 call/hari, 5.000/jam; data CC BY 4.0 → **wajib atribusi di UI** |
| Rating comedogenic, potensi iritasi, interaksi bahan aktif | — | ❓ | Belum ada sumber. Butuh literatur dermatologi yang dipilih tim/penasihat (jangan dari blog) |
| UU PDP | [UU No. 27/2022 — pasal.id](https://pasal.id/akn/id/act/uu/2022/27) | — | Dari PRD, belum dicek ulang |

- Cleveland Clinic, "Understanding Skin Types" (https://health.clevelandclinic.org/understanding-skin-types): kriteria kuis jenis kulit (dibaca 19 Nov 2026). Sumber sekunder institusi medis, bukan AAD/peer-reviewed.

- AAD, "How to apply sunscreen" (https://www.aad.org/dermatology-a-to-z/health-and-beauty/general-skin-care/sun-protection/how-to-apply-sunscreen): minimal 1 sendok teh untuk wajah, leher termasuk, ulangi tiap 2 jam dan setelah berenang/berkeringat (dibaca 20 Nov 2026).

- Pexels, foto hero `932577` (https://www.pexels.com/photo/932577/): dipakai di landing page, lisensi Pexels (bebas pakai, tanpa atribusi wajib). Foto `2566853` diuji lalu dibuang karena memuat merek.
- Muzli, Calmora landing page concept (https://me.muz.li/mohamoodulla/calmora-botanical-wellness-landing-page-2): referensi gaya desain saja, lihat docs/DESIGN.md.

- Pyodide 314.0.8 (https://pyodide.org, MPL-2.0): Python di WebAssembly untuk mesin aturan di browser.
- Tesseract.js 7.0.0 (https://github.com/naptha/tesseract.js, Apache-2.0): OCR label di browser.
- ONNX Runtime Web 1.31.1 (https://onnxruntime.ai, MIT): inferensi model jerawat di browser.
