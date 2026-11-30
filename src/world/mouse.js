// Nino, the hero: a grown rat with a red neckerchief who has just stolen a wedge of cheese.
// His body is one continuous sculpted, skinned mesh with a combed coat of shell fur (built by tools/sculpt).
// Nothing is played back from files: every frame a pose is computed (body keys + feet placed by IK so they really
// stand on the ground), then springs add the things that trail behind - ears, scarf, whiskers, tail - and a small
// "acting" layer keeps the face alive: blinks, darting eyes, lids that follow the gaze, breathing.
import * as THREE from 'three';
import { Builder, G, VPBR } from '../engine/pbr.js';
import { makeCharMaterial } from '../engine/charmat.js';
import { makeEyeMaterial, eyeGeometry, aimEye } from '../engine/eyes.js';
import { Spring, clamp, lerp, smooth, noise1, ease, TAU } from '../engine/util.js';

const PINK = 0xe0a09c;

export const POSE_KEYS = [
  'hipY', 'hipZ', 'pitch', 'roll', 'yaw', 'squash', 'lean', 'twist', 'sway', 'headP', 'headY', 'headR',
  'aLp', 'aLa', 'aLe', 'aLt', 'aRp', 'aRa', 'aRe', 'aRt', 'gripL', 'gripR',
  'lLp', 'lLk', 'lLa', 'lRp', 'lRk', 'lRa',                                  // legs by angle (ik = 0)
  'ik', 'fLx', 'fLy', 'fLz', 'fLp', 'fRx', 'fRy', 'fRz', 'fRp',              // legs by foot placement (ik = 1): ball of the foot + heel lift
  'earB', 'earS', 'eye', 'brow', 'mouth', 'lookX', 'lookY', 'squint',
  'chRx', 'chRy', 'chRz', 'chX', 'chY', 'chZ', 'tailUp',
  'hL', 'hR', 'gLx', 'gLy', 'gLz', 'gRx', 'gRy', 'gRz', 'wristL', 'wristR',      // hands holding the cheese (h = 1): where each wrist goes, in the cheese's own space
];
export function makePose() { const p = {}; for (const k of POSE_KEYS) p[k] = 0; p.squash = 1; p.eye = 1; p.hipY = 0.5; return p; }
export function copyPose(a, b) { for (const k of POSE_KEYS) a[k] = b[k]; return a; }
export function mixPose(out, a, b, t) { for (const k of POSE_KEYS) out[k] = a[k] + (b[k] - a[k]) * t; return out; }

