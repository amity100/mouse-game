// The giants: chunky cartoon people (chef, cooks, waiters, kitchen hands) built from primitives on a simple FK skeleton,
// with analytic two-bone IK for arms so hands can land exactly where the script needs them.
import * as THREE from 'three';
import { Builder, G, VPBR } from '../engine/pbr.js';
import { clamp, lerp } from '../engine/util.js';

const SKINS = [0xf0b48c, 0xe2a27a, 0xc98860, 0xf4c3a0, 0xa9714c];
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3();
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m1 = new THREE.Matrix4();
const DOWN = new THREE.Vector3(0, -1, 0);

export const H_KEYS = [
  'y', 'lean', 'turn', 'tilt', 'bend', 'twist', 'side', 'headP', 'headY', 'headR',
  'aLp', 'aLa', 'aLt', 'aLe', 'aRp', 'aRa', 'aRt', 'aRe', 'lLp', 'lLs', 'lLk', 'lLa', 'lRp', 'lRs', 'lRk', 'lRa',
  'mouth', 'brow', 'eye', 'lookX', 'lookY',
];
export function hPose(o = {}) { const p = {}; for (const k of H_KEYS) p[k] = 0; p.eye = 1; return Object.assign(p, o); }
export function hMix(out, a, b, t) { for (const k of H_KEYS) out[k] = a[k] + (b[k] - a[k]) * t; return out; }
export function hCopy(a, b) { for (const k of H_KEYS) a[k] = b[k]; return a; }

/**
 * opts: { skin, jacket, pants, apron (colour or null), hat: 'toque'|'cap'|'bandana'|'hair'|'bald', hair, mustache (colour or null),
 *         belly (1 = slim .. 1.5 = round), scale, scarf (colour or null), shoes, sleeves ('long'|'rolled'), tall (toque height) }
 */
