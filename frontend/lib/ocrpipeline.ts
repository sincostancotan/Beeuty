import { binarise, crop, estimateSkew, findTextBlocks, grayFromRGBA, invert, lightNormalise, polarityScore, resizeToWidth, rotate, type Box, type Gray } from "./ocrprep";

/** One way of preparing a photo and reading it. The lab (app/ocrlab) runs all of them on the same photos; the scanner uses the ones that earned it. */
export type Variant = {
  name: string;
  mode: "legacy" | "legacy-otsu" | "prep"; // legacy = the original two passes of LabelScanner, kept as the baseline
  scale?: number; // target long side in px (prep mode)
  deskew?: boolean;
  binarise?: boolean;
  psm?: string; // Tesseract page segmentation mode
  whitelist?: boolean; // restrict to characters that occur in INCI names
  blocks?: boolean; // find the dense text blocks, read each one separately and enlarged
  bothPolarities?: boolean; // when the photo does not say clearly whether print is dark or light, also try the other reading
};

export const WHITELIST = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 ,.()/-+%'";

export const VARIANTS: Variant[] = [
  { name: "A_base", mode: "legacy" },
  { name: "B_otsu", mode: "legacy-otsu" },
  { name: "C_prep", mode: "prep", scale: 2400 },
  { name: "D_skew", mode: "prep", scale: 2400, deskew: true },
  { name: "E_skew3200", mode: "prep", scale: 3200, deskew: true },
  { name: "F_skew_psm6_wl", mode: "prep", scale: 2400, deskew: true, psm: "6", whitelist: true },
  { name: "G_skew_bin", mode: "prep", scale: 2400, deskew: true, binarise: true },
  { name: "H_skew_psm4", mode: "prep", scale: 2400, deskew: true, psm: "4" },
  { name: "I_blocks", mode: "prep", scale: 3200, deskew: true, blocks: true, psm: "6" },
  { name: "J_blocks_psm4", mode: "prep", scale: 3200, deskew: true, blocks: true, psm: "4" },
  { name: "K_blocks_bothpol", mode: "prep", scale: 3200, deskew: true, blocks: true, psm: "6", bothPolarities: true },
  { name: "L_skew3200_bothpol", mode: "prep", scale: 3200, deskew: true, bothPolarities: true },
];

/** The original LabelScanner preparation: long side at least 1600 px (at most 2.5x), grayscale + contrast filter, optional global Otsu threshold. */
async function legacy(file: Blob, bin: boolean): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(2.5, Math.max(1600 / Math.max(bmp.width, bmp.height), Math.min(1, 2400 / Math.max(bmp.width, bmp.height))));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.filter = "grayscale(1) contrast(1.4)";
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  if (bin) {
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const g = binarise(grayFromRGBA(img.data, c.width, c.height));
    for (let i = 0; i < g.d.length; i++) img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = g.d[i];
    ctx.putImageData(img, 0, 0);
  }
  return c;
}

function toCanvas(g: Gray): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = g.w;
  c.height = g.h;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(g.w, g.h);
  for (let i = 0; i < g.d.length; i++) {
    const v = g.d[i];
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** What the last render decided, for the lab to log. `overview` shows the straightened page with the detected text blocks outlined. */
export const renderInfo = { polarity: -1 as 1 | -1, polarityScore: 0, angle: 0, boxes: [] as Box[], overview: null as HTMLCanvasElement | null };

/** One reading of the photo: the canvases to send to Tesseract (one, or one per text block) under a tag. */
export type Pass = { tag: string; canvases: HTMLCanvasElement[] };

const AMBIGUOUS = 0.3; // |polarity score| below this: the photo does not clearly say whether print is dark or light

async function load(file: Blob, target: number): Promise<Gray> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(3, target / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  return grayFromRGBA(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
}

function prepare(gray: Gray, v: Variant, flip: boolean): { canvases: HTMLCanvasElement[]; angle: number; boxes: Box[]; page: Gray } {
  let g = flip ? invert(gray) : gray; // flip: print is light on dark, make it dark
  g = lightNormalise(g);
  const angle = v.deskew ? estimateSkew(g) : 0;
  if (v.deskew) g = rotate(g, angle, 235);
  if (v.binarise) g = binarise(g);
  if (!v.blocks) return { canvases: [toCanvas(g)], angle, boxes: [], page: g };
  const boxes = findTextBlocks(g, 3);
  if (!boxes.length) return { canvases: [toCanvas(g)], angle, boxes, page: g };
  return { canvases: boxes.map((b) => toCanvas(resizeToWidth(crop(g, b), Math.min(3000, Math.max(1800, b.w))))), angle, boxes, page: g };
}

export async function renderPasses(file: Blob, v: Variant): Promise<Pass[]> {
  if (v.mode !== "prep") return [{ tag: "", canvases: [await legacy(file, v.mode === "legacy-otsu")] }];
  const gray = await load(file, v.scale ?? 2400);
  const score = polarityScore(gray), flip = score > 0;
  renderInfo.polarityScore = score;
  renderInfo.polarity = flip ? 1 : -1;
  const first = prepare(gray, v, flip);
  renderInfo.angle = first.angle;
  renderInfo.boxes = first.boxes;
  renderInfo.overview = overview(first.page, first.boxes);
  const out: Pass[] = [{ tag: "", canvases: first.canvases }];
  if (v.bothPolarities && Math.abs(score) < AMBIGUOUS) out.push({ tag: "~alt", canvases: prepare(gray, v, !flip).canvases });
  return out;
}

function overview(g: Gray, boxes: Box[]): HTMLCanvasElement {
  const c = toCanvas(g), ctx = c.getContext("2d")!;
  ctx.strokeStyle = "red";
  ctx.lineWidth = Math.max(4, g.w / 300);
  for (const b of boxes) ctx.strokeRect(b.x, b.y, b.w, b.h);
  return c;
}

export async function render(file: Blob, v: Variant): Promise<HTMLCanvasElement> {
  return (await renderPasses(file, v))[0].canvases[0];
}

type Worker = { setParameters(p: Record<string, string>): Promise<unknown>; recognize(img: HTMLCanvasElement): Promise<{ data: { text: string } }> };

export async function recognise(worker: Worker, canvas: HTMLCanvasElement, v: Variant): Promise<string> {
  await worker.setParameters({ tessedit_pageseg_mode: v.psm ?? "3", tessedit_char_whitelist: v.whitelist ? WHITELIST : "", preserve_interword_spaces: "1" });
  return (await worker.recognize(canvas)).data.text;
}

/** Read every canvas of a pass and join the texts (blank line between blocks). */
export async function recognisePass(worker: Worker, pass: Pass, v: Variant): Promise<string> {
  const parts: string[] = [];
  for (const c of pass.canvases) parts.push(await recognise(worker, c, v));
  return parts.join("\n\n");
}
