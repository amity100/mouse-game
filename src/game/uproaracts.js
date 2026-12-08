// TOPO! - the uproar's people (dining.js): someone who THROWS, a man who SLIPS and goes over backwards, a waiter with a MOP.
// Each is a pure function of a clock (seconds to the release / the slip's progress / seconds to the blow): a rewind puts them
// back for nothing, and what they hold or hit is where the picture shows it.
import * as THREE from 'three';
import { HP } from '../world/human.js';
import { armIK, handAim } from '../world/acts18.js';
import { legIK, legDims } from './diningacts.js';
import { clamp, lerp, smooth, noise1 } from '../engine/util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const _a = V(), _b = V(), _c = V(), _d = V(), _f = V(), _u = V(), _l = V(), _p = V(), _q = new THREE.Quaternion(), UP = V(0, 1, 0);
const wpos = (o, out) => { o.updateWorldMatrix(true, false); return out.setFromMatrixPosition(o.matrixWorld); };
const kf = (x, K) => { if (x <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (x <= K[i][0]) { const u = (x - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return lerp(K[i - 1][1], K[i][1], u * u * (3 - 2 * u)); } return K[K.length - 1][1]; };
const armLen = (h) => (h.UP + h.FORE) * h.opt.scale;
/** his own axes in the world (after the root is placed): forward, up, his left */
const axes = (h) => { const r = h.root; r.updateWorldMatrix(true, false); const e = r.matrixWorld.elements, s = 1 / (Math.hypot(e[0], e[1], e[2]) || 1); _l.set(e[0] * s, e[1] * s, e[2] * s); _u.set(e[4] * s, e[5] * s, e[6] * s); _f.set(e[8] * s, e[9] * s, e[10] * s); };
const face = (p, shout, t, sn) => { p.brow = 0.8; p.eye = 1.4; p.mouth = Math.max(p.mouth, shout * (0.55 + 0.3 * noise1(t * 5 + sn))); };
const lookAt = (h, p, look) => {
  if (!look) return; const r = h.root, dx = look.x - r.position.x, dz = look.z - r.position.z, yw = r.rotation.y, fwd = dx * Math.sin(yw) + dz * Math.cos(yw), side = dx * Math.cos(yw) - dz * Math.sin(yw);
  const ang = clamp(Math.atan2(side, Math.max(0.5, fwd)), -1.1, 1.1), down = clamp(Math.atan2(15 * h.opt.scale, Math.hypot(fwd, side) + 0.1), 0, 1.0);
  p.headY += ang * 0.65; p.twist += ang * 0.25; p.headP += down * 0.55;
};

/**
 * Standing where he is put, he throws what is in his hand. tau: seconds to the release (+ = before it). side: the hand (+1 his left).
 * Wind-up from tau 0.6 (the arm back and up, the weight on the back foot), the arm comes through from 0.14, follows through after.
 * out: the hand's place in the world (the thing rides there until tau = 0).  o: { t, dt, look, seed, shout }
 */
export function throwPose(h, tau, side, out, o = {}) {
  const p = h.pose, s = h.opt.scale, sn = o.seed ?? 1, t = o.t ?? 0;
  const wind = smooth((0.62 - tau) / 0.34), thr = smooth((0.14 - tau) / 0.17), fol = smooth((-0.05 - tau) / 0.5), w = wind * (1 - fol);
  HP.stand(p, t + sn, 1); face(p, o.shout ?? Math.max(w, 0.3), t, sn); lookAt(h, p, o.look);
  p.bend += -0.14 * wind * (1 - thr) + 0.34 * thr * (1 - fol); p.y -= 0.3 * w; p.lLk += 0.25 * w; p.lRk += 0.25 * w; p.gripL = p.gripR = 0.6;
  // (the other arm out in front for balance)
  { const k = side > 0 ? 'aR' : 'aL'; p[k + 'p'] = lerp(p[k + 'p'], 0.9 - 0.7 * thr, w); p[k + 'a'] = lerp(p[k + 'a'], 0.35, w); p[k + 'e'] = lerp(p[k + 'e'], 0.5, w); }
  h.apply(o.dt ?? 0); axes(h);
  const A = armLen(h), sh = wpos(h.j.arms[side > 0 ? 0 : 1].sh, _a);
  // back and high -> through, at head height, far forward -> down across the body
  const b0 = _b.copy(sh).addScaledVector(_f, -0.5 * A).addScaledVector(_u, 0.62 * A).addScaledVector(_l, side * 0.3 * A);
  const b1 = _c.copy(sh).addScaledVector(_f, 0.86 * A).addScaledVector(_u, 0.38 * A).addScaledVector(_l, side * 0.1 * A);
  const b2 = _d.copy(sh).addScaledVector(_f, 0.55 * A).addScaledVector(_u, -0.6 * A).addScaledVector(_l, -side * 0.25 * A);
  _p.copy(b0).lerp(b1, thr); _p.y += 0.2 * A * Math.sin(PI * thr); _p.lerp(b2, smooth((-0.02 - tau) / 0.22));
  armIK(h, side, _p, _b.copy(_l).multiplyScalar(side).addScaledVector(_u, -0.5).addScaledVector(_f, -0.4), w);
  return h.handPos(side, out);
}

/**
 * A man in a hurry whose foot has come down on something that slides. k: 0 (the foot lands on it) .. 1 (the back of his head
 * meets the floor); post: seconds since then. He stands at P0 (his feet) facing yaw when it begins. The foot that slipped shoots
 * out ahead and up, the other follows it, he is level in the air with his feet higher than his head and his arms going round,
 * and he comes down flat: shoulders and head first, the legs a moment after.
 * Lh: how far his head is from his feet (stood up).  -> out: where the head is (world)
 */
export function fallPose(h, k, post, P0, yaw, Lh, out, o = {}) {
  const p = h.pose, s = h.opt.scale, r = h.root, t = o.t ?? 0, sn = o.seed ?? 1, sd = o.foot ?? 1, D = legDims(h), leg = D.thigh + D.shin;
  HP.stand(p, t + sn, 0.3); p.mouth = 0.95 * (1 - smooth(post / 0.8)) + 0.25; p.brow = 1; p.eye = 1.6 - 1.2 * smooth((post - 0.1) / 0.3);
  const daze = smooth((post - 0.75) / 0.55);
  p.headP = kf(k, [[0, 0], [0.3, 0.35], [0.8, 0.3], [1, -0.25]]) + 0.2 * smooth(post / 0.6) + 0.55 * daze; p.headY += daze * 0.3 * Math.sin(t * 2.6 + sn); p.bend = kf(k, [[0, 0], [0.25, -0.18], [0.7, 0.2], [1, -0.08]]); p.lean = 0; p.y = 0;
  const th = kf(k, [[0, 0], [0.22, 0.4], [0.6, 1.3], [0.85, 1.74], [1, 1.63]]) - 0.07 * smooth(post / 0.25);      // (past level in the air: the feet are the highest thing of him)
  const hh = lerp(Lh, 1.25 * s, Math.pow(clamp(k), 1.7)), slide = 3 * s * (1 - (1 - clamp(k)) ** 2);
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  r.rotation.order = 'YXZ'; r.rotation.set(-th, yaw, 0);
  // (the head's height is the plan; the feet are wherever that leaves them - never under the floor)
  let y = hh - Lh * Math.cos(th); y = Math.max(y, 1.15 * s * smooth((th - 0.9) / 0.5)); y = lerp(y, 1.15 * s, smooth(post / 0.22)); if (post > 0) y += 0.75 * s * Math.sin(PI * clamp(post / 0.3)) * (1 - post / 0.6);      // (he bounces once off the floor)
  r.position.set(P0.x + fx * slide, y, P0.z + fz * slide);
  h.B.hips.position.x = 0; h.B.hips.position.z = 0;
  h.apply(o.dt ?? 0); axes(h);
  // the legs: straight down -> flung out in front of the hips (which is UP once he is on his back) -> dropped
  for (const sg of [sd, -sd]) {
    const kk = clamp(sg === sd ? k * 1.25 : (k - 0.14) * 1.3), pike = kf(kk, [[0, 0], [0.3, 1.25], [0.8, 1.0], [1, 0.5]]) * (1 - 0.8 * smooth((post - (sg === sd ? 0.02 : 0.1)) / 0.28)), spread = 1 + 0.9 * smooth(kk / 0.5);
    const tuck = daze * (sg === sd ? 1 : 0.8), hip = wpos(h.j.legs[sg > 0 ? 0 : 1].hip, _a), L = leg * (0.97 - 0.14 * Math.sin(PI * clamp(kk))) * (1 - 0.45 * tuck);      // (v56: dazed, he draws his knees up - his feet come back out of the waiter's sweep)
    _p.copy(hip).addScaledVector(_f, Math.sin(pike * (1 - tuck)) * L).addScaledVector(_u, -Math.cos(pike * (1 - tuck)) * L).addScaledVector(_l, sg * D.hipX * (spread - 1));
    if (k <= 0) _p.y = Math.max(_p.y, D.ank);
    legIK(h, sg, _p, _b.copy(_f).addScaledVector(_u, 0.35), null, 0);
  }
  // the arms (v55): thrown up as the floor goes, one wide circle forward (clutching at the air), flung wide on the floor;
  // then, dazed, a hand comes up to his forehead. (The elbows point out to the side all the way round: no flip of the IK.)
  const A = armLen(h), flat = smooth((k - 0.86) / 0.14), on = smooth(k / 0.3), dz = smooth((post - 0.75) / 0.55), free = -(o.tuck || 1);
  const hd = h.headPos(_d);
  for (const sg of [1, -1]) {
    const sh = wpos(h.j.arms[sg > 0 ? 0 : 1].sh, _a), ph = kf(k, [[0, -0.5], [0.42, 1.95], [0.7, 0.9], [0.9, -0.15]]) + (sg > 0 ? 0 : 0.35), R = 0.8 * A;
    _p.copy(sh).addScaledVector(_f, Math.cos(ph) * R * 0.8 + 0.1 * A).addScaledVector(_u, Math.sin(ph) * R).addScaledVector(_l, sg * 0.42 * A);
    _c.copy(sh).addScaledVector(_l, sg * 0.8 * A).addScaledVector(_u, 0.45 * A).addScaledVector(_f, 0.12 * A);
    if (o.tuck === sg) _c.copy(sh).addScaledVector(_l, -sg * 0.22 * A).addScaledVector(_u, -0.3 * A).addScaledVector(_f, 0.3 * A);      // (the arm on the mouse's side ends on his chest: nothing of him lies across the lane beside his head)
    _p.lerp(_c, flat);
    if (sg === free && dz > 0) { _c.copy(hd).addScaledVector(_f, 0.9 * s).addScaledVector(_u, 0.2 * s).addScaledVector(_l, sg * 0.5 * s); _p.lerp(_c, dz); }
    if (o.tuck === sg) _b.copy(_f).multiplyScalar(-1).addScaledVector(_l, sg * 0.25 * flat).addScaledVector(_l, sg * (1 - flat)).addScaledVector(_u, -0.35 * (1 - flat));      // (the tucked arm's elbow down on the floor by his side: never out across the mouse's lane)
    else _b.copy(_l).multiplyScalar(sg).addScaledVector(_u, -0.35);
    armIK(h, sg, _p, _b, on);
  }
  return h.headPos(out);
}
/** (v55) a pose cross-fade: snap the bones as they are now ... and after the next pose has been applied, blend from the snap
 *  (w 0 = the snap, 1 = the new pose). For a cut from one act to another (a walk to a fall) without a one-frame jump. */
const _q2 = new THREE.Quaternion();
export function poseSnap(h, snap) {
  const L = snap.L || (snap.L = Object.values(h.B).filter((b) => b && b.isBone).map((b) => [b, new THREE.Quaternion(), V()]));
  for (const e of L) { e[1].copy(e[0].quaternion); e[2].copy(e[0].position); }
  return snap;
}
export function poseBlend(snap, w) {
  if (!snap.L || w >= 1) return;
  for (const e of snap.L) { _q2.copy(e[0].quaternion); e[0].quaternion.copy(e[1]).slerp(_q2, w); e[0].position.lerp(e[2], 1 - w); }
}
/** put a root back upright (after fallPose) */
export function upright(h) { h.root.rotation.order = 'XYZ'; h.root.rotation.x = 0; h.root.rotation.z = 0; h.root.position.y = 0; }

/**
 * A waiter with a mop, standing beside the way. tti: seconds until its head crosses the middle lane. He draws it back and up
 * (his weight going with it), brings it down and SWEEPS it flat along the floor right across the way, and follows through.
 * across: the unit vector across the way from his side to the far one; along: the way's own direction. C: the point of the middle lane it crosses.
 * mop: an Object3D whose origin is the mop's head on the floor and +y its shaft (len long).  -> out: the head (world)
 */
export function mopPose(h, tti, C, across, along, mop, len, out, o = {}) {
  const p = h.pose, s = h.opt.scale, t = o.t ?? 0, sn = o.seed ?? 1, r = h.root;
  const wind = smooth((1.2 - tti) / 0.4), sw = clamp((0.16 - tti) / 0.32), fol = smooth((-0.16 - tti) / 0.45), idle = 1 - wind;
  // the head: beside his feet -> back, out and high -> down and flat across -> up on the far side
  // (v55: after the follow-through he hauls it back up over his own side - out of the way of the lens that comes on after the mouse)
  // (v55: after the follow-through he drags it back along the floor behind the mouse to his own side and lifts it there - never up
  // through the air the lens comes on through after the mouse)
  const lat = kf(tti, [[-1.3, -9.5], [-0.8, -7.5], [-0.55, -1], [-0.32, 4.8], [-0.16, 4.2], [0.16, -5.6], [0.45, -9.5], [0.8, -11.5], [1.25, -5.2]]);      // (- = his own side)
  const y = kf(tti, [[-1.3, 8], [-0.8, 1.5], [-0.55, 1.0], [-0.32, 2.6], [-0.2, 0.6], [0.16, 0.6], [0.45, 9], [0.8, 15.5], [1.25, 0.7]]);
  const ds = kf(tti, [[-1.3, -1], [-0.8, 0], [-0.55, 1.2], [-0.32, 1.6], [-0.16, 0.7], [0.16, -0.7], [0.45, -2.2], [0.8, -3.4], [1.25, -1]]);
  out.copy(C).addScaledVector(across, lat).addScaledVector(along, ds); out.y = y;
  HP.stand(p, t + sn, 1); face(p, 0.2 + 0.7 * wind, t, sn); lookAt(h, p, o.look);
  p.bend += 0.2 + 0.2 * wind * (1 - sw) + 0.25 * sw * (1 - fol); p.y -= 0.5 * wind; p.lLk += 0.3 * wind; p.lRk += 0.3 * wind; p.gripL = p.gripR = 1;
  h.apply(o.dt ?? 0); axes(h);
  // the shaft runs from the head up to between his hands, in front of his chest
  const top = _a.copy(r.position).addScaledVector(_u, 11.2 * s - 1.2 * s * wind).addScaledVector(_f, 2.4 * s);
  _d.copy(top).sub(out); const dl = _d.length() || 1; _d.multiplyScalar(1 / dl); top.copy(out).addScaledVector(_d, clamp(dl, 9.5, len - 2));
  if (mop) { mop.position.copy(out); mop.quaternion.setFromUnitVectors(UP, _d); mop.rotateY(Math.atan2(along.x, along.z)); }
  _p.copy(top).addScaledVector(_d, 0.4); armIK(h, 1, _p, _b.copy(_l).addScaledVector(_u, -0.6), 1);
  _p.copy(top).addScaledVector(_d, -4.4 * s); armIK(h, -1, _p, _b.copy(_l).multiplyScalar(-1).addScaledVector(_u, -0.6), 1);
  return out;
}

/** (v41) both hands to her cheeks (a scream) - after her act has posed her */
export function cheeksPose(h, t = 0) {
  axes(h); const s = h.opt.scale, hd = h.headPos(_c);
  for (const sg of [1, -1]) { _p.copy(hd).addScaledVector(_l, sg * 1.25 * s).addScaledVector(_u, (-0.35 + 0.05 * Math.sin(t * 19 + sg)) * s).addScaledVector(_f, 0.7 * s); armIK(h, sg, _p, _b.copy(_l).multiplyScalar(sg).addScaledVector(_u, -0.8), 1); }
}
/** (v41) one arm straight out at a point (he points at the mouse) */
export function pointPose(h, target, sg = -1) {
  axes(h); const sh = wpos(h.j.arms[sg > 0 ? 0 : 1].sh, _a);
  _p.copy(target).sub(sh).normalize().multiplyScalar(armLen(h) * 0.97).add(sh); armIK(h, sg, _p, _b.set(0, -1, 0), 1);
}