export class Human {
  constructor(o = {}) {
    const opt = this.opt = Object.assign({ skin: SKINS[0], jacket: 0xf3f0ea, pants: 0x2b2e36, apron: null, hat: 'cap', hair: 0x2a1a12, mustache: null, belly: 1.1, scale: 1, scarf: null, shoes: 0x16161a, sleeves: 'rolled', tall: 1, brows: 0x2a1a12, nose: 1 }, o);
    const root = this.root = new THREE.Group(); root.scale.setScalar(opt.scale);
    const N = (parent, x = 0, y = 0, z = 0, order) => { const g = new THREE.Group(); g.position.set(x, y, z); if (order) g.rotation.order = order; parent.add(g); return g; };
    const put = (node, fn) => { const b = new Builder(); fn(b); const m = b.mesh(VPBR); node.add(m); return m; };
    const skin = opt.skin, B = opt.belly;
    const skinD = new THREE.Color(skin).multiplyScalar(0.82), blush = new THREE.Color(skin).lerp(new THREE.Color(0xe58a7a), 0.38);
    this.HIP = 11.6; this.UP = 4.6; this.FORE = 4.3; this.THIGH = 5.3; this.SHIN = 5.3;
    const j = this.j = {};
    j.hips = N(root, 0, this.HIP, 0, 'YXZ');
    put(j.hips, (b) => { b.add(G.sphere(1, 16, 12), { pos: [0, 0.1, 0], scale: [3.2 * Math.max(1, B * 0.92), 2.5, 2.7 * Math.max(1, B * 0.9)], color: opt.pants, rough: 0.8 }); });
    j.spine = N(j.hips, 0, 1.0, 0, 'YXZ');
    put(j.spine, (b) => {
      const pr = [[0, -0.6], [2.6, -0.5], [3.3 * B, 0.9], [3.6 * B, 2.6], [3.45 * (0.6 + 0.4 * B), 4.4], [3.3, 5.9], [2.8, 7.0], [1.5, 7.7], [0, 7.85]];
      b.add(G.lathe(pr, 22), { scale: [1, 1, 0.84], pos: [0, 0, 0.25 * (B - 1) * 3], color: opt.jacket, rough: 0.75, ao: 0.12 });
      // double row of buttons
      if (opt.buttons !== false) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.add(G.sphere(0.22, 8, 6), { pos: [s * 0.95, 2.0 + i * 1.25, 2.95 * (0.72 + 0.28 * B) + 0.25 * (B - 1) * 3 - Math.max(0, i - 1) * 0.24], color: opt.buttonColor ?? 0xd8d2c6, rough: 0.4 });
      if (opt.apron !== null) {
        b.add(G.sphere(1, 16, 10), { pos: [0, 1.3, 2.25 * B + 0.25 * (B - 1) * 3], scale: [2.9 * B, 2.9, 0.75], color: opt.apron, rough: 0.8 });
        b.add(G.torus(3.3 * B, 0.16, 5, 20), { pos: [0, 2.9, 0.2 * (B - 1) * 3], rot: [Math.PI / 2, 0, 0], scale: [1, 0.84, 1], color: opt.apron, rough: 0.8 });
      }
      if (opt.scarf !== null) {
        b.add(G.torus(1.55, 0.5, 8, 16), { pos: [0, 7.5, 0.1], rot: [Math.PI / 2 + 0.15, 0, 0], color: opt.scarf, rough: 0.65 });
        b.add(G.cone(0.7, 1.5, 8), { pos: [0, 6.5, 1.75], rot: [Math.PI + 0.3, 0, 0], scale: [1, 1, 0.5], color: opt.scarf, rough: 0.65 });
      }
    });
    // ---- head ----
    j.neck = N(j.spine, 0, 7.7, 0.15, 'YXZ');
    j.head = N(j.neck, 0, 0, 0, 'YXZ');
    const HY = 2.55;
    put(j.head, (b) => {
      b.add(G.cyl(1.15, 1.3, 1.2, 12), { pos: [0, 0.2, 0], color: skinD, rough: 0.6 });
      b.add(G.sphere(2.6, 26, 20), { pos: [0, HY, 0.25], scale: [1.0, 1.05, 0.98], color: skin, rough: 0.55, paint: (x, y, z, nx, ny, nz, c) => { if (z > 1.2 && y < -0.2 && Math.abs(x) > 0.8) c.lerp(blush, 0.5); } });
      for (const s of [-1, 1]) b.add(G.sphere(0.62, 10, 8), { pos: [s * 2.55, HY - 0.25, 0.1], scale: [0.55, 1, 0.8], color: blush, rough: 0.55 });
      b.add(G.sphere(0.78 * opt.nose, 14, 10), { pos: [0, HY - 0.35, 2.75], scale: [1, 0.95, 1.15], color: blush, rough: 0.4 });
      for (const s of [-1, 1]) b.add(G.sphere(0.66, 14, 10), { pos: [s * 1.02, HY + 0.42, 2.12], scale: [1, 1.14, 0.62], color: 0xffffff, rough: 0.15 });
      // hair / hats
      const hat = opt.hat;
      if (hat === 'toque') {
        b.add(G.cyl(2.45, 2.4, 1.9, 22), { pos: [0, HY + 2.55, 0.1], color: 0xf7f5f0, rough: 0.8 });
        b.add(G.sphere(1, 20, 14), { pos: [0, HY + 3.4 + 2.2 * opt.tall, 0.1], scale: [3.05, 2.4 * opt.tall, 3.05], color: 0xfbfaf6, rough: 0.85, paint: (x, y, z, nx, ny, nz, c) => { const a = Math.atan2(z, x); c.multiplyScalar(0.9 + 0.1 * Math.cos(a * 9)); } });
        b.add(G.sphere(2.62, 16, 8), { pos: [0, HY + 0.2, -0.1], scale: [1.0, 0.9, 1.0], color: opt.hair, rough: 0.8, paint: (x, y, z, nx, ny, nz, c) => {} });
      } else if (hat === 'cap') {
        b.add(G.cyl(2.5, 2.55, 1.5, 22), { pos: [0, HY + 2.1, 0.1], color: opt.hatColor ?? 0xf3f0ea, rough: 0.8 });
        b.add(G.sphere(2.5, 18, 8), { pos: [0, HY + 2.7, 0.1], scale: [1, 0.3, 1], color: opt.hatColor ?? 0xf3f0ea, rough: 0.8 });
      } else if (hat === 'bandana') {
        b.add(G.sphere(2.68, 20, 12), { pos: [0, HY + 0.75, 0.1], scale: [1, 0.86, 1], color: opt.hatColor ?? 0xb8261b, rough: 0.8 });
        b.add(G.cone(0.55, 1.6, 6), { pos: [0.5, HY + 0.6, -2.7], rot: [-1.2, 0, 0.3], scale: [1, 1, 0.4], color: opt.hatColor ?? 0xb8261b, rough: 0.8 });
        b.add(G.cone(0.5, 1.4, 6), { pos: [-0.5, HY + 0.4, -2.7], rot: [-1.5, 0, -0.3], scale: [1, 1, 0.4], color: opt.hatColor ?? 0xb8261b, rough: 0.8 });
      } else if (hat === 'hair') {
        b.add(G.sphere(2.72, 20, 12), { pos: [0, HY + 0.55, -0.15], scale: [1.02, 0.95, 1.02], color: opt.hair, rough: 0.7 });
      }
      if (hat === 'toque' || hat === 'cap' || hat === 'bald') {
        // side hair under the hat
        for (const s of [-1, 1]) b.add(G.sphere(1, 10, 8), { pos: [s * 2.3, HY + 0.3, -0.6], scale: [0.6, 1.3, 1.5], color: opt.hair, rough: 0.8 });
        b.add(G.sphere(1, 12, 8), { pos: [0, HY + 0.2, -2.0], scale: [2.2, 1.5, 0.9], color: opt.hair, rough: 0.8 });
      }
      if (opt.mustache !== null) {
        for (const s of [-1, 1]) {
          b.add(G.torus(1.0, 0.36, 8, 12, 2.2), { pos: [s * 1.02, HY - 0.72, 2.55], rot: [0.25, s * 0.25, s > 0 ? Math.PI * 1.14 : Math.PI * 0.16], scale: [1, 0.8, 0.8], color: opt.mustache, rough: 0.75 });
          b.add(G.sphere(0.36, 8, 6), { pos: [s * 2.0, HY - 0.25, 2.25], color: opt.mustache, rough: 0.75 });
        }
      }
    });
    // jaw + mouth
    j.jaw = N(j.head, 0, HY - 1.35, 1.1);
    put(j.jaw, (b) => { b.add(G.sphere(1.75, 16, 10), { pos: [0, -0.2, 0.0], scale: [1.08, 0.72, 0.9], color: skin, rough: 0.55 }); });
    j.mouth = N(j.head, 0, HY - 1.5, 2.5);
    put(j.mouth, (b) => {
      b.add(G.sphere(0.8, 14, 10), { scale: [1.2, 1, 0.6], color: 0x3a0f10, rough: 0.5 });
      b.add(G.box(1.4, 0.24, 0.2), { pos: [0, 0.48, 0.28], color: 0xfff8ec, rough: 0.2 });
      b.add(G.sphere(0.5, 8, 6), { pos: [0, -0.4, 0.1], scale: [1.2, 0.5, 0.8], color: 0xd9544f, rough: 0.4 });
    });
    j.pupils = []; j.brows = []; j.lids = [];
    for (const s of [-1, 1]) {
      const eye = N(j.head, s * 1.02, HY + 0.42, 2.12);
      const pu = N(eye);
      put(pu, (b) => { b.add(G.sphere(0.34, 10, 8), { pos: [0, 0, 0.36], scale: [1, 1.1, 0.5], color: 0x1a0e08, rough: 0.05 }); b.add(G.sphere(0.1, 6, 5), { pos: [0.1, 0.13, 0.5], color: 0xffffff, rough: 1, emit: 1.5 }); });
      const lid = N(eye);
      put(lid, (b) => { b.add(G.hemi(0.7, 12, 6), { scale: [1, 1.14, 0.68], color: skinD, rough: 0.55 }); });
      const br = N(j.head, s * 1.02, HY + 1.2, 2.3);
      put(br, (b) => { b.add(G.capsule(0.22, 1.1, 8, 3), { rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.8], color: opt.brows, rough: 0.8 }); });
      j.pupils.push(pu); j.brows.push(br); j.lids.push(lid);
    }
    // ---- arms ----
    j.arms = [];
    for (const s of [1, -1]) {        // +1 = the person's left
      const sh = N(j.spine, s * 3.45, 6.65, 0.1, 'YZX');
      put(sh, (b) => {
        b.add(G.sphere(1.25, 12, 9), { color: opt.jacket, rough: 0.75 });
        b.add(G.capsule(1.05, 2.9, 12, 5), { pos: [0, -2.3, 0], color: opt.jacket, rough: 0.75 });
      });
      const el = N(sh, 0, -this.UP, 0);
      const rolled = opt.sleeves === 'rolled';
      put(el, (b) => {
        b.add(G.capsule(0.88, 2.6, 12, 5), { pos: [0, -2.0, 0], color: rolled ? skin : opt.jacket, rough: rolled ? 0.55 : 0.75 });
        if (rolled) b.add(G.torus(1.02, 0.34, 6, 14), { pos: [0, -0.35, 0], rot: [Math.PI / 2, 0, 0], color: opt.jacket, rough: 0.75 });
      });
      const hand = N(el, 0, -this.FORE, 0);
      put(hand, (b) => {
        b.add(G.sphere(1.12, 14, 10), { pos: [0, -0.35, 0], scale: [1, 1.05, 0.78], color: skin, rough: 0.55 });
        for (let i = 0; i < 4; i++) b.add(G.capsule(0.3, 0.75, 8, 3), { pos: [(i - 1.5) * 0.52, -1.25, 0.42], rot: [0.9, 0, 0], color: skin, rough: 0.55 });
        b.add(G.capsule(0.32, 0.6, 8, 3), { pos: [s * -1.0, -0.55, 0.45], rot: [0.5, 0, s * 0.8], color: skin, rough: 0.55 });
      });
      j.arms.push({ sh, el, hand, s });
    }
    // ---- legs ----
    j.legs = [];
    for (const s of [1, -1]) {
      const hip = N(j.hips, s * 1.6, -0.4, 0, 'YZX');
      put(hip, (b) => { b.add(G.capsule(1.5, 3.0, 12, 5), { pos: [0, -2.5, 0], color: opt.pants, rough: 0.8 }); });
      const knee = N(hip, 0, -this.THIGH, 0);
      put(knee, (b) => { b.add(G.capsule(1.2, 3.2, 12, 5), { pos: [0, -2.4, 0], color: opt.pants, rough: 0.8 }); });
      const ankle = N(knee, 0, -this.SHIN, 0);
      put(ankle, (b) => {
        b.add(G.rbox(2.0, 0.55, 4.5, 0.25, 2), { pos: [0, -0.62, 0.75], color: 0x0d0d0f, rough: 0.6 });
        b.add(G.sphere(1, 14, 10), { pos: [0, -0.2, 1.1], scale: [1.02, 0.78, 1.9], color: opt.shoes, rough: 0.3 });
        b.add(G.sphere(1, 12, 8), { pos: [0, 0.0, -0.6], scale: [0.95, 0.75, 1.1], color: opt.shoes, rough: 0.3 });
      });
      j.legs.push({ hip, knee, ankle, s });
    }
    root.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    this.pose = hPose(); this.ikOn = [false, false];
    this.apply();
  }

  /** attach a prop to a hand; returns the holder group so the script can orient the prop */
  hold(side, obj, pos = [0, -0.8, 0.5], rot = [0, 0, 0]) {
    const a = this.j.arms[side > 0 ? 0 : 1];
    const g = new THREE.Group(); g.position.set(pos[0], pos[1], pos[2]); g.rotation.set(rot[0], rot[1], rot[2]);
    g.add(obj); a.hand.add(g); return g;
  }

  apply() {
    const p = this.pose, j = this.j;
    j.hips.position.y = this.HIP + p.y;
    j.hips.rotation.set(p.lean, p.turn, p.tilt);
    j.spine.rotation.set(p.bend, p.twist, p.side);
    j.head.rotation.set(p.headP, p.headY, p.headR);
    for (const a of j.arms) {
      const L = a.s > 0, i = L ? 0 : 1;
      if (this.ikOn[i]) continue;
      a.sh.rotation.set(-(L ? p.aLp : p.aRp), L ? p.aLt : p.aRt, a.s * (L ? p.aLa : p.aRa));
      a.el.rotation.set(-(L ? p.aLe : p.aRe), 0, 0);
    }
    for (const l of j.legs) {
      const L = l.s > 0;
      l.hip.rotation.set(-(L ? p.lLp : p.lRp), 0, l.s * (L ? p.lLs : p.lRs));
      l.knee.rotation.x = L ? p.lLk : p.lRk; l.ankle.rotation.x = -(L ? p.lLa : p.lRa);
    }
    // face
    const m = clamp(p.mouth, 0, 1.3);
    j.mouth.scale.set(0.75 + m * 0.5, 0.12 + m * 1.25, 1);
    j.jaw.position.y = 2.55 - 1.35 - m * 0.75;
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? -1 : 1;
      j.brows[i].rotation.z = s * p.brow * 0.62; j.brows[i].position.y = 2.55 + 1.2 + (p.eye - 1) * 0.5 - Math.max(0, p.brow) * 0.32;
      j.pupils[i].rotation.set(-p.lookY * 0.5, p.lookX * 0.6, 0);
      j.pupils[i].scale.setScalar(p.eye > 1 ? lerp(1, 0.72, clamp(p.eye - 1) * 2) : 1);
      j.lids[i].rotation.x = lerp(0.1, -1.3, clamp(p.eye)) + Math.max(0, p.brow) * 0.35;
    }
  }

  /**
   * Two-bone IK: put a hand at a world position. side: +1 left / -1 right. pole: world-space hint for where the elbow should go.
   * Call after apply() (and after the root has been positioned) every frame you want it; ikOff(side) hands control back to the pose.
   */
  reach(side, target, pole = null) {
    const i = side > 0 ? 0 : 1, a = this.j.arms[i]; this.ikOn[i] = true;
    this.j.spine.updateWorldMatrix(true, false);
    const inv = _m1.copy(this.j.spine.matrixWorld).invert();
    const sc = this.opt.scale;
    const t = _v1.copy(target).applyMatrix4(inv).sub(a.sh.position);          // target in spine space, relative to shoulder
    const A = this.UP, Bn = this.FORE;
    let d = t.length(); const dn = clamp(d, Math.abs(A - Bn) + 0.05, A + Bn - 0.02);
    if (d < 1e-4) t.set(0, -1, 0); else t.multiplyScalar(dn / d); d = dn;
    const tn = _v2.copy(t).normalize();
    const pl = _v3;
    if (pole) pl.copy(pole).applyMatrix4(inv).sub(a.sh.position); else pl.set(side * 4, -2, -3);
    pl.addScaledVector(tn, -pl.dot(tn)); if (pl.lengthSq() < 1e-6) pl.set(side, 0, 0); pl.normalize();
    const cosA = clamp((A * A + d * d - Bn * Bn) / (2 * A * d), -1, 1), ang = Math.acos(cosA);
    const u = _v4.copy(tn).multiplyScalar(Math.cos(ang)).addScaledVector(pl, Math.sin(ang));   // upper-arm direction
    a.sh.quaternion.setFromUnitVectors(DOWN, u);
    const f = _v5.copy(t).addScaledVector(u, -A).normalize();                                  // fore-arm direction (spine space)
    f.applyQuaternion(_q1.copy(a.sh.quaternion).invert());
    a.el.quaternion.setFromUnitVectors(DOWN, f);
  }
  ikOff(side) { const i = side > 0 ? 0 : 1; this.ikOn[i] = false; }
  /** world position of a hand (palm) */
  handPos(side, out = new THREE.Vector3()) { const a = this.j.arms[side > 0 ? 0 : 1]; a.hand.updateWorldMatrix(true, false); return out.set(0, -0.6, 0).applyMatrix4(a.hand.matrixWorld); }
  headPos(out = new THREE.Vector3()) { this.j.head.updateWorldMatrix(true, false); return out.set(0, 2.6, 0).applyMatrix4(this.j.head.matrixWorld); }
}

