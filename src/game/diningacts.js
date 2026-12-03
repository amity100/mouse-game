// THE DINING ROOM'S THREATS, as physics (new file, dining18). The hall's actors are the cast's (src/world/acts18.js: BabyActor,
// DinerActor - used through their public surface only); what is here is the game's own layer on top of them:
//   Contact    a Hazard whose hit test is REAL CONTACT: capsules taken every frame from what is on screen (a shoe, a shin, a chair
//              leg, a baby's hand, a falling plate) against the rat's own capsule. He is hit only when something visibly touches
//              him; any move that takes him clear of it is a dodge. The closest approach is kept (minD) for the fairness matrix.
//   Stomper    a grown-up who stamps on a spot of the floor at an exact moment: the whole performance is a function of "seconds
//              until the heel lands" (as every threat in this film), the leg is put on the spot by two-bone IK.
//   footCols   a walking person's shoes and shins as capsules.
import * as THREE from 'three';
import { Hazard } from './hazards.js';
import { HP } from '../world/human.js';
import { clamp, lerp, smooth, noise1 } from '../engine/util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PI = Math.PI, XA = V(1, 0, 0);
const _p = V(), _d = V(), _pl = V(), _u = V(), _n = V(), _x = V(), _y = V(), _z = V(), _t = V(), _t2 = V(), _t3 = V();
const _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _e = new THREE.Euler();
const ease = (t) => smooth(clamp(t));

// ------------------------------------------------------------------------------------------------ capsules
/** the shortest distance between two segments (p1-q1, p2-q2) */
export function segDist(p1, q1, p2, q2) {
  const d1x = q1.x - p1.x, d1y = q1.y - p1.y, d1z = q1.z - p1.z, d2x = q2.x - p2.x, d2y = q2.y - p2.y, d2z = q2.z - p2.z, rx = p1.x - p2.x, ry = p1.y - p2.y, rz = p1.z - p2.z;
  const a = d1x * d1x + d1y * d1y + d1z * d1z, e = d2x * d2x + d2y * d2y + d2z * d2z, f = d2x * rx + d2y * ry + d2z * rz;
  let s, t;
  if (a <= 1e-9 && e <= 1e-9) return Math.hypot(rx, ry, rz);
  if (a <= 1e-9) { s = 0; t = clamp(f / e); }
  else {
    const c = d1x * rx + d1y * ry + d1z * rz;
    if (e <= 1e-9) { t = 0; s = clamp(-c / a); }
    else {
      const b = d1x * d2x + d1y * d2y + d1z * d2z, den = a * e - b * b;
      s = den > 1e-9 ? clamp((b * f - c * e) / den) : 0; t = (b * s + f) / e;
      if (t < 0) { t = 0; s = clamp(-c / a); } else if (t > 1) { t = 1; s = clamp((b - c) / a); }
    }
  }
  return Math.hypot(rx + d1x * s - d2x * t, ry + d1y * s - d2y * t, rz + d1z * s - d2z * t);
}
/** a pool of capsules { a, b, r } refilled every frame */
export class Cols {
  constructor() { this.items = []; this.n = 0; }
  clear() { this.n = 0; return this; }
  add(ax, ay, az, bx, by, bz, r) { let c = this.items[this.n]; if (!c) c = this.items[this.n] = { a: V(), b: V(), r: 0 }; this.n++; c.a.set(ax, ay, az); c.b.set(bx, by, bz); c.r = r; return c; }
}
const RAT = { a: V(), b: V(), r: 0.5 };
/** the rat as he is drawn now: a capsule along his body, lower and thinner when he slides, up in the air when he jumps */
export function ratCapsule(game, out = RAT) {
  const m = game.mouse.root.position, pl = game.player, hd = game.mouse.root.rotation.y, fx = Math.sin(hd), fz = Math.cos(hd), sl = pl.sliding;
  const y = m.y + (sl ? 0.38 : 0.6); out.r = sl ? 0.38 : 0.52;
  out.a.set(m.x - fx * 0.85, y, m.z - fz * 0.85); out.b.set(m.x + fx * 1.05, y, m.z + fz * 1.05);
  return out;
}

