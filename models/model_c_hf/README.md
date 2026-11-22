---
license: other
base_model: google/vit-base-patch16-224-in21k
pipeline_tag: image-classification
tags: [skincare, acne, vit, sdg3, research]
---
# SkinMatch acne severity (ViT fine-tune)

Fine-tune of `google/vit-base-patch16-224-in21k` for 4-level acne severity (Hayashi: mild, moderate, severe, very severe) on ACNE04.

**Not a medical device. Not a diagnosis.** Educational use only.

## Data and license
ACNE04 (Wu et al., ICCV 2019), `Classification.tar` from the authors' Google Drive. The dataset is **free for academic use only**; contact the authors for any other use. Because of this, these weights are also **academic use only**.
Official fold-0 split (NNEW): 1,457 images; validation carved from trainval (15%, stratified). Seed 42.

## Results (official test fold 0, n=292)
| Metric | Value |
|---|---|
| Accuracy | 0.767 |
| Macro-F1 | 0.740 |
Per-class F1: mild 0.84, moderate 0.76, severe 0.58, very severe 0.78. Confusion matrix and full report in `metrics.json`.
ConvNeXt-tiny scored slightly higher on test (macro-F1 0.765); ViT was selected on **validation** macro-F1 (0.848 vs 0.839) so the test set was not used for selection.

## Limitations
- ACNE04 has no patient IDs; images of the same person may appear in both train and test.
- Faces of Chinese subjects only; no skin-tone fairness evaluation was done.
- Severe class is small (36 test images); per-class F1 is noisy.
- No bootstrap CI was computed for this model.