// ------------------------------------------------------------------ poses
// The cheese lives in the space of his chest; whichever hands are "on" it (hL / hR) are placed on it by IK.
// carry = slung over the left shoulder like a sack, lying on his back - so the player, who runs behind him, always sees the prize.
function carry(p, bounce = 0, flat = 0) {
  p.chX = 0.1; p.chY = 0.045 + bounce * 0.012; p.chZ = -0.275 + flat * 0.03; p.chRx = -0.95 - flat * 0.45; p.chRy = 0.22; p.chRz = 0.12;
  p.hL = 1; p.gLx = 0.03; p.gLy = 0.05; p.gLz = 0.16; p.wristL = -0.5; p.gripL = 0.9;
  p.aLp = 2.3; p.aLa = 0.5; p.aLe = 2.3; p.aLt = 0;                 // (only seen while blending in and out of IK)
  p.hR = 0; p.gRx = -0.15; p.gRy = 0; p.gRz = 0; p.wristR = 0;
}
// clutch = hugged to the chest with both paws
function clutch(p, x = 0, y = 0.0, z = 0.25) {
  p.chX = x; p.chY = y; p.chZ = z; p.chRx = 0.25; p.chRy = 0.5; p.chRz = 0;
  p.hL = 1; p.hR = 1; p.gLx = 0.17; p.gLy = -0.05; p.gLz = -0.03; p.gRx = -0.1; p.gRy = -0.06; p.gRz = 0.13; p.wristL = 0.3; p.wristR = 0.3; p.gripL = 0.5; p.gripR = 0.5;
  p.aLp = 0.9; p.aLa = 0.3; p.aLe = 2.0; p.aLt = -0.7; p.aRp = 0.9; p.aRa = 0.3; p.aRe = 2.0; p.aRt = 0.7;
}
function feet(p, on = 1) { p.ik = on; p.fLx = 0; p.fLy = 0; p.fLz = 0; p.fLp = 0; p.fRx = 0; p.fRy = 0; p.fRz = 0; p.fRp = 0; }
function legsFK(p, lp, lk, la, rp = lp, rk = lk, ra = la) { p.ik = 0; p.lLp = lp; p.lLk = lk; p.lLa = la; p.lRp = rp; p.lRk = rk; p.lRa = ra; }
// one foot through a running stride. u: 0..1, 0 = the moment it strikes. Returns [forward, height, heel lift]
function stride(u, len, lift) {
  u = ((u % 1) + 1) % 1;
  const S = 0.36;                                                  // share of the stride spent on the ground
  if (u < S) { const s = u / S; return [len * (0.5 - s), 0, 0.12 + 0.86 * Math.pow(s, 2.4)]; }
  const w = (u - S) / (1 - S);
  const z = len * (-0.5 + smooth(w) + 0.07 * Math.sin(Math.PI * w) * w);
  const y = lift * Math.pow(Math.sin(Math.PI * Math.pow(w, 0.78)), 1.1);
  const fp = w < 0.16 ? lerp(0.98, 1.3, smooth(w / 0.16)) : w < 0.76 ? lerp(1.3, -0.28, smooth((w - 0.16) / 0.6)) : lerp(-0.28, 0.12, smooth((w - 0.76) / 0.24));
  return [z, y, fp];
}
export const POSES = {
  // phase: radians, one full cycle = two steps (0 = the left foot strikes)
  run(p, ph, k = 1) {
    const c = Math.cos(ph), s = Math.sin(ph), u = ph / TAU;
    const L = stride(u, 0.7 * k, 0.21), R = stride(u + 0.5, 0.7 * k, 0.21);
    p.ik = 1; p.fLx = -0.03; p.fLz = L[0] + 0.02; p.fLy = L[1]; p.fLp = L[2]; p.fRx = 0.03; p.fRz = R[0] + 0.02; p.fRy = R[1]; p.fRp = R[2];
    p.hipY = 0.452 - 0.04 * Math.cos(2 * (ph - 1.13)) * k; p.hipZ = 0.02;
    p.pitch = 0; p.roll = 0; p.yaw = 0; p.squash = 1 + 0.03 * Math.cos(2 * (ph - 1.13) + 0.9);
    p.lean = 0.6; p.twist = 0.5 * c * k; p.sway = 0.1 * s * k;
    p.headP = -0.6 + 0.045 * Math.cos(2 * ph + 0.4); p.headY = -0.42 * c * k; p.headR = -0.04 * s;
    carry(p, Math.cos(2 * ph + 0.6));
    p.aRp = 0.2 + 1.0 * c * k; p.aRa = 0.22; p.aRe = 1.45 - 0.35 * c; p.aRt = 0.15; p.gripR = 0.45;
    p.earB = 0.6 + 0.07 * Math.cos(2 * ph + 1); p.earS = 0.08;
    p.eye = 1.14; p.brow = -0.12; p.mouth = 0.1 + 0.07 * Math.cos(2 * ph); p.lookX = 0; p.lookY = 0.05; p.squint = 0; p.tailUp = 0.38;
  },
  // u: 0..1 through the jump, vy: +1 rising .. -1 falling
  air(p, u, vy) {
    const rise = clamp(vy), fall = clamp(-vy), apex = 1 - Math.abs(vy);
    p.hipY = 0.5; p.hipZ = 0; p.pitch = -0.26 * rise + 0.28 * fall; p.roll = 0; p.yaw = 0;
    p.squash = 1 + 0.18 * rise - 0.02 * apex + 0.07 * fall;
    p.lean = 0.3 + 0.15 * apex; p.twist = 0; p.sway = 0;
    p.headP = -0.3 - 0.2 * fall; p.headY = 0; p.headR = 0;
    // the cheese floats off his back for a moment; the free arm is flung up for balance
    carry(p, 0); p.chY += 0.05 * apex + 0.03 * fall; p.chZ -= 0.03 * apex;
    p.aRp = 0.6 + 1.9 * rise + 2.3 * apex + 1.2 * fall; p.aRa = 0.5 + 0.3 * apex; p.aRe = 0.7 - 0.3 * apex; p.aRt = 0; p.gripR = 0.1;
    // legs: push off long, tuck at the top, reach for the ground
    legsFK(p, 0.1 * rise + 1.5 * apex + 0.95 * fall, 0.35 * rise + 2.1 * apex + 0.9 * fall, -0.9 * rise + 0.2 * apex + 0.1 * fall,
      -0.45 * rise + 1.2 * apex + 0.7 * fall, 0.5 * rise + 2.3 * apex + 0.7 * fall, -0.9 * rise + 0.2 * apex + 0.1 * fall);
    p.earB = 0.2 + 0.7 * rise - 0.45 * fall; p.earS = 0.1 + 0.25 * fall;
    p.eye = 1.2; p.brow = -0.15; p.mouth = 0.6; p.lookX = 0; p.lookY = 0.1 - 0.4 * fall; p.squint = 0; p.tailUp = 0.2 + 0.6 * fall;
  },
  // belly slide: u 0..1
  slide(p, u) {
    const inn = ease.outCubic(clamp(u / 0.22)), out = smooth((u - 0.8) / 0.2), k = inn * (1 - out);
    p.hipY = lerp(0.45, 0.2, k); p.hipZ = 0.08 * k; p.pitch = 1.3 * k; p.roll = 0; p.yaw = 0; p.squash = 1 - 0.08 * k;
    p.lean = lerp(0.6, 0.1, k); p.twist = 0; p.sway = 0;
    p.headP = lerp(-0.5, -1.2, k); p.headY = 0; p.headR = 0;
    carry(p, 0, k);                                                    // the cheese is pressed flat against his back
    p.aRp = lerp(0.3, 2.85, k); p.aRa = 0.25; p.aRe = lerp(1.4, 0.2, k); p.aRt = 0; p.gripR = 0.2;
    legsFK(p, lerp(0.7, 0.12, k), lerp(1.2, 0.25, k), lerp(0.4, -1.0, k), lerp(0.5, -0.05, k), lerp(1.2, 0.45, k), lerp(0.4, -1.0, k));
    p.ik = 1 - clamp(k * 4);
    p.fLx = 0; p.fLy = 0; p.fLz = 0; p.fLp = 0; p.fRx = 0; p.fRy = 0; p.fRz = 0; p.fRp = 0;
    p.earB = lerp(0.6, 1.1, k); p.earS = 0.2 * k; p.eye = 0.9; p.brow = 0.45; p.mouth = 0.15; p.lookX = 0; p.lookY = 0.25 * k; p.squint = 0.4 * k; p.tailUp = 0.9 * k;
  },
  // standing still: breathing, shifting his weight, sniffing
  idle(p, t) {
    const b = Math.sin(t * 2.2), sh = Math.sin(t * 0.7);
    feet(p);
    p.hipY = 0.5 + 0.006 * b; p.hipZ = 0; p.pitch = 0; p.roll = 0; p.yaw = 0; p.squash = 1 + 0.012 * b;
    p.lean = 0.16 + 0.015 * b; p.twist = 0.06 * sh; p.sway = 0.1 * sh;
    const sniff = smooth(Math.sin(t * 0.9 + 1) * 3 - 1.8);
    p.headP = -0.05 + 0.035 * Math.sin(t * 11) * sniff - 0.1 * sniff; p.headY = 0.28 * Math.sin(t * 0.8) * (1 - sniff); p.headR = 0.05 * Math.sin(t * 0.55);
    carry(p, 0);
    p.aRp = 0.1 + 0.03 * b; p.aRa = 0.3; p.aRe = 0.5; p.aRt = 0.55; p.gripR = 0.45;         // the free arm hangs loose at his side
    p.earB = 0.08 + 0.04 * b; p.earS = 0; p.eye = 1; p.brow = 0; p.mouth = 0; p.lookX = 0.3 * Math.sin(t * 0.8); p.lookY = 0; p.squint = 0; p.tailUp = 0.12;
  },
  // caught in the act: frozen, eyes like saucers, cheese clutched to the chest
  freeze(p, t) {
    const sh = Math.sin(t * 55) * 0.01;
    feet(p); p.fLz = 0.02; p.fRz = -0.03; p.fLp = 0.25; p.fRp = 0.25;
    p.hipY = 0.545; p.hipZ = -0.02; p.pitch = -0.06; p.roll = sh; p.yaw = 0; p.squash = 1.06;
    p.lean = -0.05; p.twist = 0; p.sway = 0; p.headP = -0.1; p.headY = 0; p.headR = 0;
    clutch(p);
    p.earB = -0.25; p.earS = 0.2; p.eye = 1.5; p.brow = -0.55; p.mouth = 0.45; p.lookX = 0; p.lookY = 0.3; p.squint = 0; p.tailUp = 1.2;
  },
  // reaching out to grab the cheese (k: 0 = hands at sides, 1 = full reach)
  reach(p, t, k = 1) {
    POSES.idle(p, t);
    p.lean = 0.16 + 0.4 * k; p.headP = -0.05 - 0.3 * k; p.headY = 0; p.hipY = 0.5 - 0.02 * k; p.fLp = 0.3 * k; p.fRp = 0.3 * k;
    p.hL = 0; p.hR = 0; p.aRp = lerp(0.2, 1.55, k); p.aRe = lerp(0.75, 0.3, k); p.aLp = lerp(0.25, 1.45, k); p.aLe = lerp(0.8, 0.35, k); p.aLa = 0.2; p.aLt = 0; p.aRa = 0.2; p.gripL = 0.1; p.gripR = 0.1;
    p.eye = 1.15; p.brow = -0.2; p.mouth = 0.3 * k; p.earB = -0.05; p.lookY = -0.1;
  },
  // knocked silly / tumbling: generic ragdoll-ish spread
  tumble(p, t) {
    p.hipY = 0.5; p.hipZ = 0; p.pitch = 0; p.roll = 0; p.yaw = 0; p.squash = 1; p.lean = 0.1; p.twist = 0.3 * Math.sin(t * 9); p.sway = 0;
    p.headP = 0.2 * Math.sin(t * 11); p.headY = 0.4 * Math.sin(t * 7); p.headR = 0;
    clutch(p, 0, 0.02, 0.24);                                           // whatever happens, he does not let go of it
    p.chRz = 0.2 * Math.sin(t * 10);
    legsFK(p, 0.7 + 0.6 * Math.sin(t * 14), 1.1, 0.2, 0.7 + 0.6 * Math.cos(t * 13), 1.1, 0.2);
    p.earB = 0.3 * Math.sin(t * 10); p.earS = 0.3; p.eye = 1.45; p.brow = -0.5; p.mouth = 0.9; p.lookX = Math.sin(t * 9) * 0.5; p.lookY = Math.cos(t * 8) * 0.5; p.squint = 0; p.tailUp = 0.5;
  },
  // sitting dazed on the floor (after a hit)
  dazed(p, t) {
    p.hipY = 0.19; p.hipZ = 0; p.pitch = -0.22; p.roll = 0.08 * Math.sin(t * 3); p.yaw = 0; p.squash = 0.96; p.lean = -0.1; p.twist = 0; p.sway = 0.06 * Math.sin(t * 3);
    p.headP = 0.15; p.headY = 0.3 * Math.sin(t * 3); p.headR = 0.25 * Math.cos(t * 3);
    clutch(p, 0.02, -0.06, 0.24); p.hR = 0; p.aRp = 0.2; p.aRa = 0.5; p.aRe = 0.3; p.aRt = 0; p.gripR = 0.2;
    legsFK(p, 1.5, 0.3, -0.5);
    p.earB = 0.5; p.earS = 0.5; p.eye = 0.55; p.brow = -0.3; p.mouth = 0.4; p.lookX = Math.sin(t * 6); p.lookY = Math.cos(t * 6); p.squint = 0; p.tailUp = 0;
  },
  // triumphant leap (final frame through the doors)
  hero(p, t) {
    p.hipY = 0.5; p.hipZ = 0; p.pitch = 0.5; p.roll = 0; p.yaw = 0; p.squash = 1.1; p.lean = 0.1; p.twist = 0.2; p.sway = 0;
    p.headP = -0.6; p.headY = 0; p.headR = 0;
    carry(p, 0); p.aRp = 2.6; p.aRa = 0.35; p.aRe = 0.25; p.aRt = 0; p.gripR = 1;       // fist in the air
    legsFK(p, 1.45, 2.0, 0.1, -0.75, 0.5, -0.9);
    p.earB = 0.9; p.earS = 0.1; p.eye = 1.1; p.brow = 0.5; p.mouth = 0.8; p.lookX = 0; p.lookY = 0; p.squint = 0.2; p.tailUp = 0.6;
  },
};

