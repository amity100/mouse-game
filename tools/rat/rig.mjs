// TOPO's skeleton. 1 unit here = 7 cm / his size in the game (2.64): he stands with the hip joints 0.4 above the floor, nose to +z, floor y = 0.
// Trunk bones have no rest rotation, so their frames are the world's: easy to sculpt in, easy to pose.
//   hips - loin - spine - chest - neck - head          (three bends in the back: it arches, it does not hinge)
//   chest - scap - sh - el - hand - grip - gripT       (the shoulder blade slides on the ribs and carries the arm)
//   hips - hip - knee - ankle - toe                    (thigh forward, shin back, a long flat foot)
//   keelA (chest), belly (spine), keelB (loin), keelC (hips): the soft underside
//   "H" bones turn half as far as their joint, so shoulders, elbows, hips and knees keep their volume
//   tail0..tailN (rest: straight back) are moved by the game's rope, not by the pose
import { Rig } from '../sculpt/sdf.mjs';

export const HS = 1.22;                                  // the head is sculpted in its own units
export const TAIL = { n: 16, len: 1.66, r0: 0.057, r1: 0.01, root: [0, -0.008, -0.232] };        // (root: seen from the hips)
export const ARM = { up: 0.162, fore: 0.16 }, LEG = { thigh: 0.235, shin: 0.262, foot: 0.165 };
export const EYE = { x: 0.087, y: 0.05, z: 0.128, r: 0.052, yaw: 0.66, pitch: 0.02 };
export const HINGE = [0, -0.034, 0.045];                   // the jaw's hinge, head units
export const h3 = (x, y, z) => [x * HS, y * HS, z * HS];
export const jl = (x, y, z) => [x - HINGE[0], y - HINGE[1], z - HINGE[2]];      // head units -> the jaw bone's own
export const EAR = { at: [0.1, 0.104, -0.018], rot: [-0.24, 0.62, -0.62] };        // (left ear; the dish faces its own +z)
export const PAD = [0.034, -0.043, 0.262], NOSE = [0, 0.004, 0.324];

export function ratRig() {
  const b = [
    { name: 'hips', pos: [0, 0.4, -0.36] },
    { name: 'loin', parent: 'hips', pos: [0, 0.07, 0.13] },
    { name: 'spine', parent: 'loin', pos: [0, 0.02, 0.16] },
    { name: 'chest', parent: 'spine', pos: [0, -0.035, 0.17] },
    { name: 'neck', parent: 'chest', pos: [0, 0.015, 0.18] },
    { name: 'head', parent: 'neck', pos: [0, 0.045, 0.105] },
    { name: 'jaw', parent: 'head', pos: h3(...HINGE) },
    { name: 'tongue', parent: 'jaw', pos: h3(...jl(0, -0.075, 0.12)) },
    { name: 'nose', parent: 'head', pos: h3(NOSE[0], NOSE[1], NOSE[2] - 0.03) },
    // the underside of the trunk hangs on four bones, one under each joint of the back: standing on all fours it hangs down, upright the breast lies
    // in and the belly sags into a pear, upside down it all slides towards the chest (rat.js: sag). They carry the breath and the wobble too
    { name: 'keelA', parent: 'chest', pos: [0, -0.2, 0.1] }, { name: 'belly', parent: 'spine', pos: [0, -0.25, 0.02] }, { name: 'keelB', parent: 'loin', pos: [0, -0.27, 0.0] }, { name: 'keelC', parent: 'hips', pos: [0, -0.2, -0.02] },
    { name: 'knot', parent: 'chest', pos: [0, 0.25, -0.05] },               // the scarf's knot, on the nape
  ];
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    b.push({ name: 'ear' + S, parent: 'head', pos: h3(s * EAR.at[0], EAR.at[1], EAR.at[2]), rot: [EAR.rot[0], s * EAR.rot[1], s * EAR.rot[2]] });
    b.push({ name: 'earT' + S, parent: 'ear' + S, pos: [0, 0.15, 0] });      // the upper half of the shell: it flops after the lower
    b.push({ name: 'brow' + S, parent: 'head', pos: h3(s * 0.066, 0.124, 0.13) });
    b.push({ name: 'lidU' + S, parent: 'head', pos: h3(s * EYE.x, EYE.y, EYE.z), rot: [EYE.pitch, s * EYE.yaw, 0] });
    b.push({ name: 'lidD' + S, parent: 'head', pos: h3(s * EYE.x, EYE.y, EYE.z), rot: [EYE.pitch, s * EYE.yaw, 0] });
    b.push({ name: 'pad' + S, parent: 'head', pos: h3(s * PAD[0], PAD[1], PAD[2]) });          // whisker pad: sniffing, snarling, smiling
    b.push({ name: 'whisk' + S, parent: 'pad' + S, pos: h3(s * 0.018, 0.004, 0.0) });
    b.push({ name: 'cheek' + S, parent: 'head', pos: h3(s * 0.092, -0.05, 0.075) });
    b.push({ name: 'scap' + S, parent: 'chest', pos: [s * 0.062, 0.115, 0.055] });              // turns about its upper edge
    b.push({ name: 'shH' + S, parent: 'scap' + S, pos: [s * 0.05, -0.245, 0.085], rot: [0.6, 0, s * 0.1] });
    b.push({ name: 'sh' + S, parent: 'scap' + S, pos: [s * 0.05, -0.245, 0.085], rot: [0.6, 0, s * 0.1] });
    b.push({ name: 'elH' + S, parent: 'sh' + S, pos: [0, -ARM.up, 0], rot: [-1.0, 0, 0] });
    b.push({ name: 'el' + S, parent: 'sh' + S, pos: [0, -ARM.up, 0], rot: [-1.0, 0, 0] });
    b.push({ name: 'hand' + S, parent: 'el' + S, pos: [0, -ARM.fore, 0], rot: [0.4, 0, s * -0.1] });
    b.push({ name: 'grip' + S, parent: 'hand' + S, pos: [0, -0.008, 0.052] });
    b.push({ name: 'gripT' + S, parent: 'grip' + S, pos: [0, -0.001, 0.033] });
    b.push({ name: 'hipH' + S, parent: 'hips', pos: [s * 0.13, -0.04, 0.035], rot: [-1.0, s * 0.16, s * 0.1] });
    b.push({ name: 'hip' + S, parent: 'hips', pos: [s * 0.13, -0.04, 0.035], rot: [-1.0, s * 0.16, s * 0.1] });
    b.push({ name: 'kneeH' + S, parent: 'hip' + S, pos: [0, -LEG.thigh, 0], rot: [1.9, 0, 0] });
    b.push({ name: 'knee' + S, parent: 'hip' + S, pos: [0, -LEG.thigh, 0], rot: [1.9, 0, 0] });
    b.push({ name: 'ankle' + S, parent: 'knee' + S, pos: [0, -LEG.shin, 0], rot: [-0.9, s * -0.16, 0] });
    b.push({ name: 'toe' + S, parent: 'ankle' + S, pos: [0, -0.042, LEG.foot] });
  }
  for (let i = 0; i < TAIL.n; i++) b.push(i ? { name: 'tail' + i, parent: 'tail' + (i - 1), pos: [0, 0, -TAIL.len / TAIL.n] } : { name: 'tail0', parent: 'hips', pos: TAIL.root });
  return new Rig(b);
}
/** the same bone on the other side */
export const mirrorBone = (n) => (n.endsWith('L') ? n.slice(0, -1) + 'R' : n.endsWith('R') ? n.slice(0, -1) + 'L' : n);
