// Client for the in-browser Pyodide engine (public/py-worker.js). All analysis runs on the user's device.
let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, { ok: (v: unknown) => void; fail: (e: Error) => void }>();
const listeners = new Set<() => void>();
export let engineReady = false;

function get(): Worker {
  if (!worker) {
    worker = new Worker("/py-worker.js", { type: "module" });
    worker.onmessage = (e: MessageEvent<{ id: number; ok: boolean; result?: unknown; error?: string }>) => {
      const p = pending.get(e.data.id);
      if (!p) return;
      pending.delete(e.data.id);
      if (!engineReady) {
        engineReady = true;
        listeners.forEach((l) => l());
      }
      if (e.data.ok) p.ok(e.data.result);
      else p.fail(new Error(e.data.error));
    };
  }
  return worker;
}

export function callEngine<T>(path: string, body: unknown = {}): Promise<T> {
  return new Promise<T>((ok, fail) => {
    const id = ++seq;
    pending.set(id, { ok: ok as (v: unknown) => void, fail });
    get().postMessage({ id, path, body });
  });
}

/** Start downloading and initialising Pyodide early (first load is ~10 MB, cached afterwards). */
export function warmup() {
  void callEngine("/health").catch(() => {});
}

export function onEngineReady(cb: () => void) {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}
