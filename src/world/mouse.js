// Nino, the hero: a brown rat who has just stolen a wedge of cheese - and carries it off in his teeth.
// His body is one continuous sculpted, skinned mesh with a combed coat of shell fur (built by tools/sculpt).
// He is a QUADRUPED. Nothing is played back from files: every frame a pose is computed (trunk keys + all four feet
// placed by IK so they really stand on the ground), then springs add the things that trail behind - ears, whiskers,
// tail - and a small "acting" layer keeps the face alive: blinks, a working nose, breathing.
import * as THREE from 'three';
import { Builder, G, VPBR } from '../engine/pbr.js';
import { makeCharMaterial, makeFacetMaterial, facetAttr, isFaceted } from '../engine/charmat.js';
import { makeEyeMaterial, eyeGeometry, aimEye } from '../engine/eyes.js';
import { Spring, clamp, lerp, smooth, noise1, ease, TAU } from '../engine/util.js';

const PINK = 0xc69a94, PINK_F = 0xee9a9c;        // (the faceted look: a clear storybook pink)
const CS = 0.27;                 // the wedge he carries, against the sculpted cheese

export const POSE_KEYS = [
  'hipY', 'hipZ', 'pitch', 'roll', 'yaw', 'squash', 'lean', 'twist', 'sway', 'headP', 'headY', 'headR',
  'aLp', 'aLa', 'aLe', 'aLt', 'aRp', 'aRa', 'aRe', 'aRt', 'gripL', 'gripR',  // forelegs by angle (where ika / hL / hR leave them free)
  'lLp', 'lLk', 'lLa', 'lRp', 'lRk', 'lRa',                                  // hind legs by angle (ik = 0)
  'ik', 'fLx', 'fLy', 'fLz', 'fLp', 'fRx', 'fRy', 'fRz', 'fRp',              // hind legs by foot placement (ik = 1): ball of the foot + heel lift
  'earB', 'earS', 'eye', 'brow', 'mouth', 'lookX', 'lookY', 'squint',
  'chRx', 'chRy', 'chRz', 'chX', 'chY', 'chZ', 'tailUp',                     // the cheese, in the space of his HEAD
  'hL', 'hR', 'gLx', 'gLy', 'gLz', 'gRx', 'gRy', 'gRz', 'wristL', 'wristR',      // forepaws holding the cheese (h = 1): where each wrist goes, in the cheese's own space
  'pelvis',                                                                  // pitch of the pelvis (- = tucked under / sitting up); `lean` arches the spine
  'ika', 'pLx', 'pLy', 'pLz', 'pLp', 'pRx', 'pRy', 'pRz', 'pRp',             // forelegs by paw placement (ika = 1): ball of the paw + wrist lift
  'bite', 'tailW',                                                           // jaws gripping the cheese; how much the tail whips with the stride
];
export function makePose() { const p = {}; for (const k of POSE_KEYS) p[k] = 0; p.squash = 1; p.eye = 1; p.hipY = 0.5; p.ik = 1; p.ika = 1; return p; }
export function copyPose(a, b) { for (const k of POSE_KEYS) a[k] = b[k]; return a; }
export function mixPose(out, a, b, t) { for (const k of POSE_KEYS) out[k] = a[k] + (b[k] - a[k]) * t; return out; }

