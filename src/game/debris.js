// THINGS THAT FALL, WITH THEIR REAL WEIGHT.
//
// A small rigid-body world for everything that is thrown, knocked over, tipped out or kicked about: pots that ring round on their rims, plates that
// wheel away and smash, tomatoes that roll under the table. Every piece is a box / disc / ball of contact points with its own inertia, on the floor and
// on whatever solid boxes the scene gives it (counters, a table top, a wall). Fixed steps, no randomness of its own: the same push, the same fall.
//
//   const D = game.debris;                    one world for the whole film
//   D.boxes([{ x0, y0, z0, x1, y1, z1 }])     what is solid just now, besides the floor (y 0)
//   D.spawn('pot', p, v, w, o)                -> a body. o: { q, tint, scale, threat, soft, name }
//   D.toss('plate', from, to, T, o)           thrown: it leaves `from` and comes down at `to` T seconds later, tumbling by itself on the way
//   D.touch(x, y, z, r)                       the first THREAT body really touching a ball of radius r there (or null)
//   D.sweep(x, z, r, vx, vz)                  he runs through: light things in his way are kicked aside
//   D.clear()
import * as THREE from 'three';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET, F } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { clamp } from '../engine/util.js';

const H = 1 / 120, GRAV = 105;       // (1 unit = 7 cm: real gravity is 140; a shade less, so that a rat can read a falling pot)
const V = () => new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = V(), _r = V(), _vc = V(), _n = V(), _t = V(), _a = V(), _b = V(), _c = V(), _iq = new THREE.Quaternion(), _p = V(), _col = new THREE.Color();
const C = PR.C;

