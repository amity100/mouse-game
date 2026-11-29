// Nino, the hero: a lean grown rat with a red neckerchief who has just stolen a wedge of cheese.
// His body is one continuous sculpted, skinned mesh with shell fur (built by tools/sculpt); the animation is
// computed every frame rather than played back - poses for the skeleton plus springs for ears, scarf, whiskers and tail.
import * as THREE from 'three';
import { Builder, G, VPBR, patchEnv } from '../engine/pbr.js';
import { makeCharMaterial } from '../engine/charmat.js';
import { canvas } from '../engine/textures.js';
import { Spring, clamp, lerp, smooth, noise1, ease, TAU } from '../engine/util.js';

const HS = 1.16;                 // head scale used by the sculpt
const PINK = 0xe2a09a, LID = 0x4a4448;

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
    p.headP = -0.62 + 0.05 * Math.cos(ph * 2); p.headY = -0.1 * s; p.headR = -0.05 * s;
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
function eyeTexture() {
  // v runs from the back of the eyeball (bottom of the canvas) to the pupil (top)
  const c = canvas(32, 256), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, '#040303'); g.addColorStop(0.115, '#060404'); g.addColorStop(0.13, '#2c1708');
  g.addColorStop(0.19, '#6e4416'); g.addColorStop(0.255, '#4a2a0e'); g.addColorStop(0.29, '#1c0f07'); g.addColorStop(0.305, '#120a06');
  g.addColorStop(0.32, '#cfc7bc'); g.addColorStop(0.5, '#ddd6cc'); g.addColorStop(0.8, '#d9bdb6'); g.addColorStop(1, '#c79c96');
  x.fillStyle = g; x.fillRect(0, 0, 32, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Mouse {
  constructor(models, { tier = 'high' } = {}) {
    const root = this.root = new THREE.Group(); root.name = 'mouse';
    this.size = 0.96; root.scale.setScalar(this.size);
    this.pivot = new THREE.Group(); root.add(this.pivot);
    const N = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
    const put = (node, fn, mat = VPBR) => { const b = new Builder(); fn(b); const m = b.mesh(mat); node.add(m); return m; };

    // ---- skeleton + skin (two levels of detail share one skeleton)
    const mdl = models.get('mouse'), sk = mdl.bones(), B = this.B = sk.byName;
    sk.roots[0].updateMatrixWorld(true);
    this.skeleton = new THREE.Skeleton(sk.list);
    this.pivot.add(sk.roots[0]);
    this.comb = { value: new THREE.Vector3(0, -0.3, -0.45) };
    const build = (model, shells, len, density) => {
      const g = model.geometry(), grp = new THREE.Group(), list = [];
      for (let i = 0; i <= shells; i++) {
        const mat = makeCharMaterial({ fur: { shell: i / shells, len, density, comb: this.comb } });
        const m = new THREE.SkinnedMesh(g, mat); m.bind(this.skeleton, new THREE.Matrix4());
        m.frustumCulled = false; m.castShadow = i === 0; m.receiveShadow = true; m.renderOrder = i;
        grp.add(m); list.push(m);
      }
      this.pivot.add(grp); return grp;
    };
    const low = tier === 'low';
    this.lodHi = build(mdl, low ? 5 : tier === 'med' ? 8 : 11, 0.05, 170);
    this.lodLo = build(models.get('mouse.lo'), low ? 4 : 6, 0.056, 88);
    this.setDetail(false);

    // ---- eyes: glossy eyeballs with iris and pupil, a lid that can blink and narrow
    const eyeGeo = new THREE.SphereGeometry(0.0635 * HS, 28, 20); eyeGeo.rotateX(Math.PI / 2);
    const eyeMat = patchEnv(new THREE.MeshPhysicalMaterial({ map: eyeTexture(), roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.5 }));
    this.eyes = []; this.lids = []; this.lowLids = [];
    for (const s of [1, -1]) {
      const socket = N(B.head, s * 0.106 * HS, 0.158 * HS, 0.222 * HS);
      const eye = new THREE.Mesh(eyeGeo, eyeMat); eye.rotation.order = 'YXZ'; socket.add(eye);
      const lid = N(socket), low = N(socket);
      // lids are caps (not half spheres), so their edge is a clean curve from any angle
      put(lid, (b) => b.add(new THREE.SphereGeometry(0.0672 * HS, 22, 10, 0, Math.PI * 2, 0, 1.2), { color: LID, color2: 0x8f888c, rough: 0.8 }));
      put(low, (b) => b.add(new THREE.SphereGeometry(0.0664 * HS, 22, 8, 0, Math.PI * 2, 0, 0.95), { rot: [Math.PI, 0, 0], color: 0x8f888c, color2: LID, rough: 0.8 }));
      this.eyes.push({ eye, s, rest: s * 0.2 }); this.lids.push(lid); this.lowLids.push(low);
    }
    // ---- incisors
    put(B.head, (b) => { for (const s of [1, -1]) b.add(G.rbox(0.02, 0.04, 0.018, 0.008, 2), { pos: [s * 0.011 * HS, 0.004 * HS, 0.44 * HS], rot: [0.12, 0, 0], color: 0xf7efcf, color2: 0xfffaf0, rough: 0.2 }); });
    put(B.jaw, (b) => { for (const s of [1, -1]) b.add(G.rbox(0.016, 0.04, 0.016, 0.006, 2), { pos: [s * 0.0095 * HS, -0.052 * HS, 0.262 * HS], color: 0xf7efcf, rough: 0.2 }); });
    // ---- whiskers
    this.whiskers = [];
    for (const s of [1, -1]) {
      const w = N(B.head, s * 0.078 * HS, 0.052 * HS, 0.385 * HS);
      put(w, (b) => {
        for (let i = 0; i < 6; i++) {
          const up = (i % 3 - 1) * 0.3, back = Math.floor(i / 3) * 0.035, len = 0.3 + (i % 3 === 1 ? 0.07 : 0) - Math.floor(i / 3) * 0.05;
          b.push([0, (i % 3 - 1) * 0.014, -back], [0, s * -0.25, s * (Math.PI / 2) * -1 + s * up], 1);
          b.add(G.cyl(0.0008, 0.0026, len, 4), { pos: [0, len / 2, 0], color: 0xe6e2ea, rough: 0.35 });
          b.pop();
        }
      });
      this.whiskers.push(w);
    }
    // ---- the cheese (rides in his left paw)
    this.cheese = N(B.handL);
    const cg = models.get('cheese').geometry();
    cg.deleteAttribute('skinIndex'); cg.deleteAttribute('skinWeight');
    const cm = new THREE.Mesh(cg, makeCharMaterial({}));
    cm.scale.setScalar(0.62); cm.position.set(0, -0.16, 0.0); cm.castShadow = true; this.cheese.add(cm);
    this.cheeseGeo = models.get('cheese.lo').geometry(); this.cheeseGeo.deleteAttribute('skinIndex'); this.cheeseGeo.deleteAttribute('skinWeight');

    // ---- tail: a simulated rope skinned every frame
    this.tailN = 18; this.tailSides = 8; this.tailLen = 2.15;
    this.tailP = []; for (let i = 0; i < this.tailN; i++) this.tailP.push(new THREE.Vector3());
    const tg = new THREE.BufferGeometry(), vc = this.tailN * this.tailSides + 1;
    tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vc * 3), 3).setUsage(THREE.DynamicDrawUsage));
    tg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(vc * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const col = new Float32Array(vc * 3), pbr = new Float32Array(vc * 3), c = new THREE.Color();
    for (let i = 0; i < vc; i++) {
      const ring = Math.floor(i / this.tailSides), k = 0.86 + 0.14 * (ring % 2);
      c.set(PINK).multiplyScalar(k); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; pbr[i * 3] = 0.5;
    }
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
    this.combV = new THREE.Vector3();
    this.blinkT = 2; this.blink = 0;
    this.lastPos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.first = true;
    this.override = null;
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
  land(strength = 1) { this.sq.kick(-3.2 * strength); }
  bump(strength = 1) { this.sq.kick(2.0 * strength); this.whisk.kick(8 * strength); }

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
    const p = this.pose, lat = params.lateral || 0, B = this.B;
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
    // trunk: the lean is shared along the spine so the back curves instead of hinging
    B.hips.position.set(0, 0.62 * (p.hipY / 0.5), p.hipZ * 1.2);
    B.hips.rotation.set(p.lean * 0.12, p.twist * -0.25, p.sway * -0.3, 'YXZ');
    B.spine.rotation.set(p.lean * 0.38, p.twist * 0.45, p.sway * 0.6, 'YXZ');
    B.chest.rotation.set(p.lean * 0.5, p.twist * 0.8, p.sway * 0.7, 'YXZ');
    B.neck.rotation.set(p.headP * 0.4, p.headY * 0.4, p.headR * 0.4 + this.bank.x * 0.2, 'YXZ');
    B.head.rotation.set(p.headP * 0.6, p.headY * 0.6, p.headR * 0.6 + this.bank.x * 0.3, 'YXZ');
    B.jaw.rotation.x = -0.15 + p.mouth * 0.42;

    for (const [L, s] of SIDES) {
      const left = s > 0, pitch = left ? p.aLp : p.aRp, abd = left ? p.aLa : p.aRa, elb = left ? p.aLe : p.aRe, tw = left ? p.aLt : p.aRt;
      const sh = B['sh' + L]; sh.rotation.order = 'YZX'; sh.rotation.set(-pitch, tw, s * abd);
      B['el' + L].rotation.set(-elb, 0, 0);
      B['hand' + L].rotation.set(-0.25, 0, 0);
      B['hip' + L].rotation.set(-(left ? p.lLp : p.lRp), 0, s * 0.08);
      B['knee' + L].rotation.x = left ? p.lLk : p.lRk;
      B['ankle' + L].rotation.x = -(left ? p.lLa : p.lRa);
    }
    this.cheese.visible = this.cheeseVisible;
    this.cheese.position.set(p.chX, p.chY, p.chZ); this.cheese.rotation.set(p.chRx, p.chRy, p.chRz, 'YXZ');

    // ears: flop with vertical motion, splay with sideways motion (on top of their sculpted rest angle)
    this.earSide.target = clamp(lat * 0.03, -0.4, 0.4); this.earSide.step(dt);
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? 1 : -1, sp = this.earSp[i], e = B[i === 0 ? 'earL' : 'earR'];
      sp.target = clamp(-vy * 0.5, -0.5, 0.7); sp.step(dt);
      _e.set(-(p.earB + sp.x) * 0.8, 0, s * -p.earS * 0.8 + this.earSide.x * 0.7); _q2.setFromEuler(_e);
      e.quaternion.copy(e.userData.rest).multiply(_q2);
    }
    // neckerchief tails stream behind
    const speed = Math.hypot(this.vel.x, this.vel.z);
    this.scarfSide.target = clamp(lat * 0.06, -0.8, 0.8); this.scarfSide.step(dt);
    for (let i = 0; i < 2; i++) {
      const sp = this.scarf[i], L = i === 0 ? 'L' : 'R';
      const flap = noise1(this.time * (7 + i * 2) + i * 10) * Math.min(1, speed / 10);
      sp.target = clamp(speed / 16, 0, 1) * 1.0 - 1.15 + flap * 0.45 - vy * 0.4; sp.step(dt);
      B['scarf' + L].rotation.set(-sp.x - p.lean * 0.7, (i ? -0.3 : 0.3) + this.scarfSide.x, 0, 'YXZ');
      B['scarf' + L + '1'].rotation.set(-sp.v * 0.03 + flap * 0.4, this.scarfSide.x * 0.6, 0, 'YXZ');
    }
    // fur lags behind the motion and droops with gravity (in the body's own frame)
    _v2.copy(this.vel).applyQuaternion(_q.setFromRotationMatrix(this.root.matrixWorld).invert()).multiplyScalar(-0.02);
    _v2.x = clamp(_v2.x, -0.5, 0.5); _v2.y = clamp(_v2.y, -0.5, 0.5); _v2.z = clamp(_v2.z, -0.5, 0.5);
    this.combV.lerp(_v2, 1 - Math.exp(-10 * dt));
    this.comb.value.set(this.combV.x, -0.3 + this.combV.y, -0.4 + this.combV.z);

    // face
    this.blinkT -= dt;
    if (this.blinkT < 0) { this.blinkT = 1.6 + Math.random() * 3.2; this.blink = 1; }
    if (this.blink > 0) this.blink = Math.max(0, this.blink - dt * 9);
    const blinkK = this.blink > 0 ? Math.sin(this.blink * Math.PI) : 0;
    const open = clamp(p.eye * (1 - blinkK), 0, 1.5);
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? 1 : -1, ey = this.eyes[i];
      // upper lid: -1.75 = wide open, 0.1 = shut; an angry brow pulls it down at the inner corner
      // upper lid: +1.25 = shut, -0.2 = relaxed open, further back when startled; an angry brow drags it down
      this.lids[i].rotation.set(lerp(1.25, -0.2, clamp(open)) - Math.max(0, open - 1) * 0.9 + Math.max(0, p.brow) * 0.28, 0, s * -0.1 - s * Math.max(0, p.brow) * 0.25);
      this.lowLids[i].rotation.set(lerp(-0.95, 0.2, clamp(open)) + Math.max(0, open - 1) * 0.5, 0, 0);
      ey.eye.rotation.set(-p.lookY * 0.45 - 0.05, ey.rest + p.lookX * 0.5, 0);
      const br = B[i === 0 ? 'browL' : 'browR'];
      br.position.copy(br.userData.restPos); br.position.y += Math.max(0, open - 1) * 0.035 - Math.max(0, p.brow) * 0.022 + Math.max(0, -p.brow) * 0.02;
      br.rotation.set(0, 0, s * p.brow * -0.45);
    }
    this.whisk.target = 0; this.whisk.step(dt);
    for (let i = 0; i < 2; i++) this.whiskers[i].rotation.set(0, (i ? 1 : -1) * (this.whisk.x * 0.3 + Math.sin(this.time * 23 + i) * 0.03) - (i ? -1 : 1) * clamp(speed / 30, 0, 0.5), 0);

    this.updateTail(dt, p, speed);
  }

  updateTail(dt, p, speed) {
    const N = this.tailN, seg = (this.tailLen * this.size) / (N - 1);
    this.B.hips.updateWorldMatrix(true, false);
    const base = _v1.set(0, -0.03, -0.3).applyMatrix4(this.B.hips.matrixWorld);
    const q = _q.setFromRotationMatrix(this.root.matrixWorld);
    const back = _v2.set(0, 0, -1).applyQuaternion(q), up = _v3.set(0, 1, 0), side = _v4.set(1, 0, 0).applyQuaternion(q);
    const P = this.tailP;
    if (!this.tailReady) { for (let i = 0; i < N; i++) P[i].copy(base).addScaledVector(back, i * seg); this.tailReady = true; }
    P[0].copy(base);
    const wave = Math.min(1, speed / 9), ground = this.groundY ?? -1e9;
    for (let i = 1; i < N; i++) {
      const u = i / (N - 1);
      const lift = (p.tailUp * (0.25 + u * 1.1) + 0.1 * Math.sin(u * 3.1) - 0.12 * (1 - u)) * this.tailLen * this.size * u;
      const wag = Math.sin(this.time * 13 - u * 5.5) * 0.13 * u * wave + Math.sin(this.time * 2.3 - u * 3) * 0.1 * u * (1 - wave);
      _v5.copy(base).addScaledVector(back, i * seg * (1 - 0.35 * p.tailUp * u)).addScaledVector(up, lift).addScaledVector(side, wag * this.tailLen * this.size);
      const k = lerp(34, 7, Math.pow(u, 0.7));
      P[i].lerp(_v5, 1 - Math.exp(-k * dt));
      if (P[i].y < ground + 0.03) P[i].y = ground + 0.03;
    }
    for (let it = 0; it < 2; it++) for (let i = 1; i < N; i++) {
      _v5.copy(P[i]).sub(P[i - 1]); const d = _v5.length() || 1e-4;
      P[i].copy(P[i - 1]).addScaledVector(_v5, seg / d);
    }
    const pos = this.tail.geometry.attributes.position, nor = this.tail.geometry.attributes.normal, S = this.tailSides;
    let nx = _v6.copy(up);
    for (let i = 0; i < N; i++) {
      const tan = _v5.copy(P[Math.min(N - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize();
      const bx = _v7.crossVectors(nx, tan).normalize(); const by = _v8.crossVectors(tan, bx).normalize(); nx = _v6.copy(by);
      const u = i / (N - 1), r = lerp(0.058, 0.01, Math.pow(u, 0.75)) * this.size;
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
const SIDES = [['L', 1], ['R', -1]];
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3(), _v6 = new THREE.Vector3(), _v7 = new THREE.Vector3(), _v8 = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();
