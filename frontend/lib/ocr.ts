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

/** BPOM notification numbers on Indonesian labels: NA/NB/NC/ND/NE + 11 digits, sometimes with a space ("NA 18201200455"). */
export function extractBpom(raw: string): string | null {
  const m = /(?<![A-Z0-9])(N[A-E])\s?(\d{11})(?!\d)/i.exec(raw.replace(/[Oo](?=\d{10})/g, "0"));
  return m ? (m[1] + m[2]).toUpperCase() : null;
}

/** Split an extracted list into clean ingredient tokens: drops OCR debris such as stray symbols and one-letter fragments. */
export function cleanTokens(list: string): string[] {
  return list
    .split(/[,;·•]|\.\s(?=[A-Z])/)
    .map((t) => t.replace(/[^\p{L}\p{N}\s\-/().'+]/gu, " ").replace(/\s+/g, " ").trim())
    .filter((t) => t.length >= 3 && /\p{L}{3}/u.test(t));
}

/** Share of tokens that look like words (mostly letters). Used to pick the better of two OCR passes without any dictionary. */
export function legibility(tokens: string[]): number {
  if (!tokens.length) return 0;
  const good = tokens.filter((t) => (t.match(/\p{L}/gu)?.length ?? 0) / t.length >= 0.85).length;
  return good * (good / tokens.length); // rewards both the count and the clean fraction
}