// ---- what there is. build(b): in its own frame, y up. round: it rolls (discs and cylinders: about y; 'ball'). e: how much it springs back, mu: grip, snd: what it sounds like,
// breaks: [what it becomes, how many] when it lands hard (at: units/s). light: he can kick it about
const disc = (r, h) => ({ round: 'disc', r, h });
export const KINDS = {
  pot: { build: (b) => PR.pot(b, 0, -1.5, 0, { r: 2.0, h: 3, color: C.copper, metal: 1, rough: 0.3, seg: 14 }), ...disc(2.05, 3), e: 0.32, mu: 0.3, m: 3, snd: 'clang' },
  potS: { build: (b) => PR.pot(b, 0, -1.1, 0, { r: 1.4, h: 2.2, color: C.steel, metal: 1, rough: 0.28, seg: 12 }), ...disc(1.45, 2.2), e: 0.35, mu: 0.3, m: 2, snd: 'clang' },
  saucepan: { build: (b) => PR.saucepan(b, 0, -0.75, 0, { r: 1.3, h: 1.5, color: C.copper }), ...disc(1.35, 1.5), e: 0.32, mu: 0.35, m: 2, snd: 'clang' },
  pan: { build: (b) => PR.fryingPan(b, 0, -0.2, 0, { r: 1.7, color: C.copper, metal: 1, rough: 0.3 }), ...disc(1.8, 0.5), e: 0.3, mu: 0.35, m: 2, snd: 'clang' },
  lid: { build: (b) => PR.potLid(b, { r: 1.5 }), ...disc(1.5, 0.35), e: 0.3, mu: 0.25, m: 1, snd: 'clang', light: true },
  ladle: { build: (b) => PR.ladle(b, 0, -2.2, 0, { s: 0.9 }), box: [0.5, 2.3, 0.6], e: 0.3, mu: 0.4, m: 1, snd: 'clang', light: true },
  colander: { build: (b) => PR.colander(b, { r: 1.5 }), ...disc(1.5, 1.1), e: 0.3, mu: 0.35, m: 1.4, snd: 'clang' },
  plate: { build: (b) => PR.plate(b, 0, -0.12, 0, { r: 1.55 }), ...disc(1.55, 0.26), e: 0.2, mu: 0.25, m: 0.9, snd: 'clang', light: true, breaks: ['shard', 7], at: 46 },
  dish: { build: (b) => PR.bowl(b, 0, -0.5, 0, { r: 1.25, h: 1.0, color: C.ceramic, metal: 0, rough: 0.35, seg: 12 }), ...disc(1.3, 1.0), e: 0.2, mu: 0.3, m: 0.9, snd: 'clang', light: true, breaks: ['shard', 6], at: 46 },
  glass: { build: (b) => { b.add(F.cyl(0.62, 0.36, 1.3, 8), { pos: [0, 0.75, 0], color: 0xcfe0ea, rough: 0.1, metal: 0.25, tone: 0.2 }); b.add(F.cyl(0.1, 0.1, 1.2, 5), { pos: [0, -0.4, 0], color: 0xcfe0ea, rough: 0.1, metal: 0.2 }); b.add(F.cyl(0.55, 0.6, 0.12, 8), { pos: [0, -1.05, 0], color: 0xcfe0ea, rough: 0.1, metal: 0.2 }); }, box: [0.6, 1.2, 0.6], e: 0.2, mu: 0.3, m: 0.4, snd: 'clang', light: true, breaks: ['glint', 7], at: 30 },
  bottle: { build: (b) => PR.bottle(b, 0, -1.9, 0, { h: 3.8, r: 0.6 }), ...disc(0.62, 3.8), e: 0.25, mu: 0.3, m: 1.4, snd: 'thunk', breaks: ['glint', 8], at: 74 },
  can: { build: (b) => PR.can(b, 0, -0.85, 0, { r: 0.8, h: 1.7 }), ...disc(0.82, 1.7), e: 0.3, mu: 0.35, m: 1.6, snd: 'thunk', light: true },
  jar: { build: (b) => PR.jar(b, 0, -0.95, 0, { r: 0.75, h: 1.9 }), ...disc(0.77, 1.9), e: 0.2, mu: 0.35, m: 1.4, snd: 'thunk', breaks: ['glint', 7], at: 60 },
  mill: { build: (b) => PR.mill(b, 0, -2.0, 0, 1.0), ...disc(0.62, 4), e: 0.28, mu: 0.4, m: 1.2, snd: 'thunk' },
  pin: { build: (b) => PR.rollingPin(b, { len: 4.4, r: 0.45 }), axis: 'x', ...disc(0.48, 4.4), e: 0.3, mu: 0.45, m: 1.6, snd: 'thunk' },
  tomato: { build: (b) => PR.tomato(b, 0, 0, 0, 0.95, true), round: 'ball', r: 0.72, e: 0.28, mu: 0.5, m: 0.6, snd: 'thud', light: true, breaks: ['pulp', 6], at: 62 },
  onion: { build: (b) => PR.onion(b, 0, 0, 0, 0.95), round: 'ball', r: 0.66, e: 0.35, mu: 0.45, m: 0.6, snd: 'thud', light: true },
  orange: { build: (b) => { b.add(new THREE.IcosahedronGeometry(0.78, 1), { color: 0xe8801c, rough: 0.55, tone: 0.16, jit: 0.02 }); b.add(F.cyl(0.1, 0.12, 0.1, 5), { pos: [0, 0.77, 0], color: 0x4a6a2a }); }, round: 'ball', r: 0.78, e: 0.42, mu: 0.45, m: 0.6, snd: 'thud', light: true },
  lemon: { build: (b) => PR.lemon(b, 0, 0, 0, 1), round: 'ball', r: 0.58, e: 0.35, mu: 0.45, m: 0.5, snd: 'thud', light: true },
  potato: { build: (b) => b.add(new THREE.IcosahedronGeometry(0.72, 1), { scale: [1.25, 0.85, 0.95], color: 0xb08850, rough: 0.9, tone: 0.22, jit: 0.07 }), round: 'ball', r: 0.68, e: 0.2, mu: 0.6, m: 0.7, snd: 'thud', light: true },
  pepper: { build: (b) => PR.pepper(b, 0, 0, 0, 0.9), round: 'ball', r: 0.75, e: 0.25, mu: 0.5, m: 0.5, snd: 'thud', light: true },
  aubergine: { build: (b) => PR.eggplant(b, 0, 0, 0, 0.9), box: [0.6, 0.6, 1.3], e: 0.22, mu: 0.5, m: 0.7, snd: 'thud', light: true },
  carrot: { build: (b) => PR.carrot(b, 0, 0, 0, 1), box: [0.3, 0.3, 1.3], e: 0.25, mu: 0.5, m: 0.3, snd: 'thud', light: true },
  garlic: { build: (b) => PR.garlic(b, 0, 0, 0, 1), round: 'ball', r: 0.45, e: 0.3, mu: 0.5, m: 0.3, snd: 'thud', light: true },
  loaf: { build: (b) => PR.loaf(b, 0, -0.5, 0, { s: 0.9 }), box: [1.7, 0.6, 1.0], e: 0.2, mu: 0.6, m: 0.8, snd: 'thud', light: true },
  baguette: { build: (b) => PR.baguette(b, 0, -0.4, 0, { len: 6.4 }), box: [3.2, 0.45, 0.5], e: 0.2, mu: 0.6, m: 0.8, snd: 'thud', light: true },
  cheese: { build: (b) => PR.cheeseWheel(b, 0, -0.75, 0, { r: 2.3, h: 1.5 }), ...disc(2.3, 1.5), e: 0.22, mu: 0.5, m: 5, snd: 'thud' },
  crate: { build: (b) => PR.crate(b, 0, -1.6, 0, { w: 5, h: 3.2, d: 6.4 }), box: [2.5, 1.6, 3.2], e: 0.18, mu: 0.5, m: 5, snd: 'thunk' },
  box: { build: (b) => PR.cardboardBox(b, 0, -1.7, 0, { w: 4.4, h: 3.4, d: 4.4 }), box: [2.2, 1.7, 2.2], e: 0.12, mu: 0.6, m: 2.5, snd: 'thud' },
  sack: { build: (b) => PR.sack(b, 0, -1.7, 0, { s: 1 }), box: [1.7, 1.6, 1.4], e: 0.04, mu: 0.9, m: 6, snd: 'thud' },
  tray: { build: (b) => { b.add(F.cyl(2.5, 2.4, 0.18, 16), { color: 0xcfd4da, rough: 0.22, metal: 1, tone: 0.16 }); b.add(new THREE.TorusGeometry(2.45, 0.12, 4, 16), { pos: [0, 0.12, 0], rot: [Math.PI / 2, 0, 0], color: 0xdfe4ea, rough: 0.2, metal: 1 }); }, ...disc(2.5, 0.28), e: 0.35, mu: 0.25, m: 1.2, snd: 'clang' },
  cloche: { build: (b) => { b.add(new THREE.SphereGeometry(2.0, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), { pos: [0, -0.9, 0], color: 0xd8dde2, rough: 0.16, metal: 1, tone: 0.18 }); b.add(new THREE.IcosahedronGeometry(0.3, 1), { pos: [0, 1.35, 0], color: 0xe0c060, rough: 0.2, metal: 1 }); }, ...disc(2.0, 2.0), e: 0.34, mu: 0.25, m: 1.2, snd: 'clang' },
  fork: { build: (b) => { b.add(F.tbox(0.16, 0.08, 1.9, 0.02, 0.02), { pos: [0, 0, -0.35], color: 0xd8dce0, rough: 0.2, metal: 1 }); b.add(F.tbox(0.42, 0.08, 0.8, 0.02, 0.02), { pos: [0, 0, 0.85], color: 0xd8dce0, rough: 0.2, metal: 1 }); }, box: [0.2, 0.06, 1.3], e: 0.35, mu: 0.3, m: 0.15, snd: 'clang', light: true },
  spoon: { build: (b) => { b.add(F.tbox(0.15, 0.08, 1.8, 0.02, 0.02), { pos: [0, 0, -0.4], color: 0xd8dce0, rough: 0.2, metal: 1 }); b.add(new THREE.IcosahedronGeometry(0.34, 1), { pos: [0, 0, 0.8], scale: [0.8, 0.25, 1.2], color: 0xd8dce0, rough: 0.2, metal: 1 }); }, box: [0.24, 0.07, 1.25], e: 0.35, mu: 0.3, m: 0.15, snd: 'clang', light: true },
  candle: { build: (b) => { b.add(F.cyl(0.32, 0.34, 2.2, 7), { color: 0xf0e6cc, rough: 0.6, tone: 0.16 }); }, ...disc(0.34, 2.2), e: 0.2, mu: 0.5, m: 0.3, snd: 'thud', light: true },
  // ---- what things become
  shard: { build: (b) => b.add(F.tbox(0.75, 0.12, 0.55, 0.12, 0.02), { color: 0xf2ece0, rough: 0.35, tone: 0.24, jit: 0.1 }), box: [0.37, 0.06, 0.28], e: 0.3, mu: 0.4, m: 0.1, light: true, small: true },
  glint: { build: (b) => b.add(F.tbox(0.42, 0.06, 0.34, 0.1, 0.01), { color: 0xd4e6f0, rough: 0.08, metal: 0.4, tone: 0.4, jit: 0.1 }), box: [0.2, 0.04, 0.17], e: 0.35, mu: 0.35, m: 0.05, light: true, small: true },
  pulp: { build: (b) => b.add(new THREE.IcosahedronGeometry(0.3, 0), { scale: [1.3, 0.6, 1], color: 0xc42418, rough: 0.35, tone: 0.24, jit: 0.1 }), round: 'ball', r: 0.18, e: 0.05, mu: 0.95, m: 0.05, light: true, small: true },
  chip: { build: (b) => b.add(F.tbox(0.3, 0.18, 1.5, 0.05, 0.04), { color: 0xb0804a, rough: 0.9, tone: 0.24, jit: 0.1 }), box: [0.15, 0.09, 0.75], e: 0.25, mu: 0.6, m: 0.1, light: true, small: true },
  petal: { build: (b) => b.add(F.tbox(0.5, 0.05, 0.4, 0.14, 0.01), { color: 0xd8309a, rough: 0.8, tone: 0.24, jit: 0.1 }), box: [0.25, 0.03, 0.2], e: 0.05, mu: 0.8, m: 0.02, light: true, small: true },
};