// ------------------------------------------------------------------ poses
// The cheese lives in the space of his head. carry = gripped crosswise in his jaws, the way a rat really makes off with
// food: both ends of the wedge stick out past his cheeks, so the player, who runs behind him, still sees the prize.
function carry(p, bounce = 0) {
  p.chX = 0.008; p.chY = -0.088 + bounce * 0.003; p.chZ = 0.29; p.chRx = 0.1; p.chRy = 1.5; p.chRz = 0.03; p.bite = 1;
  p.hL = 0; p.hR = 0; p.gLx = 0; p.gLy = 0; p.gLz = 0; p.gRx = 0; p.gRy = 0; p.gRz = 0; p.wristL = 0; p.wristR = 0; p.gripL = 0; p.gripR = 0;
}
// clutch = sitting up, the wedge held under his chin in both forepaws
function clutch(p, x = 0, y = -0.2, z = 0.27) {
  p.chX = x; p.chY = y; p.chZ = z; p.chRx = -0.75; p.chRy = 1.5; p.chRz = 0; p.bite = 0;
  p.hL = 1; p.hR = 1; p.gLx = 0.0; p.gLy = -0.035; p.gLz = 0.085; p.gRx = 0.0; p.gRy = -0.035; p.gRz = -0.1; p.wristL = 1.0; p.wristR = 1.0; p.gripL = 0.6; p.gripR = 0.6;
  tuck(p);
}
// forelegs folded up against the chest (what they do when they are not on the floor and not holding anything)
function tuck(p, k = 1) { p.aLp = 0.75 * k; p.aLa = 0.12; p.aLe = 1.75 * k; p.aLt = 0; p.aRp = 0.75 * k; p.aRa = 0.12; p.aRe = 1.75 * k; p.aRt = 0; }
function feet(p, on = 1) { p.ik = on; p.fLx = 0; p.fLy = 0; p.fLz = 0; p.fLp = 0; p.fRx = 0; p.fRy = 0; p.fRz = 0; p.fRp = 0; }
function paws(p, on = 1) { p.ika = on; p.pLx = 0; p.pLy = 0; p.pLz = 0; p.pLp = 0; p.pRx = 0; p.pRy = 0; p.pRz = 0; p.pRp = 0; }
function legsFK(p, lp, lk, la, rp = lp, rk = lk, ra = la) { p.ik = 0; p.lLp = lp; p.lLk = lk; p.lLa = la; p.lRp = rp; p.lRk = rk; p.lRa = ra; }
// all four on the floor, at ease: every pose starts from this
function stand(p) {
  feet(p); paws(p); tuck(p, 0.3);
  p.hipY = 0.5; p.hipZ = 0; p.pitch = 0; p.roll = 0; p.yaw = 0; p.squash = 1; p.pelvis = 0; p.lean = 0; p.twist = 0; p.sway = 0;
  p.headP = 0; p.headY = 0; p.headR = 0; p.earB = 0; p.earS = 0; p.eye = 1; p.brow = 0; p.mouth = 0; p.lookX = 0; p.lookY = 0; p.squint = 0; p.tailUp = 0.1; p.tailW = 0;
}
// sitting up on his haunches (k: 0 = on all fours, 1 = bolt upright): hind feet stay flat where they are, forepaws leave the floor
function rear(p, k) {
  p.hipY = lerp(p.hipY, 0.335, k); p.hipZ = lerp(p.hipZ, 0.07, k); p.pelvis = lerp(p.pelvis, -1.12, k); p.lean = lerp(p.lean, 0.42, k);
  p.headP = p.headP + 0.78 * k; p.ika = p.ika * (1 - smooth(k * 1.6)); tuck(p, k); p.tailUp = lerp(p.tailUp, 0, k);
}
// one foot through a bounding stride. u: 0..1, 0 = the moment it strikes; S = share of the stride spent on the ground;
// it lands at zF, pushes back to zB, peels onto its toes and swings forward again. Returns [forward, height, heel lift]
const _st = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];          // (the four feet's results: nothing is allocated per frame)
function stride(o, u, S, zF, zB, lift, toe, trail = 0) {
  u = ((u % 1) + 1) % 1;
  if (u < S) { const s = u / S; o[0] = lerp(zF, zB, s); o[1] = 0; o[2] = 0.12 * (1 - clamp(s * 4)) + toe * Math.pow(s, 2.2); return o; }
  const w = (u - S) / (1 - S);
  if (trail > 0) {
    // a hind foot: after the push it stretches out BEHIND him with the sole turned up (never dangling under the rump),
    // then it is whipped forward under the belly to land flat
    const out = Math.sin(Math.PI * clamp(w / 0.52)), fwd = smooth(clamp((w - 0.3) / 0.7));
    o[0] = lerp(zB, zF, fwd) - trail * out; o[1] = lift * (0.8 * out + 0.5 * Math.sin(Math.PI * w));
    o[2] = w < 0.22 ? lerp(toe, 2.6, smooth(w / 0.22)) : lerp(2.6, 0.12, smooth(clamp((w - 0.42) / 0.42)));
    return o;
  }
  // a forepaw: it trails for a moment with the palm turned up, then is whipped forward, nearly level, to land flat
  o[0] = lerp(zB, zF, smooth(clamp((w - 0.1) / 0.9))) - (zF - zB) * 0.07 * Math.sin(Math.PI * clamp(w / 0.3)); o[1] = lift * Math.sin(Math.PI * Math.pow(w, 0.7));
  o[2] = w < 0.22 ? lerp(toe, toe * 1.3, smooth(w / 0.22)) : lerp(toe * 1.3, 0.12, smooth(clamp((w - 0.22) / 0.5)));
  return o;
}
export const POSES = {
  // phase: radians, one full cycle = one bound (0 = the leading forepaw strikes)
  // A rodent's gallop: the forepaws land one just after the other; while they carry him the spine arches and the hind
  // legs swing forward to land AHEAD of where the forepaws stood; then the back straightens, he stretches out and flies.
  run(p, ph, k = 1) {
    const u = ph / TAU, cs = (a) => Math.cos(TAU * (u - a));
    stand(p);
    const FL = stride(_st[0], u, 0.27, 0.19, -0.2, 0.12, 0.85), FR = stride(_st[1], u - 0.1, 0.27, 0.19, -0.2, 0.12, 0.85);
    const HL = stride(_st[2], u - 0.37, 0.27, 0.35, -0.46, 0.15, 1.2, 0.24), HR = stride(_st[3], u - 0.43, 0.27, 0.35, -0.46, 0.15, 1.2, 0.24);
    p.fLx = 0.05; p.fLz = HL[0] * k; p.fLy = HL[1]; p.fLp = HL[2]; p.fRx = -0.05; p.fRz = HR[0] * k; p.fRy = HR[1]; p.fRp = HR[2];
    p.pLz = FL[0] * k + 0.03; p.pLy = FL[1]; p.pLp = FL[2]; p.pRz = FR[0] * k + 0.03; p.pRy = FR[1]; p.pRp = FR[2];
    p.lean = 0.2 + 0.36 * cs(0.38) * k;                     // + = gathered (hind feet landing under him), - = stretched out
    p.pelvis = -0.12 - 0.22 * cs(0.45) * k;                 // the rump tucks under as the hind legs come through, the nose lifts for the launch
    p.hipY = 0.5 + 0.06 * cs(0.92) * k; p.hipZ = 0.02 * cs(0.7);
    p.squash = 1 + 0.02 * cs(0.75);
    p.sway = 0.06 * Math.sin(TAU * u) * k; p.twist = 0.05 * Math.sin(TAU * (u - 0.2)) * k;
    p.headP = -0.1 - (p.pelvis + p.lean) * 0.92; p.headR = -0.03 * Math.sin(TAU * u);        // the head stays level while the body works under it
    carry(p, cs(0.5));
    p.earB = 0.3 + 0.08 * cs(0.1); p.earS = 0.25;
    p.eye = 1.1; p.brow = -0.1; p.lookY = 0.05; p.tailUp = 0.3; p.tailW = 1;
  },
  // u: 0..1 through the jump, vy: +1 rising .. -1 falling. A long stretched leap: forelegs reaching, hind legs trailing, then gathering to land
  air(p, u, vy) {
    const rise = clamp(vy), fall = clamp(-vy), apex = 1 - Math.abs(vy);
    stand(p);
    p.pitch = -0.34 * rise + 0.3 * fall; p.squash = 1 + 0.07 * rise - 0.02 * apex + 0.03 * fall;
    p.lean = -0.16 * rise - 0.1 * apex + 0.3 * fall; p.pelvis = 0.05 * rise - 0.2 * fall; p.hipY = 0.5 + 0.03 * apex;
    p.headP = 0.1 + 0.2 * rise - 0.12 * fall;
    p.pLz = 0.3 * rise + 0.26 * apex + 0.22 * fall; p.pLy = 0.2 * rise + 0.14 * apex + 0.02 * fall; p.pLp = 0.5 * rise + 0.3 * apex - 0.1 * fall;
    p.pRz = p.pLz - 0.05; p.pRy = p.pLy + 0.01; p.pRp = p.pLp;
    // hind legs trail out behind, soles up, until late in the fall; then they are thrown forward under him for the landing
    const g = smooth(clamp((-vy - 0.35) / 0.5));
    p.fLz = lerp(-0.8 * rise - 0.74 * (1 - rise), 0.26, g); p.fLy = lerp(0.18 + 0.03 * apex, 0.09, g); p.fLp = lerp(2.6, 0.3, g);
    p.fRz = p.fLz + 0.05; p.fRy = p.fLy; p.fRp = p.fLp; p.fLx = 0.05; p.fRx = -0.05;
    carry(p, 0);
    p.earB = 0.5 + 0.5 * rise - 0.3 * fall; p.earS = 0.1 + 0.2 * fall;
    p.eye = 1.2; p.brow = -0.15; p.lookY = 0.1 - 0.4 * fall; p.tailUp = 0.25 + 0.5 * fall; p.tailW = 0.3;
  },
  // squeezing under something: belly to the floor, flattened, legs splayed. u 0..1
  slide(p, u) {
    const inn = ease.outCubic(clamp(u / 0.22)), out = smooth((u - 0.8) / 0.2), k = inn * (1 - out);
    stand(p);
    p.hipY = lerp(0.5, 0.29, k); p.hipZ = 0.04 * k; p.squash = 1 - 0.22 * k; p.lean = -0.06 * k; p.pelvis = 0.03 * k;
    p.headP = 0.02 * k;
    p.fLx = 0.14 * k; p.fRx = -0.14 * k; p.fLz = -0.56 * k; p.fRz = -0.5 * k; p.fLp = 2.85 * k; p.fRp = 2.85 * k; p.fLy = 0.05 * k; p.fRy = 0.05 * k;
    p.pLx = 0.09 * k; p.pRx = -0.09 * k; p.pLz = 0.16 * k; p.pRz = 0.11 * k; p.pLp = 0.1 * k; p.pRp = 0.1 * k;
    carry(p, 0);
    p.earB = lerp(0.5, 1.25, k); p.earS = 0.25 * k; p.eye = 0.95; p.brow = 0.3; p.lookY = 0.2 * k; p.squint = 0.35 * k; p.tailUp = 0.02; p.tailW = 0;
  },
  // on all fours: breathing, sniffing the air, nose and whiskers working; every so often he sits up for a better look
  idle(p, t) {
    const b = Math.sin(t * 2.6), sh = Math.sin(t * 0.7);
    stand(p);
    p.hipY = 0.5 + 0.004 * b; p.squash = 1 + 0.012 * b; p.sway = 0.05 * sh; p.twist = 0.08 * sh;
    const sniff = smooth(Math.sin(t * 0.9 + 1) * 3 - 1.8), sit = smooth(Math.sin(t * 0.42 - 2.2) * 6 - 4.6);
    p.headP = 0.1 + 0.03 * Math.sin(t * 13) * sniff - 0.32 * sniff; p.headY = 0.4 * Math.sin(t * 0.8) * (1 - sniff); p.headR = 0.06 * Math.sin(t * 0.55);
    p.lean = 0.08 - 0.06 * sniff; p.pelvis = -0.03 - 0.04 * sniff;
    carry(p, 0);
    p.earB = 0.02 + 0.04 * b - 0.12 * sniff; p.lookX = 0.3 * Math.sin(t * 0.8); p.tailUp = 0.06;
    if (sit > 0.001) rear(p, sit * 0.92);
  },
  // caught in the act: he rears up on his haunches, rigid, the cheese clutched in both forepaws
  freeze(p, t) {
    const sh = Math.sin(t * 55) * 0.008;
    stand(p); rear(p, 1);
    p.roll = sh; p.squash = 1.03;
    clutch(p);
    p.earB = -0.3; p.earS = 0.1; p.eye = 1.45; p.brow = -0.5; p.mouth = 0.25; p.lookY = 0.3; p.tailUp = 0.0;
  },
  // creeping up on the cheese, stretched out long and low, nose first (k: 0 = just arrived, 1 = nose on it)
  reach(p, t, k = 1) {
    stand(p);
    const q = Math.sin(t * 13) * 0.02;
    p.hipY = 0.5 - 0.05 * k; p.hipZ = 0.1 * k; p.pelvis = 0.06 * k; p.lean = -0.14 * k; p.headP = 0.12 + 0.14 * k + q; p.headY = 0.1 * Math.sin(t * 2.3) * (1 - k);
    p.pLz = 0.13 * k; p.pRz = 0.03 * k; p.fLz = -0.05 * k; p.fRz = 0.04 * k; p.fLp = 0.25 * k;
    carry(p, 0);
    p.eye = 1.15; p.brow = -0.2; p.mouth = 0.5 * smooth((k - 0.6) / 0.4); p.earB = -0.15; p.lookY = -0.1; p.tailUp = 0.16;
  },
  // he has it: back onto his haunches with the prize in his teeth, nose up (k: 0 = still down at it, 1 = sitting up)
  grab(p, t, k = 1) {
    const e = smooth(k);
    stand(p); rear(p, 0.82 * e);
    carry(p, 0);
    p.headP -= 0.22 * e; p.headR = 0.05 * Math.sin(t * 9) * e; p.eye = 1.2; p.brow = -0.2; p.earB = -0.12; p.lookY = 0.1; p.tailUp = 0.12;
  },
  // knocked silly / tumbling through the air: curled up, legs paddling
  tumble(p, t) {
    stand(p);
    p.lean = 0.55; p.pelvis = -0.3; p.twist = 0.3 * Math.sin(t * 9); p.headP = 0.2 * Math.sin(t * 11); p.headY = 0.4 * Math.sin(t * 7);
    p.fLz = 0.2 + 0.16 * Math.sin(t * 14); p.fLy = 0.12; p.fLp = 0.8; p.fRz = 0.2 + 0.16 * Math.cos(t * 13); p.fRy = 0.12; p.fRp = 0.8;
    p.pLz = 0.1 * Math.sin(t * 15); p.pLy = 0.1; p.pLp = 0.6; p.pRz = 0.1 * Math.cos(t * 12); p.pRy = 0.1; p.pRp = 0.6;
    carry(p, 0);                                                        // whatever happens, he does not let go of it
    p.earB = 0.3 * Math.sin(t * 10); p.earS = 0.3; p.eye = 1.45; p.brow = -0.5; p.lookX = Math.sin(t * 9) * 0.5; p.lookY = Math.cos(t * 8) * 0.5; p.tailUp = 0.5;
  },
  // flat out on the floor after a hit, head lolling
  dazed(p, t) {
    stand(p);
    p.hipY = 0.3; p.squash = 0.9; p.roll = 0.06 * Math.sin(t * 3); p.lean = -0.04; p.sway = 0.1 * Math.sin(t * 3);
    p.headP = 0.1; p.headY = 0.3 * Math.sin(t * 3); p.headR = 0.3 * Math.cos(t * 3);
    p.fLx = 0.15; p.fRx = -0.15; p.fLz = -0.54; p.fRz = -0.44; p.fLp = 2.85; p.fRp = 2.85; p.fLy = 0.05; p.fRy = 0.05;
    p.pLx = 0.1; p.pRx = -0.1; p.pLz = 0.14; p.pRz = 0.05;
    carry(p, 0);
    p.earB = 0.5; p.earS = 0.5; p.eye = 0.5; p.brow = -0.3; p.lookX = Math.sin(t * 6); p.lookY = Math.cos(t * 6); p.tailUp = 0;
  },
  // the last leap, through the doors: at full stretch
  hero(p, t) {
    POSES.air(p, 0.3, 0.75);
    p.pitch = -0.3; p.lean = -0.2; p.earB = 0.9; p.eye = 1.1; p.brow = 0.3; p.tailUp = 0.45; p.tailW = 0.6;
  },
};

