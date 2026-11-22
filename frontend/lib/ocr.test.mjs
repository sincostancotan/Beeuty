// Run: node --experimental-strip-types lib/ocr.test.mjs
import assert from "node:assert/strict";
import { extractIngredients } from "./ocr.ts";

assert.equal(
  extractIngredients("NET WT 50 ml\nINGREDIENTS: Aqua, Glycerin, Niacin-\namide, Parfum.\nWARNING: for external use only"),
  "Aqua, Glycerin, Niacinamide, Parfum",
);
assert.equal(extractIngredients("Komposisi : Water , Retinol ,\nTocopherol. Cara pakai: oleskan"), "Water, Retinol, Tocopherol");
assert.equal(extractIngredients("Aqua, Glycerin"), "Aqua, Glycerin"); // no keyword: keep everything
console.log("ocr tests ok");
