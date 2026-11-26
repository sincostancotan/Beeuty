// node --experimental-strip-types lib/ocrprep.test.mjs
import assert from "node:assert/strict";
import { boxBlur, crop, estimateSkew, findTextBlocks, invert, lightNormalise, resizeToWidth, rotate, textPolarity } from "./ocrprep.ts";

/** Synthetic "label": rows of dark word-like dashes on a light page, text lines every 14 px. */
function page(w = 700, h = 500) {
  const d = new Float32Array(w * h).fill(230);
  for (let y = 30; y < h - 30; y += 18) {
    for (let x = 30; x < w - 40; x += 1) {
      const word = Math.floor((x - 30) / 12) % 6 !== 5;
      if (word) for (let t = 0; t < 7; t++) d[(y + t + ((x * 7) % 3 === 0 ? 1 : 0)) * w + x] = 40; // strokes 7 px thick, line pitch 18 px
    }
  }
  return { w, h, d };
}
const rowEnergy = (g) => { // unevenness of the row sums in the central 360x240 patch, at native resolution (high when text lines are horizontal)
  const w = 360, h = 240, x0 = Math.floor((g.w - w) / 2), y0 = Math.floor((g.h - h) / 2), rows = new Float32Array(h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) rows[y] += Math.max(0, 230 - g.d[(y0 + y) * g.w + x0 + x]);
  return rows.reduce((a, r) => a + r * r, 0);
};

const upright = page();
for (const deg of [-25, -12, 8, 20, 36]) {
  const tilted = rotate(upright, deg, 230);
  const est = estimateSkew(tilted);
  const fixed = rotate(tilted, est, 230);
  assert.ok(Math.abs(est + deg) <= 3 || Math.abs(Math.abs(est + deg) - 180) <= 3, `skew ${deg}: estimated ${est}`);
  const gain = rowEnergy(fixed) / rowEnergy(tilted); // straightening must make the text rows clearly more uneven than they were while tilted
  assert.ok(gain > (Math.abs(deg) >= 12 ? 2 : 1.2), `skew ${deg}: lines not straightened (gain ${gain.toFixed(2)})`);
}
assert.equal(estimateSkew(upright), 0, "upright text must stay at 0");
// a tall, narrow column of upright text must NOT be turned 90 degrees to make it wide (the flaw of a plain sum of squares)
const tall = page(260, 700);
assert.equal(estimateSkew(tall), 0, "tall upright text block must stay at 0");
// a solid block with no text lines must not be rotated
const block = { w: 400, h: 400, d: new Float32Array(160000).fill(230) };
for (let y = 100; y < 300; y++) for (let x = 100; x < 300; x++) block.d[y * 400 + x] = 40;
assert.equal(estimateSkew(block), 0, "solid block has no line direction");

// polarity: dark print vs light print, and independent of overall brightness
assert.equal(textPolarity(upright), -1);
assert.equal(textPolarity(invert(upright)), 1);
const darkPhoto = { ...upright, d: upright.d.map((v) => v * 0.2) };
assert.equal(textPolarity(darkPhoto), -1, "an underexposed white pack still has dark print");

// light normalisation flattens a strong brightness gradient: text contrast becomes similar on the dark and bright side
const grad = { ...upright, d: upright.d.map((v, i) => v * (0.15 + 0.85 * ((i % upright.w) / upright.w))) };
const flat = lightNormalise(grad);
const contrast = (g, x0, x1) => { let lo = 255, hi = 0; for (let y = 100; y < 300; y++) for (let x = x0; x < x1; x++) { const v = g.d[y * g.w + x]; lo = Math.min(lo, v); hi = Math.max(hi, v); } return hi - lo; };
assert.ok(contrast(grad, 40, 140) < 0.5 * contrast(grad, 560, 660), "test image should start with a gradient");
assert.ok(contrast(flat, 40, 140) > 0.7 * contrast(flat, 560, 660), "text should be as visible on the dark side as on the bright side after normalisation");
assert.ok(Math.abs(boxBlur({ w: 4, h: 4, d: new Float32Array(16).fill(7) }, 1).d[5] - 7) < 1e-4);

// text blocks: a paragraph among clutter (a barcode, a big dark blob like a hand) must be found, the clutter must not
{
  const W = 900, H = 700, d = new Float32Array(W * H).fill(235);
  const txt = page(380, 200);
  for (let y = 0; y < 200; y++) for (let x = 0; x < 380; x++) d[(430 + y) * W + 60 + x] = txt.d[y * 380 + x]; // paragraph at (60,430) 380x200
  for (let y = 60; y < 200; y++) for (let x = 560; x < 840; x++) if (Math.floor((x - 560) / 3) % 2 === 0) d[y * W + x] = 20; // barcode-like dense bars
  for (let y = 250; y < 420; y++) for (let x = 600; x < 880; x++) d[y * W + x] = 90; // big dark blob
  const blocks = findTextBlocks({ w: W, h: H, d }, 3);
  assert.ok(blocks.length >= 1, "paragraph not found");
  const b = blocks[0], ix = Math.max(0, Math.min(b.x + b.w, 440) - Math.max(b.x, 60)), iy = Math.max(0, Math.min(b.y + b.h, 630) - Math.max(b.y, 430));
  assert.ok((ix * iy) / (380 * 200) > 0.6, `best block should cover the paragraph, got ${JSON.stringify(b)}`);
  for (const bl of blocks) assert.ok(bl.x + bl.w < 560 || bl.y > 210, "barcode region must not be returned as text");
  const c = crop({ w: W, h: H, d }, b), r = resizeToWidth(c, c.w * 2);
  assert.ok(r.w === c.w * 2 && Math.abs(r.h - c.h * 2) <= 1);
}
console.log("ocrprep: all checks passed");
