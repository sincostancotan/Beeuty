# Indonesian-subject facial skin datasets (skin type, acne, skin condition, tone): literature and data availability

Research date: 2026-12-18. Scope: datasets of FACE photos of INDONESIAN subjects with skin-type / acne / condition labels, plus non-ML Indonesian dermatology studies usable for label definitions or class priors.
Verification legend: **[V]** = read on the primary page or full text. **[S]** = seen only in a search-engine snippet or summary, not opened. **[U]** = not checked.

---

## Q1. Which peer-reviewed / indexed papers hold face-photo datasets of Indonesian subjects, and how credible are their labels?

### Takeaway
Only two datasets of Indonesian faces have clinical-grade collection and ethics approval, and neither is public. (1) **Sitohang et al. 2026, PLOS ONE**: 1,950 adults at 13 dermatology residency centres, 5-view iPhone photos, Baumann (BSTI-Ina 2022) questionnaire labels. Access is on request via the UI IMERI Big Data Center. (2) **Du et al. 2022, Skin Research and Technology**: 419 Jakarta women, VISIA-CR photos, Sebumeter, dermatologist grading. Access is on request from the corresponding author (Unilever). Almost every Indonesian informatics-journal paper (SINTA-type venues) trains on Kaggle or Roboflow images, not on Indonesian subjects it collected itself, and none releases data.

### Cited Findings

**Tier A: clinical, Indonesian subjects, ethics-approved (highest credibility)**

