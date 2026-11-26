/** Pixel-level preparation of label photos for OCR. Pure functions on grayscale float images (0..255), no DOM, so they run in tests and in the browser alike. */
export type Gray = { w: number; h: number; d: Float32Array };

export function grayFromRGBA(rgba: Uint8ClampedArray, w: number, h: number): Gray {
  const d = new Float32Array(w * h);
  for (let i = 0, j = 0; j < d.length; i += 4, j++) d[j] = 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2];
  return { w, h, d };
}

/** Box blur with radius r (window 2r+1), edge-clamped, separable running sums: O(pixels) whatever r is. */
export function boxBlur(g: Gray, r: number): Gray {
  const { w, h } = g;
  r = Math.max(1, Math.min(r, Math.floor(Math.min(w, h) / 2) - 1));
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  const n = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    const o = y * w;
    let s = 0;
    for (let x = -r; x <= r; x++) s += g.d[o + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[o + x] = s / n;
      s += g.d[o + Math.min(w - 1, x + r + 1)] - g.d[o + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = s / n;
      s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
    }
  }
  return { w, h, d: out };
}

/** +1 when text is lighter than its surroundings (light print on a dark pack), -1 when darker. Sign of the third moment of (pixel - local mean):
 *  independent of how dark the whole photo is, which tells an underexposed white pack from a dark pack with white print. */
export function textPolarity(g: Gray): 1 | -1 {
  return polarityScore(g) > 0 ? 1 : -1;
}

/** Signed confidence in -1..1 behind textPolarity: third moment over the sum of absolute cubed deviations. Near 0 = the photo gives no clear answer. */
export function polarityScore(g: Gray): number {
  const bg = boxBlur(g, Math.max(4, Math.round(Math.max(g.w, g.h) / 60)));
  let m3 = 0, a3 = 1e-6;
  for (let i = 0; i < g.d.length; i++) {
    const dv = g.d[i] - bg.d[i];
    if (Math.abs(dv) > 10) {
      m3 += dv * dv * dv;
      a3 += Math.abs(dv * dv * dv);
    }
  }
  return m3 / a3;
}

export function invert(g: Gray): Gray {
  const d = new Float32Array(g.d.length);
  for (let i = 0; i < d.length; i++) d[i] = 255 - g.d[i];
  return { w: g.w, h: g.h, d };
}

/** Divide by a heavily blurred copy (the local background) so shadows, a dark half or a bright band stop mattering, then stretch the 1st..99th percentile to 0..255. Assumes dark text. */
export function lightNormalise(g: Gray): Gray {
  const bg = boxBlur(g, Math.round(Math.max(g.w, g.h) / 16));
  const d = new Float32Array(g.d.length);
  for (let i = 0; i < d.length; i++) d[i] = Math.min(255, (g.d[i] / Math.max(bg.d[i], 8)) * 225);
  return stretch({ w: g.w, h: g.h, d }, 0.01, 0.99);
}

export function stretch(g: Gray, loQ: number, hiQ: number): Gray {
  const hist = new Uint32Array(256);
  for (let i = 0; i < g.d.length; i++) hist[Math.max(0, Math.min(255, g.d[i] | 0))]++;
  const q = (p: number) => {
    let c = 0;
    const target = p * g.d.length;
    for (let t = 0; t < 256; t++) {
      c += hist[t];
      if (c >= target) return t;
    }
    return 255;
  };
  const lo = q(loQ), hi = Math.max(lo + 8, q(hiQ));
  const d = new Float32Array(g.d.length);
  for (let i = 0; i < d.length; i++) d[i] = Math.max(0, Math.min(255, ((g.d[i] - lo) / (hi - lo)) * 255));
  return { w: g.w, h: g.h, d };
}

/** Otsu (1979) threshold. */
export function otsu(g: Gray): number {
  const hist = new Uint32Array(256);
  for (let i = 0; i < g.d.length; i++) hist[Math.max(0, Math.min(255, g.d[i] | 0))]++;
  const total = g.d.length;
  let sum = 0;
  for (let t = 0; t < 256; t++) sum += t * hist[t];
  let wB = 0, sumB = 0, best = -1, thr = 128;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (!wB) continue;
    const wF = total - wB;
    if (!wF) break;
    sumB += t * hist[t];
    const v = wB * wF * (sumB / wB - (sum - sumB) / wF) ** 2;
    if (v > best) { best = v; thr = t; }
  }
  return thr;
}

export function binarise(g: Gray): Gray {
  const thr = otsu(g);
  const d = new Float32Array(g.d.length);
  for (let i = 0; i < d.length; i++) d[i] = g.d[i] > thr ? 255 : 0;
  return { w: g.w, h: g.h, d };
}

