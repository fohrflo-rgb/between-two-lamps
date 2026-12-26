// Films "How Between Two Lamps was made": the real game, the real search, the real mistake.
// PW=<playwright> CHROME=<chromium> [FPS=30] [ONLY=seams,stuck] node tools/making.mjs <url> <out.mp4>     (first: python tools/narrate.py)
import fs from "node:fs"; import { LEVELS } from "../src/levels.js"; import { prepare, at, id, standing, compare, neighbours } from "../src/rules.js"; import { camera } from "./camera.mjs";
const here = new URL("..", import.meta.url).pathname, timing = JSON.parse(fs.readFileSync(here + "media/voice/timing.json")), answers = JSON.parse(fs.readFileSync(here + "src/answers.json")), only = process.env.ONLY?.split(","), voices = [];
const [url, out] = process.argv.slice(2), cam = await camera(url, out, { seconds: 145 }), { p, FPS, real, frame, hold, to, skip, cuts } = cam;
await p.addStyleTag({ content: `body.bare #bar,body.bare #tools,body.bare #talk,body.bare #next-row,body.bare #film-hand,body.still #tools,body.still #talk,body.still #next-row{display:none!important}
#cap{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:80;max-width:1010px;width:max-content;padding:9px 20px;border-radius:9px;background:rgba(18,13,18,.88);font-size:21px;line-height:1.38;text-align:center;text-wrap:balance}#cap:empty{display:none}
#note{position:fixed;left:54px;top:46px;z-index:70;width:330px}#note h2{font:600 50px/.95 Caveat,cursive;margin:0 0 14px}#note p{margin:0 0 9px;font-size:19px;line-height:1.4;max-width:300px}#note b{color:var(--warm)}#note i{color:var(--cool);font-style:normal;font-weight:600}#note .num{font-size:44px;font-weight:600;font-variant-numeric:tabular-nums}
#bars{display:grid;gap:7px;margin-top:14px}#bars div{display:flex;align-items:center;gap:10px;font-size:15px}#bars span{width:112px;text-align:right;white-space:nowrap}#bars em{height:15px;border-radius:3px;background:#ff6a4d;font-style:normal}#bars s{text-decoration:none;font-variant-numeric:tabular-nums}` });
await p.evaluate(() => { for (const id of ["cap", "note"]) { const d = document.createElement("div"); d.id = id; document.body.append(d); } });
const note = html => p.evaluate(h => { document.getElementById("note").innerHTML = h; }, html), cap = text => p.evaluate(t => { document.getElementById("cap").textContent = t; }, text), lay = list => p.evaluate(l => { window.game.lay(l); }, list), rest = (az, el) => p.evaluate(([az, el]) => window.game.room.rest(Math.PI / 4 + az, el), [az, el]), bare = on => p.evaluate(on => { document.body.classList.toggle("bare", on); }, on);
/** Moves the room out of the way of the text on the left, and closer if asked. */
const lens = (zoom = 1, side = -0.13, up = 0) => p.evaluate(([zoom, side, up]) => { const { cam } = window.game.room.inside; cam.zoom = zoom; cam.setViewOffset(innerWidth, innerHeight, innerWidth * side, innerHeight * (0.045 + up), innerWidth, innerHeight); }, [zoom, side, up]);
/** Speaks one line while the picture goes on: each(k, share of the line) runs before every frame. */
async function say(part, n, each = null, after = 0.35) { const line = timing[part][n], total = Math.round((line.seconds + after) * FPS); voices.push({ at: cam.time + 0.05, file: here + "media/voice/" + line.file }); await cap(line.text); for (let k = 0; k < total; k++) { if (each) await each(k, k / (line.seconds * FPS)); await frame(); } await cap(""); }
/** A long line shows its words in pieces. */
const scene = async (name, go) => { if (only && !only.includes(name)) return; cuts.push([]); await go(); };
const begin = async (n, list = []) => { await p.evaluate(n => { window.__silent = true; window.game.start(n); }, n); await p.evaluate(() => { document.body.classList.add("bare"); }); await lay(list); await p.evaluate(() => { window.__silent = false; }); };
const count = l => [...l].length;

