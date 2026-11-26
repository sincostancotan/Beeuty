"use client";
import { useEffect } from "react";
import type { Worker as TessWorker } from "tesseract.js";
import { cleanTokens, extractIngredients } from "@/lib/ocr";
import { renderInfo, recognisePass, renderPasses, VARIANTS } from "@/lib/ocrpipeline";

type Out = Record<string, { raw: string; text: string; ms: number; angle: number; polarity: number; pscore: number } | { error: string } | boolean>;
type Lab = { ready: boolean; file: Blob | null; out: Out; runAll: (names: string[]) => Promise<void>; preview: (name: string) => Promise<string> };
declare global {
  interface Window { __lab?: Lab }
}

/** Developer-only lab for the OCR evaluation (eval/ocr). Not linked anywhere and excluded from hosting in firebase.json. */
export default function OcrLab() {
  useEffect(() => {
    let worker: TessWorker | null = null;
    const lab: Lab = {
      ready: true,
      file: null,
      out: {},
      async preview(name) {
        const passes = await renderPasses(lab.file!, VARIANTS.find((x) => x.name === name)!);
        const c = renderInfo.overview ?? passes[0].canvases[0];
        const k = Math.min(1, 1400 / Math.max(c.width, c.height)), o = document.createElement("canvas");
        o.width = Math.round(c.width * k);
        o.height = Math.round(c.height * k);
        o.getContext("2d")!.drawImage(c, 0, 0, o.width, o.height);
        return o.toDataURL("image/jpeg", 0.8);
      },
      async runAll(names) {
        lab.out = {};
        const { createWorker } = await import("tesseract.js");
        worker ??= await createWorker("eng", 1, {});
        for (const name of names) {
          const v = VARIANTS.find((x) => x.name === name)!;
          const t0 = performance.now();
          try {
            const passes = await renderPasses(lab.file!, v);
            const { angle, polarity, polarityScore: pscore } = renderInfo;
            for (const pass of passes) {
              const raw = await recognisePass(worker as never, pass, v);
              lab.out[name + pass.tag] = { raw, text: cleanTokens(extractIngredients(raw)).join(", "), ms: Math.round(performance.now() - t0), angle, polarity, pscore };
            }
          } catch (e) {
            lab.out[name] = { error: String(e) };
          }
        }
        lab.out.__done = true;
      },
    };
    window.__lab = lab;
  }, []);
  return (
    <main className="page">
      <h1>OCR lab</h1>
      <input id="f" type="file" accept="image/*" onChange={(e) => { if (window.__lab) { window.__lab.file = e.target.files?.[0] ?? null; window.__lab.out = {}; } }} />
    </main>
  );
}
