// The guests at the tables of the dining hall: people of the cast (public/cast.pack) in clothes of their own, each sat down on their own chair once, doing
// something - leaning in, talking, laughing, lifting a glass, chin on hand, eating, looking round - and baked there to static triangles: no bones, no
// shadows, one material. ONE mesh holds everybody in the far model (about 1,000 triangles a person); ONE more has room for the few who are near the lens
// (the middle model, about 3,300, with eyes and an expression): whoever comes near is written into a free place of it and leaves the far one.
// The principals of the scenes are live people of the game's (src/game/dining.js); their seats are left empty here.
import * as THREE from 'three';
import { Human, HP, hPose } from '../world/human.js';
import { makeFacetMaterial } from '../engine/charmat.js';
import { hash } from './facet.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ------------------------------------------------------------------------------------------------ who
const SKIN = [0xe2b89f, 0xdcab8d, 0xd2a081, 0xc28d6b, 0xe4bfa8];
const HAIR = { black: [0x211a1b, 0x382b2c], dark: [0x2f1f1c, 0x523329], brown: [0x3d2820, 0x5f3e2f], red: [0x6a3322, 0x8a4a30], fair: [0x6e4828, 0x8c6038], grey: [0x86807c, 0x6b6462], white: [0xc9c3bd, 0xa39c98] };
const gown = (dress, ruffle, o = {}) => ({ dress, ruffle, shoe: 0x4a2028, ...o }), suit = (jacket, lapel, trousers, tie, o = {}) => ({ jacket, lapel, trousers, tie, linen: 0xece5da, ...o });
/** b body, h head (names in the pack), k scale, s skin, hair, w what they wear, hide: what they leave at home, does: what they like to do at a table */
const WOMEN = [
  { b: 'lady', h: 'lady', k: 0.99, s: 1, hair: 'dark', w: gown(0x4e2434, 0x683244, { petal: 0xe8dccb }), does: ['chin', 'glass', 'laugh'] },
  { b: 'lady', h: 'waitress', k: 0.97, s: 2, hair: 'black', w: gown(0x7c1c34, 0x8e2442, { petal: 0xb41c30, ribbon: 0xb41c30 }), does: ['laugh', 'talk', 'lean'] },
  { b: 'nonna', h: 'nonna', k: 1, s: 0, w: {}, does: ['listen', 'eat', 'laugh'] },
  { b: 'lady', h: 'ladyHat', k: 1, s: 4, hair: 'red', w: gown(0xd6c2a6, 0xe2d2ba), does: ['glass', 'chin', 'talk'] },
  { b: 'lady', h: 'lady', k: 1.01, s: 4, hair: 'red', w: gown(0x6a3a52, 0x7e4a62, { petal: 0xd88a9a }), does: ['talk', 'lean', 'drink'] },
  { b: 'lady', h: 'waitress', k: 1, s: 0, hair: 'fair', w: gown(0x884654, 0x985664, { petal: 0xe8dccb, ribbon: 0x8a3a4a }), does: ['chin', 'listen', 'glass'] },
  { b: 'nonna', h: 'nonna', k: 0.98, s: 2, hair: 'grey', w: { dress: 0x3e3438, shawl: 0x7e2f40 }, does: ['talk', 'lean', 'eat'] },
  { b: 'lady', h: 'ladyHat', k: 0.98, s: 1, hair: 'dark', w: gown(0x723632, 0x844640, { hat: 0xb4727e, ribbon: 0x6a2c44, petal: 0xeadfd0 }), does: ['laugh', 'glass', 'look'] },
  { b: 'lady', h: 'lady', k: 0.98, s: 3, hair: 'black', w: gown(0x5a2a50, 0x6e3a62, { petal: 0xd8a040 }), does: ['drink', 'laugh', 'chin'] },
];
const VEST = ['apron', 'string', 'bow'];
const MEN = [
  { b: 'gent', h: 'gent', k: 1, s: 1, w: {}, does: ['glass', 'talk', 'laugh'] },
  { b: 'waiterT', h: 'youth', k: 0.99, s: 1, hair: 'brown', w: { vest: 0x5a3448, trousers: 0x443a3a, shirt: 0xe8e1d6 }, hide: VEST, does: ['lean', 'laugh', 'eat'] },
  { b: 'gent', h: 'elder', k: 0.99, s: 0, w: suit(0x3e383c, 0x50484c, 0x3a2e2e, 0xa02434), does: ['listen', 'drink', 'talk'] },
  { b: 'uncle', h: 'uncle', k: 1, s: 1, w: {}, does: ['laugh', 'eat', 'glass'] },
  { b: 'gent', h: 'waiterT', k: 1.01, s: 2, hair: 'black', w: suit(0x573a2e, 0x6a4a3a, 0x3c302e, 0x35523e), does: ['talk', 'glass', 'lean'] },
  { b: 'gent', h: 'manHat', k: 1.01, s: 3, w: suit(0x50444a, 0x625458, 0x42383a, 0xb0803a), does: ['eat', 'lean', 'look'] },
  { b: 'gent', h: 'waiterK', k: 1, s: 4, hair: 'dark', w: suit(0x3a3438, 0x4c4448, 0x382c2c, 0x7a1c30), does: ['lean', 'listen', 'laugh'] },
  { b: 'waiterT', h: 'handB', k: 1, s: 2, hair: 'dark', w: { vest: 0x55502f, trousers: 0x4a3c34, shirt: 0xd9cdb8 }, hide: VEST, does: ['laugh', 'talk', 'eat'] },
  { b: 'uncle', h: 'uncle', k: 0.98, s: 2, w: { vest: 0x4e3c48, trousers: 0x3e3434, shirt: 0xe6ded0, hat: 0x443c40, hair: 0x4a3a34, beard: 0x5a443a, brow: 0x3a2c28 }, does: ['glass', 'listen', 'laugh'] },
  { b: 'gent', h: 'youth', k: 0.98, s: 4, hair: 'fair', w: suit(0x6c564a, 0x7e685a, 0x4c403e, 0x2f4a6a), does: ['chin', 'talk', 'glass'] },
  { b: 'gent', h: 'gent', k: 1.02, s: 2, hair: 'grey', w: suit(0x46403a, 0x565048, 0x3a3029, 0xb08a3a), does: ['listen', 'drink', 'look'] },
  { b: 'gent', h: 'manHat', k: 0.99, s: 1, w: suit(0x6a3038, 0x7c3e46, 0x3e3034, 0x35425a, { hat: 0x34343f, band: 0x7a2434 }), does: ['drink', 'laugh', 'listen'] },
];
const SIT = { gent: [1.22, 1.75], waiterT: [1.22, 1.6], uncle: [1.42, 2.05], lady: [1.12, 1.55], nonna: [1.3, 1.95] };      // from the hip joint down to the seat, and back to the chair's back
function dressed(models, c) {
  const pal = { ...c.w }, H = c.hair && HAIR[c.hair]; if (H) { pal.hair = H[0]; pal.hair2 = H[1]; pal.brow = new THREE.Color(H[0]).multiplyScalar(0.72).getHex(); if (c.hair !== 'white') pal.beard = H[0]; }
  if (c.b === 'waiterT') Object.assign(pal, { collar: pal.shirt }); const h = new Human(models, { body: c.b, head: c.h, scale: c.k, skin: SKIN[c.s], palette: pal, hide: c.hide }); return ready(h);
}
function ready(h) { h.setShadows(false); h.setLod('mid'); h.blinkT = h.dartT = 1e9; h.dart.set(0, 0); h.dartTo.set(0, 0); h.root.updateMatrixWorld(true); h.apply(0.02); return h; }