// The same search as tools/solve.mjs, but it leaves a trail.
function trail(n, steps) {
  const l = prepare(LEVELS[n]), ok = []; for (let i = 0; i < l.w * l.d * l.h; i++) { const { x, y, z } = at(l, i); if (l.F[y][x] && l.S[y][z]) ok.push(i); } const can = new Set(ok);
  for (let seed = 1; ; seed++) {
    let s = seed; const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32, cost = b => b.size + 6 * compare(l, b).missing + 3 * (b.size - standing(l, b).size); let cur = new Set(ok.filter(() => rnd() < 0.12)), c = cost(cur); const seen = [], K = 6000;
    for (let k = 0; k < K; k++) { if (k % Math.floor(K / steps) === 0) seen.push({ list: [...cur], c, missing: compare(l, cur).missing, loose: cur.size - standing(l, cur).size }); const t = 14 * (1 - k / K) ** 3 + 0.08, next = new Set(cur), i = ok[Math.floor(rnd() * ok.length)]; if (!next.delete(i)) next.add(i); if (rnd() < 0.5) { const near = neighbours(l, i).filter(j => can.has(j)); if (near.length) { const j = near[Math.floor(rnd() * near.length)]; if (!next.delete(j)) next.add(j); } } const d = cost(next); if (d <= c || rnd() < Math.exp((c - d) / t)) { cur = next; c = d; } }
    if (compare(l, cur).done && standing(l, cur).size === cur.size) { seen.push({ list: [...cur], c, missing: 0, loose: 0 }); return seen; }
  }
}
/** How many blocks of the stored answer cannot be placed by pointing at a face the first camera could see. */
function hidden(n) { const l = prepare(LEVELS[n]), got = new Set(); for (let more = true; more;) { more = false; for (const i of answers[n]) if (!got.has(i)) { const { x, y, z } = at(l, i); if (!y || (x && got.has(id(l, x - 1, y, z))) || got.has(id(l, x, y - 1, z)) || (z && got.has(id(l, x, y, z - 1)))) { got.add(i); more = true; } } } return answers[n].length - got.size; }

