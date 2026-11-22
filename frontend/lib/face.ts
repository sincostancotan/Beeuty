// Face photo analysis, entirely in the browser: acne severity (ViT, ONNX int8) + shine index + photo quality check.
// The photo never leaves the device. Model: Sincostancotan/skinmatch-acne (ACNE04, academic use only), see docs/keputusan.md.
export const ACNE_LABELS = ["ringan", "sedang", "berat", "sangat berat"] as const; // Hayashi grades 0..3
export const MIN_CONFIDENCE = 0.6;
const MODEL_URL = "/models/acne.int8.onnx";

type Ort = typeof import("onnxruntime-web/wasm");
let session: Promise<{ ort: Ort; s: import("onnxruntime-web/wasm").InferenceSession }> | null = null;

export function loadModel(onProgress?: (mb: number) => void) {
  session ??= (async () => {
    const ort = await import("onnxruntime-web/wasm");
    ort.env.wasm.wasmPaths = "/ort/";
    ort.env.wasm.numThreads = 1; // multi-thread needs cross-origin isolation headers
    const res = await fetch(MODEL_URL);
    if (!res.ok || !res.body) throw new Error("model download failed");
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      got += value.length;
      onProgress?.(got / 1e6);
    }
    const buf = new Uint8Array(got);
    let off = 0;
    for (const c of chunks) {
      buf.set(c, off);
      off += c.length;
    }
    return { ort, s: await ort.InferenceSession.create(buf, { executionProviders: ["wasm"] }) };
  })().catch((e) => {
    session = null; // allow retry
    throw e;
  });
  return session;
}

/** Center square crop of the image, drawn into a size x size canvas. */
export function squareCanvas(src: CanvasImageSource & { width: number; height: number }, size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const side = Math.min(src.width, src.height);
  c.getContext("2d", { willReadFrequently: true })!.drawImage(src, (src.width - side) / 2, (src.height - side) / 2, side, side, 0, 0, size, size);
  return c;
}

/** Whole image squashed to 224x224, exactly like evaluation (torchvision Resize((224, 224))), not centre-cropped. */
export async function classifyAcne(img: CanvasImageSource, onProgress?: (mb: number) => void) {
  const { ort, s } = await loadModel(onProgress);
  const c = document.createElement("canvas");
  c.width = c.height = 224;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, 224, 224);
  const { data } = ctx.getImageData(0, 0, 224, 224);
  const x = new Float32Array(3 * 224 * 224);
  for (let i = 0; i < 224 * 224; i++) for (let k = 0; k < 3; k++) x[k * 224 * 224 + i] = (data[i * 4 + k] / 255 - 0.5) / 0.5; // ViTImageProcessor: mean=std=0.5
  const out = await s.run({ [s.inputNames[0]]: new ort.Tensor("float32", x, [1, 3, 224, 224]) });
  const logits = Array.from(out[s.outputNames[0]].data as Float32Array);
  const m = Math.max(...logits);
  const e = logits.map((v) => Math.exp(v - m));
  const sum = e.reduce((a, b) => a + b, 0);
  const probs = e.map((v) => v / sum);
  const level = probs.indexOf(Math.max(...probs));
  return { level, confidence: probs[level], probs };
}

/** Share of near-white, low-saturation pixels inside a central oval (specular highlights = oily shine), in percent. */
export function shineIndex(face: HTMLCanvasElement) {
  const n = 128;
  const { data } = squareCanvas(face, n).getContext("2d")!.getImageData(0, 0, n, n);
  let inside = 0;
  let shiny = 0;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = (x - n / 2) / (n * 0.36);
      const dy = (y - n / 2) / (n * 0.46);
      if (dx * dx + dy * dy > 1) continue;
      const i = (y * n + x) * 4;
      const mx = Math.max(data[i], data[i + 1], data[i + 2]);
      const mn = Math.min(data[i], data[i + 1], data[i + 2]);
      inside++;
      if (mx / 255 > 0.93 && (mx === 0 ? 0 : (mx - mn) / mx) < 0.18) shiny++;
    }
  return (100 * shiny) / inside;
}

/** Warnings about the photo (never blocks): brightness and sharpness. */
export function photoQuality(face: HTMLCanvasElement) {
  const n = 192;
  const { data } = squareCanvas(face, n).getContext("2d")!.getImageData(0, 0, n, n);
  const g = new Float32Array(n * n);
  let sum = 0;
  for (let i = 0; i < n * n; i++) {
    g[i] = 0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2];
    sum += g[i];
  }
  const mean = sum / (n * n);
  let acc = 0;
  let acc2 = 0;
  let cnt = 0;
  for (let y = 1; y < n - 1; y++)
    for (let x = 1; x < n - 1; x++) {
      const l = 4 * g[y * n + x] - g[y * n + x - 1] - g[y * n + x + 1] - g[(y - 1) * n + x] - g[(y + 1) * n + x];
      acc += l;
      acc2 += l * l;
      cnt++;
    }
  const sharp = acc2 / cnt - (acc / cnt) ** 2; // variance of the Laplacian
  const issues: string[] = [];
  if (mean < 70) issues.push("Foto terlalu gelap. Cari tempat lebih terang.");
  if (mean > 200) issues.push("Foto terlalu terang atau silau.");
  if (sharp < 40) issues.push("Foto kurang tajam. Tahan HP dengan stabil dan fokus ke wajah.");
  return { mean, sharp, issues };
}
