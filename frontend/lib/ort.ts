// Shared ONNX Runtime Web (wasm) session loader with download progress and a persistent model cache.
type Ort = typeof import("onnxruntime-web/wasm");
export type Loaded = { ort: Ort; s: import("onnxruntime-web/wasm").InferenceSession };
const cache = new Map<string, Promise<Loaded>>();
const STORE = "beeuty-models-v1"; // bump when a model file changes under the same URL

/** Model bytes from Cache Storage, which survives browser restarts (the HTTP cache may evict a 37 MB file). */
async function cached(url: string): Promise<Uint8Array | null> {
  if (typeof caches === "undefined") return null;
  const hit = await (await caches.open(STORE)).match(url);
  return hit ? new Uint8Array(await hit.arrayBuffer()) : null;
}

/** True when the model is already on this device, so loading it costs no data. */
export const isCached = async (url: string) => typeof caches !== "undefined" && !!(await (await caches.open(STORE)).match(url));

async function download(url: string, onProgress?: (mb: number) => void): Promise<Uint8Array> {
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
  if (typeof caches !== "undefined") {
    navigator.storage?.persist?.().catch(() => {}); // ask the browser not to evict it
    (await caches.open(STORE)).put(url, new Response(buf.slice())).catch(() => {}); // quota full: still works, just downloads again next time
  }
  return buf;
}

export function loadSession(url: string, onProgress?: (mb: number) => void): Promise<Loaded> {
  let p = cache.get(url);
  if (!p) {
    p = (async () => {
      const ort = await import("onnxruntime-web/wasm");
      ort.env.wasm.wasmPaths = "/ort/";
      // ponytail: single thread. Threads (with COOP/COEP) hung and proxy=true failed under the Next bundle (tested 22 Dec 2026); revisit with a dedicated inference worker.
      ort.env.wasm.numThreads = 1;
      const buf = (await cached(url)) ?? (await download(url, onProgress));
      return { ort, s: await ort.InferenceSession.create(buf, { executionProviders: ["wasm"] }) };
    })().catch((e) => {
      cache.delete(url); // allow retry
      throw e;
    });
    cache.set(url, p);
  }
  return p;
}
