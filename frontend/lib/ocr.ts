/** Pull the ingredient list out of raw OCR text of a product label. Pure function (tested in lib/ocr.test.mjs). */
export function extractIngredients(raw: string): string {
  let t = raw.replace(/-\s*\n\s*/g, "").replace(/\s*\n\s*/g, " ").replace(/\s+/g, " ").trim();
  const m = /(ingredients?|komposisi|bahan)\s*[:;.]?\s*/i.exec(t);
  if (m) t = t.slice(m.index + m[0].length);
  // Stop at the usual text that follows the list on a label.
  const end = /\b(warning|caution|peringatan|how to use|cara pakai|directions|dist(ributed)? by|made in|batch|exp\b|best before)/i.exec(t);
  if (end) t = t.slice(0, end.index);
  return t.replace(/[|_]+/g, " ").replace(/\s+,/g, ",").replace(/\s+/g, " ").replace(/[.\s]+$/, "").trim();
}
