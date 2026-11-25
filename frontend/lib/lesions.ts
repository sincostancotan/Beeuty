// Acne lesion detector v3 (Faster R-CNN MobileNetV3-FPN fine-tuned on ACNE04 "fore" boxes), ONNX fp16 weights, runs in the browser.
import { loadSession } from "./ort";

import metrics from "./acne_det_metrics.json";

export const DET_URL = "/models/acne_det.fp16.onnx"; // fp16 weights (37 MB), fp32 arithmetic: counts identical to fp32; int8 was rejected (lowered grade F1)
export const DET_METRICS = metrics; // score threshold + count thresholds were chosen on validation; accuracy numbers are on the ACNE04 test fold
export const DET_LONG = metrics.input_long; // training resolution (long side)
export type Lesion = { x0: number; y0: number; x1: number; y1: number; score: number }; // in the coordinates of the canvas passed in

/** Detect lesions on a face crop, using the validation-chosen score threshold. */
export async function detectLesions(face: HTMLCanvasElement, onProgress?: (mb: number) => void): Promise<Lesion[]> {
  const { ort, s } = await loadSession(DET_URL, onProgress);
  const k = DET_LONG / Math.max(face.width, face.height);
  const w = Math.round(face.width * k);
  const h = Math.round(face.height * k);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(face, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const x = new Float32Array(3 * w * h);
  for (let i = 0; i < w * h; i++) for (let ch = 0; ch < 3; ch++) x[ch * w * h + i] = data[i * 4 + ch] / 255;
  const out = await s.run({ image: new ort.Tensor("float32", x, [3, h, w]) });
  const boxes = out.boxes.data as Float32Array;
  const scores = out.scores.data as Float32Array;
  const res: Lesion[] = [];
  for (let i = 0; i < scores.length; i++)
    if (scores[i] >= DET_METRICS.score_threshold) res.push({ x0: boxes[i * 4] / k, y0: boxes[i * 4 + 1] / k, x1: boxes[i * 4 + 2] / k, y1: boxes[i * 4 + 3] / k, score: scores[i] });
  return res;
}

/** Hayashi grade 0..3 = number of count thresholds the count has reached (same as np.digitize in training). */
export const gradeFromCount = (count: number, th: number[]) => th.filter((t) => count >= t).length;