/** where the mouth, the point of the chin and the (left) cheek are, in the space of the head bone */
function faceOf(h) {
  if (h._mug) return h._mug; const p = h.headPart, l = p.level(1), lip = p.mats.findIndex((m) => m[0] === 'lip'), skin = p.mats.findIndex((m) => m[0] === 'skin'), m = V(); let n = 0, y = 9; const at = (v) => [l.P[v * 3], l.P[v * 3 + 1], l.P[v * 3 + 2]];
  for (let t = 0; t < l.nf; t++) if (l.M[t] === lip) for (let c = 0; c < 3; c++) { const [a, b, d] = at(l.F[t * 3 + c]); m.x += a; m.y += b; m.z = Math.max(m.z, d); n++; } m.x /= n || 1; m.y /= n || 1;
  for (let t = 0; t < l.nf; t++) if (l.M[t] === skin) for (let c = 0; c < 3; c++) { const [a, b, d] = at(l.F[t * 3 + c]); if (Math.abs(a) < 0.3 && d > m.z - 0.75 && b < m.y && b < y) y = b; }
  const c = V(1, m.y + 0.45, m.z - 1.15); for (let t = 0; t < l.nf; t++) if (l.M[t] === skin) for (let q = 0; q < 3; q++) { const [a, b, d] = at(l.F[t * 3 + q]); if (Math.abs(b - c.y) < 0.5 && Math.abs(d - c.z) < 0.6) c.x = Math.max(c.x, Math.abs(a)); }
  return (h._mug = { mouth: m, chin: V(0, y, m.z - 0.45), cheek: c });
}

// ------------------------------------------------------------------------------------------------ sitting down
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _a = V(), _b = V(), _c = V(), DOWN = V(0, -1, 0);
/** somebody (h) at a place s: { x, z, heading, edge: from the middle of the chair to the edge of the table }. Everything below is in the place's own space: x to their left, z to the table */
class Place {
  constructor(h, s, D) { this.h = h; this.s = s; this.k = h.opt.scale; this.sn = Math.sin(s.heading); this.cs = Math.cos(s.heading); this.top = D.TABLE_H + 0.16; this.seat = D.SEAT_TOP; this.e = s.edge; this.stuff = []; }
  w(x, y, z, o = V()) { return o.set(this.s.x + x * this.cs + z * this.sn, y, this.s.z - x * this.sn + z * this.cs); }
  d(x, y, z) { return V(x * this.cs + z * this.sn, y, -x * this.sn + z * this.cs).normalize(); }
  /** back into the place's space */
  l(p) { const x = p.x - this.s.x, z = p.z - this.s.z; return V(x * this.cs - z * this.sn, p.y, x * this.sn + z * this.cs); }
  bone(b) { b.updateWorldMatrix(true, false); return V().setFromMatrixPosition(b.matrixWorld); }
  /** the trunk: lean from the hips, bend of the back, turned, to one side; fwd: how far from the chair's back they sit */
  trunk({ lean = 0, bend = 0, twist = 0, side = 0, fwd = 0, tilt = 0 }) {
    const { h, k } = this, [down, back] = SIT[h.opt.body] || [1.25, 1.7], p = Object.assign(h.pose, hPose()), z = -2.55 + back * k + fwd;
    this.w(0, 0, z, h.root.position); h.root.rotation.y = this.s.heading; Object.assign(p, { lean, bend, twist, side, tilt }); p.y = (this.seat + down * k) / k - h.HIP - h.B.hipL.position.y;
    h.ikOn[0] = h.ikOn[1] = false; for (const q of h.hand) Object.assign(q, { grip: null, index: null, thumb: null, spread: 0, turn: null, wrist: 0 }); h.apply(0.02); h.root.updateMatrixWorld(true); this.hipZ = z; return this;
  }
  /** the head turns to a point of the room; the eyes go the rest of the way. down, roll: added */
  look(at, { down = 0, roll = 0, most = 1.05 } = {}) {
    const { h } = this, p = h.pose, H = this.bone(h.B.head); H.y += 1.6 * this.k; _a.copy(at).sub(H).normalize().applyQuaternion(h.B.chest.getWorldQuaternion(_q).invert());
    const yaw = Math.atan2(_a.x, _a.z), pit = -Math.asin(clamp(_a.y, -1, 1)); p.headY = clamp(yaw * 0.86, -most, most); p.headP = clamp(pit * 0.8 + down, -0.55, 0.62); p.headR = roll; p.lookX = clamp((yaw - p.headY) * 1.4, -0.75, 0.75); p.lookY = clamp((p.headP - down - pit) * 1.2, -0.6, 0.6); return this;
  }
  /** the face, and everything so far onto the bones */
  mood(what) { this.h.moods.length = 0; this.h.face = {}; this.h.feel(typeof what === 'string' ? { [what]: 1 } : what, 1, 0); this.h.t = this.s.x * 0.37; this.h.apply(0.02); this.h.root.updateMatrixWorld(true); return this; }
  /** a hand: the middle of the palm at p, the fingers along f, the palm facing n, the elbow towards pole; grip: [fingers, index, thumb, spread] */
  hand(side, p, f, n, pole, grip = [0.12, 0.08, 0.15, 0.1]) {
    const { h } = this, i = side > 0 ? 0 : 1, a = h.j.arms[i], hs = h.opt.handScale * this.k, P = this.w(...p), F = this.d(...f), N = this.d(...n); N.addScaledVector(F, -N.dot(F)).normalize();
    const wrist = P.clone().addScaledVector(F, -1.6 * hs).addScaledVector(N, -0.5 * hs), T = wrist.clone().addScaledVector(F, 1.6 * hs), pl = this.w(...pole);
    for (let q = 0; q < 6; q++) { h.reach(side, T, pl); T.add(wrist).sub(this.bone(a.hand)); }
    _a.copy(F).negate(); _b.crossVectors(_a, N); _m.makeBasis(_b, _a, N); _q.setFromRotationMatrix(_m); a.hand.quaternion.copy(a.hand.parent.getWorldQuaternion(_q2).invert().multiply(_q));
    h.fingersTo(i, ...grip); return this;
  }
  /** flat on the table: x to their left, in: from the edge inwards, dir: the fingers' angle (0 straight ahead, + to their left) */
  rest(side, x, inn, dir, lift = 0, grip) { return this.hand(side, [x, this.top + lift + 0.06, this.e + inn], [Math.sin(dir), 0, Math.cos(dir)], [0, -1, 0], [side * 5.5, this.top - 1.5, this.e - 3], grip); }
  /** feet: under the table, or crossed under the chair */
  legs(tuck, r) {
    const { h, k } = this, L = h.j.legs, an = (h.HIP + h.B.hipL.position.y - L[0].knee.position.length() - L[0].ankle.position.length()) * k, w = /lady|nonna/.test(h.opt.body) ? 0.62 : 1.0;
    for (const s of [1, -1]) {
      if (tuck) h.step(s, this.w(s * (0.35 + 0.2 * w) * k, an + 0.95 * k, -0.2 + s * 0.35), this.w(s * 1.7 * w, 12, 9), this.d(s * 0.12, -0.62, 0.78), this.d(0, 0.78, 0.62));
      else h.step(s, this.w(s * (0.75 + 0.75 * w) * k, an, this.hipZ + (4.7 + 0.5 * s * (r - 0.5)) * k), this.w(s * (1.6 * w + 0.2), 14, 9), this.d(s * 0.2, 0, 1), this.d(0, 1, 0));
    }
    return this;
  }
  /** something in a hand (or anywhere): kind, where, which way is up */
  prop(kind, at, up, fw = null) { this.stuff.push([kind, at.isVector3 ? at : this.w(...at), up.isVector3 ? up : this.d(...up), fw && this.d(...fw)]); return this; }
}

