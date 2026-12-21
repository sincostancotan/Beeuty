# Indonesian facial-skin image datasets on Kaggle, Hugging Face, GitHub and Roboflow Universe

Research date: 2026-12-18. Method: Kaggle public API (`/api/v1/datasets/list?search=`, `/datasets/view/`, `/datasets/list/<ref>` for file trees) with 55 queries (Indonesian + English); Kaggle CLI with the project's token to pull single sample images for visual checks; Hugging Face `/api/datasets?search=` with 21 queries; GitHub search API (unauthenticated, rate-limited) with 13 queries plus raw README reads of 24 repos; web search for Roboflow Universe and Zenodo/Mendeley. Download counts, sizes and dates are API values as of 2026-12-18.

Already known (not re-researched): Kaggle shakyadissanayake/oily-dry-and-normal-skin-types-dataset (Apache-2.0, web-scraped, 11,506 downloads, the set currently used, model accuracy 0.487), killa92, omkar5266, ritikasinghkatoch, sd20co001, HF akage99/skin_type_classification, parmod0126/skin-type-dataset, Prajantha/skintype2, Korean AI Hub NIA.

## Which Kaggle datasets mention Indonesia / Indonesian keywords, and are they really Indonesian faces?

### Takeaway
No Kaggle dataset found is a documented collection of Indonesian faces with skin-type labels. Every Indonesian-titled facial-skin set either has no description and contains web-scraped images (filenames like `OIP (n).jpg`, `Screenshot ...png`, halodoc/istockphoto names, Pinterest-size 736 px, video screenshots), or is a re-upload or merge of known sets. The only clearly original Indonesian capture is `gitarahma/data-kulit`, but it holds **magnified skin patches from a digital skin microscope**, not face photos. It is useless for a selfie model. "Indonesian" in a title is a language or author marker, not evidence of Indonesian subjects.

### Cited Findings

**A. Skin type (oily/dry/normal/combination) with Indonesian labels or authors**