// ------------------------------------------------------------------------------------------------ the hazard
export const TOUCH = 0.12;      // how far something has to be INTO him to count (a brush is a near miss: the film's forgiving hits)
export class Contact extends Hazard {
  constructor(game, o) {
    super({ type: 'contact', kind: 'lane', aim: 'fixed', lanes: [0], lockAt: 0.9, tele: 0.95, lead: 70, linger: 40, zone: [4, 4], marker: false, slowScale: 1, fail: 'squash', ...o });
    this.game = game; this.cols = new Cols(); this.minD = 99;
  }
  pickLanes(lane) { return this.pick ? this.pick(lane) : [lane]; }
  reset(s, game) { super.reset(s, game); this.minD = 99; this.cols.clear(); }
  /** real contact: any of this threat's capsules into the rat's */
  hits() {
    const C = this.cols; if (!C.n) return false;
    const R = ratCapsule(this.game); let hit = false;
    for (let i = 0; i < C.n; i++) { const c = C.items[i], d = segDist(R.a, R.b, c.a, c.b) - c.r - R.r; if (d < this.minD) this.minD = d; if (d < -TOUCH) hit = true; }
    if (hit) this.game.dnHit = { type: this.type, id: this.id, d: +this.minD.toFixed(2) };
    return hit;
  }
}

// ------------------------------------------------------------------------------------------------ people as capsules
const wpos = (o, out) => { o.updateWorldMatrix(true, false); return out.setFromMatrixPosition(o.matrixWorld); };
/** how high a standing person's ankle joint is over the floor, his thigh and shin (world units) */
export function legDims(h) {
  if (h._dnLeg) return h._dnLeg; const s = h.opt.scale, thigh = Math.abs(h.B.kneeL.position.y) * s, shin = Math.abs(h.B.ankleL.position.y) * s;
  return (h._dnLeg = { thigh, shin, ank: Math.max(0.6, (h.HIP + h.B.hipL.position.y) * s - thigh - shin), hipX: Math.abs(h.B.hipL.position.x) * s });
}
/** the shoes (and shins) of a person as he stands now -> cols. yaw: the way his feet point (default: his root's) */
export function footCols(h, cols, o = {}) {
  const D = legDims(h), s = h.opt.scale, yaw = o.yaw ?? h.root.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw);
  for (const l of h.j.legs) {
    if (o.side && l.s !== o.side) continue;
    wpos(l.ankle, _t); const up = _t.y - D.ank, y = o.ground ? 0.55 : Math.max(0.55, up + 0.55);      // (ground: a WALKING man's shoe counts all the way down its stride - nobody runs through a leg in mid-step)
    cols.add(_t.x - fx * 1.0 * s, y, _t.z - fz * 1.0 * s, _t.x + fx * 2.3 * s, y, _t.z + fz * 2.3 * s, (o.r ?? 0.68) * s);
    if (o.shin !== false) { wpos(l.knee, _t2); cols.add(_t.x, _t.y + 0.4, _t.z, lerp(_t.x, _t2.x, 0.6), lerp(_t.y, _t2.y, 0.6), lerp(_t.z, _t2.z, 0.6), 0.6 * s); }
  }
}