/** what they are doing. p: the place; to: the point they look at; r: 0..1, theirs; m: which hand they favour (-1 the right one) */
const ACTS = {
  lean(p, to, r) { p.trunk({ lean: 0.12, bend: 0.32, twist: 0.10 * (r - 0.5), fwd: 0.7 }).look(to, { roll: 0.10 * (r - 0.5) }).mood(r < 0.5 ? { smile: 0.8, talk: 0.2 } : { curious: 0.7, smile: 0.4 }); p.rest(1, 1.75, 1.35, -0.85).rest(-1, -1.65, 1.5, 0.8); },
  listen(p, to, r) { p.trunk({ lean: 0.10, bend: 0.26, fwd: 0.5 }).look(to, { roll: 0.16 * (r < 0.5 ? 1 : -1) }).mood({ smile: 0.6 + 0.4 * r, curious: 0.25 }); p.rest(1, -0.75, 1.15, -1.42).rest(-1, 1.1, 0.95, 1.40, 0.95); },
  talk(p, to, r, m) {
    p.trunk({ lean: 0.03, bend: 0.12, twist: m * 0.14 }).look(to, { roll: 0.06 * m }).mood({ talk: 1, smile: 0.35, browUp: 0.3 }); p.h.face = { open: 0.42, ee: 0.3 * r, browUp: 0.5 * r }; p.h.apply(0.02);
    p.rest(-m, -m * 2.1, 1.0, m * 0.45); if (r < 0.5) p.hand(m, [m * 3.1, p.top + 3.2, p.e - 0.2], [m * 0.35, 0.62, 0.7], [-m * 0.35, 0.65, -0.55], [m * 6, p.top, -1.5], [0.06, 0, 0, 0.7]); else p.hand(m, [m * 2.3, p.top + 3.6, p.e + 0.4], [-m * 0.1, 0.55, 0.83], [-m * 0.9, 0.1, -0.1], [m * 6, p.top - 1, -1], [0.55, 0.02, 0.35, 0]);
  },
  laugh(p, to, r, m) { p.trunk({ lean: -0.07, bend: -0.05, side: 0.05 * m, tilt: 0 }).look(to, { down: -0.24, roll: 0.12 * m }).mood('laugh'); p.rest(-m, -m * 2.2, 0.75, m * 0.35, 0, [0.2, 0.15, 0.2, 0.2]); p.hand(m, [m * 1.5, p.top + 3.0, 1.75], [-m * 0.62, 0.62, -0.1], [-m * 0.35, -0.1, -0.95], [m * 6, p.top - 1.5, 0.4], [0.18, 0.1, 0.1, 0.35]); },
  glass(p, to, r, m) {
    p.trunk({ lean: 0.02, bend: 0.10, twist: -m * 0.08 }).look(to).mood({ smile: 0.9, delight: 0.25 * r }); p.rest(-m, -m * 1.9, 1.2, m * 0.7);
    const q = [m * (1.7 + 0.5 * r), p.top + 2.6 + 1.0 * r, p.e + 0.7]; p.hand(m, q, [-m * 0.1, 0.12, 1], [-m, 0, 0], [m * 5.5, p.top - 1.2, -1], [0.62, 0.55, 0.75, 0]).prop('wine', [q[0] - m * 0.30, q[1], q[2] + 0.12], [-m * 0.05, 1, 0.10]);
  },
  drink(p, to, r, m) {
    p.trunk({ lean: -0.02, bend: 0.06 }).look(to, { down: -0.18, most: 0.5 }).mood({ sleepy: 0.55, press: 0 }); p.h.face = { oo: 0.4, open: 0.12 }; p.h.apply(0.02); p.h.root.updateMatrixWorld(true);
    const lip = p.l(faceOf(p.h).mouth.clone().add(V(0, -0.05, 0.12)).applyMatrix4(p.h.B.head.matrixWorld)), dir = p.l(_c.set(0, 0, 1).transformDirection(p.h.B.head.matrixWorld).add(V(p.s.x, 0, p.s.z))), U = V(-dir.x * 0.62, 0.78, -dir.z * 0.62).normalize(), g = lip.clone().addScaledVector(U, -2.35);
    p.rest(-m, -m * 2.0, 1.0, m * 0.5); p.hand(m, [g.x + m * 0.30, g.y, g.z - 0.1], [-m * 0.35, 0.3, 0.88], [-m, 0.05, 0.1], [m * 5.5, p.top - 0.5, -0.5], [0.62, 0.55, 0.75, 0]).prop('wine', [g.x, g.y, g.z], [U.x, U.y, U.z]);
  },
  chin(p, to, r, m) {
    // the elbow on the table, the chin in the hand: find how far to lean for both to be true
    const k = p.k, h = p.h, f = faceOf(h), i = m > 0 ? 0 : 1; let best = [1e9];
    for (let q = 0; q < 12; q++) {
      const c = q / 11; p.trunk({ lean: 0.02 + 0.24 * c, bend: 0.10 + 0.40 * c, fwd: 0.4 + 0.5 * c }).look(to, { roll: 0.13 * m, down: 0.02, most: 0.6 }); h.apply(0.02); const C = p.l(p.h.B.head.updateWorldMatrix(true, false) || f.chin.clone().applyMatrix4(h.B.head.matrixWorld)), Sh = p.l(p.bone(h.j.arms[i].sh));
      for (let z = 0.3; z < 2.6; z += 0.15) for (const x of [0.9, 1.3, 1.7]) { const E = V(m * x, p.top + 0.45 * k, p.e + z), a = Sh.distanceTo(E) - h.UP * k, b = C.distanceTo(E) - (h.FORE + 1.05) * k, v = a * a + b * b + 0.01 * z; if (v < best[0]) best = [v, c, E.clone()]; }
    }
    const [, c, E] = best; p.trunk({ lean: 0.02 + 0.24 * c, bend: 0.10 + 0.40 * c, fwd: 0.4 + 0.5 * c }).look(to, { roll: 0.13 * m, down: 0.02, most: 0.6 }).mood({ smile: 0.7, delight: 0.3 * r }); const C = p.l(f.chin.clone().applyMatrix4(h.B.head.matrixWorld));
    p.rest(-m, -m * 0.2, 1.0, m * 1.25); const u = C.clone().sub(E).normalize(); p.hand(m, [C.x + m * 0.12, C.y - 0.30 * k, C.z - 0.05], [u.x - m * 0.42, u.y, u.z - 0.12], [-m * 0.12, 0.35, -0.75], [E.x + m * 0.6, E.y - 2, E.z + 0.4], [0.72, 0.62, 0.3, 0]);
  },
  eat(p, to, r, m) {
    const plate = p.w(0, p.top, p.e + 2.3); p.trunk({ lean: 0.10, bend: 0.26, fwd: 0.5 }).look(r < 0.6 ? plate : to, { down: r < 0.6 ? -0.12 : 0 }).mood({ chew: 1, smile: 0.25 }); p.rest(-m, -m * 2.35, 1.3, m * 0.35); const q = [m * 1.35, p.top + 1.35, p.e + 1.25];
    p.hand(m, q, [-m * 0.55, -0.35, 0.75], [-m * 0.45, -0.85, -0.1], [m * 5.5, p.top - 0.2, -0.8], [0.62, 0.3, 0.6, 0]).prop('fork', [q[0] - m * 0.25, q[1] - 0.12, q[2] + 0.35], [m * 0.62, 0.62, -0.48]);
  },
  look(p, to, r, m) { p.trunk({ lean: 0.02, bend: 0.12, twist: 0.34 * (p.turn || m), side: 0.05 }).look(to).mood({ curious: 0.9, smile: 0.2 }); p.rest(1, 2.0, 0.7, -0.5).rest(-1, -2.1, 0.7, 0.5); },
};
/** in the last part of the hall it has been seen. to: where it runs, on the floor */
const ALARM = {
  // away from it as far as the chair allows, the open hands between them
  recoil(p, to, r, m) {
    p.trunk({ lean: -0.10, bend: -0.04, twist: 0.22 * p.turn, side: -0.05 * p.turn }).look(to, { down: -0.06, roll: -0.08 * p.turn, most: 1.2 }).mood(r < 0.5 ? { fear: 1 } : { scream: 0.9 });
    for (const s of [1, -1]) { const u = s === m ? 0.7 : -0.2; p.hand(s, [s * (2.9 + 0.3 * r), p.top + 5.2 + u, 1.9 + 0.5 * r], [s * 0.20, 0.93, 0.18], [-s * 0.18, -0.12, 1], [s * 6.5, p.top - 1, -1.5], [0.02, 0, 0, 0.95]); }
  },
  // both hands to the cheeks
  cheeks(p, to, r, m) {
    p.trunk({ lean: -0.06, bend: 0.04, twist: 0.16 * p.turn }).look(to, { down: -0.04, roll: 0.10 * m, most: 1.15 }).mood(r < 0.6 ? 'scream' : 'fear'); const f = faceOf(p.h), B = p.h.B.head.matrixWorld;
    for (const s of [1, -1]) { const c = p.l(V(s * (f.cheek.x + 0.12), f.cheek.y, f.cheek.z).applyMatrix4(B)), up = p.l(V(s * 0.05, 1, -0.45).transformDirection(B).add(V(p.s.x, 0, p.s.z))), inn = p.l(V(-s, 0.05, -0.25).transformDirection(B).add(V(p.s.x, 0, p.s.z))); p.hand(s, [c.x, c.y, c.z], [up.x, up.y, up.z], [inn.x, inn.y, inn.z], [s * 2.6, p.top + 0.5, 9], [0.10, 0.06, 0.10, 0.45]); }
  },
  // half out of the chair, the hands on the table: where is it?
  peer(p, to, r, m) { p.trunk({ lean: 0.16, bend: 0.30, twist: 0.30 * p.turn, side: -0.10 * p.turn, fwd: 1.0 }).look(to, { down: 0.02, roll: 0.10 * p.turn, most: 1.2 }).mood(r < 0.5 ? { surprise: 0.9 } : { curious: 0.8, wide: 0.6, surprise: 0.3 }); p.rest(1, 2.5, 0.8, -0.35, 0, [0.02, 0, 0, 0.6]).rest(-1, -2.5, 0.8, 0.35, 0, [0.02, 0, 0, 0.6]); },
  // there it goes!
  point(p, to, r) {
    const m = p.turn, k = p.k, i = m > 0 ? 0 : 1; p.trunk({ lean: 0.05, bend: 0.12, twist: 0.30 * m, side: 0.04 * m, fwd: 0.4 }).look(to, { most: 1.2 }).mood(r < 0.6 ? 'rage' : { surprise: 1 }); p.rest(-m, -m * 2.0, 0.9, m * 0.4, 0, [0.05, 0, 0.1, 0.5]);
    const S = p.l(p.bone(p.h.j.arms[i].sh)), a = p.l(to), yaw = clamp(Math.atan2(a.x - S.x, a.z - S.z) * m, 0.15, 1.75) * m, F = [Math.sin(yaw) * 0.98, 0.02, Math.cos(yaw) * 0.98], L = (p.h.UP + p.h.FORE + 1.35) * k; p.hand(m, [S.x + F[0] * L, S.y + F[1] * L, S.z + F[2] * L], F, [-m * F[2] * 0.4, -0.9, m * F[0] * 0.4], [S.x + m * 3, p.top - 3, S.z - 2], [0.9, 0, 0.75, 0]);
  },
};
const AFRAID = [['cheeks', 'recoil', 'cheeks', 'peer'], ['point', 'peer', 'recoil', 'peer', 'point']];

