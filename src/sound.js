// Everything you hear is made here: a soft felt piano, a wooden knock, a slow chord underneath. No recordings except the two voices.
let ctx, out, room, quiet = false, pad = [], timer = 0;
const SCALE = [0, 2, 4, 7, 9], ROOTS = [50, 50, 53, 48, 53, 55, 45, 50, 48, 53, 55, 50];
let root = 50;
const hz = m => 440 * 2 ** ((m - 69) / 12);
export const degree = (n, base = root) => base + 12 * Math.floor(n / 5) + SCALE[((n % 5) + 5) % 5];

export function wake() {
  if (ctx) return ctx.resume();
  ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = quiet ? 0 : 0.8;
  const press = ctx.createDynamicsCompressor(); press.threshold.value = -16; press.ratio.value = 3; out.connect(press).connect(ctx.destination);
  const n = ctx.sampleRate * 3, ir = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { low += ((Math.random() * 2 - 1) - low) * (0.5 - 0.42 * i / n); d[i] = low * (1 - i / n) ** 3.2; } }
  room = ctx.createConvolver(); room.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.5; room.connect(wet).connect(out);
  hum(); drift();
}
export function mute(on) { quiet = on; if (ctx) out.gain.setTargetAtTime(on ? 0 : 0.8, ctx.currentTime, 0.05); }
export const context = () => ctx;
export const bus = () => ({ out, room });

export function piano(note, when = 0, loud = 0.2, pan = 0) {
  if (!ctx) return; const t = ctx.currentTime + when, f = hz(note), side = ctx.createStereoPanner(), body = ctx.createBiquadFilter(), g = ctx.createGain(); side.pan.value = pan;
  body.type = "lowpass"; body.frequency.setValueAtTime(Math.min(6000, f * 5 + 300), t); body.frequency.exponentialRampToValueAtTime(f * 1.6 + 120, t + 1.4);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.008); g.gain.exponentialRampToValueAtTime(loud * 0.32, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
  [[1, 1], [2.001, 0.34], [3.003, 0.12], [4.01, 0.05]].forEach(([k, a]) => { const o = ctx.createOscillator(), v = ctx.createGain(); o.frequency.value = f * k; o.detune.value = Math.random() * 4 - 2; v.gain.value = a; o.connect(v).connect(body); o.start(t); o.stop(t + 3.3); });
  body.connect(g).connect(side); side.connect(out); side.connect(room);
}
export function knock(level = 0, soft = 1) {
  if (!ctx) return; const t = ctx.currentTime, g = ctx.createGain(); g.gain.setValueAtTime(0.32 * soft, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
  [[310 + level * 34, 1], [770 + level * 60, 0.45], [1480, 0.16]].forEach(([f, a]) => { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(f * 1.12, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03); v.gain.value = a; o.connect(v).connect(g); o.start(t); o.stop(t + 0.16); });
  g.connect(out); g.connect(room);
}
function hum() {
  pad = [0, 7, 12, 16].map((n, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), d = ctx.createGain(); o.type = i ? "sine" : "triangle"; o.frequency.value = hz(root - 12 + n); g.gain.value = 0.013 / (1 + i * 0.4); l.frequency.value = 0.05 + i * 0.023; d.gain.value = 0.006 / (1 + i * 0.4); l.connect(d).connect(g.gain); o.connect(g); g.connect(out); g.connect(room); o.start(); l.start(); return { o, n }; });
}
export function mood(level) { root = ROOTS[level % ROOTS.length]; if (ctx) pad.forEach(p => p.o.frequency.setTargetAtTime(hz(root - 12 + p.n), ctx.currentTime, 1.5)); }
function drift() { clearTimeout(timer); timer = setTimeout(() => { if (!document.hidden) { const n = 5 + Math.floor(Math.random() * 8); piano(degree(n), 0, 0.045, Math.random() * 1.2 - 0.6); if (Math.random() < 0.35) piano(degree(n + 2), 0.5, 0.035, 0.3); } drift(); }, 3800 + Math.random() * 6500); }

/** The answer is a score: columns are time, rows are pitch. The front shadow is the right hand, the side shadow the left. */
export function sing(l, beat, column) {
  const cols = Math.max(l.w, l.d); 
  for (let c = 0; c < cols; c++) {
    const R = [], L = []; for (let y = 0; y < l.h; y++) { if (l.F[y][c]) R.push(y); if (l.S[y][l.d - 1 - c]) L.push(y); }
    const hi = R.length ? [R.at(-1), ...(R.length > 2 ? [R[R.length >> 1]] : [])] : [], lo = L.length ? [L[0], ...(L.length > 3 ? [L.at(-2)] : [])] : [];
    hi.forEach((y, i) => piano(degree(y + 6), c * beat + i * 0.07, 0.2, -0.35)); lo.forEach((y, i) => piano(degree(y) - 5 + 5, c * beat + beat / 2 + i * 0.05, 0.14, 0.35));
    setTimeout(() => column(c), c * beat * 1000);
  }
  [0, 2, 4, 7].forEach((n, i) => piano(degree(n + 3), cols * beat + 0.15 + i * 0.09, 0.13, 0)); setTimeout(() => column(-1), cols * beat * 1000); return cols * beat + 1.2;
}
