// Two spoken voices, if the files are there. Without them the game is complete, only quieter.
import { context, bus } from "./sound.js"; import list from "./voices.json";
const ready = new Map(); let now = null;
const load = name => { if (!ready.has(name)) ready.set(name, fetch(`${import.meta.env.BASE_URL}voices/${name}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => context().decodeAudioData(b)).catch(() => null)); return ready.get(name); };
/** Starts a line and returns its length in seconds right away. */
export function say(level, which, i) {
  hush(); const name = `${level}-${which}-${i}`, long = list[name] ?? 0; if (!context() || !long) return 0; const me = now = { stop: false };
  load(name).then(b => { if (!b || me.stop) return; const s = context().createBufferSource(), g = context().createGain(), wet = context().createGain(); s.buffer = b; g.gain.value = 0.95; wet.gain.value = 0.16; s.connect(g); g.connect(bus().out); g.connect(wet).connect(bus().room); s.start(); me.source = s; }); const later = Object.keys(list).filter(k => k.startsWith(`${level}-`)); later.forEach(load); return long;
}
export function hush() { if (!now) return; now.stop = true; try { now.source?.stop(); } catch { /* already over */ } now = null; }
