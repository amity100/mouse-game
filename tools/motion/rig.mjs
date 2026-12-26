// The skeleton the clips are made for (src/world/human.js: 1 unit = 7 cm, limbs hang down -Y at identity, facing +Z, the LEFT side at +X).
// Clips store turns, so they play on every body; the lengths here only matter for contacts, and the runtime corrects those per body.
import { add, qmul, qrot } from './mathq.mjs';

export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'shL', 'elL', 'handL', 'clavR', 'shR', 'elR', 'handR', 'hipL', 'kneeL', 'ankleL', 'hipR', 'kneeR', 'ankleR'];
export const NB = BONES.length;
export const BI = Object.fromEntries(BONES.map((b, i) => [b, i]));
export const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 2, 9, 10, 11, 0, 13, 14, 0, 16, 17];
export const TRUNK = ['hips', 'spine', 'chest', 'neck', 'head'], ARM_L = ['clavL', 'shL', 'elL', 'handL'], ARM_R = ['clavR', 'shR', 'elR', 'handR'];
export const UPPER = ['spine', 'chest', 'neck', 'head', ...ARM_L, ...ARM_R], ARMS = [...ARM_L, ...ARM_R];

export const RIGS = {
  adult: {
    name: 'adult',
    off: [[0, 11.8, 0], [0, 1.5, 0], [0, 3.7, 0], [0, 3.95, 0.2], [0, 1.55, 0.2], [1.0, 3.2, 0.1], [2.4, -0.1, -0.1], [0, -4.8, 0], [0, -4.5, 0], [-1.0, 3.2, 0.1], [-2.4, -0.1, -0.1], [0, -4.8, 0], [0, -4.5, 0], [1.75, -0.5, 0], [0, -5.4, 0], [0, -5.2, 0], [-1.75, -0.5, 0], [0, -5.4, 0], [0, -5.2, 0]],
    thigh: 5.4, shin: 5.2, upper: 4.8, fore: 4.5, ankle: 0.7,          // ankle: its height over the floor when the sole lies flat
    sole: { heel: [0, -0.7, -1.3], ball: [0, -0.7, 1.75], toe: [0, -0.62, 2.9], half: 0.8 },
    head: { c: [0, 2.35, 0.25], r: 2.45 }, palm: [0, -1.5, 0.32],
    // the trunk as stacked ellipses (half width, front, back), in the frame of a bone; hands and arms stay out of it
    body: [['hips', -0.4, 3.0, 2.3, 2.7], ['spine', 0.6, 3.05, 2.55, 2.5], ['chest', 0.9, 3.15, 2.5, 2.3], ['chest', 2.6, 3.0, 2.1, 2.2]],
    thighR: 1.55, armR: 1.0, foreR: 0.72, handR: 0.42,
  },
  baby: {
    name: 'baby', big: 0.38, ext: 1.6,      // (ext: how far the wrist bends back; a small child lies flat on its hands)
    off: [[0, 4.7, 0], [0, 0.85, 0], [0, 1.35, 0], [0, 1.62, 0.1], [0, 0.62, 0.1], [0.35, 1.22, 0], [0.95, 0, 0], [0, -1.75, 0], [0, -1.45, 0], [-0.35, 1.22, 0], [-0.95, 0, 0], [0, -1.75, 0], [0, -1.45, 0], [0.8, -0.3, 0], [0, -2.15, 0], [0, -1.8, 0], [-0.8, -0.3, 0], [0, -2.15, 0], [0, -1.8, 0]],
    thigh: 2.15, shin: 1.8, upper: 1.75, fore: 1.45, ankle: 0.45,
    sole: { heel: [0, -0.45, -0.6], ball: [0, -0.45, 0.8], toe: [0, -0.4, 1.3], half: 0.42 },
    head: { c: [0, 1.5, 0.4], r: 2.05 }, palm: [0, -0.6, 0.15],
    body: [['hips', -0.2, 1.55, 1.3, 1.4], ['spine', 0.4, 1.5, 1.35, 1.25], ['chest', 0.5, 1.4, 1.15, 1.1]],
    thighR: 0.8, armR: 0.5, foreR: 0.42, handR: 0.25,
  },
};
export const LEG = (r) => r.thigh + r.shin;

/** forward kinematics: q = function (bone index) -> local turn, p = the hips' position. Fills P[], Q[] (arrays of 19) */
export function fk(rig, p, q, P = [], Q = [], from = 0, to = NB) {
  for (let b = from; b < to; b++) {
    const a = PARENT[b];
    if (a < 0) { P[b] = p.slice(); Q[b] = q(b); } else { P[b] = add(P[a], qrot(Q[a], rig.off[b])); Q[b] = qmul(Q[a], q(b)); }
  }
  return { P, Q };
}
