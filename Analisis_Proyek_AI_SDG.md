# Analisis Kelayakan & Rencana Proyek AI Berbasis SDG
### Untuk mahasiswa Ilmu Komputer semester 3 — tim 3–5 orang

> **Tanggal riset:** 15 Oktober 2026
> **Sifat dokumen:** riset, verifikasi, perbandingan, dan rencana implementasi. **Belum** berisi kode lengkap.

---

## Cara membaca label verifikasi

| Label | Arti |
|---|---|
| **[V]** | Terverifikasi: fakta ini terlihat langsung di sumber yang dibuka saat riset (halaman dataset/model, paper, atau dokumentasi resmi). |
| **[S]** | Sebagian terverifikasi: ada sumber sekunder yang konsisten (mis. paper yang memakai dataset), tetapi halaman asli belum terbaca utuh. |
| **[B]** | Belum terverifikasi: wajib dicek tim sebelum dipakai di laporan. |
| **[E]** | Estimasi/penilaian saya sebagai mentor, bukan fakta dari sumber. |

**Catatan penting:** halaman dataset Kaggle dirender dengan JavaScript, sehingga **tab "License" dan statistik detail Kaggle tidak terbaca otomatis** saat riset. Untuk semua dataset Kaggle, lisensi ditandai **[B]** kecuali lisensinya terkonfirmasi dari sumber asli (UCI, Mendeley, paper). Ini bukan formalitas: lisensi menentukan apakah aplikasi boleh dipublikasikan.

---

