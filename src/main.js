import "@fontsource-variable/literata/wght.css"; import "@fontsource-variable/literata/wght-italic.css"; import "@fontsource/caveat/latin-600.css"; import "./style.css";
import { LEVELS } from "./levels.js"; import answers from "./answers.json"; import { prepare, compare, fits, standing, at, id } from "./rules.js"; import { createRoom } from "./room.js"; import * as sound from "./sound.js"; import { say, hush } from "./voices.js";

const $ = q => document.getElementById(q), room = createRoom($("scene")), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, KEY = "between-two-lamps";
const saved = (() => { try { return { done: 0, sound: true, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { done: 0, sound: true }; } })(), keep = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private windows may refuse */ } };
let n = 0, l, blocks = new Set(), past = [], taking = false, phase = "title", aim = null, cursor = null, hinted = null, run = 0;
const limit = () => answers[n].length + LEVELS[n].spare, wait = ms => new Promise(f => setTimeout(f, ms));

// ---- Talking
const HELP = ["Click the table to set a block. Match both drawings.", "Right-click a block to take it back. Drag to look around.", "Drag further: you can look from behind, and even from below.", "", "", "", "", "", "", "The lamp above adds a third drawing, on the table under the glass."], HELP_TOUCH = ["Tap the table to set a block. Match both drawings.", "“Take away” lets you remove blocks. Drag to look around.", "Drag further: you can look from behind, and even from below."];
const touch = matchMedia("(pointer: coarse)").matches;
function speak(lines, which) {
  const mine = ++run, box = $("talk"); box.replaceChildren(); box.classList.toggle("on", true);
  return (async () => { for (const [i, [who, text]] of lines.entries()) { const p = document.createElement("p"); p.className = who; p.textContent = text; box.append(p); if (!calm) await wait(30); p.classList.add("in"); const long = say(n, which, i); await wait(Math.max(long * 1000 + 350, 700 + text.length * 42)); if (mine !== run) return false; } return true; })();
}
function quietly() { run++; hush(); $("talk").classList.remove("on"); }

// ---- A level
function start(k) {
  n = k; l = prepare(LEVELS[n]); blocks = new Set(); past = []; aim = cursor = hinted = null; phase = "play"; setTaking(false); room.set(l); room.sync(blocks); room.hint(null); room.rest(); room.light(1); sound.mood(n);
  $("title").hidden = true; $("bar").hidden = $("tools").hidden = false; $("next-row").hidden = true; $("where").textContent = `${n + 1} of ${LEVELS.length} · ${LEVELS[n].name}`; $("help").textContent = (touch && HELP_TOUCH[n]) || HELP[n] || ""; document.body.dataset.phase = "play"; show(); speak(LEVELS[n].before, "before").then(ok => ok && phase === "play" && setTimeout(() => phase === "play" && $("talk").classList.remove("on"), 2600));
}
function show() {
  const s = compare(l, blocks), left = limit() - blocks.size; room.draw(s, phase === "play" ? aim : null);
  const tray = $("tray"); if (tray.children.length !== limit()) tray.replaceChildren(...Array.from({ length: limit() }, () => document.createElement("i"))); [...tray.children].forEach((b, i) => b.classList.toggle("used", i >= left)); tray.setAttribute("aria-label", `${left} blocks left`);
  $("undo").disabled = !past.length; $("clear").disabled = !blocks.size; return s;
}
function change(next, note) { past.push([...blocks]); if (past.length > 200) past.shift(); blocks = next; hinted = null; room.hint(null); room.sync(blocks); const s = show(); $("status").textContent = note + (s.done ? " Both shadows are right." : ` ${s.missing} missing, ${s.extra} too much.`); if (s.done) finish(); }
function put(i) {
  if (phase !== "play" || i == null || !fits(l, blocks, i)) return;
  if (blocks.size >= limit()) { $("tray").classList.remove("shake"); void $("tray").offsetWidth; $("tray").classList.add("shake"); sound.knock(-3, 0.5); $("status").textContent = "No blocks left. Take one away first."; return; }
  const p = at(l, i); sound.knock(p.y); sound.piano(sound.degree(p.y + 5), 0.03, 0.09, (p.x - p.z) / 8); change(new Set(blocks).add(i), "Block placed.");
}
function take(i) {
  if (phase !== "play" || !blocks.has(i)) return; const rest = new Set(blocks); rest.delete(i); const firm = standing(l, rest), lost = rest.size - firm.size;
  sound.knock(-2, 0.8); if (lost) [0.08, 0.17, 0.27].slice(0, lost).forEach(t => setTimeout(() => sound.knock(-4 + t * 8, 0.6), t * 1000)); change(new Set([...rest].filter(b => firm.has(b))), lost ? `Block taken. ${lost} more had nothing to hold on to.` : "Block taken.");
}
async function finish() {
  phase = "song"; const here = n; document.body.dataset.phase = "song"; aim = null; room.aim(null); room.draw(compare(l, blocks), null); quietly(); saved.done = Math.max(saved.done, n + 1); keep(); room.rest(Math.PI / 4, 0.4); await wait(650);
  const beat = calm ? 0.3 : 0.36, time = sound.context() ? sound.sing(l, beat, c => { if (n === here && phase === "song") { room.play(c); room.draw(compare(l, blocks), null); } }) : 0.4; await wait(time * 1000); if (n !== here || phase !== "song") return;
  room.play(-1); room.draw(compare(l, blocks), null); phase = "after"; await speak(LEVELS[n].after, "after"); if (n !== here || phase !== "after") return;
  $("next").textContent = n + 1 < LEVELS.length ? "Go on" : "Turn off the lamps"; $("next-row").hidden = false; $("next").focus({ preventScroll: true });
}
async function goodNight() {
  phase = "end"; document.body.dataset.phase = "end"; $("next-row").hidden = true; quietly(); for (let i = 0; i <= 24; i++) { room.light(1 - i / 24 * 0.88); await wait(calm ? 5 : 60); }
  [0, 2, 4, 5, 7].forEach((d, i) => sound.piano(sound.degree(d + 2), i * 0.5, 0.12)); $("title").hidden = false; $("title").querySelector("h1").textContent = "Same time next week?"; $("title").querySelector("p").textContent = "Thank you for sitting at the table."; $("begin").textContent = "Open the box again"; $("title").querySelector(".small").textContent = "Between Two Lamps. Every shadow was a real one."; $("bar").hidden = $("tools").hidden = true;
}

