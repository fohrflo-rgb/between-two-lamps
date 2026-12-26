// The whole puzzle in arithmetic: blocks on a grid, and the shadows they throw on two walls (and later on the floor).
// Front shadow: x across, y up. Side shadow: z across, y up. Floor shadow: x across, z away from the back wall.
export const id = (l, x, y, z) => x + l.w * (z + l.d * y);
export const at = (l, i) => ({ x: i % l.w, z: Math.floor(i / l.w) % l.d, y: Math.floor(i / (l.w * l.d)) });
const parse = rows => rows.map(r => [...r].map(c => c === "#"));

/** Turns the drawings of a level into masks, bottom row first. The side wall is seen from the right, so its drawing runs towards the back. */
export function prepare(level) {
  const front = parse(level.front).reverse(), side = parse(level.side).reverse().map(r => r.reverse()), top = level.top ? parse(level.top) : null;
  return { ...level, w: front[0].length, d: side[0].length, h: front.length, F: front, S: side, T: top };
}
export function neighbours(l, i) {
  const { x, y, z } = at(l, i), out = [];
  if (x) out.push(i - 1); if (x < l.w - 1) out.push(i + 1); if (z) out.push(i - l.w); if (z < l.d - 1) out.push(i + l.w);
  if (y) out.push(i - l.w * l.d); if (y < l.h - 1) out.push(i + l.w * l.d); return out;
}
/** Blocks that hold on to the floor, directly or through others. */
export function standing(l, blocks) {
  const seen = new Set(), stack = [...blocks].filter(i => i < l.w * l.d); stack.forEach(i => seen.add(i));
  while (stack.length) for (const n of neighbours(l, stack.pop())) if (blocks.has(n) && !seen.has(n)) { seen.add(n); stack.push(n); }
  return seen;
}
/** A block needs the floor or another block to hold on to. */
export const fits = (l, blocks, i) => !blocks.has(i) && (i < l.w * l.d || neighbours(l, i).some(n => blocks.has(n)));

export function shadows(l, blocks) {
  const F = l.F.map(r => r.map(() => 0)), S = l.S.map(r => r.map(() => 0)), T = Array.from({ length: l.d }, () => Array(l.w).fill(0));
  for (const i of blocks) { const { x, y, z } = at(l, i); F[y][x]++; S[y][z]++; T[z][x]++; }
  return { F, S, T };
}
/** Counts what is missing and what is too much on every wall. */
export function compare(l, blocks) {
  const s = shadows(l, blocks); let missing = 0, extra = 0;
  for (const k of l.T ? ["F", "S", "T"] : ["F", "S"]) l[k].forEach((row, a) => row.forEach((want, b) => { if (want && !s[k][a][b]) missing++; if (!want && s[k][a][b]) extra++; }));
  return { ...s, missing, extra, done: !missing && !extra };
}
/** Fewest blocks any answer can have: each layer needs as many as its wider shadow. */
export const floorOf = l => l.F.reduce((a, r, y) => a + Math.max(r.filter(Boolean).length, l.S[y].filter(Boolean).length), 0);