/** Rotate by deg (counter-clockwise positive) onto a canvas large enough to hold the whole image, bilinear, `fill` outside. */
export function rotate(g: Gray, deg: number, fill: number): Gray {
  if (Math.abs(deg) < 0.2) return g;
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const w = Math.ceil(Math.abs(g.w * c) + Math.abs(g.h * s)), h = Math.ceil(Math.abs(g.w * s) + Math.abs(g.h * c));
  const d = new Float32Array(w * h).fill(fill);
  const cx = g.w / 2, cy = g.h / 2, ox = w / 2, oy = h / 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - ox, dy = y - oy;
      const sx = c * dx - s * dy + cx, sy = s * dx + c * dy + cy; // inverse rotation
      if (sx < 0 || sy < 0 || sx >= g.w - 1 || sy >= g.h - 1) continue;
      const x0 = sx | 0, y0 = sy | 0, fx = sx - x0, fy = sy - y0, i = y0 * g.w + x0;
      d[y * w + x] = g.d[i] * (1 - fx) * (1 - fy) + g.d[i + 1] * fx * (1 - fy) + g.d[i + g.w] * (1 - fx) * fy + g.d[i + g.w + 1] * fx * fy;
    }
  }
  return { w, h, d };
}

/** Block-average down to at most `max` px on the long side. */
export function shrink(g: Gray, max: number): Gray {
  const k = Math.max(1, Math.floor(Math.max(g.w, g.h) / max));
  if (k === 1) return g;
  const w = Math.floor(g.w / k), h = Math.floor(g.h / k), d = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) s += g.d[(y * k + j) * g.w + x * k + i];
      d[y * w + x] = s / (k * k);
    }
  }
  return { w, h, d };
}

/** Text-line angle: the rotation that makes the rows of dark pixels alternate most sharply between packed text lines and empty gaps.
 *  The score is sum((row[i+1]-row[i])^2) / sum(row^2): large for lines and gaps, small for a smeared (wrongly rotated) image and also small for a solid block, so it cannot
 *  prefer an angle just because a tall block of text becomes wide when turned 90 degrees (the flaw of a plain sum of squares).
 *  Searches +-40 degrees only (photos of labels are close to upright); returns the rotation (deg, counter-clockwise) that straightens the text,
 *  or 0 unless the best angle beats the upright image by a clear margin. */
export function estimateSkew(g: Gray, range = 40): number {
  const s = shrink(g, 560);
  let mean = 0;
  for (let i = 0; i < s.d.length; i++) mean += s.d[i];
  mean /= s.d.length;
  let v = 0;
  for (let i = 0; i < s.d.length; i++) v += (s.d[i] - mean) ** 2;
  void mean;
  void v;
  const bgl = boxBlur(s, 4); // thin dark strokes only: pixels clearly darker than their small neighbourhood, so hands, shadows and pack edges do not count
  const xs: number[] = [], ys: number[] = [];
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (bgl.d[y * s.w + x] - s.d[y * s.w + x] > 35) { xs.push(x - s.w / 2); ys.push(y - s.h / 2); }
  const n = Math.ceil(Math.hypot(s.w, s.h)) + 2;
  const score = (deg: number) => {
    const a = (deg * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a), rows = new Float32Array(n);
    for (let i = 0; i < xs.length; i++) {
      const ry = Math.round(sn * xs[i] + c * ys[i] + n / 2); // row index after rotating by deg
      if (ry >= 0 && ry < n) rows[ry]++;
    }
    let d2 = 0, e2 = 1e-6;
    for (let i = 0; i < n - 1; i++) {
      d2 += (rows[i + 1] - rows[i]) ** 2;
      e2 += rows[i] * rows[i];
    }
    return d2 / e2;
  };
  const base = score(0);
  let best = 0, bestS = base;
  for (let deg = -range; deg <= range; deg += 2) {
    const sc = score(deg);
    if (sc > bestS) { bestS = sc; best = deg; }
  }
  for (let deg = best - 2; deg <= best + 2; deg += 0.5) {
    const sc = score(deg);
    if (sc > bestS) { bestS = sc; best = deg; }
  }
  return Math.abs(best) >= 1.5 && bestS > base * 1.15 ? -best : 0; // rows were flattened by rotating +best, so straightening = rotate by -best
}

/** Box blur with separate horizontal and vertical radii. */
export function boxBlurXY(g: Gray, rx: number, ry: number): Gray {
  return boxBlurAxis(boxBlurAxis(g, rx, true), ry, false);
}

function boxBlurAxis(g: Gray, r: number, horizontal: boolean): Gray {
  const { w, h } = g, out = new Float32Array(w * h), n = 2 * r + 1;
  const len = horizontal ? w : h, lines = horizontal ? h : w;
  const at = (l: number, i: number) => (horizontal ? l * w + i : i * w + l);
  for (let l = 0; l < lines; l++) {
    let s = 0;
    for (let i = -r; i <= r; i++) s += g.d[at(l, Math.min(len - 1, Math.max(0, i)))];
    for (let i = 0; i < len; i++) {
      out[at(l, i)] = s / n;
      s += g.d[at(l, Math.min(len - 1, i + r + 1))] - g.d[at(l, Math.max(0, i - r))];
    }
  }
  return { w, h, d: out };
}

export type Box = { x: number; y: number; w: number; h: number; mass: number };