// ------------------------------------------------------------------------------------------------ IK (as in acts18.js, whose own is private to it)
function setWorldQuat(bone, qw, w = 1) { bone.parent.getWorldQuaternion(_pq).invert().multiply(qw); if (w >= 1) bone.quaternion.copy(_pq); else bone.quaternion.slerp(_pq, w); }
const half = (hb, joint) => { if (hb) hb.quaternion.copy(hb.userData.rest).slerp(joint.quaternion, 0.5); };
function limbIK(j1, j2, A, B, T, pole, w = 1) {
  if (w <= 0.001) return;
  wpos(j1, _p); _d.copy(T).sub(_p);
  let len = _d.length(); if (len < 1e-4) { _d.set(0, -1, 0); len = 1; }
  _d.multiplyScalar(1 / len); len = clamp(len, Math.abs(A - B) + 0.02 * A, (A + B) * 0.998);
  _pl.copy(pole).addScaledVector(_d, -pole.dot(_d)); if (_pl.lengthSq() < 1e-6) _pl.set(0, 0, 1).addScaledVector(_d, -_d.z); _pl.normalize();
  const ang = Math.acos(clamp((A * A + len * len - B * B) / (2 * A * len), -1, 1));
  _u.copy(_d).multiplyScalar(Math.cos(ang)).addScaledVector(_pl, Math.sin(ang));
  _n.crossVectors(_d, _pl).normalize();
  _y.copy(_u).negate(); _x.copy(_n).negate(); _z.crossVectors(_x, _y);
  _q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
  const k = PI - Math.acos(clamp((A * A + B * B - len * len) / (2 * A * B), -1, 1));
  setWorldQuat(j1, _q, w);
  _q2.setFromAxisAngle(XA, k); if (w >= 1) j2.quaternion.copy(_q2); else j2.quaternion.slerp(_q2, w);
}
/** a leg: the ANKLE at T (world), the knee towards `pole` (a world direction); the foot pointing along yaw, toe down by `toe` */
export function legIK(h, side, T, pole, yaw, toe = 0, w = 1) {
  const i = side > 0 ? 0 : 1, l = h.j.legs[i], D = legDims(h), S = i ? 'R' : 'L';
  limbIK(l.hip, l.knee, D.thigh, D.shin, T, pole, w); half(h.B['hipH' + S], l.hip); half(h.B['kneeH' + S], l.knee);
  if (yaw !== null && yaw !== undefined) setWorldQuat(l.ankle, _q.setFromEuler(_e.set(toe, yaw, 0, 'YXZ')), w);
}