if (process.env.TRAIL) { const t = trail(7, 150); console.log(t.filter((_, i) => i % 10 === 0).map(s => [s.list.length, s.missing, s.loose].join("/")).join(" ")); process.exit(); }
await p.click("#begin"); await skip(60); await bare(true);
await scene("twice", async () => { await begin(11, answers[11]); await lens(1, 0); await rest(-0.55, 0.42); await skip(900); await real(300); await rest(0.55, 0.42); await say("twice", 0, (k, s) => rest(-0.55 + 1.1 * Math.min(1, s), 0.42)); await note("<h2>How Between Two Lamps was made</h2>"); await lens(); await say("twice", 1, (k, s) => rest(0.55 - 0.55 * Math.min(1, s), 0.42 + 0.08 * Math.min(1, s)), 0.5); });
await scene("rule", async () => {
  await begin(3); await lens(); await rest(0, 0.5); const l = prepare(LEVELS[3]), way = []; const X = l.w - 1, Y = l.h - 1, Z = l.d - 1, go = (from, to, f) => { for (let v = from; v !== to; v += Math.sign(to - from)) way.push(f(v)); }; go(0, X, x => [x, 0, 0]); go(0, Z, z => [X, 0, z]); go(0, Y, y => [X, y, Z]); go(X, 0, x => [x, Y, Z]); go(Z, 0, z => [0, Y, z]); go(Y, 0, y => [0, y, 0]);
  let last = -1, t = 0; const walk = async () => { const i = Math.floor(t++ / FPS * 2.4) % way.length; if (i === last) return; last = i; const [x, y, z] = way[i]; await lay([id(l, x, y, z)]); await note(`<h2>One rule</h2><p><b>Front lamp</b><br><span class="num">across ${x + 1}, up ${y + 1}</span></p><p><i>Side lamp</i><br><span class="num">deep ${z + 1}, up ${y + 1}</span></p>`); };
  await say("rule", 0, walk); await say("rule", 1, walk, 0.5);
});
await scene("search", async () => {
  await begin(7); await lens(); await rest(0, 0.5); const speech = timing.search, frames = Math.round((speech[0].seconds + speech[1].seconds + 0.7) * FPS), path = trail(7, 150); let t = 0, last = -1;
  const step = async () => { const i = Math.min(path.length - 1, Math.floor(t++ / frames * path.length)); if (i === last) return; last = i; const s = path[i]; await lay(s.list); await note(`<h2>Looking for the pile</h2><p>Blocks<br><span class="num">${s.list.length}</span></p><p>Missing shadow<br><span class="num">${s.missing}</span></p><p>Floating<br><span class="num">${s.loose}</span></p>`); };
  await say("search", 0, step); await say("search", 1, step); await say("search", 2, async () => { t = frames; await step(); }, 0.5);
});
await scene("seams", async () => {
  await begin(11, answers[11]); const open = on => p.evaluate(on => { for (const m of window.game.room.inside.blocks.values()) { window.__sharp ??= m.customDepthMaterial; m.customDepthMaterial = on ? undefined : window.__sharp; } }, on); await open(true); await rest(0.25, 0.42); await lens(2.1, 0.1, -0.12); await note(""); await skip(700);
  await say("seams", 0, null, 0.6); await say("seams", 1, async (k, s) => { if (k && s >= 0.42 && s < 0.42 + 1 / FPS) await open(false); }, 0.6); await open(false);
});
await scene("song", async () => {
  await begin(11, answers[11]); await lens(); await rest(0, 0.4); await note("<h2>The answer is a song</h2><p><b>Front wall: right hand</b></p><p><i>Side wall: left hand</i></p>"); await skip(500); let last = -1; const band = c => p.evaluate(([c, l]) => { window.game.room.play(c); window.game.lay(l); }, [c, answers[11]]);
  await say("song", 0, async k => { const c = Math.floor(k / FPS * 1.6) % 7 - 1; if (c !== last) await band(last = c); }, 0.3); await band(-1);
  const [final] = [...answers[11]].sort((a, b) => b - a); await lay(answers[11].filter(i => i !== final)); await p.evaluate(i => window.game.put(i), final); await hold(3.95); await p.evaluate(() => { window.game.room.play(-1); });
});
await scene("stuck", async () => {
  // Shown with the old limits of the camera: only the front of the table.
  await begin(3); await lens(1, 0); await rest(0, 0.5); await note(""); const l = prepare(LEVELS[3]), got = new Set(); for (let more = true; more;) { more = false; for (const i of answers[3]) if (!got.has(i)) { const { x, y, z } = at(l, i); if (!y || (x && got.has(id(l, x - 1, y, z))) || got.has(id(l, x, y - 1, z)) || (z && got.has(id(l, x, y, z - 1)))) { got.add(i); more = true; } } }
  await lay([...got]); await p.evaluate(() => { document.body.classList.remove("bare"); document.body.classList.add("still"); }); await skip(500);
  voices.push({ at: cam.time + 0.05, file: here + "media/voice/" + timing.stuck[0].file }); await cap(timing.stuck[0].text); const miss = answers[3].find(i => !got.has(i)), q = await p.evaluate(i => window.game.room.screen(i), miss), end = cam.time + timing.stuck[0].seconds + 0.35; await to(q.x + 60, q.y + 40, 0.9); while (cam.time < end) { const h = cam.hand; await to(q.x + (h.x > q.x ? -34 : 38), q.y + (h.y > q.y ? -26 : 30), 0.45); await p.mouse.move(cam.hand.x, cam.hand.y); } await cap("");
  await say("stuck", 1, null); await bare(true); await rest(0.1, 0.5); await lens();
  await note(`<h2>Out of reach</h2><p>Blocks in our own answer that no mouse could place</p><div id="bars">${LEVELS.map((v, n) => `<div><span>${v.name}</span><em style="width:${hidden(n) * 7}px"></em><s>${hidden(n)}</s></div>`).join("")}</div>`); await say("stuck", 2, null, 1.6);
});
await scene("fix", async () => {
  await begin(7, answers[7]); await lens(1, 0); await note(""); await rest(0, 0.5); await skip(400); await say("fix", 0, (k, s) => s < 0.62 ? rest(-Math.PI * 1.1 * Math.min(1, s / 0.55), 0.5) : rest(-Math.PI * 1.1 - 1.2 * Math.min(1, (s - 0.62) / 0.38), 0.5 - 1.1 * Math.min(1, (s - 0.62) / 0.3)), 0.7);
  // The test at work: it points at one place after another.
  const l = prepare(LEVELS[7]), order = [], got = new Set(); while (order.length < answers[7].length) { const i = answers[7].find(i => !got.has(i) && (at(l, i).y === 0 || neighbours(l, i).some(j => got.has(j)))); got.add(i); order.push(i); } await lens(); await rest(0, 0.5); let last = -1; const total = timing.fix[1].seconds;
  await say("fix", 1, async (k, s) => { const n = Math.min(order.length, 1 + Math.floor(s * 1.02 * order.length)); if (n !== last) { last = n; await lay(order.slice(0, n)); await note(`<h2>Every block, by hand</h2><p>Level 8 of 12</p><p><span class="num">${n} of ${order.length}</span></p>`); } }, 0.7);
});
await scene("end", async () => { await begin(11, answers[11]); await lens(); await rest(0, 0.42); await note(`<h2>Does an answer exist?</h2><h2 style="color:var(--warm)">Can a hand reach it?</h2>`); await skip(400); await say("end", 0, (k, s) => rest(0.35 * Math.min(1, s), 0.42), 0.8); await note(`<h2>Between Two Lamps</h2><p>Design, code and tests: Claude Code</p><p>Voices: Kokoro, on our own computer</p><p>Light: Three.js</p>`); for (let i = 0; i < 3.6 * FPS; i++) { await p.evaluate(v => window.game.room.light(v), 1 - i / (3.6 * FPS) * 0.85); await frame(); } });
await cam.finish(voices);
