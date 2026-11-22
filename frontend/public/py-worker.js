// Runs the SkinMatch rule engine (Python) in the browser via Pyodide. No server involved.
import { loadPyodide } from "/pyodide/pyodide.mjs";

const ready = (async () => {
  const py = await loadPyodide();
  const zip = await (await fetch("/py/skinmatch.zip")).arrayBuffer();
  py.unpackArchive(zip, "zip", { extractDir: "/app" });
  py.runPython("import sys\nsys.path.insert(0, '/app/backend')\nfrom skinmatch import services");
  return py.runPython("services.call");
})();

onmessage = async (e) => {
  const { id, path, body } = e.data;
  try {
    const call = await ready;
    postMessage({ id, ok: true, result: JSON.parse(call(path, JSON.stringify(body))) });
  } catch (err) {
    postMessage({ id, ok: false, error: String(err) });
  }
};