// ------------------------------------------------------------------------------------------------ small things in their hands: rings round an axis -> triangles with a colour
const lathe = (rows, n) => { const P = [], F = []; for (const [y, r] of rows) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; P.push(Math.sin(a) * r, y, Math.cos(a) * r); } for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; if (rows[j][1] > 0) F.push([a, b, b + n, j]); if (rows[j + 1][1] > 0) F.push([a, b + n, a + n, j]); } return { P, F }; };
const GLASS = [0xc9d2d8, 0.12, 13], WINE = [0x6a1020, 0.12, 13], STEEL = [0xc4bdb2, 0.28, 0], GREEN = [0x23462c, 0.14, 13], PAPER = [0xe8e0cf, 0.85, 0];
const THINGS = {
  wine: [(n) => lathe([[-1.62, 0], [-1.58, 0.62], [-1.5, 0.08], [-0.05, 0.08], [0.28, 0.48], [0.8, 0.66], [0.82, 0], [0.8, 0.66], [1.55, 0.56], [0.86, 0.60]], n), (j) => (j === 4 || j === 5 || j === 6 ? WINE : GLASS)],
  fork: [() => lathe([[1.5, 0], [1.45, 0.11], [-0.6, 0.06], [-0.9, 0.22], [-1.7, 0.18], [-1.72, 0]], 4), () => STEEL],
  bottle: [(n) => lathe([[-1.9, 0], [-1.88, 0.62], [0.3, 0.64], [0.95, 0.24], [1.9, 0.22], [1.95, 0]], n), (j) => (j === 1 ? GREEN : j === 3 ? [0x7a1c2c, 0.5, 0] : GREEN)],
  pad: [() => ({ P: [-0.55, 0, -0.75, 0.55, 0, -0.75, 0.55, 0, 0.75, -0.55, 0, 0.75, -0.55, 0.12, -0.75, 0.55, 0.12, -0.75, 0.55, 0.12, 0.75, -0.55, 0.12, 0.75], F: [[0, 1, 2, 0], [0, 2, 3, 0], [4, 6, 5, 0], [4, 7, 6, 0], [0, 4, 5, 0], [0, 5, 1, 0], [1, 5, 6, 0], [1, 6, 2, 0], [2, 6, 7, 0], [2, 7, 3, 0], [3, 7, 4, 0], [3, 4, 0, 0]] }), () => PAPER],
};

