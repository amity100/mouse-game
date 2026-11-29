// The giants: the people of the restaurant. Each one is assembled from sculpted, skinned parts (tools/sculpt):
// a body, a head and two hands that share one skeleton - plus eyes, lids and buttons added here.
// Poses are plain numbers applied to the bones; arms can also be driven by two-bone IK so a hand lands exactly where the script needs it.
import * as THREE from 'three';
import { Builder, G, VPBR, patchEnv } from '../engine/pbr.js';
import { makeCharMaterial } from '../engine/charmat.js';
import { canvas } from '../engine/textures.js';
import { clamp, lerp } from '../engine/util.js';

const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3();
const _q1 = new THREE.Quaternion(), _m1 = new THREE.Matrix4();
const DOWN = new THREE.Vector3(0, -1, 0);

export const H_KEYS = [
  'y', 'lean', 'turn', 'tilt', 'bend', 'twist', 'side', 'headP', 'headY', 'headR',
  'aLp', 'aLa', 'aLt', 'aLe', 'aRp', 'aRa', 'aRt', 'aRe', 'lLp', 'lLs', 'lLk', 'lLa', 'lRp', 'lRs', 'lRk', 'lRa',
  'mouth', 'brow', 'eye', 'lookX', 'lookY', 'gripL', 'gripR',
];
export function hPose(o = {}) { const p = {}; for (const k of H_KEYS) p[k] = 0; p.eye = 1; return Object.assign(p, o); }
export function hMix(out, a, b, t) { for (const k of H_KEYS) out[k] = a[k] + (b[k] - a[k]) * t; return out; }
export function hCopy(a, b) { for (const k of H_KEYS) a[k] = b[k]; return a; }

// shared materials: cloth has a woven grain, skin has pores
let MAT = null;
function mats() {
  if (!MAT) MAT = { body: makeCharMaterial({ detail: 0.22, detailScale: 58 }), skin: makeCharMaterial({ detail: 0.13, detailScale: 60 }) };
  return MAT;
}
const eyeTex = new Map();
function eyeTexture(iris) {
  if (eyeTex.has(iris)) return eyeTex.get(iris);
  const c = canvas(32, 256), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256), col = new THREE.Color(iris);
  const hex = (k) => '#' + col.clone().multiplyScalar(k).getHexString();
  g.addColorStop(0, '#050404'); g.addColorStop(0.06, '#060505'); g.addColorStop(0.075, hex(0.55)); g.addColorStop(0.12, hex(1.15)); g.addColorStop(0.16, hex(0.7)); g.addColorStop(0.178, '#241812');
  g.addColorStop(0.19, '#f1ece6'); g.addColorStop(0.5, '#f4efe9'); g.addColorStop(0.85, '#e7cfc8'); g.addColorStop(1, '#d9b3ab');
  x.fillStyle = g; x.fillRect(0, 0, 32, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; eyeTex.set(iris, t); return t;
}
const eyeMats = new Map();
const eyeMat = (iris) => { if (!eyeMats.has(iris)) eyeMats.set(iris, patchEnv(new THREE.MeshPhysicalMaterial({ map: eyeTexture(iris), roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.3 }))); return eyeMats.get(iris); };
let EYE_GEO = null;

/**
 * o: { body: 'chef'|'cookSlim'|'cookStout'|'waiter', head: 'chef'|'cookA'|..., scale, skin (colour), iris,
 *      palette: { jacket, trousers, apron, shoe, trim, hair, hat, ... } (colours by material name), buttons (colour or null) }
 */
