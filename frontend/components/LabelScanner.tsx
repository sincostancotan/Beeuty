"use client";
import { useState } from "react";
import CameraCapture from "@/components/CameraCapture";
import { extractIngredients } from "@/lib/ocr";

async function prepare(file: Blob, maxSide = 1800): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  const ctx = c.getContext("2d")!;
  ctx.filter = "grayscale(1) contrast(1.4)"; // helps small label text
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  return c;
}

/** Photo of a product label -> ingredient text, via Tesseract.js running in the browser (the photo is never uploaded). */
export default function LabelScanner({ onText }: { onText: (text: string) => void }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(file: Blob) {
    setBusy(true);
    setStatus("Menyiapkan pembaca teks...");
    try {
      const canvas = await prepare(file);
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng", 1, {
        logger: (m) => m.status === "recognizing text" && setStatus(`Membaca label... ${Math.round(m.progress * 100)}%`),
      });
      const { data } = await worker.recognize(canvas);
      await worker.terminate();
      const text = extractIngredients(data.text);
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
      <CameraCapture facing="environment" disabled={busy} onCapture={(b) => void run(b)} />
      {busy && <p className="muted">Memproses...</p>}
      {status && <p className="muted" role="status" style={{ marginTop: "0.5rem" }}>{status}</p>}
      <p className="muted" style={{ marginTop: "0.25rem" }}>Foto diproses di perangkatmu dan tidak diunggah.</p>
    </div>
  );
}
