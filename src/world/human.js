// The giants: the people of the restaurant. Each one is assembled from sculpted, skinned parts (tools/sculpt):
// a body, a head and two hands that share one skeleton - plus eyes, lids and buttons added here.
// Poses are plain numbers applied to the bones; arms can also be driven by two-bone IK so a hand lands exactly where the script needs it.
import * as THREE from 'three';
import { Builder, G, VPBR, patchEnv } from '../engine/pbr.js';
import { makeCharMaterial, makeFacetMaterial, facetAttr, isFaceted } from '../engine/charmat.js';
import { makeEyeMaterial, eyeGeometry, aimEye } from '../engine/eyes.js';
import { Spring, clamp, lerp, smooth, noise1 } from '../engine/util.js';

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
// THE FACETED LOOK: flat painted polygons, no hair shells (the materials are shared by everybody)
let FMAT = null;
function facetMats() {
  if (!FMAT) FMAT = { body: makeFacetMaterial({ person: true, gloss: 0.3 }), skin: makeFacetMaterial({ person: true, gloss: 0.35 }), cloth: makeFacetMaterial({ person: true, gloss: 0.25, side: THREE.DoubleSide }), hair: [] };
  return FMAT;
}
let MAT = null;
function mats() {
  if (!MAT) {
    MAT = { body: makeCharMaterial({ person: true, detail: 0.16, detailScale: 58 }), skin: makeCharMaterial({ person: true, detail: 0.2, detailScale: 64 }), cloth: makeCharMaterial({ person: true, detail: 0.3, detailScale: 58, side: THREE.DoubleSide }), hair: [] };
    // hair, brows and moustaches get a few shells of real strands over the sculpted mass
    const comb = { value: new THREE.Vector3(0, -0.04, 0) };
    for (let i = 1; i <= HAIR_SHELLS; i++) MAT.hair.push(makeCharMaterial({ fur: { shell: i / HAIR_SHELLS, len: 0.13, density: 28, lean: 1.5, comb } }));
  }
  return MAT;
}
const HAIR_SHELLS = 3;
// Proportions of a grown man rather than a doll: the sculpted head and hands are scaled down where they join the body.
const HEAD_Y = 1.8, HAND_SCALE = 0.78, PALM = [0, -1.6, 0.5];
const HAIR_GEO = new WeakMap();
function hairOnly(g) {            // the shells only need the hairy triangles (sculpted hair; the painted eyebrows never reach 1 and stay a soft shadow)
  let c = HAIR_GEO.get(g); if (c !== undefined) return c;
  const f = g.attributes.aMisc, ix = g.index.array, out = [];
  for (let i = 0; i < ix.length; i += 3) if (f.getZ(ix[i]) > 0.97 || f.getZ(ix[i + 1]) > 0.97 || f.getZ(ix[i + 2]) > 0.97) out.push(ix[i], ix[i + 1], ix[i + 2]);
  c = null;
  if (out.length && g.attributes.aFlow) { c = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) c.setAttribute(k, a); c.setIndex(out); c.boundingSphere = g.boundingSphere; c.boundingBox = g.boundingBox; }
  HAIR_GEO.set(g, c); return c;
}
const _q2 = new THREE.Quaternion(), _e = new THREE.Euler();
function half(h, joint) { h.quaternion.copy(h.userData.rest).slerp(joint.quaternion, 0.5); }      // helper bones turn half as far as their joint

/**
 * o: { body: 'chef'|'cookSlim'|'cookStout'|'waiter', head: 'chef'|'cookA'|..., scale, skin (colour), iris,
 *      palette: { jacket, trousers, apron, shoe, trim, hair, hat, ... } (colours by material name), buttons (colour or null) }
 */