export class Human {
  constructor(models, o = {}) {
    const opt = this.opt = Object.assign({ body: 'cookSlim', head: 'cookA', scale: 1, skin: 0xf0c3a2, iris: 0x4a2d16, palette: {}, buttons: 0xd8d2c6 }, o);
    const root = this.root = new THREE.Group(); root.scale.setScalar(opt.scale);
    const skinGroup = this.skin = new THREE.Group(); root.add(skinGroup);      // every skinned mesh lives here so the whole person can be culled in one go
    const M = mats(), sk = new THREE.Color(opt.skin);
    const tone = (k, mix, to) => { const c = sk.clone().multiplyScalar(k); if (mix) c.lerp(new THREE.Color(to), mix); return c.getHex(); };
    const pal = Object.assign({
      skin: { color: opt.skin }, lip: { color: tone(0.9, 0.38, 0xc0453f) }, socket: { color: tone(0.78, 0.12, 0x8a4a3a) }, blush: { color: tone(1, 0.22, 0xe56f5c) },
      stubble: { color: tone(0.72, 0.3, 0x4a4038) },
    }, Object.fromEntries(Object.entries(opt.palette).map(([k, v]) => [k, typeof v === 'object' ? v : { color: v }])));

    // ---- body skeleton
    const body = models.get('body.' + opt.body), rig = body.bones(), B = this.B = rig.byName;
    rig.roots[0].updateMatrixWorld(true);
    const bodySkel = new THREE.Skeleton(rig.list);
    root.add(rig.roots[0]);
    this.HIP = body.bonesDef[0].pos[1]; this.UP = Math.abs(body.bonesDef.find((b) => b.name === 'elL').pos[1]); this.FORE = Math.abs(body.bonesDef.find((b) => b.name === 'handL').pos[1]);
    const skin = (model, material, bones, inverses, geoOpts) => {
      const m = new THREE.SkinnedMesh(model.geometry(pal, geoOpts), material);
      m.bind(new THREE.Skeleton(bones, inverses), new THREE.Matrix4());
      m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; skinGroup.add(m); return m;
    };
    // a part sculpted in its own little space (head, hand) hangs its extra bones under a body bone
    const attach = (model, parentBone, mirror = false) => {
      const tmp = model.bones((n) => n, { mirror }); tmp.roots[0].updateMatrixWorld(true);
      const inv = tmp.list.map((b) => b.matrixWorld.clone().invert());
      const bones = [parentBone], byName = {};
      for (let i = 1; i < model.bonesDef.length; i++) {
        const d = model.bonesDef[i], b = new THREE.Bone(); b.name = d.name;
        b.position.set(mirror ? -d.pos[0] : d.pos[0], d.pos[1], d.pos[2]); b.rotation.set(d.rot[0], mirror ? -d.rot[1] : d.rot[1], mirror ? -d.rot[2] : d.rot[2]);
        b.userData.restPos = b.position.clone();
        (d.parent === model.bonesDef[0].name ? parentBone : byName[d.parent]).add(b); byName[d.name] = b; bones.push(b);
      }
      return { bones, inv, byName };
    };
    this.meshes = { hi: [], lo: [] };
    const bm = new THREE.SkinnedMesh(body.geometry(pal), M.body); bm.bind(bodySkel, new THREE.Matrix4()); bm.frustumCulled = false; bm.castShadow = true; bm.receiveShadow = true; skinGroup.add(bm); this.meshes.hi.push(bm);
    if (models.has('body.' + opt.body + '.lo')) { const lo = new THREE.SkinnedMesh(models.get('body.' + opt.body + '.lo').geometry(pal), M.body); lo.bind(bodySkel, new THREE.Matrix4()); lo.frustumCulled = false; lo.castShadow = true; lo.receiveShadow = true; lo.visible = false; skinGroup.add(lo); this.meshes.lo.push(lo); }
    // ---- head
    const hm = models.get('head.' + opt.head), ha = attach(hm, B.head);
    this.meshes.hi.push(skin(hm, M.skin, ha.bones, ha.inv));
    if (models.has('head.' + opt.head + '.lo')) { const lo = skin(models.get('head.' + opt.head + '.lo'), M.skin, ha.bones, ha.inv); lo.visible = false; this.meshes.lo.push(lo); }
    B.jaw = ha.byName.jaw; B.browL = ha.byName.browL; B.browR = ha.byName.browR;
    // ---- hands (one sculpt, mirrored)
    const hd = models.get('hand');
    const hl = attach(hd, B.handL, false), hr = attach(hd, B.handR, true);
    const handL = skin(hd, M.skin, hl.bones, hl.inv), handR = skin(hd, M.skin, hr.bones, hr.inv, { mirror: true });
    this.hands = [handL, handR]; this.meshes.hi.push(handL, handR);
    this.bodyMeshes = skinGroup.children.filter((m) => m.geometry === bm.geometry || (this.meshes.lo[0] && m === this.meshes.lo[0]));
    for (const m of skinGroup.children) if (!this.bodyMeshes.includes(m)) m.castShadow = false;
    B.fingersL = hl.byName.fingers; B.thumbL = hl.byName.thumb; B.fingersR = hr.byName.fingers; B.thumbR = hr.byName.thumb;

    // ---- eyes and lids
    if (!EYE_GEO) { EYE_GEO = new THREE.SphereGeometry(0.55, 24, 18); EYE_GEO.rotateX(Math.PI / 2); }
    this.eyes = []; this.lids = []; this.lowLids = [];
    const lidCol = tone(0.86, 0.1, 0x8a4a3a), lidCol2 = tone(0.98);
    for (const s of [1, -1]) {
      const socket = new THREE.Group(); socket.position.set(s * 1.0, 2.84, 2.3); B.head.add(socket);
      const eye = new THREE.Mesh(EYE_GEO, eyeMat(opt.iris)); eye.rotation.order = 'YXZ'; socket.add(eye);
      const mk = (flip) => { const g = new THREE.Group(); const b = new Builder(); b.add(new THREE.SphereGeometry(flip ? 0.592 : 0.6, 20, 9, 0, Math.PI * 2, 0, flip ? 0.95 : 1.2), { rot: flip ? [Math.PI, 0, 0] : null, color: flip ? lidCol : lidCol2, color2: flip ? lidCol2 : lidCol, rough: 0.55 }); const m = b.mesh(VPBR); m.castShadow = false; g.add(m); socket.add(g); return g; };
      this.eyes.push(eye); this.lids.push(mk(false)); this.lowLids.push(mk(true));
    }
    // ---- buttons, placed on the jacket by the sculpt
    const btn = body.meta.extra && body.meta.extra.buttons;
    if (btn && btn.length && opt.buttons !== null) {
      const per = {};
      for (const [x, y, z, bone] of btn) (per[bone] = per[bone] || []).push([x, y, z]);
      for (const [bone, list] of Object.entries(per)) {
        const bw = new THREE.Vector3(); B[bone].updateWorldMatrix(true, false); const inv = B[bone].matrixWorld.clone().invert(), rs = root.matrixWorld;
        const b = new Builder();
        for (const [x, y, z] of list) { bw.set(x, y, z).applyMatrix4(rs).applyMatrix4(inv); b.add(G.sphere(0.27, 10, 7), { pos: [bw.x, bw.y, bw.z + 0.02], scale: [1, 1, 0.55], color: opt.buttons, rough: 0.35 }); }
        const m = b.mesh(VPBR); m.castShadow = false; B[bone].add(m);
      }
    }
    // ---- compatibility handles used by the actors
    this.j = {
      hips: B.hips, spine: B.spine, chest: B.chest, head: B.head,
      arms: [{ sh: B.shL, el: B.elL, hand: B.handL, s: 1 }, { sh: B.shR, el: B.elR, hand: B.handR, s: -1 }],
      legs: [{ hip: B.hipL, knee: B.kneeL, ankle: B.ankleL, s: 1 }, { hip: B.hipR, knee: B.kneeR, ankle: B.ankleR, s: -1 }],
    };
    for (const a of this.j.arms) a.sh.rotation.order = 'YZX';
    for (const l of this.j.legs) l.hip.rotation.order = 'YZX';
    this.pose = hPose(); this.ikOn = [false, false]; this.lod = false; this.blinkT = 1 + Math.random() * 3; this.blink = 0;
    this.apply();
  }