// ------------------------------------------------------------------------------------------------ from bones to triangles
const FIELDS = [['position', Float32Array, 3, false], ['normal', Int8Array, 4, true], ['color', Uint16Array, 4, true], ['aPbr', Uint8Array, 4, true], ['aMisc', Uint8Array, 4, true], ['aFacet', Uint8Array, 1, true]];
/** loose triangles in arrays of a fixed size: what a mesh needs, packed small */
class Soup {
  constructor(n) { this.n = 0; this.max = n; this.a = FIELDS.map(([, T, k]) => new T(n * k)); }
  grow(n) { if (this.n + n <= this.max) return; this.max = Math.ceil((this.n + n) * 1.4); this.a = this.a.map((o, i) => { const q = new FIELDS[i][1](this.max * FIELDS[i][2]); q.set(o.subarray(0, this.n * FIELDS[i][2])); return q; }); }
  /** one corner */
  put(x, y, z, a, b, c, r, g, u, rough, metal, ao, kind, hair, skin, tone) {
    const [P, N, C, R, M, T] = this.a, i = this.n++, j = i * 4; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; N[j] = a * 127; N[j + 1] = b * 127; N[j + 2] = c * 127; C[j] = r; C[j + 1] = g; C[j + 2] = u; C[j + 3] = 65535; R[j] = rough; R[j + 1] = metal; M[j] = ao; M[j + 1] = kind; M[j + 2] = hair; M[j + 3] = skin; T[i] = tone;
  }
  geometry(dynamic) { const g = new THREE.BufferGeometry(); FIELDS.forEach(([name, , k, norm], i) => { const a = new THREE.BufferAttribute(this.a[i].length === this.n * k ? this.a[i] : this.a[i].slice(0, (dynamic ? this.max : this.n) * k), k, norm); if (dynamic) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); }); g.boundingSphere = new THREE.Sphere(V(20, 12, 430), 400); return g; }
}
const _col = new THREE.Color(), lin = new Map(), linear = (hex) => { let c = lin.get(hex); if (!c) { _col.set(hex); lin.set(hex, c = [_col.r * 65535, _col.g * 65535, _col.b * 65535]); } return c; };

/** the shared vertices of somebody's level k where they are now: per part (body, head) positions and normals in the room */
function posed(h, k) {
  const L = h._build(k), sk = h.skeleton, M = sk.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, sk.boneInverses[i]).elements), m = new Float32Array(12);
  return L.parts.map(([part, l], which) => {
    const src = which && L.head.cur ? L.head.cur : l.P, off = which ? h.headAt : [0, 0, 0], map = part.bones.map((q) => h.index[q[0]] ?? 0), P = new Float32Array(l.nv * 3), N = new Int8Array(l.nv * 3);
    for (let v = 0; v < l.nv; v++) {
      m.fill(0); let sum = 0; for (let c = 0; c < 4; c++) { const w = l.W[v * 4 + c]; if (!w) continue; sum += w; const e = M[map[l.I[v * 4 + c]]]; for (let q = 0; q < 4; q++) { m[q * 3] += e[q * 4] * w; m[q * 3 + 1] += e[q * 4 + 1] * w; m[q * 3 + 2] += e[q * 4 + 2] * w; } }
      const s = 1 / (sum || 1), x = src[v * 3] + off[0], y = src[v * 3 + 1] + off[1], z = src[v * 3 + 2] + off[2], a = l.N[v * 3], b = l.N[v * 3 + 1], c = l.N[v * 3 + 2];
      for (let q = 0; q < 3; q++) P[v * 3 + q] = (m[q] * x + m[3 + q] * y + m[6 + q] * z + m[9 + q]) * s;
      const nx = m[0] * a + m[3] * b + m[6] * c, ny = m[1] * a + m[4] * b + m[7] * c, nz = m[2] * a + m[5] * b + m[8] * c, n = 127 / (Math.hypot(nx, ny, nz) || 1); N[v * 3] = nx * n; N[v * 3 + 1] = ny * n; N[v * 3 + 2] = nz * n;
    }
    return { P, N, F: l.F, nf: l.nf };
  });
}
/** a skirt that hangs over the front and over the side of the seat hides the corner between them as well: where the cushion's corner would come through, the cloth is moved out
 *  and what hangs near goes along (s: the seat; the measures are those of the chair in the kit) */
