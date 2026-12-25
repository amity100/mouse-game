// PREVIEW ONLY: the hero on a stage. app.js imports it only when the URL has ?rat=... (use with &nogame=1).
//   ?rat=run | dart | jump | ... | all     a scene from scenes.js (or the bare name of a state)
//   &stage=golden | night | grey | kitchen   the light: three stages with the light of the owner's paintings, or the real kitchen (its baked light)
//   &pose=earY:-0.4,nk:0.2   (added to every pose: for trying things)
//   &flour=1 &wet=0.5 &mess=1   how he looks
//   &view=game | zoom | low | back | ref | side | front | face | top     &speed=17   &lo=1 (the far model)   &cam=x,y,z,tx,ty,tz,fov (seen from him, his heading = +z)
// In a browser it plays; space = pause, arrow keys = next scene / next view. For the tools: window.__rat (tools/rat/film.cjs)
import * as THREE from 'three';
import { Mouse } from './rat.js';
import { STATES } from './states.js';
import { SCENES, Props, Play } from './scenes.js';
import { LF, LIGHT, enc, useProbes } from '../../engine/lightfield.js';
import { updateCharUniforms } from '../../engine/charmat.js';
import { makeFloor, mirrored } from '../../look/floor.js';
import { lerp } from '../../engine/util.js';

// ------------------------------------------------------------------------------------------------ light: average light per channel, and where most of each channel comes from
const STAGES = {
  // golden: the kitchen's own mean light (measured on its probes: red to green to blue as 4 : 2.1 : 1.2, from the lamps above), with the low sun in front of him added
  golden: { l: [0.56, 0.33, 0.21], r: [0.3, 0.42, 0.42], g: [0.16, 0.62, 0.3], b: [-0.08, 0.74, 0.02], bg: 0x1d1220, fog: [0x2a1820, 0.006], pal: [0x7a3a2a, 0x6b3226, 0x853f2c, 0x5e2c24], grade: { exposure: 1.12, bloom: 0.25, threshold: 1.8, vig: 0.4, contrast: 1.08, grain: 0.0, satK: 1.06 } },
  night: { l: [0.3, 0.24, 0.3], r: [-0.5, 0.25, -0.3], g: [-0.2, 0.55, 0.0], b: [0.2, 0.66, 0.2], bg: 0x0f0c1c, fog: [0x141028, 0.006], pal: [0x4a3038, 0x40282f, 0x543640, 0x38242c], grade: { exposure: 1.15, bloom: 0.25, threshold: 1.6, vig: 0.4, contrast: 1.08, grain: 0.0, satK: 1.05 } },
  grey: { l: [0.62, 0.62, 0.64], r: [-0.3, 0.6, 0.12], g: [-0.3, 0.6, 0.12], b: [-0.24, 0.6, 0.08], bg: 0x6a686c, fog: [0x6a686c, 0.004], pal: [0x77736e, 0x74706c, 0x7a7671, 0x716d69], grade: { exposure: 1.0, bloom: 0.1, threshold: 2.5, vig: 0.1, contrast: 1.02, grain: 0.0, satK: 1.0 } },
};
function setStage(app, name) {
  const s = STAGES[name], k = (v) => Math.round((v * 0.5 + 0.5) * 255), A = [enc(s.l[0]), enc(s.l[1]), enc(s.l[2]), k(s.r[0])], B = [k(s.r[1]), k(s.r[2]), k(s.g[0]), k(s.g[1])], C = [k(s.g[2]), k(s.b[0]), k(s.b[1]), k(s.b[2])], fill = (q) => { const d = new Uint8Array(32); for (let i = 0; i < 8; i++) d.set(q, i * 4); return d; };
  const t3 = (d) => { const t = new THREE.Data3DTexture(d, 2, 2, 2); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }, a = fill(A), b = fill(B), c = fill(C);
  LIGHT.places['rat.' + name] = { name, meshes: {}, maps: [], probe: { lo: [-1e4, -1e4, -1e4], hi: [1e4, 1e4, 1e4], n: [2, 2, 2], A: a, B: b, C: c, tex: [a, b, c].map(t3) } }; LIGHT.now = null; useProbes('rat.' + name);
  const sc = app.scene; if (app.kitchen) app.kitchen.root.visible = false; for (const o of sc.children) if (!o.isLight) o.visible = false; sc.background = new THREE.Color(s.bg); sc.fog = new THREE.FogExp2(s.fog[0], s.fog[1]); Object.assign(app.gfx.look, s.grade);
  const f = mirrored(makeFloor({ rects: [[-400, -400, 400, 400]], y: 0, tile: 4.6, pal: s.pal, joint: 0x1a1012, vary: 0.3, polish: name === 'grey' ? 0.25 : 0.85 }), false); sc.add(f); return f;
}

