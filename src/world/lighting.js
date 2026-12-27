// Image-based lighting (painted, no HDRI download) + the movable light rig.
import * as THREE from 'three';
import { LF, probeAt } from '../engine/lightfield.js';

// A tiny "studio kitchen" that only exists to be reflected in steel, copper, glass and wet tiles.
export function buildEnvironment(renderer, golden = false) {
  const s = new THREE.Scene();
  const flat = (w, h, rgb, pos, rot) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2]), side: THREE.DoubleSide, toneMapped: false }));
    m.position.set(pos[0], pos[1], pos[2]); if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    s.add(m); return m;
  };
  const H = Math.PI / 2;
  if (golden) {
    // the new look at golden hour: a dark, warm room (violet up in the vaults), the sunset in the west windows, small warm lamps, the fires of the range.
    // Kept dim: the wet floor gets its light pools from its own list (src/look/facet.js), the copper its sparkle from here.
    flat(120, 120, [0.09, 0.045, 0.04], [0, -22, 0], [-H, 0, 0]); flat(120, 120, [0.035, 0.024, 0.04], [0, 22, 0], [H, 0, 0]);
    flat(120, 44, [0.14, 0.075, 0.06], [0, 0, -60]); flat(120, 44, [0.12, 0.07, 0.06], [0, 0, 60], [0, Math.PI, 0]); flat(120, 44, [0.1, 0.07, 0.085], [-60, 0, 0], [0, H, 0]); flat(120, 44, [0.2, 0.11, 0.07], [60, 0, 0], [0, -H, 0]);
    for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) flat(3.2, 3.2, [9, 5.2, 2.0], [i * 22, 15, j * 30], [H, 0, 0]);
    for (const zz of [-36, -12, 12, 36]) { flat(8, 16, [5.5, 3.5, 1.9], [-59.5, 6, zz], [0, H, 0]); }
    for (const zz of [-10, 22]) flat(8, 14, [1.5, 1.1, 1.0], [59.5, 6, zz], [0, -H, 0]);
    flat(60, 4, [3.4, 1.2, 0.3], [6, -9, -59.5]); flat(40, 9, [1.6, 0.9, 0.45], [-12, 0, 59.5], [0, Math.PI, 0]);
    const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.03); pm.dispose();
    s.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    return rt.texture;
  }
  // room shell: terracotta below, smoky timber above, cream plaster all round (kept fairly neutral, so that reflections do not tint everything orange)
  flat(120, 120, [0.22, 0.13, 0.09], [0, -22, 0], [-H, 0, 0]);
  flat(120, 120, [0.11, 0.085, 0.065], [0, 22, 0], [H, 0, 0]);
  flat(120, 44, [0.40, 0.34, 0.26], [0, 0, -60]);
  flat(120, 44, [0.38, 0.32, 0.24], [0, 0, 60], [0, Math.PI, 0]);
  flat(120, 44, [0.34, 0.30, 0.24], [-60, 0, 0], [0, H, 0]);
  flat(120, 44, [0.36, 0.30, 0.23], [60, 0, 0], [0, -H, 0]);
  // beams across the ceiling
  for (let i = -3; i <= 3; i++) flat(5, 120, [0.045, 0.03, 0.02], [i * 17 + 8, 21.6, 0], [H, 0, 0]);
  // warm hanging lamps: small and bright, so the wet tiles get crisp highlights, but a soft gold rather than orange
  for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++)
    flat(7, 7, [8.5, 6.6, 4.0], [i * 22, 21.2, j * 30], [H, 0, 0]);
  // wall lanterns
  for (const zz of [-34, 0, 34]) { flat(4, 5, [5, 3.4, 1.7], [-59.4, 2, zz], [0, H, 0]); flat(4, 5, [5, 3.4, 1.7], [59.4, 2, zz], [0, -H, 0]); }
  // tall arched windows with cool daylight (north-west, east and a high one in the west wall), the glowing dining room through the pass, fire at the stoves
  const arch = (w, h, rgb, pos, rot) => { flat(w, h, rgb, pos, rot); const m = new THREE.Mesh(new THREE.CircleGeometry(w / 2, 20, 0, Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2]), side: THREE.DoubleSide, toneMapped: false })); m.position.set(pos[0], pos[1] + h / 2, pos[2]); if (rot) m.rotation.set(rot[0], rot[1], rot[2]); s.add(m); };
  arch(14, 20, [4.4, 5.2, 6.2], [-40, 4, -59.5]);
  arch(15, 18, [4.2, 5.0, 6.0], [59.5, 6, -10], [0, -H, 0]);
  arch(10, 10, [3.6, 4.4, 5.4], [-59.5, 10, -16], [0, H, 0]);
  flat(52, 8, [4.2, 3.0, 1.7], [-8, 2, 59.5], [0, Math.PI, 0]);
  flat(30, 6, [5, 1.9, 0.5], [26, -8, -59.5]);
  flat(20, 5, [4.4, 1.6, 0.45], [-14, -8, -59.5]);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.03);
  pm.dispose();
  s.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return rt.texture;
}

