// Face landmarks (MediaPipe Face Landmarker, 478 points, in-browser) -> face crop, face regions, quality checks.
import type { FaceLandmarker } from "@mediapipe/tasks-vision";

export type Pt = { x: number; y: number }; // pixel coordinates in the source image
export type Region = "dahi" | "hidung" | "pipi kiri" | "pipi kanan" | "dagu";
// FACEMESH_FACE_OVAL
const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];

let lm: Promise<FaceLandmarker> | null = null;
let quiet = false;
export function loadLandmarker() {
  if (!quiet) {
    // MediaPipe prints this info line through console.error, which the Next dev overlay shows as an error; other errors still pass through.
    quiet = true;
    const err = console.error;
    console.error = (...a: unknown[]) => {
      if (typeof a[0] === "string" && a[0].startsWith("INFO: Created TensorFlow Lite XNNPACK delegate")) return;
      err.apply(console, a);
    };
  }
  lm ??= (async () => {
    const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
    const fileset = await FilesetResolver.forVisionTasks("/mediapipe");
    return FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: "/models/face_landmarker.task" },
      runningMode: "IMAGE",
      numFaces: 1,
    });
  })().catch((e) => {
    lm = null;
    throw e;
  });
  return lm;
}

export type Face = {
  oval: Pt[];
  box: { x: number; y: number; w: number; h: number }; // face bounding box in source pixels
  point: (i: number) => Pt;
  region: (p: Pt) => Region | null; // null = outside the face oval
  frontal: boolean; // yaw roughly zero
};

function inPoly(p: Pt, poly: Pt[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    if (poly[i].y > p.y !== poly[j].y > p.y && p.x < ((poly[j].x - poly[i].x) * (p.y - poly[i].y)) / (poly[j].y - poly[i].y) + poly[i].x) inside = !inside;
  }
  return inside;
}

/** Returns null when no face is found. */
export async function detectFace(img: HTMLCanvasElement | ImageBitmap): Promise<Face | null> {
  const res = (await loadLandmarker()).detect(img);
  const L = res.faceLandmarks[0];
  if (!L) return null;
  const W = img.width;
  const H = img.height;
  const point = (i: number): Pt => ({ x: L[i].x * W, y: L[i].y * H });
  const oval = OVAL.map(point);
  const xs = oval.map((p) => p.x);
  const ys = oval.map((p) => p.y);
  const box = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  // Reference points: 168 between brows, 1 nose tip, 2 under nose, 17 lower lip, 129/358 nostril wings, 234/454 face edges.
  const brow = point(168).y;
  const mouth = point(17).y;
  const noseL = point(129).x - box.w * 0.04;
  const noseR = point(358).x + box.w * 0.04;
  const noseBottom = point(2).y;
  // Frontal check: the nose tip should sit midway between the two face edges.
  const mid = (point(234).x + point(454).x) / 2;
  const frontal = Math.abs(point(1).x - mid) < box.w * 0.08;
  const region = (p: Pt): Region | null => {
    if (!inPoly(p, oval)) return null;
    if (p.y < brow) return "dahi";
    if (p.y > mouth) return "dagu";
    if (p.x >= noseL && p.x <= noseR && p.y <= noseBottom) return "hidung";
    return p.x < (noseL + noseR) / 2 ? "pipi kiri" : "pipi kanan";
  };
  return { oval, box, point, region, frontal };
}

/** Crop the face (with margin) from the source image into a canvas. */
export function cropFace(src: HTMLCanvasElement | ImageBitmap, f: Face, margin = 0.2) {
  const mx = f.box.w * margin;
  const my = f.box.h * margin;
  const x = Math.max(0, f.box.x - mx);
  const y = Math.max(0, f.box.y - my);
  const w = Math.min(src.width - x, f.box.w + 2 * mx);
  const h = Math.min(src.height - y, f.box.h + 2 * my);
  const c = document.createElement("canvas");
  c.width = Math.round(w);
  c.height = Math.round(h);
  c.getContext("2d", { willReadFrequently: true })!.drawImage(src, x, y, w, h, 0, 0, c.width, c.height);
  return { canvas: c, ox: x, oy: y };
}