export async function ratViewer(app) {
  const P = app.params, scene = app.scene, boot = document.getElementById('boot'); if (boot) boot.style.display = 'none'; const ui = document.getElementById('ui'); if (ui) ui.style.display = 'none';
  const stage = P.get('stage') || 'golden'; let floor = null; if (STAGES[stage]) floor = setStage(app, stage);
  const m = new Mouse(app.models, { tier: P.has('lo') ? 'low' : app.quality.tier }); m.addTo(scene); m.size = 2.64; m.root.scale.setScalar(m.size); m.setDetail(!P.has('lo')); m.cheeseVisible = P.has('cheese'); m.groundY = 0; for (const o of [m.root, m.tail]) mirrored(o);
  const cam = app.camera, R = m.root, at = P.has('at') ? P.get('at').split(',').map(Number) : [0, 0, 0, 0];
  const tw = P.has('pose') ? P.get('pose').split(',').map((e) => e.split(':')) : null, tweak = tw ? (p) => { for (const [k, v] of tw) p[k] += +v; } : null;
  const looks = {}; for (const k of ['flour', 'wet', 'mess']) if (P.has(k)) looks[k] = +P.get(k);
  const S = new Play(m, { at, props: new Props(scene), override: tweak, cheese: P.has('cheese'), looks: Object.keys(looks).length ? looks : null }), reset = (name) => S.reset(name), tick = (dt) => S.tick(dt);
  // ---- the lens, seen from him (heading +z, his left +x), in world units at his size in the game
  const VIEWS = { game: [0, 9, -15, 0, 1.6, 11, 0, 35], zoom: [0, 9, -15, 0, 1.0, 0.2, 21], sled: [0, 9.4, -13.5, 0, 1.0, 0.4, 25], end: [0, 6.4, -10, 0, 1.3, 0.6, 24], chase: [0, 5.4, 11.2, 0, 1.5, 0, 24], low: [1.2, 3.4, -10, 0, 1.15, 0, 25], back: [0, 2.6, -10, 0, 1.15, 0, 25], ref: [-7.4, 1.9, -6.2, 0, 1.25, 0.2, 26], side: [10.5, 1.7, 0.2, 0, 1.1, 0.0, 26], sideR: [-10.5, 1.7, 0.2, 0, 1.1, 0.0, 26], front: [4.2, 2.3, 9, 0, 1.2, 0.4, 24], face: [2.2, 2.4, 5.2, 0, 1.75, 1.6, 22], top: [0, 13, -0.4, 0, 0, 0, 22], rump: [1.4, 3.0, -5.6, 0, 1.0, -1.0, 28], nape: [-0.9, 4.2, -3.6, 0, 1.75, 0.3, 30], paws: [3.4, 0.9, 3.4, 0.2, 0.35, 0.3, 26], heel: [2.6, 1.0, -4.2, 0, 0.5, -0.7, 28], bust: [2.6, 2.1, 4.4, 0, 1.55, 1.0, 26], eyeL: [3.4, 2.1, 3.0, 0.3, 1.65, 1.35, 15] };
  let view = P.get('view') || 'zoom', custom = P.has('cam') ? P.get('cam').split(',').map(Number) : null; const v = new THREE.Vector3(), tg = new THREE.Vector3(), hold = { x: 0, y: 0 };
  const lens = (name = view) => { view = name; const V = custom || VIEWS[name], a = R.rotation.y * (S.scene?.fixed ? 0 : 1) , c = Math.cos(a), s = Math.sin(a), h = at[3] || 0, sd = ((R.position.x - at[0]) * Math.cos(h) - (R.position.z - at[2]) * Math.sin(h)) * (1 - (S.scene?.lag ?? 0.85)), px = R.position.x - sd * Math.cos(h), py = at[1] + (S.y || 0) * (S.scene?.followY ?? 0.25), pz = R.position.z + sd * Math.sin(h), p = (x, y, z, o) => o.set(px + x * c + z * s, py + y, pz - x * s + z * c); p(V[0], V[1], V[2], v); p(V[3], V[4], V[5], tg); cam.position.copy(v); cam.up.set(0, 1, 0); cam.lookAt(tg); const f = V[V.length - 1]; if (name === 'game' && !custom) app.setFov(35, 80); else cam.fov = f; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); app.focus.copy(R.position); void hold; };
  const render = (dt = 1 / 60) => { lens(); app.lights.update(app.focus, dt, cam); updateCharUniforms(cam, app.lights.dir, app.lights.key.color, 0.6, app.gfx.time); if (floor) floor.position.set(Math.round(R.position.x / 4.6) * 4.6, 0, Math.round(R.position.z / 4.6) * 4.6); app.gfx.render(scene, cam, dt); };
  const names = Object.keys(SCENES).concat(Object.keys(STATES).filter((k) => !SCENES[k] && k !== 'rest')); let cur = P.get('rat'); const all = cur === 'all'; if (all || !(SCENES[cur] || STATES[cur])) cur = 'idle'; reset(cur);
  window.__rat = { mouse: m, scenes: SCENES, names, reset, tick, lens, render, S, LF, get view() { return view; } }; window.__app = app;
  for (let i = 0, n = Math.round(+(P.get('t') || 0) * 60); i < n; i++) tick(1 / 60); render(); render(); window.__info = { ...app.gfx.stats, state: m.state }; window.__ready = true;
  if (P.has('shot')) return;
  let last = performance.now(), paused = false; addEventListener('keydown', (e) => { if (e.key === ' ') paused = !paused; const i = names.indexOf(S.name), w = Object.keys(VIEWS); if (e.key === 'ArrowRight') reset(names[(i + 1) % names.length]); if (e.key === 'ArrowLeft') reset(names[(i + names.length - 1) % names.length]); if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { custom = null; view = w[(w.indexOf(view) + (e.key === 'ArrowUp' ? 1 : w.length - 1)) % w.length]; } });
  const loop = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!paused) { tick(dt); if (S.t > S.scene.len) reset(all ? names[(names.indexOf(S.name) + 1) % names.length] : S.name); } render(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}
