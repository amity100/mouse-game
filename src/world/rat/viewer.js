// PREVIEW ONLY: the hero on a stage. app.js imports it only when the URL has ?rat=... (use with &nogame=1).
//   ?rat=run | dart | jump | ... | all     a scene from SCENES below (or the bare name of a state)
//   &stage=golden | night | grey | kitchen   the light: three stages with the light of the owner's paintings, or the real kitchen (its baked light)
//   &pose=earY:-0.4,nk:0.2   (added to every pose: for trying things)
//   &view=game | zoom | low | back | ref | side | front | face | top     &speed=17   &lo=1 (the far model)   &cam=x,y,z,tx,ty,tz,fov (seen from him, his heading = +z)
// In a browser it plays; space = pause, arrow keys = next scene / next view. For the tools: window.__rat (tools/rat/film.cjs)
import * as THREE from 'three';
import { Mouse } from './rat.js';
import { STATES } from './acts.js';
import { LF, LIGHT, enc, useProbes } from '../../engine/lightfield.js';
import { updateCharUniforms } from '../../engine/charmat.js';
import { makeFloor, mirrored } from '../../look/floor.js';
import { clamp, lerp } from '../../engine/util.js';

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

// ------------------------------------------------------------------------------------------------ scenes: what he is told, and when. { t, s: state, d: blend, o: options, ...inputs }
const RUN = 17, G = 66;
export const SCENES = {
  idle: { len: 6, cues: [{ t: 0, s: 'idle', speed: 0 }] },
  creep: { len: 3, cues: [{ t: 0, s: 'run', speed: 1.8 }] }, trot: { len: 2, cues: [{ t: 0, s: 'run', speed: 5 }] }, run: { len: 1.6, cues: [{ t: 0, s: 'run', speed: RUN }] },
  panic: { len: 3, cues: [{ t: 0, s: 'run', speed: 24, fear: 1 }] },
  speeds: { len: 8, cues: [{ t: 0, s: 'idle', speed: 0 }, { t: 0.7, s: 'run', speed: 1.5, ramp: 0.2 }, { t: 2.4, speed: 5, ramp: 0.4 }, { t: 3.8, speed: RUN, ramp: 0.4 }, { t: 5.6, speed: 24, ramp: 0.4 }, { t: 7, s: 'run', speed: 0, ramp: 0.35 }] },
  start: { len: 1.4, cues: [{ t: 0, s: 'idle', speed: 0 }, { t: 0.4, s: 'run', d: 0.06, speed: RUN, ramp: 0.12 }] },
  dart: { len: 2.4, cues: [{ t: 0, s: 'run', speed: RUN }, { t: 0.5, dart: 3 }, { t: 1.0, dart: -3 }, { t: 1.5, dart: -3 }, { t: 1.95, dart: 6 }] },
  look: { len: 2.4, cues: [{ t: 0, s: 'run', speed: RUN }, { t: 0.6, back: 1 }, { t: 1.3, back: 0 }, { t: 1.6, back: -1 }, { t: 2.1, back: 0 }] },
};

