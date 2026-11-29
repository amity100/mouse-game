// Nino, the hero: a chubby lilac-grey mouse with huge ears and a red neckerchief, who has just stolen a wedge of cheese.
// Everything about him is procedural - the body is sculpted from primitives and the animation is computed, not played back.
import * as THREE from 'three';
import { Builder, G, VPBR, makeVPBRPhysical } from '../engine/pbr.js';
import { cheeseWedge } from './props.js';
import { Spring, clamp, lerp, smooth, noise1, ease, TAU } from '../engine/util.js';

const FUR = new THREE.Color(0xa29fbc), FUR_DARK = new THREE.Color(0x8582a2), BELLY = new THREE.Color(0xf4ecdf);
const PINK = 0xf3a5a8, PINK_D = 0xe58a92, RED = 0xd62b27, RED_D = 0xa81d1c;

export const POSE_KEYS = [
  'hipY', 'hipZ', 'pitch', 'roll', 'yaw', 'squash', 'lean', 'twist', 'sway', 'headP', 'headY', 'headR',
  'aLp', 'aLa', 'aLe', 'aLt', 'aRp', 'aRa', 'aRe', 'aRt', 'lLp', 'lLk', 'lLa', 'lRp', 'lRk', 'lRa',
  'earB', 'earS', 'eye', 'brow', 'mouth', 'lookX', 'lookY', 'chRx', 'chRy', 'chRz', 'chX', 'chY', 'chZ', 'tailUp',
];
export function makePose() { const p = {}; for (const k of POSE_KEYS) p[k] = 0; p.squash = 1; p.eye = 1; p.hipY = 0.5; return p; }
export function copyPose(a, b) { for (const k of POSE_KEYS) a[k] = b[k]; return a; }
export function mixPose(out, a, b, t) { for (const k of POSE_KEYS) out[k] = a[k] + (b[k] - a[k]) * t; return out; }

