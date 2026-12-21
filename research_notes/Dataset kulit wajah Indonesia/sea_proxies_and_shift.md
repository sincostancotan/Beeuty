# SEA / Fitzpatrick III–V facial skin datasets as an Indonesian proxy, and domain shift across skin tones

Verification legend: **[V]** = read on a primary page (paper abstract, dataset page, or API). **[S]** = only in a search-result summary, primary page not opened. **[U]** = from background knowledge, not checked in this session. Do not cite [U] items without checking them first.

## Q1. Are there SEA / South Asian facial datasets with oily/dry/normal/combination labels or acne grading, and what are the access terms?

### Takeaway
No public, dermatologist-labelled facial skin-type dataset from Malaysia, Thailand, Vietnam, the Philippines, Singapore or Indonesia turned up. The closest proxy is Malaysian work from Multimedia University (MMU): MFSTD and a YOLOv5 study. Its skin types come from a questionnaire (Baumann-style) or are inferred from detections, not from instruments, and its access and licence are unclear. India has a dermatologist-labelled *disease* dataset (DermaCon-IN), not a skin-type dataset.

### Cited Findings
- **Malaysian YOLOv5 facial skin analysis.** Gan, Ooi, Pang, Tay, Yeo. *Journal of Informatics and Web Engineering* 3(2), 13 Jun 2024. DOI 10.33093/jiwe.2023.3.2.1. The dataset is "solely of facial images of Malaysian skin". YOLOv5 detects acne, pigment, enlarged pores, uneven skin and blackheads. Skin type (normal/oily/sensitive/dry) is then *derived from the detections*. The page gives no dataset size, no labeller, no subject count, no ethnic breakdown and no dataset licence. The article itself is CC BY-NC-ND 4.0. [V] — [JIWE article page](https://journals.mmupress.com/index.php/jiwe/article/view/796)
- **Malaysian Facial Skin Texture Dataset (MFSTD).** Yeo, Ooi, Pang (MMU), 2025. Built because "no publicly available dataset supports facial skin type classification for research purposes". Targets the Baumann Skin Type System with few-shot learning. MFSTDv1 is balanced and covers controlled and uncontrolled environments. MFSTDv2 adds diversity, annotations and preprocessing. [S] — [MMU repository record](https://shdl.mmu.edu.my/15484/) (page returned HTTP 503 when fetched)
- MFSTD details that are **unverified**. One search summary said: 1,200 images, 300 per class (normal/dry/oily/sensitive), labels from a questionnaire-based typing system, participants Malay, Chinese and Indian. No primary URL was confirmed for these numbers. [S, unconfirmed] — related earlier paper: [IJASEIT 13(6) 2023, "Facial Skin Type Analysis Using Few-shot…"](https://ijaseit.insightsociety.org/index.php/ijaseit/article/download/19040/pdf_2602/46148)
- **DermaCon-IN (India).** Dermatological images from Indian patients, each annotated by board-certified dermatologists. Covers acne among many conditions. It is a disease dataset, not a skin-type (oily/dry) dataset. [S] — [ResearchGate record](https://www.researchgate.net/publication/392515200_DermaCon-IN_A_Multi-concept_Annotated_Dermatological_Image_Dataset_of_Indian_Skin_Disorders_for_Clinical_AI_Research)
- **Commercial collections.** Nexdata's "Facial Skin Defects Dataset" lists participants that include Southeast Asians. Acne is one of several defect categories. It is paid and not country-specific. [S] — [Nexdata](https://www.nexdata.ai/datasets/computervision/1052). Unidata sells a 639-image facial skin condition set; its provenance is not stated in the snippet. [S] — [Unidata](https://unidata.pro/datasets/facial-skin-condition-image-dataset/)
- **Other Asian acne datasets are East Asian.**
  - AcneSCU: 276 high-resolution facial images, 31,777 annotations, 10 lesion categories, Han Chinese patients only (per a review). [S] — [J Pers Med 2025 systematic review](https://doi.org/10.3390/jpm15060238)
  - Japanese standardized-image acne severity study. [S] — [PMC12511646](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12511646/)
  - XiangyaDerm: Chinese clinical disease images. [S] — [Semantic Scholar](https://www.semanticscholar.org/paper/XiangyaDerm:-A-Clinical-Image-Dataset-of-Asian-Race-Xie-He/aee5c4e8ed2b5c4abea8dcb3ffb808b649436d99)
  - Chinese online/offline acne grading evaluation. [S] — [Sci Rep 2024 s41598-024-84670-z](https://www.nature.com/articles/s41598-024-84670-z)
- **PLSBRACNE01.** 200 participants × 3 photos = 600 images. Country of origin not determined. [S] — [J Pers Med 2025 review](https://doi.org/10.3390/jpm15060238)
- No Malaysian, Thai, Vietnamese, Filipino or Singaporean facial *acne-grading* dataset was found in an extended search. [V, negative result] — searches logged in this session

### Inferences
- For an Indonesian app, the only near-ethnic proxy is the Malaysian MMU data. Malay is the ethnic group closest to many Indonesians. But its labels are questionnaire-based, and Q4 shows questionnaires correlate weakly with sebum. So it carries the same label-noise problem as the Kaggle set.
- Getting MFSTD most likely means emailing the MMU authors (Ooi Shih Yin / Pang Ying Han). No open download or licence was confirmed.

### Gaps
- MFSTD image counts, licence and download route are not verified (repository page down, HTTP 503).
- No Thai, Vietnamese, Filipino, Singaporean or Indonesian facial skin-type or acne datasets found. Not searched: local university repositories (UI, ITB, Chulalongkorn, NUS) or Indonesian Garuda/SINTA journals.

## Q2. Skin-tone-diverse dermatology datasets: facial skin-type labels? Fitzpatrick distributions? And ACNE04 / the Kaggle oily-dry-normal set?

### Takeaway
None of Fitzpatrick17k, DDI, SCIN or PAD-UFES-20 has facial oily/dry/normal labels. They are disease or lesion datasets with Fitzpatrick (and, for SCIN, Monk) tone labels. They are useful only for *auditing tone robustness*, not for training a skin-type classifier. ACNE04 and the Kaggle oily/dry/normal set report no Fitzpatrick distribution at all.

### Cited Findings
- **Fitzpatrick17k** (Groh et al., CVPR-W ISIC 2021). 16,577 clinical images, 114 conditions.
  - FST 1–2: 7,755. FST 3–4: 6,089. FST 5–6: 2,168. Unknown: 565.
  - FST labels came from Scale AI annotators: 2–5 per image by "dynamic consensus", checked against a 312-image gold standard labelled by a dermatologist, 72,277 annotations in total.
  - Hosted at github.com/mattgroh/fitzpatrick17k. The paper states no licence. No oily/dry labels.
  - [V] — [ar5iv 2104.09957](https://ar5iv.labs.arxiv.org/html/2104.09957), [CVF paper](https://openaccess.thecvf.com/content/CVPR2021W/ISIC/papers/Groh_Evaluating_Deep_Neural_Networks_Trained_on_Clinical_Images_in_Dermatology_CVPRW_2021_paper.pdf)
- **DDI (Diverse Dermatology Images, Stanford).**
  - 656 images, pathologically confirmed ground truth, diverse skin tones. [V] — [arXiv 2203.08807](https://arxiv.org/abs/2203.08807)
  - Curated retrospectively 2010–2020, stratified across FST I–VI. [S] — [arXiv 2305.05101](https://arxiv.org/pdf/2305.05101)
  - Not verified here: the per-group split (commonly cited as ~208 I–II / 241 III–IV / 207 V–VI) and that access is via Stanford AIMI under a research-use agreement. [U]
  - Lesion/disease labels only (malignant vs benign, diagnosis). No facial skin-type labels. [V]
- **Google SCIN** (Ward et al., *JAMA Netw Open* 2024;7(11):e2446615).
  - Collected Mar–Nov 2023 via Google Search ads targeting US mobile users.
  - Labels: dermatologist condition labels plus estimated FST (eFST) and estimated Monk Skin Tone (eMST).
  - 5,000+ contributions, 10,000+ images, data-use licence, on GitHub.
  - [S] — [JAMA Netw Open](https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2826506), [GitHub](https://github.com/google-research-datasets/scin), [Google Research blog](https://research.google/blog/scin-a-new-resource-for-representative-dermatology-images/)
  - Self-reported FST: I 8.64%, II 24.92%, III 30.39%, IV 19.63%, V 9.84%, VI 6.57%.
  - Dermatologist-estimated FST: I 7.55%, II 40.21%, III 32.76%, IV 13.64%, V 5.27%, VI 0.57%.
  - Self-report and dermatologist estimates differ greatly, especially for V–VI. [S, secondary] — [Dermatology Times](https://www.dermatologytimes.com/view/a-spotlight-on-scin-a-new-tool-from-google-and-researchers-at-stanford-medicine)
  - Google notes that neither scale was designed for retrospective estimation from images. [S] — [Google Research blog](https://research.google/blog/scin-a-new-resource-for-representative-dermatology-images/)
- **PAD-UFES-20** (Brazil, smartphone images). 2,298 images, 1,641 lesions, 1,373 patients.
  - Only 1,494 images (579 patients) carry FST metadata.
  - About 20× more light-skinned than dark-skinned cases.
  - Lesion dataset, no facial skin type.
  - [S] — [ar5iv 2007.00478](https://ar5iv.arxiv.org/html/2007.00478), [arXiv 2305.05101](https://arxiv.org/pdf/2305.05101)
- **ACNE04** (Wu et al., ICCV 2019, "Joint Acne Image Grading and Counting via Label Distribution Learning"). Face images labelled by dermatologists on a 4-level severity scale. Public. [S] — [ICCV paper](https://openaccess.thecvf.com/content_ICCV_2019/papers/Wu_Joint_Acne_Image_Grading_and_Counting_via_Label_Distribution_Learning_ICCV_2019_paper.pdf), [HF mirror](https://huggingface.co/datasets/ramadan01/ACNE04)
  - Not verified: 1,457 images, Hayashi grading criterion, Chinese subjects. [U]
  - **No Fitzpatrick distribution for ACNE04 was found**, and no study that evaluates ACNE04-trained models stratified by FST. [V, negative]
- **Kaggle "Oily, Dry and Normal Skin Types Dataset"** (shakyadissanayake/oily-dry-and-normal-skin-types-dataset).
  - Apache 2.0, 136.6 MB, train/test/valid folders, last updated 2024-02-20, 11,506 downloads.
  - The description gives no provenance, no labelling method, no subject demographics and no Fitzpatrick data.
  - [V] — Kaggle API `https://www.kaggle.com/api/v1/datasets/view/shakyadissanayake/oily-dry-and-normal-skin-types-dataset`
- **Kaggle "Facial Skin Analysis and Type Classification"** (killa92). Has Acne_Severity (0–5) and oily-skin features. Clinician labelling and country are not shown. [S] — [Kaggle](https://www.kaggle.com/datasets/killa92/facial-skin-analysis-and-type-classification)

### Inferences
- The Kaggle oily/dry/normal set has unknown origin and unknown tone mix. It must be treated as unvalidated, crowd-scraped labels. Any claim that it "represents Indonesian skin" cannot be supported.
- No literature found reports ACNE04 shifting to FST IV–V. The shift risk can only be argued *by analogy* to the general dermatology-AI evidence in Q3, plus the clinical fact that erythema looks different on darker skin.

### Gaps
- DDI per-FST counts and access terms, ACNE04 image count and population, SCIN Monk distribution: none verified on a primary page.
- PAD-UFES-20 licence not checked.

## Q3. Evidence of a performance drop on darker skin, and best practice for evaluating fairness across tones

### Takeaway
There are firm numbers from two landmark studies. DDI (*Science Advances* 2022) shows state-of-the-art classifiers fall from ROC-AUC ≈0.88–0.94 on their own test sets to 0.56–0.67 on DDI. They fall further to 0.50–0.57 on FST V–VI. Fitzpatrick17k shows models do best on the skin types they were trained on. For annotation, prefer human (crowd or expert) consensus over the algorithmic ITA→FST mapping. Monk Skin Tone (10-point) has a public calibration set (MST-E).

### Cited Findings
- **Daneshjou et al., *Sci Adv* 8(32), 12 Aug 2022, DOI 10.1126/sciadv.abq6147.** [V] — [PubMed 35960806](https://pubmed.ncbi.nlm.nih.gov/35960806/), [PMC9374341](https://pmc.ncbi.nlm.nih.gov/articles/PMC9374341)
  - Reported ROC-AUC on the models' own test data: ModelDerm 0.93–0.94, DeepDerm 0.88, HAM10000 0.92.
  - ROC-AUC on DDI: ModelDerm 0.65, DeepDerm 0.56, HAM10000 0.67.
  - Matched FST I–II vs FST V–VI, ROC-AUC (95% CI):

    | Model | FST I–II | FST V–VI |
    |---|---|---|
    | ModelDerm | 0.64 (0.55–0.70) | 0.55 (0.46–0.64) |
    | DeepDerm | 0.61 (0.50–0.71) | 0.50 (0.41–0.58) |
    | HAM10000 | 0.72 (0.63–0.79) | 0.57 (0.48–0.67) |

  - Robust-training methods did not close the gap. Fine-tuning on DDI images did close it.
  - Dermatologists also performed worse on dark skin tones and uncommon diseases, measured against biopsy. [V] — [arXiv 2203.08807](https://arxiv.org/abs/2203.08807)
  - The size of the drop is stated differently across versions: 29–40% (ML4H abstract) vs 27–36% (arXiv preprint). Cite the absolute AUCs instead. — [arXiv 2111.08006](https://arxiv.org/abs/2111.08006v1), [arXiv 2203.08807](https://arxiv.org/abs/2203.08807)
- **Groh et al. 2021 (Fitzpatrick17k), Table 3: train on some FST groups, test on the others.** Accuracy over 114 classes, so absolute values are low. [V] — [ar5iv 2104.09957](https://ar5iv.labs.arxiv.org/html/2104.09957)
  - Trained on FST 1–2, tested on FST 3–6: overall 13.8% (FST 3 15.9%, 4 14.2%, 5 10.1%, 6 9.0%). Accuracy falls as test skin gets darker.
  - Trained on FST 3–4: overall 13.4% (FST 1 10.0%, 2 13.0%, 5 21.1%, 6 12.1%).
  - Trained on FST 5–6 (2,168 images): overall 7.7% (FST 1 4.4%, 2 5.5%, 3 9.1%, 4 12.9%).
  - Conclusion: the model is most accurate on skin types similar to its training set.
- **Meta-analysis.** Skin-lesion AI pooled AUROC 0.82 on FST IV–VI vs 0.89 on FST I–III. [S] — [Medicina 2025, 61(12):2186](https://www.mdpi.com/1648-9144/61/12/2186)
- **Acne apps.** A UCLA evaluation of five consumer acne apps reported diagnostic agreement of 25.0% on FST I–II vs 18.4% on FST V–VI. [S, secondary blog only; verify against the original] — [acneadvocate.com](https://acneadvocate.com/skin-tone-equity-gaps-in-2026-acne-ai-research-what-developers-still-need-to-prove-for-people-using-acne-apps/)
- **Annotation methods** (Groh et al. 2022, "Towards Transparency in Dermatology Image Datasets with Skin Tone Annotations by Experts, Crowds, and an Algorithm"). [S] — [arXiv 2207.02942](https://arxiv.org/abs/2207.02942v1), [MIT DSpace](https://dspace.mit.edu/handle/1721.1/147689)
  - Tested on 460 images.
  - Agreement between dermatologists and crowd methods was comparable to agreement among three board-certified dermatologists.
  - ITA→FST annotations correlated significantly less with the experts. The authors judged ITA-FST unreliable for annotating large datasets.
  - ITA varies with lighting. [S] — [ar5iv 2104.09957](https://ar5iv.labs.arxiv.org/html/2104.09957)
- **Monk Skin Tone scale** (Schumann, Monk et al. 2023, "Consensus and Subjectivity of Skin Tone Annotation for ML Fairness"). [S] — [arXiv 2305.09073](https://arxiv.org/html/2305.09073v3)
  - Releases MST-E: 1,515 images and 31 videos spanning all 10 MST points, for training annotators.
  - Perceived tone depends on lighting and on social factors. Recommends multiple annotators per image.
- SCIN shows that self-reported and dermatologist-estimated FST disagree a lot (see Q2). Neither scale was designed for estimating tone from images. [S] — [Google Research blog](https://research.google/blog/scin-a-new-resource-for-representative-dermatology-images/)
- **Clinical cue shift.** On FST IV–VI, erythema can look violaceous, gray or brown rather than red, and melanin can mask it. Redness is a core acne-severity cue. [S, vendor blog citing a 2025 Cureus review; low-grade source] — [cosmi.skin](https://skincare.cosmi.skin/blog/how-cosmi-s-acne-analysis-adapts-across-different-skin-tones-d3e5dd2a431f)

### Inferences (recommended minimum protocol for a student app claiming only an "early indication")
1. **Local test set.** Collect a small held-out set of Indonesian faces with consent, ideally ≥30–50 per class. Never use it for training. Record FST or Monk tone by ≥2 annotators, and report their agreement (Cohen's κ). Use MST-E as the annotator calibration reference. Do not compute FST from ITA alone.
2. **Stratified reporting.** Report accuracy, macro-F1 and the confusion matrix overall *and* per tone group (e.g. MST 1–4 / 5–7 / 8–10, or FST I–III vs IV–VI). Add bootstrap 95% CIs. Report the gap (best group minus worst group). Same format as DDI's matched-subset comparison.
3. **External check.** Report performance on the source test split (Kaggle) vs the local Indonesian set. The difference is the domain-shift estimate, as in DDI's "own test set vs DDI" comparison.
4. **Ground truth.** For oily/dry, a questionnaire label is weak (Q4). If no Sebumeter is available, at least use a structured questionnaire plus blotting-paper or T-zone shine checks at a fixed time after washing, and state this limitation.
5. **Wording.** Keep the "early indication, not a diagnosis" disclaimer. Show a low-confidence / "unsure" output instead of forcing one class. Mention that skin-tone performance was checked on N users.

### Gaps
- No peer-reviewed study found that quantifies an acne-grading or skin-type model's drop specifically on SEA or FST IV–V faces.
- Exact Schumann et al. agreement statistics and Groh 2022 correlation values were not extracted.

## Q4. How reliable is photo-based oiliness / skin-type estimation compared with a Sebumeter and with self-report?

### Takeaway
Self-reported oily/dry type agrees poorly with Sebumeter readings: r ≈ 0.3 for Baumann questionnaire scores, and many people underestimate their sebum. No peer-reviewed study was found that predicts sebum from ordinary visible-light smartphone selfies and validates it against a Sebumeter. Reported high correlations come from multi-light (UV/polarised) imaging systems.

### Cited Findings
- **Youn SW, Kim SJ, Hwang IA, Park KC.** "Evaluation of facial skin type by sebum secretion: discrepancies between subjective descriptions and sebum secretion." *Skin Res Technol* 2002;8:168–172. PMID 12236886. DOI 10.1034/j.1600-0846.2002.10320.x. [V] — [Europe PMC / PubMed 12236886](https://pubmed.ncbi.nlm.nih.gov/12236886/)
  - Method: Sebumeter at 4 facial sites, reclassified using the manufacturer's guidelines.
  - Most participants underestimated their facial sebum excretion.
  - Sebum differed significantly only between oily and dry. There was no difference between oily vs normal, or normal vs dry.
  - Conclusion: "subjective skin type does not match the amount of sebum secreted… of very limited use."
  - Sample described as 94 Korean women in a search summary. [S]
- **Delavar S, Firooz A, et al.** "Biometric Evaluation of Baumann Skin Typing." *Skin Res Technol* 2026;32:e70338. PMID 41972945. DOI 10.1111/srt.70338. [V] — [Europe PMC / PubMed 41972945](https://pubmed.ncbi.nlm.nih.gov/41972945/)
  - 71 healthy volunteers, measured with MPA 580.
  - Baumann oily-vs-dry score vs sebum: r = 0.299 (p = 0.011). vs hydration: r = 0.08 (p = 0.507). vs TEWL: r = −0.065 (p = 0.591).
  - Implication: the questionnaire explains only about 9% of sebum variance.
- **Wu et al. 2013** (*Int J Cosmet Sci*), Chinese women. Agreement between self-perceived oiliness and measured skin surface lipids was moderately strong in younger groups and declined with age. [S] — [Wiley doi 10.1111/ics.12063](https://onlinelibrary.wiley.com/doi/10.1111/ics.12063)
- **Skin Oiliness Scale** (6-item questionnaire). Correlation with Sebumeter r = .54 (p < .01). [S] — [JCDSA 2014;4:78–84](https://scirp.org/html/3-1050227_43949.htm)
- **Photo/imaging-based estimation.**
  - Facial sebum quantification with an imaging system (standard + UV + polarised light, deep learning): correlation >0.9 against Sebumeter. Specialised hardware, not a smartphone selfie. [S] — [ResearchGate: "An optimal method for quantifying the facial sebum level…"](https://www.researchgate.net/publication/373742370_An_optimal_method_for_quantifying_the_facial_sebum_level_and_characterizing_facial_sebum_features)
  - UV-fluorescence smartphone images, 294 images from 49 subjects. UNet sebum segmentation IoU was only 0.1024 (porphyrin 0.2106). The authors call for clinical-grade validation. [S] — [PubMed 41274329](https://pubmed.ncbi.nlm.nih.gov/41274329/)
  - Shishido et al. 2023 (*Skin Res Technol*). Visible-light image model for stratum-corneum moisture. Sebumeter SM815 sebum was only a weak correlate (0.21). [S] — [Wiley srt.13414](https://onlinelibrary.wiley.com/doi/10.1111/srt.13414)
  - Lee et al. 2026 (*Skin Res Technol*, srt.70375). Models on standard facial photos predicted device-measured parameters (e.g. pigmentation spots, pores), r = 0.70–0.91. Sebum was not among the parameters shown in the snippet. Probably Korean data, possibly overlapping with the already-known AI Hub work. [S] — [Wiley srt.70375](https://onlinelibrary.wiley.com/doi/10.1111/srt.70375)

### Inferences
- If an app is trained on labels that are self-reported or questionnaire-derived (likely for the Kaggle set and MFSTD), its *ceiling* is roughly the agreement between self-report and sebum. That agreement is weak (r ≈ 0.3–0.54). So "oily/dry" outputs should be framed as a visual-appearance indication, not as a sebum measurement.
- Visible shine in a selfie depends on lighting, the camera's HDR, and time since washing. This supports a fixed capture protocol (wash, wait a fixed time, diffuse light, no flash) if the app is evaluated.

### Gaps
- No peer-reviewed validation of RGB-smartphone sebum or shine estimation against a Sebumeter was found.
- No data on how oiliness-estimation accuracy varies with skin tone.
- Youn et al. sample size and ethnicity were not read on the primary page (abstract only).