// ------------------------------------------------------------------ the character
export class Mouse {
  constructor(models, { tier = 'high' } = {}) {
    const root = this.root = new THREE.Group(); root.name = 'mouse';
    this.size = 1.2; root.scale.setScalar(this.size);
    this.pivot = new THREE.Group(); root.add(this.pivot);
    const N = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
    const put = (node, fn, mat = VPBR) => { const b = new Builder(); fn(b); const m = b.mesh(mat); node.add(m); return m; };

    // ---- skeleton + skin (two levels of detail share one skeleton)
    const mdl = models.get('mouse'), sk = mdl.bones(), B = this.B = sk.byName, X = this.X = mdl.meta.extra, HS = X.HS;
    this.pivot.add(sk.roots[0]);
    this.pivot.updateMatrixWorld(true);
    this.skeleton = new THREE.Skeleton(sk.list);
    // measurements taken from the rest pose (so the sculpt can change without touching this file)
    const inv = new THREE.Matrix4().copy(this.pivot.matrixWorld).invert(), at = (b) => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv);
    this.HIP = B.hips.position.clone();
    this.leg = { a: B.kneeL.position.length(), b: B.ankleL.position.length(), toeY: -B.toeL.position.y, foot: B.toeL.position.z, joint: B.hipL.position.clone(), home: at(B.toeL) };
    this.arm = { a: B.elL.position.length(), b: B.handL.position.length() };
    this.comb = { value: new THREE.Vector3(0, -0.2, 0) };
    const furOnly = (g) => {            // the shells only need the furry part of the body
      const f = g.attributes.aMisc, ix = g.index.array, out = [];
      for (let i = 0; i < ix.length; i += 3) if (f.getZ(ix[i]) > 0.004 || f.getZ(ix[i + 1]) > 0.004 || f.getZ(ix[i + 2]) > 0.004) out.push(ix[i], ix[i + 1], ix[i + 2]);
      const c = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) c.setAttribute(k, a);
      c.setIndex(out); c.boundingSphere = g.boundingSphere; c.boundingBox = g.boundingBox; return c;
    };
    const build = (model, shells, len, density) => {
      const g = model.geometry(), gf = furOnly(g), grp = new THREE.Group();
      for (let i = 0; i <= shells; i++) {
        const mat = makeCharMaterial({ fur: { shell: i / shells, len, density, lean: 1.0, comb: this.comb } });
        const m = new THREE.SkinnedMesh(i === 0 ? g : gf, mat); m.bind(this.skeleton, new THREE.Matrix4());
        m.frustumCulled = false; m.castShadow = i === 0; m.receiveShadow = true; m.renderOrder = i;
        grp.add(m);
      }
      this.pivot.add(grp); return grp;
    };
    const low = tier === 'low';
    this.lodHi = build(mdl, low ? 6 : tier === 'med' ? 10 : 14, 0.05, 150);
    this.lodLo = build(models.get('mouse.lo'), low ? 4 : tier === 'med' ? 6 : 7, 0.054, 120);
    this.setDetail(false);

    // ---- eyes: fixed glossy spheres; the shader paints iris and pupil where he is looking
    this.eyes = [];
    for (const e of X.eyes) {
      const mat = makeEyeMaterial({ iris: 0x5a3a16, iris2: 0xa8742a, irisR: 0.78, pupil: 0.42, sclera: 0xe9e2d8, veins: 0.35 });
      const eye = new THREE.Mesh(eyeGeometry(), mat); eye.position.fromArray(e.pos); eye.rotation.set(e.rot[0], e.rot[1], 0); eye.scale.setScalar(e.r);
      B.head.add(eye); this.eyes.push({ mat, s: e.s });
    }
    // ---- incisors
    // (small, and set back under the lip: they show when he opens his mouth, not all the time)
    put(B.head, (b) => { for (const s of [1, -1]) b.add(G.rbox(0.0105 * HS, 0.024 * HS, 0.009 * HS, 0.0035, 2), { pos: [X.teeth.upper[0] + s * 0.007 * HS, X.teeth.upper[1], X.teeth.upper[2]], rot: [0.2, 0, 0], color: 0xf0e2b4, color2: 0xfff6e2, rough: 0.22 }); });
    put(B.jaw, (b) => { for (const s of [1, -1]) b.add(G.rbox(0.01 * HS, 0.024 * HS, 0.009 * HS, 0.003, 2), { pos: [X.teeth.lower[0] + s * 0.0058 * HS, X.teeth.lower[1], X.teeth.lower[2]], rot: [-0.25, 0, 0], color: 0xf0e2b4, rough: 0.22 }); });
    // ---- whiskers: long ones on the muzzle, a couple over each eye
    this.whiskers = [];
    for (const wk of X.whiskers) {
      const s = wk.s, w = N(B.head, wk.pos[0], wk.pos[1], wk.pos[2]);
      put(w, (b) => {
        for (let i = 0; i < 8; i++) {
          const row = i % 4, col = Math.floor(i / 4), up = (row - 1.5) * 0.24, len = (0.3 + (row === 1 || row === 2 ? 0.09 : 0) - col * 0.07) * HS;
          b.push([0, (row - 1.5) * 0.013 * HS, -col * 0.035 * HS], [0, s * (-0.3 - col * 0.2), s * (Math.PI / 2) * -1 + s * up], 1);
          b.add(G.cyl(0.0006, 0.0024, len, 4), { pos: [0, len / 2, 0], color: 0xece8ee, rough: 0.35 });
          b.pop();
        }
      });
      this.whiskers.push(w);
    }
    for (const br of X.brows) put(B['brow' + (br.s > 0 ? 'L' : 'R')], (b) => {
      const o = B['brow' + (br.s > 0 ? 'L' : 'R')].position;
      for (let i = 0; i < 2; i++) { const len = (0.085 - i * 0.02) * HS; b.push([br.pos[0] - o.x, br.pos[1] - o.y, br.pos[2] - o.z], [-0.95 - i * 0.3, 0, br.s * (-0.75 - i * 0.3)], 1); b.add(G.cyl(0.0005, 0.0018, len, 4), { pos: [0, len / 2, 0], color: 0xece8ee, rough: 0.35 }); b.pop(); }
    });
    // ---- the cheese (rides in his left paw)
    this.cheese = N(B.chest);
    const cg = models.get('cheese').geometry();
    cg.deleteAttribute('skinIndex'); cg.deleteAttribute('skinWeight');
    const cm = new THREE.Mesh(cg, makeCharMaterial({}));
    cm.scale.setScalar(0.5); cm.position.set(0, -0.1, 0); cm.castShadow = true; this.cheese.add(cm);      // centred, so the pose turns it about its middle
    this.cheeseGeo = models.get('cheese.lo').geometry(); this.cheeseGeo.deleteAttribute('skinIndex'); this.cheeseGeo.deleteAttribute('skinWeight');

    // ---- tail: a simulated rope skinned every frame; it grows out of the sculpted root
    this.tailN = 24; this.tailSides = 10; this.tailLen = 1.75;
    this.tailP = []; for (let i = 0; i < this.tailN; i++) this.tailP.push(new THREE.Vector3());
    const tg = new THREE.BufferGeometry(), vc = this.tailN * this.tailSides + 1;
    tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vc * 3), 3).setUsage(THREE.DynamicDrawUsage));
    tg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(vc * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const col = new Float32Array(vc * 3), pbr = new Float32Array(vc * 3), misc = new Uint8Array(vc * 4), c = new THREE.Color(), c2 = new THREE.Color(0x8f8a8c);
    for (let i = 0; i < vc; i++) {
      const ring = Math.floor(i / this.tailSides), u = ring / (this.tailN - 1);
      c.set(PINK).multiplyScalar(0.9 + 0.1 * (ring % 2)).lerp(c2, 0.55 * (1 - smooth(u / 0.16)));       // furry grey where it leaves the body
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; pbr[i * 3] = 0.5;
      misc[i * 4] = 255; misc[i * 4 + 1] = 90; misc[i * 4 + 3] = 255;
    }
    tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.setAttribute('aPbr', new THREE.BufferAttribute(pbr, 3)); tg.setAttribute('aMisc', new THREE.BufferAttribute(misc, 4, true));
    const idx = [];
    for (let i = 0; i < this.tailN - 1; i++) for (let j = 0; j < this.tailSides; j++) {
      const a = i * this.tailSides + j, b2 = i * this.tailSides + (j + 1) % this.tailSides, c3 = a + this.tailSides, d = b2 + this.tailSides;
      idx.push(a, c3, b2, b2, c3, d);
    }
    const last = (this.tailN - 1) * this.tailSides;
    for (let j = 0; j < this.tailSides; j++) idx.push(last + j, vc - 1, last + (j + 1) % this.tailSides);
    tg.setIndex(idx);
    this.tail = new THREE.Mesh(tg, makeCharMaterial({ detail: 0.5, detailScale: 90 })); this.tail.frustumCulled = false; this.tail.castShadow = true;
    this.tailReady = false;

    // ---- animation state
    this.pose = makePose(); this.from = makePose(); this.target = makePose();
    POSES.idle(this.pose, 0); copyPose(this.from, this.pose);
    this.blend = 0; this.blendDur = 0.12;
    this.state = 'idle'; this.time = 0; this.phase = 0;
    this.sq = new Spring(260, 15, 0);
    this.earSp = [new Spring(90, 9, 0), new Spring(90, 9, 0)];
    this.earSide = new Spring(110, 10, 0);
    this.scarf = [new Spring(60, 7, 0), new Spring(52, 6, 0)];
    this.scarfSide = new Spring(50, 6, 0);
    this.whisk = new Spring(180, 9, 0);
    this.bank = new Spring(150, 17, 0);
    this.nod = new Spring(120, 11, 0);                 // the head dips after a landing and settles
    this.chSp = new Spring(150, 9, 0);                 // the cheese bounces on his back
    this.combV = new THREE.Vector3();
    this.blinkT = 2; this.blink = 0; this.dartT = 1; this.dart = new THREE.Vector2(); this.dartTo = new THREE.Vector2();
    this.lastPos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.first = true;
    this.override = null;
    this.lookBack = 0; this.lookK = 0;                 // -1..1: glance over a shoulder at whoever is chasing him
    this.flinchK = 0; this.flinchDir = 0;              // a near miss: ears flat, eyes wide, the body shies away
    this.cheeseVisible = true;
    this.squashExtra = 1;
    this.apply(0, {});
  }

  addTo(scene) { scene.add(this.root); scene.add(this.tail); }
  /** close-ups get the dense mesh and thick fur; the chase uses the light one */
  setDetail(hi) { this.detail = hi; this.lodHi.visible = hi; this.lodLo.visible = !hi; }

  setState(name, dur = 0.11) {
    if (name === this.state) return;
    copyPose(this.from, this.pose); this.blend = 1; this.blendDur = Math.max(0.001, dur);
    this.state = name; this.stateTime = 0;
  }
  land(strength = 1) { this.sq.kick(-3.2 * strength); this.nod.kick(4.5 * strength); this.chSp.kick(-0.9 * strength); }
  bump(strength = 1) { this.sq.kick(2.0 * strength); this.whisk.kick(8 * strength); }
  /** something just missed him. dir: -1 / +1 = which side it came from (he shies the other way) */
  flinch(strength = 1, dir = 0) { this.flinchK = Math.min(1.2, Math.max(this.flinchK, strength)); this.flinchDir = dir; this.sq.kick(-1.5 * strength); this.whisk.kick(6 * strength); this.nod.kick(2.2 * strength); this.blink = 0; }

  update(dt, params = {}) {
    this.time += dt; this.stateTime = (this.stateTime || 0) + dt;
    const P = POSES, t = this.target, st = this.state;
    if (st === 'run') { this.phase += dt * (params.runRate ?? 20); P.run(t, this.phase, params.intensity ?? 1); }
    else if (st === 'air') P.air(t, params.u ?? 0, params.vy ?? 0);
    else if (st === 'slide') P.slide(t, params.u ?? 0);
    else if (st === 'freeze') P.freeze(t, this.time);
    else if (st === 'reach') P.reach(t, this.time, params.k ?? 1);
    else if (st === 'tumble') P.tumble(t, this.time);
    else if (st === 'dazed') P.dazed(t, this.time);
    else if (st === 'hero') P.hero(t, this.time);
    else P.idle(t, this.time);
    if (this.override) this.override(t, dt, this.time);
    // acting layers on top of whatever he is doing
    this.lookK += (this.lookBack - this.lookK) * (1 - Math.exp(-(this.lookBack ? 13 : 8) * dt));
    if (Math.abs(this.lookK) > 0.003 && (st === 'run' || st === 'air')) {
      const k = this.lookK, a = Math.abs(k);
      t.headY = t.headY * (1 - a) + k * 1.55; t.twist = t.twist * (1 - 0.5 * a) + k * 0.42; t.headP += 0.42 * a; t.headR += k * 0.12; t.lookX += k * 0.75; t.lookY += 0.12 * a;
      t.eye += 0.2 * a; t.brow -= 0.3 * a; t.earB -= 0.25 * a; t.mouth += 0.25 * a;
    }
    if (this.flinchK > 0) {
      this.flinchK = Math.max(0, this.flinchK - dt * 2.6);
      const e = Math.min(1, this.flinchK) ** 2, d = this.flinchDir;
      t.earB += 0.8 * e; t.earS += 0.35 * e; t.eye += 0.4 * e; t.brow -= 0.55 * e; t.mouth += 0.55 * e; t.squint *= 1 - e;
      t.sway -= d * 0.45 * e; t.headR -= d * 0.3 * e; t.roll -= d * 0.16 * e; t.headP += 0.18 * e; t.lookX += d * 0.6 * e; t.squash *= 1 - 0.1 * e; t.tailUp += 0.5 * e;
    }
    if (this.blend > 0) {
      this.blend = Math.max(0, this.blend - dt / this.blendDur);
      mixPose(this.pose, t, this.from, smooth(this.blend));
    } else copyPose(this.pose, t);
    this.apply(dt, params);
  }

  apply(dt, params = {}) {
    const p = this.pose, lat = params.lateral || 0, B = this.B;
    if (this.restPose) { this.updateFace(dt, p); this.root.updateMatrixWorld(true); this.updateTail(dt, p, 0); return; }
    this.root.updateMatrixWorld(true);
    const wp = _v1.setFromMatrixPosition(this.root.matrixWorld);
    if (this.first) { this.lastPos.copy(wp); this.first = false; }
    if (dt > 1e-5) this.vel.copy(wp).sub(this.lastPos).divideScalar(dt);
    this.lastPos.copy(wp);
    const vy = clamp(this.vel.y / 14, -1.5, 1.5);

    this.sq.target = 0; this.sq.step(dt);
    this.nod.target = 0; this.nod.step(dt);
    this.bank.target = clamp(lat * 0.055, -0.5, 0.5); this.bank.step(dt);
    const sqv = clamp(p.squash * (1 + this.sq.x) * this.squashExtra, 0.05, 1.8), inv = 1 / Math.sqrt(Math.max(0.2, sqv));
    this.pivot.scale.set(inv, sqv, inv);
    this.pivot.rotation.set(p.pitch, p.yaw + this.bank.x * 0.5, p.roll - this.bank.x, 'YXZ');
    // trunk: the lean is shared along the spine so the back curves instead of hinging
    B.hips.position.set(this.HIP.x, this.HIP.y * (p.hipY / 0.5), this.HIP.z + p.hipZ * 1.2);
    B.hips.rotation.set(p.lean * 0.12, p.twist * -0.25, p.sway * -0.3, 'YXZ');
    B.spine.rotation.set(p.lean * 0.38, p.twist * 0.45, p.sway * 0.6, 'YXZ');
    B.chest.rotation.set(p.lean * 0.5, p.twist * 0.8, p.sway * 0.7, 'YXZ');
    const nod = clamp(this.nod.x, -0.5, 0.5);
    B.neck.rotation.set(p.headP * 0.4 + nod * 0.4, p.headY * 0.4, p.headR * 0.4 + this.bank.x * 0.2, 'YXZ');
    B.head.rotation.set(p.headP * 0.6 + nod * 0.6, p.headY * 0.6, p.headR * 0.6 + this.bank.x * 0.3, 'YXZ');
    B.jaw.rotation.x = p.mouth * 0.5;                      // (the sculpt's rest pose is the mouth shut)

    this.chSp.target = 0; this.chSp.step(dt);
    if (!this.cheeseVisible && p.hL > 0.5 && p.hR < 0.5) { p.aLp = p.aRp; p.aLa = p.aRa; p.aLe = p.aRe; p.aLt = -p.aRt; p.gripL = p.gripR; }     // nothing on his back yet: both arms hang loose
    this.cheese.visible = this.cheeseVisible;
    this.cheese.position.set(p.chX, p.chY + clamp(this.chSp.x, -0.03, 0.08), p.chZ); this.cheese.rotation.set(p.chRx + this.chSp.x * 1.5, p.chRy, p.chRz, 'YXZ');
    this.cheese.updateMatrix();
    for (const [L, s] of SIDES) {
      const left = s > 0, pitch = left ? p.aLp : p.aRp, abd = left ? p.aLa : p.aRa, elb = left ? p.aLe : p.aRe, tw = left ? p.aLt : p.aRt, grip = left ? p.gripL : p.gripR;
      const sh = B['sh' + L]; sh.rotation.order = 'YZX'; sh.rotation.set(-pitch, tw, s * abd);
      B['el' + L].rotation.set(-elb, 0, 0);
      B['hand' + L].rotation.set(-0.2 + (left ? p.wristL : p.wristR), 0, 0);
      B['grip' + L].rotation.set(-0.15 - grip * 1.35, 0, 0);
      this.solveArm(L, s, p);
      half(B['shH' + L], sh); half(B['elH' + L], B['el' + L]);
      this.solveLeg(L, s, p);
    }

    // ears: flop with vertical motion, splay with sideways motion (on top of their sculpted rest angle)
    this.earSide.target = clamp(lat * 0.03, -0.4, 0.4); this.earSide.step(dt);
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? 1 : -1, sp = this.earSp[i], e = B[i === 0 ? 'earL' : 'earR'];
      sp.target = clamp(-vy * 0.5, -0.5, 0.7); sp.step(dt);
      const flick = Math.max(0, Math.sin(this.time * 1.7 + i * 2.1) - 0.96) * 6;          // now and then an ear twitches by itself
      _e.set(-(p.earB + sp.x) * 0.8 - flick * 0.3, 0, s * -p.earS * 0.8 + this.earSide.x * 0.7 + s * flick * 0.25); _q2.setFromEuler(_e);
      e.quaternion.copy(e.userData.rest).multiply(_q2);
    }
    // neckerchief tails stream behind
    const speed = Math.hypot(this.vel.x, this.vel.z);
    this.scarfSide.target = clamp(lat * 0.06, -0.8, 0.8); this.scarfSide.step(dt);
    for (let i = 0; i < 2; i++) {
      const sp = this.scarf[i], L = i === 0 ? 'L' : 'R';
      const flap = noise1(this.time * (7 + i * 2) + i * 10) * Math.min(1, speed / 10);
      sp.target = clamp(speed / 16, 0, 1) * 1.0 - 1.15 + flap * 0.45 - vy * 0.4; sp.step(dt);
      B['scarf' + L].rotation.set(sp.x - p.lean * 0.7, (i ? -0.3 : 0.3) + this.scarfSide.x, 0, 'YXZ');          // hanging down at rest, streaming back at speed
      B['scarf' + L + '1'].rotation.set(sp.v * 0.03 + flap * 0.4, this.scarfSide.x * 0.6, 0, 'YXZ');
    }
    // the coat is pressed back by the wind of his own speed
    _v2.copy(this.vel).applyQuaternion(_q.setFromRotationMatrix(this.root.matrixWorld).invert()).multiplyScalar(-0.018);
    _v2.x = clamp(_v2.x, -0.4, 0.4); _v2.y = clamp(_v2.y, -0.4, 0.4); _v2.z = clamp(_v2.z, -0.4, 0.4);
    this.combV.lerp(_v2, 1 - Math.exp(-10 * dt));
    this.comb.value.set(this.combV.x, -0.18 + this.combV.y, this.combV.z);

    this.updateFace(dt, p);
    this.whisk.target = 0; this.whisk.step(dt);
    const quiver = Math.sin(this.time * 31) * 0.035 * (0.4 + 0.6 * smooth(Math.sin(this.time * 0.9 + 1) * 3 - 1.8));      // sniffing makes them tremble
    for (let i = 0; i < 2; i++) this.whiskers[i].rotation.set(0, (i ? 1 : -1) * (this.whisk.x * 0.3 + quiver) - (i ? -1 : 1) * clamp(speed / 30, 0, 0.5), 0);

    this.updateTail(dt, p, speed);
  }

  /** put a wrist on the cheese (two-bone IK in the chest's space), as far as the pose's hL / hR say */
  solveArm(L, s, p) {
    const B = this.B, left = s > 0, h = left ? p.hL : p.hR; if (h < 0.001 || !this.cheeseVisible) return;
    const sh = B['sh' + L], el = B['el' + L], A = this.arm.a, Bn = this.arm.b;
    const t = _v3.set(left ? p.gLx : p.gRx, left ? p.gLy : p.gRy, left ? p.gLz : p.gRz).applyMatrix4(this.cheese.matrix).sub(sh.position);
    let d = t.length(); const dn = clamp(d, Math.abs(A - Bn) + 0.01, A + Bn - 0.004); t.multiplyScalar(dn / (d || 1)); d = dn;
    const tn = _v4.copy(t).normalize(), pl = _v5.set(s * 1.0, -0.45, 0.25);                // the elbow likes to point out and down
    pl.addScaledVector(tn, -pl.dot(tn)).normalize();
    const ang = Math.acos(clamp((A * A + d * d - Bn * Bn) / (2 * A * d), -1, 1));
    const u = _v6.copy(tn).multiplyScalar(Math.cos(ang)).addScaledVector(pl, Math.sin(ang));
    _q.setFromUnitVectors(DOWN, u);
    const f = _v7.copy(t).addScaledVector(u, -A).normalize().applyQuaternion(_q2.copy(_q).invert());
    _q3.setFromUnitVectors(DOWN, f);
    sh.quaternion.slerp(_q, h); el.quaternion.slerp(_q3, h);
  }

  /** hip, knee, ankle and toes for one leg: either straight from the pose's angles, or by placing the foot */
  solveLeg(L, s, p) {
    const B = this.B, left = s > 0, G = this.leg;
    let pitch = left ? p.lLp : p.lRp, knee = left ? p.lLk : p.lRk, ank = left ? p.lLa : p.lRa, roll = s * 0.1, toe = 0;
    if (p.ik > 0.001) {
      const fx = left ? p.fLx : p.fRx, fy = left ? p.fLy : p.fRy, fz = left ? p.fLz : p.fRz, fp = left ? p.fLp : p.fRp;
      const c = Math.cos(fp), sn = Math.sin(fp), oy = -G.toeY * c - G.foot * sn, oz = -G.toeY * sn + G.foot * c;      // ball of the foot seen from the ankle
      // the ankle's target in the pelvis's own frame
      _q.copy(B.hips.quaternion).invert();
      _v3.set(s * Math.abs(G.home.x) + fx, G.home.y + fy - oy, G.home.z + fz - oz);
      _v3.sub(B.hips.position).applyQuaternion(_q); _v3.x -= s * Math.abs(G.joint.x); _v3.y -= G.joint.y; _v3.z -= G.joint.z;
      const a = G.a, b = G.b, d = clamp(_v3.length(), Math.abs(a - b) + 0.01, a + b - 0.004), ex = _v3.x / (_v3.length() || 1), ey = _v3.y / (_v3.length() || 1), ez = _v3.z / (_v3.length() || 1);
      const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
      const ikPitch = Math.atan2(ez, -ey) + al, ikKnee = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1)), ikRoll = Math.asin(clamp(ex, -1, 1));
      const ikAnk = -(fp - B.hips.rotation.x + ikPitch - ikKnee);
      const k = p.ik; pitch = lerp(pitch, ikPitch, k); knee = lerp(knee, ikKnee, k); ank = lerp(ank, ikAnk, k); roll = lerp(roll, ikRoll, k);
      toe = -Math.max(0, fp) * clamp(1 - fy / 0.04) * k;                // toes stay flat on the ground while the heel peels off
    }
    const hip = B['hip' + L], kn = B['knee' + L];
    hip.rotation.set(-pitch, s * 0.16, roll); kn.rotation.x = knee; B['ankle' + L].rotation.x = -ank; B['toe' + L].rotation.x = toe;
    half(B['hipH' + L], hip); half(B['kneeH' + L], kn);
  }

  updateFace(dt, p) {
    const B = this.B;
    // blink: shut fast, open slower; never in the middle of a startled stare
    this.blinkT -= dt;
    if (this.blinkT < 0) { this.blinkT = 1.4 + Math.random() * 3.4; this.blink = p.eye > 1.3 ? 0 : 1; }
    if (this.blink > 0) this.blink = Math.max(0, this.blink - dt * 7.5);
    const b = this.blink, blinkK = b > 0.62 ? smooth((1 - b) / 0.38) : smooth(b / 0.62);
    // the eyes never sit perfectly still: small jumps to a new spot a few times a second
    this.dartT -= dt;
    if (this.dartT < 0) { this.dartT = 0.25 + Math.random() * 1.1; this.dartTo.set((Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.1); }
    this.dart.lerp(this.dartTo, 1 - Math.exp(-38 * dt));
    const open = clamp(p.eye * (1 - blinkK), 0, 1.6), lookX = p.lookX + this.dart.x, lookY = p.lookY + this.dart.y;
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? 1 : -1, ey = this.eyes[i], Lr = i === 0 ? 'L' : 'R';
      // upper lid: rest pose is half shut. It also follows the gaze up and down, as real lids do.
      const up = lerp(0.52, -0.42, clamp(open)) - Math.max(0, open - 1) * 0.75 + Math.max(0, p.brow) * 0.16 - lookY * 0.18 * clamp(open);
      const dn = lerp(-0.22, 0.0, clamp(open)) + Math.max(0, open - 1) * 0.25 - p.squint * 0.28;
      const lu = B['lidU' + Lr], ld = B['lidD' + Lr];
      lu.quaternion.copy(lu.userData.rest).multiply(_q2.setFromEuler(_e.set(up, 0, s * Math.max(0, p.brow) * -0.2)));
      ld.quaternion.copy(ld.userData.rest).multiply(_q2.setFromEuler(_e.set(dn, 0, 0)));
      aimEye(ey.mat, -s * 0.34 + lookX * 0.5, lookY * 0.45 + 0.04, 0.2 - up);
      const br = B['brow' + Lr];
      br.position.copy(br.userData.restPos); br.position.y += Math.max(0, open - 1) * 0.045 - Math.max(0, p.brow) * 0.02 + Math.max(0, -p.brow) * 0.028;
      br.rotation.set(Math.max(0, p.brow) * 0.15, 0, s * p.brow * 0.5);
    }
  }

  updateTail(dt, p, speed) {
    const N = this.tailN, seg = (this.tailLen * this.size) / (N - 1), X = this.X.tail;
    this.B.tail.updateWorldMatrix(true, false);
    const base = _v1.fromArray(X.pos).applyMatrix4(this.B.tail.matrixWorld);
    const q = _q.setFromRotationMatrix(this.root.matrixWorld);
    const out = _v9.set(0, -1, 0).transformDirection(this.B.tail.matrixWorld);          // the way the root of the tail points
    const back = _v2.set(0, 0, -1).applyQuaternion(q), up = _v3.set(0, 1, 0), side = _v4.set(1, 0, 0).applyQuaternion(q);
    const P = this.tailP;
    if (!this.tailReady) { for (let i = 0; i < N; i++) P[i].copy(base).addScaledVector(out, i * seg); this.tailReady = true; }
    P[0].copy(base); P[1].copy(base).addScaledVector(out, seg);
    const wave = Math.min(1, speed / 9), ground = this.groundY ?? -1e9, len = this.tailLen * this.size;
    for (let i = 2; i < N; i++) {
      const u = i / (N - 1), stiff = 1 - smooth(u / 0.3);                                // near the body it follows the root's direction
      const lift = (p.tailUp * (0.2 + u * 1.1) + 0.1 * Math.sin(u * 3.1) - 0.1 * (1 - u)) * len * u;
      const wag = Math.sin(this.time * 13 - u * 5.5) * 0.11 * u * wave + Math.sin(this.time * 2.1 - u * 3.2) * 0.13 * u * (1 - wave);
      _v5.copy(base).addScaledVector(back, i * seg * (1 - 0.35 * p.tailUp * u)).addScaledVector(up, lift).addScaledVector(side, wag * len);
      _v6.copy(base).addScaledVector(out, i * seg); _v5.lerp(_v6, stiff);
      const k = lerp(36, 7, Math.pow(u, 0.7));
      P[i].lerp(_v5, 1 - Math.exp(-k * dt));
      const r = lerp(X.r, 0.008, Math.pow(u, 0.8)) * this.size;
      if (P[i].y < ground + r) P[i].y = ground + r;
    }
    for (let it = 0; it < 2; it++) for (let i = 2; i < N; i++) {
      _v5.copy(P[i]).sub(P[i - 1]); const d = _v5.length() || 1e-4;
      P[i].copy(P[i - 1]).addScaledVector(_v5, seg / d);
    }
    const pos = this.tail.geometry.attributes.position, nor = this.tail.geometry.attributes.normal, S = this.tailSides;
    let nx = _v6.copy(up);
    for (let i = 0; i < N; i++) {
      const tan = _v5.copy(P[Math.min(N - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize();
      const bx = _v7.crossVectors(nx, tan).normalize(); const by = _v8.crossVectors(tan, bx).normalize(); nx = _v6.copy(by);
      const u = i / (N - 1), r = lerp(X.r * 1.02, 0.008, Math.pow(u, 0.8)) * this.size;
      for (let j = 0; j < S; j++) {
        const a = (j / S) * TAU, ca = Math.cos(a), sa = Math.sin(a), k = i * S + j;
        const ox = bx.x * ca + by.x * sa, oy = bx.y * ca + by.y * sa, oz = bx.z * ca + by.z * sa;
        pos.setXYZ(k, P[i].x + ox * r, P[i].y + oy * r, P[i].z + oz * r); nor.setXYZ(k, ox, oy, oz);
      }
    }
    const tip = N * S; const tl = P[N - 1], td = _v5.copy(P[N - 1]).sub(P[N - 2]).normalize();
    pos.setXYZ(tip, tl.x + td.x * 0.02, tl.y + td.y * 0.02, tl.z + td.z * 0.02); nor.setXYZ(tip, td.x, td.y, td.z);
    pos.needsUpdate = true; nor.needsUpdate = true;
  }
  resetTail() { this.tailReady = false; this.first = true; }
}
// a helper bone that turns half as far as its joint: the skin around a shoulder or knee keeps its volume
function half(h, joint) { h.quaternion.copy(h.userData.rest).slerp(joint.quaternion, 0.5); }
const SIDES = [['L', 1], ['R', -1]];
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3(), _v6 = new THREE.Vector3(), _v7 = new THREE.Vector3(), _v8 = new THREE.Vector3(), _v9 = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _e = new THREE.Euler(), DOWN = new THREE.Vector3(0, -1, 0);
