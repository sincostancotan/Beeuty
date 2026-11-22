// Self-host the Pyodide runtime (public/pyodide, gitignored): the public CDN was too slow (~100 KB/s) from some networks.
import { copyFileSync, mkdirSync } from "node:fs";

mkdirSync("public/pyodide", { recursive: true });
for (const f of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]) {
  copyFileSync(`node_modules/pyodide/${f}`, `public/pyodide/${f}`);
}
console.log("pyodide runtime copied to public/pyodide");