1. **Sitohang IBS, Nilasari H, Widaty S, Jusuf NK, Yenny SW, Kurniawati Y, et al. (2026). "The mapping of Indonesian skin type based on the Baumann Skin Type Indicator – Indonesia (BSTI-Ina) 2022: A multicenter study." PLoS One 21(11): e0363375. DOI 10.1371/journal.pone.0363375. Published 25 Nov 2026.** [V] — [PLOS ONE](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0363375)
   - Subjects: 1,950 participants, 150 from each of 13 dermatology-venereology residency institutes across Indonesia (Sumatra, Java, Sulawesi, Bali, and others). 70.7% female, median age 31. Ages 18–59, Fitzpatrick III–V. Collected 1 Mar 2024 – 1 May 2025. [V] — [PLOS ONE](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0363375)
   - Images: photographed after facial cleansing in 5 views (front, right, left, left oblique, right oblique). Cameras were iPhone 12/13/14 in manual mode, "Positioning and lighting of subjects were consistent." Total image count not stated (about 5 × 1,950 = 9,750 by inference). [V] — [PLOS ONE](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0363375)
   - Labels: **self-report questionnaire** (BSTI-Ina 2022). The paper does not use dermatologist visual grading or instruments for the label. The authors state as a limitation that "skin types were assessed using the BSTI-Ina 2022 questionnaire without objective instr[uments]". They also state: "To date, no gold standard for skin-type determination exists in Indonesia." [V] — [PLOS ONE](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0363375)
   - Ethics: Health Research Ethics Committee, FK Universitas Indonesia, KET-174/UN.2F1/ETIK/PPM.00.02/2023. Registered as ClinicalTrials.gov NCT05844904. [V] — [PLOS ONE](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0363375); [ClinicalTrials.gov](https://clinicaltrials.gov/study/NCT05844904)
   - AI model: the labelled photos went to the Big Data Center (BDC), IMERI FKUI, "for development and training of an AI machine learning model over a 28 weeks period. The AI related analyses were beyond the scope of the present manuscript and will be reported separately." **No model or metrics have been published yet.** [V] — [PLOS ONE](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0363375)
   - Data availability: "cannot be shared publicly due to ethical and confidentiality considerations … available upon reasonable request to researchers who meet the requirements for access to confidential research data." Send requests to the Big Data Center, IMERI, Universitas Indonesia, **bdc.imeri-idealab@ui.ac.id**. "The authors are unable to provide the data directly." [V] — [PLOS ONE](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0363375)
   - Funding: grant from Paragon Technology and Innovation (Indonesian cosmetics company). The paper states the funder had no role. [V] — [PLOS ONE](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0363375)
   - PI: Prof. Dr. dr. Irma Bernadette S. Sitohang, SpKK(K), Head of Cosmetic Dermatology Division, FKUI / RSCM Jakarta. Collaborators: PERDOSKI (Indonesian Society of Dermatology and Venereology), Kolegium Dermatologi, IMERI. The ClinicalTrials record lists IPD sharing as "UNDECIDED". [V] — [ClinicalTrials.gov NCT05844904](https://clinicaltrials.gov/study/NCT05844904)

2. **Du Y, Doraiswamy C, Mao J, Zhang Q, Liang Y, Du Z, Vasantharaghavan R, Joshi MK. (2022). "Facial skin characteristics and concerns in Indonesia: A cross-sectional observational study." Skin Research and Technology (Wiley; PubMed/Scopus-indexed). DOI 10.1111/srt.13189. PMID 35785442, PMCID PMC9907585.** [V] — [PMC full text via NCBI](https://pmc.ncbi.nlm.nih.gov/articles/PMC9907585/); [Wiley](https://onlinelibrary.wiley.com/doi/full/10.1111/srt.13189)
   - Subjects: 419 Indonesian females aged 20–60 (420 recruited) in Jakarta, 26 Jun – 31 Aug 2018. Roughly 50 per 5-year band, balanced for hijab and non-hijab. [V]
   - Images: VISIA-CR (Canfield) whole-face images in front, left 45° and right 45° views, under 5 lighting modes (S1, S2, CP, PP, UVNF). Taken after a mild soap-bar wash and 15 min acclimatisation at 20–22 °C and 45–55% RH. [V]
   - Labels/measurements: trained dermatologists graded colour, radiance, hyperpigmentation, evenness, pores, lines/wrinkles, melasma, solar lentigines, seborrheic keratosis, PIH and acne. Instruments: Corneometer CM 825 (cheek hydration), Sebumeter (Courage + Khazaka; sides of forehead, **measured 6 h after face wash**), DermaLab TEWL, Minolta CM2600d spectrophotometer, cutometer elasticity (R2/R7). Proprietary Unilever image analysis was run on the VISIA images. Execution site: "BE lab Jakarta". [V]
   - Ethics: protocol approved by the ethics committee of the Faculty of Medicine, University of Indonesia. Informed consent included agreement that images could be used for further research analysis by the study team. [V]
   - No ML classifier is reported. It is a descriptive study. [V]
   - Data availability: "available from the corresponding author upon reasonable request." [V]
   - Note: one search-engine summary claimed this study had "25 subjects / 21 volunteers". The full text contradicts that: it reports 419 completers. Treat the 25/21 figure as an aggregator error.

3. **Lee M, Jung Y, Kim E, Lee HK. (2017). "Comparison of skin properties in individuals living in cities at two different altitudes: an investigation of the environmental effect on skin." Journal of Cosmetic Dermatology. DOI 10.1111/jocd.12270. PMID 27616042.** [V abstract] — [Europe PMC record / abstract](https://europepmc.org/article/MED/27616042)
   - Reanalysis of earlier data: 136 healthy Sundanese Indonesian females aged 20–34, 49 in Jakarta and 87 in Bandung. Measurements: C+K Corneometer, Sebumeter, pH meter, Cutometer, Delfin Vapometer (TEWL), Minolta spectrophotometer (L*a*b*). Jakarta women had higher forehead sebum and redness. Bandung women had higher pH, lighter colour and more elasticity. [V abstract]
   - Facial photos and data availability: not stated in the abstract. [U]

4. **Batubara et al. (with Sitohang, Widaty, Nilasari, Kekalih, Chairunnisa) (2026). "Validity, reliability, and comparison of the Indonesian version of two Baumann Skin Type Indicator (BSTI) questionnaires." PLOS ONE. DOI 10.1371/journal.pone.0343028; PMID 41926383.** [V] — [PLOS ONE](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0343028); [PubMed](https://pubmed.ncbi.nlm.nih.gov/41926383/)
   - 150 adult respondents completed the questionnaire online, plus 30 in the pre-final phase. **This study has no photos.** Construct validity was –0.037 to 0.751 for BSTI 2006 and 0.231 to 0.685 for BSTI 2022. Agreement between the two versions was ICC 0.435. Same ethics number, KET-174/UN2.F1/ETIK/PPM.00.02/2023. Data availability: "All relevant data are within the manuscript and its Supporting Information files." [V]
   - Relevance: it validates the label instrument (BSTI-Ina) used for the 1,950-subject photo set. The moderate inter-version ICC shows that questionnaire labels are noisy.

**Tier B: Indonesian informatics journals (SINTA-type venues). Data mostly NOT from Indonesian subjects.**

5. **Irmayana A, Yudia A, Rozi MAF, Suarga S. (2026). "Optimasi Rekomendasi Produk Kesehatan Kulit Melalui Klasifikasi Citra Wajah Menggunakan Arsitektur MobileNetV2." BUSITI (Universitas Muslim Indonesia), v7i4. DOI 10.33096/busiti.v7i4.3476.** [V abstract] — [BUSITI](https://jurnal.fikom.umi.ac.id/index.php/BUSITI/article/view/3476)
   - 3 classes (dry / normal / oily). MobileNetV2 transfer learning. Test set of 350 images: accuracy 89%, macro P/R/F1 0.89. **External validation on "95 citra rujukan dokter dari luar dataset pelatihan" (95 doctor-referred images from outside the training set): accuracy 79%.** Dry was the hardest class. [V abstract]
   - Training-data source, the doctor's identity and clinic, subject ethnicity, ethics, and availability are not in the abstract. [U]
   - This is the only Indonesian skin-type paper found that reports an external, doctor-labelled check. The 10-point drop from 89% to 79% shows how much accuracy falls outside the training distribution.

6. **Agustina DA (Universitas Muhammadiyah Ponorogo) (2024). "Klasifikasi Citra Jenis Kulit Wajah dengan Algoritma CNN ResNet-50." Jurnal Riset Sistem Informasi 1(3): 1–7. DOI 10.69714/13sbby24.** [V journal page] — [Journal page](https://journal.smartpublisher.id/index.php/jissi/article/view/126)
   - 1,119 images in 3 classes (normal / dry / oily). Reported accuracy 0.9986 and loss 0.0040. The author admits overfitting from unbalanced data. Data source is not stated on the journal page. A search summary said Kaggle [S]. No availability statement. Low credibility: near-100% accuracy on a small, unbalanced set.

7. **Kurniawan A, Sari DP, Wijanarko Y, Sabara G (Politeknik Negeri Sriwijaya) (2025). "Development of a Raspberry Pi 4-Powered IoT System for Acne-Prone Skin Health Monitoring." IJAIDM 8(2): 489–497. DOI 10.24014/ijaidm.v8i2.36997.** [V full text] — [IJAIDM PDF](https://ejournal.uin-suska.ac.id/index.php/IJAIDM/article/download/36997/pdf)
   - 4,092 images, YOLOv8. Skin types: normal / oily / dry. Acne types: blackheads / papules / pustules / nodules. "The dataset used in this study was obtained from the Roboflow platform." **These are not Indonesian subjects it collected itself.** [V]

8. **Pinasty S, Hakim RBF (Universitas Islam Indonesia) (2025). "Automatic Detection of Acne Types Using the YOLOv5 Method." IJAIDM 8(1): 236–248. DOI 10.24014/ijaidm.v8i1.35617.** [V abstract page] — [IJAIDM](https://ejournal.uin-suska.ac.id/index.php/IJAIDM/article/view/35617)
   - 1,230 images "collected directly from faces with acne", labelled on Roboflow by the authors (not by dermatologists, as far as stated). Reported mAP of about 87.6%. The page does not say where the subjects came from. Page says "Download data is not yet available." [V]

9. **Telkom University microscopic-image line (supervisor Sofia Saidah and colleagues; e-Proceeding of Engineering / Telkom repository).** [S] — [Telkom repository: modified CNN](https://repository.telkomuniversity.ac.id/pustaka/181298/klasifikasi-jenis-kulit-wajah-menggunakan-modifikasi-convolutional-neural-network-cnn-.html); [MobileNet](https://openlibrary.telkomuniversity.ac.id/pustaka/files/181524/jurnal_eproc/deteksi-jenis-kulit-wajah-menggunakan-convolutional-neural-network-arsitektur-mobilenet.pdf); [EfficientNet-B0](https://repository.telkomuniversity.ac.id/pustaka/files/181300/jurnal_eproc/klasifikasi-jenis-kulit-wajah-menggunakan-metode-covolutional-neural-network-cnn-efficientnet-b0.pdf)
   - 4 classes (normal / dry / oily / combination) from **microscopic close-ups** (Dino-Lite or similar, including 40x zones on forehead, nose, chin and cheek), not selfies. Dataset sizes reported in summaries: 1,560 images (modified CNN) and 1,600 images (Saidah et al. 2021; Zakiah, Patmasari, Saidah 2021, GoogleNet, best accuracy 99.69%). These figures come from the Kusumaningrum & Muhimmah review [V], which cites them — [JTIIK review PDF](https://jtiik.ub.ac.id/index.php/jtiik/article/download/6955/pdf/31112)
   - The PDFs sit behind the Telkom login wall, so how labels were assigned is unverified. [U] Not transferable to phone face photos.

10. **Hasanah RL, Rianto Y, Riana D (2022). Acne vulgaris type identification in face images (K-Means segmentation, GLCM features, ELM classifier). Rekayasa 15(2), Universitas Trunojoyo.** [S] — [DOAJ](https://doaj.org/article/1450a972b9044f688c8778fdfc542e41); [PDF](https://journal.trunojoyo.ac.id/rekayasa/article/download/14580/7011)
    - A related ResearchGate item, "The Identification System of Acne Type on Indonesian People's Face Image" (2020), reportedly used "close-up face images that have acnes, collected randomly from the Internet" [S]. Author attribution between the two is unconfirmed. [U] — [ResearchGate](https://www.researchgate.net/publication/341711121_The_Identification_System_of_Acne_Type_on_Indonesian_People%27s_Face_Image)

11. **Small primary-data skin-type studies (Indonesian subjects, tiny n).** [S]
    - J-PTIIK (Universitas Brawijaya): "Ekstraksi Ciri pada Klasifikasi Tipe Kulit Wajah Menggunakan Metode Local Binary Pattern." 112 face images of women "diperoleh dengan mengambil data secara langsung di lapangan (data primer)" (collected directly in the field, primary data). Best accuracy 84.62%. [S] — [J-PTIIK](https://j-ptiik.ub.ac.id/index.php/j-ptiik/article/view/6072)
    - A study with 30 respondents whose skin type was assigned by a "dokter aestetika" (aesthetic doctor) into dry / normal / oily. [S]
    - "Identifikasi Jenis Kulit Wajah Menggunakan K-Nearest Neighbor": 35 respondents via questionnaire, labelled by an expert ("pakar"). [S] — [ResearchGate](https://www.researchgate.net/publication/368384185_Identifikasi_Jenis_Kulit_Wajah_Menggunakan_K-Nearest_Neighbor)
    - For all three: authors, labeller credentials and availability are unverified (fetch blocked). None states public release.

12. **Kusumaningrum SD, Muhimmah I (Universitas Islam Indonesia) (2023). "Analisis Faktor dan Metode untuk Menentukan Tipe Kulit Wajah: Tinjauan Literatur." JTIIK 10(4): 753–762. DOI 10.25126/jtiik.2023106955.** The PDF header says "Akreditasi KEMENRISTEKDIKTI No. 36/E/KPT/2019". [V full text] — [JTIIK PDF](https://jtiik.ub.ac.id/index.php/jtiik/article/download/6955/pdf/31112)
    - Scoping review of facial skin-type image studies, mostly Indonesian. Notes that determining skin type has required "keterampilan dokter atau tenaga kesehatan dengan dibantu alat yang mahal" (doctor's or health worker's skill, helped by expensive tools). Calls for more balanced datasets and the full 4-class scheme including combination. Cites ZAP Beauty Clinic and MarkPlus 2018 survey data: of 17,889 Indonesian women, 34.1% reported excess oil and 59.7% of women aged 18–23 reported acne or comedones. That is industry survey data, not peer-reviewed. [V]

### Inferences
- **Credibility ranking for Beeuty:** (1) Sitohang 2026 BSTI-Ina photo set: largest, multi-island, standardised phone photos (close to Beeuty's own input), ethics approved, but questionnaire labels and on-request only. (2) Du 2022: best label quality (Sebumeter + dermatologists + VISIA), but women in Jakarta only, VISIA images rather than phone images, and industry-held (Unilever). (3) Lee 2017: instrument data only, no confirmed images. Then (4) BUSITI 2026 for its doctor-referred external check. Everything else is Kaggle or Roboflow repackaging, or tiny unreleased sets.
- The Sitohang dataset is the only realistic route to Indonesian face photos with skin-type labels. A request to bdc.imeri-idealab@ui.ac.id must come from researchers who "meet the requirements for access to confidential research data". A student project would likely need a supervisor or institutional data-use agreement. Approval is uncertain.
- BSTI's O/D axis is a self-perception questionnaire, so a photo model trained on it learns to predict what users believe about their skin, not measured sebum. Beeuty should present it as an "indication", not a diagnosis.
- Reported accuracies of 93–99.9% in Tier-B papers come from small, Kaggle-derived, often leaky splits. The one external doctor-labelled check (79%) is a more honest benchmark.

### Gaps
- SINTA ranks of BUSITI, Jurnal Riset Sistem Informasi, IJAIDM, J-PTIIK and Rekayasa were not checked. Garuda (garuda.kemdikbud.go.id) did not resolve from this machine, and SINTA was not queried. [U]
- Venues named in the brief were not searched one by one: JUITA, RESTI, JITEKI, Ultimatics, Telematika, Kinetik, MATRIK, JOIV, IJAIN. They may hold more papers, but the overall search pattern suggests they also rely on Kaggle or Roboflow data.
- University repositories (UGM, ITS, BINUS, Unair, Udayana theses) were not searched individually.
- The Sitohang AI-model paper (BDC IMERI) is announced but not yet published. Its metrics are unknown.

---

## Q2. Do any have dermatologist (Sp.KK / Sp.DVE) labels or skin-analyzer / sebumeter measurements, and at which hospital?

### Takeaway
Yes, but only in clinical (non-ML) studies. Du 2022 has dermatologist grading and a Sebumeter, under the FKUI ethics committee, executed at BE lab Jakarta. Sitohang 2026 was run by SpKK-led residency centres (FKUI/RSCM plus 12 university hospitals), but its label is a questionnaire. No Indonesian ML paper found uses Sebumeter or Corneometer ground truth for face photos.

### Cited Findings
- Du 2022: "trained dermatologists" graded the photos. Sebumeter (C+K) on the forehead 6 h post-wash, Corneometer CM 825, and VISIA-CR. Ethics: FK Universitas Indonesia. Execution: "Djamaludin, M and team, BE lab Jakarta". [V] — [PMC9907585](https://pmc.ncbi.nlm.nih.gov/articles/PMC9907585/)
- Sitohang 2026: 13 dermatology-venereology residency institutes. The ClinicalTrials record lists study directors at FKUI, USU, Undip, Unhas, Unsrat, Udayana, Unpad, Unair, Unsri, Unand and others. PI is a SpKK(K) at FKUI/RSCM. Label is BSTI-Ina 2022 questionnaire, with no objective instrument. [V] — [ClinicalTrials.gov](https://clinicaltrials.gov/study/NCT05844904); [PLOS ONE](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0363375)
- Lee 2017: C+K Sebumeter, Corneometer and Cutometer on 136 Sundanese women in Jakarta and Bandung. [V abstract] — [Europe PMC](https://europepmc.org/article/MED/27616042)
- Irmayana 2026 (BUSITI): 95 "doctor-referred" images used only for validation. Doctor specialty and clinic not stated in the abstract. [V abstract] — [BUSITI](https://jurnal.fikom.umi.ac.id/index.php/BUSITI/article/view/3476)
- Kurniawan 2025 frames its system as a "Smart Skin Analyzer Detector" but uses Roboflow images. It has no instrument ground truth. [V] — [IJAIDM PDF](https://ejournal.uin-suska.ac.id/index.php/IJAIDM/article/download/36997/pdf)
- An Indonesian expert-system paper collected symptom data (no images) by observation at "Klinik Dr. Rointan Simanungkalit, Sp. KK". [S] — [ResearchGate](https://www.researchgate.net/publication/334302404_Sistem_Pakar_Untuk_Mengidentifikasi_Jenis_Kulit_Wajah_dengan_Metode_Certainty_Factor)
- Web searches for dermatologist-annotated Indonesian facial acne image datasets returned only clinical acne studies. Examples: a mild acne vulgaris profile at a tertiary hospital in Surabaya (Unair, BIKK journal), and RSCM therapy records. No image dataset. [S] — [BIKK Unair](https://e-journal.unair.ac.id/BIKK/article/view/45715)

### Inferences
- If Beeuty needs instrument-anchored labels, the defensible approach is to cite Du 2022 and Lee 2017 for Indonesian sebum norms and the Sebumeter thresholds. A public Indonesian photo set with Sebumeter labels does not exist.

### Gaps
- Whether the 95 BUSITI reference images came from a SpKK and what clinic they came from. Full text not read.
- No Indonesian acne-grading (IGA / Lehmann / Hayashi) photo dataset was found. Absence is not proof: Garuda was not reachable.

---

## Q3. Repository search (Mendeley Data, Data in Brief, Zenodo, Figshare, Harvard Dataverse, RIN/BRIN Dataverse)

### Takeaway
No public dataset of Indonesian-subject facial skin-type or acne photos was found in any repository checked. Zenodo was checked by API with 7 queries and returned nothing relevant. Mendeley Data's public API was not reachable without a login, so it is checked only via web search: the hits were non-Indonesian.

### Cited Findings
- Zenodo API (`zenodo.org/api/records`) with the queries "indonesia skin", "jerawat", "acne indonesia", "facial skin indonesia", "skin type face", "wajah" and "kulit wajah". Hits were only cosmetology or clinical papers (e.g., acne mask formulations, makeup studies). No image datasets. [V, own query, 2026-12-18]
- Mendeley Data: `data.mendeley.com/public-api/datasets` returned "Cannot GET". The site needs JavaScript or OAuth. **Unverified.** Web search surfaced only non-Indonesian datasets:
  - "Multi-Class Skin Disease Image Dataset with Severity Levels" (acne/eczema, mild to severe) [S] — [Mendeley](https://data.mendeley.com/datasets/6sjcrtg54p/1)
  - "Skin Disease Classification Dataset" (Acne levels 1–3) [S] — [Mendeley](https://data.mendeley.com/datasets/3hckgznc67/1)
  - "Dermatological Conditions Image Dataset for Skin Lesion Classification" [S] — [Mendeley](https://data.mendeley.com/datasets/9spyh3n2nc/1)
  - None is described as Indonesian.
- Data in Brief: web searches found no Indonesian facial skin or acne dataset article. [S]
- Figshare, Harvard Dataverse and RIN Dataverse (data.brin.go.id) were not queried. [U]

### Inferences
- Indonesian Tier-B papers that say "Roboflow" or "Kaggle" are probably reusing the same few public sets (e.g., the Kaggle "Oily, Dry and Normal Skin Types" set). These are web-scraped and of unknown ethnicity, so they add no Indonesian-specific signal.

### Gaps
- Mendeley Data needs a manual browser search for "indonesia skin", "jerawat", "wajah", "skin type". RIN Dataverse and Figshare need the same. These checks were not done here.

---

## Q4. Non-ML Indonesian dermatology studies usable for label definitions or class priors

### Takeaway
Indonesian skin leans oily. BSTI-Ina mapping (n=1,950): **oily 57.8% vs dry 42.2%** (questionnaire). Instrumented data: mean forehead sebum of about **155–160 µg/cm²** in Jakarta women aged 20–50, falling to about 105 at 51–60. Du 2022 reports this as significantly higher than in Chinese women and in eight other Asian cities. The Fitzpatrick range is III–V, mostly IV.

### Cited Findings
- BSTI-Ina 2022, n=1,950, 13 centres:
  - Oily 1,128 (57.8%) vs dry 822 (42.2%). Sensitive 67.5%, pigmented 61.4%, wrinkle-prone 87.3%. [V] — [PLOS ONE e0363375](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0363375)
  - Most common combined types: OSPW 22.2%, DSPW 18.6%, OSNW 13.1%. Males most often OSNW (24.4%), females most often DSPW (24.0%), p=0.001. [V] — [PLOS ONE e0363375](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0363375)
  - Wide spread across centres: dry was most common at institution 8 (54%), oily dominant at institution 13 (71.3%). [V] — [PLOS ONE e0363375](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0363375)
- Du 2022, 419 Jakarta women:
  - Sebum in µg/cm², mean ± SE: 154.7 ± 8.7 (20–30 y), 160.2 ± 7.8 (31–40), 152.9 ± 11.6 (41–50), 104.6 ± 11.5 (51–60), p=0.0008. Measured on the forehead 6 h after washing. "At 160 μg.cm−2, sebum content in this study population was significantly higher than that reported in Chinese women and eight Asian cities." [V] — [PMC9907585](https://pmc.ncbi.nlm.nih.gov/articles/PMC9907585/)
  - Hydration (Corneometer) was about 47–50 a.u. across ages. [V]
  - Acne prevalence (dermatologist-assessed) was 10% at 20–30 y, falling to 0.7% at 51–60 y. Melasma, PIH and seborrheic keratosis prevalence was above about 50% even at 20–30 y. [V]
  - Skin colour ranged from ITA type III (intermediate) to V (brown), "predominantly being type IV (tan)". [V]
- Lee 2017, 136 Sundanese women: low-altitude Jakarta residents had higher forehead sebum than high-altitude Bandung residents. Climate or altitude therefore shifts the prior. [V abstract] — [Europe PMC](https://europepmc.org/article/MED/27616042)
- A 2025 study of 147 university students in Lombok reported a mean sebum of 192.1 µg/cm² (mixed sex). [S, not opened] — [Jurnal Biologi Tropis](https://jurnalfkip.unram.ac.id/index.php/JBT/article/download/9195/5679)
- Sebumeter thresholds (manufacturer, device-specific, not Indonesian norms), per search summary: oily above 220 µg/cm² on the forehead or above 180 on the cheek; dry below 100 on the forehead or below 70 on the cheek. [S] Primary C+K literature list: [Courage+Khazaka Sebumeter studies PDF](https://www.courage-khazaka.com/images/Downloads/Studien/Studies_Sebumeter.pdf). Exact thresholds not confirmed in a primary source.
- Sitohang 2026 inclusion criterion: Fitzpatrick III–V, which supports III–V as the target range for Indonesian users. [V] — [PLOS ONE](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0363375)

### Inferences
- Class priors for a binary oily-vs-dry indication in Indonesia: about 58/42 (questionnaire-based). For normal / oily / dry / combination there is no Indonesian instrumented 4-class distribution. BSTI is binary on the O/D axis.
- Under the manufacturer thresholds above (unconfirmed), a mean forehead sebum of about 155–160 µg/cm² would sit in the "normal" band. Du 2022 measured at 6 h post-wash, so the timing protocol strongly affects any label derived from it.
- A model trained mostly on Caucasian Kaggle images will meet more PIH and melasma on Indonesian faces (above 50% prevalence in young women). That may confuse "oily / acne" cues. The model should be evaluated on Fitzpatrick III–V faces.

### Gaps
- No Indonesian study gives the share of combination skin from instruments.
- The Lombok 2025 study was not opened. Its full method and the sebumeter site are unverified.
- Southeast Asian secondary note: a Malaysian facial skin-texture dataset for machine learning (Multimedia University) appeared in search. Not opened, details unverified. — [MMU SHDL](https://shdl.mmu.edu.my/15484/)