  /** far away: swap to the light meshes and drop the hands */
  setLod(lo) {
    if (lo === this.lod || !this.meshes.lo.length) return; this.lod = lo;
    for (const m of this.meshes.hi) m.visible = !lo; for (const m of this.meshes.lo) m.visible = lo;
  }
  // only the bodies cast shadows: heads and hands are a lot of triangles for very little shadow
  setShadows(on) { if (on === this.shadows) return; this.shadows = on; for (const m of this.bodyMeshes) m.castShadow = on; }

  /** attach a prop to a hand; pos/rot are in the hand's own space (palm faces +z, fingers point -y) */
  hold(side, obj, pos = [0, -1.9, 0.8], rot = [0, 0, 0]) {
    const a = this.j.arms[side > 0 ? 0 : 1];
    const g = new THREE.Group(); g.position.set(pos[0], pos[1], pos[2]); g.rotation.set(rot[0], rot[1], rot[2]);
    g.add(obj); a.hand.add(g); this.pose[side > 0 ? 'gripL' : 'gripR'] = 1; this.gripHold = this.gripHold || {}; this.gripHold[side > 0 ? 'gripL' : 'gripR'] = 1; return g;
  }

  apply(dt = 0.016) {
    const p = this.pose, j = this.j, B = this.B;
    j.hips.position.y = this.HIP + p.y;
    j.hips.rotation.set(p.lean, p.turn, p.tilt, 'YXZ');
    B.spine.rotation.set(p.bend * 0.5, p.twist * 0.45, p.side * 0.5, 'YXZ');
    B.chest.rotation.set(p.bend * 0.5, p.twist * 0.55, p.side * 0.5, 'YXZ');
    B.neck.rotation.set(p.headP * 0.35, p.headY * 0.4, p.headR * 0.4, 'YXZ');
    B.head.rotation.set(p.headP * 0.65, p.headY * 0.6, p.headR * 0.6, 'YXZ');
    for (const a of j.arms) {
      const L = a.s > 0, i = L ? 0 : 1;
      if (!this.ikOn[i]) { a.sh.rotation.set(-(L ? p.aLp : p.aRp), L ? p.aLt : p.aRt, a.s * (L ? p.aLa : p.aRa)); a.el.rotation.set(-(L ? p.aLe : p.aRe), 0, 0); }
      const grip = Math.max(L ? p.gripL : p.gripR, this.gripHold ? this.gripHold[L ? 'gripL' : 'gripR'] || 0 : 0);
      B[L ? 'fingersL' : 'fingersR'].rotation.x = -(0.2 + grip * 1.25);
      B[L ? 'thumbL' : 'thumbR'].rotation.set(-grip * 0.5, 0, a.s * grip * -0.5);
    }
    for (const l of j.legs) {
      const L = l.s > 0;
      l.hip.rotation.set(-(L ? p.lLp : p.lRp), 0, l.s * (L ? p.lLs : p.lRs));
      l.knee.rotation.x = L ? p.lLk : p.lRk; l.ankle.rotation.x = -(L ? p.lLa : p.lRa);
    }
    // face
    const m = clamp(p.mouth, 0, 1.3);
    B.jaw.rotation.x = -0.09 + m * 0.42;
    this.blinkT -= dt; if (this.blinkT < 0) { this.blinkT = 1.5 + Math.random() * 4; this.blink = 1; }
    if (this.blink > 0) this.blink = Math.max(0, this.blink - dt * 8);
    const open = clamp(p.eye * (1 - (this.blink > 0 ? Math.sin(this.blink * Math.PI) : 0)), 0, 1.5);
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? 1 : -1, br = i === 0 ? B.browL : B.browR;
      br.position.copy(br.userData.restPos); br.position.y += (p.eye - 1) * 0.5 - Math.max(0, p.brow) * 0.32 + Math.max(0, -p.brow) * 0.2; br.position.x -= s * Math.max(0, p.brow) * 0.12;
      br.rotation.set(0, 0, s * p.brow * 0.42);
      this.eyes[i].rotation.set(-p.lookY * 0.5, p.lookX * 0.6, 0);
      this.lids[i].rotation.set(lerp(1.25, -0.12, clamp(open)) - Math.max(0, open - 1) * 0.9 + Math.max(0, p.brow) * 0.25, 0, s * Math.max(0, p.brow) * 0.28);
      this.lowLids[i].rotation.set(lerp(-0.95, 0.25, clamp(open)) + Math.max(0, open - 1) * 0.5, 0, 0);
    }
  }

  /**
   * Two-bone IK: put a hand at a world position. side: +1 left / -1 right. pole: world-space hint for the elbow.
   * Call after apply() every frame you want it; ikOff(side) hands control back to the pose.
   */
  reach(side, target, pole = null) {
    const i = side > 0 ? 0 : 1, a = this.j.arms[i]; this.ikOn[i] = true;
    const parent = a.sh.parent; parent.updateWorldMatrix(true, false);
    const inv = _m1.copy(parent.matrixWorld).invert();
    const t = _v1.copy(target).applyMatrix4(inv).sub(a.sh.position);
    const A = this.UP, Bn = this.FORE + 1.6;                         // reach to the palm, not the wrist
    let d = t.length(); const dn = clamp(d, Math.abs(A - Bn) + 0.05, A + Bn - 0.02);
    if (d < 1e-4) t.set(0, -1, 0); else t.multiplyScalar(dn / d); d = dn;
    const tn = _v2.copy(t).normalize();
    const pl = _v3;
    if (pole) pl.copy(pole).applyMatrix4(inv).sub(a.sh.position); else pl.set(side * 4, -2, -3);
    pl.addScaledVector(tn, -pl.dot(tn)); if (pl.lengthSq() < 1e-6) pl.set(side, 0, 0); pl.normalize();
    const cosA = clamp((A * A + d * d - Bn * Bn) / (2 * A * d), -1, 1), ang = Math.acos(cosA);
    const u = _v4.copy(tn).multiplyScalar(Math.cos(ang)).addScaledVector(pl, Math.sin(ang));
    a.sh.quaternion.setFromUnitVectors(DOWN, u);
    const f = _v5.copy(t).addScaledVector(u, -A).normalize();
    f.applyQuaternion(_q1.copy(a.sh.quaternion).invert());
    a.el.quaternion.setFromUnitVectors(DOWN, f);
  }
  ikOff(side) { const i = side > 0 ? 0 : 1; this.ikOn[i] = false; }
  handPos(side, out = new THREE.Vector3()) { const a = this.j.arms[side > 0 ? 0 : 1]; a.hand.updateWorldMatrix(true, false); return out.set(0, -1.6, 0.3).applyMatrix4(a.hand.matrixWorld); }
  headPos(out = new THREE.Vector3()) { this.j.head.updateWorldMatrix(true, false); return out.set(0, 2.7, 0).applyMatrix4(this.j.head.matrixWorld); }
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
