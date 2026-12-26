// The room: a table, two paper walls, two lamps. The shadows on the walls are real shadows, not drawings.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { at, id } from "./rules.js";

const GAP = 1.15, WARM = "#ffb765", COOL = "#8fcbe0", calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const rand = s => () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;

function sheet(w, h, paint) { const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const paper = seed => sheet(512, 512, (x, w, h) => { const r = rand(seed), g = x.createRadialGradient(w / 2, h * 0.55, 40, w / 2, h * 0.55, w * 0.78); g.addColorStop(0, "#fffaf0"); g.addColorStop(0.55, "#e6ddcf"); g.addColorStop(1, "#6d6468"); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { x.strokeStyle = r() < 0.5 ? "rgba(255,255,255,.07)" : "rgba(70,45,30,.05)"; x.beginPath(); const a = r() * w, b = r() * h, t = r() * 6.3; x.moveTo(a, b); x.quadraticCurveTo(a + r() * 14, b + r() * 14, a + Math.cos(t) * 26, b + Math.sin(t) * 26); x.stroke(); } });
const wood = (seed, light, dark, lines) => sheet(256, 256, (x, w, h) => { const r = rand(seed); x.fillStyle = light; x.fillRect(0, 0, w, h); for (let i = 0; i < lines; i++) { const y = r() * h, a = r() * 7; x.strokeStyle = dark; x.globalAlpha = 0.05 + r() * 0.17; x.lineWidth = 0.6 + r() * 2; x.beginPath(); for (let p = 0; p <= w; p += 16) x.lineTo(p, y + Math.sin(p / 46 + a) * (2 + a)); x.stroke(); } });
const glow = color => sheet(128, 128, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 2, w / 2, w / 2, w / 2); g.addColorStop(0, color); g.addColorStop(0.25, color + "88"); g.addColorStop(1, color + "00"); x.fillStyle = g; x.fillRect(0, 0, w, w); });

