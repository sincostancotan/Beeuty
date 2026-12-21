// Photo helpers for the face scan: centre square crop and a quality check (brightness, sharpness). Runs in the browser; nothing is uploaded.

/** Center square crop of the image, drawn into a size x size canvas. */
export function squareCanvas(src: CanvasImageSource & { width: number; height: number }, size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const side = Math.min(src.width, src.height);
  c.getContext("2d", { willReadFrequently: true })!.drawImage(src, (src.width - side) / 2, (src.height - side) / 2, side, side, 0, 0, size, size);
  return c;
}

// Gate thresholds come from training/eval_quality_gate.py -> eval/quality_gate.json (ACNE04 test photos degraded on purpose, deployed detector).
// Measured on that subset: grade accuracy 0.76 clean; sharpness [25,35) 0.71, [18,25) 0.65, [12,18) 0.59, < 8 about 0.5, < 5 about 0.28.
// Rule written before the run: warn when accuracy drops >= 0.07, block when it drops >= 0.15. Tilt up to 30 deg, one-sided light and a face
// down to 256 px across changed accuracy by <= 0.04, so they get no gate. Brightness: no level tested dropped >= 0.15 (darkest, mean 40: 0.10);
// BLOCK_MEAN is below the tested range, a precaution and not a measurement. WARN_MEAN stays higher because shine/redness are unvalidated.
export const BLOCK_SHARP = 18, WARN_SHARP = 25, BLOCK_MEAN = 35, WARN_MEAN = 70, WARN_FACE_PX = 256;

/** Mixed gate: `block` stops the analysis (the photo would give a wrong count), `warn` lets it run with a note. faceLong = face box long side in pixels. */
export function qualityGate(sharp: number, mean: number, faceLong?: number) {
  const warn: string[] = [];
  let block: string | null = null;
  if (sharp < BLOCK_SHARP) block = "Foto terlalu buram: jerawat kecil tidak akan terdeteksi. Bersihkan lensa, tahan HP dengan stabil, tunggu fokus, lalu foto ulang.";
  else if (mean < BLOCK_MEAN) block = "Foto terlalu gelap untuk dianalisis. Menghadaplah ke jendela atau lampu, lalu foto ulang.";
  else {
    if (sharp < WARN_SHARP) warn.push("Foto agak buram: jerawat kecil mungkin terlewat, jadi hitungan bisa lebih rendah dari sebenarnya.");
    if (mean < WARN_MEAN) warn.push("Foto agak gelap. Cari tempat lebih terang.");
  }
  if (mean > 200) warn.push("Foto terlalu terang atau silau.");
  if (faceLong !== undefined && faceLong < WARN_FACE_PX) warn.push("Wajah terlalu kecil di foto. Dekatkan HP (belum teruji untuk wajah sekecil ini).");
  return { warn, block };
}

/** Brightness and sharpness of the face crop (centre square at 192 px, variance of the Laplacian), run through the gate. */
export function photoQuality(face: HTMLCanvasElement, faceLong?: number) {
  const n = 192;
  const { data } = squareCanvas(face, n).getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, n, n);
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
  const sharp = acc2 / cnt - (acc / cnt) ** 2;
  return { mean, sharp, ...qualityGate(sharp, mean, faceLong) };
}
