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
import { Mover } from '../world/motion.js';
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


// ------------------------------------------------------------------------------------------------ the stroll
// Someone WALKING across the hall on an errand of his own (to the bar, to the toilets, back to his table with a glass). The walk
// is planned, not simulated: a list of FOOTPRINTS (where, which foot, when it lands), and pose(t) is a pure function of the
// clock - so a footfall is exactly where and when the plan says (the game's threats are two of these), a rewind puts everyone
// back for nothing, and nothing ever slides: a foot is ON its print from the moment it lands until it leaves it for the next.
// Heel first, the weight rolls over the foot, the heel comes up, the toe leaves; the hips ride between the feet and dip as the
// weight changes legs; the arms swing against the legs (or one carries a glass).
const TAU = PI * 2, wrapA = (a) => a - TAU * Math.round(a / TAU);
/** when the feet of a recorded walk come down, one after the other: [[second, side (+1 left)], ...] */
const fallsOf = (c) => { if (c._falls) return c._falls; const F = []; c.feet.forEach((L, i) => { const round = L[0] <= 0.02 && L[L.length - 1] >= c.dur - 0.03; for (let k = round ? 2 : 0; k < L.length; k += 2) F.push([L[k], i ? -1 : 1]); }); return (c._falls = F.sort((a, b) => a[0] - b[0])); };
export class Stroller {
  constructor(h, o = {}) {
    this.h = h; this.seed = o.seed ?? 1; this.prints = []; this.carry = o.carry || null; this.arms = o.arms ?? 1; this.amp = o.amp ?? 1; this.lift = o.lift ?? 1; this.sway = o.sway ?? 1;
    this.T = [V(), V()]; this.up = [0, 0]; this.fyaw = [0, 0]; this.k = 0; this.moving = 0; this.glances = o.glances || []; this.headDown = o.headDown ?? 0;
    // (the body over the planned legs is a recorded one: how he walks, how he stands; which of its strides he begins with)
    if (o.lib) { this.gait = o.lib.get(o.gait || 'walk_a'); this.rest = o.lib.get(o.rest || 'idle_a'); this.falls = fallsOf(this.gait); this.m = h._worn || (h._worn = new Mover(h, o.lib, { seed: Math.round(this.seed * 7) + 3, rest: this.rest.name, drive: false })); this.m.cut = true; this.list = [[this.gait.name, 0, 1], [this.rest.name, 0, 0]]; this.toes = [0, 0]; this.how = { turn: 0, nod: 0, twist: 0, carry: this.carry ? { side: this.carry.hand > 0 ? 'L' : 'R', kind: this.carry.glass ? 'glass' : 'tray', bob: 0 } : null }; if (this.how.carry) this.m.shape(this.how.carry.side, this.carry.glass ? 'stem' : 'tray'); }
  }
  /** the stride that suits him (world units) */
  get stride() { const D = legDims(this.h); return 0.74 * (D.thigh + D.shin); }
  /** footprints along a way: pts [{ x, z, stop? (seconds he stands there) }], from t0 on. o: { step (x his stride), period (s per step), side (the first foot: +1 his left), half (half the width between his feet) } */
  route(pts, o = {}) {
    const s = this.h.opt.scale, Ls = this.stride * (o.step ?? 1), T = this.period = o.period ?? 0.56, w = (o.half ?? 0.78) * s, P = this.prints = []; let side = o.side ?? 1, t = o.t0 ?? 0;
    // (the way with its corners rounded: points every stride along it)
    const way = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(d / Ls)); for (let j = 0; j < n; j++) way.push({ x: lerp(a.x, b.x, j / n), z: lerp(a.z, b.z, j / n), stop: j === 0 ? a.stop || 0 : 0, pace: a.pace || 1 }); }
    way.push({ ...pts[pts.length - 1], stop: 1e-3, pace: 1 });
    for (let pass = 0; pass < 2; pass++) for (let i = 1; i < way.length - 1; i++) if (!way[i].stop) { way[i].x = (way[i - 1].x + 2 * way[i].x + way[i + 1].x) / 4; way[i].z = (way[i - 1].z + 2 * way[i].z + way[i + 1].z) / 4; }
    const put = (q, yaw, sd, tt) => P.push({ x: q.x + Math.cos(yaw) * sd * w, z: q.z - Math.sin(yaw) * sd * w, yaw: yaw + sd * 0.1, side: sd, t: tt });
    for (let i = 0; i < way.length; i++) {
      const q = way[i], a = way[Math.max(0, i - 1)], b = way[Math.min(way.length - 1, i + 1)], yaw = Math.atan2(b.x - a.x, b.z - a.z);
      if (i === 0) { put(q, yaw, -side, t - 2 * T); put(q, yaw, side, t - T); t += q.stop || 0; side = -side; continue; }      // (he stands there: both feet side by side)
      t += T / (way[i - 1].pace || 1); put(q, yaw, side, t); side = -side;
      if (q.stop) { t += T * 0.8; put(q, yaw, side, t); side = -side; t += q.stop; }      // (he stops: the other foot comes up beside it)
    }
    return this;
  }
  /** his prints as given: [{ x, z, yaw, side, t, high? }] in the order they land (the first two: where he stands before he sets off) */
  plan(prints, period = 0.56) { this.prints = prints; this.period = period; this.k = 0; return this; }
  /** t: his clock. o.look: a point his eyes go to (amount o.lookK) */
  pose(t, dt, o = {}) {
    const h = this.h, p = h.pose, s = h.opt.scale, D = legDims(h), r = h.root, P = this.prints, n = P.length, Ltot = D.thigh + D.shin, per = this.period || 0.56;
    let k = Math.min(this.k, n - 2); if (k < 0 || P[k].t > t) k = 0; while (k < n - 2 && P[k + 1].t <= t) k++; this.k = k;      // P[k]: the foot that came down last
    const late = t >= P[n - 1].t, still = late || k === 0;
    const A = late ? P[n - 1] : P[k], B = late ? A : P[k + 1], Z = late ? P[n - 2] : k === 0 ? P[1] : P[k - 1];      // A: the foot that carries him; Z: the other one's print; B: where it is going
    const span = Math.max(1e-3, B.t - A.t), stepT = Math.min(span, per * 1.3), wait = span - stepT, v = still ? 0 : clamp((t - A.t - wait) / stepT);
    const cameIn = !still && k > 1 && A.t - Z.t < per * 1.3;      // (he came onto A in stride)
    const mv = still ? (late && n > 2 ? 1 - ease((t - A.t) / 0.35) : 0) : Math.max(wait > 0.05 ? ease((t - A.t - wait + 0.12) / 0.3) : 1, cameIn ? 1 - ease((t - A.t) / 0.35) : 0);
    this.moving = mv;
    // ---- the body's way: through the points half way between the feet
    const mid = (i, out) => { i = Math.max(1, Math.min(n - 1, i)); const a = P[i], b = P[i - 1]; return out.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2); };
    const kk = late ? n - 1 : k, m0 = mid(kk - 1, _t), m1 = mid(kk, _t2), m2 = mid(kk + 1, _t3), m3 = mid(kk + 2, _x), u = still ? 0 : wait > 0.05 ? v * v * (3 - 2 * v) : v, u2 = u * u, u3 = u2 * u;
    const cr = (a, b, c, d) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (3 * b - a - 3 * c + d) * u3);
    const rx = cr(m0.x, m1.x, m2.x, m3.x), rz = cr(m0.z, m1.z, m2.z, m3.z);
    const dirOf = (a, b, fb) => (Math.hypot(b.x - a.x, b.z - a.z) < 0.5 * s ? fb : Math.atan2(b.x - a.x, b.z - a.z));
    const yRest = A.yaw - A.side * 0.1, ya = dirOf(m0, m2, dirOf(m1, m3, yRest)), yb = dirOf(m1, m3, ya), yaw = ya + wrapA(yb - ya) * u;
    r.position.set(rx, 0, rz); r.rotation.y = yaw;
    const fx = Math.sin(yaw), fz = Math.cos(yaw), lx = Math.cos(yaw), lz = -Math.sin(yaw);
    // ---- the pose over the legs
    const ph = (A.side > 0 ? PI / 2 : 3 * PI / 2) + PI * v, tt = (o.clock ?? t) + this.seed * 3.1, sn = this.seed, m = this.m; let W = null;
    if (m) {
      // the recorded walk at the same moment of the same step (its own footfalls against the planned ones), and how he stands when he stops
      const F = this.falls, nf = F.length, j = (((late ? n - 2 : k) + (F[0][1] === P[0].side ? 0 : 1)) % nf + nf) % nf, a = F[j][0], b = j + 1 < nf ? F[j + 1][0] : F[0][0] + this.gait.dur, L = this.list, H = this.how; let turn = 0.06 * noise1(tt * 0.31 + sn), nod = this.headDown;
      L[0][1] = a + (b - a) * (late ? 1 : v) - 0.05; L[0][2] = mv; L[1][1] = tt * (0.94 + 0.12 * (sn % 1)); L[1][2] = 1 - mv;
      for (const g of this.glances) { const gk = ease((t - g.t) / 0.3) * (1 - ease((t - g.t - g.len) / 0.35)); turn += g.yaw * gk; nod += (g.down || 0) * gk; }
      H.turn = turn; H.nod = nod; if (H.carry) H.carry.bob = 0.09 * Math.sin(2 * ph) * mv + 0.05 * noise1(tt * 0.7 + 9); m.lookAt(o.look || null, o.lookK ?? 1); W = m.wear(dt, L, H);
    } else {
    HP.stand(p, tt, 1); const yStand = p.y;
    if (mv > 0.01) { const w = this._w || (this._w = {}); for (const key in p) w[key] = p[key]; HP.walk(w, ph, 0.62 * this.amp, this.arms); for (const key in p) if (typeof p[key] === 'number' && typeof w[key] === 'number') p[key] = lerp(p[key], w[key], mv); }
    p.y = lerp(yStand, -0.1 - 0.3 * this.sway * Math.cos(PI * v) ** 2, mv); p.lean = lerp(p.lean, 0.045, mv); p.headP += 0.02 * mv + this.headDown;
    p.headY += 0.05 * noise1(tt * 0.31 + sn); p.side += 0.015 * noise1(tt * 0.23 + sn * 2);
    for (const g of this.glances) { const gk = ease((t - g.t) / 0.3) * (1 - ease((t - g.t - g.len) / 0.35)); p.headY += g.yaw * gk * 0.75; p.twist += g.yaw * gk * 0.2; p.headP += (g.down || 0) * gk; }
    if (this.carry) { const R = this.carry.hand > 0 ? 'aL' : 'aR'; p[R + 'p'] = 0.42 + 0.03 * Math.sin(2 * ph) * mv; p[R + 'e'] = 1.48; p[R + 'a'] = 0.1; p[R + 't'] = 0; p[this.carry.hand > 0 ? 'gripL' : 'gripR'] = 0.75;
      // (a glass: the forearm level, the thumb up, the fingers loosely round the stem)
      if (this.carry.glass) { const H = h.hand[this.carry.hand > 0 ? 0 : 1]; p[R + 'p'] = 0.34 + 0.02 * Math.sin(2 * ph) * mv; p[R + 'e'] = 1.5; p[R + 'a'] = 0.16; H.turn = 1.3; H.k = 1; H.wrist = -0.1; H.grip = 0.66; H.index = 0.5; H.thumb = 0.7; } }
    if (o.look) {
      const dx = o.look.x - rx, dz = o.look.z - rz, fwd = dx * fx + dz * fz, sd = dx * lx + dz * lz, lk = o.lookK ?? 1, ang = clamp(Math.atan2(sd, Math.max(0.5, fwd)), -1.1, 1.1) * lk, dn = clamp(Math.atan2(15 * s - (o.look.y || 0), Math.hypot(fwd, sd) + 0.1), 0, 1.1) * lk;
      p.headY += ang * 0.65; p.twist += ang * 0.25; p.headP += dn * 0.6; p.bend += dn * 0.1;
    } }
    // ---- the feet
    const sd = A.side, iS = sd > 0 ? 0 : 1, iF = 1 - iS, TS = this.T[iS], TF = this.T[iF];
    // the one that carries him: heel first, flat, and the heel up again as the body goes on over it
    const hs = cameIn ? 1 - clamp((t - A.t) / (0.16 * per)) : 0, ho = still ? 0 : ease((v - 0.62) / 0.38) * (k < n - 2 || true ? 1 : 0);
    TS.set(A.x + Math.sin(A.yaw) * 0.7 * s * ho, D.ank + 0.85 * s * ho, A.z + Math.cos(A.yaw) * 0.7 * s * ho); const toeS = -0.3 * hs + 0.55 * ho;
    // the other: still on its print (heel up) while the weight changes, then off, through, and down on the next - heel first
    const ds = 0.13, w2 = clamp((v - ds) / (1 - ds)), hi = (B.high ?? 1) * this.lift; let toeF = 0;
    if (still || t < A.t + wait) { TF.set(Z.x, D.ank, Z.z); this.fyaw[iF] = Z.yaw; if (cameIn && !still) { const hk = 1 - ease((t - A.t) / 0.3); TF.set(Z.x + Math.sin(Z.yaw) * 0.7 * s * hk, D.ank + 0.85 * s * hk, Z.z + Math.cos(Z.yaw) * 0.7 * s * hk); toeF = 0.55 * hk; } }
    else if (v < ds) { const q = ease(v / ds), hk = cameIn && wait <= 0.05 ? 1 : q; TF.set(Z.x + Math.sin(Z.yaw) * 0.7 * s * hk, D.ank + (0.85 * hk + 0.5 * q) * s, Z.z + Math.cos(Z.yaw) * 0.7 * s * hk); toeF = 0.55 * hk + 0.25 * q; this.fyaw[iF] = Z.yaw; }
    else {
      const e = w2 * w2 * (3 - 2 * w2), e2 = lerp(w2, e, 0.6), up = Math.sin(PI * Math.pow(w2, 0.8)), far = 0.35 + 0.65 * Math.min(1, Math.hypot(B.x - Z.x, B.z - Z.z) / (10 * s));
      const ax = Z.x + Math.sin(Z.yaw) * 0.7 * s, az = Z.z + Math.cos(Z.yaw) * 0.7 * s;
      TF.set(lerp(ax, B.x, e2), D.ank + 1.35 * s * (1 - w2) * (1 - w2 * w2) + 1.15 * s * hi * up * far, lerp(az, B.z, e2));
      toeF = lerp(0.8, -0.32, ease(w2 / 0.75)); this.fyaw[iF] = Z.yaw + wrapA(B.yaw - Z.yaw) * e;
    }
    this.fyaw[iS] = A.yaw; this.up[iS] = TS.y - D.ank; this.up[iF] = TF.y - D.ank;
    // ---- the hips: over the foot that carries him, and no higher than both legs can reach
    if (W) {
      // (the recorded hips turn and tip as he walks: where each leg hangs from them now decides how high they can be)
      const O = m.off, w3 = this.w3 || (this.w3 = V()), X = W.p[0], Z3 = 0.25 * mv + clamp(W.p[2], -0.5, 0.5) * (1 - mv); let top = 1e9; _q.set(W.q[0], W.q[1], W.q[2], W.q[3]);
      for (const [T, i] of [[TS, iS], [TF, iF]]) { const b = (i ? 16 : 13) * 3; w3.set(O[b], O[b + 1], O[b + 2]).applyQuaternion(_q); const jx = X + w3.x, jz = Z3 + w3.z, d = Math.hypot(T.x - rx - (lx * jx + fx * jz) * s, T.z - rz - (lz * jx + fz * jz) * s), L = 0.994 * Ltot; top = Math.min(top, (T.y + Math.sqrt(Math.max(0.01, L * L - d * d))) / s - w3.y); }
      const y = lerp(W.p[1], h.HIP - 0.1 - 0.3 * this.sway * Math.cos(PI * v) ** 2, mv); W.p[0] = X; W.p[1] = Math.min(y, top); W.p[2] = Z3; this.dip = top - h.HIP; this.toes[iS] = toeS; this.toes[iF] = toeF * (this.up[iF] > 1 * s ? 0.35 : 1);
      m.worn(dt, this.toes); r.updateWorldMatrix(true, false); _t2.set(fx, 0.1, fz); legIK(h, sd, TS, _t2, this.fyaw[iS], toeS); legIK(h, -sd, TF, _t2, this.fyaw[iF], toeF);
      return this;
    }
    const hb = h.B.hips, shift = sd * 0.42 * s * Math.sin(PI * v) * mv * this.sway, lead = 0.25 * s * mv; hb.position.x = shift / s; hb.position.z = lead / s;
    const hipY0 = (h.HIP + h.B.hipL.position.y) * s; let top = 1e9;
    for (const [T, sgn] of [[TS, sd], [TF, -sd]]) { const jx = rx + lx * (sgn * D.hipX + shift) + fx * lead, jz = rz + lz * (sgn * D.hipX + shift) + fz * lead, d = Math.hypot(T.x - jx, T.z - jz), L = 0.992 * Ltot; top = Math.min(top, T.y + Math.sqrt(Math.max(0.01, L * L - d * d))); }
    const maxY = (top - hipY0) / s; if (p.y > maxY) p.y = maxY; this.dip = maxY;
    h.apply(dt); r.updateWorldMatrix(true, false);
    _t2.set(fx, 0.1, fz);
    legIK(h, sd, TS, _t2, this.fyaw[iS], toeS); legIK(h, -sd, TF, _t2, this.fyaw[iF], toeF);
    return this;
  }
  /** his shoes -> cols, as they are now: one that is in the air is in the air (he is hit by a sole that comes down ON him, or by running into a shoe that stands on the floor) */
  cols(cols, only = 0) {
    const s = this.h.opt.scale;
    for (let i = 0; i < 2; i++) { const sd = i ? -1 : 1; if (only && sd !== only) continue; const T = this.T[i], up = this.up[i]; if (up > 2.2 * s) continue; const yaw = this.fyaw[i], fx = Math.sin(yaw), fz = Math.cos(yaw), y = up + 0.55; cols.add(T.x - fx * 1.0 * s, y, T.z - fz * 1.0 * s, T.x + fx * 2.3 * s, y, T.z + fz * 2.3 * s, 0.68 * s); }
  }
  /** the middle of his closed fist (a stem, a handle) */
  fistPos(out, side = -1) { const a = this.h.j.arms[side > 0 ? 0 : 1], F = this.h.fist; a.hand.updateWorldMatrix(true, false); return out.set(F[0], F[1], F[2]).applyMatrix4(a.hand.matrixWorld); }
  /** where his hand is (for what he carries) */
  handPos(out, side = -1) { const a = this.h.j.arms[side > 0 ? 0 : 1]; a.hand.updateWorldMatrix(true, false); return out.set(0, -1.5, 0.5).applyMatrix4(a.hand.matrixWorld); }
  release() { const hb = this.h.B.hips; hb.position.x = 0; hb.position.z = 0; }
}