// ------------------------------------------------------------------------------------------------ the stamp
// A man standing by the rat's way. He has seen it: he points, he shouts; his knee comes up high (the tell: a good second before);
// the foot swings out over the lane the rat is in (the aim: fixed when the foot is over it), the heel is driven down, held there a
// moment, and he looks to see whether he got it. pose(tti) is a pure function of the seconds until the heel lands.
export class Stomper {
  constructor(h, o = {}) {
    this.h = h; this.seed = o.seed ?? 1; this.leg = o.leg ?? 1;          // +1: his left leg stamps
    this.spot = V(); this.has = false; this.home = V(); this.yaw = 0; this.feet = [V(), V()]; this.hit = false; this.T = V(); this.up = 0;
    this.tUp = o.tUp ?? 1.3; this.lift = (o.lift ?? 5.2) * h.opt.scale;
  }
  /** stand him at (x, z) facing yaw; both feet are planted where they stand */
  place(x, z, yaw) {
    const h = this.h, r = h.root, D = legDims(h); r.position.set(x, 0, z); r.rotation.y = yaw; this.home.set(x, 0, z); this.yaw = yaw; this.has = false; this.hit = false;
    const c = Math.cos(yaw), sn = Math.sin(yaw), w = D.hipX * 1.25;
    this.feet[0].set(x + w * c, D.ank, z - w * sn); this.feet[1].set(x - w * c, D.ank, z + w * sn);
    h.B.hips.position.x = 0; h.B.hips.position.z = 0;
    return this;
  }
  /** where the heel will come down (world) */
  aim(x, z) { this.spot.set(x, legDims(this.h).ank, z); this.has = true; }
  /** t: a clock for the idle life; tti: seconds until the heel lands (large = just standing there); look: what he is looking at */
  pose(tti, t, dt, look = null, alarm = 0) {
    const h = this.h, p = h.pose, s = h.opt.scale, D = legDims(h), sd = this.leg, i = sd > 0 ? 0 : 1, r = h.root, sn = this.seed;
    const up = ease((this.tUp - tti) / 0.5), dn = ease((0.13 - tti) / 0.13), rec = ease((-0.5 - tti) / 0.55), k = up * (1 - rec), hitK = tti <= 0 ? Math.exp(tti * 8) : 0;
    this.up = up * (1 - dn);
    HP.stand(p, t + sn, 1);
    // alarmed: the weight low, the arms out
    const al = Math.max(alarm, k);
    p.y -= 0.35 * al; p.lLk += 0.2 * al; p.lRk += 0.2 * al; p.bend += 0.1 * al + 0.1 * k + 0.25 * hitK; p.brow = lerp(p.brow, 0.8, al); p.eye = lerp(p.eye, 1.4, al);
    p.mouth = Math.max(0.25 * al + 0.1 * al * noise1(t * 3 + sn), 0.8 * hitK, 0.45 * k);
    const a = sd > 0 ? 'aL' : 'aR', b = sd > 0 ? 'aR' : 'aL';
    p[a + 'p'] = lerp(p[a + 'p'], 0.3 - 0.5 * this.up + 0.6 * hitK, al); p[a + 'a'] = lerp(p[a + 'a'], 0.75, al); p[a + 'e'] = lerp(p[a + 'e'], 1.1 + 0.3 * hitK, al);
    p[b + 'p'] = lerp(p[b + 'p'], 0.55 + 0.5 * this.up, al); p[b + 'a'] = lerp(p[b + 'a'], 0.6, al); p[b + 'e'] = lerp(p[b + 'e'], 1.2, al); p.gripL = p.gripR = 0.45 * al;
    p.tilt += -sd * 0.07 * k; p.side += sd * 0.08 * k; p.y += 0.25 * this.up - 0.8 * hitK;
    // he looks at it
    if (look) {
      const dx = look.x - r.position.x, dz = look.z - r.position.z, yw = r.rotation.y, fwd = dx * Math.sin(yw) + dz * Math.cos(yw), side = dx * Math.cos(yw) - dz * Math.sin(yw);
      const ang = clamp(Math.atan2(side, Math.max(0.5, fwd)), -1.1, 1.1), down = clamp(Math.atan2(15 * s, Math.hypot(fwd, side) + 0.1), 0, 1.1);
      p.headY += ang * 0.65; p.twist += ang * 0.3; p.headP += down * 0.6; p.bend += down * 0.12;
    }
    // the hips go over the standing leg, and towards the spot when it is far
    const hb = h.B.hips; let reach = 0;
    if (this.has) { const f = this.feet[i]; reach = clamp((Math.hypot(this.spot.x - r.position.x, this.spot.z - r.position.z) - 2.2 * s) / (3 * s)); }
    const c = Math.cos(r.rotation.y), sN = Math.sin(r.rotation.y);
    let ox = -sd * 0.9 * s * this.up, oz = 0;
    if (this.has) { const dx = this.spot.x - r.position.x, dz = this.spot.z - r.position.z, lx = dx * c - dz * sN, lz = dx * sN + dz * c, m = reach * 1.5 * s * k / (Math.hypot(lx, lz) || 1); ox += lx * m; oz += lz * m; p.y -= 0.9 * reach * k; }
    hb.position.x = ox / s; hb.position.z = oz / s;
    h.apply(dt); r.updateWorldMatrix(true, false);
    // the legs: the standing one stays where it is; the other: up over where it stood, out over the spot, down on it, back
    const R0 = this.feet[i], T = this.T;
    T.copy(R0); const fx = Math.sin(r.rotation.y), fz = Math.cos(r.rotation.y);
    if (this.has) { const over = ease((this.tUp - 0.25 - tti) / 0.35); T.lerp(this.spot, over * (1 - rec)); }
    else T.addScaledVector(_t3.set(fx, 0, fz), 0.8 * s * up);
    T.y = D.ank + this.lift * up * (1 - dn) * (1 - rec) + 1.3 * s * Math.sin(PI * rec);
    _t2.set(fx, 0.12, fz);
    legIK(h, -sd, this.feet[1 - i], _t2, r.rotation.y - sd * 0.14, 0);
    legIK(h, sd, T, _t2, r.rotation.y + sd * 0.12, 0.5 * up * (1 - dn) - 0.15 * dn * (1 - rec));
    const land = !this.hit && tti <= 0 && this.has; if (land) this.hit = true;
    return land;
  }
  /** the stamping shoe as a capsule, while it is low enough to touch him */
  cols(cols) {
    const h = this.h, D = legDims(h), s = h.opt.scale, T = this.T, up = T.y - D.ank; if (!this.has || up > 1.5) return;
    const yaw = h.root.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw), y = up + 0.55;
    cols.add(T.x - fx * 1.0 * s, y, T.z - fz * 1.0 * s, T.x + fx * 2.3 * s, y, T.z + fz * 2.3 * s, 0.7 * s);
  }
  /** let go of him (someone else poses him next) */
  release() { const hb = this.h.B.hips; hb.position.x = 0; hb.position.z = 0; }
}
