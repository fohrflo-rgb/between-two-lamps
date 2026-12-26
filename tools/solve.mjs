// Looks for the smallest standing answer to every level (annealing) and writes it down, so that the game knows a fair limit and a hint.
import fs from "node:fs"; import { LEVELS } from "../src/levels.js"; import { prepare, standing, compare, floorOf, at, neighbours } from "../src/rules.js";
let seed = 7; const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
export function search(l, ms = 2500) {
  const n = l.w * l.d * l.h, ok = []; for (let i = 0; i < n; i++) { const { x, y, z } = at(l, i); if (l.F[y][x] && l.S[y][z] && (!l.T || l.T[z][x])) ok.push(i); }
  const all = new Set(ok), firm = standing(l, all); if (!compare(l, firm).done) return { stuck: compare(l, firm), room: ok.length };
  const cost = b => b.size + 6 * compare(l, b).missing + 3 * (b.size - standing(l, b).size); let best = firm; const low = floorOf(l), end = Date.now() + ms;
  while (Date.now() < end && best.size > low) {
    let cur = new Set(best), c = cost(cur);
    for (let k = 0, K = 6000; k < K; k++) {
      const t = 2.2 * (1 - k / K) + 0.08, i = ok[Math.floor(rnd() * ok.length)], next = new Set(cur); if (!next.delete(i)) next.add(i);
      if (rnd() < 0.5) { const near = neighbours(l, i).filter(j => all.has(j)); if (near.length) { const j = near[Math.floor(rnd() * near.length)]; if (!next.delete(j)) next.add(j); } }
      const d = cost(next); if (d <= c || rnd() < Math.exp((c - d) / t)) { cur = next; c = d; if (cur.size < best.size && compare(l, cur).done && standing(l, cur).size === cur.size) best = cur; }
    }
  }
  return { best: [...best].sort((a, b) => a - b), low, room: ok.length };
}
if (process.argv[1]?.endsWith("solve.mjs")) {
  const only = process.argv[2] ? [+process.argv[2]] : LEVELS.map((_, i) => i), out = {};
  for (const i of only) { const r = search(prepare(LEVELS[i])); if (r.stuck) { console.log(i + 1, LEVELS[i].name, "UNMÖGLICH", "fehlt", r.stuck.missing, "Platz", r.room, JSON.stringify(["F", "S", "T"].map(k => prepare(LEVELS[i])[k]?.flatMap((row, a) => row.flatMap((w, b) => w && !r.stuck[k][a][b] ? [k + a + "," + b] : [])))));  } else { console.log(i + 1, LEVELS[i].name, "Bestes", r.best.length, "Untergrenze", r.low, "Platz", r.room); out[i] = r.best; } }
  if (!process.argv[2]) fs.writeFileSync(new URL("../src/answers.json", import.meta.url), JSON.stringify(LEVELS.map((_, i) => out[i] ?? null)));
}
