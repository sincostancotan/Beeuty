// Photo helpers for the face scan: centre square crop and a quality check (brightness, sharpness). Runs in the browser; nothing is uploaded.

/** Center square crop of the image, drawn into a size x size canvas. */
export function squareCanvas(src: CanvasImageSource & { width: number; height: number }, size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const side = Math.min(src.width, src.height);
  c.getContext("2d", { willReadFrequently: true })!.drawImage(src, (src.width - side) / 2, (src.height - side) / 2, side, side, 0, 0, size, size);
  return c;
}

/** Warnings about the photo (never blocks): brightness and sharpness. */
export function photoQuality(face: HTMLCanvasElement) {
  const n = 192;
  const { data } = squareCanvas(face, n).getContext("2d")!.getImageData(0, 0, n, n);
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
  const sharp = acc2 / cnt - (acc / cnt) ** 2; // variance of the Laplacian
  const issues: string[] = [];
  if (mean < 70) issues.push("Foto terlalu gelap. Cari tempat lebih terang.");
  if (mean > 200) issues.push("Foto terlalu terang atau silau.");
  if (sharp < 40) issues.push("Foto kurang tajam. Tahan HP dengan stabil dan fokus ke wajah.");
  return { mean, sharp, issues };
}
