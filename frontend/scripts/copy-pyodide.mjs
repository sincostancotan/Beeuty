// Self-host the Pyodide runtime (public/pyodide, gitignored): the public CDN was too slow (~100 KB/s) from some networks.
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";

mkdirSync("public/pyodide", { recursive: true });
for (const f of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]) {
  copyFileSync(`node_modules/pyodide/${f}`, `public/pyodide/${f}`);
}
console.log("pyodide runtime copied to public/pyodide");

// ONNX Runtime Web (CPU/wasm) for the in-browser acne model, also self-hosted.
mkdirSync("public/ort", { recursive: true });
for (const f of ["ort-wasm-simd-threaded.wasm", "ort-wasm-simd-threaded.mjs"]) {
  copyFileSync(`node_modules/onnxruntime-web/dist/${f}`, `public/ort/${f}`);
}
console.log("onnxruntime-web wasm copied to public/ort");

// MediaPipe face landmarker: wasm from the npm package, model file (3.7 MB, Apache-2.0) downloaded once.
mkdirSync("public/mediapipe", { recursive: true });
for (const f of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) {
  copyFileSync(`node_modules/@mediapipe/tasks-vision/wasm/${f}`, `public/mediapipe/${f}`);
}
mkdirSync("public/models", { recursive: true });
if (!existsSync("public/models/face_landmarker.task")) {
  const r = await fetch("https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task");
  if (!r.ok) throw new Error("face_landmarker download failed");
  writeFileSync("public/models/face_landmarker.task", Buffer.from(await r.arrayBuffer()));
}
console.log("mediapipe files ready");