function drape(parts, s) {
  const { P, F, nf } = parts[0], sn = Math.sin(s.heading), cs = Math.cos(s.heading), T = [], q = new Float32Array(9), OUT = 5;
  for (let t = 0; t < nf; t++) {
    let lo = 1e9, hi = -1e9, far = 1e9;
    for (let c = 0; c < 3; c++) { const v = F[t * 3 + c] * 3, x = P[v] - s.x, z = P[v + 2] - s.z; lo = Math.min(lo, P[v + 1]); hi = Math.max(hi, P[v + 1]); far = Math.min(far, Math.hypot(Math.abs(x * cs - z * sn) - 3.1, x * sn + z * cs - 3)); }
    if (lo < 6.5 && hi > 4.5 && far < 4) T.push(t);
  }
  /** from outside along (-nx, -nz) to the place (x, z) at height y: how far inside of it the first cloth lies, and where that is */
  const cloth = (x, z, nx, nz, y) => {
    let best = null, near = OUT + 1.8; const ox = x + nx * OUT, oz = z + nz * OUT;
    for (const t of T) {
      for (let c = 0; c < 3; c++) { const v = F[t * 3 + c] * 3, a = P[v] - s.x, b = P[v + 2] - s.z, u = a * cs - b * sn - ox, w = a * sn + b * cs - oz; q[c * 3] = -u * nz + w * nx; q[c * 3 + 1] = P[v + 1] - y; q[c * 3 + 2] = -(u * nx + w * nz); }
      const e0 = q[3] * q[7] - q[6] * q[4], e1 = q[6] * q[1] - q[0] * q[7], e2 = q[0] * q[4] - q[3] * q[1], e = e0 + e1 + e2; if (Math.abs(e) < 1e-6 || e0 * e < 0 || e1 * e < 0 || e2 * e < 0) continue;
      const d = (e0 * q[2] + e1 * q[5] + e2 * q[8]) / e; if (d > 0 && d < near) { near = d; best = [d - OUT, t, e0 / e, e1 / e, e2 / e]; }
    }
    return best;
  };
  for (const g of [1, -1]) for (let k = 0; k < 6; k++) {
    let worst = null; const nx = g * 0.72, nz = 0.69;
    for (const y of [4.6, 5.2, 5.8, 6.3, 6.7]) { const on = (c) => c && c[0] < 0.05; if (!(on(cloth(g * 2.5, 3.0, 0, 1, y)) || on(cloth(g * 1.8, 3.0, 0, 1, y))) || !(on(cloth(g * 3.08, 2.4, g, 0, y)) || on(cloth(g * 3.08, 1.6, g, 0, y)))) continue; const c = cloth(g * 3.1, 3.02, nx, nz, y); if (c && c[0] > -0.1 && (!worst || c[0] > worst[0])) worst = c; }
    if (!worst) break;
    const w = (v) => { const x = P[v] - s.x, z = P[v + 2] - s.z, d = Math.hypot(x * cs - z * sn - g * 3.1, x * sn + z * cs - 3.02) / 1.6; return 1 / (1 + d * d) ** 2; }, [d, t, ...b] = worst, m = Math.min(1.6, (d + 0.14) / Math.max(0.12, b.reduce((a, x, c) => a + x * w(F[t * 3 + c] * 3), 0))), X = (nx * cs + nz * sn) * m, Z = (nz * cs - nx * sn) * m;
    for (let v = 0; v < P.length; v += 3) if (P[v + 1] < 8.5) { const a = w(v) * Math.min(1, (8.5 - P[v + 1]) / 1.6); P[v] += X * a; P[v + 2] += Z * a; }
  }
  return parts;
}
/** ... and written out as triangles, without those that nobody can see (gone: (x, y, z) -> hidden there) */
function write(out, parts, geo, gone) {
  const A = geo.attributes, C = A.color.array, R = A.aPbr.array, M = A.aMisc.array, T = A.aFacet.array; let from = 0;
  for (const { P, N, F, nf } of parts) {
    out.grow(nf * 3); const [oP, oN, oC, oR, oM, oT] = out.a;
    for (let t = 0; t < nf; t++) {
      if (gone) { let all = true; for (let c = 0; c < 3 && all; c++) { const v = F[t * 3 + c] * 3; all = gone(P[v], P[v + 1], P[v + 2]); } if (all) continue; }
      for (let c = 0; c < 3; c++) { const v = F[t * 3 + c] * 3, i = out.n++, j = i * 4, s = (from + t * 3 + c) * 4; for (let q = 0; q < 3; q++) { oP[i * 3 + q] = P[v + q]; oN[j + q] = N[v + q]; oC[j + q] = C[s + q]; } oC[j + 3] = 65535; for (let q = 0; q < 4; q++) { oR[j + q] = R[s + q]; oM[j + q] = M[s + q]; } oT[i] = T[from + t * 3 + c]; }
    }
    from += nf * 3;
  }
}
/** a thing: [kind, at, up] */
function thing(out, [kind, at, up, fw], sides) {
  const [make, look] = THINGS[kind], { P, F } = make(sides), q = new THREE.Quaternion().setFromUnitVectors(_a.set(0, 1, 0), up); if (fw) { const x = V().crossVectors(up, fw).normalize(), z = V().crossVectors(x, up); q.setFromRotationMatrix(_m.makeBasis(x, up, z)); }
  const at_ = (i) => V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyQuaternion(q).add(at); out.grow(F.length * 3);
  for (const [a, b, c, j] of F) { const A = at_(a), B = at_(b), C = at_(c), n = V().subVectors(B, A).cross(V().subVectors(C, A)).normalize(), [hex, rough, k] = look(j), l = linear(hex); for (const p of [A, B, C]) out.put(p.x, p.y, p.z, n.x, n.y, n.z, l[0], l[1], l[2], rough * 255, k === 0 && rough < 0.4 ? 200 : 0, 255, k, 0, 0, 128); }
}
/** the eyes of the near model: a white cap, the iris with its dark rim, the pupil, a spark of light - looking where the person looks */
const RINGS = [[0, 0], [0.30, 0], [0.31, 1], [0.52, 1], [0.70, 2], [0.72, 3], [1.15, 3], [1.75, 4]], SEG = 10;
function eyes(out, h) {
  const m = h.B.head.matrixWorld, iris = _col.set(h.opt.iris ?? h.headPart.meta.iris?.iris ?? 0x3a2416), I = [iris.r, iris.g, iris.b], tone = [[0.010, 0.007, 0.006], I.map((x) => Math.min(1, x * 2.1 + 0.02)), I.map((x) => x * 0.35), [0.86, 0.80, 0.74], [0.50, 0.36, 0.33]], sc = new THREE.Vector3().setFromMatrixScale(m).x;
  h.headPart.meta.eyes.forEach((e, k) => {
    const s = k ? -1 : 1, yaw = clamp(h.pose.lookX, -0.8, 0.8) * 0.6 - s * 0.1, pit = clamp(h.pose.lookY, -0.8, 0.8) * 0.5, up = V(0, 1, 0), f = V(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)).applyAxisAngle(up, e.yaw || 0), x = V().crossVectors(up, f).normalize(), y = V().crossVectors(f, x), c0 = V().fromArray(e.pos).applyMatrix4(m);
    const at = (th, a) => { const n = V().addScaledVector(f, Math.cos(th)).addScaledVector(x, Math.sin(th) * Math.cos(a)).addScaledVector(y, Math.sin(th) * Math.sin(a)); return [n, n.clone().transformDirection(m)]; };
    const put = ([n, w], c, lift = 1) => { const g = clamp(1.25 - 0.55 * Math.max(0, n.y - 0.05) * 1.6, 0.5, 1) * lift; out.put(c0.x + w.x * e.r * sc, c0.y + w.y * e.r * sc, c0.z + w.z * e.r * sc, w.x, w.y, w.z, c[0] * g * 65535, c[1] * g * 65535, c[2] * g * 65535, 46, 0, 255, 13, 0, 0, 128); };
    out.grow((RINGS.length * SEG * 2 + 4) * 3);
    for (let r = 0; r < RINGS.length - 1; r++) { const [t0, a] = RINGS[r], [t1, b] = RINGS[r + 1]; if (t1 - t0 < 0.05) continue; for (let i = 0; i < SEG; i++) { const u = (i / SEG) * Math.PI * 2, w = ((i + 1) / SEG) * Math.PI * 2, A = at(t0, u), B = at(t1, u), C = at(t1, w), D = at(t0, w); put(A, tone[a]); put(B, tone[b]); put(C, tone[b]); if (t0 > 0) { put(A, tone[a]); put(C, tone[b]); put(D, tone[a]); } } }
    const q = [[-0.20, 0.44], [-0.44, 0.40], [-0.40, 0.18], [-0.18, 0.22]].map(([a, b]) => { const n = V().copy(f).addScaledVector(x, a).addScaledVector(y, b).normalize(); return [n, n.clone().transformDirection(m)]; }), er = e.r; for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) for (const g of [a, b, c]) { const [, w] = q[g], R = er * sc * 1.025; out.put(c0.x + w.x * R, c0.y + w.y * R, c0.z + w.z * R, w.x, w.y, w.z, 65535, 63000, 58000, 60, 0, 255, 15, 0, 0, 128); }
  });
}

/**
 * buildDiners(game, anchors, { DINE, root, clocheTray, band, nb }) -> { group, principals, update(dt, time, cam, inView), reset(), setLodTier(t), holdWaiter(o), stats }
 * anchors.tables[].seats[]: { id, x, z, heading, seatY, who } (who: 'd' a diner, '' empty, or a principal's name: those are the game's)
 */
