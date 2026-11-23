// Per-region skin indicators from a face photo. HEURISTICS: not validated against a clinical measure; the UI compares them with the
// user's own baseline instead of claiming absolute values.
import type { Face, Region } from "./landmarks";
import { type Pt } from "./landmarks";

export const REGIONS: Region[] = ["dahi", "hidung", "pipi kiri", "pipi kanan", "dagu"];
export type SkinMetrics = {
  shine: Record<Region, number>; // % of pixels that are specular highlights (bright, low saturation), adaptive to photo brightness
  redness: Record<Region, number>; // mean CIELAB a* (higher = redder)
  tzoneShine: number; // forehead + nose
  cheekShine: number;
  cheekRedness: number;
  meanBrightness: number; // 0..255 over the face
};

const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
/** CIELAB a* of an sRGB pixel (D65). */
export function labA(r: number, g: number, b: number) {
  const R = lin(r), G = lin(g), B = lin(b);
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047;
  const Y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  return 500 * (f(X) - f(Y));
}

export function skinMetrics(src: HTMLCanvasElement | ImageBitmap, face: Face): SkinMetrics {
  // sample the face box on a grid of about 160 x 160
  const step = Math.max(1, Math.round(Math.max(face.box.w, face.box.h) / 160));
  const c = document.createElement("canvas");
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(src, 0, 0);
  const px = ctx.getImageData(Math.floor(face.box.x), Math.floor(face.box.y), Math.ceil(face.box.w), Math.ceil(face.box.h));
  const pts: { r: Region; v: number; s: number; a: number }[] = [];
  let sumV = 0;
  let sumV2 = 0;
  for (let y = 0; y < px.height; y += step)
    for (let x = 0; x < px.width; x += step) {
      const p: Pt = { x: x + face.box.x, y: y + face.box.y };
      const r = face.region(p);
      if (!r) continue;
      const i = (y * px.width + x) * 4;
      const [R, G, B] = [px.data[i], px.data[i + 1], px.data[i + 2]];
      const mx = Math.max(R, G, B);
      const mn = Math.min(R, G, B);
      const v = mx / 255;
      pts.push({ r, v, s: mx ? (mx - mn) / mx : 0, a: labA(R, G, B) });
      sumV += v;
      sumV2 += v * v;
    }
  const n = Math.max(pts.length, 1);
  const meanV = sumV / n;
  const sd = Math.sqrt(Math.max(sumV2 / n - meanV * meanV, 0));
  const hi = Math.min(0.97, Math.max(0.7, meanV + 1.8 * sd)); // adaptive: relative to this photo's brightness
  const shine = {} as Record<Region, number>;
  const redness = {} as Record<Region, number>;
  for (const r of REGIONS) {
    const q = pts.filter((p) => p.r === r);
    shine[r] = q.length ? (100 * q.filter((p) => p.v > hi && p.s < 0.4).length) / q.length : 0;
    redness[r] = q.length ? q.reduce((a, p) => a + p.a, 0) / q.length : 0;
  }
  const avg = (rs: Region[], m: Record<Region, number>) => rs.reduce((a, r) => a + m[r], 0) / rs.length;
  return {
    shine,
    redness,
    tzoneShine: avg(["dahi", "hidung"], shine),
    cheekShine: avg(["pipi kiri", "pipi kanan"], shine),
    cheekRedness: avg(["pipi kiri", "pipi kanan"], redness),
    meanBrightness: meanV * 255,
  };
}