## Daftar Isi
1. [Ringkasan Eksekutif](#1-ringkasan-eksekutif)
2. [Kebutuhan & Asumsi Kelayakan](#2-kebutuhan--asumsi-kelayakan)
3. [13 Kandidat Proyek (5 SDG)](#3-13-kandidat-proyek-mencakup-5-sdg)
4. [Tabel Sumber: Kaggle, GitHub, Hugging Face](#4-tabel-verifikasi-sumber)
5. [Skor Berbobot & Ranking Top 5](#5-skor-berbobot--ranking)
6. [Deep Dive Top 3](#6-deep-dive-tiga-proyek-teratas)
7. [Rekomendasi & Justifikasi](#7-rekomendasi--justifikasi)
8. [Arsitektur & Pipeline Training](#8-arsitektur--pipeline-training)
9. [Roadmap Implementasi](#9-roadmap-implementasi-langkah-demi-langkah)
10. [Evaluasi, Risiko Etis, Batasan Deployment](#10-evaluasi-risiko-etis-dan-batasan-deployment)
11. [Laporan, Presentasi, Video, Pembagian Tim](#11-laporan-presentasi-video-demo-dan-tim)
12. [Referensi & Catatan Verifikasi](#12-referensi--catatan-verifikasi)
13. [Keputusan Akhir](#13-keputusan-akhir)

---

## 1. Ringkasan Eksekutif

Saya menganalisis **13 kandidat proyek** yang mencakup kelima SDG yang diizinkan (SDG 3, 4, 8, 9, 13). Setiap kandidat dipasangkan dengan satu dataset Kaggle, satu repositori GitHub sebagai referensi, dan satu model Hugging Face, lalu dinilai dengan sistem bobot yang Anda tetapkan.

**Lima besar (skor berbobot, skala 1–5):**

| # | Proyek | SDG | Skor |
|---|---|---|---|
| 1 | **Deteksi Lowongan Kerja Palsu** (DistilBERT fine-tuning) | 8 | **4,50** |
| 2 | Inspeksi Visual Cacat Produk Cor (ViT/ConvNeXt fine-tuning) | 9 | 4,45 |
| 3 | Sistem Peringatan Dini Mahasiswa Berisiko Putus Studi (XGBoost vs TabPFN) | 4 | 4,30 |
| 4 | Deteksi Retak Permukaan Beton | 9 | 4,20 |
| 5 | Klasifikasi Sampah untuk Daur Ulang | 13* | 4,10 |

\*Kaitan klasifikasi sampah dengan SDG 13 bersifat tidak langsung; lihat catatan di kandidat E3.

**Rekomendasi akhir: Deteksi Lowongan Kerja Palsu (SDG 8).** Alasannya ringkas:
- Masalahnya nyata dan relevan di Indonesia: laporan GASA *State of Scams in Indonesia 2025* menyebut penipuan pekerjaan masuk lima besar jenis scam, dengan 49% responden pernah mengalaminya [V], dan Kemnaker berulang kali mengimbau masyarakat soal loker palsu [V].
- Datanya **nyata (bukan sintetis)**: 17.880 iklan lowongan riil dari 2012–2014, 866 di antaranya palsu [V], dengan paper asal yang jelas (Vidros dkk., 2017) [V].
- Fine-tuning DistilBERT di Google Colab gratis adalah **training sungguhan** yang realistis untuk semester 3, dan bisa dibandingkan secara jujur dengan baseline TF-IDF + Logistic Regression.
- Dataset sangat **tidak seimbang** (~4,8% kelas palsu), sehingga proyek memaksa tim belajar metrik yang benar (precision, recall, F1, PR-AUC), bukan sekadar akurasi.

**Risiko terbesar yang harus diselidiki sebelum berkomitmen:** dataset berbahasa Inggris, berasal dari 2012–2014, dan mayoritas lowongan dari Amerika Serikat. Model yang bagus di test set belum tentu bekerja pada lowongan Indonesia tahun 2026 (*distribution shift*). Detail mitigasinya ada di Bagian 7 dan 13.

---

## 2. Kebutuhan & Asumsi Kelayakan

### 2.1 Checklist kebutuhan proyek (dari brief)

| Kebutuhan | Cara saya mengevaluasinya |
|---|---|
| Terkait SDG 3/4/8/9/13 | Kaitan harus spesifik (target pengguna & keputusan nyata), bukan sekadar label. |
| Dataset Kaggle nyata | Dibedakan: observasional nyata vs sintetis vs campuran vs hasil scraping. |
| Referensi GitHub publik | Diperlakukan sebagai bahan belajar, bukan untuk disalin. |
| Model Hugging Face | Dicek kecocokan tugas, format input, dan apakah memang bisa di-fine-tune. |
| Training/fine-tuning sungguhan | Proyek yang hanya inferensi diberi penalti. |
| MVP berjalan | Streamlit (opsional FastAPI), demo yang bisa dijalankan dosen. |
| Evaluasi & etika | Metrik sesuai tugas, analisis error, dan risiko ditulis eksplisit. |

### 2.2 Asumsi lingkungan kerja [E]
- **Compute:** Google Colab gratis (GPU T4 ~16 GB VRAM, sesi bisa terputus) atau Kaggle Notebooks (kuota GPU mingguan). Tidak ada GPU berbayar.
- **Waktu:** ±12–14 minggu efektif dalam satu semester, paralel dengan mata kuliah lain.
- **Kemampuan tim:** sudah bisa Python, pandas, dasar scikit-learn; belum pernah fine-tune transformer.
- **Deployment:** Streamlit Community Cloud atau Hugging Face Spaces (tier gratis, CPU). Model yang di-deploy harus muat dan cukup cepat di CPU.

### 2.3 Konsekuensi asumsi ini
- Model ukuran **base/kecil** (DistilBERT ~66 juta parameter, ViT-Base ~86 juta, ConvNeXt-Tiny) masih realistis. Model besar (LLM 7B+) tidak realistis untuk di-fine-tune.
- Dataset ratusan ribu gambar resolusi tinggi atau video tidak realistis.
- Proyek medis klinis berisiko tinggi untuk prototipe mahasiswa, sehingga diberi skor etika rendah meski datanya bagus.

---

## 3. 13 Kandidat Proyek (Mencakup 5 SDG)

> Format setiap kandidat mengikuti 17 poin dari brief, ditulis padat. Tiga kandidat teratas dibahas jauh lebih dalam di Bagian 6.

---

### SDG 3 — Kehidupan Sehat dan Sejahtera

#### A1. Klasifikasi Spesialisasi Medis dari Transkripsi Klinis
1. **Judul:** Router otomatis transkripsi medis ke spesialisasi yang tepat.
2. **Masalah:** Dokumen klinis perlu diarahkan ke spesialisasi (kardiologi, ortopedi, dll.) untuk koding dan rujukan; dilakukan manual.
3. **Pengguna:** staf rekam medis/koder klinis (simulasi akademik).
4. **Kaitan SDG 3:** efisiensi administrasi layanan kesehatan.
5. **Problem statement:** Diberikan teks transkripsi, prediksi spesialisasi medisnya (klasifikasi multikelas).
6. **Solusi AI:** fine-tuning encoder klinis; AI cocok karena bahasa klinis bervariasi dan sulit dibuat aturannya.
7. **Input/target/output:** teks `transcription` → label `medical_specialty` → spesialisasi + probabilitas.
8. **Sumber:** Kaggle [Medical Transcriptions](https://www.kaggle.com/datasets/tboyle10/medicaltranscriptions) (4.999 baris, 6 kolom, hasil scraping mtsamples.com, dilaporkan berlisensi CC0 [S]); GitHub [Jessicak016/medical_transcription_classification](https://github.com/Jessicak016/medical_transcription_classification) [V, lisensi B]; HF [emilyalsentzer/Bio_ClinicalBERT](https://huggingface.co/emilyalsentzer/Bio_ClinicalBERT) [B].
9. **Training:** fine-tune Bio_ClinicalBERT dengan head klasifikasi; gabungkan kelas yang sangat jarang.
10. **Baseline vs alternatif:** TF-IDF + Logistic Regression vs DistilBERT vs Bio_ClinicalBERT.
11. **Metrik:** macro-F1 (kelas sangat tidak seimbang), top-3 accuracy.
12. **MVP:** tempel transkripsi → 3 spesialisasi teratas + kata kunci yang berpengaruh.
13. **Stack:** Python, transformers, Streamlit.
14. **Risiko etis:** teks medis (meski sampel); salah rute bisa menunda penanganan; label tumpang-tindih (mis. "Surgery" vs spesialisasi bedah spesifik).
15. **Kesulitan:** sedang-tinggi.
16. **Risiko teknis:** paper 2026 (CLiGNet) melaporkan bahwa banyak studi sebelumnya pada MTSamples mengalami **kebocoran data** karena SMOTE diterapkan sebelum split, dan setelah diperbaiki tugasnya jauh lebih sulit; rasio ketidakseimbangan kelas hingga ~181:1 pada 40 spesialisasi [V]. Mitigasi: split dulu, baru resampling; laporkan macro-F1 jujur.
17. **Kriteria sukses:** macro-F1 Bio_ClinicalBERT > baseline TF-IDF secara konsisten di beberapa seed.

#### A2. Skrining Pneumonia dari Rontgen Dada
1. **Judul:** Klasifikasi rontgen dada Normal vs Pneumonia.
2. **Masalah:** kekurangan radiolog di daerah.
3. **Pengguna:** (hanya) demonstrasi edukatif; bukan tenaga medis sungguhan.
4. **SDG 3:** akses diagnosis.
5. **Problem statement:** klasifikasi biner citra rontgen anak.
6. **Solusi:** fine-tune ViT/CNN pralatih.
7. **I/O:** citra JPEG → {NORMAL, PNEUMONIA} + skor.
8. **Sumber:** Kaggle [Chest X-Ray Images (Pneumonia)](https://www.kaggle.com/datasets/paultimothymooney/chest-xray-pneumonia) — 5.863 citra (5.216 train, 624 test, 16 val), CC BY 4.0, dari Kermany dkk. (*Cell*, 2018) [V]; GitHub [Sadegh-Khedry/Pneumonia-Detection-Using-CNN](https://github.com/Sadegh-Khedry/Pneumonia-Detection-Using-CNN) (MIT) [V]; HF [google/vit-base-patch16-224-in21k](https://huggingface.co/google/vit-base-patch16-224-in21k) (Apache-2.0) [V].
9. **Training:** fine-tune ViT dengan class weighting.
10. **Baseline:** CNN kecil dari nol vs ViT/ResNet pralatih.
11. **Metrik:** sensitivitas (recall Pneumonia), spesifisitas, ROC-AUC, PR-AUC.
12. **MVP:** unggah citra → prediksi + Grad-CAM.
13. **Stack:** PyTorch, transformers, Streamlit.
14. **Risiko etis: sangat tinggi.** Overclaiming diagnosis; data dari satu pusat medis di Tiongkok (pasien anak) [S] sehingga tidak representatif untuk Indonesia; false negative berbahaya.
15. **Kesulitan:** sedang.
16. **Risiko teknis:** set validasi hanya 16 gambar [V], tidak bisa dipakai untuk tuning; ~74% data latih kelas Pneumonia [V]; kemungkinan beberapa citra berasal dari pasien yang sama sehingga split per-pasien perlu dicek [B].
17. **Sukses:** sensitivitas tinggi tanpa spesifisitas runtuh, dengan disclaimer kuat.

#### A3. Klasifikasi Pernyataan Terkait Kesehatan Mental
1. **Judul:** Klasifikasi teks ke 7 kategori kondisi mental.
2–7. Teks pernyataan → {Normal, Depression, Suicidal, Anxiety, Stress, Bipolar, Personality disorder} [V].
8. **Sumber:** Kaggle [Sentiment Analysis for Mental Health](https://www.kaggle.com/datasets/suchintikasarkar/sentiment-analysis-for-mental-health) — gabungan beberapa dataset Kaggle lain (Reddit, tweet, dll.) [V]; ukuran ~53 ribu entri dilaporkan oleh paper yang memakainya [S]; lisensi [B]. HF: `distilbert/distilbert-base-uncased` [V]. GitHub: `huggingface/notebooks` (text classification) [S].
9–13. Fine-tuning DistilBERT; baseline TF-IDF + LR; metrik macro-F1 & recall kelas "Suicidal"; MVP berupa analisis teks.
14. **Risiko etis: sangat tinggi.** Data agregasi dari media sosial dengan label tidak klinis; risiko men-"diagnosis" orang; konten bunuh diri butuh protokol keselamatan. Label pada dataset sumber berbeda-beda dan provenance-nya tipis.
15–17. Teknis mudah, tetapi **tidak saya rekomendasikan** untuk MVP publik mahasiswa.

---

### SDG 4 — Pendidikan Berkualitas

#### B1. Sistem Peringatan Dini Mahasiswa Berisiko Putus Studi
*(Masuk Top 3 — detail di Bagian 6.3)*
- **Dataset:** UCI *Predict Students' Dropout and Academic Success* — 4.424 mahasiswa, 36 fitur, target 3 kelas (Dropout/Enrolled/Graduate), lisensi CC BY 4.0 [V]. Mirror Kaggle: [thedevastator/higher-education-predictors-of-student-retention](https://www.kaggle.com/datasets/thedevastator/higher-education-predictors-of-student-retention) [S].
- **HF:** [Prior-Labs/TabPFN-v2-clf](https://huggingface.co/Prior-Labs/TabPFN-v2-clf) (foundation model tabular) [V].
- **GitHub:** [priorlabs/tabpfn](https://github.com/priorlabs/tabpfn) [V].

#### B2. Penilaian Esai Otomatis (Automated Essay Scoring) sebagai Alat Umpan Balik
1. **Judul:** Pemberi skor holistik esai argumentatif (1–6) untuk latihan menulis.
2. **Masalah:** guru kekurangan waktu memberi umpan balik menulis.
3. **Pengguna:** siswa/guru (latihan, bukan nilai resmi).
4. **SDG 4:** kualitas pembelajaran menulis.
5. **Problem statement:** regresi/ordinal classification skor esai.
6. **Solusi:** fine-tune encoder (DeBERTa-v3-small).
7. **I/O:** teks esai → skor 1–6.
8. **Sumber:** Kaggle kompetisi *Learning Agency Lab – Automated Essay Scoring 2.0* (~24.000 esai, skor 1–6) [V]; GitHub [scrosseye/persuade_corpus_2.0](https://github.com/scrosseye/persuade_corpus_2.0) [S]; HF [microsoft/deberta-v3-small](https://huggingface.co/microsoft/deberta-v3-small) [B].
9. **Training:** fine-tune regresi + pembulatan dengan threshold teroptimasi.
10. **Baseline:** fitur panjang esai + Ridge regression (penting: panjang esai berkorelasi kuat dengan skor [V]).
11. **Metrik:** Quadratic Weighted Kappa (QWK), MAE.
12. **MVP:** tempel esai → skor + rubrik ringkas.
14. **Risiko:** bias terhadap gaya menulis non-native; model belajar "panjang = bagus".
15. **Kesulitan:** sedang-tinggi (esai panjang > 512 token).
16. **Risiko teknis & lisensi:** data kompetisi tunduk pada aturan kompetisi [B]; sumber berbeda menyatakan lisensi PERSUADE berbeda (CC BY 4.0 di halaman The Learning Agency vs "non-komersial" di paper lain) [V — ada konflik]. Saat kompetisi, data latih ternyata bercampur dari dua sumber berbeda dan test set privat berbeda distribusinya [S]. Bahasa Inggris, siswa AS kelas 6–12.
17. **Sukses:** QWK model > baseline panjang esai, dengan analisis error per kelompok skor.

---

### SDG 8 — Pekerjaan Layak dan Pertumbuhan Ekonomi

#### C1. Deteksi Lowongan Kerja Palsu (Employment Scam Detection)
*(Peringkat 1 — detail di Bagian 6.1)*
- **Dataset:** Kaggle [Real / Fake Job Posting Prediction](https://www.kaggle.com/datasets/shivamb/real-or-fake-fake-jobposting-prediction) — 17.880 baris, 18 kolom, 866 palsu, berasal dari EMSCAD (University of the Aegean) [V].
- **HF:** [distilbert/distilbert-base-uncased](https://huggingface.co/distilbert/distilbert-base-uncased) (Apache-2.0) [V].
- **GitHub:** [Anshupriya2694/Fake-Job-Posting-Prediction](https://github.com/Anshupriya2694/Fake-Job-Posting-Prediction) [V, lisensi B] + [huggingface/notebooks](https://github.com/huggingface/notebooks) [S].

#### C2. Klasifikasi Kategori Pekerjaan dari CV
1. **Judul:** Pemetaan CV ke kategori pekerjaan untuk membantu pencari kerja memilih bidang.
2–7. Teks CV → 24 kategori (HR, IT, Teacher, dll.) [V].
8. **Sumber:** Kaggle [Resume Dataset](https://www.kaggle.com/datasets/snehaanbhawal/resume-dataset) — 2.484 CV, 24 kategori, **hasil scraping contoh CV dari livecareer.com** [V]; lisensi [B]; HF `distilbert/distilbert-base-uncased` [V]; GitHub `huggingface/notebooks` [S].
9–11. Fine-tune DistilBERT vs TF-IDF + LR; macro-F1.
14. **Risiko etis tinggi:** domain rekrutmen rawan diskriminasi; data berupa *contoh CV* buatan situs, bukan CV pelamar sungguhan; scraping memunculkan isu hak cipta/ToS.
16. **Risiko teknis:** kategori tumpang-tindih (Finance/Accountant/Banking), sampel kecil per kelas (~100).
17. Layak sebagai latihan, kurang kuat sebagai proyek berdampak.

---

### SDG 9 — Industri, Inovasi, dan Infrastruktur

#### D1. Inspeksi Visual Cacat Produk Cor (Casting) untuk UMKM Manufaktur
*(Peringkat 2 — detail di Bagian 6.2)*
- **Dataset:** Kaggle [casting product image data for quality inspection](https://www.kaggle.com/datasets/ravirajsinh45/real-life-industrial-dataset-of-casting-product) — 7.348 citra tampak atas impeller pompa celup, 300×300 grayscale, 2 kelas (cacat/OK) [V]; disediakan oleh Pilot Technocast [S]; lisensi [B].
- **HF:** `google/vit-base-patch16-224-in21k` [V] atau `facebook/convnext-tiny-224` [S].
- **GitHub:** [huggingface/notebooks — image_classification.ipynb](https://github.com/huggingface/notebooks/blob/main/examples/image_classification.ipynb) [V].

#### D2. Deteksi Retak Permukaan Beton
1. **Judul:** Klasifikasi patch citra beton retak vs tidak retak untuk inspeksi bangunan.
2. **Masalah:** inspeksi visual manual bangunan/jembatan lambat dan subjektif; relevan di negara rawan gempa.
3. **Pengguna:** inspektur bangunan (simulasi).
4. **SDG 9:** infrastruktur tangguh.
5–7. Citra 227×227 → {Positive, Negative}.
8. **Sumber:** data asli [Mendeley: Concrete Crack Images for Classification](https://data.mendeley.com/datasets/5y9wdsg2zt/2) (DOI 10.17632/5y9wdsg2zt.2) — 40.000 citra (20 ribu/20 ribu), dari gedung kampus METU, dibuat dari 458 foto resolusi tinggi [V]; mirror Kaggle [arunrk7/surface-crack-detection](https://www.kaggle.com/datasets/arunrk7/surface-crack-detection) [S]; lisensi [B]. GitHub [codingwithim/Concrete-Crack-Image-Classification](https://github.com/codingwithim/Concrete-Crack-Image-Classification) [V, lisensi B]. HF `google/vit-base-patch16-224-in21k` [V].
9–11. Fine-tune ViT; baseline CNN kecil; metrik recall kelas retak, F1.
12. **MVP:** unggah foto dinding → *sliding window* → peta panas area retak.
14. **Risiko:** false negative pada struktur kritis; model tidak menilai *keparahan* retak.
16. **Risiko teknis utama:** (a) tugas ini **hampir jenuh**: sudah ada model publik di HF yang mengerjakan tugas sama [V], sehingga kontribusi Anda tipis; (b) 40.000 patch berasal dari 458 foto saja [V], sehingga split acak berisiko memasukkan patch dari foto yang sama ke train dan test (kebocoran). Nama file asli perlu dicek apakah bisa dikelompokkan per foto [B].
17. **Sukses:** evaluasi pada foto baru dari luar dataset (mis. foto dinding kampus sendiri).

#### D3. Predictive Maintenance Mesin Milling
1. **Judul:** Prediksi kegagalan mesin dari data sensor.
2–7. 5 fitur proses → `Machine failure` (+5 mode kegagalan).
8. **Sumber:** Kaggle [AI4I 2020 Predictive Maintenance](https://www.kaggle.com/datasets/stephanmatzka/predictive-maintenance-dataset-ai4i-2020) [S]; asli di UCI: 10.000 baris, 14 kolom, CC BY 4.0 [V]. **⚠️ Dataset ini SINTETIS** — dibuat untuk mencerminkan data industri, bukan hasil observasi mesin nyata [V]. GitHub [RahulShagri/Machine-Maintenance-Prediction-Using-Machine-Learning](https://github.com/RahulShagri/Machine-Maintenance-Prediction-Using-Machine-Learning) [V]. HF: `Prior-Labs/TabPFN-v2-clf` [V].
9–11. XGBoost vs TabPFN; metrik recall kegagalan, PR-AUC; kegagalan hanya 339 dari 10.000 (3,39%) [V].
14–16. **Masalah utama:** karena mode kegagalan dibangkitkan dengan aturan deterministik (mis. kegagalan daya jika daya < 3.500 W atau > 9.000 W [V]), model pada dasarnya "menemukan kembali" aturan generator. Skor tinggi tidak membuktikan apa pun tentang mesin nyata. Selain itu, kebutuhan "model HF" terpenuhi secara lemah (TabPFN bukan fine-tuning klasik).
17. Cocok untuk latihan, **lemah** sebagai proyek SDG.

---

### SDG 13 — Penanganan Perubahan Iklim

#### E1. Peramalan Produksi Listrik PLTS Jangka Pendek
1. **Judul:** Forecasting daya PLTS 1 hari ke depan untuk perencanaan energi bersih.
2. **Masalah:** produksi surya fluktuatif; operator butuh prakiraan untuk menyeimbangkan grid.
3. **Pengguna:** operator PLTS skala kecil/menengah.
4. **SDG 13 (dan 7):** integrasi energi terbarukan → pengurangan emisi.
5. **Problem statement:** prediksi `AC_POWER` per 15 menit untuk horizon 24 jam [B untuk interval].
6. **Solusi:** foundation model deret waktu + fine-tuning.
7. **I/O:** histori daya + iradiasi/suhu → deret prediksi + interval kuantil.
8. **Sumber:** Kaggle [Solar Power Generation Data](https://www.kaggle.com/datasets/anikannal/solar-power-generation-data) — dua PLTS di India selama **34 hari**, data inverter + sensor cuaca [V]; lisensi [B]. GitHub [amazon-science/chronos-forecasting](https://github.com/amazon-science/chronos-forecasting) (Apache-2.0; kode fine-tuning ditambahkan Mei 2024) [V]. HF [amazon/chronos-bolt-small](https://huggingface.co/amazon/chronos-bolt-small) (48 juta parameter, Apache-2.0) [V].
9. **Training:** zero-shot Chronos-Bolt → fine-tuning via AutoGluon (`fine_tune=True`) [V]; bandingkan dengan LightGBM berbasis fitur cuaca.
10. **Baseline wajib:** *naive seasonal* (nilai di jam yang sama kemarin).
11. **Metrik:** MAE, RMSE, MASE; hanya jam siang atau seluruh hari harus didefinisikan.
12. **MVP:** dashboard pilih inverter → grafik prakiraan vs aktual.
14. **Risiko etis:** rendah.
16. **Risiko teknis:** **34 hari terlalu pendek** untuk melihat musim; split kronologis menyisakan test hanya ~1 minggu; fitur iradiasi saat itu adalah "kebocoran" jika dipakai untuk prakiraan masa depan (di dunia nyata yang tersedia hanya prakiraan cuaca).
17. **Sukses:** model fine-tuned mengalahkan naive seasonal secara konsisten pada beberapa *rolling origin*.

#### E2. Klasifikasi Sikap Publik terhadap Perubahan Iklim di Media Sosial
1. **Judul:** Pemantau stance publik (pro/anti/netral/berita) terhadap isu iklim.
2–7. Teks tweet → stance.
8. **Sumber:** Kaggle [Twitter Climate Change Sentiment Dataset](https://www.kaggle.com/datasets/edqian/twitter-climate-change-sentiment-dataset) — tweet berlabel periode 27 April 2015–21 Februari 2018 [V]; jumlah (~44 ribu) dan skema label 4 kelas [B]; lisensi [B]. GitHub [JoeBrowz/climate-prop](https://github.com/JoeBrowz/climate-prop) [V]. HF [climatebert/distilroberta-base-climate-f](https://huggingface.co/climatebert/distilroberta-base-climate-f) (Apache-2.0, DistilRoBERTa yang dilatih lanjut pada teks iklim) [V].
9–11. Fine-tune ClimateBERT vs DistilRoBERTa biasa vs TF-IDF; macro-F1. **Eksperimen ablation menarik:** apakah pralatih domain iklim membantu?
14. **Risiko:** pelabelan stance politis; ToS X/Twitter soal redistribusi teks tweet; bahasa Inggris.
16. **Risiko teknis:** data 2015–2018 sudah usang; ClimateBERT dilatih pada paragraf laporan/berita, bukan tweet [V — model card menyebut model turunannya mungkin kurang baik untuk kalimat pendek].
17. **Sukses:** peningkatan macro-F1 yang konsisten dari pralatih domain.

#### E3. Klasifikasi Sampah Rumah Tangga untuk Daur Ulang
1. **Judul:** Kamera pemilah sampah 12 kategori.
2–7. Foto sampah → {paper, cardboard, biological, metal, plastic, green-glass, brown-glass, white-glass, clothes, shoes, batteries, trash} [V].
8. **Sumber:** Kaggle [Garbage Classification (12 classes)](https://www.kaggle.com/datasets/mostafaabla/garbage-classification) — 15.150 citra [V]; versi yang sudah dikoreksi duplikat & labelnya: [huberthamelin/garbage-classification-labels-corrections](https://www.kaggle.com/datasets/huberthamelin/garbage-classification-labels-corrections) [V]; banyak citra berasal dari web [S]; lisensi [B]. GitHub `huggingface/notebooks` image_classification [V]. HF `facebook/convnext-tiny-224` [S].
9–11. Fine-tune ConvNeXt-Tiny; macro-F1, confusion matrix.
14. **Risiko:** rendah.
16. **Risiko teknis:** citra web dengan latar bersih → performa turun drastis pada foto sampah nyata (*domain gap*); duplikat lintas split.
17. **Catatan SDG:** kaitan ke SDG 13 **tidak langsung** (lebih tepat SDG 11/12). Jika dosen ketat pada 5 SDG, argumentasinya harus lewat pengurangan emisi metana TPA — dan itu klaim yang lemah untuk sebuah classifier.

---

## 4. Tabel Verifikasi Sumber

### 4.1 Dataset Kaggle

| ID | Dataset & tautan | Asal data | Ukuran | Nyata/Sintetis | Lisensi | Catatan kritis |
|---|---|---|---|---|---|---|
| A1 | [Medical Transcriptions](https://www.kaggle.com/datasets/tboyle10/medicaltranscriptions) | scraping mtsamples.com | 4.999 × 6 [V] | Contoh transkripsi (semi-nyata) | CC0 [S] | Ketidakseimbangan 181:1; kebocoran SMOTE di studi lama [V] |
| A2 | [Chest X-Ray Pneumonia](https://www.kaggle.com/datasets/paultimothymooney/chest-xray-pneumonia) | Kermany dkk., *Cell* 2018 | 5.863 citra [V] | Nyata | CC BY 4.0 [V] | Val = 16 citra [V] |
| A3 | [Sentiment Analysis for Mental Health](https://www.kaggle.com/datasets/suchintikasarkar/sentiment-analysis-for-mental-health) | Gabungan dataset Kaggle lain [V] | ~53 rb [S] | Campuran/agregasi | [B] | Provenance tipis, sangat sensitif |
| B1 | [Higher Education Predictors…](https://www.kaggle.com/datasets/thedevastator/higher-education-predictors-of-student-retention) (mirror UCI #697) | Politeknik Portalegre, Portugal [V] | 4.424 × 36 [V] | Nyata (dianonimkan) | CC BY 4.0 (UCI) [V] | Mirror Kaggle bisa beda kolom [B] |
| B2 | AES 2.0 (kompetisi Kaggle) | PERSUADE + data baru [S] | ~24 rb esai [V] | Nyata | Aturan kompetisi [B]; konflik info lisensi [V] | Pergeseran distribusi train/test [S] |
| C1 | [Real / Fake Job Posting](https://www.kaggle.com/datasets/shivamb/real-or-fake-fake-jobposting-prediction) | EMSCAD, Univ. of the Aegean [V] | 17.880 × 18; 866 palsu [V] | Nyata (iklan 2012–2014) [V] | [B] | Iklan berulang → bias [S] |
| C2 | [Resume Dataset](https://www.kaggle.com/datasets/snehaanbhawal/resume-dataset) | scraping livecareer.com [V] | 2.484; 24 kelas [V] | Contoh CV, bukan pelamar riil | [B] | ToS scraping, bias rekrutmen |
| D1 | [Casting product image data](https://www.kaggle.com/datasets/ravirajsinh45/real-life-industrial-dataset-of-casting-product) | Pilot Technocast [S] | 7.348 citra 300×300 [V] | Nyata, **sebagian hasil augmentasi** [S] | [B] | Augmentasi → risiko kebocoran |
| D2 | [Surface Crack Detection](https://www.kaggle.com/datasets/arunrk7/surface-crack-detection) (mirror Mendeley) | METU [V] | 40.000 patch [V] | Nyata | Cek Mendeley [B] | 458 foto induk → kebocoran patch |
| D3 | [AI4I 2020](https://www.kaggle.com/datasets/stephanmatzka/predictive-maintenance-dataset-ai4i-2020) | Matzka 2020 [V] | 10.000 × 14 [V] | **SINTETIS** [V] | CC BY 4.0 (UCI) [V] | Label dari aturan generator |
| E1 | [Solar Power Generation Data](https://www.kaggle.com/datasets/anikannal/solar-power-generation-data) | 2 PLTS di India [V] | 34 hari [V] | Nyata | [B] | Terlalu pendek untuk musiman |
| E2 | [Twitter Climate Change Sentiment](https://www.kaggle.com/datasets/edqian/twitter-climate-change-sentiment-dataset) | Tweet 2015–2018 [V] | ~44 rb [B] | Nyata | [B] | ToS Twitter, usang |
| E3 | [Garbage Classification 12 kelas](https://www.kaggle.com/datasets/mostafaabla/garbage-classification) | Banyak dari web [S] | 15.150 [V] | Nyata tapi "bersih" | [B] | Duplikat & label salah (ada versi koreksi) [V] |

### 4.2 Repositori GitHub

| ID | Repositori | Isi | Lisensi | Kelayakan untuk mahasiswa [E] |
|---|---|---|---|---|
| A1 | [Jessicak016/medical_transcription_classification](https://github.com/Jessicak016/medical_transcription_classification) | ML klasik + Keras [V] | [B] | Referensi preprocessing saja |
| A2 | [Sadegh-Khedry/Pneumonia-Detection-Using-CNN](https://github.com/Sadegh-Khedry/Pneumonia-Detection-Using-CNN) | Training + evaluasi CNN [V] | MIT [V] | Baik untuk struktur proyek |
| B1/D3 | [priorlabs/tabpfn](https://github.com/priorlabs/tabpfn) | Library resmi TabPFN [V] | Prior Labs License [S] | Mudah dipakai (API mirip scikit-learn) |
| B2 | [scrosseye/persuade_corpus_2.0](https://github.com/scrosseye/persuade_corpus_2.0) | Korpus esai [S] | [B] | Data, bukan kode |
| C1 | [Anshupriya2694/Fake-Job-Posting-Prediction](https://github.com/Anshupriya2694/Fake-Job-Posting-Prediction) | EDA + ML klasik pada dataset yang sama [V] | [B] | Bagus untuk EDA & baseline |
| Semua NLP | [huggingface/notebooks](https://github.com/huggingface/notebooks) — `examples/text_classification.ipynb` | Notebook fine-tuning resmi | [B] (umumnya Apache-2.0) | Sangat baik, terawat |
| D1/D2/E3 | [huggingface/notebooks — image_classification.ipynb](https://github.com/huggingface/notebooks/blob/main/examples/image_classification.ipynb) | Fine-tune model visi apa pun dengan ImageFolder [V] | [B] | Sangat baik |
| D2 | [codingwithim/Concrete-Crack-Image-Classification](https://github.com/codingwithim/Concrete-Crack-Image-Classification) | Transfer learning TensorFlow [V] | [B] | Cukup |
| D3 | [RahulShagri/Machine-Maintenance-Prediction…](https://github.com/RahulShagri/Machine-Maintenance-Prediction-Using-Machine-Learning) | DT & RF [V] | [B] | Sederhana |
| E1 | [amazon-science/chronos-forecasting](https://github.com/amazon-science/chronos-forecasting) | Inferensi + pretraining + fine-tuning [V] | Apache-2.0 [V] | Sedang; lebih mudah via AutoGluon |
| E2 | [JoeBrowz/climate-prop](https://github.com/JoeBrowz/climate-prop) | Klasifikasi tweet iklim [V] | [B] | Referensi pipeline data |

### 4.3 Model Hugging Face

| ID | Model | Arsitektur & tugas | Lisensi | Bisa di-fine-tune pada dataset? | Hardware [E kecuali disebut] |
|---|---|---|---|---|---|
| A1 | [emilyalsentzer/Bio_ClinicalBERT](https://huggingface.co/emilyalsentzer/Bio_ClinicalBERT) | BERT klinis | [B] | Ya (tambah head klasifikasi) | T4, max_len 512 → batch kecil |
| A2/D1/D2 | [google/vit-base-patch16-224-in21k](https://huggingface.co/google/vit-base-patch16-224-in21k) | ViT-Base, pralatih ImageNet-21k (14 juta citra, 21.843 kelas), **tanpa head** [V] | Apache-2.0 [V] | Ya, head baru dilatih — memang dirancang untuk fine-tuning | T4 cukup; contoh publik: 3 epoch ±10 menit di RTX 3060 untuk data casting [V] |
| B1/D3 | [Prior-Labs/TabPFN-v2-clf](https://huggingface.co/Prior-Labs/TabPFN-v2-clf) | Transformer foundation model tabular; prediksi lewat *in-context learning* [V] | Prior Labs License (Apache 2.0 + atribusi) [V]; versi kartu lama menyebut lisensi ganda non-komersial [V — **ada inkonsistensi**, cek terbaru] | Tidak perlu training per tugas [V]; fine-tuning tersedia di versi library terbaru [B] | RAM 16 GB+, CPU, GPU opsional [V] |
| B2 | [microsoft/deberta-v3-small](https://huggingface.co/microsoft/deberta-v3-small) | DeBERTa-v3 | [B] | Ya | T4, esai panjang perlu truncation |
| C1/C2/A3 | [distilbert/distilbert-base-uncased](https://huggingface.co/distilbert/distilbert-base-uncased) | DistilBERT, Inggris | Apache-2.0 [V] | Ya, standar untuk klasifikasi teks | T4: ±15–40 menit/run [E] |
| E1 | [amazon/chronos-bolt-small](https://huggingface.co/amazon/chronos-bolt-small) | T5-efficient-small, 48 juta param, forecasting kuantil [V] | Apache-2.0 [V] | Ya, via AutoGluon atau repo resmi [V] | CPU bisa, GPU lebih cepat [V] |
| E2 | [climatebert/distilroberta-base-climate-f](https://huggingface.co/climatebert/distilroberta-base-climate-f) | DistilRoBERTa + pralatih lanjut teks iklim [V] | Apache-2.0 [V] | Ya (model ini fill-mask; head klasifikasi ditambahkan) | T4 |
| E3 | [facebook/convnext-tiny-224](https://huggingface.co/facebook/convnext-tiny-224) | ConvNeXt-Tiny | [B] | Ya; dipakai sebagai contoh di notebook resmi HF [V] | T4 |

---

## 5. Skor Berbobot & Ranking

**Bobot:** Kelayakan semester 3 (20%), Kualitas dataset (20%), Kecocokan model HF & training (15%), Dampak & relevansi SDG (15%), Kelayakan MVP (15%), Validitas evaluasi (10%), Etika & deployment (5%).
**Semua skor 1–5 adalah penilaian saya [E]**, berdasarkan fakta yang diverifikasi di Bagian 4.

| ID | Proyek | Kelayakan (20) | Dataset (20) | HF & Training (15) | Dampak SDG (15) | MVP (15) | Evaluasi (10) | Etika (5) | **Total** |
|---|---|---|---|---|---|---|---|---|---|
| **C1** | Lowongan Palsu | 5 | 4 | 5 | 4 | 5 | 4 | 4 | **4,50** |
| **D1** | Cacat Casting | 5 | 4 | 5 | 4 | 5 | 3 | 5 | **4,45** |
| **B1** | Early Warning Dropout | 5 | 5 | 3 | 4 | 5 | 4 | 2 | **4,30** |
| **D2** | Retak Beton | 5 | 4 | 5 | 3 | 5 | 2 | 5 | **4,20** |
| **E3** | Klasifikasi Sampah | 5 | 3 | 5 | 3 | 5 | 3 | 5 | **4,10** |
| E1 | Forecasting PLTS | 3 | 3 | 4 | 4 | 4 | 4 | 5 | 3,65 |
| A1 | Spesialisasi Medis | 4 | 3 | 4 | 3 | 4 | 4 | 3 | 3,60 |
| A2 | Pneumonia X-Ray | 4 | 3 | 5 | 4 | 4 | 2 | 1 | 3,60 |
| B2 | Esai Otomatis | 3 | 3 | 4 | 4 | 4 | 4 | 3 | 3,55 |
| E2 | Stance Iklim | 4 | 3 | 4 | 3 | 4 | 3 | 3 | 3,50 |
| D3 | Predictive Maint. | 5 | 2 | 2 | 3 | 5 | 3 | 5 | 3,45 |
| A3 | Kesehatan Mental | 4 | 2 | 5 | 4 | 4 | 2 | 1 | 3,40 |
| C2 | Klasifikasi CV | 4 | 2 | 5 | 3 | 4 | 3 | 1 | 3,35 |

*Rumus:* Total = 0,20·K + 0,20·D + 0,15·H + 0,15·S + 0,15·M + 0,10·E + 0,05·Et.

### Penjelasan ranking (prosa)

**Kenapa C1 di atas D1, padahal keduanya sama-sama mudah?** Selisihnya ada di *validitas evaluasi*. Dataset casting sudah hampir "selesai": model publik di Hugging Face melaporkan akurasi ~99,6% [V], dan dataset ini mengandung citra hasil augmentasi [S], sehingga skor tinggi bisa saja berasal dari kebocoran. Pada C1, ketidakseimbangan kelas yang ekstrem justru membuat evaluasi lebih bermakna dan lebih banyak yang bisa dipelajari dari analisis error.

**Kenapa B1 (dropout) tidak di posisi 1, padahal datanya paling bersih?** Dua alasan: (1) model HF-nya (TabPFN) bekerja lewat *in-context learning* tanpa pembaruan bobot, sehingga syarat "training sungguhan" harus dipenuhi oleh model lain (XGBoost) — kecocokan HF-nya lebih lemah; (2) skor etika rendah karena memprediksi nasib mahasiswa memakai fitur demografis/sosio-ekonomi rawan diskriminasi.

**Kenapa proyek medis (A2, A3) rendah?** Bukan karena teknisnya sulit — justru mudah. Masalahnya, prototipe yang tampak "mendiagnosis" penyakit atau kondisi mental adalah bentuk *overclaiming* yang berbahaya, dan kualitas evaluasi A2 dibatasi set validasi 16 citra.

**Kenapa D3 (predictive maintenance) rendah meski populer?** Datanya sintetis. Model hanya mempelajari aturan yang dipakai generator data, bukan perilaku mesin sungguhan.

**Kenapa E1 (PLTS) tidak masuk 5 besar padahal dampaknya bagus?** 34 hari data terlalu pendek untuk evaluasi deret waktu yang meyakinkan, dan fine-tuning model forecasting lebih menantang untuk semester 3. Ini kandidat kuat jika tim menemukan data PLTS yang lebih panjang.

---

## 6. Deep Dive Tiga Proyek Teratas

### 6.1 [Peringkat 1] Deteksi Lowongan Kerja Palsu — SDG 8

#### a. Formulasi masalah
- **Problem statement formal:** Diberikan sebuah iklan lowongan kerja berbahasa Inggris *x* (teks judul, profil perusahaan, deskripsi, persyaratan, benefit, serta metadata), estimasi probabilitas *P(palsu | x)* dan kategorikan iklan ke dalam {Aman, Perlu Dicek, Mencurigakan} berdasarkan ambang yang dipilih dari validation set.
- **Jenis tugas:** klasifikasi teks biner dengan kelas positif minoritas (~4,8%).
- **Pengguna & alur keputusan:** pencari kerja (mahasiswa tingkat akhir, fresh graduate) yang ragu terhadap sebuah lowongan; atau moderator portal lowongan yang memprioritaskan iklan untuk ditinjau manual. Model **membantu menentukan prioritas pengecekan**, bukan memutuskan.
- **Yang bisa disimpulkan model:** "iklan ini memiliki pola tekstual yang mirip dengan iklan palsu di EMSCAD."
- **Yang TIDAK bisa disimpulkan:** bahwa perusahaan itu pasti penipu; bahwa iklan berbahasa Indonesia aman/tidak aman; validitas legal perusahaan.

#### b. Data & kompatibilitas model
- **Dataset:** <https://www.kaggle.com/datasets/shivamb/real-or-fake-fake-jobposting-prediction> — 17.880 baris, 18 kolom [V]. Kolom yang terverifikasi antara lain `job_id`, `title`, `location`, `department`, `has_company_logo`, `has_questions`, `industry`, dan target `fraudulent` (0 = asli, 1 = palsu) [V]. Kolom lain (`salary_range`, `company_profile`, `description`, `requirements`, `benefits`, `telecommuting`, `employment_type`, `required_experience`, `required_education`, `function`) berdasarkan pengetahuan saya [B — cek `df.columns`].
- **Asal data:** Employment Scam Aegean Dataset (EMSCAD), Laboratory of Information & Communication Systems Security, University of the Aegean [V]; dipublikasikan bersama paper Vidros dkk. (2017) [V]. Iklan dipublikasikan 2012–2014 [V].
- **GitHub:** <https://github.com/Anshupriya2694/Fake-Job-Posting-Prediction> (EDA, rasio palsu per lokasi, baseline ML) [V] dan <https://github.com/huggingface/notebooks> (`examples/text_classification.ipynb`) untuk pola fine-tuning.
- **HF:** <https://huggingface.co/distilbert/distilbert-base-uncased> — Apache-2.0 [V]; kartu model mencatat bahwa bias model guru (BERT) ikut terwarisi ke semua versi fine-tuned [V].
- **Cara ketiganya terhubung:** kolom-kolom teks digabung menjadi satu string (mis. `[TITLE] ... [COMPANY] ... [DESC] ... [REQ] ...`) → tokenizer DistilBERT (maks 512 token) → `AutoModelForSequenceClassification` dengan 2 label → dilatih pada label `fraudulent`. Repo GitHub dipakai sebagai acuan EDA dan baseline; notebook HF sebagai acuan loop training dengan `Trainer`.
- **Transformasi yang diperlukan:**
  1. Isi nilai kosong dengan string penanda (mis. `"[NONE]"`) — kekosongan itu sendiri informatif.
  2. **Deduplikasi** iklan yang identik/hampir identik sebelum split (sumber sekunder menyebut bias akibat iklan berulang [S]).
  3. Bersihkan HTML/URL; pertahankan pola seperti nomor telepon/email sebagai token khusus.
- **Checklist verifikasi sebelum implementasi:**
  - [ ] Baca tab *License* di halaman Kaggle dan situs EMSCAD; catat di laporan.
  - [ ] Hitung ulang jumlah baris, kolom, dan proporsi kelas.
  - [ ] Hitung jumlah duplikat persis dan near-duplicate (mis. kemiripan TF-IDF > 0,95).
  - [ ] Cek distribusi negara pada kolom `location`.
  - [ ] Ukur panjang token gabungan; berapa persen yang terpotong pada 512 token?
  - [ ] Jalankan baseline "metadata saja" (logo, questions) untuk mengukur seberapa kuat shortcut.

#### c. Desain eksperimen
- **Split:** stratified 70/15/15 **setelah deduplikasi**; jika memungkinkan, *group split* berdasarkan nama perusahaan/judul agar iklan dari pemasang yang sama tidak bocor antar-split.
- **Model yang dibandingkan:**
  - **B0 (sanity check):** majority class → menunjukkan akurasi ~95% yang tidak berarti.
  - **B1 (metadata):** Logistic Regression pada fitur biner/kategorikal saja.
  - **B2 (baseline utama):** TF-IDF (unigram+bigram) + Logistic Regression dengan `class_weight="balanced"`.
  - **M1 (model utama):** DistilBERT fine-tuned, *weighted cross-entropy*.
  - **M2 (ablation):** DistilBERT dengan teks saja vs teks + metadata yang ditulis sebagai teks.
- **Konfigurasi awal [E]:** lr 2e-5–5e-5, batch 16, 2–4 epoch, max_len 256 vs 512 (ablation), weight decay 0,01, early stopping berbasis PR-AUC validasi, 3 seed berbeda.
- **Metrik:** precision, recall, F1 kelas palsu; **PR-AUC** (lebih informatif dari ROC-AUC untuk data tidak seimbang); confusion matrix; recall pada precision tetap (mis. recall@precision≥0,8).
- **Pemilihan ambang:** tentukan dari validation set berdasarkan biaya — dalam konteks pencari kerja, false negative (iklan palsu lolos) lebih mahal daripada false positive (iklan asli diberi peringatan "perlu dicek").
- **Analisis error:** baca manual ≥50 false negative dan ≥50 false positive; kelompokkan polanya (iklan sangat pendek, industri tertentu, iklan tanpa profil perusahaan).
- **Hipotesis yang diuji (bukan angka yang dijanjikan):**
  - H1: DistilBERT meningkatkan PR-AUC dibanding TF-IDF + LR.
  - H2: sebagian besar sinyal berasal dari metadata/kekosongan kolom (shortcut), bukan isi teks.
  - H3: performa turun pada iklan dengan struktur berbeda (uji pada sampel lowongan 2026).
- **Sumber bias & kegagalan yang diantisipasi:** dominasi lokasi AS; bahasa Inggris; pola penipuan 2012–2014 berbeda dengan modus saat ini (mis. via WhatsApp/Telegram, permintaan biaya administrasi — ciri yang ditekankan Kemnaker [V]).

#### d. Arsitektur MVP
```
Pengguna menempel teks lowongan (atau mengisi form: judul, perusahaan, deskripsi, persyaratan)
   → Preprocessing (sama persis dengan training; modul bersama)
   → DistilBERT fine-tuned (CPU, ONNX/opsional)
   → Probabilitas palsu + kategori (Aman / Perlu Dicek / Mencurigakan)
   → Penjelasan: token berpengaruh (mis. Integrated Gradients / SHAP teks) + checklist red-flag manual
   → Output: skor, sorotan teks, disclaimer, tautan saluran pengaduan resmi
```

#### e. Rencana implementasi per fase
| Fase | Aktivitas | Blocker potensial |
|---|---|---|
| 1. Validasi masalah | Kumpulkan data pendukung Indonesia (GASA, Kemnaker), wawancara 5–10 mahasiswa | Sulit mendapat data lokal kuantitatif |
| 2. EDA | Proporsi kelas, duplikat, panjang teks, missing value | Kolom berbeda dari dokumentasi |
| 3. Baseline | B0–B2 di scikit-learn | — |
| 4. Fine-tuning | DistilBERT di Colab, simpan checkpoint ke Drive | Sesi Colab terputus → simpan per epoch |
| 5. Evaluasi | PR-AUC, ambang, analisis error, uji shift | Butuh sampel lowongan 2026 |
| 6. Integrasi | Streamlit memuat model dari HF Hub/folder | Ukuran model ±255 MB [E] di cloud gratis |
| 7. Testing & dokumentasi | Unit test preprocessing, model card | — |
| 8. Demo | Skenario demo, video | — |

---

### 6.2 [Peringkat 2] Inspeksi Visual Cacat Produk Cor — SDG 9

#### a. Formulasi masalah
- **Problem statement:** Diberikan citra tampak atas sebuah impeller pompa celup hasil pengecoran, klasifikasikan sebagai `ok` atau `defective`, dan tampilkan area yang memengaruhi keputusan.
- **Jenis tugas:** klasifikasi citra biner (+ penjelasan visual).
- **Pengguna:** operator QC di lini produksi (simulasi UMKM pengecoran logam).
- **Alur keputusan:** produk yang diprediksi cacat dipisahkan untuk pengecekan manual; model **tidak** menggantikan inspektur.
- **Batas kesimpulan:** model hanya mengenali jenis cacat permukaan yang ada di dataset, pada satu jenis produk, dengan kondisi kamera dan pencahayaan yang sama.

#### b. Data & kompatibilitas
- **Dataset:** <https://www.kaggle.com/datasets/ravirajsinh45/real-life-industrial-dataset-of-casting-product> — 7.348 citra 300×300 piksel tampak atas impeller, 2 kelas [V]; sebuah studi membagi 6.633 citra untuk train/val dan 715 untuk test [V]; dataset dilaporkan berisi citra grayscale **yang sudah diaugmentasi** [S]; label folder `def_front` dan `ok_front` [S]. Kartu model HF lain menyebut ~57% citra cacat [S]. Lisensi [B].
- **GitHub:** <https://github.com/huggingface/notebooks/blob/main/examples/image_classification.ipynb> — fine-tuning model visi apa pun pada dataset kustom via `ImageFolder` [V].
- **HF:** <https://huggingface.co/google/vit-base-patch16-224-in21k> — pralatih ImageNet-21k, head sudah dinolkan sehingga **memang harus** dilatih head baru [V]; alternatif ringan `facebook/convnext-tiny-224`.
- **Cara terhubung:** folder citra Kaggle → `datasets.load_dataset("imagefolder")` → konversi grayscale ke 3 kanal, resize 224×224 → `AutoImageProcessor` → `AutoModelForImageClassification` dengan 2 label → `Trainer`.
- **Checklist verifikasi:**
  - [ ] Cek isi zip: apakah ada folder 512×512 non-augmentasi selain folder 300×300? [B] Jika ada, **gunakan sebagai test set yang jujur**.
  - [ ] Cek *near-duplicate* lintas train/test dengan perceptual hash (pHash).
  - [ ] Cek lisensi Kaggle dan izin dari pemilik data (data perusahaan).
  - [ ] Hitung distribusi kelas per split.

#### c. Desain eksperimen
- **Baseline:** (1) CNN kecil dari nol; (2) Logistic Regression pada fitur HOG — keduanya menunjukkan seberapa "mudah" tugasnya.
- **Model utama:** ViT-Base fine-tuned; **ablation:** ConvNeXt-Tiny (lebih ringan untuk CPU), *linear probing* (backbone dibekukan) vs full fine-tuning.
- **Split:** gunakan split bawaan, lalu **uji ulang dengan split yang sudah dibersihkan dari near-duplicate**. Laporkan keduanya — selisihnya adalah temuan penting.
- **Metrik:** recall kelas `defective` (cacat lolos = mahal), precision, F1, confusion matrix, PR-AUC; kalibrasi probabilitas (reliability diagram).
- **Uji robustness:** variasi kecerahan, blur, rotasi, sedikit noise — simulasi kondisi kamera berbeda.
- **Penjelasan:** Grad-CAM (CNN) atau attention rollout (ViT); cek apakah area yang disorot memang permukaan cacat, bukan latar.
- **Hipotesis:** H1 — skor pada split asli lebih tinggi daripada split hasil deduplikasi (indikasi kebocoran). H2 — ConvNeXt-Tiny setara ViT-Base dengan inferensi lebih cepat di CPU.

#### d. Arsitektur MVP
```
Unggah foto / ambil dari webcam
 → Preprocessing (grayscale→RGB, resize 224, normalisasi sama dengan training)
 → Model fine-tuned → probabilitas cacat
 → Grad-CAM overlay
 → Keputusan dengan ambang yang bisa diatur operator + log hasil (CSV)
```

#### e. Catatan jujur
Proyek ini paling "aman" untuk lulus, tetapi juga paling berisiko dinilai **kurang orisinal** karena tugasnya sudah banyak dikerjakan. Nilai tambahnya harus datang dari evaluasi kebocoran, robustness, dan kalibrasi — bukan dari angka akurasi.

---

### 6.3 [Peringkat 3] Sistem Peringatan Dini Risiko Putus Studi — SDG 4

#### a. Formulasi masalah
- **Problem statement:** Menggunakan informasi saat pendaftaran dan hasil akademik **semester 1**, prediksi apakah mahasiswa akan berakhir *Dropout*, *Enrolled*, atau *Graduate*, untuk memprioritaskan pendampingan akademik.
- **Jenis tugas:** klasifikasi tabular multikelas tidak seimbang.
- **Pengguna:** dosen pembimbing akademik/unit konseling.
- **Batas kesimpulan:** model menemukan **korelasi** pada satu institusi di Portugal [V]; bukan sebab-akibat, bukan alat sanksi, dan tidak bisa langsung dipakai di kampus Indonesia.

#### b. Data & kompatibilitas
- **Data asli:** UCI #697 — 4.424 instans, 36 fitur, CC BY 4.0, mahasiswa angkatan 2008/2009 dst. dari berbagai prodi [V]; DOI Zenodo 10.5281/zenodo.5777339 [V]; paper Realinho dkk., *Data* 7(11):146, 2022 [V]. Distribusi kelas pada salah satu studi: Dropout 1.421 (32,12%) [V].
- **Kaggle:** <https://www.kaggle.com/datasets/thedevastator/higher-education-predictors-of-student-retention> [S] (verifikasi bahwa isinya identik dengan UCI).
- **GitHub:** <https://github.com/priorlabs/tabpfn> [V].
- **HF:** <https://huggingface.co/Prior-Labs/TabPFN-v2-clf> — tidak memerlukan training per tugas [V]; membutuhkan RAM 16 GB+, GPU opsional [V].
- **Cara terhubung & catatan kepatuhan:** XGBoost/LightGBM **dilatih** sebagai model utama (memenuhi syarat training); TabPFN dipakai sebagai model foundation pembanding. Karena TabPFN tidak memperbarui bobot secara default, **tim harus menjelaskan ini kepada dosen** dan sebaiknya menambahkan eksperimen fine-tuning TabPFN jika versi library mendukung [B].
- **Pencegahan kebocoran (paling penting):** fitur nilai **semester 2** sangat dekat dengan hasil akhir. Untuk skenario "peringatan dini", buat dua setting: (S1) hanya data saat pendaftaran; (S2) pendaftaran + semester 1. Jangan pakai semester 2.

#### c. Desain eksperimen
- **Baseline:** majority class; Logistic Regression multinomial.
- **Model:** XGBoost (tuning dengan Optuna/RandomizedSearch + stratified 5-fold CV); TabPFN v2.
- **Metrik:** macro-F1, recall kelas Dropout, balanced accuracy, PR-AUC per kelas (one-vs-rest).
- **Fairness:** bandingkan recall & false positive rate antar kelompok (jenis kelamin, penerima beasiswa, status debitur) [E — fitur ini ada di dataset menurut dokumentasi sekunder [S]].
- **Interpretasi:** SHAP global & lokal — hati-hati: fitur seperti "uang kuliah tidak lunas" bisa menjadi proksi kondisi ekonomi.
- **Hipotesis:** H1 — TabPFN menyamai XGBoost tanpa tuning; H2 — menghapus fitur demografis hanya sedikit menurunkan macro-F1 (yang berarti fitur sensitif bisa dibuang).

#### d. Arsitektur MVP
```
Form input (atau unggah CSV angkatan) → validasi skema → model → skor risiko 3 kelas
 → SHAP waterfall per mahasiswa → daftar prioritas pendampingan (bukan label "akan DO")
```

#### e. Risiko etis spesifik
Label "berisiko DO" bisa menjadi *self-fulfilling prophecy* dan stigma. Output harus berbahasa suportif ("butuh pendampingan"), akses dibatasi untuk pembimbing, dan keputusan tetap manusia. Jika suatu saat memakai data kampus sungguhan, tunduk pada UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.

---

## 7. Rekomendasi & Justifikasi

**Proyek yang direkomendasikan: Deteksi Lowongan Kerja Palsu (C1, SDG 8).**

| Kriteria | Mengapa C1 unggul |
|---|---|
| Dampak | Masalah sehari-hari mahasiswa & fresh graduate di Indonesia; ada data pendukung (GASA 2025, imbauan Kemnaker) [V]. |
| Pembelajaran teknis | Mencakup NLP klasik (TF-IDF), transformer fine-tuning, data tidak seimbang, pemilihan ambang, explainability, dan deployment. |
| Kelayakan | Data tabular-teks satu file CSV, ±18 ribu baris; fine-tuning DistilBERT muat di Colab gratis. |
| Kejujuran ilmiah | Ada ruang eksperimen nyata: shortcut metadata, deduplikasi, distribution shift. |
| Kontribusi AI terukur | Bisa dibuktikan dengan perbandingan B0 → B2 → M1 pada PR-AUC & recall. |

**Kelemahan yang harus diakui secara terbuka di laporan:**
1. Data berbahasa Inggris, 2012–2014, mayoritas AS.
2. Modus penipuan di Indonesia sekarang banyak lewat media sosial/pesan instan dan permintaan biaya [V], yang mungkin tidak terwakili di EMSCAD.
3. Lisensi dataset Kaggle belum terverifikasi [B].

**Opsi pengembangan (bukan untuk MVP pertama):** tambahkan model multilingual (mis. `distilbert-base-multilingual-cased` atau IndoBERT [B]) dan evaluasi kualitatif pada contoh lowongan berbahasa Indonesia. Jangan mengklaim model bekerja untuk bahasa Indonesia tanpa data uji berlabel.

---

## 8. Arsitektur & Pipeline Training

### 8.1 Pemisahan pipeline training dan aplikasi

```mermaid
flowchart LR
  subgraph TRAINING["Pipeline Training (Colab/Kaggle Notebook)"]
    A[CSV Kaggle] --> B[EDA & deduplikasi]
    B --> C[Split stratified/group 70/15/15]
    C --> D1[Baseline TF-IDF + LR]
    C --> D2[Fine-tune DistilBERT]
    D1 --> E[Evaluasi: PR-AUC, F1, recall]
    D2 --> E
    E --> F[Pilih ambang dari validation]
    F --> G[Simpan model + tokenizer + config ambang + model card]
  end
  subgraph APP["Aplikasi MVP (Streamlit, CPU)"]
    H[Input teks lowongan] --> I[Preprocessing bersama]
    I --> J[Muat model dari HF Hub / folder]
    J --> K[Probabilitas + kategori]
    K --> L[Penjelasan token + checklist red flag]
    L --> M[Output + disclaimer]
  end
  G -. artefak versi tetap .-> J
```

### 8.2 Struktur repositori yang disarankan [E]
```
fake-job-detector/
├── data/                 # tidak di-commit (gitignore); instruksi unduh di README
├── notebooks/
│   ├── 01_eda.ipynb
│   ├── 02_baseline.ipynb
│   └── 03_finetune_distilbert.ipynb
├── src/
│   ├── preprocess.py     # DIPAKAI BERSAMA oleh training & app (hindari training-serving skew)
│   ├── train_baseline.py
│   ├── evaluate.py
│   └── explain.py
├── app/streamlit_app.py
├── models/               # atau push ke Hugging Face Hub
├── reports/              # grafik, tabel metrik, model card
├── tests/test_preprocess.py
└── README.md
```

### 8.3 Prinsip penting
- **Satu fungsi preprocessing** untuk training dan inferensi.
- **Seed tetap** dan catat versi library (`requirements.txt`).
- Simpan **ambang keputusan** sebagai artefak, bukan hard-code 0,5.
- Model card (Mitchell dkk., 2019) berisi data, metrik, batasan, dan penggunaan yang tidak disarankan.

---

## 9. Roadmap Implementasi Langkah demi Langkah

Asumsi 14 minggu [E].

| Minggu | Fase | Output | Ketergantungan / blocker |
|---|---|---|---|
| 1 | Validasi masalah & studi literatur | Ringkasan 5–8 paper, data pendukung Indonesia, problem statement final | Persetujuan dosen |
| 2 | Verifikasi sumber | Checklist §6.1b selesai; lisensi tercatat | Akses Kaggle API |
| 3 | EDA | Notebook EDA, laporan duplikat & missing value | — |
| 4 | Baseline | B0, B1, B2 + tabel metrik | Split final harus dikunci |
| 5–6 | Fine-tuning | DistilBERT 3 seed; ablation max_len & metadata | Kuota GPU; simpan checkpoint |
| 7 | Evaluasi & analisis error | Kurva PR, confusion matrix, 100 kasus error dikategorikan | — |
| 8 | Uji distribution shift | Sampel lowongan 2026 (asli dari portal resmi + contoh scam dari pemberitaan/imbauan resmi), analisis kualitatif | Etika pengumpulan data |
| 9–10 | Integrasi aplikasi | Streamlit: input, skor, penjelasan, disclaimer | Ukuran model di cloud gratis |
| 11 | Testing | Unit test, uji latensi CPU, uji input aneh (kosong, sangat panjang, non-Inggris) | — |
| 12 | Dokumentasi | Model card, README, user manual | — |
| 13 | Laporan & video | Draft laporan, video demo | — |
| 14 | Finalisasi & presentasi | Laporan final, deploy publik, slide | — |

**MVP terkecil yang harus selesai lebih dulu (target minggu 6):** baseline TF-IDF + LR yang sudah dievaluasi dengan benar + aplikasi Streamlit sederhana yang memanggil baseline itu. Setelah itu baru DistilBERT menggantikannya. Dengan cara ini, selalu ada produk yang berjalan.

---

## 10. Evaluasi, Risiko Etis, dan Batasan Deployment

### 10.1 Prinsip evaluasi
- Jangan melaporkan akurasi saja: classifier yang selalu menjawab "asli" mendapat akurasi ~95% pada C1.
- Laporkan rata-rata ± standar deviasi dari beberapa seed.
- Test set hanya disentuh **sekali** di akhir.
- Skor test yang bagus ≠ siap produksi.

### 10.2 Matriks risiko (proyek C1)

| Risiko | Dampak | Mitigasi |
|---|---|---|
| False negative (lowongan palsu dinilai aman) | Pengguna tertipu, rasa aman palsu | Jangan pernah menampilkan "100% aman"; kategori "Perlu Dicek"; checklist manual tetap ditampilkan |
| False positive (lowongan asli dinilai palsu) | Merugikan reputasi perusahaan kecil | Bahasa output hati-hati ("pola mirip penipuan"), bukan tuduhan |
| Bias terhadap perusahaan kecil/tanpa logo | Diskriminasi tidak langsung | Ablation tanpa metadata; laporkan performa per kelompok |
| Distribution shift (bahasa, era, negara) | Performa turun di dunia nyata | Disclaimer eksplisit; uji kualitatif data 2026 |
| Privasi | Pengguna menempel teks berisi nomor HP/email | Jangan simpan input; jika logging, masking otomatis |
| Lisensi | Larangan redistribusi data/model | Verifikasi lisensi; jangan unggah ulang dataset |
| Penyalahgunaan | Penipu memakai alat untuk "menguji" iklan palsu agar lolos | Jangan sediakan API publik massal; batasi rate |

### 10.3 Prototipe edukatif vs sistem operasional
Dokumen dan aplikasi harus menyatakan dengan jelas: **"Prototipe edukatif. Bukan alat verifikasi resmi. Untuk melapor penipuan lowongan kerja, gunakan saluran resmi Kemnaker (situs resmi atau hotline 1500 630)"** — nomor hotline ini disebut dalam rilis Kemnaker Januari 2025 [V]; cek ulang sebelum demo.

Sistem operasional sungguhan akan membutuhkan data lokal berlabel, evaluasi berkelanjutan, audit bias, mekanisme banding untuk perusahaan, dan kerja sama dengan platform lowongan — semuanya di luar cakupan semester ini.

### 10.4 Risiko umum untuk kandidat lain (ringkas)
- **Kesehatan (A1–A3):** risiko overclaiming diagnosis; wajib disclaimer klinis.
- **Pendidikan (B1–B2):** stigma, bias bahasa/demografi, keputusan otomatis atas nasib siswa.
- **Pekerjaan (C2):** diskriminasi rekrutmen.
- **Industri (D1–D3):** false negative pada produk/struktur kritis; data sintetis.
- **Iklim (E1–E3):** risiko lebih rendah, tetapi klaim dampak emisi mudah dilebih-lebihkan.

---

## 11. Laporan, Presentasi, Video Demo, dan Tim

### 11.1 Kerangka laporan (gaya PKM / laporan ilmiah)
1. **Pendahuluan** — latar belakang (data scam di Indonesia), rumusan masalah, tujuan, manfaat, kaitan SDG 8 (target 8.5/8.8 bisa dikutip setelah dicek di situs resmi PBB [B]).
2. **Tinjauan Pustaka** — penipuan rekrutmen online, metode klasik (bag-of-words, ensemble), transformer (BERT/DistilBERT), penanganan data tidak seimbang, explainability.
3. **Metodologi** — dataset & EDA, preprocessing, desain split, model baseline & utama, metrik, protokol eksperimen.
4. **Desain Solusi AI** — arsitektur model, pemilihan ambang, penjelasan output.
5. **Arsitektur & Implementasi Perangkat Lunak** — diagram, stack, struktur repo, deployment.
6. **Setup Eksperimen & Evaluasi** — konfigurasi, seed, hardware.
7. **Hasil & Pembahasan** — tabel metrik, kurva PR, ablation, analisis error, uji shift.
8. **Etika & Keterbatasan** — Bagian 10 dokumen ini.
9. **Kesimpulan & Pekerjaan Lanjutan.**
10. **Daftar Pustaka.**
11. **Lampiran** — model card, user manual, log eksperimen.

### 11.2 Skenario demo MVP
1. **Lowongan asli** dari test set → kategori "Aman/Rendah", sorotan token netral.
2. **Lowongan palsu** dari test set → "Mencurigakan", token seperti janji gaji tinggi/kerja dari rumah tersorot.
3. **Kasus gagal** (false negative yang ditemukan saat analisis error) → tunjukkan secara jujur dan jelaskan mengapa.
4. **Input di luar domain** (teks bahasa Indonesia) → aplikasi menampilkan peringatan "di luar cakupan model".

### 11.3 Struktur presentasi (±15 menit)
1. Masalah & data Indonesia (2 mnt) → 2. Dataset & tantangannya (2) → 3. Metode & baseline (3) → 4. Hasil & ablation (3) → 5. Demo langsung (3) → 6. Etika & keterbatasan (1,5) → 7. Penutup (0,5).

### 11.4 Urutan video demo (3–5 menit)
Hook masalah → arsitektur 20 detik → demo 3 skenario → grafik hasil utama → keterbatasan → ajakan melapor ke saluran resmi.

### 11.5 Isi user manual
Tujuan aplikasi; cara memakai; arti kategori & skor; contoh; batasan (bahasa Inggris, data 2012–2014); privasi (input tidak disimpan); FAQ; kontak tim.

### 11.6 Checklist pengujian
- [ ] Input kosong / hanya spasi
- [ ] Teks > 512 token (truncation berjalan, ada peringatan)
- [ ] Teks non-Inggris (peringatan muncul)
- [ ] Karakter khusus/emoji/HTML
- [ ] Hasil konsisten antara notebook dan aplikasi (uji 20 sampel yang sama)
- [ ] Latensi inferensi di CPU tercatat
- [ ] Aplikasi tetap berjalan setelah restart (model termuat ulang)
- [ ] Disclaimer selalu tampil

### 11.7 Pembagian peran (tim 4 orang; sesuaikan untuk 3 atau 5)

| Peran | Tanggung jawab utama | Catatan |
|---|---|---|
| **Data Lead** | Verifikasi lisensi, EDA, deduplikasi, split | Pemilik checklist §6.1b |
| **ML Engineer** | Baseline, fine-tuning, eksperimen & seed | Pemilik notebook 02–03 |
| **Evaluation & Ethics Lead** | Metrik, analisis error, uji shift, model card, bagian etika laporan | Bisa merangkap pada tim 3 orang |
| **App & DevOps** | Streamlit, deployment, testing, user manual | Mulai dengan baseline di minggu 6 |
| *(Orang ke-5)* | Literatur, laporan, video, presentasi | Pada tim 3 orang, peran ini dibagi rata |

**Integritas akademik:** setiap keputusan desain (split, ambang, metrik) harus bisa dijelaskan oleh **semua** anggota tim. Jika memakai kode dari repositori referensi, cantumkan sumber dan lisensinya. Dokumen ini adalah panduan; analisis dan implementasi tetap pekerjaan tim.

---

## 12. Referensi & Catatan Verifikasi

### 12.1 Proyek C1 — Deteksi Lowongan Palsu
1. Vidros, S., Kolias, C., Kambourakis, G., & Akoglu, L. (2017). *Automatic Detection of Online Recruitment Frauds: Characteristics, Methods, and a Public Dataset.* Future Internet, 9(1), 6. <https://doi.org/10.3390/fi9010006> [V]
2. Bansal, S. (2020). *Real / Fake Job Posting Prediction* [dataset]. Kaggle. <https://www.kaggle.com/datasets/shivamb/real-or-fake-fake-jobposting-prediction> [V]
3. Fraud-BERT — artikel tentang fine-tuning BERT pada EMSCAD (Springer, 2025). <https://link.springer.com/article/10.1007/s10791-025-09502-8> [V; judul jurnal lengkap & penulis: B]
4. Sanh, V., Debut, L., Chaumond, J., & Wolf, T. (2019). *DistilBERT, a distilled version of BERT.* arXiv:1910.01108. <https://arxiv.org/abs/1910.01108> [dari pengetahuan; cek]
5. Devlin, J., dkk. (2019). *BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding.* arXiv:1810.04805. <https://arxiv.org/abs/1810.04805> [dari pengetahuan; cek]
6. Saito, T., & Rehmsmeier, M. (2015). *The Precision-Recall Plot Is More Informative than the ROC Plot When Evaluating Binary Classifiers on Imbalanced Datasets.* PLOS ONE. <https://doi.org/10.1371/journal.pone.0118432> [dari pengetahuan; cek]
7. Bisnis.com (31 Okt 2025). Laporan GASA *State of Scams in Indonesia 2025*. <https://finansial.bisnis.com/read/20251031/55/1925079/penipuan-lowongan-kerja-masuk-lima-besar-kasus-scam-di-indonesia> [V]
8. Antara (Jan 2025). Imbauan Kemnaker soal lowongan palsu. <https://megapolitan.antaranews.com/berita/336962/kemnaker-imbau-masyarakat-hati-hati-dan-selektif-terhadap-info-lowongan-pekerjaan> [V]
9. Mitchell, M., dkk. (2019). *Model Cards for Model Reporting.* arXiv:1810.03993. <https://arxiv.org/abs/1810.03993> [dari pengetahuan; cek]

### 12.2 Proyek D1 — Inspeksi Cacat Casting
1. Dabhi, R. (2020). *casting product image data for quality inspection* [dataset]. Kaggle. <https://www.kaggle.com/datasets/ravirajsinh45/real-life-industrial-dataset-of-casting-product> [V]
2. Studi MobileNet/CNN pada dataset ini (Int. J. Adv. Manuf. Technol., 2022). <https://doi.org/10.1007/s00170-022-10386-x> [V; judul persis: B]
3. *Industrial object, machine part and defect recognition… multilevel VGG19* (2020). arXiv:2011.11305. <https://arxiv.org/abs/2011.11305> [V]
4. Dosovitskiy, A., dkk. (2021). *An Image is Worth 16x16 Words.* arXiv:2010.11929. <https://arxiv.org/abs/2010.11929> [V — tercantum di kartu model]
5. Liu, Z., dkk. (2022). *A ConvNet for the 2020s* (ConvNeXt). arXiv:2201.03545. <https://arxiv.org/abs/2201.03545> [dari pengetahuan; cek]
6. Selvaraju, R. R., dkk. (2017). *Grad-CAM.* arXiv:1610.02391. <https://arxiv.org/abs/1610.02391> [dari pengetahuan; cek]
7. Hugging Face. *Fine-tuning for Image Classification* (notebook). <https://github.com/huggingface/notebooks/blob/main/examples/image_classification.ipynb> [V]

### 12.3 Proyek B1 — Peringatan Dini Dropout
1. Realinho, V., Machado, J., Baptista, L., & Martins, M. V. (2022). *Predicting Student Dropout and Academic Success.* Data, 7(11), 146. <https://doi.org/10.3390/data7110146> [V]
2. UCI Machine Learning Repository. *Predict Students' Dropout and Academic Success* (ID 697). <https://archive.ics.uci.edu/dataset/697> [V]
3. Dataset Zenodo. <https://doi.org/10.5281/zenodo.5777339> [V]
4. Hollmann, N., dkk. (2025). *Accurate predictions on small data with a tabular foundation model.* Nature. <https://doi.org/10.1038/s41586-024-08328-6> [V]
5. Chen, T., & Guestrin, C. (2016). *XGBoost: A Scalable Tree Boosting System.* arXiv:1603.02754. <https://arxiv.org/abs/1603.02754> [dari pengetahuan; cek]
6. Lundberg, S. M., & Lee, S.-I. (2017). *A Unified Approach to Interpreting Model Predictions* (SHAP). arXiv:1705.07874. <https://arxiv.org/abs/1705.07874> [dari pengetahuan; cek]
7. Studi XGBoost + SHAP pada dataset yang sama (JEECOM). <https://ejournal.unuja.ac.id/index.php/jeecom/article/download/16978/pdf> [V; judul & penulis: B]

### 12.4 Sumber pendukung kandidat lain
- Kermany dkk. (2018), *Cell*, dataset rontgen. Data Mendeley/Kaggle — lisensi CC BY 4.0 [V].
- Özgenel, Ç. F. (2019). *Concrete Crack Images for Classification.* Mendeley Data. <https://doi.org/10.17632/5y9wdsg2zt.2> [V]
- Matzka, S. (2020). *Explainable Artificial Intelligence for Predictive Maintenance Applications.* AI4I 2020. <https://doi.org/10.1109/AI4I49448.2020.00023> [V]
- UCI AI4I 2020 (sintetis, CC BY 4.0). <https://archive.ics.uci.edu/dataset/601> [V]
- Webersinke dkk. (2021). *ClimateBERT.* arXiv:2110.12010. <https://arxiv.org/abs/2110.12010> [V — tercantum di kartu model]
- Chronos: Ansari dkk. (2024), *Chronos: Learning the Language of Time Series*, TMLR. <https://openreview.net/forum?id=gerNCVqqtR> [V — dirujuk di dokumentasi AutoGluon]
- Barman & Barman (2026). *CLiGNet* — kebocoran SMOTE pada MTSamples. <https://papers.cool/arxiv/2603.22752> [V]

### 12.5 Catatan verifikasi penting
1. **Lisensi Kaggle** untuk C1, D1, D2 (mirror), E1, E2, E3, A3, C2 **belum terverifikasi** karena halaman Kaggle tidak terbaca otomatis. Buka manual, screenshot tab *License*, simpan sebagai lampiran.
2. **TabPFN**: kartu model saat ini menyebut *Prior Labs License (Apache 2.0 + atribusi)*, tetapi versi kartu yang lebih lama menyebut lisensi ganda dengan open-source untuk riset/non-komersial. Gunakan versi terbaru dan cantumkan atribusi.
3. **PERSUADE/AES 2.0**: ada informasi lisensi yang saling bertentangan antar-sumber; jangan pakai sebelum dikonfirmasi.
4. **Casting dataset**: klaim bahwa data berisi citra hasil augmentasi berasal dari sumber sekunder; buktikan sendiri dengan pengecekan near-duplicate.
5. Referensi bertanda "dari pengetahuan; cek" adalah paper yang sangat dikenal, tetapi tidak saya buka pada riset ini. Cek DOI/arXiv sebelum dimasukkan ke daftar pustaka.
6. Tidak ada angka performa yang saya janjikan untuk proyek Anda. Angka dari model/penelitian lain hanya dipakai sebagai konteks (mis. untuk menunjukkan bahwa tugas casting sudah jenuh).

---

## 13. Keputusan Akhir

### Proyek terpilih: **"JobGuard-ID" (nama kerja) — Deteksi Lowongan Kerja Palsu berbasis Fine-Tuning DistilBERT (SDG 8)**

**Mengapa ini keseimbangan terbaik antara dampak, pembelajaran, dan kelayakan**
- Dampak: menjawab masalah yang dialami banyak pencari kerja di Indonesia, dengan dukungan data dan imbauan resmi.
- Pembelajaran: mencakup alur ML lengkap — EDA, baseline, fine-tuning transformer, data tidak seimbang, ambang keputusan, explainability, deployment.
- Kelayakan: satu CSV, Colab gratis, MVP Streamlit di CPU.

**Apa yang membuat kontribusi AI bermakna**
Bukan sekadar "memakai BERT", tetapi membuktikan secara terukur: (1) seberapa besar fine-tuning mengungguli TF-IDF; (2) seberapa besar performa berasal dari shortcut metadata; (3) seberapa jauh model bertahan pada lowongan masa kini.

**Bagaimana ketiga sumber saling melengkapi**
- **Kaggle (EMSCAD):** data berlabel nyata untuk melatih dan menguji.
- **GitHub (Fake-Job-Posting-Prediction + huggingface/notebooks):** acuan EDA/baseline dan pola fine-tuning yang benar.
- **Hugging Face (DistilBERT):** representasi bahasa pralatih yang di-fine-tune menjadi classifier penipuan.

**Yang harus didemonstrasikan untuk membuktikan model benar-benar bekerja**
1. Tabel B0 → B1 → B2 → M1 pada test set terkunci, dengan rata-rata ± std 3 seed.
2. Kurva precision-recall dan ambang yang dipilih dari validation set, beserta alasannya.
3. Ablation teks vs metadata.
4. Analisis error kualitatif (contoh nyata yang gagal).
5. Demo langsung yang hasilnya identik dengan notebook.

**MVP terkecil yang diselesaikan lebih dulu**
Baseline TF-IDF + Logistic Regression yang dievaluasi dengan PR-AUC dan recall kelas palsu, dibungkus aplikasi Streamlit satu halaman (input teks → skor → kategori → disclaimer). Target: minggu ke-6.

**Risiko teknis terbesar yang harus diselidiki SEBELUM berkomitmen**
**Distribution shift + shortcut learning.** Lakukan uji cepat 1–2 hari:
1. Deduplikasi data, lalu latih baseline TF-IDF + LR. Bandingkan dengan model yang **hanya** memakai metadata (logo, questions, kolom kosong). Jika model metadata saja sudah hampir sama bagusnya, berarti "kecerdasan" model sebagian besar berasal dari shortcut — ini harus menjadi temuan utama laporan, bukan disembunyikan.
2. Kumpulkan 30–50 contoh lowongan berbahasa Inggris dari tahun 2025–2026 (dari portal resmi untuk yang asli; contoh penipuan dari pemberitaan/imbauan resmi). Lihat apakah prediksi baseline masuk akal. Jika hampir semuanya salah, pertimbangkan untuk mempersempit klaim proyek atau beralih ke kandidat cadangan **D1 (inspeksi casting)**.

> **Langkah berikutnya yang saya sarankan:** setelah tim membaca dokumen ini dan memilih proyek, jalankan checklist verifikasi §6.1b dan uji cepat di atas. Setelah hasilnya ada, kita bisa lanjut ke desain notebook EDA dan baseline secara rinci.