const _v = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _d = new THREE.Vector3();
const PR = { l: [0, 0, 0], d: [0, 1, 0], k: 0 };

/** Nothing in the picture is lit by a three.js light any more: the light of a place is baked (src/engine/lightfield.js). What is left for this rig:
 *   * THE SHADOW of whoever moves: one light that only throws shadows. It stands where the light at the rat's place comes from, so his shadow and theirs
 *     swing round as he runs from lamp to lamp
 *   * THE FLARE: one light that moves (a pan that bursts into flame, the oven door that opens): rig.flare(x, y, z, colour, strength, seconds)
 *   * the list of the places' fires (practicals), whose flare-ups the ambience plays */
/** where the film's lamps stand, seen from the lens: the key (up, to its side, away from the lens) and the rim lamp on the other side */
export const FILM = { cUp: -0.55, cFront: 0.8, hUp: 0.5, hSide: 0.6, hFront: 0.7, up: 0.5, side: 0.8, back: 0.05, rUp: 0.42, rSide: 0.8, rBack: 0.5 };
if (typeof window !== 'undefined') window.__FILM = FILM;          // (for trials: tools/lab)
export class LightRig {
  constructor(scene, shadowSize = 2048) {
    this.scene = scene; this.dir = new THREE.Vector3(-0.52, 0.86, 0.4).normalize(); this.goal = this.dir.clone();
    const key = this.key = new THREE.DirectionalLight(0xffffff, 1);
    key.castShadow = true; key.shadow.mapSize.set(shadowSize, shadowSize); this.extent = 44; key.layers.enable(3);          // (3: the floor's mirror needs the same lights as the picture, or every shader is compiled twice)
    const c = key.shadow.camera; c.left = -this.extent; c.right = this.extent; c.top = this.extent; c.bottom = -this.extent; c.near = 10; c.far = 240; c.updateProjectionMatrix();
    key.shadow.bias = -0.0005; key.shadow.normalBias = 0.16; key.shadow.radius = 2.6; scene.add(key, key.target);
    this.practicals = []; this.lastF = new THREE.Vector3(1e9, 0, 0); this.time = 0; this.k = 0.6; this.points = []; this.camera = null; this.fl = { t: 9, dur: 1, k: 0, p: new THREE.Vector3(0, -999, 0), c: new THREE.Color(1, 0.5, 0.2), r: 9 }; this.sun = null;
  }
  setMood(M) { this.mood = M; }
  blend() {}
  setShadowSize(s) { this.key.shadow.mapSize.set(s, s); this.key.shadow.map?.dispose(); this.key.shadow.map = null; }
  addPractical(x, y, z, color = 0xff9a45, intensity = 500, flicker = 0.25) { this.practicals.push({ x, y, z, color: new THREE.Color(color), intensity, flicker, seed: Math.random() * 100 }); }
  /** a burst of light: colour (hex), strength at one unit's distance (1 = a lamp's pool), seconds, reach */
  flare(x, y, z, color = 0xff8a30, k = 6, dur = 0.5, r = 9) { const f = this.fl; f.p.set(x, y, z); f.c.set(color); f.k = k; f.dur = dur; f.t = 0; f.r = r; }
  update(focus, dt, camera = this.camera) {
    this.time += dt; const jump = (focus.x - this.lastF.x) ** 2 + (focus.z - this.lastF.z) ** 2 + (focus.y - this.lastF.y) ** 2 > 400; this.lastF.copy(focus);
    // the shadow light: where the light round the rat comes from. Never flatter than 30 degrees (a shadow as long as the room says nothing), quick but not jumpy; after a cut it is simply there
    const p = probeAt(focus.x, focus.y + 2.2, focus.z, PR); _d.set(p.d[0], p.d[1], p.d[2]); const h = Math.hypot(_d.x, _d.z) || 1e-4, y = Math.max(_d.y, 0.62 * h, 0.35); _d.y = y; this.goal.copy(_d.normalize());
    const e = jump ? 1 : 1 - Math.exp(-dt * 5); this.dir.lerp(this.goal, e).normalize(); this.k += (p.k - this.k) * e;
    LF.uShK.value = Math.min(0.9, 0.42 + 0.62 * this.k); LF.uKeyW.value.copy(this.dir);
    // the film's lamps: against the lens, on the side the real light comes from (they change sides slowly, never at a step)
    if (camera) { camera.getWorldDirection(_u); _r.crossVectors(_u, _v.set(0, 1, 0)); if (_r.lengthSq() > 1e-4) { _r.normalize(); const sd = Math.max(-1, Math.min(1, this.dir.dot(_r) * 2.6)); this.side = jump || this.side === undefined ? sd : this.side + (sd - this.side) * (1 - Math.exp(-dt * 2.2)); const q = this.side < 0 ? Math.min(-0.35, this.side) : Math.max(0.35, this.side), k = Math.abs(this.side) < 0.35 ? this.side : q;
      LF.uFilmK.value.set(0, FILM.up, 0).addScaledVector(_r, FILM.side * k).addScaledVector(_u, FILM.back).normalize(); LF.uFilmR.value.set(0, FILM.rUp, 0).addScaledVector(_r, -FILM.rSide * k).addScaledVector(_u, FILM.rBack).normalize(); LF.uCardK.value.set(0, FILM.cUp, 0).addScaledVector(_u, -FILM.cFront).normalize(); LF.uHeroK.value.set(0, FILM.hUp, 0).addScaledVector(_r, FILM.hSide * k).addScaledVector(_u, -FILM.hFront).normalize(); } }
    // the shadow camera sits on the action, a little ahead of it in the picture; snapped to shadow texels so shadows never shimmer
    if (camera) { camera.getWorldDirection(_u); _u.y = 0; const l = _u.length(); _v.copy(focus); if (l > 0.05) _v.addScaledVector(_u, this.extent * 0.42 / l); } else _v.copy(focus); const ax = _v.x, ay = _v.y, az = _v.z;
    _f.copy(this.dir).negate(); _r.crossVectors(_v.set(0, 1, 0), _f); if (_r.lengthSq() < 1e-4) _r.set(1, 0, 0); _r.normalize(); _u.crossVectors(_f, _r).normalize(); _d.set(ax, ay, az);
    const texel = (this.extent * 2) / this.key.shadow.mapSize.x, fx = Math.round(_d.dot(_r) / texel) * texel, fy = Math.round(_d.dot(_u) / texel) * texel, fz = _d.dot(_f);
    _v.set(0, 0, 0).addScaledVector(_r, fx).addScaledVector(_u, fy).addScaledVector(_f, fz); this.key.target.position.copy(_v); this.key.position.copy(_v).addScaledVector(this.dir, 120); this.key.target.updateMatrixWorld();
    // the flare
    const f = this.fl; f.t += dt; const on = f.t < f.dur; if (on) { const q = f.t / f.dur, a = Math.min(1, q * 9) * (1 - q) ** 1.6 * f.k * (0.85 + 0.15 * Math.sin(this.time * 47)); LF.uFlC.value.set(f.c.r * a, f.c.g * a, f.c.b * a); } else LF.uFlC.value.set(0, 0, 0);
    // (or a lamp a scene holds up: { x, y, z, r, c: [r, g, b] } - the light under the long table)
    const lm = this.lamp; if (lm && !on) LF.uFlC.value.set(...lm.c);
    if (camera) { const h = lm && !on ? lm : f; _v.set(...(h === lm ? [lm.x, lm.y, lm.z] : [f.p.x, f.p.y, f.p.z])).applyMatrix4(camera.matrixWorldInverse); LF.uFlP.value.set(_v.x, _v.y, _v.z, 1 / (h.r * h.r * 0.25)); }
  }
}
