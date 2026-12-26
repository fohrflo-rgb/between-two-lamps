import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { LEVELS } from "../src/levels.js"; import { prepare, compare, standing, fits, at, id, floorOf } from "../src/rules.js";
const answers = JSON.parse(fs.readFileSync(new URL("../src/answers.json", import.meta.url))), voices = JSON.parse(fs.readFileSync(new URL("../src/voices.json", import.meta.url)));
test("every level has an answer that can be built block by block", () => {
  assert.equal(answers.length, LEVELS.length);
  LEVELS.forEach((v, n) => { const l = prepare(v), left = new Set(answers[n]), b = new Set(); while (left.size) { const i = [...left].find(i => fits(l, b, i)); assert.notEqual(i, undefined, `${v.name}: nothing fits`); b.add(i); left.delete(i); } assert.ok(compare(l, b).done, v.name); assert.equal(standing(l, b).size, b.size); assert.ok(b.size >= floorOf(l)); });
});
test("drawings are complete: equal widths, equal heights, six rows at most", () => {
  for (const v of LEVELS) { for (const k of ["front", "side"]) { assert.ok(v[k].every(r => r.length === v[k][0].length && /^[.#]+$/.test(r)), v.name + k); assert.ok(v[k].length <= 6); } assert.equal(v.front.length, v.side.length, v.name); if (v.top) { assert.equal(v.top.length, v.side[0].length); assert.ok(v.top.every(r => r.length === v.front[0].length)); } }
});
test("one block short is never enough in the levels without spare blocks", () => { LEVELS.forEach((v, n) => { if (v.spare) return; const l = prepare(v); for (const i of answers[n]) { const b = new Set(answers[n]); b.delete(i); assert.ok(!compare(l, b).done || standing(l, b).size < b.size, `${v.name}: block ${i} is not needed`); } }); });
test("the side wall is drawn as it is seen, not mirrored", () => { const l = prepare(LEVELS[0]); assert.deepEqual(l.S[0], [true, true, true]); assert.deepEqual(l.S[2], [false, false, true]); });
test("blocks that lose their hold fall, the others stay", () => { const l = prepare(LEVELS[0]), a = id(l, 1, 0, 1), b = id(l, 1, 1, 1), c = id(l, 1, 2, 1); assert.equal(standing(l, new Set([a, b, c])).size, 3); assert.equal(standing(l, new Set([a, c])).size, 1); assert.ok(!fits(l, new Set([a]), c)); assert.deepEqual(at(l, b), { x: 1, y: 1, z: 1 }); });
test("every line has a voice", () => { LEVELS.forEach((v, n) => ["before", "after"].forEach(w => v[w].forEach((_, i) => { const k = `${n}-${w}-${i}`; assert.ok(voices[k] > 0.3, k); assert.ok(fs.existsSync(new URL(`../public/voices/${k}.mp3`, import.meta.url)), k); }))); });
