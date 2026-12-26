// Plays in a real browser. node e2e/play.mjs hands|hints|reach <url> [from,to]   (PW = path to playwright, CHROME = path to chromium)
import { createRequire } from "node:module"; import assert from "node:assert/strict"; const { chromium } = createRequire(import.meta.url)(process.env.PW);
const [what, url, range = "0,11"] = process.argv.slice(2), b = await chromium.launch({ executablePath: process.env.CHROME, args: [...(process.env.GPU ? ["--use-angle=gl-egl", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]), "--autoplay-policy=no-user-gesture-required"] }), err = [];
const open = async (o = {}) => { const p = await (await b.newContext({ viewport: { width: 760, height: 560 }, reducedMotion: "reduce", ...o })).newPage(); p.on("pageerror", e => err.push(String(e))); p.on("console", m => m.type() === "error" && err.push(m.text())); await p.goto(url + "#test"); await p.waitForFunction(() => window.game); return p; };
const state = p => p.evaluate(() => window.game.state), spot = (p, i, kind) => p.evaluate(([i, kind]) => { for (let y = 60; y < innerHeight - 150; y += 7) for (let x = 20; x < innerWidth - 20; x += 7) { const h = window.game.room.pick(x, y); if (h && h[kind] === i && document.elementFromPoint(x, y).id === "scene") return { x, y }; } return null; }, [i, kind]);
if (what === "hands") {
  const p = await open(); await p.click("#begin"); await p.waitForTimeout(400); const want = (await p.evaluate(() => window.game.answers[0])).sort((a, b) => a - b);
  // wrong block first: crosses appear, right click takes it back
  const bad = await spot(p, 0, "add"); await p.mouse.click(bad.x, bad.y); assert.deepEqual((await state(p)).blocks, [0]); const again = await spot(p, 0, "block"); await p.mouse.click(again.x, again.y, { button: "right" }); assert.equal((await state(p)).blocks.length, 0);
  // dragging looks around and never places
  await p.mouse.move(400, 300); await p.mouse.down(); await p.mouse.move(470, 320, { steps: 3 }); await p.mouse.up(); assert.equal((await state(p)).blocks.length, 0); await p.waitForTimeout(300);
  for (const i of want.slice(0, -1)) { const at = await spot(p, i, "add"); assert.ok(at, "no place to click for " + i); await p.mouse.click(at.x, at.y); assert.ok((await state(p)).blocks.includes(i)); }
  await p.keyboard.press("u"); assert.equal((await state(p)).blocks.length, want.length - 2); 
  // finish with the keyboard alone: walk the cursor to the two missing places
  await p.focus("#scene"); await p.keyboard.press("ArrowUp"); const l = { w: 3, d: 3 }; let c = { x: 1, y: 0, z: 1 }; for (const i of want.slice(-2)) { const t = { x: i % l.w, z: Math.floor(i / l.w) % l.d, y: Math.floor(i / 9) }; for (const [k, up, down] of [["x", "ArrowRight", "ArrowLeft"], ["z", "ArrowDown", "ArrowUp"], ["y", "e", "q"]]) while (c[k] !== t[k]) { await p.keyboard.press(c[k] < t[k] ? up : down); c[k] += Math.sign(t[k] - c[k]); } await p.keyboard.press("Space"); }
  await p.waitForSelector("#next-row:not([hidden])", { timeout: 40000 }); await p.click("#next"); assert.equal((await state(p)).n, 1); await p.reload(); await p.waitForFunction(() => window.game); assert.match(await p.innerText("#begin"), /Back/); await p.click("#begin"); assert.equal((await state(p)).n, 1);
  await p.click("#open-levels"); assert.equal(await p.locator("#levels li button:not([disabled])").count(), 2); await p.keyboard.press("Escape");
  const m = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await m.tap("#begin"); await m.waitForTimeout(500); for (const i of want.slice(0, 2)) { const at = await spot(m, i, "add"); await m.touchscreen.tap(at.x, at.y); } assert.equal((await state(m)).blocks.length, 2); await m.tap("#mode"); const t = await spot(m, want[0], "block"); await m.touchscreen.tap(t.x, t.y); assert.ok(!(await state(m)).blocks.includes(want[0])); assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
} else if (what === "reach") {
  // Every place of every answer can be pointed at from somewhere, and the spot is at least 18 by 18 pixels in a small window.
  const p = await open(), [from, to] = range.split(",").map(Number); await p.click("#begin");
  for (let n = from; n <= to; n++) {
    const r = await p.evaluate(async n => {
      const g = window.game, frame = () => new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f))); g.start(n); let views = 1, least = 1e9; const views8 = [[0, 0.5], [0.8, 0.5], [-0.8, 0.5], [1.6, 0.5], [2.4, 0.5], [3.2, 0.5], [-1.6, 0.5], [-2.4, 0.5], [0, -0.55], [1.6, -0.55], [3.2, -0.55], [-1.6, -0.55]];
      for (let v = 0, idle = 0; idle < views8.length; v = (v + 1) % views8.length) {
        g.room.rest(Math.PI / 4 + views8[v][0], views8[v][1]); await frame(); let any = false;
        for (;;) { const open = g.answers[n].filter(i => !g.state.blocks.includes(i)); if (!open.length) return { views, least, phase: g.state.phase }; const area = new Map(); for (let y = 60; y < innerHeight - 60; y += 8) for (let x = 10; x < innerWidth - 10; x += 8) { const i = g.room.pick(x, y)?.add; if (open.includes(i)) area.set(i, (area.get(i) ?? 0) + 64); } const best = [...area].sort((a, b) => b[1] - a[1])[0]; if (!best || best[1] < 320) break; least = Math.min(least, best[1]); any = true; g.put(best[0]); }
        if (any) idle = 0; else idle++; views++;
      }
      return { stuck: g.answers[n].filter(i => !g.state.blocks.includes(i)) };
    }, n); console.log(n + 1, JSON.stringify(r)); assert.equal(r.phase, "song", `level ${n + 1} cannot be built with the mouse`);
  }
} else {
  // From a random start, following nothing but the hint button has to solve the level.
  // Three pages share one browser, each takes every third level.
  const [from, to] = range.split(",").map(Number);
  await Promise.all([0, 1, 2].map(async part => { const p = await open(); for (let n = from + part; n <= to; n += 3) {
    const r = await p.evaluate(n => { const g = window.game, hint = document.getElementById("hint"); g.start(n); let s = n * 97 + 5; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; for (let i = 0; i < 400 && g.state.blocks.length < g.state.limit * 0.7; i++) g.put(Math.floor(rnd() * 216)); const first = g.state.blocks.length; let spot = null; const keep = g.room.hint; g.room.hint = i => { spot = i; }; window.__hint = () => spot; let steps = 0; while (g.state.phase === "play" && steps < 260) { steps++; spot = null; hint.click(); if (spot == null) break; g.state.blocks.includes(spot) ? g.take(spot) : g.put(spot); } g.room.hint = keep; return { steps, first, phase: g.state.phase }; }, n);
    console.log(n + 1, JSON.stringify(r)); assert.equal(r.phase, "song", `level ${n + 1} not solved by hints`);
  } }));
}
assert.deepEqual(err, []); console.log(what, "fehlerfrei"); await b.close();