// ------------------------------------------------------------------ pose helpers (write into a pose object)
export const HP = {
  stand(p, t = 0, sway = 1) {
    const b = Math.sin(t * 2.1);
    p.y = 0.06 * b; p.lean = 0.02; p.turn = 0; p.tilt = 0; p.bend = 0.04 + 0.01 * b; p.twist = 0; p.side = 0;
    p.headP = 0; p.headY = 0; p.headR = 0;
    p.aLp = 0.08; p.aLa = 0.12; p.aLt = 0; p.aLe = 0.25; p.aRp = 0.08; p.aRa = 0.12; p.aRt = 0; p.aRe = 0.25;
    p.lLp = 0; p.lLs = 0.05; p.lLk = 0.04; p.lLa = 0; p.lRp = 0; p.lRs = 0.05; p.lRk = 0.04; p.lRa = 0;
    p.mouth = 0.05; p.brow = 0; p.eye = 1; p.lookX = 0; p.lookY = 0;
    return p;
  },
  // ph: radians (one cycle = two steps); amt: stride size 0..1.3
  walk(p, ph, amt = 1, arms = 1) {
    const s = Math.sin(ph), c = Math.cos(ph);
    p.y = -0.25 * amt + 0.28 * amt * Math.abs(c); p.lean = 0.06 * amt; p.tilt = 0.04 * s * amt; p.twist = -0.12 * s * amt; p.turn = 0.08 * s * amt;
    p.lLp = 0.55 * s * amt; p.lLk = (0.15 + 0.85 * Math.max(0, c)) * amt; p.lLa = -0.2 * s * amt; p.lLs = 0.04;
    p.lRp = -0.55 * s * amt; p.lRk = (0.15 + 0.85 * Math.max(0, -c)) * amt; p.lRa = 0.2 * s * amt; p.lRs = 0.04;
    if (arms) { p.aLp = -0.5 * s * amt * arms; p.aRp = 0.5 * s * amt * arms; p.aLe = 0.35 + 0.2 * amt; p.aRe = 0.35 + 0.2 * amt; p.aLa = 0.14; p.aRa = 0.14; }
    return p;
  },
  run(p, ph, amt = 1) {
    const s = Math.sin(ph), c = Math.cos(ph);
    p.y = -0.6 + 0.6 * Math.abs(c); p.lean = 0.3 * amt; p.tilt = 0.05 * s; p.twist = -0.2 * s; p.turn = 0.1 * s; p.bend = 0.18;
    p.lLp = 0.15 + 0.85 * s * amt; p.lLk = 0.3 + 1.2 * Math.max(0, c) * amt; p.lLa = -0.3 * s; p.lLs = 0.04;
    p.lRp = 0.15 - 0.85 * s * amt; p.lRk = 0.3 + 1.2 * Math.max(0, -c) * amt; p.lRa = 0.3 * s; p.lRs = 0.04;
    p.aLp = -0.8 * s; p.aRp = 0.8 * s; p.aLe = 1.4; p.aRe = 1.4; p.aLa = 0.2; p.aRa = 0.2;
    return p;
  },
  // furious shouting overlay: k 0..1, t time
  shout(p, t, k = 1) {
    const w = Math.sin(t * 17);
    p.mouth = lerp(p.mouth, 0.75 + 0.35 * Math.abs(Math.sin(t * 11)), k); p.brow = lerp(p.brow, 1, k); p.eye = lerp(p.eye, 1.2, k);
    p.headR += 0.06 * w * k; p.headP += -0.08 * k + 0.04 * Math.sin(t * 23) * k; p.bend += 0.08 * k;
    return p;
  },
};