// ---- Hands
const scene = $("scene"); let held = null;
function hover(e) { if (phase !== "play") return; const p = room.pick(e.clientX, e.clientY), out = p && (taking ? p.block : p.add); const good = out != null && (taking || fits(l, blocks, out)) ? out : null; if (good !== aim) { aim = good; room.aim(aim, taking); show(); } scene.style.cursor = good != null ? "pointer" : "grab"; }
scene.onpointerdown = e => { if (e.button === 1) return; held = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, button: e.button }; scene.setPointerCapture(e.pointerId); cursor = null; };
scene.onpointermove = e => { if (!held) return e.pointerType === "mouse" && hover(e); if (Math.hypot(e.clientX - held.x, e.clientY - held.y) > (e.pointerType === "mouse" ? 5 : 10)) held.moved = true; if (held.moved) { room.turn(e.clientX - held.lx, e.clientY - held.ly); aim = null; room.aim(null); } held.lx = e.clientX; held.ly = e.clientY; };
scene.onpointerup = e => { const h = held; held = null; if (!h || h.moved || phase !== "play") return; const p = room.pick(e.clientX, e.clientY); if (!p) return; if (h.button === 2 || taking) p.block != null && take(p.block); else put(p.add); aim = null; room.aim(null); if (e.pointerType === "mouse") hover(e); else show(); };
scene.onpointercancel = () => { held = null; }; scene.onpointerleave = () => { if (!held && !cursor) { aim = null; room.aim(null); if (phase === "play") show(); } }; scene.oncontextmenu = e => e.preventDefault();
scene.onkeydown = e => {
  if (phase !== "play") return; const k = e.key.toLowerCase(), step = { arrowleft: [-1, 0, 0], arrowright: [1, 0, 0], arrowup: [0, 0, -1], arrowdown: [0, 0, 1], e: [0, 1, 0], q: [0, -1, 0] }[k];
  if (step) { e.preventDefault(); const c = cursor ?? { x: l.w >> 1, y: 0, z: l.d >> 1 }; cursor = cursor ? { x: Math.max(0, Math.min(l.w - 1, c.x + step[0])), y: Math.max(0, Math.min(l.h - 1, c.y + step[1])), z: Math.max(0, Math.min(l.d - 1, c.z + step[2])) } : c; aim = id(l, cursor.x, cursor.y, cursor.z); const there = blocks.has(aim); room.aim(aim, there); show(); $("status").textContent = `Column ${cursor.x + 1}, height ${cursor.y + 1}, depth ${cursor.z + 1}. ${there ? "Block here." : fits(l, blocks, aim) ? "Free." : "Nothing to hold on to."}`; }
  else if ((k === " " || k === "enter") && cursor) { e.preventDefault(); const i = id(l, cursor.x, cursor.y, cursor.z); blocks.has(i) ? take(i) : put(i); if (phase === "play") { aim = i; room.aim(i, blocks.has(i)); show(); } }
};
addEventListener("keydown", e => { if (e.ctrlKey || e.metaKey || e.altKey || $("levels").open) return; const k = e.key.toLowerCase(); const turn = { a: [-90, 0], d: [90, 0], w: [0, 40], s: [0, -40] }[k]; if (turn && phase === "play") room.turn(...turn); if (k === "u") $("undo").click(); if (k === "h") $("hint").click(); if (k === "x") $("mode").click(); if (k === "m") $("sound").click(); });

