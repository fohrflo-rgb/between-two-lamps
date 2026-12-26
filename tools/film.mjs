// Films the trailer: one narrator explains the game while a hand plays it. First: python tools/narrate.py
// PW=<playwright> CHROME=<chromium> [FPS=30] node tools/film.mjs <url> <out.mp4>
import fs from "node:fs"; import { LEVELS } from "../src/levels.js"; import { prepare, at, id, standing } from "../src/rules.js"; import { camera } from "./camera.mjs";
const here = new URL("..", import.meta.url).pathname, timing = JSON.parse(fs.readFileSync(here + "media/voice/timing.json")), voices = [];
const [url, out] = process.argv.slice(2), cam = await camera(url, out, { seconds: 130 }), { p, FPS, real, frame, hold, to, find, look, build, finish, cuts } = cam;
const answers = JSON.parse(fs.readFileSync(new URL("../src/answers.json", import.meta.url)));
// The two people of the story stay silent here: without the story around them, nobody knows what they are talking about.
await p.addStyleTag({ content: `#talk,#help{display:none!important}#cap{position:fixed;left:50%;bottom:112px;transform:translateX(-50%);z-index:80;max-width:820px;width:max-content;padding:9px 20px;border-radius:9px;background:rgba(18,13,18,.9);font-size:23px;line-height:1.38;text-align:center;text-wrap:balance}body[data-phase=title] #cap,body[data-phase=end] #cap{left:66%;bottom:22px}#cap:empty{display:none}` });
await p.evaluate(() => { window.__mute = true; const d = document.createElement("div"); d.id = "cap"; document.body.append(d); });
let until = 0; const quiet = async (more = 0) => { while (cam.time < until + more) await frame(); };
/** Starts a line; the picture goes on. The words stay on the screen while they are spoken. */
async function say(part, n = 0) { await quiet(0.25); const line = timing[part][n]; voices.push({ at: cam.time + 0.05, file: here + "media/voice/" + line.file }); until = cam.time + 0.05 + line.seconds; await p.evaluate(([text, ms]) => { const c = document.getElementById("cap"); c.textContent = text; clearTimeout(window.__cap); window.__cap = setTimeout(() => { c.textContent = ""; }, ms); }, [line.text, line.seconds * 1000 + 250]); }
/** Leaves out the blocks nearest to the camera, as long as the others stand without them. */
function begun(n, rest) { const l = prepare(LEVELS[n]), have = new Set(answers[n]), near = i => { const { x, y, z } = at(l, i); return x + y * 1.2 + z; }; for (let k = 0; k < rest; k++) { const i = [...have].sort((a, b) => near(b) - near(a)).find(i => { const { x, y, z } = at(l, i), less = new Set(have); less.delete(i); return standing(l, less).size === less.size && (!y || (x && less.has(id(l, x - 1, y, z))) || less.has(id(l, x, y - 1, z)) || (z && less.has(id(l, x, y, z - 1)))); }); if (i == null) break; have.delete(i); } return [...have].sort((a, b) => a - b); }
async function level(n, rest, then) { await quiet(0.3); cuts.push([]); await p.evaluate(([n, have]) => { window.__silent = true; const g = window.game; g.start(n); for (let k = 0; k < 9; k++) have.forEach(i => g.state.blocks.includes(i) || g.put(i)); window.__silent = false; }, [n, begun(n, rest)]); await real(900); await then(); }
const phase = () => p.evaluate(() => window.game.state.phase);
/** Lets the walls play their tune. */
async function tune() { for (let i = 0; i < 40 * FPS && await phase() !== "after"; i++) await frame(); }
const click = async (s, button = "left") => { await to(s.x, s.y); await p.mouse.down({ button }); await p.mouse.up({ button }); };
const press = async id => { const q = await p.locator(id).boundingBox(); await to(q.x + q.width / 2, q.y + q.height / 2, 0.8); await p.mouse.down(); await p.mouse.up(); };

cuts.push([]); await hold(0.7); await say("t-title"); await quiet(0.2); await press("#begin"); await real(1200); await hold(0.8);
await say("t-rule", 0); await quiet(0.4);
await say("t-rule", 1); await click(await find([answers[0][0]], "add")); await quiet(0.5);
const wrong = await find([0], "add"); if (!wrong) throw new Error("no place for the wrong block"); await click(wrong); await say("t-rule", 2); await hold(2.4); await click(await find([0], "block"), "right"); await quiet(0.3);
await say("t-rule", 3); await build(0, 0.6); await tune(); await say("t-two"); await quiet(0.8);
await level(3, 6, async () => { await hold(0.4); await say("t-lake"); await build(3, 0.5, 2); await look(-120, 30); await build(3, 0.5); await tune(); await hold(0.6); });
await level(9, 5, async () => { await hold(0.4); await say("t-third"); await quiet(0.2); await build(9, 0.5); await tune(); await hold(0.6); });
await level(11, 7, async () => { await hold(0.4); await say("t-last", 0); await build(11, 0.45); await tune(); await say("t-last", 1); await quiet(1); for (let i = 0; i < 40 * FPS && await p.evaluate(() => document.getElementById("next-row").hidden); i++) await frame(); await press("#next"); await p.evaluate(() => { document.getElementById("film-hand").style.display = "none"; }); await hold(1.6); await say("t-end"); await quiet(2.2); });
await finish(voices);