- **gitarahma/data-kulit "DATA KULIT"**. Owner: Gita Rahma. MIT. 46.8 MB. Updated 2026-10-13. 5 downloads, 39 views. No description. 386 images: Berminyak 155, Kering 113, Normal 118. All images are 640×480 with filenames like `Foto 25 Jidat Lk.jpg` (subject no. + region Jidat/Pipi kiri (Pkr)/Pipi kanan (Pkn)/Dagu + sex Lk/Pr). I downloaded the full set and inspected it. The images are **digital-microscope close-ups of skin texture with a burned-in timestamp from Feb 2020** (`A016 640x480 2020/02/17 ...`), not face photos. By (number, sex) per class there are about 84 / 73 / 85 IDs. A subject may appear in more than one class, because labels are per region. The label method is not stated. The device and region naming suggest a thesis capture, possibly from the same line of work as Telkom University's microscopic-image skin-type thesis. That link is unverified. This is the only Indonesian original-capture skin-type data found, but its domain differs from smartphone selfies. Leakage risk: several regions of one subject, so split by subject — [Kaggle](https://www.kaggle.com/datasets/gitarahma/data-kulit); related thesis (microscopic images, 4 classes) — [Telkom Univ. open library](https://openlibrary.telkomuniversity.ac.id/pustaka/files/181298/jurnal_eproc/klasifikasi-jenis-kulit-wajah-menggunakan-modifikasi-convolutional-neural-network-cnn-.pdf)
- **igecko/dataset-klasifikasi-kulit-wajah "Dataset Klasifikasi Kulit Wajah"**. Owner: igecko. License: Unknown. 244.5 MB. Updated 2025-04-14. 233 downloads, 2,915 views. No description. 1,537 images in 7 classes: berjerawat 244, berminyak 228, dermatitis_perioral 209, kering 178, normal 232, penuaan 226, vitiligo 220. Filenames are generic `berminyak (79).jpg`, with mixed .jpg/.jpeg duplicates of one index. The sample I inspected was a low-resolution **screenshot from a social-media video** of an East-Asian-looking woman. That points to web scraping, with ethnicity unknown or mixed. Labels: unknown, folder-based — [Kaggle](https://www.kaggle.com/datasets/igecko/dataset-klasifikasi-kulit-wajah)
  - Derivatives by the same owner, all from the same base set:
    - [igecko/14032025-1315-klasifikasikulitwajah7kelas](https://www.kaggle.com/datasets/igecko/14032025-1315-klasifikasikulitwajah7kelas): 4,466 files (train 500×7, val 125×7, test 13×7). Files are pre-augmented (`_aug_1..5`), a strong leakage risk if augmented copies of one source span the splits. 48 downloads, 2025-03-14.
    - [igecko/klasifikasi-kulit-wajah-roboflow-ebn3-vers](https://www.kaggle.com/datasets/igecko/klasifikasi-kulit-wajah-roboflow-ebn3-vers): Roboflow export with all 6,957 files named `*.rf.<hash>.jpg`. CC0. 42 downloads, 2025-03-31.
    - [igecko/dataset-klasifikasi-wajah-face-after-cropping](https://www.kaggle.com/datasets/igecko/dataset-klasifikasi-wajah-face-after-cropping) (1,493 files) and [igecko/dataset-klasifikasi-wajah-face-after-cropping-nius](https://www.kaggle.com/datasets/igecko/dataset-klasifikasi-wajah-face-after-cropping-nius) (1,413 files). The latter contains a few `IMG-20250414-WA0039.jpg` WhatsApp files, possibly own photos, but only a handful.
  - The GitHub repo [Jo2205/prediksi-jenis-kulit](https://github.com/Jo2205/prediksi-jenis-kulit) trains on the 7-class version.
- **dilaaurafutri/skin-type-combination-dry-normal-oily**. Owner: Dila Aura Futri. Unknown license. 906 MB. 2025-07-03. 80 downloads. 2,000 files with 4 classes × (350 train / 75 valid / 75 test). Mixed sources: 894 Roboflow-style names, hash names like Pinterest, stock-photo names (`young-asian-woman-radiates-confidence...-utc.jpg`, `woman-dealing-with-rosacea...jpg`), `25-Female-Chinese-Ye-Zhou`, and AI images (`pixlr-image-generator-...png`). **274 filename stems are identical to shakyadissanayake files**, so this is a partial re-upload of the set already in use — [Kaggle](https://www.kaggle.com/datasets/dilaaurafutri/skin-type-combination-dry-normal-oily)
- **dilaaurafutri/dataset-skintype-capstone**. 1,500 files (dry/normal/oily, 400/50/50). 874 MB. Unknown license. 7 downloads. 2025-06-12. Same mix, including AI-generated pixlr images and `- Copy.jpg` duplicates. **274 stems overlap shakyadissanayake** — [Kaggle](https://www.kaggle.com/datasets/dilaaurafutri/dataset-skintype-capstone)

**B. "Skin problems" / acne with Indonesian titles**

- **deayulianisabrina/7-masalah-kulit-indonesia "7 Masalah Kulit Indonesia"**. Owner: dea yuliani sabrina. License "Other", but the description is empty. 252 MB. 2025-07-08. 50 downloads, 350 views. 2,450 images = 7 × 350: Jerawat; Kulit Kering atau Dehidrasi; Kulit Kusam atau Noda Hitam; Kulit Sensitif atau iritasi; Pori-Pori Besar; Produksi Minyak Berlebih; Tanda-Tanda Penuaan. Filenames are bare numbers. One sample (Jerawat/10.jpg) is a real phone photo of an acne cheek with unknown origin. Another (Produksi Minyak Berlebih/100.jpg, 736×1349, Pinterest width) is a glossy editorial/AI-looking portrait of a **non-Indonesian** woman. Verdict: web-scraped, and "Indonesia" refers to the label language. Exactly 350 per class suggests capping or augmentation — [Kaggle](https://www.kaggle.com/datasets/deayulianisabrina/7-masalah-kulit-indonesia)
- **kukuhprakoso/face-dataset-bangkit-2023-scancare**. Bangkit 2023 capstone "ScanCare". Unknown license. 144 MB. 2023-06-04. 130 downloads. 1,025 images: bopeng 217, bruntusan 208, cystic 200, papula 200, pustula 200. Filenames `OIP (19).jpg` (Bing thumbnails), `Screenshot 2023-05-17 ...png`, 15 Roboflow files, `scar1_0_7423.jpeg`. Web-scraped. The description describes the app, not the data — [Kaggle](https://www.kaggle.com/datasets/kukuhprakoso/face-dataset-bangkit-2023-scancare)
- **dwikrisda/skin-problem-dataset**. Unknown license. 36 MB. 2024-12-10. 44 downloads. 901 images: Acne, Bags, Bopeng, Bruntusan, Milia, Redness. Filenames include `waspada-...-rosacea-halodoc.jpg` (Halodoc article image), `OIP (8).jpg`, `000049.jpg`. Web-scraped. The bopeng/bruntusan classes mirror the ScanCare set — [Kaggle](https://www.kaggle.com/datasets/dwikrisda/skin-problem-dataset)
- **ihlasulamal/dataset-facial-skin-problems**. CC0. 90 MB. 2025-10-17. 17 downloads. 1,000 images: jerawat, kerutan, komedo, kusam, 250 each. Names `kusam T (21).jpg`, `kerutan V (7).jpg`. No description; origin unknown — [Kaggle](https://www.kaggle.com/datasets/ihlasulamal/dataset-facial-skin-problems)
- **indahlestari23/skin-problems-multi-label-dataset**. MIT. 177 MB. 2025-04-07. 92 downloads. 4,550 images, 10 classes, multi-label. 4,547 of the files are Roboflow exports whose names include `levle0_...` and `levle1_...` (ACNE04-style severity levels), `acne-434-`, and `kering__-39-`. A merge of public sets — [Kaggle](https://www.kaggle.com/datasets/indahlestari23/skin-problems-multi-label-dataset)
- **tiswan14/acne-dataset-image**. Apache-2.0. 130 MB. 2025-10-09. 1,804 downloads. 4,620 images of 5 acne types (blackheads, whiteheads, papules, pustules, cysts). The description gives no source or ethnicity. The owner name is probably Indonesian, but nothing shows Indonesian subjects. Used by GitHub fauzanaziz0098/AFASkin-ML — [Kaggle](https://www.kaggle.com/datasets/tiswan14/acne-dataset-image)
- **dinartas/skin-90 "penyakit wajah manusia"**. "Data files © Original Authors". 100 MB. 2021-03-11. 632 downloads. 1,433 images in 20 classes (Indonesian/English mix: Eksim, Panu, flek hitam, kutil filiform, Tinea facialis, acne fulminans, melanoma, ...), ~63 train / 7 test per class. Filenames `fu20.JPG` and `.jfif`. The `.jfif` files indicate Google Images downloads — [Kaggle](https://www.kaggle.com/datasets/dinartas/skin90)
- **eri299/penyakit-kulit-indonesia**. MIT. 200 MB. 2024-11-21. 124 downloads. Same 20-class label set and same filename scheme as skin-90, so it is a re-upload or derivative of dinartas/skin-90 in two copies (Dataset50-50 and skin-50) — [Kaggle](https://www.kaggle.com/datasets/eri299/penyakit-kulit-indonesia)
- **lysaapriani/skin-disease-and-normal-skin-dataset**. Unknown license. 296 MB. 639 downloads. 2024-06-21. 1,800 images of 5 dermatitis types + normal (300 each). Filenames from DermNet-style sites (`perioral-dermatitis40.jpg`, `__ProtectWyJQcm90ZWN0Il0_FocusFill...jpg`). A few `IMG20240115180441_01.jpg` files may be own photos. Mostly scraped; body-wide, not face-only — [Kaggle](https://www.kaggle.com/datasets/lysaapriani/skin-disease-and-normal-skin-dataset)

**C. Skin tone (sawo matang / kuning langsat)**

- **andianisah/warna-kulit**. License "Other" (none stated). 15 MB. 2026-06-10. 4 downloads. 100 images: KUNING LANGSAT 51, SAWO MATANG 49. Mixed .jpg/.png/.webp. Sample S7.jpg is an event press photo of a person, likely a public figure. Web-scraped; labels assigned by the uploader — [Kaggle](https://www.kaggle.com/datasets/andianisah/warna-kulit)
- **andianisah/sawo-matang**. A single image (`S45.png`) — [Kaggle](https://www.kaggle.com/datasets/andianisah/sawo-matang)

**D. Indonesian face sets without skin labels** (face recognition; listing checked, contents not inspected)

- [bramudyami/indonesian-faces-dataset](https://www.kaggle.com/datasets/bramudyami/indonesian-faces-dataset): 2.53 GB. License Unknown. 11 downloads. 2026-06-01. No description.
- [nazhifmuafaroziqin/indonesian-muslim-student-face-dataset-imsfd](https://www.kaggle.com/datasets/nazhifmuafaroziqin/indonesian-muslim-student-face-dataset-imsfd): 1.76 GB. License Unknown. 400 downloads. 2026-05-13. No description.
- Neither has skin-type, acne or tone labels. Both have unknown consent and license, so they are not usable for training as-is.

**E. Not relevant despite matching queries**

- muhammadrayhanguston/dataset-facialwash: a single CSV.
- matthewgregorius22/skindataset-capstone: re-upload of vishwasmishra1234/skin-disease-dataset (ISIC/DermNet). Its description says "Source: kaggle.com/datasets/vishwasmishra1234/skin-disease-dataset".
- nicholasrogelio/capstone-skincer-in: ISIC + istockphoto.
- wardaadann/blissskin-ai-dataset: synthetic tabular data. Its description says "This is a synthetic dataset".
- drishyatomar/glowmix: MIT, 628 downloads, 35k+ images merged from Fitzpatrick17k, SCIN, PAD-UFES-20, a Nexdata sample and the Skin Issues dataset. Global, not Indonesian — [Kaggle](https://www.kaggle.com/datasets/drishyatomar/glowmix-merged-facial-skincare-dataset)

### Inferences
- The igecko 7-class family is the most downloaded Indonesian-labelled facial set (233 + 48 + 42 + 27 + 18 downloads). It is web/video-scraped, with no subject IDs and pre-augmented splits. Training on it would repeat the shakyadissanayake problems (label noise, near-duplicates, no Indonesian guarantee).
- The dilaaurafutri sets share 274 identical filenames with shakyadissanayake. Combining them with the current training set would create train/test leakage. Deduplicate by perceptual hash (pHash) before any merge.
- gitarahma/data-kulit is genuinely captured data with consistent device settings. It is a skin-texture microscope domain, so it is not a fix for a phone-selfie model. At most it could be an auxiliary texture pre-training set or a sanity check.
- Conclusion for Beeuty: an Indonesian face-photo skin-type dataset with trustworthy labels does not exist publicly on Kaggle. Self-collection with a consented protocol is the only route to an Indonesian-validated set.

### Gaps
- The exact number of unique subjects is unknown for every set except gitarahma (≈73–85 IDs per class), because no set ships metadata.
- igecko split leakage was checked by filename stem only (after stripping `_aug_n` and `.rf.<hash>`), not by pixels.
  - In `14032025-1315-klasifikasikulitwajah7kelas`, **all 474 validation base images also appear in train**, so train and val are fully leaked. The 91 test base names do not overlap train.
  - In `klasifikasi-kulit-wajah-roboflow-ebn3-vers`, **all 594 valid base names also appear in train**; the 180 test names do not overlap train.
  - Any accuracy reported on these validation splits is inflated. Pixel-level duplicates across differently-named files were not checked.
- No Kaggle set links a paper. None has a usable description of the labelling procedure, so label method = unknown (folder labels by uploader) for all.

## Which Hugging Face datasets match?

### Takeaway
None. 21 searches (`indonesia skin`, `indonesian face`, `jerawat`, `acne indonesia`, `kulit`, `skin type`, `wajah`, `acne`, `skintype`, `facial skin`, `skin tone`, `oily skin`, `skin condition`, `indonesia`, `indo`, `javanese`, `asian face`, `asian skin`, `southeast asian`, …) returned no Indonesian facial-skin image dataset.

### Cited Findings
- Searching "indonesia" and "indo" (500 results each, the API cap) and filtering IDs for face/skin/wajah/kulit/acne/derma/tone found only `shobrunjb/skincare-product-review-indo-v1/v2` (text reviews, 8 and 11 downloads) — [HF API](https://huggingface.co/api/datasets?search=indo&limit=500)
- "jerawat", "wajah" and "kulit" hits are unrelated (`kulits/BrickBench-Runs`, `WajahatArshad/...`) — [HF API](https://huggingface.co/api/datasets?search=kulit&limit=100)
- Skin-related HF image sets found are global. They include ACNE04 mirrors (`Layered-Labs/ACNE04` with 1,704 downloads, `ManuelHettich/acne04`, `ShaNewaz/acne04-3class`, others), `KhaMinh/my-acne-dataset` (2,787 downloads), `UniDataPro/facial-skin-condition-dataset` (CC BY-NC-ND), `UniqueData/dermatology-dataset-acne-redness-and-bags-under-the-eyes` (CC BY-NC-ND), `lowdown-labs/skintone-540k` (CC BY-NC-4.0) and `notable12/AICamp-2023-Skin-Conditions-Dataset` (MIT) — [HF search acne](https://huggingface.co/api/datasets?search=acne&limit=100)
- "asian face" returned only `infinite-dataset-hub/AsianFacesForBiasDetection` (a synthetic "infinite dataset hub" set), `hiennguyen9874/face-age-gender-asian` and `UniDataPro/asian-face-presentation-attack-detection`. None has skin-type labels — [HF API](https://huggingface.co/api/datasets?search=asian%20face&limit=500)

### Inferences
- Indonesian student work publishes to Kaggle and Roboflow, not HF. HF is a dead end for this need.

### Gaps
- HF search matches only repo IDs and titles. A dataset with Indonesian faces but a generic name would not surface. READMEs were not crawled at scale.

## Which GitHub repos (Indonesian student/thesis projects) include or link a dataset, and is it original?

### Takeaway
All Indonesian skin-type and acne repos checked use known public sets (mostly shakyadissanayake), the igecko Kaggle set, Roboflow sets or synthetic textures. None ships original consented Indonesian face photos.

### Cited Findings
- [Henrymoky/skinsense](https://github.com/Henrymoky/skinsense) ("klasifikasi jenis kulit wajah (oily/dry/normal) dengan custom CNN + Flask", 2026-11-13): dataset is Kaggle shakyadissanayake.
- [Intansabv/dermascan-skin-classification](https://github.com/Intansabv/dermascan-skin-classification) (MobileNetV2, 2026-07-16): README says the source is shakyadissanayake, "hasil export dari Roboflow", 3,152 images.
- [fauzanaziz0098/AFASkin-ML](https://github.com/fauzanaziz0098/AFASkin-ML) (2026-11-07). Skin type = shakyadissanayake + Roboflow [5-bersaudara-aeejb/klasifikasi-jenis-kulit-wajah-moni-yq7jl](https://universe.roboflow.com/5-bersaudara-aeejb/klasifikasi-jenis-kulit-wajah-moni-yq7jl) ("SkinMoni" v11) + Roboflow theaskin/skin-types2. Its grouped split has 619/133/133 photo groups. Acne = Roboflow acne9/acne-new + HF KhaMinh + Kaggle tiswan14. Its Sociolla scrape holds reviewer skin types but no photos — [README_datasets](https://github.com/fauzanaziz0098/AFASkin-ML/blob/HEAD/Dataset/README_datasets.md)
- [Jo2205/prediksi-jenis-kulit](https://github.com/Jo2205/prediksi-jenis-kulit) (Streamlit): uses Kaggle igecko/14032025-1315-klasifikasikulitwajah7kelas.
- [aliefsatrio/AI-Deteksi-jenis-kulit-wajah-dan-rekomendasi-skincare](https://github.com/aliefsatrio/AI-Deteksi-jenis-kulit-wajah-dan-rekomendasi-skincare): README says the training data is a **synthetic texture generator** (240 train / 60 val PIL images).
- [adrgma/Cutis](https://github.com/adrgma/Cutis) (MATLAB GLCM/LBP, 2021): app download only on Google Drive, no dataset.
- Repos with empty or no dataset info in the README:
  - [wildanunhasanah/skin-acne-analyzer](https://github.com/wildanunhasanah/skin-acne-analyzer)
  - [AsyrofiAnam/Klasifikasi_Kulit_Wajah](https://github.com/AsyrofiAnam/Klasifikasi_Kulit_Wajah)
  - [Soviahrp/Aplikasi-Face-Detection](https://github.com/Soviahrp/Aplikasi-Face-Detection)
  - [SitiMaijah/adara-skincare](https://github.com/SitiMaijah/adara-skincare)
  - [AdityaRzkyD/API-Model-Deteksi-Jenis-Kulit-Wajah](https://github.com/AdityaRzkyD/API-Model-Deteksi-Jenis-Kulit-Wajah)
  - [elyAndiFransius/WebDeteksiJenisKulitDeepLearning](https://github.com/elyAndiFransius/WebDeteksiJenisKulitDeepLearning)
  - [krisdiani/CekToneWajah-JenisKulit](https://github.com/krisdiani/CekToneWajah-JenisKulit)
  - [Dhamizan/Deteksi_Jerawat](https://github.com/Dhamizan/Deteksi_Jerawat)
  - [ba-cospersin/Deteksi-Tingkat-Keparahan-Jerawat](https://github.com/ba-cospersin/Deteksi-Tingkat-Keparahan-Jerawat)
  - [zandiirfan37/AcneScan](https://github.com/zandiirfan37/AcneScan)
  - [Irfanlqmn/acnelens-ai](https://github.com/Irfanlqmn/acnelens-ai)
- Many "jenis kulit" repos are rule-based expert systems (questionnaire, Certainty Factor / Dempster-Shafer), with no images. Examples: [BagusRahmatzr/Sistem-Pakar-Kulit](https://github.com/BagusRahmatzr/Sistem-Pakar-Kulit), [Aryobudipratama/skinonty-web](https://github.com/Aryobudipratama/skinonty-web), [wahidnurrohman/metode-certainty-factor-sistem-pakar-kulit](https://github.com/wahidnurrohman/metode-certainty-factor-sistem-pakar-kulit).

### Inferences
- The Indonesian student ecosystem recycles the same scraped sets. A "new" Indonesian repo does not mean new data. The shakyadissanayake set is the de-facto standard, which explains why accuracy of ~0.5 on real users is common.
- AFASkin-ML's grouped-split approach (split by photo group, one photo per group in val/test) is a useful leakage-control reference for Beeuty.

### Gaps
- The GitHub search API hit its unauthenticated rate limit. These queries returned no data: "jerawat cnn", "klasifikasi jerawat", "kulit wajah cnn", "skin type cnn oily dry normal", "skin type bangkit capstone", "skincare recommendation skin type bangkit". Code inside repos (notebooks with `kaggle datasets download` lines) was not searched, because code search needs authentication.

## Roboflow Universe projects from Indonesian authors (acne / skin type)

### Takeaway
Many Indonesian-workspace Roboflow projects exist (names like "jerawat", "skripsi", "Jenis Kulit Wajah", "berminyak/kering" classes). **None could be opened.** Roboflow returned HTTP 403 to WebFetch, and a curl fetch was blocked by the session's permission policy. Image counts, classes, licenses and sources below come from search-engine snippets only and are **unverified**.

### Cited Findings
- Search snippets only, unverified:
  - "Jenis Kulit Wajah" by Gunawan Selayar: snippet says CC BY 4.0, no description published, image count not shown — [Roboflow](https://universe.roboflow.com/gunawan-selayar-xjkcv/jenis-kulit-wajah-k0oyf)
  - "Human SkinType Classification" (Deep L - Project): classes normal, berminyak, combination, dry, kering; snippet mentions version 2 with 10,677 images. The mixed Indonesian/English class names suggest a merge of an Indonesian set with an English set — [Roboflow](https://universe.roboflow.com/project-deep-l/human-skintype-classification-agc5e)
  - "Skinanalyze" (5 Bersaudara): dry/normal/oily — [Roboflow](https://universe.roboflow.com/5-bersaudara-aeejb/skinanalyze-zzpdo)
  - Same workspace, "klasifikasi-jenis-kulit-wajah-moni" (SkinMoni v11), cited by AFASkin-ML — [Roboflow](https://universe.roboflow.com/5-bersaudara-aeejb/klasifikasi-jenis-kulit-wajah-moni-yq7jl)
  - "Skin Type Classification" (M Rizki Fatihah): Dry/Normal/Oily/Unlabeled — [Roboflow](https://universe.roboflow.com/m-rizki-fatihah/skin-type-classification-vy8ov)
  - Other skin-type projects with possibly Indonesian authors: [liatinaja/skin_types](https://universe.roboflow.com/liatinaja/skin_types-qpmpi), [ciputra-0oj4z/skin-classification](https://universe.roboflow.com/ciputra-0oj4z/skin-classification-crpgh) (workspace name suggests Universitas Ciputra)
- Acne projects from Indonesian workspaces (search snippets only):
  - [siti-nurhaliza-gj78n/dataset-jerawat](https://universe.roboflow.com/siti-nurhaliza-gj78n/dataset-jerawat)
  - [skripsi-t886i/jerawat-gksjj](https://universe.roboflow.com/skripsi-t886i/jerawat-gksjj)
  - [skripsijerawatviranti/skripsi_jerawat](https://universe.roboflow.com/skripsijerawatviranti/skripsi_jerawat)
  - [ai-jerawat-dan-komedo/jjerawat](https://universe.roboflow.com/ai-jerawat-dan-komedo/jjerawat) (10 classes incl. Papules/Pustule/Whitehead/Nodule)
  - [acne-a0moy/deteksi-jerawat](https://universe.roboflow.com/acne-a0moy/deteksi-jerawat): workspace snippet "7 projects · 8.07k images"
  - [capstone-7x5vm/jerawat](https://universe.roboflow.com/capstone-7x5vm/jerawat-x6jct)
  - [dataset-jerawat/capstone](https://universe.roboflow.com/dataset-jerawat/capstone-bjc8v) (Acne/Dark Circles/Wrinkles)
- [facial-skin-dataset/face-skin-diseases](https://universe.roboflow.com/facial-skin-dataset/face-skin-diseases): Indonesian class names (eksim, panu, herpes, rosacea) match the dinartas/skin-90 label set, so it is likely the same scraped source.
- [yohanes-nuwara/face-skin-health](https://universe.roboflow.com/yohanes-nuwara/face-skin-health): 13 classes, 870 images, CC BY 4.0, per AFASkin-ML's README (not opened) — [AFASkin README](https://github.com/fauzanaziz0098/AFASkin-ML/blob/HEAD/Dataset/README_datasets.md)

### Inferences
- From the Kaggle evidence: Roboflow exports re-uploaded to Kaggle (igecko EBN3, indahlestari23, dilaaurafutri) all turned out to be scraped or merged sets. So Indonesian Roboflow skin-type projects are most likely the same scraped images, re-annotated. Treat them as unverified until someone opens each page and checks the image source and duplicates against shakyadissanayake.

### Gaps
- To verify any Roboflow project, open it in a browser while logged in, or use the Roboflow API with the user's own key: `https://api.roboflow.com/<workspace>/<project>?api_key=...`. Record image count, classes, license, and a sample of images. This was not done here.

## Other sources found incidentally (Zenodo)

### Cited Findings
- Zenodo record 19845729, "Facial Image Analysis System Using Deep Learning Techniques for the Identification of Redness, Acne, and Dark Circles…". Authors: Nurcahya, Immanuel, Satria, Yulianto (all **Binus University**). CC-BY-4.0. Published 2026-04-28. A single 25.6 MB file, `Facial Images.xlsx`, which I downloaded and inspected. It is a 40-row sample sheet with embedded images. The "Sumber" column says roboflow (Dark circle 10, Redness 10) or mendeley (Acne 7, Hyperpigmentation 7, Vitiligo 6). These are re-used public images, not Indonesian captures — [Zenodo](https://zenodo.org/records/19845729)

### Gaps
- Mendeley Data, figshare and Indonesian university repositories (Garuda, eprints) were not systematically searched. That is outside this assignment's repository scope and probably covered by another researcher.

## Summary verdict

| Dataset | Indonesian faces? | Usable for Beeuty skin type? |
|---|---|---|
| gitarahma/data-kulit | Original capture, likely Indonesian (Lk/Pr naming), but microscope skin patches | No (domain mismatch); maybe auxiliary |
| igecko family (5 sets) | Indonesian labels; images scraped/video screenshots, ethnicity mixed | No (noise, no subject IDs, pre-augmented) |
| dilaaurafutri (2 sets) | No; 274-file overlap with shakyadissanayake + stock + AI images | No (leakage with current data) |
| deayulianisabrina 7-masalah-kulit-indonesia | No; Pinterest/AI images seen | No |
| kukuhprakoso ScanCare, dwikrisda | Scraped (Bing OIP, Halodoc, screenshots) | No (acne only) |
| andianisah warna-kulit | Scraped press photos, 100 imgs | No (tiny, scraped, tone only) |
| ihlasulamal, tiswan14 | Unknown origin | Acne/conditions only; unverified |
| HF (all) | None found | n/a |
| Roboflow Indonesian projects | Unverified (pages blocked) | Unverified |