export class Human {
  constructor(models, o = {}) {
    const opt = this.opt = Object.assign({ body: 'cookSlim', head: 'cookA', scale: 1, skin: 0xf0c3a2, iris: 0x4a2d16, palette: {}, buttons: 0xd8d2c6, headScale: 1, handScale: HAND_SCALE }, o);
    const root = this.root = new THREE.Group(); root.scale.setScalar(opt.scale);
    const skinGroup = this.skin = new THREE.Group(); root.add(skinGroup);      // every skinned mesh lives here so the whole person can be culled in one go
    const faceted = this.faceted = isFaceted(models.get('body.' + opt.body));
    const M = faceted ? facetMats() : mats(), sk = new THREE.Color(opt.skin);
    const geo = (model, geoOpts) => { const g = model.geometry(pal, geoOpts); return isFaceted(model) ? facetAttr(g, model) : g; };
    const tone = (k, mix, to) => { const c = sk.clone().multiplyScalar(k); if (mix) c.lerp(new THREE.Color(to), mix); return c.getHex(); };
    const pal = Object.assign({
      skin: { color: opt.skin }, lip: { color: tone(0.95, 0.26, 0xa8564c) }, socket: { color: faceted ? tone(0.92, 0.1, 0x8a5f58) : tone(0.84, 0.16, 0x77595c) }, blush: { color: tone(1.0, 0.2, 0xd46a58), rough: 0.6 },
      stubble: { color: tone(0.96, 0.4, 0x7d8189) }, pale: { color: tone(1.04, 0.12, 0xffe9c8), rough: 0.6 }, nail: { color: tone(1.04, 0.3, 0xf2c4b8) },
    }, Object.fromEntries(Object.entries(opt.palette).map(([k, v]) => [k, typeof v === 'object' ? v : { color: v }])));

    // ---- body skeleton
    const body = models.get('body.' + opt.body), rig = body.bones(), B = this.B = rig.byName;
    rig.roots[0].updateMatrixWorld(true);
    const bodySkel = new THREE.Skeleton(rig.list);
    root.add(rig.roots[0]);
    this.HIP = body.bonesDef[0].pos[1]; this.UP = Math.abs(body.bonesDef.find((b) => b.name === 'elL').pos[1]); this.FORE = Math.abs(body.bonesDef.find((b) => b.name === 'handL').pos[1]);
    const skin = (model, material, bones, inverses, geoOpts) => {
      const m = new THREE.SkinnedMesh(geo(model, geoOpts), material);
      m.bind(new THREE.Skeleton(bones, inverses), new THREE.Matrix4());
      m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; skinGroup.add(m); return m;
    };
    // a part sculpted in its own little space (head, hand) shares some bones with the body (by name) and hangs the rest under them
    const attach = (model, shared, mirror = false) => {
      const tmp = model.bones((n) => n, { mirror }); tmp.roots[0].updateMatrixWorld(true);
      const inv = tmp.list.map((b) => b.matrixWorld.clone().invert());
      const bones = [], byName = {};
      for (const d of model.bonesDef) {
        let b = shared[d.name];
        if (!b) {
          b = new THREE.Bone(); b.name = d.name;
          b.position.set(mirror ? -d.pos[0] : d.pos[0], d.pos[1], d.pos[2]); b.rotation.set(d.rot[0], mirror ? -d.rot[1] : d.rot[1], mirror ? -d.rot[2] : d.rot[2]);
          b.userData.restPos = b.position.clone(); b.userData.rest = b.quaternion.clone();
          byName[d.parent].add(b);
        }
        byName[d.name] = b; bones.push(b);
      }
      return { bones, inv, byName };
    };
    this.meshes = { hi: [], lo: [] };
    const bm = new THREE.SkinnedMesh(geo(body), M.body); bm.bind(bodySkel, new THREE.Matrix4()); bm.frustumCulled = false; bm.castShadow = true; bm.receiveShadow = true; skinGroup.add(bm); this.meshes.hi.push(bm);
    if (models.has('body.' + opt.body + '.lo')) { const lo = new THREE.SkinnedMesh(geo(models.get('body.' + opt.body + '.lo')), M.body); lo.bind(bodySkel, new THREE.Matrix4()); lo.frustumCulled = false; lo.castShadow = true; lo.receiveShadow = true; lo.visible = false; skinGroup.add(lo); this.meshes.lo.push(lo); }
    // ---- head
    const hm = models.get('head.' + opt.head), ha = attach(hm, { neck: B.neck, head: B.head });
    const headMesh = skin(hm, M.skin, ha.bones, ha.inv); this.meshes.hi.push(headMesh);
    if (opt.headScale !== 1) B.head.scale.setScalar(opt.headScale);
    const hg = faceted ? null : hairOnly(headMesh.geometry);
    if (hg && opt.hairShells !== 0) for (let i = 0; i < M.hair.length; i++) {
      const m = new THREE.SkinnedMesh(hg, M.hair[i]); m.bind(headMesh.skeleton, new THREE.Matrix4());
      m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.renderOrder = 1 + i; skinGroup.add(m); this.meshes.hi.push(m);
    }
    if (models.has('head.' + opt.head + '.lo')) { const lo = skin(models.get('head.' + opt.head + '.lo'), M.skin, ha.bones, ha.inv); lo.visible = false; this.meshes.lo.push(lo); }
    for (const n of ['jaw', 'browL', 'browR', 'lidUL', 'lidUR', 'lidDL', 'lidDR']) B[n] = ha.byName[n];
    // ---- hands (one sculpt, mirrored)
    const hd = models.get('hand');
    const hl = attach(hd, { hand: B.handL }, false), hr = attach(hd, { hand: B.handR }, true);
    const handL = skin(hd, M.skin, hl.bones, hl.inv), handR = skin(hd, M.skin, hr.bones, hr.inv, { mirror: true });
    this.hands = [handL, handR]; this.meshes.hi.push(handL, handR);
    B.handL.scale.setScalar(opt.handScale); B.handR.scale.setScalar(opt.handScale);
    this.bodyMeshes = skinGroup.children.filter((m) => m.geometry === bm.geometry || (this.meshes.lo[0] && m === this.meshes.lo[0]));
    for (const m of skinGroup.children) if (!this.bodyMeshes.includes(m)) m.castShadow = false;
    this.fingers = [hl.byName, hr.byName];
    // ---- the apron: real cloth, drawn two-sided
    if (opt.cloth !== false && models.has('body.' + opt.body + '.cloth')) { const cm = new THREE.SkinnedMesh(geo(models.get('body.' + opt.body + '.cloth')), M.cloth); cm.bind(bodySkel, new THREE.Matrix4()); cm.frustumCulled = false; cm.castShadow = false; cm.receiveShadow = true; skinGroup.add(cm); this.cloth = cm; }

    // ---- eyes: fixed glossy spheres; the shader paints iris and pupil where he is looking. The lids are part of the sculpted head.
    this.eyes = [];
    for (const e of hm.meta.extra.eyes) {
      const mat = makeEyeMaterial({ iris: opt.iris, iris2: new THREE.Color(opt.iris).lerp(new THREE.Color(0xd8a860), 0.35).getHex(), irisR: 0.55, pupil: 0.37, sclera: 0xeee8e0, veins: faceted ? 0.15 : 0.6, ...(faceted ? { env: 0.2, clearcoat: 0.5, catchSize: 1.5, catchGain: 1.2 } : {}) });
      const eye = new THREE.Mesh(eyeGeometry(), mat); eye.position.fromArray(e.pos); eye.rotation.set(e.rot[0], e.rot[1], e.rot[2]); eye.scale.setScalar(e.r); eye.castShadow = false;
      B.head.add(eye); this.eyes.push({ mat, s: e.s });
    }
    // ---- buttons, placed on the jacket by the sculpt
    const btn = body.meta.extra && body.meta.extra.buttons;
    if (btn && btn.length && opt.buttons !== null) {
      const per = {};
      for (const [x, y, z, bone] of btn) (per[bone] = per[bone] || []).push([x, y, z]);
      for (const [bone, list] of Object.entries(per)) {
        const bw = new THREE.Vector3(); B[bone].updateWorldMatrix(true, false); const inv = B[bone].matrixWorld.clone().invert(), rs = root.matrixWorld;
        const b = new Builder();
        for (const [x, y, z] of list) { bw.set(x, y, z).applyMatrix4(rs).applyMatrix4(inv); b.add(faceted ? G.sphere(0.3, 6, 4) : G.sphere(0.27, 10, 7), { pos: [bw.x, bw.y, bw.z + 0.02], scale: [1, 1, 0.55], color: opt.buttons, rough: 0.35 }); }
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
    this.dartT = 0.5; this.dart = new THREE.Vector2(); this.dartTo = new THREE.Vector2();
    // things that trail behind the acting: the belly, each half of the apron
    this.bellySp = new Spring(70, 7, 0); this.apronSp = [new Spring(55, 7, 0), new Spring(55, 7, 0)]; this.lastY = 0;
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
    // the hand bone is scaled: keep the prop its own size, and its grip point in the middle of the (smaller) palm
    const hs = this.opt.handScale || 1;
    const g = new THREE.Group(); g.position.set(PALM[0] + (pos[0] - PALM[0]) / hs, PALM[1] + (pos[1] - PALM[1]) / hs, PALM[2] + (pos[2] - PALM[2]) / hs); g.rotation.set(rot[0], rot[1], rot[2]); g.scale.setScalar(1 / hs);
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
      this.finishArm(i);
      const grip = Math.max(L ? p.gripL : p.gripR, this.gripHold ? this.gripHold[L ? 'gripL' : 'gripR'] || 0 : 0), F = this.fingers[i];
      F.f1.rotation.x = -(0.16 + grip * 1.15); F.f2.rotation.x = -(0.22 + grip * 1.45);
      F.thumb.rotation.set(-0.3 - grip * 0.35, 0, a.s * (-0.55 + grip * 0.3)); F.thumb2.rotation.x = -(0.2 + grip * 0.7);
    }
    for (const l of j.legs) {
      const L = l.s > 0, S = L ? 'L' : 'R', i = L ? 0 : 1, pitch = L ? p.lLp : p.lRp;
      l.hip.rotation.set(-pitch, 0, l.s * (L ? p.lLs : p.lRs));
      l.knee.rotation.x = L ? p.lLk : p.lRk; l.ankle.rotation.x = -(L ? p.lLa : p.lRa);
      half(B['hipH' + S], l.hip); half(B['kneeH' + S], l.knee);
      // the apron is pushed forward by the thigh and swings on after it
      const sp = this.apronSp[i]; sp.target = Math.max(0, pitch) * 0.62 + Math.min(0, pitch) * 0.12; sp.step(Math.min(dt, 0.05));
      B['apron' + S].rotation.x = -clamp(sp.x, -0.3, 1.5);
    }
    // the belly keeps going for a moment when the body stops
    const vy = dt > 1e-4 ? (p.y - this.lastY) / dt : 0; this.lastY = p.y;
    this.bellySp.target = clamp(-vy * 0.02, -0.5, 0.5); this.bellySp.step(Math.min(dt, 0.05));
    B.belly.position.copy(B.belly.userData.restPos); B.belly.position.y += clamp(this.bellySp.x, -0.5, 0.5);
    // face
    const m = clamp(p.mouth, 0, 1.3);
    B.jaw.rotation.x = m * 0.4 - 0.034 * (1 - clamp(m * 5));       // at rest the lips are pressed together a little more than they are sculpted                               // (the sculpt's rest pose is the mouth shut)
    this.blinkT -= dt; if (this.blinkT < 0) { this.blinkT = 1.5 + Math.random() * 4; this.blink = p.eye > 1.25 ? 0 : 1; }
    if (this.blink > 0) this.blink = Math.max(0, this.blink - dt * 7);
    const bk = this.blink, blinkK = bk > 0.62 ? smooth((1 - bk) / 0.38) : smooth(bk / 0.62);
    this.dartT -= dt; if (this.dartT < 0) { this.dartT = 0.3 + Math.random() * 1.2; this.dartTo.set((Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.08); }
    this.dart.lerp(this.dartTo, 1 - Math.exp(-35 * Math.min(dt, 0.05)));
    const open = clamp(p.eye * (1 - blinkK), 0, 1.5), lookX = p.lookX + this.dart.x, lookY = p.lookY + this.dart.y;
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? 1 : -1, S = i === 0 ? 'L' : 'R', br = B['brow' + S];
      br.position.copy(br.userData.restPos); br.position.y += (p.eye - 1) * 0.5 - Math.max(0, p.brow) * 0.32 + Math.max(0, -p.brow) * 0.2; br.position.x -= s * Math.max(0, p.brow) * 0.12;
      br.rotation.set(0, 0, s * p.brow * 0.42);
      // lids: the rest pose is half shut; they follow the gaze up and down, and an angry brow presses the upper one
      const up = lerp(0.62, -0.15, clamp(open)) - Math.max(0, open - 1) * 0.7 + Math.max(0, p.brow) * 0.14 - lookY * 0.16 * clamp(open);
      const dn = lerp(-0.26, -0.07, clamp(open)) + Math.max(0, open - 1) * 0.2 - Math.max(0, p.brow) * 0.1;
      const lu = B['lidU' + S], ld = B['lidD' + S];
      lu.quaternion.copy(lu.userData.rest).multiply(_q2.setFromEuler(_e.set(up, 0, s * Math.max(0, p.brow) * 0.22)));
      ld.quaternion.copy(ld.userData.rest).multiply(_q2.setFromEuler(_e.set(dn, 0, 0)));
      aimEye(this.eyes[i].mat, lookX * 0.6 - s * 0.1, lookY * 0.5, 0.24 - up);
    }
  }
  /** after a shoulder / elbow has been posed (by angles or by IK): collar bone and the volume-keeping helpers */
  finishArm(i) {
    const a = this.j.arms[i], S = i === 0 ? 'L' : 'R', B = this.B;
    // the collar bone lifts and swings with the upper arm: raise your arm and the whole shoulder goes up
    const d = _v5.set(0, -1, 0).applyQuaternion(a.sh.quaternion);
    const lift = clamp((d.y + 0.35) / 1.35, 0, 1), fwd = clamp(d.z, -1, 1);
    B['clav' + S].rotation.set(0, a.s * fwd * -0.28, a.s * lift * 0.5);
    half(B['shH' + S], a.sh); half(B['elH' + S], a.el);
  }

  /**
   * Two-bone IK: put a hand at a world position. side: +1 left / -1 right. pole: world-space hint for the elbow.
   * Call after apply() every frame you want it; ikOff(side) hands control back to the pose.
   */
  reach(side, target, pole = null, ck = 1) {      // (ck < 1: the collar bone only part of the way to where the reach wants it - an arm taken over from its pose eases it in)
    const i = side > 0 ? 0 : 1, a = this.j.arms[i]; this.ikOn[i] = true;
    // collar bone first (from where the hand has to go); the arm is then solved in its frame
    const parent = a.sh.parent, chest = parent.parent; chest.updateWorldMatrix(true, false);
    _v1.copy(target).applyMatrix4(_m1.copy(chest.matrixWorld).invert()).sub(parent.position).sub(a.sh.position); const dl = _v1.length() || 1;
    { const ry = a.s * clamp(_v1.z / dl, -1, 1) * -0.28, rz = a.s * clamp((_v1.y / dl + 0.35) / 1.35, 0, 1) * 0.5; if (ck >= 1) parent.rotation.set(0, ry, rz); else parent.rotation.set(0, parent.rotation.y + (ry - parent.rotation.y) * ck, parent.rotation.z + (rz - parent.rotation.z) * ck); }
    parent.updateWorldMatrix(false, false);
    const inv = _m1.copy(parent.matrixWorld).invert();
    const t = _v1.copy(target).applyMatrix4(inv).sub(a.sh.position);
    const A = this.UP, Bn = this.FORE + 1.6 * (this.opt.handScale || 1);                         // reach to the palm, not the wrist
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
    const S = i === 0 ? 'L' : 'R'; half(this.B['shH' + S], a.sh); half(this.B['elH' + S], a.el);
  }
  /**
   * The same for a leg: put an ankle at a world position (a boot on a rung, a pipe, a wall). side: +1 left / -1 right. pole: a
   * world-space hint for the knee. toe / up (optional, world directions): where the foot points and what the top of it faces - the
   * sole is the other way. Call after apply(), every frame it is wanted (apply() poses the leg by angles again).
   */
  step(side, target, pole = null, toe = null, up = null, ease = 0) {
    const i = side > 0 ? 0 : 1, l = this.j.legs[i], S = i === 0 ? 'L' : 'R', parent = l.hip.parent; parent.updateWorldMatrix(true, false);
    const inv = _m1.copy(parent.matrixWorld).invert(), t = _v1.copy(target).applyMatrix4(inv).sub(l.hip.position);
    const A = l.knee.position.length(), Bn = l.ankle.position.length();
    let d = t.length(), dn = clamp(d, Math.abs(A - Bn) + 0.05, A + Bn - 0.02);
    if (ease > 0 && d > A + Bn - 0.02 - ease) dn = A + Bn - 0.02 - ease * Math.exp(-(d - (A + Bn - 0.02 - ease)) / ease);      // (ease: the last of its length comes on softly - a leg that snaps straight, or out of straight, kicks its knee)
    if (d < 1e-4) t.set(0, -1, 0); else t.multiplyScalar(dn / d); d = dn;
    const tn = _v2.copy(t).normalize(), pl = _v3;
    if (pole) pl.copy(pole).applyMatrix4(inv).sub(l.hip.position); else pl.set(side, 0, 3);
    pl.addScaledVector(tn, -pl.dot(tn)); if (pl.lengthSq() < 1e-6) pl.set(0, 0, 1); pl.normalize();
    const ang = Math.acos(clamp((A * A + d * d - Bn * Bn) / (2 * A * d), -1, 1)), u = _v4.copy(tn).multiplyScalar(Math.cos(ang)).addScaledVector(pl, Math.sin(ang));
    l.hip.quaternion.setFromUnitVectors(DOWN, u);
    const f = _v5.copy(t).addScaledVector(u, -A).normalize().applyQuaternion(_q1.copy(l.hip.quaternion).invert());
    l.knee.quaternion.setFromUnitVectors(DOWN, f);
    half(this.B['hipH' + S], l.hip); half(this.B['kneeH' + S], l.knee);
    if (toe) {      // the foot: its toes (+z) along toe, its top (+y) as near up as that allows
      l.ankle.parent.updateWorldMatrix(true, false); const z = _v1.copy(toe).normalize(), x = _v2.crossVectors(up || _v3.set(0, 1, 0), z).normalize(), y = _v3.crossVectors(z, x);
      l.ankle.quaternion.setFromRotationMatrix(_m1.makeBasis(x, y, z)).premultiply(l.ankle.parent.getWorldQuaternion(_q1).invert());
    }
  }
  ikOff(side) { const i = side > 0 ? 0 : 1; this.ikOn[i] = false; }
  handPos(side, out = new THREE.Vector3()) { const a = this.j.arms[side > 0 ? 0 : 1]; a.hand.updateWorldMatrix(true, false); return out.set(0, -1.6, 0.3).applyMatrix4(a.hand.matrixWorld); }
  headPos(out = new THREE.Vector3()) { this.j.head.updateWorldMatrix(true, false); return out.set(0, HEAD_Y, 0).applyMatrix4(this.j.head.matrixWorld); }
}

// a value that repeats every cycle, eased between keys [[u, v], ...] (u from 0 to 1, first and last equal)
function cyc(u, keys) {
  u = ((u % 1) + 1) % 1;
  for (let i = 0; i < keys.length - 1; i++) if (u <= keys[i + 1][0]) { const t = (u - keys[i][0]) / (keys[i + 1][0] - keys[i][0]); return keys[i][1] + (keys[i + 1][1] - keys[i][1]) * (t * t * (3 - 2 * t)); }
  return keys[0][1];
}
// ------------------------------------------------------------------ pose helpers (write into a pose object)
export const HP = {
  stand(p, t = 0, sway = 1) {
    const b = Math.sin(t * 2.1);
    // the weight is on his left leg: that hip rides up, the shoulders tip the other way to balance, the free knee is soft,
    // the head is a touch turned and tilted, and the two arms never hang the same
    p.y = 0.06 * b - 0.05; p.lean = 0.02; p.turn = 0.03; p.tilt = 0.035; p.bend = 0.05 + 0.01 * b; p.twist = -0.04; p.side = -0.05;
    p.headP = 0.02; p.headY = 0.07; p.headR = 0.025;
    p.aLp = 0.1; p.aLa = 0.09; p.aLt = 0.06; p.aLe = 0.34; p.aRp = 0.03; p.aRa = 0.13; p.aRt = -0.04; p.aRe = 0.22;
    p.lLp = -0.02; p.lLs = 0.02; p.lLk = 0.03; p.lLa = 0; p.lRp = 0.05; p.lRs = 0.09; p.lRk = 0.11; p.lRa = 0.06;
    p.mouth = 0; p.brow = 0; p.eye = 1; p.lookX = 0; p.lookY = 0;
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
  // A real running stride rather than two sine waves: the foot strikes ahead of the body, the knee gives as the weight
  // comes down on it, the leg drives back to toe-off, then folds up tight and swings through. ph = 0 when the left foot strikes.
  run(p, ph, amt = 1) {
    const u = ph / (Math.PI * 2), c = Math.cos(ph), s = Math.sin(ph);
    const THIGH = [[0, 0.55], [0.18, 0.02], [0.38, -0.52], [0.56, -0.15], [0.8, 0.95], [1, 0.55]];
    const KNEE = [[0, 0.25], [0.16, 0.5], [0.38, 0.32], [0.58, 1.9], [0.8, 1.25], [1, 0.25]];
    const ANKLE = [[0, 0.15], [0.18, 0.0], [0.38, -0.65], [0.6, -0.3], [0.85, 0.1], [1, 0.15]];
    p.lLp = cyc(u, THIGH) * amt + 0.1; p.lLk = cyc(u, KNEE) * (0.5 + 0.5 * amt); p.lLa = cyc(u, ANKLE); p.lLs = 0.04;
    p.lRp = cyc(u + 0.5, THIGH) * amt + 0.1; p.lRk = cyc(u + 0.5, KNEE) * (0.5 + 0.5 * amt); p.lRa = cyc(u + 0.5, ANKLE); p.lRs = 0.04;
    p.y = -0.85 + 0.8 * Math.abs(Math.sin(ph - 1.13));                       // sinks onto each foot, floats between them
    p.lean = 0.26 * amt; p.bend = 0.2; p.tilt = 0.05 * s; p.turn = -0.13 * c * amt; p.twist = 0.3 * c * amt;      // hips swing with the legs, shoulders against them
    p.headY = -0.12 * c * amt; p.headP = -0.08 + 0.04 * Math.sin(2 * ph);
    p.aLp = 0.15 - 0.95 * c * amt; p.aRp = 0.15 + 0.95 * c * amt; p.aLe = 1.55 + 0.3 * c; p.aRe = 1.55 - 0.3 * c; p.aLa = 0.22; p.aRa = 0.22; p.gripL = 0.9; p.gripR = 0.9;
    return p;
  },
  // furious shouting overlay: k 0..1, t time
  shout(p, t, k = 1) {
    const w = Math.sin(t * 17);
    p.mouth = lerp(p.mouth, 0.75 + 0.35 * Math.abs(Math.sin(t * 11)), k); p.brow = lerp(p.brow, 1, k); p.eye = lerp(p.eye, 1.2, k);
    p.headR += 0.06 * w * k; p.headP += -0.08 * k + 0.04 * Math.sin(t * 23) * k; p.bend += 0.08 * k;
    return p;
  },

  // ---------------------------------------------------------------- FRIGHT (a real frightened man, not a game boss)
  // The rules all of these keep: the hands stay IN FRONT of the body (the elbows never go behind the shoulders, the hands
  // never wind up behind the head), the trunk turns a little (never more than ~20 degrees) and never folds or bends sideways.

  // THE GUARD: hands snatched up between him and the thing - in front of the chest, elbows down and forward, forearms up,
  // fingers splayed - never the same on both sides and never still (a slow drift and a fine tremble). k blends it over
  // whatever the arms were doing; hi: 0 = at the chest, 1 = up at the chin; n: a seed, so no two people move alike.
  guard(p, t, k = 1, n = 0, hi = 0.5) {
    if (k <= 0) return p;
    const a = noise1(t * 1.3 + n * 7.1), b = noise1(t * 1.05 + n * 3.3 + 3.7), tr = 0.045 * Math.sin(t * 29 + n), tr2 = 0.045 * Math.sin(t * 33.5 + n * 2);
    // (the elbows low and a little forward, the forearms up: the hands come to the chest - never over the face)
    p.aRp = lerp(p.aRp, 0.42 + 0.24 * hi + 0.08 * a, k); p.aRa = lerp(p.aRa, 0.32 + 0.06 * b, k); p.aRe = lerp(p.aRe, 1.62 + 0.22 * hi + 0.12 * b + tr, k); p.aRt = lerp(p.aRt, 0.12, k);
    p.aLp = lerp(p.aLp, 0.38 + 0.26 * hi - 0.08 * b, k); p.aLa = lerp(p.aLa, 0.3 - 0.05 * a, k); p.aLe = lerp(p.aLe, 1.7 + 0.18 * hi - 0.1 * a + tr2, k); p.aLt = lerp(p.aLt, -0.12, k);
    p.gripL = lerp(p.gripL, 0.12, k); p.gripR = lerp(p.gripR, 0.12, k);
    return p;
  },
  // THE STARTLE: a small flinch back - up off his heels, the weight back, the head pulled back and in (k: how far into it,
  // jolt: the first instant, decaying) - and the guard comes up high
  flinch(p, t, k = 1, jolt = 0, n = 0) {
    if (k <= 0) return p;
    p.y += 0.55 * jolt; p.lean -= 0.07 * k + 0.06 * jolt; p.bend -= 0.06 * k; p.headP -= 0.2 * k + 0.12 * jolt; p.lRk += 0.12 * k; p.lLk += 0.08 * k;
    p.eye = lerp(p.eye, 1.75, k); p.brow = lerp(p.brow, -0.9, k); p.mouth = lerp(p.mouth, 0.45, k);
    return HP.guard(p, t, k, n, 0.6);
  },
  // BENDING to the counter for a thing (reach 0..1) - a bend from the hips and the knees, the eyes on it
  reachDown(p, k = 1, s = 1) {
    if (k <= 0) return p;
    p.bend += 0.2 * k; p.lean += 0.06 * k; p.y -= 0.65 * k; p.lLk += 0.25 * k; p.lRk += 0.25 * k; p.twist += 0.06 * s * k; p.headP += 0.18 * k; p.lookY -= 0.35 * k;
    return p;
  },
  // A THROW'S BODY (s = +1 for the right arm, -1 for the left): cock = the hand comes up to the shoulder (the shoulders
  // turn back a touch, the weight on the back foot); go = the fling and its follow-through (the shoulders come round, the
  // weight goes onto the front foot - the one opposite the throwing arm - the back heel comes up, a nod forward)
  fling(p, cock = 0, go = 0, s = 1) {
    p.twist += s * (-0.06 * cock + 0.11 * go); p.turn += s * 0.05 * go;
    p.lean += -0.03 * cock + 0.1 * go; p.bend += 0.02 * cock + 0.08 * go; p.y -= 0.15 * cock + 0.35 * go;
    const F = s > 0 ? 'lL' : 'lR', B = s > 0 ? 'lR' : 'lL';
    p[F + 'p'] += 0.06 * cock + 0.26 * go; p[F + 'k'] += 0.3 * go; p[B + 'p'] -= 0.12 * go; p[B + 'k'] += 0.18 * go + 0.1 * cock; p[B + 'a'] += 0.25 * go;
    p.headP += 0.06 * go; p.mouth = Math.max(p.mouth, 0.55 * go); p.brow = lerp(p.brow, 0.35, Math.max(cock, go));
    return p;
  },
  // COWERING from something coming down on him: the forearms up in front of the face, the head ducked, the knees giving
  cower(p, k = 1) {
    if (k <= 0) return p;
    p.aLp = lerp(p.aLp, 1.7, k); p.aRp = lerp(p.aRp, 1.75, k); p.aLe = lerp(p.aLe, 1.6, k); p.aRe = lerp(p.aRe, 1.55, k); p.aLa = lerp(p.aLa, 0.38, k); p.aRa = lerp(p.aRa, 0.38, k);
    p.aLt = lerp(p.aLt, -0.3, k); p.aRt = lerp(p.aRt, 0.3, k);
    p.y -= 1.4 * k; p.lLk += 0.4 * k; p.lRk += 0.45 * k; p.bend += 0.18 * k; p.lean += 0.04 * k; p.headP += 0.3 * k; p.eye = lerp(p.eye, 0.35, k); p.mouth = lerp(p.mouth, 0.8, k);
    return p;
  },
  // AN OVERHEAD SMASH with what is in his hand (a rolling pin): up = it goes up over his head (the arm back a little, up on
  // his toes, the weight back), down = brought down hard in front of him (the weight forward, a bend at the hips, the knees
  // give); s = +1 for the right hand
  smash(p, up = 0, down = 0, s = 1) {
    const F = s > 0 ? 'lL' : 'lR', B = s > 0 ? 'lR' : 'lL';
    p.lean += -0.06 * up + 0.16 * down; p.bend += -0.04 * up + 0.2 * down; p.y += 0.25 * up - 0.9 * down; p.twist += s * (-0.08 * up + 0.12 * down);
    p[F + 'p'] += 0.18 * down; p[F + 'k'] += 0.3 * down; p[B + 'k'] += 0.2 * down; p[B + 'a'] += 0.15 * up;
    p.headP += -0.12 * up + 0.12 * down; p.brow = lerp(p.brow, 0.8, Math.max(up, down)); p.mouth = Math.max(p.mouth, 0.5 * up + 0.9 * down);
    return p;
  },
};

// ------------------------------------------------------------------ A KICK AT SOMETHING ON THE FLOOR (a new pose; the startled waiter)
// A short, sharp stamp-kick at a rat by his feet, the way a man does it once he has got over the fright: the KNEE LEADS - it comes
// up in front of him, the foot cocked under it (lift) - then the leg drives out and down, the knee straightening, the sole flat on
// the tiles a stride in front of him (swing). The standing knee bends deeply under him, the body leans back for balance, and the
// arms swing to counter: the one opposite the kicking leg forward and across, the other down and out - never flung out like a
// scarecrow, never behind his back. s = +1 kicks with the right leg, -1 with the left. An overlay (after HP.stand / HP.guard); the
// arms are only taken over by the kick itself, so the guard the caller sets (hands up in front of the chest) holds while the knee comes up.
export function kickPose(p, lift = 0, swing = 0, s = 1) {
  if (lift <= 0 && swing <= 0) return p;
  const K = s > 0 ? 'lR' : 'lL', St = s > 0 ? 'lL' : 'lR', up = Math.max(lift, swing), A = s > 0 ? 'aR' : 'aL', B = s > 0 ? 'aL' : 'aR';
  // the kicking leg: thigh up in front, knee folded, foot cocked ... then the thigh down and forward, the knee straight, the sole down
  p[K + 'p'] = lerp(lerp(p[K + 'p'], 1.25, lift), 0.58, swing); p[K + 'k'] = lerp(lerp(p[K + 'k'], 1.8, lift), 0.06, swing); p[K + 'a'] = lerp(lerp(p[K + 'a'], 0.3, lift), -0.25, swing); p[K + 's'] = lerp(p[K + 's'], 0.04, up);
  // the standing leg takes him, its foot staying on the floor: the knee gives under the cocked leg, deeply as he reaches out
  p[St + 'p'] = lerp(lerp(p[St + 'p'], 0.28, lift), 0.55, swing); p[St + 'k'] = lerp(lerp(p[St + 'k'], 0.58, lift), 1.15, swing); p[St + 'a'] = lerp(lerp(p[St + 'a'], 0.28, lift), 0.6, swing);
  p.y = lerp(lerp(p.y, -0.32, lift), -1.5, swing); p.lean = lerp(lerp(p.lean, -0.03, lift), -0.15, swing); p.bend += 0.05 * lift - 0.03 * swing; p.tilt += 0.025 * s * up; p.twist += 0.06 * s * swing;
  // the arms counter the kick: the opposite one forward and a little across (elbow bent), the other down and out at his side
  if (swing > 0) {
    p[B + 'p'] = lerp(p[B + 'p'], 0.95, swing); p[B + 'e'] = lerp(p[B + 'e'], 0.95, swing); p[B + 'a'] = lerp(p[B + 'a'], 0.22, swing); p[B + 't'] = lerp(p[B + 't'], 0, swing);
    p[A + 'p'] = lerp(p[A + 'p'], 0.12, swing); p[A + 'e'] = lerp(p[A + 'e'], 0.55, swing); p[A + 'a'] = lerp(p[A + 'a'], 0.5, swing); p[A + 't'] = lerp(p[A + 't'], 0, swing);
  }
  p.gripL = lerp(p.gripL, 0.35, up); p.gripR = lerp(p.gripR, 0.35, up);
  // eyes down on it, teeth set
  p.headP += 0.3 * up; p.lookY -= 0.35 * up; p.brow = lerp(p.brow, 0.75, up); p.mouth = Math.max(p.mouth, 0.3 * lift + 0.55 * swing); p.eye = lerp(p.eye, 1.3, up);
  return p;
}

// ------------------------------------------------------------------ THE STOREROOM ROW (src/game/storeroom.js): two hot-tempered men
// having a shouting match on the edge of a fight - and then two startled men trying to swat a rat on the floor. Same
// conventions as HP (they write into a pose object). The arms of the attacks are the scene's (two-bone IK onto the spot);
// these give the body under them: weight, the knees and the hips.
export const HQ = {
  // ARGUING HARD. r: talk (0..1: he has the floor), beat (the stressed syllable, 0..1), jaw, w (weight from foot to foot, -1..1),
  // t (his clock), hn (his head's own small moves), fist / pan (the left hand holds something), G: the gestures on now and how much
  // (a pool: point, up, forehead, bunch, lean, stepIn, chop, panShake when he talks; headShake, turnAway, scoff, flingOut, shrug,
  // stepBack when he listens - the scene draws them per run, so no two turns and no two men alike). Speaking: up on the front foot,
  // chest out, the chin thrust at him on every stressed syllable; listening: squared up, chin up.
  argue(p, r, k = 1) {
    if (k <= 0) return p;
    const tk = r.talk, b = r.beat * tk, w = r.w, t = r.t, L = (key, v) => { p[key] = lerp(p[key], v, k); }, G = r.G || {}, g = (n) => Math.min(1, (G[n] || 0) * k), ph = (n) => G[n + 'Ph'] || 0;
    const shake = Math.sin(t * 9.5) * (0.4 + 0.6 * tk), hn = r.hn || [0, 0];
    // the legs: a staggered stance, the front (left) foot a little forward, the weight rocking onto it as he talks
    L('lLp', 0.22 + 0.06 * w); L('lLk', 0.16 + 0.1 * tk + 0.05 * Math.max(0, w)); L('lLs', 0.1); L('lLa', -0.06); L('lRp', -0.14); L('lRk', 0.1 + 0.08 * (1 - tk) + 0.05 * Math.max(0, -w)); L('lRs', 0.08); L('lRa', 0.12);
    L('y', -0.35 - 0.25 * tk + 0.12 * b - 0.08 * Math.abs(w)); L('lean', 0.04 + 0.08 * tk + 0.05 * b); L('bend', -0.04 + 0.12 * tk + 0.12 * b); L('turn', 0.06 * w); L('tilt', 0.04 * w); L('twist', -0.08 * w + 0.06 * b); L('side', -0.05 * w);
    L('headP', -0.14 * (1 - tk) - 0.08 + 0.2 * b + hn[1]); L('headY', hn[0] + 0.04 * w); L('headR', 0.06 * w + 0.05 * b + 0.5 * hn[1]);
    // the free (right) hand: talking = forearm up, fingers bunched, shaken at him; listening = hanging, tense
    L('aRp', lerp(0.42 + 0.05 * w, 0.95 + 0.12 * shake + 0.15 * b, tk)); L('aRe', lerp(0.95, 1.75 - 0.25 * b, tk)); L('aRa', lerp(0.26, 0.25, tk)); L('aRt', lerp(-0.15, 0.45, tk));
    p.gripR = lerp(p.gripR, lerp(0.4, 0.65, tk), k);
    const S = (key, v, x) => { if (x > 0.001) p[key] = lerp(p[key], v, x); };
    let x;
    // --- talking
    if ((x = g('point')) > 0) { S('aRp', 1.25 + 0.08 * b, x); S('aRe', 0.42 - 0.3 * b, x); S('aRa', 0.04, x); S('aRt', 0, x); p.gripR = lerp(p.gripR, 0.8, x); p.lean += 0.05 * x; p.headP += 0.06 * x; }      // a finger jabbed at him
    if ((x = g('up')) > 0) { S('aRp', 2.45, x); S('aRe', 0.55, x); S('aRa', 0.4, x); S('aRt', 0.2, x); p.gripR = lerp(p.gripR, 0.05, x); p.bend -= 0.1 * x; p.headP -= 0.22 * x; p.y += 0.15 * x; }      // the hand thrown up at the ceiling
    if ((x = g('forehead')) > 0) { S('aRp', 1.7, x); S('aRe', 2.3, x); S('aRa', 0.12, x); S('aRt', 0.55, x); p.gripR = lerp(p.gripR, 0.1, x); p.headP += 0.18 * x; p.headR += 0.1 * x; p.bend += 0.05 * x; }      // the hand clapped to his forehead
    if ((x = g('bunch')) > 0) { S('aRp', 1.05 + 0.16 * Math.sin(t * 11 + ph('bunch')), x); S('aRe', 1.85, x); S('aRa', 0.2, x); S('aRt', 0.5, x); p.gripR = lerp(p.gripR, 0.85, x); }      // the fingers bunched, shaken in his face
    if ((x = g('lean')) > 0) { p.lean += 0.12 * x; p.bend += 0.1 * x; p.headP += 0.1 * x; p.y -= 0.2 * x; }      // leaning in at him
    if ((x = g('stepIn')) > 0) { p.bend -= 0.06 * x; p.headP -= 0.1 * x; p.y += 0.1 * x; }      // (the step is the scene's: chest out, chin up)
    if ((x = g('chop')) > 0) { const c = Math.abs(Math.sin(t * 6.5 + ph('chop'))); S('aRp', 0.5 + 0.45 * c, x); S('aRe', 1.0, x); S('aRa', 0.5, x); S('aRt', -0.45, x); p.gripR = lerp(p.gripR, 0.02, x); p.headY += 0.08 * x * Math.sin(t * 6.5 + ph('chop')); }      // the flat hand chopped down: no, no, no
    // --- listening
    if ((x = g('headShake')) > 0) { p.headY += 0.26 * x * Math.sin(t * 8.5 + ph('headShake')); p.headP -= 0.06 * x; }
    if ((x = g('turnAway')) > 0) { p.twist -= 0.22 * x; p.headY -= 0.38 * x; p.headP -= 0.1 * x; S('aRp', 0.3, x); S('aRe', 0.55, x); S('aRa', 0.6, x); S('aRt', -0.3, x); p.gripR = lerp(p.gripR, 0.05, x); }      // turning away from it all, a hand flung out
    if ((x = g('scoff')) > 0) { p.lean -= 0.08 * x; p.headP -= 0.2 * x; p.headR += 0.15 * x; S('aRp', -0.15, x); S('aRa', 0.75, x); S('aRe', 1.85, x); S('aRt', 0.5, x); p.gripR = lerp(p.gripR, 0.6, x); }      // the head back, a hand on his hip
    if ((x = g('flingOut')) > 0) { S('aRp', 0.55, x); S('aRa', 1.05, x); S('aRe', 0.35, x); S('aRt', -0.7, x); p.gripR = lerp(p.gripR, 0, x); p.headR -= 0.08 * x; }      // the hand flung out, palm up: and so?
    if ((x = g('shrug')) > 0) { S('aRp', 0.4, x); S('aRe', 1.5, x); S('aRa', 0.5, x); S('aRt', -0.7, x); p.gripR = lerp(p.gripR, 0.02, x); p.y += 0.12 * x; p.headR += 0.14 * x; p.side += 0.05 * x; }      // what do you want from me
    if ((x = g('stepBack')) > 0) { p.lean -= 0.05 * x; p.headP -= 0.08 * x; }
    // the left hand: what it holds
    const pz = g('panShake');
    if (r.pan) { L('aLp', 0.5 + 0.28 * b + 0.2 * tk); L('aLe', 1.2 - 0.25 * tk - 0.2 * b); L('aLa', 0.1); L('aLt', -0.1); if (pz > 0) { S('aLp', 0.95 + 0.12 * Math.sin(t * 13 + ph('panShake')), pz); S('aLe', 0.75, pz); } p.gripL = 1; }      // (the burnt pan: held out at him - LOOK at it - and shaken)
    else if (r.fist) { L('aLp', 0.18 + 0.12 * b + 0.05 * w); L('aLe', 0.45 + 0.15 * tk); L('aLa', 0.16); L('aLt', 0.1); p.gripL = 1; }            // (the pin: only swinging with him, never raised)
    else { L('aLp', lerp(0.45, 0.8 + 0.15 * Math.sin(t * 7 + 1), tk)); L('aLe', lerp(1.35, 1.55, tk)); L('aLa', lerp(0.45, 0.3, tk)); L('aLt', lerp(0.4, -0.3, tk)); p.gripL = lerp(p.gripL, 0.2, k); }
    p.brow = lerp(p.brow, 1, k); p.eye = lerp(p.eye, 1.12 + 0.15 * b, k); p.mouth = lerp(p.mouth, lerp(0.05, r.jaw, tk), k); p.lookY = lerp(p.lookY, -0.05, k);
    return p;
  },
  // CAUGHT MID-WORD: a jolt through the whole body (j: the first instant, decaying), the eyes go wide and down to the floor
  freeze(p, k = 1, j = 0) {
    if (k <= 0) return p;
    p.y += 0.3 * j; p.bend -= 0.05 * j; p.aLe += 0.12 * j; p.aRe += 0.1 * j;
    p.eye = lerp(p.eye, 1.5, k); p.brow = lerp(p.brow, -0.6, k); p.mouth = lerp(p.mouth, 0.35, k); p.lookY = lerp(p.lookY, -0.5, k); p.headP += 0.28 * k;
    return p;
  },
  // THE START (a man who has just seen a rat run at his feet), over whatever he was doing (k; j: the first instant, decaying), in his
  // own way (style): 0 THROWN BACK - up on his toes for an instant, the hips back, the chest hollowed, the free hand (s = -1: the
  // right) snatched up open by his chest; 1 RECOILING - the whole man lurches back from it, head and chest pulled back, both arms
  // flung up and out, palms to it; 2 SHRINKING - knees giving, hunched, both hands snatched up in front of his face, rigid. amp: how
  // big. The step back is the scene's.
  startle(p, k = 1, j = 0, s = -1, style = 0, amp = 1) {
    if (k <= 0) return p;
    const A = s < 0 ? 'aR' : 'aL', O = s < 0 ? 'aL' : 'aR', K = k * amp, L = (key, v) => { p[key] = lerp(p[key], v, k); };
    if (style === 1) {
      p.y += 0.45 * j * k - 0.3 * K; p.lean -= 0.2 * K + 0.1 * j; p.bend -= 0.08 * K; p.headP -= 0.22 * K + 0.1 * j; p.lLk += 0.2 * k; p.lRk += 0.25 * k;
      L(A + 'p', 1.3 + 0.2 * j); L(A + 'a', 0.95); L(A + 'e', 0.55); L(A + 't', -0.55); L(O + 'p', 1.0 + 0.15 * j); L(O + 'a', 0.65); L(O + 'e', 0.75); L(O + 't', -0.3);
    } else if (style === 2) {
      p.y -= 0.9 * K - 0.3 * j * k; p.bend += 0.2 * K; p.lean += 0.04 * k; p.headP += 0.1 * K; p.lLk += 0.35 * k; p.lRk += 0.35 * k; p.lLp += 0.18 * k; p.lRp += 0.18 * k;
      L(A + 'p', 1.05 + 0.1 * j); L(A + 'e', 2.1); L(A + 'a', 0.3); L(A + 't', 0.2); L(O + 'p', 0.85); L(O + 'e', 1.7); L(O + 'a', 0.25);
    } else {
      p.y += 0.6 * j * k - 0.25 * K; p.lean -= 0.1 * K + 0.07 * j; p.bend += 0.1 * K - 0.1 * j; p.headP -= 0.1 * j; p.lLk += 0.15 * k; p.lRk += 0.2 * k;
      L(A + 'p', 0.75 + 0.2 * j); L(A + 'e', 1.9); L(A + 'a', 0.45 + 0.1 * j); L(A + 't', 0.1);
    }
    p[s < 0 ? 'gripR' : 'gripL'] = lerp(p[s < 0 ? 'gripR' : 'gripL'], 0.0, k);
    p.eye = lerp(p.eye, 1.6, k); p.brow = lerp(p.brow, -0.8, k);
    return p;
  },
  // DOWN TO THE FLOOR: knees and hips (not the back alone): s 0..1 how deep (1 = a deep squat, the hips back over the heels),
  // f = how far the trunk tips forward over the knees (0..1), split = one foot forward (+1 left / -1 right)
  squat(p, s = 1, f = 0.5, split = 1) {
    if (s <= 0) return p;
    const F = split > 0 ? 'lL' : 'lR', B = split > 0 ? 'lR' : 'lL', ln = 0.35 * s + 0.35 * f;
    p.y -= 5.0 * s; p.lean += ln; p.bend += 0.45 * f * s;
    p[F + 'p'] += 1.15 * s + ln * 0.6; p[F + 'k'] += 1.75 * s; p[F + 'a'] += 0.55 * s;
    p[B + 'p'] += 0.75 * s + ln * 0.6; p[B + 'k'] += 1.6 * s; p[B + 'a'] += 0.75 * s;
    p.lLs += 0.12 * s; p.lRs += 0.12 * s; p.headP -= 0.32 * f * s; p.lookY -= 0.25 * s;
    return p;
  },
  // A FULL-LENGTH DIVE onto the belly: arms out past the head, the body long, the legs trailing (the scene tips the whole man
  // and carries him); flat = he is down (the legs splay a little, the face up off the floor, shouting)
  dive(p, k = 1, flat = 0) {
    if (k <= 0) return p;
    for (const [key, v] of [['aLp', 2.95], ['aRp', 2.7], ['aLe', 0.15], ['aRe', 0.3], ['aLa', 0.22 + 0.15 * flat], ['aRa', 0.3 + 0.15 * flat], ['lLp', -0.12], ['lRp', -0.05], ['lLk', 0.35 - 0.2 * flat], ['lRk', 0.55 - 0.3 * flat], ['lLs', 0.12 * flat], ['lRs', 0.14 * flat], ['lLa', -0.6 * flat], ['lRa', -0.6 * flat], ['lean', 0], ['bend', -0.1 - 0.15 * flat], ['twist', 0], ['turn', 0], ['tilt', 0], ['side', 0]]) p[key] = lerp(p[key], v, k);
    p.headP = lerp(p.headP, -0.55 - 0.25 * flat, k); p.y = lerp(p.y, 0, k); p.gripL = p.gripR = lerp(p.gripL, 0.05, k);
    p.mouth = lerp(p.mouth, 1.0, k); p.eye = lerp(p.eye, 1.4, k); p.brow = lerp(p.brow, 1, k);
    return p;
  },
};