// ------------------------------------------------------------------ poses
// "carry" = the left arm hugging the cheese against the ribs
function carry(p, bounce = 0) {
  p.aLp = 0.55 + bounce * 0.08; p.aLa = 0.62; p.aLe = 1.75; p.aLt = -0.5;
  p.chRx = 0.15; p.chRy = 0.35; p.chRz = -0.25; p.chX = -0.02; p.chY = 0.0; p.chZ = 0.14;
}
export const POSES = {
  // phase: radians, one full cycle = two steps
  run(p, ph, intensity = 1) {
    const s = Math.sin(ph), c = Math.cos(ph);
    p.hipY = 0.44 + 0.055 * Math.cos(ph * 2 + 0.6) * intensity; p.hipZ = 0;
    p.pitch = 0; p.roll = 0; p.yaw = 0; p.squash = 1 + 0.045 * Math.cos(ph * 2 + 2.2);
    p.lean = 0.5; p.twist = 0.16 * s; p.sway = 0.07 * s;
    p.headP = -0.42 + 0.05 * Math.cos(ph * 2); p.headY = -0.1 * s; p.headR = -0.05 * s;
    carry(p, Math.cos(ph * 2));
    p.aRp = 0.15 - 1.05 * s; p.aRa = 0.18; p.aRe = 1.55 + 0.25 * s; p.aRt = 0;
    p.lLp = 0.1 + 1.0 * s; p.lLk = 0.35 + 1.15 * Math.max(0, c); p.lLa = -0.25 - 0.45 * s;
    p.lRp = 0.1 - 1.0 * s; p.lRk = 0.35 + 1.15 * Math.max(0, -c); p.lRa = -0.25 + 0.45 * s;
    p.earB = 0.55 + 0.08 * Math.cos(ph * 2 + 1); p.earS = 0.05;
    p.eye = 1.0; p.brow = 0.25; p.mouth = 0.25 + 0.1 * Math.cos(ph * 2); p.lookX = 0; p.lookY = 0; p.tailUp = 0.35;
  },
  // u: 0..1 through the jump, vy: +1 rising .. -1 falling
  air(p, u, vy) {
    const rise = clamp(vy), fall = clamp(-vy), apex = 1 - Math.abs(vy);
    p.hipY = 0.5; p.hipZ = 0; p.pitch = -0.28 * rise + 0.3 * fall; p.roll = 0; p.yaw = 0;
    p.squash = 1 + 0.2 * rise - 0.02 * apex + 0.08 * fall;
    p.lean = 0.25 + 0.15 * apex; p.twist = 0; p.sway = 0;
    p.headP = -0.25 - 0.2 * fall; p.headY = 0; p.headR = 0;
    // both paws thrust the cheese overhead like a trophy
    p.aLp = 2.75; p.aLa = 0.25; p.aLe = 0.25; p.aLt = 0;
    p.aRp = 2.75; p.aRa = 0.25; p.aRe = 0.25; p.aRt = 0;
    p.chRx = -1.35; p.chRy = 0; p.chRz = 0; p.chX = -0.2; p.chY = -0.16; p.chZ = 0.1;
    p.lLp = 0.3 * rise - 0.2 + 1.2 * apex + 0.9 * fall; p.lLk = 0.4 + 1.5 * apex + 0.5 * fall; p.lLa = -0.6 * rise + 0.3 * fall;
    p.lRp = -0.5 * rise - 0.2 + 1.0 * apex + 0.7 * fall; p.lRk = 0.2 + 1.7 * apex + 0.4 * fall; p.lRa = -0.6 * rise + 0.3 * fall;
    p.earB = 0.2 + 0.75 * rise - 0.5 * fall; p.earS = 0.1 + 0.25 * fall;
    p.eye = 1.15; p.brow = -0.1; p.mouth = 0.55; p.lookX = 0; p.lookY = 0.1 - 0.4 * fall; p.tailUp = 0.2 + 0.6 * fall;
  },
  // belly slide: u 0..1
  slide(p, u) {
    const inn = ease.outCubic(clamp(u / 0.22)), out = smooth((u - 0.8) / 0.2), k = inn * (1 - out);
    p.hipY = lerp(0.44, 0.2, k); p.hipZ = 0.1 * k; p.pitch = 1.32 * k; p.roll = 0; p.yaw = 0; p.squash = 1 - 0.1 * k;
    p.lean = lerp(0.5, 0.1, k); p.twist = 0; p.sway = 0;
    p.headP = lerp(-0.42, -1.25, k); p.headY = 0; p.headR = 0;
    p.aLp = lerp(0.55, 2.9, k); p.aLa = lerp(0.62, 0.2, k); p.aLe = lerp(1.75, 0.2, k); p.aLt = lerp(-0.5, 0, k);
    p.aRp = lerp(0.3, 2.9, k); p.aRa = 0.2; p.aRe = lerp(1.5, 0.2, k); p.aRt = 0;
    p.chRx = lerp(0.15, -1.5, k); p.chRy = lerp(0.35, 0, k); p.chRz = lerp(-0.25, 0, k); p.chX = lerp(-0.02, -0.2, k); p.chY = lerp(0, -0.12, k); p.chZ = lerp(0.14, 0.12, k);
    p.lLp = lerp(0.2, -1.25, k); p.lLk = lerp(0.6, 0.15, k); p.lLa = -0.9 * k;
    p.lRp = lerp(0.0, -1.35, k); p.lRk = lerp(0.6, 0.3, k); p.lRa = -0.9 * k;
    p.earB = lerp(0.55, 1.15, k); p.earS = 0.2 * k; p.eye = 0.85; p.brow = 0.5; p.mouth = 0.15; p.lookX = 0; p.lookY = 0.25 * k; p.tailUp = 0.9 * k;
  },
  // standing still, breathing, sniffing
  idle(p, t) {
    const b = Math.sin(t * 2.4);
    p.hipY = 0.5 + 0.012 * b; p.hipZ = 0; p.pitch = 0; p.roll = 0; p.yaw = 0; p.squash = 1 + 0.02 * b;
    p.lean = 0.14; p.twist = 0; p.sway = 0; p.headP = -0.05 + 0.03 * Math.sin(t * 9) * (Math.sin(t * 1.3) > 0.4 ? 1 : 0); p.headY = 0.25 * Math.sin(t * 0.9); p.headR = 0;
    carry(p, 0);
    p.aRp = 0.2; p.aRa = 0.2; p.aRe = 1.1; p.aRt = 0;
    p.lLp = 0.25; p.lLk = 0.55; p.lLa = 0.3; p.lRp = 0.25; p.lRk = 0.55; p.lRa = 0.3;
    p.earB = 0.1 + 0.05 * b; p.earS = 0; p.eye = 1; p.brow = 0; p.mouth = 0.05; p.lookX = 0.3 * Math.sin(t * 0.9); p.lookY = 0; p.tailUp = 0.1;
  },
  // caught in the act: frozen, eyes like saucers, cheese clutched to the chest
  freeze(p, t) {
    const sh = Math.sin(t * 55) * 0.012;
    p.hipY = 0.53; p.hipZ = 0; p.pitch = -0.08; p.roll = sh; p.yaw = 0; p.squash = 1.1;
    p.lean = -0.05; p.twist = 0; p.sway = 0; p.headP = -0.1; p.headY = 0; p.headR = 0;
    p.aLp = 0.9; p.aLa = 0.3; p.aLe = 2.1; p.aLt = -0.7; p.aRp = 0.9; p.aRa = 0.3; p.aRe = 2.1; p.aRt = 0.7;
    p.chRx = 0.2; p.chRy = 1.2; p.chRz = 0; p.chX = -0.1; p.chY = 0.02; p.chZ = 0.1;
    p.lLp = 0.05; p.lLk = 0.15; p.lLa = 0.1; p.lRp = 0.05; p.lRk = 0.15; p.lRa = 0.1;
    p.earB = -0.25; p.earS = 0.2; p.eye = 1.45; p.brow = -0.5; p.mouth = 0.5; p.lookX = 0; p.lookY = 0.3; p.tailUp = 1.2;
  },
  // reaching out to grab the cheese (k: 0 = hands at sides, 1 = full reach)
  reach(p, t, k = 1) {
    POSES.idle(p, t);
    p.lean = 0.14 + 0.35 * k; p.headP = -0.05 - 0.3 * k; p.headY = 0;
    p.aRp = lerp(0.2, 1.6, k); p.aRe = lerp(1.1, 0.25, k); p.aLp = lerp(0.2, 1.5, k); p.aLe = lerp(1.1, 0.3, k); p.aLa = 0.2; p.aLt = 0;
    p.eye = 1.15; p.brow = -0.15; p.mouth = 0.3 * k; p.earB = -0.05; p.lookY = -0.1;
  },
  // knocked silly / tumbling: generic ragdoll-ish spread
  tumble(p, t) {
    p.hipY = 0.5; p.hipZ = 0; p.pitch = 0; p.roll = 0; p.yaw = 0; p.squash = 1; p.lean = 0.1; p.twist = 0.3 * Math.sin(t * 9); p.sway = 0;
    p.headP = 0.2 * Math.sin(t * 11); p.headY = 0.4 * Math.sin(t * 7); p.headR = 0;
    p.aLp = 1.6 + Math.sin(t * 13); p.aLa = 0.9; p.aLe = 0.6; p.aLt = 0; p.aRp = 1.4 + Math.cos(t * 12); p.aRa = 0.9; p.aRe = 0.6; p.aRt = 0;
    p.chRx = 0; p.chRy = 0; p.chRz = 0; p.chX = 0; p.chY = 0; p.chZ = 0.1;
    p.lLp = 0.6 * Math.sin(t * 14); p.lLk = 0.5; p.lLa = 0; p.lRp = 0.6 * Math.cos(t * 13); p.lRk = 0.5; p.lRa = 0;
    p.earB = 0.3 * Math.sin(t * 10); p.earS = 0.3; p.eye = 1.4; p.brow = -0.5; p.mouth = 0.9; p.lookX = Math.sin(t * 9) * 0.5; p.lookY = Math.cos(t * 8) * 0.5; p.tailUp = 0.5;
  },
  // sitting dazed on the floor (after a hit)
  dazed(p, t) {
    p.hipY = 0.2; p.hipZ = 0; p.pitch = -0.25; p.roll = 0.08 * Math.sin(t * 3); p.yaw = 0; p.squash = 0.95; p.lean = -0.1; p.twist = 0; p.sway = 0.06 * Math.sin(t * 3);
    p.headP = 0.15; p.headY = 0.3 * Math.sin(t * 3); p.headR = 0.25 * Math.cos(t * 3);
    p.aLp = 0.2; p.aLa = 0.5; p.aLe = 0.3; p.aLt = 0; p.aRp = 0.2; p.aRa = 0.5; p.aRe = 0.3; p.aRt = 0;
    p.chRx = 0; p.chRy = 0; p.chRz = 0; p.chX = 0; p.chY = 0; p.chZ = 0.1;
    p.lLp = 1.5; p.lLk = 0.15; p.lLa = 0.5; p.lRp = 1.5; p.lRk = 0.15; p.lRa = 0.5;
    p.earB = 0.5; p.earS = 0.5; p.eye = 0.55; p.brow = -0.3; p.mouth = 0.4; p.lookX = Math.sin(t * 6); p.lookY = Math.cos(t * 6); p.tailUp = 0;
  },
  // triumphant leap (final frame through the doors)
  hero(p, t) {
    p.hipY = 0.5; p.hipZ = 0; p.pitch = 0.5; p.roll = 0; p.yaw = 0; p.squash = 1.12; p.lean = 0.1; p.twist = 0.2; p.sway = 0;
    p.headP = -0.6; p.headY = 0; p.headR = 0;
    p.aLp = 2.9; p.aLa = 0.3; p.aLe = 0.15; p.aLt = 0; p.aRp = -0.6; p.aRa = 0.5; p.aRe = 0.4; p.aRt = 0;
    p.chRx = -1.3; p.chRy = 0; p.chRz = 0; p.chX = -0.05; p.chY = -0.16; p.chZ = 0.1;
    p.lLp = 1.2; p.lLk = 1.5; p.lLa = 0; p.lRp = -0.9; p.lRk = 0.3; p.lRa = -0.7;
    p.earB = 0.9; p.earS = 0.1; p.eye = 1.1; p.brow = 0.55; p.mouth = 0.8; p.lookX = 0; p.lookY = 0; p.tailUp = 0.6;
  },
};