export function createRoom(canvas) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12;
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#17131a");
  const cam = new THREE.PerspectiveCamera(27, 1, 0.1, 120), view = { az: Math.PI / 4, el: 0.5, wantAz: Math.PI / 4, wantEl: 0.5, dist: 20, look: new THREE.Vector3() };
  scene.add(new THREE.HemisphereLight("#e6d6dc", "#3a2a28", 0.95));
  const lamp = (color, power) => { const s = new THREE.DirectionalLight(color, power); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.radius = 2.2; s.shadow.bias = -0.0006; s.shadow.normalBias = 0.012; Object.assign(s.shadow.camera, { left: -7, right: 7, top: 8, bottom: -8, near: 1, far: 40 }); scene.add(s, s.target); return s; };
  const front = lamp(WARM, 3.1), side = lamp(COOL, 2.9), top = lamp("#fff0d8", 2.2);
  const beech = [11, 12, 13, 14].map(s => new THREE.MeshStandardMaterial({ map: wood(s, "#e8c99a", "#7a4a22", 46), roughness: 0.72 })), cube = new RoundedBoxGeometry(0.985, 0.985, 0.985, 3, 0.055);
  // The lamps see a sharper block than the player: every point of the rounded one is pushed out to a full cube, so that no light slips between two blocks.
  const sharp = new THREE.MeshDepthMaterial(); sharp.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", "vec3 q = abs(position); vec3 transformed = position / max(q.x, max(q.y, q.z)) * 0.508;"); };
  const ghost = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({ color: "#fff3d6", transparent: true, opacity: 0.34, depthWrite: false })), hintBox = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({ color: "#ffd98a", transparent: true, opacity: 0.55, depthWrite: false, depthTest: false })); ghost.visible = hintBox.visible = false; scene.add(ghost, hintBox);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)), new THREE.LineBasicMaterial({ color: "#fff8e6" })); ghost.add(edge);
  const wallMat = [new THREE.MeshStandardMaterial({ map: paper(3), roughness: 0.96 }), new THREE.MeshStandardMaterial({ map: paper(8), roughness: 0.96 })], tableMat = new THREE.MeshStandardMaterial({ map: wood(21, "#6b4331", "#22100a", 90), roughness: 0.55 }), nothing = new THREE.MeshBasicMaterial({ visible: false }), glass = new THREE.MeshStandardMaterial({ color: "#cfe3e6", transparent: true, opacity: 0.13, roughness: 0.1, depthWrite: false });
  const ribs = tint => sheet(64, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#8a6a52"); g.addColorStop(0.3, tint); g.addColorStop(0.62, "#ffffff"); g.addColorStop(1, tint); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = "rgba(110,70,45,.38)"; for (let y = 8; y < h; y += 11) x.fillRect(0, y, w, 1.6); });
  const lantern = (color, tint, hangs) => { const g = new THREE.Group(), ball = new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 20), new THREE.MeshBasicMaterial({ map: ribs(tint) })), halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(color), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })), foot = new THREE.Mesh(hangs ? new THREE.CylinderGeometry(0.025, 0.025, 9, 6) : new THREE.CylinderGeometry(0.34, 0.42, 0.2, 24), new THREE.MeshStandardMaterial({ color: "#3b241b", roughness: 0.6 })); ball.scale.y = 0.86; halo.scale.setScalar(4.6); foot.position.y = hangs ? 5 : -0.62; g.add(ball, halo, foot); g.halo = halo; scene.add(g); return g; };
  const lanterns = [lantern(WARM, "#ffe2b0"), lantern(COOL, "#dff5ff"), lantern("#ffeccc", "#fff6e2", true)];

  let l = null, stage = null, blocks = new Map(), falling = [], marks = {}, cells = null, drop = 0, picks = [], bright = 1, band = -1;
  const px = 96;
  function board(w, h) { const c = document.createElement("canvas"); c.width = w * px; c.height = h * px; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); stage.add(m); return { c, t, m, x: c.getContext("2d"), w, h }; }

  function set(level, cover = false) {
    view.cover = cover;
    if (stage) { scene.remove(stage); stage.traverse(o => { o.geometry?.dispose(); if (o.material?.map && Object.values(marks).some(b => b.m === o)) { o.material.map.dispose(); o.material.dispose(); } }); }
    blocks.clear(); falling = []; marks = {}; l = level; stage = new THREE.Group(); scene.add(stage); drop = l.T ? l.d * 0.62 + 1.1 : 0; band = -1;
    const X = l.w / 2, Z = l.d / 2, low = -drop, high = l.h + 1.5, W = l.w + GAP + 1.4, D = l.d + GAP + 1.4;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(W, high - low), wallMat[0]); back.position.set(-X - GAP + W / 2, (high + low) / 2, -Z - GAP); 
    const left = new THREE.Mesh(new THREE.PlaneGeometry(D, high - low), wallMat[1]); left.rotation.y = Math.PI / 2; left.position.set(-X - GAP, (high + low) / 2, -Z - GAP + D / 2);
    const table = new THREE.Mesh(new THREE.BoxGeometry(W + 5, 0.5, D + 5), [tableMat, tableMat, tableMat, nothing, tableMat, tableMat]); table.position.set(-X - GAP + (W + 5) / 2, low - 0.25, -Z - GAP + (D + 5) / 2);
    for (const m of [back, left, table]) { m.receiveShadow = true; stage.add(m); }
    if (l.T) { const plate = new THREE.Mesh(new THREE.BoxGeometry(l.w + 0.5, 0.07, l.d + 0.5), glass); plate.position.y = -0.045; stage.add(plate); const rim = new THREE.LineSegments(new THREE.EdgesGeometry(plate.geometry), new THREE.LineBasicMaterial({ color: "#cfe9ee", transparent: true, opacity: 0.5 })); rim.position.copy(plate.position); stage.add(rim); }
    cells = new THREE.Mesh(new THREE.PlaneGeometry(l.w, l.d), new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide })); cells.rotation.x = -Math.PI / 2; stage.add(cells);
    const g = board(l.w, l.d); g.m.rotation.x = -Math.PI / 2; g.m.position.y = 0.006; g.x.strokeStyle = "rgba(255,226,190,.34)"; g.x.lineWidth = 2.5; for (let i = 0; i <= l.w; i++) { g.x.beginPath(); g.x.moveTo(i * px, 0); g.x.lineTo(i * px, l.d * px); g.x.stroke(); } for (let i = 0; i <= l.d; i++) { g.x.beginPath(); g.x.moveTo(0, i * px); g.x.lineTo(l.w * px, i * px); g.x.stroke(); }
    marks.F = board(l.w, l.h); marks.F.m.position.set(0, l.h / 2, -Z - GAP + 0.012); marks.S = board(l.d, l.h); marks.S.m.rotation.y = Math.PI / 2; marks.S.m.position.set(-X - GAP + 0.012, l.h / 2, 0);
    if (l.T) { marks.T = board(l.w, l.d); marks.T.m.rotation.x = -Math.PI / 2; marks.T.m.position.y = low + 0.012; }
    const mid = l.h / 2; front.position.set(0, mid, 22); front.target.position.set(0, mid, 0); side.position.set(22, mid, 0); side.target.position.set(0, mid, 0); top.position.set(0, 22, 0); top.target.position.set(0, 0, 0.001); top.visible = !!l.T;
    lanterns[0].position.set(-X * 0.4, low + 0.72, Z + 3.1); lanterns[1].position.set(X + 3.1, low + 0.72, -Z * 0.4); lanterns[2].visible = !!l.T; lanterns[2].position.set(0, l.h + 3.1, 0);
    const lo = low, hi = l.h + 1.2; view.look.set(-0.35, (lo + hi) / 2 - 0.35, -0.35); view.span = Math.hypot(l.w + 3.2, l.d + 3.2); view.tall = hi - lo + view.span * 0.42; picks = [cells]; stage.updateMatrixWorld(true); frame();
  }
  function frame() { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (!l) return; const half = Math.tan(cam.fov * Math.PI / 360), tall = h < 620 ? 1.28 : 1.17; view.dist = Math.max(view.tall * tall / 2 / half, view.span * 1.04 / 2 / half / cam.aspect); const aside = view.cover && w > 900 ? -w * 0.17 : 0; cam.setViewOffset(w, h, aside, view.cover ? (w > 900 ? 0 : h * 0.16) : w < 700 ? h * 0.07 : h * 0.045, w, h); }
  const place = i => { const { x, y, z } = at(l, i); return new THREE.Vector3(x - l.w / 2 + 0.5, y + 0.5, z - l.d / 2 + 0.5); };

  function sync(list, instant) {
    for (const [i, m] of blocks) if (!list.has(i)) { blocks.delete(i); picks.splice(picks.indexOf(m), 1); m.speed = 0; falling.push(m); }
    for (const i of list) if (!blocks.has(i)) { const m = new THREE.Mesh(cube, beech[(i * 7) % 4]); m.receiveShadow = m.castShadow = true; m.customDepthMaterial = sharp; m.position.copy(place(i)); m.rotation.set(Math.PI / 2 * (i % 4), Math.PI / 2 * (i * 3 % 4), 0); m.cell = i; m.born = instant || calm ? -1 : performance.now(); stage.add(m); m.updateMatrixWorld(true); blocks.set(i, m); picks.push(m); }
  }
  /** Pencil on paper: what is still missing, and what does not belong. */
  function draw(state, aim) {
    for (const k of Object.keys(marks)) {
      const b = marks[k], want = l[k], got = state[k], flip = k === "S", { x } = b; x.clearRect(0, 0, b.c.width, b.c.height);
      const ink = k === "T" ? ["rgba(255,232,196,.10)", "rgba(255,232,196,.5)", "rgba(255,236,206,.95)"] : ["rgba(60,34,40,.13)", "rgba(60,34,40,.4)", "rgba(52,26,30,.88)"], rows = want.length, cell = (r, c) => [(flip ? b.w - 1 - c : c) * px, (k === "T" ? r : rows - 1 - r) * px], yes = (r, c) => !!want[r]?.[c];
      want.forEach((row, r) => row.forEach((w, c) => { const [X, Y] = cell(r, c);
        if (w && !got[r][c]) { x.fillStyle = ink[0]; x.fillRect(X, Y, px, px); x.save(); x.beginPath(); x.rect(X, Y, px, px); x.clip(); x.strokeStyle = ink[1]; x.lineWidth = 3; for (let d = -px; d < px; d += 24) { x.beginPath(); x.moveTo(X + d, Y + px); x.lineTo(X + d + px, Y); x.stroke(); } x.restore(); }
        if (!w && got[r][c]) { x.strokeStyle = "#ff6a4d"; x.lineWidth = 8; x.lineCap = "round"; x.beginPath(); x.moveTo(X + 27, Y + 27); x.lineTo(X + px - 27, Y + px - 27); x.moveTo(X + px - 27, Y + 27); x.lineTo(X + 27, Y + px - 27); x.stroke(); } }));
      x.strokeStyle = ink[2]; x.lineWidth = 5; x.lineCap = "round"; x.beginPath();
      want.forEach((row, r) => row.forEach((w, c) => { if (!w) return; const [X, Y] = cell(r, c), up = k === "T" ? r - 1 : r + 1, dn = k === "T" ? r + 1 : r - 1, lf = flip ? c + 1 : c - 1, rt = flip ? c - 1 : c + 1; if (!yes(up, c)) { x.moveTo(X, Y + 1); x.lineTo(X + px, Y + 1); } if (!yes(dn, c)) { x.moveTo(X, Y + px - 2); x.lineTo(X + px, Y + px - 2); } if (!yes(r, lf)) { x.moveTo(X + 1, Y); x.lineTo(X + 1, Y + px); } if (!yes(r, rt)) { x.moveTo(X + px - 1, Y); x.lineTo(X + px - 1, Y + px); } })); x.stroke();
      if (aim != null) { const p = at(l, aim), [X, Y] = k === "F" ? cell(p.y, p.x) : k === "S" ? cell(p.y, p.z) : cell(p.z, p.x); x.strokeStyle = "#fffdf4"; x.lineWidth = 7; x.strokeRect(X + 6, Y + 6, px - 12, px - 12); x.strokeStyle = "rgba(40,20,25,.7)"; x.lineWidth = 2; x.strokeRect(X + 11, Y + 11, px - 22, px - 22); }
      if (band >= 0 && k !== "T") { x.fillStyle = k === "F" ? "rgba(255,214,140,.5)" : "rgba(170,232,250,.5)"; want.forEach((row, r) => { const c = flip ? b.w - 1 - band : band; if (row[c]) { const [X, Y] = cell(r, c); x.fillRect(X, Y, px, px); } }); }
      b.t.needsUpdate = true;
    }
  }
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  function pick(cx, cy) {
    const r = canvas.getBoundingClientRect(); mouse.set((cx - r.left) / r.width * 2 - 1, 1 - (cy - r.top) / r.height * 2); ray.setFromCamera(mouse, cam); if (hintBox.visible && !blocks.has(hintBox.cell) && ray.intersectObject(hintBox, false).length) return { add: hintBox.cell }; const hit = ray.intersectObjects(picks, false)[0]; if (!hit) return null;
    if (hit.object === cells) { const x = Math.floor(hit.point.x + l.w / 2), z = Math.floor(hit.point.z + l.d / 2); return x < 0 || z < 0 || x >= l.w || z >= l.d ? null : { add: id(l, x, 0, z) }; }
    const p = at(l, hit.object.cell), c = place(hit.object.cell), v = hit.point.clone().sub(c), a = ["x", "y", "z"].reduce((m, k) => Math.abs(v[k]) > Math.abs(v[m]) ? k : m, "x"); p[a] += Math.sign(v[a]);
    return { block: hit.object.cell, add: p.x < 0 || p.y < 0 || p.z < 0 || p.x >= l.w || p.y >= l.h || p.z >= l.d ? null : id(l, p.x, p.y, p.z) };
  }
  let last = performance.now();
  function tick(now) {
    requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!l) return;
    const k = calm ? 1 : 1 - Math.exp(-dt * 7); view.az += (view.wantAz - view.az) * k; view.el += (view.wantEl - view.el) * k;
    cam.position.set(view.look.x + Math.sin(view.az) * Math.cos(view.el) * view.dist, view.look.y + Math.sin(view.el) * view.dist, view.look.z + Math.cos(view.az) * Math.cos(view.el) * view.dist); cam.lookAt(view.look);
    for (const m of blocks.values()) { const a = m.born < 0 ? 1 : Math.min(1, (now - m.born) / 260), s = a < 1 ? 1 - Math.pow(1 - a, 3) * 0.55 * Math.cos(a * 5) : 1; m.scale.setScalar(s); }
    falling = falling.filter(m => { m.speed += dt * 26; m.position.y -= m.speed * dt; m.rotation.x += dt * 3; m.rotation.z += dt * 2; m.scale.multiplyScalar(1 - dt * 3.4); if (m.scale.x > 0.12 && !calm) return true; stage.remove(m); return false; });
    const f = calm ? 1 : 1 + Math.sin(now / 410) * 0.012 + Math.sin(now / 97) * 0.007, f2 = calm ? 1 : 1 + Math.sin(now / 530 + 2) * 0.01; front.intensity = 3.1 * f * bright; side.intensity = 2.9 * f2 * bright; lanterns[0].halo.material.opacity = 0.75 * f; lanterns[1].halo.material.opacity = 0.7 * f2; hintBox.material.opacity = 0.42 + Math.sin(now / 240) * 0.18;
    gl.render(scene, cam);
  }
  requestAnimationFrame(tick); addEventListener("resize", frame); new ResizeObserver(frame).observe(canvas);
  return {
    set, sync, draw, pick, frame, inside: { cam, view, blocks },
    aim(i, taking) { ghost.visible = i != null; if (i != null) { ghost.position.copy(place(i)); ghost.scale.setScalar(taking ? 1.05 : 1); ghost.material.color.set(taking ? "#ff8a6b" : "#fff3d6"); edge.material.color.set(taking ? "#ff8a6b" : "#fff8e6"); } },
    hint(i) { hintBox.visible = i != null; if (i != null) { hintBox.cell = i; hintBox.position.copy(place(i)); hintBox.updateMatrixWorld(true); } },
    turn(dx, dy) { view.wantAz -= dx * 0.008; view.wantEl = Math.max(-0.75, Math.min(1.3, view.wantEl + dy * 0.006)); },
    /** Back to the place between the two lamps, the short way round. */
    rest(az = Math.PI / 4, el = 0.5) { view.az -= Math.round((view.az - az) / (2 * Math.PI)) * 2 * Math.PI; view.wantAz = az; view.wantEl = el; },
    play(c) { band = c; }, light(v) { bright = v; },
    screen(i) { const v = place(i).project(cam), r = canvas.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; },
  };
}