// ---- Buttons
function setTaking(on) { taking = on; $("mode").setAttribute("aria-pressed", on); aim = null; room.aim(null); }
$("mode").onclick = () => setTaking(!taking);
$("undo").onclick = () => { if (phase !== "play" || !past.length) return; blocks = new Set(past.pop()); sound.knock(-1, 0.6); room.sync(blocks); room.hint(null); show(); };
$("clear").onclick = () => { if (phase !== "play" || !blocks.size) return; sound.knock(-3); past.push([...blocks]); blocks = new Set(); room.sync(blocks); room.hint(null); show(); };
$("hint").onclick = () => {
  if (phase !== "play") return; const want = new Set(answers[n]), wrong = [...blocks].filter(b => !want.has(b)), s = compare(l, blocks), next = answers[n].filter(b => !blocks.has(b) && fits(l, blocks, b)).sort((a, b) => a - b)[0];
  // First say what is in the way, then show a place that belongs to one good answer.
  const bad = wrong.find(b => { const p = at(l, b); return !l.F[p.y][p.x] || !l.S[p.y][p.z] || (l.T && !l.T[p.z][p.x]); }) ?? (blocks.size >= limit() || next == null ? wrong[0] : undefined);
  hinted = bad ?? next; if (hinted == null) return; room.hint(hinted); sound.piano(sound.degree(9), 0, 0.08); $("help").textContent = bad != null ? "This one is in the way." : s.missing ? "A block could stand here." : "Look at the red crosses."; $("status").textContent = $("help").textContent;
};
$("sound").onclick = () => { saved.sound = !saved.sound; keep(); label(); sound.wake(); sound.mute(!saved.sound); }; const label = () => { $("sound").textContent = saved.sound ? "Sound on" : "Sound off"; $("sound").setAttribute("aria-pressed", saved.sound); };
$("next").onclick = () => { if (n + 1 < LEVELS.length) start(n + 1); else goodNight(); };
$("begin").onclick = () => { sound.mute(!saved.sound); sound.wake(); sound.mute(!saved.sound); start(phase === "end" || saved.done >= LEVELS.length ? 0 : saved.done); scene.focus({ preventScroll: true }); };
$("open-levels").onclick = () => { $("levels").querySelector("ol").replaceChildren(...LEVELS.map((v, i) => { const li = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.textContent = v.name; b.disabled = i > saved.done; if (i === n) b.setAttribute("aria-current", "true"); b.onclick = () => { $("levels").close(); quietly(); start(i); }; li.append(b); return li; })); $("levels").showModal(); };

// ---- The first picture: a finished piece between the lamps
function cover() { n = LEVELS.length - 1; l = prepare(LEVELS[n]); room.set(l, true); blocks = new Set(answers[n]); room.sync(blocks, true); room.draw(compare(l, blocks), null); if (saved.done) $("begin").textContent = saved.done < LEVELS.length ? "Back to the table" : "Open the box again"; }
label(); cover(); document.body.dataset.phase = "title";
if (import.meta.env.DEV || location.hash === "#test") window.game = { room, start, get state() { return { n, phase, blocks: [...blocks], limit: limit() }; }, answers, put, take, lay(list) { blocks = new Set(list); hinted = aim = null; room.aim(null); room.sync(blocks, true); return show(); } };
