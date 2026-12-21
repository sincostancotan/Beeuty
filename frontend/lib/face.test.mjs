// node --experimental-strip-types lib/face.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { qualityGate } from "./face.ts";

// boundaries
assert.ok(qualityGate(10, 100).block?.includes("buram"));
assert.ok(qualityGate(100, 20).block?.includes("gelap"));
assert.equal(qualityGate(20, 100).block, null);
assert.equal(qualityGate(20, 100).warn.length, 1); // 18..25: warn only
assert.deepEqual(qualityGate(120, 110, 600), { warn: [], block: null }); // good photo
assert.equal(qualityGate(120, 110, 200).warn.length, 1); // small face
assert.equal(qualityGate(120, 220).warn.length, 1); // glare

// the gate against the experiment it was derived from: blocked photos must be the ones the detector got wrong, passed photos the ones it got right
const { rows } = JSON.parse(readFileSync(new URL("../../eval/quality_gate.json", import.meta.url), "utf8"));
const acc = (rs) => rs.filter((r) => r.grade === r.label).length / rs.length;
const clean = acc(rows.filter((r) => r.kind === "clean"));
const g = rows.map((r) => ({ r, ...qualityGate(r.sharp, r.mean, r.long) }));
const blocked = g.filter((x) => x.block).map((x) => x.r);
const clear = g.filter((x) => !x.block && !x.warn.length).map((x) => x.r);
console.log({ clean: +clean.toFixed(3), blocked: blocked.length, blockedAcc: +acc(blocked).toFixed(3), clear: clear.length, clearAcc: +acc(clear).toFixed(3) });
assert.ok(acc(blocked) <= clean - 0.15, "blocked photos should lose >= 0.15 accuracy");
assert.ok(acc(clear) >= clean - 0.07, "passed photos should lose < 0.07 accuracy");
console.log("face gate tests ok");
