"use client";
import { useState } from "react";
import CameraCapture from "@/components/CameraCapture";
import { recognisePass, renderPasses, VARIANTS } from "@/lib/ocrpipeline";
import { cleanTokens, extractBpom, extractIngredients, legibility } from "@/lib/ocr";

/** Scale so the long side is at least 1600 px (small label text), then return a grayscale canvas; `binarise` applies an Otsu threshold. */
async function prepare(file: Blob, binarise: boolean): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(2.5, Math.max(1600 / Math.max(bmp.width, bmp.height), Math.min(1, 2400 / Math.max(bmp.width, bmp.height))));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.filter = "grayscale(1) contrast(1.4)";
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  if (binarise) {
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const hist = new Array(256).fill(0);
    for (let i = 0; i < img.data.length; i += 4) hist[img.data[i]]++;
    const total = c.width * c.height;
    let sum = 0;
    for (let t = 0; t < 256; t++) sum += t * hist[t];
    let wB = 0, sumB = 0, best = 0, thr = 128;
    for (let t = 0; t < 256; t++) {
      wB += hist[t];
      if (!wB) continue;
      const wF = total - wB;
      if (!wF) break;
      sumB += t * hist[t];
      const v = wB * wF * (sumB / wB - (sum - sumB) / wF) ** 2; // between-class variance (Otsu 1979)
      if (v > best) { best = v; thr = t; }
    }
    for (let i = 0; i < img.data.length; i += 4) img.data[i] = img.data[i + 1] = img.data[i + 2] = img.data[i] > thr ? 255 : 0;
    ctx.putImageData(img, 0, 0);
  }
  return c;
}

/** Photo of a product label -> ingredient text, via Tesseract.js running in the browser (the photo is never uploaded). */
export default function LabelScanner({ onText, onBpom, autoOpen }: { onText: (text: string) => void; onBpom?: (no: string | null) => void; autoOpen?: boolean }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(file: Blob) {
    setBusy(true);
    setStatus("Menyiapkan pembaca teks...");
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng", 1, {
        logger: (m) => m.status === "recognizing text" && setStatus(`Membaca label... ${Math.round(m.progress * 100)}%`),
      });
      // Main reading: illumination-normalised, straightened, 3200 px (lab variant L). When the photo does not say whether print is dark or light, both readings run.
      // Keep the most legible; fall back to the old grayscale/Otsu passes only when none of them is.
      const v = VARIANTS.find((x) => x.name === "L_skew3200_bothpol")!;
      const score = (t: string) => legibility(cleanTokens(extractIngredients(t)));
      const reads: string[] = [];
      for (const pass of await renderPasses(file, v)) reads.push(await recognisePass(worker as never, pass, v));
      let raw = reads.reduce((best, t) => (score(t) > score(best) ? t : best), reads[0] ?? "");
      const first = raw;
      if (score(raw) < 12) {
        setStatus("Mencoba pembacaan kedua dengan kontras tinggi...");
        for (const bin of [false, true]) {
          const t = (await worker.recognize(await prepare(file, bin))).data.text;
          if (score(t) > score(raw)) raw = t;
        }
      }
      await worker.terminate();
      onBpom?.(extractBpom(first) ?? extractBpom(raw));
      const text = cleanTokens(extractIngredients(raw)).join(", ");
      if (text.length < 10) {
        setStatus("Teks bahan tidak terbaca. Coba foto lebih dekat, terang, dan tegak lurus, atau ketik manual.");
      } else {
        onText(text);
        setStatus("Selesai. Periksa dan perbaiki hasilnya di kotak di atas sebelum menganalisis.");
      }
    } catch {
      setStatus("Gagal membaca foto. Coba lagi atau ketik manual.");
    }
    setBusy(false);
  }

  return (
    <div>
      <CameraCapture facing="environment" disabled={busy} autoOpen={autoOpen} onCapture={(b) => void run(b)} />
      {busy && <p className="muted">Memproses...</p>}
      {status && <p className="muted" role="status" style={{ marginTop: "0.5rem" }}>{status}</p>}
      <p className="muted" style={{ marginTop: "0.25rem" }}>Foto diproses di perangkatmu dan tidak diunggah.</p>
    </div>
  );
}
