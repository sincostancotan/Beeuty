// Shared ONNX Runtime Web (wasm, single thread) session loader with download progress.
type Ort = typeof import("onnxruntime-web/wasm");
export type Loaded = { ort: Ort; s: import("onnxruntime-web/wasm").InferenceSession };
const cache = new Map<string, Promise<Loaded>>();

export function loadSession(url: string, onProgress?: (mb: number) => void): Promise<Loaded> {
  let p = cache.get(url);
  if (!p) {
    p = (async () => {
      const ort = await import("onnxruntime-web/wasm");
      ort.env.wasm.wasmPaths = "/ort/";
      ort.env.wasm.numThreads = 1; // multi-thread needs cross-origin isolation headers
      const res = await fetch(url);
      if (!res.ok || !res.body) throw new Error(`download failed: ${url}`);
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
      cache.delete(url); // allow retry
      throw e;
    });
    cache.set(url, p);
  }
  return p;
}
