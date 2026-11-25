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
import { cleanTokens, extractBpom, legibility } from "./ocr.ts";
assert.equal(extractBpom("Reg. POM NA 18201200455 Made in ID"), "NA18201200455");
assert.equal(extractBpom("NC1419O1234567"), null);
assert.equal(extractBpom("no number 123"), null);
assert.deepEqual(cleanTokens("Aqua, Glyc|erin, x, Niacinamide; ~~, Parfum"), ["Aqua", "Glyc erin", "Niacinamide", "Parfum"]);
assert.ok(legibility(["Aqua", "Glycerin", "Parfum"]) > legibility(["Aq1a", "Gl7c3r1n", "Par"]));
console.log("ocr extra tests ok");