// ------------------------------------------------------------------ the character
export class Mouse {
  constructor(models, { tier = 'high' } = {}) {
    const root = this.root = new THREE.Group(); root.name = 'mouse';
    this.size = 1.55; root.scale.setScalar(this.size);          // nose to rump about 2.4 world units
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
    this.arm = { a: B.elL.position.length(), b: B.handL.position.length(), gy: B.gripL.position.y, gz: B.gripL.position.z, home: at(B.gripL) };
    this.chestM = new THREE.Matrix4(); this.chestInv = new THREE.Matrix4(); this.chestQ = new THREE.Quaternion(); this.cheeseM = new THREE.Matrix4();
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
        const mat = makeCharMaterial({ fur: { shell: i / shells, len, density, lean: 1.25, comb: this.comb } });
        const m = new THREE.SkinnedMesh(i === 0 ? g : gf, mat); m.bind(this.skeleton, new THREE.Matrix4());
        m.frustumCulled = false; m.castShadow = i === 0; m.receiveShadow = true; m.renderOrder = i;
        grp.add(m);
      }
      this.pivot.add(grp); return grp;
    };
    const low = tier === 'low';
    // THE FACETED LOOK: no fur shells at all - one skinned mesh of flat, painted polygons
    const faceted = this.faceted = isFaceted(mdl);
    const buildFacets = (model) => {
      const g = facetAttr(model.geometry(), model), grp = new THREE.Group();
      const m = new THREE.SkinnedMesh(g, this.facetMat || (this.facetMat = makeFacetMaterial({ gloss: 0.35 }))); m.bind(this.skeleton, new THREE.Matrix4());
      m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; grp.add(m);
      this.pivot.add(grp); return grp;
    };
    if (faceted) { this.lodHi = buildFacets(mdl); this.lodLo = buildFacets(models.get('mouse.lo')); }
    else {
    this.lodHi = build(mdl, low ? 6 : tier === 'med' ? 10 : 14, 0.042, 420);          // a rat's coat is short and sleek
    this.lodLo = build(models.get('mouse.lo'), low ? 4 : tier === 'med' ? 6 : 7, 0.046, 420);
    }
    this.setDetail(false);

    // ---- eyes: glossy black beads (a rat shows no white: all the life is in the highlight)
    this.eyes = [];
    for (const e of X.eyes) {
      // (storybook: large dark eyes with a little white showing at the corner and a big clear catch-light)
      const mat = faceted ? makeEyeMaterial({ iris: 0x1d120c, iris2: 0x3a2414, irisR: 1.22, pupil: 0.78, sclera: 0xf4f1ec, veins: 0, catchSize: 2.1, catchGain: 1.4, env: 0.22, clearcoat: 0.35 })
        : makeEyeMaterial({ iris: 0x0d0806, iris2: 0x1c110b, irisR: 0.98, pupil: 0.8, sclera: 0x0b0706, veins: 0 });
      const eye = new THREE.Mesh(eyeGeometry(), mat); eye.position.fromArray(e.pos); eye.rotation.set(e.rot[0], e.rot[1], 0); eye.scale.setScalar(e.r);
      B.head.add(eye); this.eyes.push({ mat, s: e.s });
    }
    // ---- incisors
    // (small, and set back under the lip: they show when he opens his mouth, not all the time)
    put(B.head, (b) => { for (const s of [1, -1]) b.add(G.rbox(0.0075 * HS, 0.015 * HS, 0.0065 * HS, 0.0025, 2), { pos: [X.teeth.upper[0] + s * 0.0062 * HS, X.teeth.upper[1], X.teeth.upper[2]], rot: [0.25, 0, 0], color: 0xe6c27e, color2: 0xf4dfae, rough: 0.25 }); });
    put(B.jaw, (b) => { for (const s of [1, -1]) b.add(G.rbox(0.006 * HS, 0.014 * HS, 0.006 * HS, 0.002, 2), { pos: [X.teeth.lower[0] + s * 0.0048 * HS, X.teeth.lower[1], X.teeth.lower[2]], rot: [-0.25, 0, 0], color: 0xe6c27e, rough: 0.25 }); });
    // ---- whiskers: long ones on the muzzle, a couple over each eye
    this.whiskers = [];
    for (const wk of X.whiskers) {
      const s = wk.s, w = N(B.head, wk.pos[0], wk.pos[1], wk.pos[2]);
      put(w, (b) => {
        for (let i = 0; i < 8; i++) {
          const row = i % 4, col = Math.floor(i / 4), up = (row - 1.5) * 0.24, len = (0.3 + (row === 1 || row === 2 ? 0.08 : 0) - col * 0.08) * Math.min(HS, 0.95);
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
    // ---- the cheese: gripped in his jaws (or, when he sits up, in his forepaws just under them) - so it hangs from the head
    this.cheese = N(B.head);
    const cg = models.get('cheese').geometry();
    cg.deleteAttribute('skinIndex'); cg.deleteAttribute('skinWeight');
    const cfac = isFaceted(models.get('cheese'));
    if (cfac) facetAttr(cg, models.get('cheese'));
    const cm = new THREE.Mesh(cg, cfac ? makeFacetMaterial({ vary: 0.8, gloss: 0.4 }) : makeCharMaterial({}));
    this.mouthOff = X.mouth0 ? new THREE.Vector3(X.mouth[0] - X.mouth0[0], X.mouth[1] - X.mouth0[1], X.mouth[2] - X.mouth0[2]) : new THREE.Vector3();     // the carrying poses were written for another muzzle
    cm.scale.setScalar(CS); cm.position.set(0, -0.15 * CS, 0); cm.castShadow = true; this.cheese.add(cm);      // centred, so the pose turns it about its middle
    this.cheeseGeo = models.get('cheese.lo').geometry(); this.cheeseGeo.deleteAttribute('skinIndex'); this.cheeseGeo.deleteAttribute('skinWeight');

    // ---- tail: a simulated rope skinned every frame; it grows out of the sculpted root
    this.tailN = faceted ? 15 : 24; this.tailSides = faceted ? 5 : 10; this.tailLen = 1.5;
    this.tailP = []; for (let i = 0; i < this.tailN; i++) this.tailP.push(new THREE.Vector3());
    const tg = new THREE.BufferGeometry(), vc = this.tailN * this.tailSides + 1;
    tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vc * 3), 3).setUsage(THREE.DynamicDrawUsage));
    tg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(vc * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const col = new Float32Array(vc * 3), pbr = new Float32Array(vc * 3), misc = new Uint8Array(vc * 4), c = new THREE.Color(), c2 = new THREE.Color(0x8a7767);
    for (let i = 0; i < vc; i++) {
      const ring = Math.floor(i / this.tailSides), u = ring / (this.tailN - 1);
      c.set(PINK).multiplyScalar(0.88 + 0.12 * (ring % 2) - 0.12 * u).lerp(c2, 0.8 * (1 - smooth(u / 0.14)));       // furry grey where it leaves the body
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; pbr[i * 3] = 0.5;
      misc[i * 4] = 255; misc[i * 4 + 1] = 70; misc[i * 4 + 3] = 255;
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
    if (faceted) {
      // the faceted tail: the same rope, drawn as a five-sided tube whose rings are turned half a step against each other,
      // every triangle its own flat stroke of pink (nothing shared between triangles: `tailMap` says which ring vertex each corner is)
      const N = this.tailN, S = this.tailSides, map = [];
      for (let i = 0; i < N - 1; i++) for (let j = 0; j < S; j++) {
        const a = i * S + j, b2 = i * S + (j + 1) % S, c3 = a + S, d = b2 + S;
        if (i % 2 === 0) map.push(a, c3, b2, b2, c3, d); else map.push(a, c3, d, a, d, b2);
      }
      for (let j = 0; j < S; j++) map.push(last + j, vc - 1, last + (j + 1) % S);
      const n = map.length, fg = new THREE.BufferGeometry(), fcol = new Float32Array(n * 3), fpbr = new Float32Array(n * 3), fmisc = new Uint8Array(n * 4), grey = new THREE.Color().setRGB(0.5, 0.5, 0.54, THREE.SRGBColorSpace);
      for (let t = 0; t < n; t += 3) {
        const u = Math.floor(map[t] / S) / (N - 1);
        c.set(PINK_F).multiplyScalar(1 - 0.1 * u).lerp(grey, 1 - smooth(u / 0.1));
        for (let k = 0; k < 3; k++) { const q = t + k; fcol[q * 3] = c.r; fcol[q * 3 + 1] = c.g; fcol[q * 3 + 2] = c.b; fpbr[q * 3] = 0.6; fmisc[q * 4] = 255; fmisc[q * 4 + 1] = 40; fmisc[q * 4 + 3] = 200; }
      }
      fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
      fg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
      fg.setAttribute('color', new THREE.BufferAttribute(fcol, 3)); fg.setAttribute('aPbr', new THREE.BufferAttribute(fpbr, 3)); fg.setAttribute('aMisc', new THREE.BufferAttribute(fmisc, 4, true));
      facetAttr(fg, null, 3);
      this.tailRing = { pos: tg.attributes.position, nor: tg.attributes.normal, map };
      this.tail = new THREE.Mesh(fg, makeFacetMaterial({ gloss: 0.3 })); this.tail.frustumCulled = false; this.tail.castShadow = true;
    }
    this.tailReady = false; this.tailRest = B.tail.rotation.x;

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
    // ---- THE GHOST: where something stands between him and the lens (the crate he has just stepped in behind, the oven door he is
    // under) he is drawn THROUGH it, pale - the player never loses him. A twin of the body and of the tail with the depth test turned
    // round, so it draws only where he is hidden; it is drawn after the set and before his own meshes (which must not count as
    // "in front of him"), and a little towards the lens, so the floor under his belly is never "in front" either. Off (0) unless a
    // scene asks for it.
    this.ghosts = []; this._ghost = 0;
    if (faceted) {
      const gm = this.ghostMat = new THREE.MeshBasicMaterial({ color: 0xcfe4f6, opacity: 0.5, depthFunc: THREE.GreaterDepth, depthWrite: false, fog: false,
        blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
      gm.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  mvPosition.z += 0.8; gl_Position = projectionMatrix * mvPosition;'); };
      root.traverse((o) => { if (o.isMesh) o.renderOrder = Math.max(o.renderOrder, 2); }); this.tail.renderOrder = 2;
      for (const grp of [this.lodHi, this.lodLo]) { const t = new THREE.SkinnedMesh(grp.children[0].geometry, gm); t.bind(this.skeleton, new THREE.Matrix4()); grp.add(t); this.ghosts.push(t); }
      { const t = new THREE.Mesh(this.tail.geometry, gm); this.tail.add(t); this.ghosts.push(t); }
      for (const t of this.ghosts) { t.frustumCulled = false; t.renderOrder = 1; t.visible = false; }
    }
    this.apply(0, {});
  }
  /** 0: he is hidden by whatever is in front of him, as things are; > 0: he shows through it, this strongly */
  get ghost() { return this._ghost; }
  set ghost(k) { if (k === this._ghost) return; this._ghost = k; for (const t of this.ghosts) t.visible = k > 0; if (this.ghostMat) this.ghostMat.opacity = 0.5 * k; }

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
    if (st === 'run') { this.phase += dt * (params.runRate ?? 20) * 1.1; P.run(t, this.phase, params.intensity ?? 1); }
    else if (st === 'air') P.air(t, params.u ?? 0, params.vy ?? 0);
    else if (st === 'slide') P.slide(t, params.u ?? 0);
    else if (st === 'freeze') P.freeze(t, this.time);
    else if (st === 'reach') P.reach(t, this.time, params.k ?? 1);
    else if (st === 'grab') P.grab(t, this.time, clamp(this.stateTime / 0.4));
    else if (st === 'tumble') P.tumble(t, this.time);
    else if (st === 'dazed') P.dazed(t, this.time);
    else if (st === 'hero') P.hero(t, this.time);
    else P.idle(t, this.time);
    this.stretchK = st === 'run' ? (params.stretch ?? 0) * (0.5 + 0.5 * Math.cos(this.phase - 5.53)) : 0;      // (long in the flight of each bound)
    if (this.override) this.override(t, dt, this.time);
    // acting layers on top of whatever he is doing
    this.lookK += (this.lookBack - this.lookK) * (1 - Math.exp(-(this.lookBack ? 13 : 8) * dt));
    if (Math.abs(this.lookK) > 0.003 && (st === 'run' || st === 'air')) {
      const k = this.lookK, a = Math.abs(k);
      t.headY = t.headY * (1 - a) + k * 1.35; t.twist = t.twist * (1 - 0.5 * a) + k * 0.55; t.headP -= 0.1 * a; t.headR += k * 0.2; t.lookX += k * 0.75; t.lookY += 0.12 * a;
      t.eye += 0.2 * a; t.brow -= 0.3 * a; t.earB -= 0.25 * a;
    }
    if (this.flinchK > 0) {
      this.flinchK = Math.max(0, this.flinchK - dt * 2.6);
      const e = Math.min(1, this.flinchK) ** 2, d = this.flinchDir;
      t.earB += 0.5 * e; t.earS += 0.35 * e; t.eye += 0.4 * e; t.brow -= 0.55 * e; t.squint *= 1 - e;
      t.sway -= d * 0.45 * e; t.headR -= d * 0.3 * e; t.roll -= d * 0.16 * e; t.headP += 0.12 * e; t.hipY -= 0.04 * e; t.lookX += d * 0.6 * e; t.squash *= 1 - 0.1 * e; t.tailUp += 0.5 * e;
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
    this.pivot.scale.set(inv, sqv, inv * (1 + (this.stretchK || 0)));
    this.pivot.rotation.set(p.pitch, p.yaw + this.bank.x * 0.5, p.roll - this.bank.x, 'YXZ');
    // trunk: the pelvis pitches, the arch (`lean`) is shared along the spine so the back curves instead of hinging
    B.hips.position.set(this.HIP.x, this.HIP.y * (p.hipY / 0.5), this.HIP.z + p.hipZ);
    B.hips.rotation.set(p.pelvis, p.twist * -0.3, p.sway * -0.3, 'YXZ');
    B.spine.rotation.set(p.lean * 0.5, p.twist * 0.5, p.sway * 0.5, 'YXZ');
    B.chest.rotation.set(p.lean * 0.5, p.twist * 0.6, p.sway * 0.6, 'YXZ');
    const nod = clamp(this.nod.x, -0.5, 0.5);
    B.neck.rotation.set(p.headP * 0.45 + nod * 0.4, p.headY * 0.45, p.headR * 0.4 + this.bank.x * 0.2, 'YXZ');
    B.head.rotation.set(p.headP * 0.55 + nod * 0.6, p.headY * 0.55, p.headR * 0.6 + this.bank.x * 0.3, 'YXZ');
    this.cheese.visible = this.cheeseVisible;
    const hold = this.cheeseVisible ? Math.max(p.hL, p.hR) : 0;
    B.jaw.rotation.x = p.mouth * 0.5 + (this.cheeseVisible ? p.bite * (1 - hold) * 0.3 : 0);        // (the sculpt's rest pose is the mouth shut)

    B.tail.rotation.x = this.tailRest - p.pelvis * 0.85 - p.lean * 0.1;                             // the root of the tail keeps trailing behind when he sits up
    this.chSp.target = 0; this.chSp.step(dt);
    const cb = clamp(this.chSp.x, -0.03, 0.08) * (0.15 + 0.85 * hold);                              // in his teeth it hardly moves; in his paws it bounces
    this.cheese.position.set(p.chX + this.mouthOff.x, p.chY + cb + this.mouthOff.y * (0.4 + 0.6 * p.bite), p.chZ + this.mouthOff.z * (0.4 + 0.6 * p.bite)); this.cheese.rotation.set(p.chRx + cb * 1.5, p.chRy, p.chRz, 'YXZ');
    // where the chest is in the pivot's space (the forepaws are placed on the floor through it), and the cheese in the chest's
    B.hips.updateMatrix(); B.spine.updateMatrix(); B.chest.updateMatrix(); B.neck.updateMatrix(); B.head.updateMatrix(); this.cheese.updateMatrix();
    this.chestM.multiplyMatrices(B.hips.matrix, B.spine.matrix).multiply(B.chest.matrix); this.chestInv.copy(this.chestM).invert();
    this.chestQ.copy(B.hips.quaternion).multiply(B.spine.quaternion).multiply(B.chest.quaternion);
    this.cheeseM.multiplyMatrices(B.neck.matrix, B.head.matrix).multiply(this.cheese.matrix);
    for (const [L, s] of SIDES) {
      this.solveFore(L, s, p);
      half(B['shH' + L], B['sh' + L]); half(B['elH' + L], B['el' + L]);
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
    const speed = Math.hypot(this.vel.x, this.vel.z);
    // the two tails of the neckerchief: they bounce with his stride, stream back and flutter when he runs
    if (this.faceted && B.scarfL1) {
      const run = clamp(speed / 14), a = this.scarf[0], b2 = this.scarf[1];
      a.target = clamp(-vy * 0.5, -0.5, 0.7) - 0.3 * run; a.step(dt); b2.target = a.x * 1.2; b2.step(dt);
      this.scarfSide.target = clamp(lat * 0.03, -0.5, 0.5); this.scarfSide.step(dt);
      for (const [L, s] of SIDES) {
        const fl = Math.sin(this.time * 17 + s * 1.3) * 0.16 * run + Math.sin(this.time * 2.3 + s) * 0.03;
        B['scarf' + L].quaternion.setFromEuler(_e.set(a.x + fl, this.scarfSide.x * 0.6, s * -0.12 * run));
        B['scarf' + L + '1'].quaternion.setFromEuler(_e.set(b2.x * 0.8 + fl * 1.4, this.scarfSide.x * 0.5, 0));
      }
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

  /** two-bone IK: turn `up` (a child of the chest) and `low` so the far end of `low` reaches t (seen from the joint, in the chest's space) */
  ik2(up, low, t, A, Bn, pole, w) {
    let d = t.length(); const dn = clamp(d, Math.abs(A - Bn) + 0.01, A + Bn - 0.004); t.multiplyScalar(dn / (d || 1)); d = dn;
    const tn = _v4.copy(t).normalize(); pole.addScaledVector(tn, -pole.dot(tn)).normalize();
    const ang = Math.acos(clamp((A * A + d * d - Bn * Bn) / (2 * A * d), -1, 1));
    const u = _v6.copy(tn).multiplyScalar(Math.cos(ang)).addScaledVector(pole, Math.sin(ang));
    _q.setFromUnitVectors(DOWN, u);
    const f = _v7.copy(t).addScaledVector(u, -A).normalize().applyQuaternion(_q2.copy(_q).invert());
    _q3.setFromUnitVectors(DOWN, f);
    up.quaternion.slerp(_q, w); low.quaternion.slerp(_q3, w);
  }
  /**
   * One foreleg. From the pose's angles first; then, as far as `ika` says, the paw is PLACED: the ball of the paw goes to
   * its spot on the floor (in the pivot's space, like the hind feet) with the palm flat and the fingers forward, whatever
   * the trunk is doing above it. And as far as hL / hR say, the wrist goes onto the cheese instead.
   */
  solveFore(L, s, p) {
    const B = this.B, left = s > 0, A = this.arm, sh = B['sh' + L], el = B['el' + L], hand = B['hand' + L], grip = B['grip' + L];
    const pitch = left ? p.aLp : p.aRp, abd = left ? p.aLa : p.aRa, elb = left ? p.aLe : p.aRe, tw = left ? p.aLt : p.aRt, g = left ? p.gripL : p.gripR;
    const hold = this.cheeseVisible ? (left ? p.hL : p.hR) : 0, k = p.ika * (1 - hold);
    sh.rotation.order = 'YZX'; sh.rotation.set(-pitch, tw, s * abd);
    el.rotation.set(-elb, 0, 0);
    hand.rotation.set(0.9 + (left ? p.wristL : p.wristR) * 0.6, s * -0.5 * hold, 0);                // off the floor the paw hangs from the wrist, fingers curled
    grip.rotation.set(0.35 + g * 0.9, 0, 0);
    if (k > 0.001) {
      const px = left ? p.pLx : p.pRx, py = left ? p.pLy : p.pRy, pz = left ? p.pLz : p.pRz, pp = (left ? p.pLp : p.pRp) + clamp(py * 6, 0, 0.9);      // a lifted paw droops
      const c = Math.cos(pp), sn = Math.sin(pp), oy = A.gy * c - A.gz * sn, oz = A.gy * sn + A.gz * c;        // ball of the paw seen from the wrist
      _v3.set(s * Math.abs(A.home.x) + px, A.home.y + py - oy, A.home.z + pz - oz).applyMatrix4(this.chestInv).sub(sh.position);
      this.ik2(sh, el, _v3, A.a, A.b, _v5.set(s * 0.3, 0.1, -1), k);                                 // the elbow points back
      _q.copy(this.chestQ).multiply(sh.quaternion).multiply(el.quaternion).invert();
      hand.quaternion.slerp(_q.multiply(_q2.setFromEuler(_e.set(pp, s * 0.14, 0))), k);
      grip.rotation.x = lerp(grip.rotation.x, -Math.max(0, pp) * clamp(1 - py / 0.04), k);           // fingers stay on the ground while the wrist peels off
    }
    if (hold > 0.001) {
      _v3.set(left ? p.gLx : p.gRx, left ? p.gLy : p.gRy, left ? p.gLz : p.gRz).applyMatrix4(this.cheeseM).sub(sh.position);
      this.ik2(sh, el, _v3, A.a, A.b, _v5.set(s * 0.9, -0.35, -0.5), hold);                          // elbows out and down
    }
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
      if (_v3.y > -0.035) _v3.y = -0.035;                                // never let the hock climb past the hip: the knee would flip over his back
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
      const up = lerp(0.9, -0.18, clamp(open)) - Math.max(0, open - 1) * 0.5 + Math.max(0, p.brow) * 0.12;
      const dn = lerp(-0.42, 0.0, clamp(open)) + Math.max(0, open - 1) * 0.2 - p.squint * 0.28;
      const lu = B['lidU' + Lr], ld = B['lidD' + Lr];
      lu.quaternion.copy(lu.userData.rest).multiply(_q2.setFromEuler(_e.set(up, 0, s * Math.max(0, p.brow) * -0.2)));
      ld.quaternion.copy(ld.userData.rest).multiply(_q2.setFromEuler(_e.set(dn, 0, 0)));
      aimEye(ey.mat, -s * 0.34 + lookX * 0.5, lookY * 0.45 + 0.04, 0.2 - up);
      const br = B['brow' + Lr];
      br.position.copy(br.userData.restPos); br.position.y += Math.max(0, open - 1) * 0.012 - Math.max(0, p.brow) * 0.006 + Math.max(0, -p.brow) * 0.008;
      br.rotation.set(Math.max(0, p.brow) * 0.1, 0, s * p.brow * 0.15);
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
    if (!this.tailReady) { for (let i = 0; i < N; i++) P[i].copy(base).addScaledVector(out, i * seg); this.tailReady = true; this.tailBaseY = base.y; }
    P[0].copy(base); P[1].copy(base).addScaledVector(out, seg);
    // the tail is carried along by most of the body's vertical travel: in a drop it trails, it does not stand on end
    const dy = (base.y - (this.tailBaseY ?? base.y)) * 0.82; this.tailBaseY = base.y;
    const wave = Math.min(1, speed / 9), ground = this.groundY ?? -1e9, len = this.tailLen * this.size;
    for (let i = 2; i < N; i++) {
      const u = i / (N - 1), stiff = 1 - smooth(u / 0.3);                                // near the body it follows the root's direction
      const lift = (p.tailUp * (0.2 + u * 1.1) + 0.1 * Math.sin(u * 3.1) - 0.1 * (1 - u) + 0.14 * p.tailW * Math.sin(this.phase - 2.2 - u * 4.2)) * len * u;       // it whips with every bound
      const wag = Math.sin(this.time * 13 - u * 5.5) * 0.06 * u * wave + Math.sin(this.time * 2.1 - u * 3.2) * 0.13 * u * (1 - wave);
      _v5.copy(base).addScaledVector(back, i * seg * (1 - 0.35 * p.tailUp * u)).addScaledVector(up, lift).addScaledVector(side, wag * len);
      _v6.copy(base).addScaledVector(out, i * seg); _v5.lerp(_v6, stiff);
      const k = lerp(36, 7, Math.pow(u, 0.7));
      P[i].y += dy; P[i].lerp(_v5, 1 - Math.exp(-k * dt));
      const r = lerp(X.r, 0.008, Math.pow(u, 0.8)) * this.size;
      if (P[i].y < ground + r) P[i].y = ground + r;
    }
    for (let it = 0; it < 2; it++) for (let i = 2; i < N; i++) {
      _v5.copy(P[i]).sub(P[i - 1]); const d = _v5.length() || 1e-4;
      P[i].copy(P[i - 1]).addScaledVector(_v5, seg / d);
    }
    const ringBuf = this.tailRing, pos = ringBuf ? ringBuf.pos : this.tail.geometry.attributes.position, nor = ringBuf ? ringBuf.nor : this.tail.geometry.attributes.normal, S = this.tailSides;
    let nx = _v6.copy(up);
    for (let i = 0; i < N; i++) {
      const tan = _v5.copy(P[Math.min(N - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize();
      const bx = _v7.crossVectors(nx, tan).normalize(); const by = _v8.crossVectors(tan, bx).normalize(); nx = _v6.copy(by);
      const u = i / (N - 1), r = lerp(X.r * 1.02, 0.008, Math.pow(u, 0.8)) * this.size;
      for (let j = 0; j < S; j++) {
        const a = ((j + (ringBuf ? (i % 2) * 0.5 : 0)) / S) * TAU, ca = Math.cos(a), sa = Math.sin(a), k = i * S + j;
        const ox = bx.x * ca + by.x * sa, oy = bx.y * ca + by.y * sa, oz = bx.z * ca + by.z * sa;
        pos.setXYZ(k, P[i].x + ox * r, P[i].y + oy * r, P[i].z + oz * r); nor.setXYZ(k, ox, oy, oz);
      }
    }
    const tip = N * S; const tl = P[N - 1], td = _v5.copy(P[N - 1]).sub(P[N - 2]).normalize();
    pos.setXYZ(tip, tl.x + td.x * 0.02, tl.y + td.y * 0.02, tl.z + td.z * 0.02); nor.setXYZ(tip, td.x, td.y, td.z);
    pos.needsUpdate = true; nor.needsUpdate = true;
    if (ringBuf) {
      const fp = this.tail.geometry.attributes.position, fn = this.tail.geometry.attributes.normal, map = ringBuf.map, A = pos.array, Nn = nor.array, FA = fp.array, FN = fn.array;
      for (let q = 0; q < map.length; q++) { const k = map[q] * 3, o = q * 3; FA[o] = A[k]; FA[o + 1] = A[k + 1]; FA[o + 2] = A[k + 2]; FN[o] = Nn[k]; FN[o + 1] = Nn[k + 1]; FN[o + 2] = Nn[k + 2]; }
      fp.needsUpdate = true; fn.needsUpdate = true;
    }
  }
  resetTail() { this.tailReady = false; this.first = true; }
}
// a helper bone that turns half as far as its joint: the skin around a shoulder or knee keeps its volume
function half(h, joint) { h.quaternion.copy(h.userData.rest).slerp(joint.quaternion, 0.5); }
const SIDES = [['L', 1], ['R', -1]];
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3(), _v6 = new THREE.Vector3(), _v7 = new THREE.Vector3(), _v8 = new THREE.Vector3(), _v9 = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _e = new THREE.Euler(), DOWN = new THREE.Vector3(0, -1, 0);