/** the points it can touch the ground with, in its own frame (y = its axis) */
function hull(k) {
  if (k.round === 'ball') return null;
  const P = [];
  if (k.round === 'disc') { const n = k.r > 1.2 ? 14 : 10, h = k.h / 2; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a) * k.r, s = Math.sin(a) * k.r; if (k.axis === 'x') P.push([-h, c, s], [h, c, s]); else P.push([c, -h, s], [c, h, s]); } return P; }
  const [x, y, z] = k.box; for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) P.push([a * x, b * y, c * z]); return P;
}
function inertia(k, m) {
  if (k.round === 'ball') { const i = 0.4 * m * k.r * k.r; return [i, i, i]; }
  if (k.round === 'disc') { const ax = 0.6 * m * k.r * k.r, sd = m * (0.3 * k.r * k.r + (k.h * k.h) / 12); return k.axis === 'x' ? [ax, sd, sd] : [sd, ax, sd]; }
  const [x, y, z] = k.box.map((v) => v * 2); return [(m / 12) * (y * y + z * z), (m / 12) * (x * x + z * z), (m / 12) * (x * x + y * y)];
}

class Body {
  constructor() { this.p = V(); this.v = V(); this.w = V(); this.q = new THREE.Quaternion(); this.on = false; }
}

export class Debris {
  constructor(game, scene, max = 120) {
    this.game = game; this.scene = scene; this.pool = {}; this.bodies = []; this.free = []; this.solid = []; this.acc = 0; this.floor = 0;
    for (let i = 0; i < max; i++) this.free.push(new Body());
    this.root = new THREE.Group(); this.root.name = 'debris'; scene.add(this.root); this.sndT = {}; this.time = 0; this.seed = 1;
  }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return (this.seed - 1) / 2147483646; }
  /** a kind's instanced mesh, built the first time it is needed (warm([...]): beforehand, so nothing hitches in the middle of a scene) */
  _pool(name) {
    let P = this.pool[name]; if (P) return P;
    const k = KINDS[name]; if (!k) throw new Error('debris: ' + name);
    const b = new FacetBuilder(); k.build(b); const g = b.build(), n = k.small ? 64 : 24, mesh = new THREE.InstancedMesh(g, VFACET, n);
    mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = !k.small; mesh.receiveShadow = true; mesh.name = 'debris:' + name; mesh.layers.enable(3); mesh.setColorAt(0, _col.set(1, 1, 1)); this.root.add(mesh);
    const m = k.m || 1; P = this.pool[name] = { k, mesh, n, pts: hull(k), inv: inertia(k, m).map((v) => 1 / v), im: 1 / m, R: k.round === 'ball' ? k.r : k.round === 'disc' ? Math.hypot(k.r, k.h / 2) : Math.hypot(...k.box) };
    return P;
  }
  warm(names) { for (const n of names) this._pool(n); return this; }
  boxes(list) { this.solid = list || []; return this; }
  clear(test = null) { for (let i = this.bodies.length - 1; i >= 0; i--) { const b = this.bodies[i]; if (test && !test(b)) continue; b.on = false; this.free.push(b); this.bodies.splice(i, 1); } if (!test) { this.acc = 0; this.seed = 1; } this.draw(); }
  spawn(name, p, v = null, w = null, o = {}) {
    const P = this._pool(name); let b = this.free.pop();
    if (!b) { let j = this.bodies.findIndex((x) => x.P.k.small || x.sleep); if (j < 0) j = 0; b = this.bodies[j]; this.bodies.splice(j, 1); }
    b.P = P; b.name = name; b.on = true; b.p.copy(p); if (v) b.v.copy(v); else b.v.set(0, 0, 0); if (w) b.w.copy(w); else b.w.set(0, 0, 0); if (o.q) b.q.copy(o.q); else b.q.identity();
    b.scale = o.scale ?? 1; b.t = 0; b.still = 0; b.sleep = false; b.threat = !!o.threat; b.o = o; b.hits = 0; b.rest = null; b.tint = o.tint ?? null; b.alive = 1; b.land = null; b.id = o.id ?? null; b.soft = o.soft ?? 1; b.over = o.over ?? null;
    this.bodies.push(b); return b;
  }
  /** thrown from a hand: at `to` T seconds from now (its own middle; it meets whatever is in between) */
  toss(name, from, to, T, o = {}) {
    const v = V().set((to.x - from.x) / T, (to.y - from.y) / T + 0.5 * GRAV * T, (to.z - from.z) / T), r = () => this.rnd() - 0.5, s = o.spin ?? 9;
    return this.spawn(name, from, v, _a.set(r() * s * 2, r() * s, r() * s * 2), o);
  }
  /** it lands hard and is not whole any more */
  _break(b, speed) {
    const [what, n] = b.P.k.breaks, p = b.p, g = this.game;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + this.rnd(), s = 7 + 12 * this.rnd(); this.spawn(what, _a.set(p.x + Math.cos(a) * b.P.R * 0.4, Math.max(this.floor + 0.2, p.y), p.z + Math.sin(a) * b.P.R * 0.4), _b.set(Math.cos(a) * s + b.v.x * 0.35, 6 + 16 * this.rnd(), Math.sin(a) * s + b.v.z * 0.35), _c.set(20 * (this.rnd() - 0.5), 20 * (this.rnd() - 0.5), 20 * (this.rnd() - 0.5)), { scale: (0.7 + 0.7 * this.rnd()) * b.scale }); }
    if (what === 'pulp') g.fx?.chunks(p.x, p.y, p.z, 6, [0.78, 0.08, 0.04], 6, 0.3);
    g.audio?.sfx(what === 'pulp' ? 'splat' : 'clang', 0.7 * this._vol(p)); b.alive = 0;
  }
  _vol(p) { const m = this.game.mouse?.root.position; if (!m) return 0.5; return clamp(1.15 - Math.hypot(p.x - m.x, p.y - m.y, p.z - m.z) / 48, 0, 1); }
  _sound(b, j) {
    const k = b.P.k; if (!k.snd || j < 9) return; const v = clamp((j - 6) / 60, 0.06, 1) * this._vol(b.p); if (v < 0.05) return;
    if (this.time - (this.sndT[k.snd] ?? -9) < 0.075) return; this.sndT[k.snd] = this.time; this.game.audio?.sfx(k.snd, v);
  }
  /** one push at a contact r (from its middle), along n */
  _push(b, r, n, depth, first) {
    const P = b.P, I = P.inv, k = P.k;
    _vc.copy(b.w).cross(r).add(b.v); const vn = _vc.dot(n);
    if (vn < 0) {
      // (its inertia, turned into the world)
      const inv = (a, out) => { out.copy(a).applyQuaternion(_iq); out.set(out.x * I[0], out.y * I[1], out.z * I[2]); return out.applyQuaternion(b.q); };
      const e = vn < -11 ? k.e * b.soft : 0; _a.copy(r).cross(n); inv(_a, _b); const kn = P.im + _b.cross(r).dot(n), j = (-(1 + e) * vn) / kn;
      if (-vn > b.peak) b.peak = -vn;
      b.v.addScaledVector(n, j * P.im); _a.copy(r).cross(n).multiplyScalar(j); inv(_a, _b); b.w.add(_b);
      // grip
      _vc.copy(b.w).cross(r).add(b.v); _t.copy(_vc).addScaledVector(n, -_vc.dot(n)); const vt = _t.length();
      if (vt > 1e-3) { _t.multiplyScalar(-1 / vt); _a.copy(r).cross(_t); inv(_a, _b); const kt = P.im + _b.cross(r).dot(_t), jt = Math.min(k.mu * Math.max(j, 0.02), vt / kt); b.v.addScaledVector(_t, jt * P.im); _a.copy(r).cross(_t).multiplyScalar(jt); inv(_a, _b); b.w.add(_b); }
    }
    if (depth > b.dep) { b.dep = depth; b.dn.copy(n); }
  }
  _contacts(b) {
    const P = b.P, p = b.p, sc = b.scale;
    _iq.copy(b.q).conjugate();
    const test = (r) => {
      const x = p.x + r.x, y = p.y + r.y, z = p.z + r.z;
      if (y < this.floor && !(b.over && b.over(x, z))) { this._push(b, r, _n.set(0, 1, 0), this.floor - y); return; }
      for (const s of this.solid) {
        if (x <= s.x0 || x >= s.x1 || y <= s.y0 || y >= s.y1 || z <= s.z0 || z >= s.z1) continue;
        // out by the nearest face
        const d = [s.y1 - y, x - s.x0, s.x1 - x, z - s.z0, s.z1 - z]; let i = 0; for (let j = 1; j < 5; j++) if (d[j] < d[i]) i = j;
        if (i === 0) _n.set(0, 1, 0); else if (i === 1) _n.set(-1, 0, 0); else if (i === 2) _n.set(1, 0, 0); else if (i === 3) _n.set(0, 0, -1); else _n.set(0, 0, 1);
        this._push(b, r, _n, d[i]); return;
      }
    };
    if (P.pts) { for (const q of P.pts) test(_r.set(q[0] * sc, q[1] * sc, q[2] * sc).applyQuaternion(b.q)); }
    else {
      test(_r.set(0, -P.k.r * sc, 0));
      if (this.solid.length) for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) test(_r.set(x * P.k.r * sc, 0, z * P.k.r * sc));
    }
  }
  _step() {
    this.time += H;
    for (const b of this.bodies) {
      if (b.sleep) continue; b.t += H;
      b.v.y -= GRAV * H; b.p.addScaledVector(b.v, H);
      const w = b.w; _q.set(w.x * H * 0.5, w.y * H * 0.5, w.z * H * 0.5, 0).multiply(b.q); b.q.set(b.q.x + _q.x, b.q.y + _q.y, b.q.z + _q.z, b.q.w + _q.w).normalize();
      b.dep = 0; b.dn || (b.dn = V()); b.peak = 0;
      // (near enough to touch something at all?)
      let near = b.p.y - b.P.R * b.scale < this.floor; if (!near) for (const s of this.solid) { const R = b.P.R * b.scale; if (b.p.x > s.x0 - R && b.p.x < s.x1 + R && b.p.y > s.y0 - R && b.p.y < s.y1 + R && b.p.z > s.z0 - R && b.p.z < s.z1 + R) { near = true; break; } }
      if (near) { this._contacts(b); if (b.dep > 0) { this._contacts(b); b.p.addScaledVector(b.dn, Math.max(0, b.dep - 0.015) * 0.7); } }
      const touch = b.dep > 0;
      if (touch) {
        if (!b.land) { b.land = { t: b.t, v: b.peak }; b.o.onLand?.(b); } else if (b.peak > 14) b.o.onBounce?.(b);
        this._sound(b, b.peak);
        if (b.P.k.breaks && !b.o.whole && b.peak > b.P.k.at) { this._break(b, b.peak); continue; }
        const kr = b.P.k.round === 'ball' ? 0.8 : 1.6; b.w.multiplyScalar(1 - kr * H); b.v.x *= 1 - 0.5 * H; b.v.z *= 1 - 0.5 * H;
      }
      if (b.v.lengthSq() < 2.2 && b.w.lengthSq() < 0.5 && touch) { b.still += H; if (b.still > 0.2) { b.sleep = true; b.v.set(0, 0, 0); b.w.set(0, 0, 0); } } else b.still = 0;
    }
    // among themselves (as balls): enough that nothing lies inside anything else
    const B = this.bodies;
    for (let i = 0; i < B.length; i++) { const a = B[i]; if (a.P.k.small || !a.alive) continue;
      for (let j = i + 1; j < B.length; j++) { const c = B[j]; if (c.P.k.small || !c.alive || (a.sleep && c.sleep)) continue;
        const ra = Math.min(a.P.R, a.P.k.round === 'disc' ? Math.max(a.P.k.h * 0.6, a.P.R * 0.6) : a.P.R * 0.72) * a.scale, rc = Math.min(c.P.R, c.P.k.round === 'disc' ? Math.max(c.P.k.h * 0.6, c.P.R * 0.6) : c.P.R * 0.72) * c.scale, dx = c.p.x - a.p.x, dy = c.p.y - a.p.y, dz = c.p.z - a.p.z, d2 = dx * dx + dy * dy + dz * dz, r = ra + rc; if (d2 >= r * r || d2 < 1e-6) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, nz = dz / d, ia = a.P.im, ic = c.P.im, vn = (c.v.x - a.v.x) * nx + (c.v.y - a.v.y) * ny + (c.v.z - a.v.z) * nz, pen = (r - d) * 0.35 / (ia + ic);
        a.p.x -= nx * pen * ia; a.p.y -= ny * pen * ia; a.p.z -= nz * pen * ia; c.p.x += nx * pen * ic; c.p.y += ny * pen * ic; c.p.z += nz * pen * ic;
        if (vn < 0) { const jn = (-1.3 * vn) / (ia + ic); a.v.x -= nx * jn * ia; a.v.y -= ny * jn * ia; a.v.z -= nz * jn * ia; c.v.x += nx * jn * ic; c.v.y += ny * jn * ic; c.v.z += nz * jn * ic; if (vn < -3) { a.sleep = c.sleep = false; a.still = c.still = 0; } if (vn < -16) this._sound(a, -vn); }
      } }
    for (let i = B.length - 1; i >= 0; i--) if (!B[i].alive) { B[i].on = false; this.free.push(B[i]); B.splice(i, 1); }
  }
  /** what he touches: threats only */
  touch(x, y, z, r) {
    for (const b of this.bodies) { if (!b.threat) continue; const R = (b.P.k.round === 'ball' ? b.P.k.r : b.P.R * 0.8) * b.scale, dx = b.p.x - x, dy = b.p.y - y, dz = b.p.z - z; if (dx * dx + dy * dy + dz * dz < (R + r) * (R + r)) return b; }
    return null;
  }
  /** he runs through them (light things only): off to the side, a little up, spinning. Returns how many */
  sweep(x, z, r, vx, vz, y = 0) {
    let n = 0; const sp = Math.hypot(vx, vz) || 1, fx = vx / sp, fz = vz / sp;
    for (const b of this.bodies) { if (!b.P.k.light || b.threat || b.p.y > y + 2.4) continue; const dx = b.p.x - x, dz = b.p.z - z, R = r + b.P.R * b.scale * 0.7; if (dx * dx + dz * dz > R * R || dx * fx + dz * fz < -0.4) continue;
      const side = dx * -fz + dz * fx >= 0 ? 1 : -1, k = b.P.k.small ? 0.5 : 0.75; b.v.set(vx * k - fz * side * sp * 0.55, 7 + 9 * this.rnd(), vz * k + fx * side * sp * 0.55); b.w.set(fz * 14, 6 * side, -fx * 14); b.sleep = false; b.still = 0; n++; this._sound(b, 24); }
    return n;
  }
  /** a wall of air / a slam: everything within r of (x, z) is thrown outwards */
  blast(x, y, z, r, power = 20, up = 0.7) { for (const b of this.bodies) { const dx = b.p.x - x, dy = b.p.y - y, dz = b.p.z - z, d = Math.hypot(dx, dy, dz); if (d > r) continue; const k = power * (1 - d / r); b.v.x += (dx / (d || 1)) * k; b.v.y += k * up; b.v.z += (dz / (d || 1)) * k; b.w.x += k * 0.4 * (this.rnd() - 0.5); b.w.z += k * 0.4 * (this.rnd() - 0.5); b.sleep = false; b.still = 0; } }
  update(dt) { this.acc = Math.min(this.acc + dt, 0.12); while (this.acc >= H) { this.acc -= H; this._step(); } this.draw(); }
  draw() {
    for (const n in this.pool) this.pool[n].i = 0;
    for (const b of this.bodies) { const P = b.P; if (P.i >= P.n) continue; _m.compose(_p.copy(b.p), b.q, _s.setScalar(b.scale)); P.mesh.setMatrixAt(P.i, _m); P.mesh.setColorAt(P.i, b.tint ? _col.set(b.tint) : _col.setRGB(1, 1, 1)); P.i++; }
    for (const n in this.pool) { const P = this.pool[n]; P.mesh.count = P.i; P.mesh.visible = P.i > 0; if (P.i) { P.mesh.instanceMatrix.needsUpdate = true; if (P.mesh.instanceColor) P.mesh.instanceColor.needsUpdate = true; } }
  }
}

/** SOMETHING TALL THAT GOES OVER about its foot: a shelf, a rack, a stack. It starts slowly and comes down like a tree (its own weight), rocks once and lies / leans at `max`.
 *  o: { len: how high its middle is, max: the angle it comes to rest at, start: how far it has been pushed } - angle(t): where it is t seconds after the push; T: when it lands */
export class Toppling {
  constructor({ len = 10, max = Math.PI / 2, start = 0.06, e = 0.22 } = {}) {
    this.tab = []; let a = start, w = 0.15, t = 0; const k = (0.75 * GRAV) / len; this.T = 0;
    for (let i = 0; i < 900; i++) { this.tab.push(a); w += k * Math.sin(a) * H; a += w * H; t += H; if (a >= max) { if (!this.T) { this.T = t; this.w = w; } a = max; w = -w * e; if (Math.abs(w) < 0.12) break; } }
    this.max = max;
  }
  angle(t) { if (t <= 0) return 0; const f = t / H, i = Math.floor(f); if (i + 1 >= this.tab.length) return this.tab[this.tab.length - 1]; const a = this.tab[i], b = this.tab[i + 1]; return (a + (b - a) * (f - i)) * clamp(t / 0.08); }
}