// ------------------------------------------------------------------ the character
export class Mouse {
  constructor() {
    const root = this.root = new THREE.Group(); root.name = 'mouse';
    this.size = 0.86; root.scale.setScalar(this.size);
    this.fur = makeVPBRPhysical({ sheen: 1.0, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xcfc9e0) });
    const N = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
    const put = (node, fn, mat = VPBR) => { const b = new Builder(); fn(b); const m = b.mesh(mat); node.add(m); return m; };

    this.pivot = N(root); this.hips = N(this.pivot, 0, 0.5, 0); this.torso = N(this.hips);
    // ---- body: a soft pear ----
    put(this.torso, (b) => {
      b.add(G.lathe([[0, -0.1], [0.16, -0.09], [0.29, 0.0], [0.345, 0.16], [0.33, 0.32], [0.26, 0.47], [0.18, 0.58], [0.1, 0.65], [0, 0.67]], 22), {
        scale: [1, 1, 1.06], color: FUR, rough: 0.85,
        paint: (x, y, z, nx, ny, nz, c) => { const k = smooth((nz - 0.2) / 0.5) * smooth((0.52 - y) / 0.22); c.lerp(BELLY, k); if (nz < -0.3) c.lerp(FUR_DARK, 0.35 * smooth((-nz - 0.3) / 0.5)); },
      });
    }, this.fur);
    // ---- neckerchief ----
    put(this.torso, (b) => {
      b.add(G.torus(0.185, 0.062, 8, 18), { pos: [0, 0.56, 0.01], rot: [Math.PI / 2 + 0.12, 0, 0], scale: [1, 1, 0.8], color: RED, rough: 0.6 });
      b.add(G.sphere(0.075, 10, 8), { pos: [0, 0.52, 0.2], color: RED_D, rough: 0.6 });
      b.add(G.cone(0.11, 0.22, 8), { pos: [0, 0.44, 0.2], rot: [Math.PI + 0.2, 0, 0], scale: [1, 1, 0.45], color: RED, rough: 0.6 });
    });
    this.scarfL = N(this.torso, 0.06, 0.6, -0.17); this.scarfR = N(this.torso, -0.07, 0.6, -0.17);
    for (const [n, len] of [[this.scarfL, 0.36], [this.scarfR, 0.29]]) put(n, (b) => {
      b.add(G.cone(0.1, len, 6), { pos: [0, 0, -len / 2], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.3], color: RED, color2: RED_D, rough: 0.6 });
    });

    // ---- head ----
    this.neck = N(this.torso, 0, 0.62, 0.02); this.head = N(this.neck, 0, 0.0, 0);
    const HC = [0, 0.3, 0.05];   // head centre in head space
    put(this.head, (b) => {
      b.add(G.sphere(0.36, 26, 20), {
        pos: HC, scale: [1.08, 0.96, 1.0], color: FUR, rough: 0.85,
        paint: (x, y, z, nx, ny, nz, c) => { const k = smooth((z - 0.1) / 0.2) * smooth((0.06 - y) / 0.22); c.lerp(BELLY, k); if (nz < -0.4) c.lerp(FUR_DARK, 0.3); },
      });
      // muzzle + cheeks
      b.add(G.sphere(0.17, 18, 14), { pos: [0, HC[1] - 0.08, HC[2] + 0.3], scale: [1.05, 0.82, 1.1], color: BELLY, rough: 0.85 });
      for (const s of [-1, 1]) b.add(G.sphere(0.135, 14, 10), { pos: [s * 0.15, HC[1] - 0.13, HC[2] + 0.24], scale: [1.1, 0.9, 1], color: BELLY, rough: 0.85 });
      // tuft of hair
      for (let i = 0; i < 3; i++) b.add(G.cone(0.05, 0.16, 6), { pos: [(i - 1) * 0.05, HC[1] + 0.36, HC[2] + 0.06 - Math.abs(i - 1) * 0.02], rot: [0.5, 0, (1 - i) * 0.5], color: FUR_DARK, rough: 0.85 });
    }, this.fur);
    put(this.head, (b) => {
      b.add(G.sphere(0.062, 12, 10), { pos: [0, HC[1] - 0.045, HC[2] + 0.485], scale: [1.15, 0.9, 1], color: PINK_D, rough: 0.2 });
      // eye whites
      for (const s of [-1, 1]) b.add(G.sphere(0.112, 18, 14), { pos: [s * 0.145, HC[1] + 0.07, HC[2] + 0.27], scale: [1, 1.12, 0.8], color: 0xffffff, rough: 0.12 });
    });
    // mouth (a dark cavity that opens) + buck teeth
    this.jaw = N(this.head, 0, HC[1] - 0.19, HC[2] + 0.3);
    put(this.jaw, (b) => {
      b.add(G.sphere(0.075, 12, 8), { scale: [1.2, 1, 0.8], color: 0x3a1418, rough: 0.6 });
      b.add(G.sphere(0.05, 8, 6), { pos: [0, -0.03, 0.02], scale: [1.1, 0.5, 0.8], color: 0xe2707a, rough: 0.5 });
    });
    put(this.head, (b) => { for (const s of [-1, 1]) b.add(G.rbox(0.042, 0.06, 0.02, 0.012, 1), { pos: [s * 0.024, HC[1] - 0.165, HC[2] + 0.385], color: 0xfffdf4, rough: 0.2 }); });
    // pupils, lids, brows
    this.pupils = []; this.lids = []; this.brows = [];
    for (const s of [-1, 1]) {
      const eye = N(this.head, s * 0.145, HC[1] + 0.07, HC[2] + 0.27);
      const pu = N(eye);
      put(pu, (b) => {
        b.add(G.sphere(0.08, 16, 12), { pos: [0, -0.004, 0.062], scale: [1, 1.14, 0.5], color: 0x0b0910, rough: 0.04 });
        b.add(G.sphere(0.026, 8, 6), { pos: [0.028, 0.04, 0.094], scale: [1, 1, 0.5], color: 0xffffff, rough: 1, emit: 1.6 });
        b.add(G.sphere(0.012, 6, 5), { pos: [-0.026, -0.03, 0.096], scale: [1, 1, 0.5], color: 0xffffff, rough: 1, emit: 1.0 });
      });
      const lid = N(eye);
      put(lid, (b) => { b.add(G.hemi(0.119, 16, 8), { scale: [1, 1.12, 0.84], color: FUR, rough: 0.85 }); }, this.fur);
      const br = N(this.head, s * 0.15, HC[1] + 0.25, HC[2] + 0.29);
      put(br, (b) => { b.add(G.capsule(0.017, 0.1, 6, 3), { rot: [0, 0, Math.PI / 2 + s * 0.18], color: 0x5d5870, rough: 0.8 }); });
      this.pupils.push(pu); this.lids.push(lid); this.brows.push(br);
    }
    // whiskers
    this.whiskers = [];
    for (const s of [-1, 1]) {
      const w = N(this.head, s * 0.17, HC[1] - 0.1, HC[2] + 0.34);
      put(w, (b) => { for (let i = 0; i < 3; i++) b.add(G.cyl(0.004, 0.008, 0.36, 4), { pos: [s * 0.17, (i - 1) * 0.045, -0.02], rot: [0, 0, s * (Math.PI / 2 - (i - 1) * 0.22)], color: 0xf7f3ff, rough: 0.4 }); });
      this.whiskers.push(w);
    }
    // ears: big soft discs
    this.ears = [];
    for (const s of [-1, 1]) {
      const e = N(this.head, s * 0.25, HC[1] + 0.24, HC[2] - 0.05);
      e.rotation.order = 'ZXY';
      put(e, (b) => {
        b.add(G.sphere(0.3, 22, 16), { pos: [s * 0.06, 0.25, 0], scale: [1, 1, 0.2], color: FUR, rough: 0.85 });
      }, this.fur);
      put(e, (b) => { b.add(G.sphere(0.225, 18, 12), { pos: [s * 0.06, 0.25, 0.038], scale: [1, 1, 0.14], color: PINK, color2: 0xf7b9b6, rough: 0.6 }); });
      this.ears.push(e);
    }

    // ---- arms ----
    this.arms = [];
    for (const s of [1, -1]) {                 // +1 = his left (carries the cheese)
      const sh = N(this.torso, s * 0.235, 0.5, 0.04); sh.rotation.order = 'YZX';
      put(sh, (b) => { b.add(G.capsule(0.058, 0.15, 10, 4), { pos: [0, -0.09, 0], color: FUR, rough: 0.85 }); }, this.fur);
      const el = N(sh, 0, -0.19, 0);
      put(el, (b) => { b.add(G.capsule(0.05, 0.13, 10, 4), { pos: [0, -0.08, 0], color: FUR, rough: 0.85 }); }, this.fur);
      const hand = N(el, 0, -0.18, 0);
      put(hand, (b) => {
        b.add(G.sphere(0.066, 12, 9), { scale: [1, 0.85, 1.05], color: PINK, rough: 0.5 });
        for (let i = 0; i < 3; i++) b.add(G.sphere(0.03, 7, 5), { pos: [(i - 1) * 0.04, -0.05, 0.035], color: PINK, rough: 0.5 });
      });
      this.arms.push({ sh, el, hand, s });
    }
    // ---- the cheese (rides in his left paw) ----
    this.cheese = N(this.arms[0].hand);
    put(this.cheese, (b) => { b.push([0, -0.22, 0], null, 0.5); cheeseWedge(b, { len: 1.5, w: 1.25, h: 0.9 }); b.pop(); });

    // ---- legs ----
    this.legs = [];
    for (const s of [1, -1]) {
      const hip = N(this.hips, s * 0.17, 0.02, 0);
      put(hip, (b) => { b.add(G.capsule(0.095, 0.1, 10, 4), { pos: [0, -0.08, 0], color: FUR, rough: 0.85 }); }, this.fur);
      const knee = N(hip, 0, -0.17, 0);
      put(knee, (b) => { b.add(G.capsule(0.06, 0.1, 10, 4), { pos: [0, -0.08, 0], color: FUR, rough: 0.85 }); }, this.fur);
      const ankle = N(knee, 0, -0.16, 0);
      put(ankle, (b) => {
        b.add(G.sphere(0.075, 12, 9), { pos: [0, -0.02, 0.09], scale: [1.05, 0.62, 2.2], color: PINK, rough: 0.5 });
        for (let i = 0; i < 3; i++) b.add(G.sphere(0.034, 7, 5), { pos: [(i - 1) * 0.05, -0.025, 0.25], scale: [1, 0.8, 1.3], color: PINK, rough: 0.5 });
      });
      this.legs.push({ hip, knee, ankle, s });
    }

    // ---- tail: simulated rope, rebuilt every frame ----
    this.tailN = 14; this.tailSides = 7; this.tailLen = 1.7;
    this.tailP = []; for (let i = 0; i < this.tailN; i++) this.tailP.push(new THREE.Vector3());
    const tg = new THREE.BufferGeometry();
    const vc = this.tailN * this.tailSides + 1;
    tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vc * 3), 3).setUsage(THREE.DynamicDrawUsage));
    tg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(vc * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const col = new Float32Array(vc * 3), pbr = new Float32Array(vc * 3), c = new THREE.Color(PINK);
    for (let i = 0; i < vc; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; pbr[i * 3] = 0.5; }
    tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.setAttribute('aPbr', new THREE.BufferAttribute(pbr, 3));
    const idx = [];
    for (let i = 0; i < this.tailN - 1; i++) for (let j = 0; j < this.tailSides; j++) {
      const a = i * this.tailSides + j, b2 = i * this.tailSides + (j + 1) % this.tailSides, c2 = a + this.tailSides, d = b2 + this.tailSides;
      idx.push(a, c2, b2, b2, c2, d);
    }
    const last = (this.tailN - 1) * this.tailSides;
    for (let j = 0; j < this.tailSides; j++) idx.push(last + j, vc - 1, last + (j + 1) % this.tailSides);
    tg.setIndex(idx);
    this.tail = new THREE.Mesh(tg, VPBR); this.tail.frustumCulled = false; this.tail.castShadow = true;
    this.tailReady = false;

    root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });

    // ---- animation state ----
    this.pose = makePose(); this.from = makePose(); this.target = makePose();
    POSES.idle(this.pose, 0); copyPose(this.from, this.pose);
    this.blend = 0; this.blendDur = 0.12;
    this.state = 'idle'; this.time = 0; this.phase = 0;
    this.sq = new Spring(260, 15, 0);                // landing squash
    this.earSp = [new Spring(90, 9, 0), new Spring(90, 9, 0)];
    this.earSide = new Spring(110, 10, 0);
    this.scarf = [new Spring(60, 7, 0), new Spring(52, 6, 0)];
    this.scarfSide = new Spring(50, 6, 0);
    this.whisk = new Spring(180, 9, 0);
    this.bank = new Spring(150, 17, 0);
    this.blinkT = 2; this.blink = 0;
    this.lastPos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.first = true;
    this.override = null;     // optional (pose, dt, time) => void, runs after the state pose
    this.cheeseVisible = true;
    this.squashExtra = 1;
  }

  addTo(scene) { scene.add(this.root); scene.add(this.tail); }

  /** switch animation state with a short cross-fade */
  setState(name, dur = 0.11) {
    if (name === this.state) return;
    copyPose(this.from, this.pose); this.blend = 1; this.blendDur = Math.max(0.001, dur);
    this.state = name; this.stateTime = 0;
  }
  land(strength = 1) { this.sq.kick(-3.2 * strength); }
  bump(strength = 1) { this.sq.kick(2.0 * strength); this.whisk.kick(8 * strength); }

  /**
   * params: { u (state progress 0..1), vy (-1..1), lateral (sideways speed, + = to his left), runRate, intensity }
   */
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
    if (this.blend > 0) {
      this.blend = Math.max(0, this.blend - dt / this.blendDur);
      mixPose(this.pose, t, this.from, smooth(this.blend));
    } else copyPose(this.pose, t);
    this.apply(dt, params);
  }

  apply(dt, params = {}) {
    const p = this.pose, lat = params.lateral || 0;
    // world velocity (for secondary motion)
    this.root.updateMatrixWorld(true);
    const wp = _v1.setFromMatrixPosition(this.root.matrixWorld);
    if (this.first) { this.lastPos.copy(wp); this.first = false; }
    if (dt > 1e-5) this.vel.copy(wp).sub(this.lastPos).divideScalar(dt);
    this.lastPos.copy(wp);
    const vy = clamp(this.vel.y / 14, -1.5, 1.5);

    this.sq.target = 0; this.sq.step(dt);
    this.bank.target = clamp(lat * 0.055, -0.5, 0.5); this.bank.step(dt);
    const sqv = clamp(p.squash * (1 + this.sq.x) * this.squashExtra, 0.05, 1.8), inv = 1 / Math.sqrt(Math.max(0.2, sqv));
    this.pivot.scale.set(inv, sqv, inv);
    this.pivot.rotation.set(p.pitch, p.yaw + this.bank.x * 0.5, p.roll - this.bank.x, 'YXZ');
    this.hips.position.set(0, p.hipY, p.hipZ);
    this.torso.rotation.set(p.lean, p.twist, p.sway, 'YXZ');
    this.head.rotation.set(p.headP, p.headY, p.headR + this.bank.x * 0.5, 'YXZ');

    for (const a of this.arms) {
      const L = a.s > 0, pitch = L ? p.aLp : p.aRp, abd = L ? p.aLa : p.aRa, elb = L ? p.aLe : p.aRe, tw = L ? p.aLt : p.aRt;
      a.sh.rotation.set(-pitch, tw, a.s * abd);
      a.el.rotation.set(-elb, 0, 0);
    }
    this.cheese.visible = this.cheeseVisible;
    this.cheese.position.set(p.chX, p.chY, p.chZ); this.cheese.rotation.set(p.chRx, p.chRy, p.chRz, 'YXZ');
    for (const l of this.legs) {
      const L = l.s > 0;
      l.hip.rotation.x = -(L ? p.lLp : p.lRp); l.knee.rotation.x = L ? p.lLk : p.lRk; l.ankle.rotation.x = -(L ? p.lLa : p.lRa);
    }

    // ears: flop with vertical motion, splay with sideways motion
    this.earSide.target = clamp(lat * 0.03, -0.4, 0.4); this.earSide.step(dt);
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? -1 : 1, sp = this.earSp[i];
      sp.target = clamp(-vy * 0.5, -0.5, 0.7); sp.step(dt);
      const e = this.ears[i];
      e.rotation.set(-(p.earB + sp.x) + 0.0, s * -0.25, s * (0.42 + p.earS) + this.earSide.x * 0.8);
    }
    // neckerchief tails stream behind
    const speed = Math.hypot(this.vel.x, this.vel.z);
    this.scarfSide.target = clamp(lat * 0.06, -0.8, 0.8); this.scarfSide.step(dt);
    for (let i = 0; i < 2; i++) {
      const sp = this.scarf[i];
      const flap = noise1(this.time * (7 + i * 2) + i * 10) * Math.min(1, speed / 10);
      sp.target = clamp(speed / 16, 0, 1) * 1.0 - 0.9 + flap * 0.45 - vy * 0.4; sp.step(dt);
      const n = i === 0 ? this.scarfL : this.scarfR;
      n.rotation.set(-sp.x - p.lean * 0.6, (i ? -0.25 : 0.25) + this.scarfSide.x, 0, 'YXZ');
    }
    // face
    this.blinkT -= dt;
    if (this.blinkT < 0) { this.blinkT = 1.6 + Math.random() * 3.2; this.blink = 1; }
    if (this.blink > 0) this.blink = Math.max(0, this.blink - dt * 9);
    const blinkK = this.blink > 0 ? Math.sin(this.blink * Math.PI) : 0;
    const open = clamp(p.eye * (1 - blinkK), 0, 1.5);
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? -1 : 1;
      this.lids[i].rotation.x = lerp(0.05, -1.25, clamp(open)) - Math.max(0, open - 1) * 1.6;
      this.lids[i].visible = open < 1.25;
      const sc = 1 + Math.max(0, open - 1) * 0.3;
      this.pupils[i].scale.setScalar(lerp(1, 0.78, clamp(open - 1) * 2) * sc);
      this.pupils[i].rotation.set(-p.lookY * 0.35, p.lookX * 0.4, 0);
      this.brows[i].rotation.z = s * p.brow * 0.7; this.brows[i].position.y = 0.3 + 0.25 + Math.max(0, open - 1) * 0.07 - Math.max(0, p.brow) * 0.04;
    }
    this.jaw.scale.set(0.7 + p.mouth * 0.5, 0.15 + p.mouth * 1.1, 1);
    this.whisk.target = 0; this.whisk.step(dt);
    for (let i = 0; i < 2; i++) this.whiskers[i].rotation.z = (i ? 1 : -1) * (this.whisk.x * 0.3 + Math.sin(this.time * 23 + i) * 0.03);

    this.updateTail(dt, p, speed);
  }

  updateTail(dt, p, speed) {
    const N = this.tailN, seg = (this.tailLen * this.size) / (N - 1);
    this.torso.updateWorldMatrix(true, false);
    const base = _v1.set(0, 0.0, -0.3).applyMatrix4(this.torso.matrixWorld);
    // rest direction: back and up, in the mouse's heading frame
    const q = _q.setFromRotationMatrix(this.root.matrixWorld);
    const back = _v2.set(0, 0, -1).applyQuaternion(q), up = _v3.set(0, 1, 0), side = _v4.set(1, 0, 0).applyQuaternion(q);
    const P = this.tailP;
    if (!this.tailReady) {
      for (let i = 0; i < N; i++) P[i].copy(base).addScaledVector(back, i * seg);
      this.tailReady = true;
    }
    P[0].copy(base);
    const wave = Math.min(1, speed / 9);
    for (let i = 1; i < N; i++) {
      const u = i / (N - 1);
      // target: an S-curve that lifts towards the tip, plus a travelling wave when running
      const lift = (p.tailUp * (0.25 + u * 1.1) + 0.12 * Math.sin(u * 3.1)) * this.tailLen * this.size * u;
      const wag = Math.sin(this.time * 13 - u * 5.5) * 0.16 * u * wave + Math.sin(this.time * 2.3 - u * 3) * 0.1 * u * (1 - wave);
      _v5.copy(base).addScaledVector(back, i * seg * (1 - 0.35 * p.tailUp * u)).addScaledVector(up, lift).addScaledVector(side, wag * this.tailLen * this.size);
      const k = lerp(34, 7, Math.pow(u, 0.7));
      P[i].lerp(_v5, 1 - Math.exp(-k * dt));
      if (P[i].y < 0.045) P[i].y = 0.045;
    }
    for (let it = 0; it < 2; it++) for (let i = 1; i < N; i++) {
      _v5.copy(P[i]).sub(P[i - 1]); const d = _v5.length() || 1e-4;
      P[i].copy(P[i - 1]).addScaledVector(_v5, seg / d);
    }
    // skin the rope
    const pos = this.tail.geometry.attributes.position, nor = this.tail.geometry.attributes.normal, S = this.tailSides;
    let nx = _v6.copy(up);
    for (let i = 0; i < N; i++) {
      const tan = _v5.copy(P[Math.min(N - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize();
      const bx = _v7.crossVectors(nx, tan).normalize(); const by = _v8.crossVectors(tan, bx).normalize(); nx = _v6.copy(by);
      const u = i / (N - 1), r = lerp(0.062, 0.012, Math.pow(u, 0.8)) * this.size;
      for (let j = 0; j < S; j++) {
        const a = (j / S) * TAU, ca = Math.cos(a), sa = Math.sin(a), k = i * S + j;
        const ox = bx.x * ca + by.x * sa, oy = bx.y * ca + by.y * sa, oz = bx.z * ca + by.z * sa;
        pos.setXYZ(k, P[i].x + ox * r, P[i].y + oy * r, P[i].z + oz * r); nor.setXYZ(k, ox, oy, oz);
      }
    }
    const tip = N * S; const tl = P[N - 1], td = _v5.copy(P[N - 1]).sub(P[N - 2]).normalize();
    pos.setXYZ(tip, tl.x + td.x * 0.03, tl.y + td.y * 0.03, tl.z + td.z * 0.03); nor.setXYZ(tip, td.x, td.y, td.z);
    pos.needsUpdate = true; nor.needsUpdate = true;
  }
  resetTail() { this.tailReady = false; this.first = true; }
}
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3(), _v6 = new THREE.Vector3(), _v7 = new THREE.Vector3(), _v8 = new THREE.Vector3();
const _q = new THREE.Quaternion();