export function buildDiners(game, anchors, { DINE, root }) {
  const t0 = performance.now(), models = game.app.models, group = new THREE.Group(); group.name = 'd2people'; root.add(group);
  const made = new Map(), get = (list, i) => { const c = list[i]; if (!made.has(c)) made.set(c, dressed(models, c)); return [made.get(c), c]; };
  const far = new Soup(200000), persons = [];
  /** somebody, posed: the far model into the far mesh; the near one kept as points until they come near */
  const put = (h, stuff, gone, seat) => {
    const skin = (k) => (seat ? drape(posed(h, k), seat) : posed(h, k));
    h.root.updateMatrixWorld(true); const f0 = far.n; write(far, skin(2), h.levels[2].mesh.geometry, gone); for (const q of stuff) thing(far, q, 4);
    const eye = new Soup(300); eyes(eye, h); for (const q of stuff) thing(eye, q, 7);
    persons.push({ x: h.root.position.x, z: h.root.position.z, f0, fn: far.n - f0, near: skin(1), geo: h._build(1).mesh.geometry, extra: eye, gone, st: 0, slot: -1, d: 0 });
  };
  // ---- who sits where: men and women by turns, everybody as far as possible from their double; one at each table has the word, the others look at them
  let iw = 0, im = 0, crowd = 0; const taken = anchors.tables.flatMap((t) => t.seats.filter((s) => s.actor)), free = (s) => { if (taken.some((o) => Math.hypot(o.x - s.x, o.z - s.z) < 5.6)) return false; taken.push(s); return true; };      // (two chairs back to back that stand into each other: only one of them is sat on)
  // (past the long table, on the way to the front door, everybody has seen it: the uproar)
  const way = (anchors.route || []).filter((q) => q.z > 484), wild = (s) => way.length > 1 && s.z > 484, run = (s) => { let d = 1e9; const o = V(); for (let i = 1; i < way.length; i++) { const a = way[i - 1], b = way[i], u = clamp(((s.x - a.x) * (b.x - a.x) + (s.z - a.z) * (b.z - a.z)) / ((b.x - a.x) ** 2 + (b.z - a.z) ** 2 || 1)), x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u, q = Math.hypot(s.x - x, s.z - z); if (q < d) { d = q; o.set(x, 1, z); } } return o; };
  for (const t of anchors.tables) {
    const seats = t.seats.filter((s) => s.who === 'd' && !s.actor && free(s)), first = hash(t.x, t.z) < 0.5, word = Math.floor(hash(t.z, t.x) * seats.length);
    const gone = t.long ? null : (x, y, z) => y < 10.5 && Math.hypot(x - t.x, z - t.z) < 6.7 + 0.06 * (10.5 - y);      // (under a table with a cloth to the floor)
    // (v30: and where the lens is in the baby's eyes, L.10 and L.11, for the same reason)
    // (the last chair of the long table, where the lens leaves from under it, is a man's: a skirt's lap would hang right before the lens)
    seats.forEach((s, i) => {
      const [h, c] = s.id === 'L.16' ? get(MEN, 2) : s.id === 'L.10' ? get(MEN, 0) : s.id === 'L.11' ? get(MEN, 1) : (i % 2 === 0) === first ? get(WOMEN, iw++ % WOMEN.length) : get(MEN, im++ % MEN.length), r = hash(s.x * 1.7, s.z * 0.9), r2 = hash(s.z * 2.3, s.x), seat = { ...s, edge: t.long ? Math.abs(s.x - t.x) - t.r : Math.hypot(s.x - t.x, s.z - t.z) - t.r };
      const others = t.seats.filter((o) => o !== s && (o.actor || seats.includes(o)) && (!t.long || Math.abs(o.z - s.z) < 14)), boss = seats[word], to = others.length ? (s !== boss && others.includes(boss) && r2 < 0.8 ? boss : others[Math.floor(r2 * 0.999 * others.length)]) : null, p = new Place(h, seat, DINE);
      let act = c.does[Math.floor(r * 0.999 * c.does.length)]; if (s === boss && act !== 'laugh') act = 'talk'; if (!to) act = r < 0.4 ? 'eat' : r < 0.7 ? 'chin' : 'drink'; if (act === 'look' && !to) act = 'chin';
      const face = act === 'look' ? p.w((r2 < 0.5 ? 1 : -1) * 16, 15, 4) : to ? V(to.x + Math.sin(to.heading) * 0.8, 18.6, to.z + Math.cos(to.heading) * 0.8) : p.w(3, 13, 14), q = p.l(face), glass = t.long ? (s.x > t.x ? 1 : -1) : -1; p.turn = Math.sign(q.x) || 1;
      // (the hand with the glass: where their glass stands; the hand under the chin: on the side they look away from)
      const m = act === 'chin' ? -p.turn : act === 'talk' ? (r2 < 0.5 ? 1 : -1) : glass;
      if (wild(s)) { const at = run(s); p.turn = Math.sign(p.l(at).x) || 1; const l = AFRAID[c.b === 'lady' || c.b === 'nonna' ? 0 : 1]; act = l[(i + Math.floor(r * 0.999 * l.length)) % l.length]; ALARM[act](p, at, r2, glass); } else ACTS[act](p, face, r2, m); p.legs(!t.long && r < 0.55, r2); put(h, p.stuff, gone, s); Object.assign(persons[persons.length - 1], { id: s.id, act, name: c.h }); crowd++;
    });
  }
  // ---- two of the staff at a table: he pours, she writes down what they want
  const staff = (o, t, a, d, pose) => { const x = t.x + Math.sin(a) * d, z = t.z + Math.cos(a) * d, hd = a + Math.PI, h = ready(new Human(models, o)), p = new Place(h, { x, z, heading: hd, edge: 4 }, DINE); h.root.position.set(x, 0, z); h.root.rotation.y = hd; pose(h, p); put(h, p.stuff, null); crowd++; };
  const at = (id) => anchors.tables.find((t) => t.id === id), M1 = at('M1'), W2 = at('W2');
  if (M1) staff({ body: 'waiterK', head: 'waiterK', palette: { vest: 0x562a40, apron: 0xe2d3b8, string: 0xe2d3b8 } }, M1, 2.95, 12.4, (h, p) => {
    HP.stand(h.pose, 2, 0); Object.assign(h.pose, { bend: 0.22, lean: 0.06 }); p.look(p.w(0, 11, 8)).mood({ smile: 0.6 }); p.hand(-1, [-0.9, 15.2, 5.2], [0.35, -0.1, 0.93], [0.4, -0.85, 0.2], [-6, 13, 0], [0.7, 0.6, 0.7, 0]).prop('bottle', [-0.65, 14.9, 5.6], [0.1, -0.28, -0.95]); p.hand(1, [0.9, 12.2, -2.2], [-0.8, 0, -0.5], [0.3, 0.1, -0.9], [6, 13, -3], [0.4, 0.4, 0.4, 0]);
  });
  if (W2) staff({ body: 'waitress', head: 'waitress' }, W2, 2.45, 12.6, (h, p) => {
    HP.stand(h.pose, 5, 0); Object.assign(h.pose, { bend: 0.08, tilt: 0.04 }); p.look(p.w(1, 17, 12), { roll: 0.1 }).mood({ smile: 0.9 }); p.hand(1, [0.5, 14.6, 3.0], [-0.75, 0.25, 0.6], [-0.1, 0.9, -0.4], [5, 12, -1], [0.45, 0.4, 0.3, 0]).prop('pad', [0.4, 15.0, 3.05], [-0.05, 0.86, -0.5], [0, 0.5, 0.86]); p.hand(-1, [-0.7, 15.35, 3.1], [0.7, -0.3, 0.6], [0.3, -0.85, -0.3], [-5, 13, -1], [0.6, 0.45, 0.6, 0]);
  });
  // ---- a few passers-by on the far pavement of the street outside
  let streetMesh = null; const mat = makeFacetMaterial({ person: true, crowd: true, gloss: 0.35, side: THREE.DoubleSide });
  if (anchors.street?.people?.length) {
    const st = new Soup(24000); anchors.street.people.forEach((q, i) => { const [h] = i % 2 ? get(MEN, (i * 5 + 4) % MEN.length) : get(WOMEN, (i * 2 + 3) % WOMEN.length); Object.assign(h.pose, hPose()); h.ikOn[0] = h.ikOn[1] = false; h.root.position.set(q.x, 0, q.z); h.root.rotation.y = q.h; HP.stand(h.pose, i * 3, 0); if (q.walk) HP.walk(h.pose, 1.2 + i, 0.9, 1); h.apply(0.02); h.root.updateMatrixWorld(true); write(st, posed(h, 2), h.levels[2].mesh.geometry, null); });
    streetMesh = new THREE.Mesh(st.geometry(), mat); streetMesh.name = 'd2streetPeople'; streetMesh.receiveShadow = true; streetMesh.geometry.computeBoundingSphere(); streetMesh.userData.tris = st.n / 3; group.add(streetMesh);
  }
  made.clear();

  // ---- the two meshes
  const SLOTS = 12, SLOT = Math.max(...persons.map((q) => q.near.reduce((a, p) => a + p.nf * 3, 0) + q.extra.n)), near = new Soup(SLOTS * SLOT), mesh = (g, name) => { const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; m.visible = false; m.userData.tris = 0; group.add(m); return m; };
  near.n = SLOTS * SLOT; const nearM = mesh(near.geometry(true), 'd2crowd'), farM = mesh(far.geometry(), 'd2crowdFar'), slots = new Array(SLOTS).fill(null), fullN = persons.reduce((a, q) => a + q.near.reduce((b, p) => b + p.nf, 0) + q.extra.n / 3, 0), fullF = far.n / 3; nearM.userData.keep = farM.userData.keep = true;
  far.a = null; const order = new THREE.BufferAttribute(new Uint32Array(farM.geometry.attributes.position.count), 1); order.setUsage(THREE.DynamicDrawUsage); farM.geometry.setIndex(order);
  /** somebody takes a place among the near ones, or leaves it (the place is folded into a point) */
  const enter = (q, i) => { slots[i] = q; q.slot = i; const s = near, from = i * SLOT, max = s.max; s.n = from; s.max = 1e9; write(s, q.near, q.geo, q.gone); FIELDS.forEach(([, , k], j) => s.a[j].set(q.extra.a[j].subarray(0, q.extra.n * k), s.n * k)); s.n += q.extra.n; q.nn = s.n - from; s.a[0].fill(0, s.n * 3, (from + SLOT) * 3); s.max = max; touch(from); };
  const leave = (q) => { const from = q.slot * SLOT; near.a[0].fill(0, from * 3, (from + SLOT) * 3); slots[q.slot] = null; q.slot = -1; touch(from, true); };
  const touch = (from, only) => FIELDS.forEach(([name, , k], j) => { if (only && j) return; const a = nearM.geometry.attributes[name]; a.addUpdateRange(from * k, SLOT * k); a.needsUpdate = true; });
  near.a = FIELDS.map(([name]) => nearM.geometry.attributes[name].array);

  // ---- per frame
  const _cam = V(), _fw = V(); let tier = 'high', dirty = true;
  const NEAR = { high: 44, med: 28, low: 14 }, MOST = { high: 12, med: 7, low: 3 }, FARMAX = { high: 100, med: 78, low: 60 };
  const update = (dt, t, cam) => {
    if (cam) {      // each person: 0 not drawn (behind the lens, outside the frame, or a speck in the haze), 1 near, 2 far
      _cam.copy(cam.position); cam.getWorldDirection(_fw); const fl = Math.hypot(_fw.x, _fw.z) || 1, fx = _fw.x / fl, fz = _fw.z / fl, th = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect + 0.12, pitch = Math.abs(_fw.y) > 0.75; let n = 0, came = 0;
      for (const q of persons) { const dx = q.x - _cam.x, dz = q.z - _cam.z, al = dx * fx + dz * fz, lat = Math.abs(dx * fz - dz * fx); q.d = Math.hypot(dx, dz); q.want = (!pitch && (al < -9 || lat > Math.max(al, 0) * th + 11)) || q.d > FARMAX[tier] ? 0 : q.d < NEAR[tier] * (q.st === 1 ? 1.08 : 1) ? 1 : 2; if (q.want === 1) n++; }
      if (n > MOST[tier]) { const l = persons.filter((q) => q.want === 1).sort((a, b) => a.d - b.d); for (let i = MOST[tier]; i < l.length; i++) l[i].want = 2; }
      for (const q of persons) if (q.slot >= 0 && q.want !== 1) leave(q);
      for (const q of persons) if (q.want === 1 && q.slot < 0) { const i = slots.indexOf(null); if (i < 0 || (came >= 2 && q.d > 16 && !cut)) { q.want = 2; continue; } enter(q, i); came++; }      // (two a frame at most, unless the picture has just changed)
      cut = false; for (const q of persons) if (q.want !== q.st) { q.st = q.want; dirty = true; }
    } else { for (const q of persons) { if (q.slot >= 0) leave(q); q.st = 2; } dirty = cut = true; }
    if (!dirty) return; dirty = false; const I = order.array; let f = 0, n = 0, top = 0;
    for (const q of persons) { if (q.st === 2) for (let i = q.f0, e = q.f0 + q.fn; i < e; i++) I[f++] = i; if (q.slot >= 0) { n += q.nn; top = Math.max(top, q.slot + 1); } }
    order.clearUpdateRanges(); order.addUpdateRange(0, f); order.needsUpdate = true; farM.geometry.setDrawRange(0, f); nearM.geometry.setDrawRange(0, top * SLOT); farM.visible = f > 0; nearM.visible = top > 0; farM.userData.tris = f / 3; nearM.userData.tris = n / 3;
  };
  let cut = true; const reset = () => { cut = true; update(0, 0, null); };
  const setLodTier = (t) => { tier = t; dirty = true; };
  reset();
  return { group, persons, principals: {}, live: [], tray: null, update, reset, setLodTier, holdWaiter: () => {}, stats: { crowd, crowdNearTris: Math.round(fullN), crowdFarTris: Math.round(fullF), live: 0, ms: Math.round(performance.now() - t0) } };
}