/** Dense blocks of text (paragraphs) in an upright, dark-on-light image, best first, as boxes in the coordinates of g.
 *  Strokes -> blur wider than tall so letters merge into lines and lines into paragraphs -> connected components. Barcodes and QR codes are packed
 *  much denser than text and are dropped by a density ceiling; thin or tiny blobs are dropped as well. */
export function findTextBlocks(g: Gray, k = 3): Box[] {
  const s = shrink(g, 560), f = g.w / s.w;
  const bg = boxBlur(s, 4), stroke = new Float32Array(s.d.length);
  for (let i = 0; i < stroke.length; i++) stroke[i] = bg.d[i] - s.d[i] > 10 ? 1 : 0;
  const dens = boxBlurXY({ w: s.w, h: s.h, d: stroke }, Math.round(s.w / 45), Math.round(s.h / 55)); // wide enough to merge letters into lines and lines into a paragraph at any photo size
  const on = new Uint8Array(s.d.length);
  // Threshold relative to the densest areas of this photo (paragraphs), so hands, wood grain and pack edges, which are only weakly textured, drop out.
  const sorted = Float32Array.from(dens.d).sort(), top = sorted[Math.floor(sorted.length * 0.98)];
  const thr = Math.max(0.08, 0.5 * top);
  for (let i = 0; i < on.length; i++) on[i] = dens.d[i] > thr ? 1 : 0;
  const seen = new Uint8Array(on.length), boxes: Box[] = [], stack: number[] = [];
  for (let start = 0; start < on.length; start++) {
    if (!on[start] || seen[start]) continue;
    let x0 = s.w, y0 = s.h, x1 = 0, y1 = 0, mass = 0;
    stack.push(start);
    seen[start] = 1;
    while (stack.length) {
      const p = stack.pop()!, x = p % s.w, y = (p / s.w) | 0;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      mass += stroke[p];
      for (const q of [p - 1, p + 1, p - s.w, p + s.w]) {
        if (q < 0 || q >= on.length || !on[q] || seen[q]) continue;
        if ((q === p - 1 && x === 0) || (q === p + 1 && x === s.w - 1)) continue;
        seen[q] = 1;
        stack.push(q);
      }
    }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1, fill = mass / Math.max(1, bw * bh);
    if (bw < 50 || bh < 12 || bw / bh < 0.5 || fill > 0.45 || fill < 0.07 || mass < 120) continue;
    // Text has edges in both directions (letters + line structure); a barcode has almost only vertical edges, so its row-to-row change is tiny.
    let sx = 0, sy = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { sx += Math.abs(s.d[y * s.w + x + 1] - s.d[y * s.w + x]); sy += Math.abs(s.d[(y + 1) * s.w + x] - s.d[y * s.w + x]); }
    if (sy / (sx + 1e-6) < 0.3) continue;
    boxes.push({ x: x0, y: y0, w: bw, h: bh, mass });
  }
  boxes.sort((a, b) => b.mass - a.mass);
  const keep = boxes.slice(0, k).filter((b) => b.mass >= 0.15 * boxes[0].mass);
  return keep.map((b) => {
    const mx = Math.round(b.w * 0.04 + 3), my = Math.round(b.h * 0.1 + 3);
    const x = Math.max(0, b.x - mx), y = Math.max(0, b.y - my);
    return { x: Math.round(x * f), y: Math.round(y * f), w: Math.round(Math.min(s.w - x, b.w + 2 * mx) * f), h: Math.round(Math.min(s.h - y, b.h + 2 * my) * f), mass: b.mass };
  });
}

export function crop(g: Gray, b: Box): Gray {
  const x0 = Math.max(0, Math.min(g.w - 1, b.x)), y0 = Math.max(0, Math.min(g.h - 1, b.y));
  const w = Math.max(1, Math.min(g.w - x0, b.w)), h = Math.max(1, Math.min(g.h - y0, b.h)), d = new Float32Array(w * h);
  for (let y = 0; y < h; y++) d.set(g.d.subarray((y0 + y) * g.w + x0, (y0 + y) * g.w + x0 + w), y * w);
  return { w, h, d };
}

/** Bilinear resize to a given width (height follows). */
export function resizeToWidth(g: Gray, width: number): Gray {
  const w = Math.max(1, Math.round(width)), h = Math.max(1, Math.round((g.h * w) / g.w)), d = new Float32Array(w * h);
  const sx = (g.w - 1) / Math.max(1, w - 1), sy = (g.h - 1) / Math.max(1, h - 1);
  for (let y = 0; y < h; y++) {
    const fy = y * sy, y0 = fy | 0, y1 = Math.min(g.h - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = x * sx, x0 = fx | 0, x1 = Math.min(g.w - 1, x0 + 1), tx = fx - x0;
      d[y * w + x] = g.d[y0 * g.w + x0] * (1 - tx) * (1 - ty) + g.d[y0 * g.w + x1] * tx * (1 - ty) + g.d[y1 * g.w + x0] * (1 - tx) * ty + g.d[y1 * g.w + x1] * tx * ty;
    }
  }
  return { w, h, d };
}