export async function ratViewer(app) {
  const P = app.params, scene = app.scene, boot = document.getElementById('boot'); if (boot) boot.style.display = 'none'; const ui = document.getElementById('ui'); if (ui) ui.style.display = 'none';
  const stage = P.get('stage') || 'golden'; let floor = null; if (STAGES[stage]) floor = setStage(app, stage);
  const m = new Mouse(app.models, { tier: app.quality.tier }); m.addTo(scene); m.size = 2.64; m.root.scale.setScalar(m.size); m.setDetail(!P.has('lo')); m.cheeseVisible = P.has('cheese'); m.groundY = 0; for (const o of [m.root, m.tail]) mirrored(o);
  const cam = app.camera, R = m.root, at = P.has('at') ? P.get('at').split(',').map(Number) : [0, 0, 0, 0], S = { name: '', t: 0, i: 0, speed: 0, to: 0, ramp: 0, steer: 0, dart: null, y: 0, vy: 0, air: null, in: {}, scene: null };
  const tw = P.has('pose') ? P.get('pose').split(',').map((e) => e.split(':')) : null, tweak = tw ? (p) => { for (const [k, v] of tw) p[k] += +v; } : null;
  const reset = (name) => { S.name = name; S.scene = SCENES[name] || { len: 3, cues: [{ t: 0, s: name, speed: 0 }] }; S.t = 0; S.i = 0; S.speed = 0; S.to = 0; S.ramp = 0; S.steer = 0; S.dart = null; S.y = 0; S.air = null; S.in = {}; R.position.set(at[0], at[1], at[2]); R.rotation.set(0, at[3] || 0, 0); m.lookBack = 0; m.lookAt(null); m.face(null); m.faceK = 0; m.override = tweak; m.wet = 0; m.uni.uWetK.value = 0; m.uni.uMess.value.w = 0; m.tailHeld = m.scarfHeld = null; m.cheeseVisible = P.has('cheese') || !!S.scene.cheese; const c = S.scene.cues[0]; m.setState('idle', 0.001); cue(c, true); m.resetTail(); m.time = 0; for (let i = 0; i < (S.scene.warm ?? 30); i++) tick(1 / 60, true); S.t = 0; };
  const cue = (c, now) => {
    if (c.speed !== undefined) { S.to = c.speed; S.ramp = now ? 0 : c.ramp ?? 0; S.from = S.speed; S.rt = 0; if (!S.ramp) S.speed = S.to; }
    if (c.dart) S.dart = { t: 0, T: Math.abs(c.dart) > 4 ? 0.2 : 0.15, d: c.dart }; if (c.jump) S.air = { t: 0, T: c.jump.T ?? 0.6, H: c.jump.H ?? 3, y0: S.y, y1: c.jump.to ?? 0 }; if (c.back !== undefined) m.lookBack = c.back; if (c.face !== undefined) m.face(c.face); if (c.look !== undefined) { if (c.look) m.lookAt(R.position.x + c.look[0], c.look[1], R.position.z + c.look[2]); else m.lookAt(null); }
    if (c.land !== undefined) m.land(c.land); if (c.flinch) m.flinch(1, c.flinch); if (c.y !== undefined) S.y = c.y; if (c.cheese !== undefined) m.cheeseVisible = c.cheese; if (c.do) c.do(m, S);
    for (const k of ['fear', 'wet', 'turn', 'slopePitch', 'airU', 'vy', 'u']) if (c[k] !== undefined) S.in[k] = c[k]; if (c.s) m.setState(c.s, c.d ?? 0.08, c.o || (c.again ? { again: true } : undefined));
  };
  const tick = (dt, warm = false) => {
    const Q = S.scene.cues; S.t += dt; if (!warm) while (S.i + 1 < Q.length && Q[S.i + 1].t <= S.t) cue(Q[++S.i]);
    if (S.ramp) { S.rt += dt; const k = clamp(S.rt / S.ramp); S.speed = lerp(S.from, S.to, k); if (k >= 1) S.ramp = 0; } S.steer = 0; const r = R.rotation.y; let gy = m.groundY;
    if (S.dart) { const D = S.dart, e = (q) => 1 - (1 - q) ** 2.2, a = e(clamp(D.t / D.T)); D.t += dt; const b = e(clamp(D.t / D.T)); S.steer = -D.d * (b - a) / dt; if (D.t >= D.T) S.dart = null; }
    const I = S.in; I.speed = S.speed; I.steerV = S.steer; if (S.air) { const A = S.air; A.t += dt; const u = clamp(A.t / A.T); S.y = lerp(A.y0, A.y1, u) + 4 * A.H * u * (1 - u); I.u = I.airU = u; I.vy = 1 - 2 * u; if (u >= 1) { S.air = null; S.y = A.y1; } }
    R.position.x += (Math.sin(r) * S.speed + Math.cos(r) * S.steer) * dt; R.position.z += (Math.cos(r) * S.speed - Math.sin(r) * S.steer) * dt; R.position.y = at[1] + S.y; if (I.turn) R.rotation.y += I.turn * dt; m.groundY = at[1] + (S.scene.ground?.(S, R) ?? 0); void gy; S.scene.run?.(m, S, dt, R); m.update(dt, I);
  };
  // ---- the lens, seen from him (heading +z, his left +x), in world units at his size in the game
  const VIEWS = { game: [0, 9, -15, 0, 1.6, 11, 0, 35], zoom: [0, 9, -15, 0, 1.0, 0.2, 21], low: [1.2, 3.4, -10, 0, 1.15, 0, 25], back: [0, 2.6, -10, 0, 1.15, 0, 25], ref: [-7.4, 1.9, -6.2, 0, 1.25, 0.2, 26], side: [10.5, 1.7, 0.2, 0, 1.1, 0.0, 26], sideR: [-10.5, 1.7, 0.2, 0, 1.1, 0.0, 26], front: [4.2, 2.3, 9, 0, 1.2, 0.4, 24], face: [2.2, 2.4, 5.2, 0, 1.75, 1.6, 22], top: [0, 13, -0.4, 0, 0, 0, 22], rump: [1.4, 3.0, -5.6, 0, 1.0, -1.0, 28], nape: [-0.9, 4.2, -3.6, 0, 1.75, 0.3, 30], paws: [3.4, 0.9, 3.4, 0.2, 0.35, 0.3, 26], heel: [2.6, 1.0, -4.2, 0, 0.5, -0.7, 28], bust: [2.6, 2.1, 4.4, 0, 1.55, 1.0, 26], eyeL: [3.4, 2.1, 3.0, 0.3, 1.65, 1.35, 15] };
  let view = P.get('view') || 'zoom', custom = P.has('cam') ? P.get('cam').split(',').map(Number) : null; const v = new THREE.Vector3(), tg = new THREE.Vector3(), hold = { x: 0, y: 0 };
  const lens = (name = view) => { view = name; const V = custom || VIEWS[name], a = R.rotation.y * (S.scene?.fixed ? 0 : 1) , c = Math.cos(a), s = Math.sin(a), px = lerp(at[0], R.position.x, S.scene?.lag ?? 0.85), py = at[1] + (S.y || 0) * (S.scene?.followY ?? 0.25), pz = R.position.z, p = (x, y, z, o) => o.set(px + x * c + z * s, py + y, pz - x * s + z * c); p(V[0], V[1], V[2], v); p(V[3], V[4], V[5], tg); cam.position.copy(v); cam.up.set(0, 1, 0); cam.lookAt(tg); const f = V[V.length - 1]; if (name === 'game' && !custom) app.setFov(35, 80); else cam.fov = f; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); app.focus.copy(R.position); void hold; };
  const render = (dt = 1 / 60) => { lens(); app.lights.update(app.focus, dt, cam); updateCharUniforms(cam, app.lights.dir, app.lights.key.color, 0.6, app.gfx.time); if (floor) floor.position.set(Math.round(R.position.x / 4.6) * 4.6, 0, Math.round(R.position.z / 4.6) * 4.6); app.gfx.render(scene, cam, dt); };
  const names = Object.keys(SCENES).concat(Object.keys(STATES).filter((k) => !SCENES[k] && k !== 'rest')); let cur = P.get('rat'); const all = cur === 'all'; if (all || !(SCENES[cur] || STATES[cur])) cur = 'idle'; reset(cur);
  window.__rat = { mouse: m, scenes: SCENES, names, reset, tick, lens, render, S, LF, get view() { return view; } }; window.__app = app;
  for (let i = 0, n = Math.round(+(P.get('t') || 0) * 60); i < n; i++) tick(1 / 60); render(); render(); window.__info = { ...app.gfx.stats, state: m.state }; window.__ready = true;
  if (P.has('shot')) return;
  let last = performance.now(), paused = false; addEventListener('keydown', (e) => { if (e.key === ' ') paused = !paused; const i = names.indexOf(S.name), w = Object.keys(VIEWS); if (e.key === 'ArrowRight') reset(names[(i + 1) % names.length]); if (e.key === 'ArrowLeft') reset(names[(i + names.length - 1) % names.length]); if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { custom = null; view = w[(w.indexOf(view) + (e.key === 'ArrowUp' ? 1 : w.length - 1)) % w.length]; } });
  const loop = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!paused) { tick(dt); if (S.t > S.scene.len) reset(all ? names[(names.indexOf(S.name) + 1) % names.length] : S.name); } render(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
}
