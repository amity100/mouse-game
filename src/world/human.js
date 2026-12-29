// The people of the restaurant. Each one = a body and a head from public/cast.pack (tools/people) on one skeleton, drawn as ONE skinned mesh of flat
// facets plus one small mesh for the two eyes, in three levels of detail that choose themselves by how large the person stands in the picture.
// Poses are plain numbers applied to the bones; arms and legs can also be driven by two-bone IK so that a hand lands exactly where the script needs it;
// the face is alive: named expressions that blend (feel), single muscles (face), speech, blinking, small darts of the eyes.
import * as THREE from 'three';
import { makeFacetMaterial } from '../engine/charmat.js';
import { makeEyeMaterial, eyePair, aimEyes } from '../engine/eyes.js';
import { assemble, forget, legsOf, lit, pose as poseHead, SHAPES } from '../engine/people.js';
import { MIRROR_LAYER } from '../look/floor.js';
import { place } from '../engine/gfx.js';
import { once, shadeOf, SHADE } from '../engine/flat.js';
import { Spring, clamp, lerp, smooth, noise1 } from '../engine/util.js';

const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3();
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _m1 = new THREE.Matrix4();
const DOWN = new THREE.Vector3(0, -1, 0);

export const H_KEYS = [
  'y', 'lean', 'turn', 'tilt', 'bend', 'twist', 'side', 'headP', 'headY', 'headR',
  'aLp', 'aLa', 'aLt', 'aLe', 'aRp', 'aRa', 'aRt', 'aRe', 'lLp', 'lLs', 'lLk', 'lLa', 'lRp', 'lRs', 'lRk', 'lRa',
  'mouth', 'brow', 'eye', 'lookX', 'lookY', 'gripL', 'gripR',
];
export function hPose(o = {}) { const p = {}; for (const k of H_KEYS) p[k] = 0; p.eye = 1; return Object.assign(p, o); }
export function hMix(out, a, b, t) { for (const k of H_KEYS) out[k] = a[k] + (b[k] - a[k]) * t; return out; }
export function hCopy(a, b) { for (const k of H_KEYS) a[k] = b[k]; return a; }

// ------------------------------------------------------------------ the face
const NS = SHAPES.length, IX = Object.fromEntries(SHAPES.map((n, i) => [n, i]));
/** the named expressions: weights of the head's shapes (…L / …R: one side only) */
export const EXPRESSIONS = {
  calm: {},
  smile: { smile: 0.75, squint: 0.12 },
  delight: { smile: 1.1, open: 0.32, upper: 0.2, browUp: 0.7, wide: 0.25 },
  laugh: { smile: 1, open: 0.66, upper: 0.35, squint: 0.4, browUp: 0.4 },
  talk: { browUp: 0.12 },
  surprise: { open: 0.62, oo: 0.55, browUp: 1, wide: 1 },
  fear: { open: 0.42, ee: 0.6, frown: 0.45, lower: 0.35, browSad: 1, browUp: 0.35, wide: 1 },
  rage: { open: 0.8, ee: 0.5, lower: 0.45, upper: 0.55, sneer: 0.9, browDown: 1.1, wide: 0.25 },
  anger: { press: 0.7, frown: 0.45, sneer: 0.35, browDown: 1, squint: 0.35 },
  disgust: { sneer: 1, upper: 0.55, frown: 0.6, squint: 0.55, browDown: 0.55, browSadR: 0.3 },
  sad: { frown: 0.8, browSad: 1, half: 0.35 },
  sleepy: { half: 0.72, browUp: 0.25, open: 0.06, frown: 0.1 },
  chew: { press: 0.35, squint: 0.1 },
  sly: { smileL: 0.9, squint: 0.4, browDownR: 0.45, browUpL: 0.5 },
  curious: { browUpL: 0.95, browUpR: 0.35, oo: 0.25, wide: 0.15 },
  scream: { open: 1.05, ee: 0.35, lower: 0.45, upper: 0.4, browUp: 0.7, browSad: 0.5, wide: 1.1 },
  puff: { puff: 1, press: 0.5, browDown: 0.2 },
};
const PHON = [{ open: 0.42 }, { open: 0.2, ee: 0.5 }, { open: 0.24, oo: 0.75 }, { press: 0.5 }, { open: 0.55, upper: 0.15 }, { open: 0.12, lower: 0.4, ee: 0.2 }, { oo: 0.45, open: 0.08 }];
function addShapes(w, o, k) {
  for (const n in o) {
    const x = o[n] * k; let i = IX[n];
    if (i !== undefined) { w[i] += x; w[i + NS] += x; continue; }
    i = IX[n.slice(0, -1)]; if (i !== undefined) w[n.endsWith('L') ? i : i + NS] += x;
  }
}

// ------------------------------------------------------------------ levels of detail
/** how large somebody has to stand in the picture for the next finer model: distance x tan(half the lens). k: a slow phone may turn it down; most, some: so many fine and middle
 *  models at once (more: only the nearer ones; few people in the picture: from further away); cut: the lens has just jumped */
export const LENS = { x: 0, y: 6, z: 0, tan: 0.6, hi: 15, mid: 42, k: 1, most: 5, some: 9, tight: 1, wide: 1.5, count: 0, mids: 0, cut: true, frame: 0, building: -1, any: false };
if (typeof window !== 'undefined') window.__LENS = LENS;
/** Everybody picks a model once the lens of THIS picture is known: scene.onBeforeRender runs after the bones have moved and before anything is sorted. (So the first
 *  picture after a cut already shows the right one, in the floor's mirror too.) */
const WAIT = new Set();
function watch(scene) {
  if (scene.userData.people) return; scene.userData.people = true; const was = scene.onBeforeRender;
  scene.onBeforeRender = function (renderer, sc, camera, target) {
    was.call(this, renderer, sc, camera, target); const main = (camera.layers.mask & 1) > 0;
    if (camera.isPerspectiveCamera) { const e = camera.matrixWorld.elements; LENS.cut = Math.hypot(e[12] - LENS.x, Math.abs(e[13]) - LENS.y, e[14] - LENS.z) > 12 || !LENS.any; LENS.x = e[12]; LENS.y = Math.abs(e[13]); LENS.z = e[14]; LENS.tan = 1 / camera.projectionMatrix.elements[5]; LENS.any = true; if (main) { LENS.frame++; LENS.tight = clamp(LENS.tight * (LENS.count > LENS.most ? 0.96 : 1.01), 0.35, 1); LENS.count = 0; LENS.wide = clamp(LENS.wide * (LENS.mids > LENS.some ? 0.96 : 1.01), 1, 1.5); LENS.mids = 0; } }
    for (const h of WAIT) h._pick(main); if (main) WAIT.clear();
  };
}
const EMPTY = new THREE.BufferGeometry(); EMPTY.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); EMPTY.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(12), 4)); EMPTY.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(12), 4, true));
const ONLY_VIEW = 1, ONLY_MIRROR = 1 << MIRROR_LAYER;

const MATS = {}; /** the material of all people (one for all, so that they are drawn in one go); k: how much of the floor's light the skin takes; star: his own lamp, 0..1 */ function material(k = 1, star = 0) { return MATS[k + '|' + star] ||= makeFacetMaterial({ person: true, gloss: 0.35, side: THREE.DoubleSide, bounce: k, star }); }
const Z1 = new THREE.Vector3(0, 0, 1);
const HEAD_Y = 1.8, HAND_SCALE = 0.78, PALM = [0, -1.6, 0.5];
// the middle of a closed fist, where a handle lies (in the hand bone's frame, for a hand whose middle finger begins at 2.07), and how much a handle slants across the palm: at the little finger it is nearer the wrist
const FIST = [0, -1.46, 0.675], SLANT = 0.145;
const FAN = [0.165, 0.03, -0.115, -0.275], CURL = new Float32Array(8);
/** bends the fingers of one hand. c: [knuckles, middle joints, thumb in, thumb out to the side, thumb tip, index knuckle, index middle, spread 0..1], radians.
 *  No two fingers do the same: half closed, the ring finger and the little one are ahead of the others, and the last joints follow the middle ones (tools/people/hands.py: curl) */
export function curl(f, c) {
  const L = f.last; let d = 0; for (let k = 0; k < 8; k++) d = Math.max(d, Math.abs(c[k] - L[k])); if (d < 2e-4) return; for (let k = 0; k < 8; k++) L[k] = c[k];
  const x = f.side, k = c[0], m = c[1], sp = c[7], e = clamp(1 - Math.abs(k - 0.45) / 0.6), put = (b, u, v, w) => { if (b) { b.rotation.set(u, v, w); b.updateMatrix(); } }, B = f.bones;
  put(B[0][0], -c[2], -x * (0.55 + 0.5 * clamp(c[2] - 0.2, 0, 0.8)), x * c[3]); put(B[0][1], -(0.12 + 0.55 * c[4]), 0, 0); put(B[0][2], -(0.05 + 0.85 * c[4]), 0, 0);
  for (let i = 0; i < 4; i++) {
    const a = i === 0 ? c[5] : i === 1 ? k : i === 2 ? k + 0.07 * e + 0.02 : k + 0.16 * e + 0.05, b = i === 0 ? c[6] : i === 1 ? m : i === 2 ? m + 0.06 * e : m * 0.94 + 0.08 * e, q = B[i + 1];
    put(q[0], -a, 0, x * FAN[i] * sp); put(q[1], -b, 0, 0); put(q[2], -(0.64 * b + 0.04 * clamp(b * 10)), 0, 0);
  }
}
/** three.js works out a bone's three angles anew at every touch of its quaternion (forty times a person and picture): here only when somebody asks for them */
function lazy(b) { const r = b.rotation, q = b.quaternion; let old = false; q._onChange(() => { old = true; }); Object.defineProperty(b, 'rotation', { configurable: true, enumerable: true, get() { if (old) { old = false; r.setFromQuaternion(q, undefined, false); } return r; } }); }
function half(h, joint) { h.quaternion.copy(h.userData.rest).slerp(joint.quaternion, 0.5); }      // helper bones turn half as far as their joint

// the old wardrobe's names, for the scenes that dress somebody themselves
const ALIAS = { jacket: ['jacket', 'lapel', 'shirt', 'collar', 'cuff', 'cardigan'], trim: ['vest', 'bow', 'tie'], apron: ['apron', 'string'], hat: ['cap', 'hat', 'band'], hair: ['hair', 'hair2', 'beard', 'brow'], dress: ['dress', 'ruffle'], skirt: ['skirt'], leg: ['stocking'], shoe: ['shoe', 'clog'] };
// parts by names that are not in the pack (yet)
const STAND_IN = { 'body.cookSlim': 'body.cookB', 'body.cookStout': 'body.cookA', 'body.suit': 'body.gent', 'body.cookD': 'body.rosa' };
function find(models, kind, name) {
  for (const n of [`${kind}.${name}`, STAND_IN[`${kind}.${name}`], `${kind}.waiter`]) if (n && models.has(n) && models.get(n).part) return models.get(n);
  throw new Error('no ' + kind + ' for ' + name);
}
// 'a suit' with the head of a cook, 'the lady' in another dress: other guests of the hall, so that nobody dines in a cook's cap and not every woman is the same one (the colour of her dress says who she is)
const GUEST = { cookB: 'youth', cookC: 'manHat' }, LADIES = ['lady', 'waitress', 'ladyHat'];
function guest(o) {
  if (o.body === 'suit' && GUEST[o.head]) o.head = GUEST[o.head]; if (o.body !== 'lady' || typeof o.palette.dress !== 'number') return o;
  if (o.head === 'lady') o.head = LADIES[(Math.imul(o.palette.dress, 305) >>> 2) % 3];
  o.palette = { ...o.palette }; for (const k of ['dress', 'skirt', 'petal']) if (typeof o.palette[k] === 'number') o.palette[k] = deep(o.palette[k]); return o;
}
/** the candles take the blue out of a light green or turquoise and leave neon: the same gown in a deep petrol green */
function deep(c) { const r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255, k = 104 / g; return g < 120 || g < b * 0.95 || r > g * 0.6 ? c : Math.round(r * k + 5) << 16 | Math.round(98) << 8 | Math.round(Math.max(b * k, 108)); }
let SEED = 1;

/**
 * o: { body, head (names in the pack), scale, skin, iris (colours), palette: { material: colour | { color, rough, metal } }, hide: [materials left out],
 *      headScale, handScale, cloth: false (no apron), bounce: how much of the floor's light her skin takes (a baby's face has no hard shadows) }
 */
/** everybody there is (who wants to know where the faces are: src/game/game.js) */
export const HUMANS = [];
const BODY = new THREE.Sphere(new THREE.Vector3(0, 15, 0), 27), NOBODY = new THREE.Sphere(new THREE.Vector3(0, -1e6, 0), 0);      // (the room a body takes, however it bends and reaches. three would measure it point by point)
/** how far a body reaches round each of its joints (the head with its hat, the skirt about the knees); whoever is wholly outside a picture is not drawn there (engine/flat.js). tools/lab/w/culled.cjs goes through the game and looks whether anybody is missing */
const REACH = [['head', 6, 1.5], ['head', 6, 8], ['chest', 5.5, 0], ['hips', 5.5, 0], ['elL', 3.6, 0], ['elR', 3.6, 0], ['handL', 5.2, 0], ['handR', 5.2, 0], ['kneeL', 5, 0], ['kneeR', 5, 0], ['ankleL', 4.6, 0], ['ankleR', 4.6, 0]];      // (joint, how far round it, from how high above it)
export class Human {
  constructor(models, o = {}) {
    this.turn = HUMANS.push(this);
    const opt = this.opt = guest(Object.assign({ body: 'waiter', head: o.body || 'waiter', palette: {}, headScale: 1, handScale: HAND_SCALE }, o));
    const head = this.headPart = find(models, 'head', opt.head), on = opt.body === opt.head && head.meta.on, body = this.bodyPart = find(models, 'body', on || opt.body); opt.scale ??= body.meta.scale ?? 1;      // (some share a body: the head knows whose, and which colours are worn on it)
    const root = this.root = new THREE.Group(); root.scale.setScalar(opt.scale);
    const skinGroup = this.skin = new THREE.Group(); root.add(skinGroup);      // every skinned mesh lives here so the whole person can be culled in one go
    this.faceted = true; this.seed = o.seed ?? SEED++; const rnd = (k) => { const x = Math.sin(this.seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

    // ---- colours
    const pal = this.palette = {}; for (const [k, v] of Object.entries(on ? head.meta.pal : {})) pal[k] = parseInt(v, 16); const own = { ...pal };
    for (const [k, v] of Object.entries(opt.palette)) for (const n of ALIAS[k] || [k]) if (pal[n] === undefined || pal[n] === own[n] || n === k) pal[n] = v;
    if (typeof opt.palette.jacket === 'number' && opt.palette.lapel === undefined) pal.lapel = new THREE.Color(lit(opt.palette.jacket)).multiplyScalar(1.45).getHex();      // (the lapels a shade lighter)
    if (opt.skin !== undefined) { pal.skin = opt.skin; pal.lip ??= new THREE.Color(opt.skin).lerp(new THREE.Color(0xa83e3c), 0.42).getHex(); } else opt.skin = parseInt((head.mats.find((m) => m[0] === 'skin') || [0, 'deb296'])[1], 16);
    this.hide = new Set([...(opt.hide || []), ...((on && head.meta.off) || []), ...(opt.cloth === false ? ['apron', 'string'] : [])]);

    // ---- the skeleton. Bound with the arms out (the clothes are cut in that pose); at rest every limb hangs straight down
    const B = this.B = {}, list = [], index = {}, hk = HAND_SCALE;
    for (const [name, parent, pos, rot] of body.bones) {
      const b = new THREE.Bone(), inHand = parent && (/^hand/.test(parent) || B[parent].userData.paw); b.name = name; if (inHand) b.userData.paw = true; b.position.fromArray(name === 'hairB' && head.meta.hair ? head.meta.hair : pos); if (inHand) b.position.multiplyScalar(1 / hk);
      b.rotation.set(rot[0], rot[1], rot[2]); if (/^hand/.test(name)) b.scale.setScalar(hk); b.userData.restPos = b.position.clone(); b.userData.rest = new THREE.Quaternion(); index[name] = list.length; list.push(b); B[name] = b; if (parent) B[parent].add(b);
    }
    B.hips.updateMatrixWorld(true); const inverses = list.map((b) => b.matrixWorld.clone().invert()); this.headAt = new THREE.Vector3().setFromMatrixPosition(B.head.matrixWorld).toArray(); this.index = index;
    for (const b of list) { b.rotation.set(0, 0, 0); if (b.userData.paw) { b.matrixAutoUpdate = false; b.rotation.order = /^t/.test(b.name) ? 'ZXY' : 'ZYX'; b.updateMatrix(); } }
    for (const b of list) lazy(b);
    root.add(B.hips); const skeleton = this.skeleton = new THREE.Skeleton(list, inverses);
    // (what hangs over the legs lies on them: the joints, and how thick the legs are, at the end of the bones' texture - charmat.js OVER_LEGS)
    { const { r } = legsOf(body), J = [B.hipL, B.kneeL, B.ankleL, B.hipR, B.kneeR, B.ankleR], up = skeleton.update; if (list.length * 4 + 8 > (Math.max(4, Math.ceil(Math.sqrt(list.length * 4) / 4) * 4)) ** 2) throw new Error('no room behind the bones');
      skeleton.computeBoneTexture(); skeleton.update = function () { up.call(this); const m = this.boneMatrices, o = m.length - 32; for (let i = 0; i < 7; i++) { const e = J[i]?.matrixWorld.elements; if (e) { m[o + i * 4] = e[12]; m[o + i * 4 + 1] = e[13]; m[o + i * 4 + 2] = e[14]; } m[o + i * 4 + 3] = r[i]; } }; once(skeleton); }
    this.HIP = body.bones[0][2][1]; this.UP = Math.abs(B.elL.position.y); this.FORE = Math.abs(B.handL.position.y);
    if (opt.headScale !== 1) B.head.scale.setScalar(opt.headScale); B.handL.scale.setScalar(opt.handScale); B.handR.scale.setScalar(opt.handScale);
    this.fingers = ['L', 'R'].map((S) => ({ side: S === 'L' ? 1 : -1, bones: ['t', 'i', 'm', 'r', 'p'].map((f) => [1, 2, 3].map((k) => B[f + k + S])), last: new Float32Array(8).fill(9) }));
    { const k = Math.abs(B.m1L.position.y) / 2.07; this.fist = FIST.map((x) => x * k); }
    for (const S of 'LR') { const c = new THREE.Object3D(); c.userData.restPos = B['apron' + S].position.clone(); c.userData.rest = new THREE.Quaternion(); (this.ap = this.ap || []).push([B['apron' + S], B['apronK' + S]]); B['apron' + S] = c; }      // (whoever moves the apron says how far it swings; how it lies on the thigh is worked out in _follow)
    { const P = (n) => B[n].userData.restPos || B[n].position, A = this.ap[0][0].userData.restPos, len = -this.ap[0][1].userData.restPos.y, L = Math.abs(P('kneeL').y), hd = -P('hipL').y; if (len < L + hd + A.y - 0.2) this.drape = { L, h: A.y + hd, w: A.z + 0.45, x: Math.abs(P('hipL').x), r: 0.37 * L, len }; }      // (an apron hinged at its string: _follow)

    // ---- one mesh per level, filled when it is first wanted
    this.levels = [0, 1, 2].map((k) => { const m = new THREE.SkinnedMesh(EMPTY, material(opt.bounce, opt.star)); m.name = 'person' + k; m.bind(skeleton, new THREE.Matrix4()); m.frustumCulled = true; m.userData.body = this; this.away = false; Object.defineProperty(m, 'boundingSphere', { configurable: true, get: () => (this.away && !SHADE.on ? NOBODY : BODY), set() {} });      // (out of the picture he still throws his shadow into it)
      m.castShadow = m.receiveShadow = true; m.visible = false; m.userData.level = k; skinGroup.add(m); return { mesh: m, head: null, w: null }; });
    const self = this; this.meshes = { get hi() { return [(self.levels[0].head ? self.levels[0] : self._build(1)).mesh]; }, get lo() { return [self._build(2).mesh]; } };
    this.levels.forEach((l, k) => { if (k < 2) shadeOf(l.mesh, () => { const n = self.levels[k + 1]; return n.head ? n.mesh.geometry : null; }); });
    this.bodyMeshes = this.levels.map((l) => l.mesh); this.shadows = true; this.force = null; this.lod = false; this.now = -1;

    // ---- the eyes: glossy caps; the shader paints iris and pupil where the person is looking
    const ex = head.meta, ir = ex.iris || {}, iris = opt.iris ?? ir.iris ?? 0x4a2d16; this.eyeMat = makeEyeMaterial({ pair: true, iris, iris2: new THREE.Color(iris).lerp(new THREE.Color(0xb8763c), 0.16).getHex(), irisR: opt.irisR ?? ir.irisR ?? 0.6, pupil: ir.pupil ?? 0.46, sclera: ir.sclera ?? 0xf4eee6, veins: 0.1, env: 0.2, catchSize: 2.4, catchGain: 0.42 });
    this.eyeMesh = new THREE.Mesh(eyePair(ex.eyes), this.eyeMat); this.eyeMesh.castShadow = false; this.eyeMesh.name = 'eyes'; this.eyeMesh.userData.gaze = true; B.head.add(this.eyeMesh); this.eyes = [{ mat: this.eyeMat, s: 1 }, { mat: this.eyeMat, s: -1 }];

    // ---- compatibility handles used by the actors
    this.j = {
      hips: B.hips, spine: B.spine, chest: B.chest, head: B.head,
      arms: [{ sh: B.shL, el: B.elL, hand: B.handL, s: 1 }, { sh: B.shR, el: B.elR, hand: B.handR, s: -1 }],
      legs: [{ hip: B.hipL, knee: B.kneeL, ankle: B.ankleL, s: 1 }, { hip: B.hipR, knee: B.kneeR, ankle: B.ankleR, s: -1 }],
    };
    for (const a of this.j.arms) a.sh.rotation.order = 'YZX';
    for (const l of this.j.legs) l.hip.rotation.order = 'YZX';
    this.pose = hPose(); this.ikOn = [false, false]; this.blinkT = 1 + rnd(1) * 3; this.blink = 0;
    this.dartT = 0.5; this.dart = new THREE.Vector2(); this.dartTo = new THREE.Vector2();
    /** hands beyond the grip numbers, [left, right]: grip, index, thumb (null: as the pose says), spread 0..1, turn (forearm, null: by itself), wrist */
    this.hand = [0, 1].map(() => ({ grip: null, index: null, thumb: null, spread: 0, turn: null, wrist: 0 }));
    // ---- the face
    /** single muscles on top of everything else, by name (SHAPES, …L / …R for one side): human.face.smile = 0.5 */
    this.face = {}; this.moods = []; this.w = new Float32Array(NS * 2); this.t = rnd(2) * 50; this.talk = 0; this.talkT = 0; this.phon = PHON[0]; this.phonW = new Float32Array(NS * 2); this.mien = head.meta.mien || {}; this.quirk = { browUpL: 0.16 * rnd(3), browDownR: 0.1 * rnd(4), smileL: 0.1 * rnd(5), smileR: 0.07 * rnd(6) };
    // things that trail behind the acting: the belly, each half of the apron
    this.bellySp = new Spring(70, 7, 0); this.apronSp = [new Spring(55, 7, 0), new Spring(55, 7, 0)]; this.lastY = 0;
    const um = root.updateMatrixWorld; root.updateMatrixWorld = (f, shown) => { this._follow(); this._level(); if (shown) place(root, false); else um.call(root, f); };      // (the small bones follow whoever drives the big ones: poses, IK or recorded motion)
    if (o.close) this._build(0); this._build(1); this.apply(0);      // (close: somebody a scene cuts to nose to nose)
  }

  // ------------------------------------------------------------------ levels of detail
  /** all his models at once (while the game loads: src/engine/warm.js), so that nobody is put together in the middle of a run */
  prepare(fine = true) { if (fine) this._build(0); this._build(1); this._build(2); }
  /** ...and once the graphics chip has them, only what his face still moves is kept (where the points of the two finer models lie) */
  lighten(needed) { this.levels.forEach((L, k) => { if (!L.head) return; const A = L.mesh.geometry.attributes; for (const n in A) if ((n !== 'position' || k === 2) && A[n].array && !needed.has(A[n])) A[n].array = null; }); forget(); }
  _build(k) {
    const L = this.levels[k]; if (L.head) return L; const r = assemble(this.bodyPart, this.headPart, k, this.index, this.headAt, this.palette, { own: k < 2, hide: this.hide }); L.mesh.geometry = r.geometry; L.head = r.head; L.parts = r.parts; L.w = new Float32Array(NS * 2).fill(-9); if (k < 2) this._morph(L); return L;
  }
  /** (near: how much further away than the others he keeps the finer models - somebody the picture is about) */
  /** true: far away (never the finest model); false: as near as it looks; 'hi' | 'mid' | 'lo': this one, always */
  setLod(lo) { if (typeof lo === 'string') this.force = { hi: 0, mid: 1, lo: 2 }[lo] ?? null; else { this.lod = !!lo; if (lo && !LENS.any) this._build(2); } }
  setShadows(on) { if (on === this.shadows) return; this.shadows = on; for (const l of this.levels) l.mesh.castShadow = on; }
  _level() {
    let t = this.root; while (t.parent) t = t.parent; if (t.isScene) { watch(t); WAIT.add(this); if (this.now >= 0) return; } this._pick(false);
  }
  /** is all of him on the far side of one edge of the picture? P: its planes (nx, ny, nz, d, ...), inwards; floor: seen in a mirror lying at that height */
  outside(P, floor) {
    const J = this._reach11 ||= REACH.map(([n, r, up]) => [this.B[n].matrixWorld.elements, r, up]), k = this.opt.scale * 1.05;
    for (let p = 0; p < P.length; p += 4) { let all = true; for (let i = 0; i < J.length && all; i++) { const e = J[i][0], u = J[i][2], h = e[13] + e[5] * u, y = floor === undefined ? h : 2 * floor - h; if (P[p] * (e[12] + e[4] * u) + P[p + 1] * y + P[p + 2] * (e[14] + e[6] * u) + P[p + 3] > -J[i][1] * k) all = false; } if (all) return true; }
    return false;
  }
  _pick(main) {
    let k = this.force; const e = this.root.matrixWorld.elements, s = this.opt.scale, show = this.skin.visible;
    if (k === null) {
      const dx = e[12] - LENS.x, dz = e[14] - LENS.z, dy = Math.max(0, LENS.y - e[13] - 24 * s, e[13] - LENS.y), size = Math.sqrt(dx * dx + dy * dy + dz * dz) * LENS.tan / LENS.k / (this.near || 1), h0 = LENS.hi * LENS.tight * (this.now === 0 ? 1.1 : 1), m0 = LENS.mid * LENS.wide * (this.now === 1 || this.now === 0 ? 1.08 : 1);
      k = LENS.any === false ? 1 : size < h0 && !this.lod ? 0 : size < m0 ? 1 : 2;
      if (!this.levels[0].head && !this.lod && size < h0 * 1.6 && (LENS.all || LENS.building !== LENS.frame || (LENS.cut && size < h0))) { LENS.building = LENS.frame; this._build(0); }      // (built a little ahead, one a frame: nobody notices)
      if (k === 0 && !this.levels[0].head) k = 1; if (show && main) { if (k === 0) LENS.count++; if (k < 2) LENS.mids++; }
    }
    this._build(k); const mk = Math.min(2, k + 1); if (k !== this.now) { this.now = k; this._build(mk); } if (show) for (let i = k; i <= mk && i < 2; i++) this._morph(this.levels[i], i !== k);
    // the floor's mirror gets the next coarser model
    for (let i = 0; i < 3; i++) { const m = this.levels[i].mesh, on = i === k || i === mk; if (on && !m.visible) { m.updateMatrix(); m.matrixWorld.multiplyMatrices(m.parent.matrixWorld, m.matrix); m.bindMatrixInverse.copy(m.matrixWorld).invert(); } m.visible = on; m.layers.mask = i === k ? (k === mk ? ONLY_VIEW | ONLY_MIRROR : ONLY_VIEW) : ONLY_MIRROR; m.castShadow = this.shadows && i === k; }
    // (places are worked out before the models are picked, and only for what is seen then: eyes that open in this very picture are put into the head here, and above a model that takes over from another was put where he stands NOW - else he was gone for one picture)
    { const E = this.eyeMesh, on = show && k < 2; if (on && !E.visible) { E.updateMatrix(); E.matrixWorld.multiplyMatrices(E.parent.matrixWorld, E.matrix); } E.visible = on; } this.eyeMesh.layers.mask = ONLY_VIEW | (k === 0 ? ONLY_MIRROR : 0);
  }

  /** attach a prop to a hand; pos/rot are in the hand's own space (palm faces +z, fingers point -y) */
  hold(side, obj, pos = [0, -1.9, 0.8], rot = [0, 0, 0]) {
    const a = this.j.arms[side > 0 ? 0 : 1];
    // the hand bone is scaled: keep the prop its own size, and its grip point in the middle of the (smaller) palm
    const hs = this.opt.handScale || 1;
    // (pos: from the middle of the palm; what lies across it - a handle - lies in the crook of the fingers, slanting as it does in a fist)
    const F = this.fist, sl = Math.abs(pos[0]) > 0.7 ? -side * SLANT : 0, c = Math.cos(sl), s = Math.sin(sl), dx = (pos[0] - PALM[0]) / hs, dy = (pos[1] - PALM[1]) / hs;
    const g = new THREE.Group(); g.position.set(F[0] + dx * c - dy * s, F[1] + dx * s + dy * c, F[2] + (pos[2] - PALM[2]) / hs); g.rotation.set(rot[0], rot[1], rot[2]); if (sl) g.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(Z1, sl)); g.scale.setScalar(1 / hs);
    g.add(obj); a.hand.add(g); this.pose[side > 0 ? 'gripL' : 'gripR'] = 1; this.gripHold = this.gripHold || {}; this.gripHold[side > 0 ? 'gripL' : 'gripR'] = 1; return g;
  }

  apply(dt = 0.016) {
    const p = this.pose, j = this.j, B = this.B; this.t += dt;
    j.hips.position.y = this.HIP + p.y;
    j.hips.rotation.set(p.lean, p.turn, p.tilt, 'YXZ');
    B.spine.rotation.set(p.bend * 0.5, p.twist * 0.45, p.side * 0.5, 'YXZ');
    B.chest.rotation.set(p.bend * 0.5, p.twist * 0.55, p.side * 0.5, 'YXZ');
    B.neck.rotation.set(p.headP * 0.35, p.headY * 0.4, p.headR * 0.4, 'YXZ');
    B.head.rotation.set(p.headP * 0.65, p.headY * 0.6, p.headR * 0.6, 'YXZ');
    for (const a of j.arms) {
      const L = a.s > 0, i = L ? 0 : 1, pitch = L ? p.aLp : p.aRp, bent = L ? p.aLe : p.aRe;
      if (!this.ikOn[i]) { a.sh.rotation.set(-pitch, L ? p.aLt : p.aRt, a.s * (L ? p.aLa : p.aRa)); a.el.rotation.set(-bent, 0, 0); }
      this.finishArm(i);
      const H = this.hand[i], held = this.gripHold ? this.gripHold[L ? 'gripL' : 'gripR'] || 0 : 0, grip = H.grip ?? Math.max(L ? p.gripL : p.gripR, held);
      this.fingersTo(i, grip, H.index ?? grip, H.thumb ?? grip, H.spread, held || this.ikOn[i] ? 0 : clamp(1.5 - Math.abs(pitch)));
      // a hand that hangs idle turns its palm to the thigh; an arm that holds something or reaches keeps it as the scene has it
      const idle = held || this.ikOn[i] ? 0 : (0.75 + 0.45 * clamp(1.4 - Math.abs(pitch) * 1.3) * clamp(1.7 - bent * 1.1)) * (1 - 0.35 * grip), turn = H.turn === null ? idle : lerp(idle, H.turn, H.k ?? 1);
      a.hand.rotation.set(-H.wrist, -a.s * turn, 0, 'YXZ'); (a.hand.userData.easy ||= new THREE.Quaternion()).copy(a.hand.quaternion);
    }
    for (const l of j.legs) {
      const L = l.s > 0, S = L ? 'L' : 'R', i = L ? 0 : 1, pitch = L ? p.lLp : p.lRp;
      l.hip.rotation.set(-pitch, 0, l.s * (L ? p.lLs : p.lRs));
      l.knee.rotation.x = L ? p.lLk : p.lRk; l.ankle.rotation.x = -(L ? p.lLa : p.lRa);
      // the apron is pushed forward by the thigh and swings on after it
      const sp = this.apronSp[i]; sp.target = Math.max(0, pitch) * 0.62 + Math.min(0, pitch) * 0.12; sp.step(Math.min(dt, 0.05));
      B['apron' + S].rotation.x = -clamp(sp.x, -0.3, 1.5);
      // up on the ball of the foot: the toes stay on the floor
      const lift = p.lean - pitch + (L ? p.lLk : p.lRk) - (L ? p.lLa : p.lRa); B['toe' + S].rotation.x = -clamp(lift, 0, 0.8) * 0.8 * (pitch < 0.4 ? 1 : 0);
    }
    // the belly keeps going for a moment when the body stops
    const vy = dt > 1e-4 ? (p.y - this.lastY) / dt : 0; this.lastY = p.y;
    this.bellySp.target = clamp(-vy * 0.02, -0.5, 0.5); this.bellySp.step(Math.min(dt, 0.05));
    B.belly.position.copy(B.belly.userData.restPos); B.belly.position.y += clamp(this.bellySp.x, -0.5, 0.5);
    this._face(dt);
  }
  /** curls the fingers of a hand (0 left, 1 right): others = middle, ring and little finger. All 0 (open) .. 1 (fist); spread 0..1; ease 0..1: how loosely an open hand hangs */
  fingersTo(i, others, index = others, thumb = others, spread = 0, ease = 0) {
    if (ease > 0) { others *= lerp(1, others, 0.6 * ease); index *= lerp(1, index, 0.6 * ease); }          // (a hand that holds nothing is only half as closed as the pose says)
    const e = ease * clamp(1 - others * 1.5) * (1 - spread), ei = ease * clamp(1 - index * 1.5) * (1 - spread), et = ease * clamp(1 - thumb * 1.5) * (1 - spread), C = CURL;
    C[0] = 0.12 + others * 1.25 + 0.2 * e - 0.16 * spread; C[1] = 0.2 + others * 1.5 + 0.36 * e - 0.16 * spread; C[2] = 0.18 + thumb * 0.62 + 0.14 * et - 0.1 * spread; C[3] = 0.62 - thumb * 0.52 + 0.3 * spread - 0.16 * et; C[4] = 0.14 + thumb * 0.72 + 0.16 * et - 0.1 * spread;
    C[5] = 0.08 + index * 1.27 + 0.1 * ei - 0.14 * spread; C[6] = 0.14 + index * 1.56 + 0.26 * ei - 0.12 * spread; C[7] = Math.max(spread, 0.4 * clamp(1 - others * 1.3)); curl(this.fingers[i], C);
  }

  // ------------------------------------------------------------------ the face
  /** the mood of the face: a name of EXPRESSIONS or a blend { smile: 0.5, surprise: 0.4 }; it comes in over `time` seconds and stays. feel() = calm */
  feel(what = 'calm', k = 1, time = 0.22) {
    const want = typeof what === 'string' ? { [what]: k } : what || {};
    for (const m of this.moods) m.to = 0;
    for (const n in want) { let m = this.moods.find((x) => x.name === n); if (!m) this.moods.push(m = { name: n, k: 0, to: 0 }); m.to = want[n]; }
    for (const m of this.moods) m.rate = time > 0 ? Math.max(0.05, Math.abs(m.to - m.k)) / time : 1e9;
    return this;
  }
  _face(dt) {
    const p = this.pose, w = this.w, t = this.t; w.fill(0);
    // the old numbers: mouth 0..1.3, brow (1 angry, -1 frightened), eye (1 open, 0 shut, over 1 wide)
    const m = clamp(p.mouth, 0, 1.3), up = clamp(p.brow, 0, 1.4), dn = clamp(-p.brow, 0, 1.4), wd = clamp((p.eye - 1) / 0.6, 0, 1.2), A = this._add || (this._add = {});
    A.open = m * 0.7; A.ee = 0.5 * m * up; A.upper = 0.12 * m + 0.35 * m * up; A.lower = 0.28 * m * up; A.oo = 0.4 * m * wd * (1 - clamp(up)); A.sneer = up * (0.12 + 0.5 * m); A.browDown = up; A.squint = 0.22 * up * (1 - 0.6 * clamp(wd)); A.browUp = 0.7 * dn + 0.4 * wd * (1 - clamp(up)); A.browSad = 0.4 * dn; A.frown = 0.25 * dn * m + 0.12 * up * (1 - m); A.wide = wd; addShapes(w, A, 1);
    let talk = this.talk, calm = 1, pupil = 1 - 0.3 * wd * dn;
    for (let i = this.moods.length - 1; i >= 0; i--) {
      const q = this.moods[i], d = q.to - q.k; q.k += clamp(d, -q.rate * dt, q.rate * dt); if (q.to === 0 && q.k < 1e-3) { this.moods.splice(i, 1); continue; }
      const k = q.k, n = q.name; addShapes(w, EXPRESSIONS[n] || EXPRESSIONS.calm, k); calm -= n === 'calm' ? 0 : k; if (n === 'fear' || n === 'scream' || n === 'surprise') pupil -= 0.38 * k; else if (n === 'delight') pupil += 0.16 * k;
      if (n === 'talk') talk = Math.max(talk, k); else if (n === 'laugh') { const o = 0.13 * k * Math.sin(t * 31); w[IX.open] += o; w[IX.open + NS] += o; } else if (n === 'scream' || n === 'rage') { const o = 0.05 * k * Math.sin(t * 57); w[IX.open] += o; w[IX.open + NS] += o; }
      else if (n === 'chew') { const c = Math.sin(t * 7.5), o = Math.max(0, c) * 0.16 * k, s = Math.sin(t * 1.9) > 0 ? 0 : NS; w[IX.open] += o; w[IX.open + NS] += o; w[IX.puff + s] += 0.55 * k; }
    }
    if (talk > 0.01) {                                             // speech: from sound to sound, the brows with the stress
      this.talkT -= dt; if (this.talkT < 0) { this.talkT = 0.07 + Math.random() * 0.11; this.phon = Math.random() < 0.12 ? PHON[3] : PHON[(Math.random() * PHON.length) | 0]; this.phonK = 0.6 + Math.random() * 0.6; }
      const f = this.phonW, r = 1 - Math.exp(-dt * 22); for (let i = 0; i < f.length; i++) f[i] -= f[i] * r; addShapes(f, this.phon, r * this.phonK * talk); for (let i = 0; i < f.length; i++) w[i] += f[i]; const s = 0.35 * talk * Math.max(0, noise1(t * 1.7 + this.seed * 9) - 0.45); w[IX.browUp] += s; w[IX.browUp + NS] += s;
    }
    addShapes(w, this.face, 1); calm -= clamp(up + dn + 0.8 * m + 0.5 * wd); if (calm > 0) { addShapes(w, this.quirk, calm); addShapes(w, this.mien, calm); }      // (at rest everybody has a face of their own)

    // lids: blinking, the gaze
    this.blinkT -= dt; if (this.blinkT < 0) { this.blinkT = 1.5 + Math.random() * 4; this.blink = p.eye > 1.25 || w[IX.wide] > 0.6 ? 0 : 1; }
    if (this.blink > 0) this.blink = Math.max(0, this.blink - dt * 7);
    const bk = this.blink, blinkK = bk > 0.62 ? smooth((1 - bk) / 0.38) : smooth(bk / 0.62);
    this.dartT -= dt; if (this.dartT < 0) { this.dartT = 0.3 + Math.random() * 1.2; this.dartTo.set((Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.08); }
    this.dart.lerp(this.dartTo, 1 - Math.exp(-35 * Math.min(dt, 0.05)));
    const lookX = p.lookX + this.dart.x, lookY = p.lookY + this.dart.y, hb = IX.half, bb = IX.blink, wb = IX.wide, qb = IX.squint;
    for (let i = 0; i < 2; i++) {
      const o = i * NS, s = i ? -1 : 1, shut = clamp(Math.max(1 - clamp(p.eye), blinkK, w[bb + o] + w[hb + o] * 0.5) + Math.max(0, -lookY) * 0.16), wide = clamp(w[wb + o] + Math.max(0, lookY) * 0.25, 0, 1.25) * (1 - shut);
      w[hb + o] = shut < 0.5 ? shut * 2 : 2 - shut * 2; w[bb + o] = shut < 0.5 ? 0 : shut * 2 - 1; w[wb + o] = wide; w[qb + o] = clamp(w[qb + o], 0, 1.1) * (1 - shut) * (1 - 0.5 * clamp(wide));
      aimEyes(this.eyeMat, i, lookX * 0.6 - s * 0.1, lookY * 0.5, lerp(0.45 + 0.28 * wide - 0.1 * w[qb + o], -0.35, shut));
    }
    for (let i = 0; i < w.length; i++) w[i] = clamp(w[i], -0.2, 1.25);
    const U = this.eyeMat.userData.uniforms.uPupil, P0 = this.pupil0 ?? (this.pupil0 = U.value); U.value = P0 * clamp(pupil, 0.5, 1.3);
  }
  /** (a face costs as much as the rest of him: small changes wait for every second picture - half the people in this one, the other half in the next - and the face in the floor's mirror hardly ever moves) */
  _morph(L, mirrored = false) { const w = this.w, o = L.w; let d = 0; for (let i = 0; i < w.length; i++) { const x = Math.abs(w[i] - o[i]); if (x > d) d = x; } if (d < (mirrored ? 0.45 : 0.004) || (d < 0.1 && (LENS.frame + this.turn) & 1)) return; o.set(w); poseHead(L.mesh.geometry, L.head, w); }

  // ------------------------------------------------------------------ the small bones
  _follow() {
    const B = this.B; let plumb = 0; if (this.drape) { const g = _v5.set(0, -1, 0).applyQuaternion(_qf.copy(this.root.quaternion).multiply(B.hips.quaternion).invert()); plumb = clamp(Math.atan2(g.z, Math.max(-g.y, 0.25)) * 0.9, 0, 1.0); }
    for (let i = 0; i < 2; i++) {
      const S = i ? 'R' : 'L', s = i ? -1 : 1, a = this.j.arms[i], l = this.j.legs[i]; half(B['shH' + S], a.sh); half(B['elH' + S], a.el); half(B['hipH' + S], l.hip); half(B['kneeH' + S], l.knee);
      // the forearm turns with the hand, more and more towards the wrist
      const q = a.hand.quaternion, mid = -s * 1.35; let tw = 2 * Math.atan2(q.y, q.w); while (tw < mid - Math.PI) tw += Math.PI * 2; while (tw > mid + Math.PI) tw -= Math.PI * 2; B['foA' + S].rotation.y = tw / 3; B['foB' + S].rotation.y = tw * 2 / 3;
      const sd = B['side' + S]; if (sd) { const f = _v5.set(0, -1, 0).applyQuaternion(l.hip.quaternion), back = smooth(-Math.atan2(f.z, Math.max(-f.y, -0.6)) / 0.25); sd.quaternion.identity().slerp(l.hip.quaternion, 1 - 0.7 * back); }      // (the sides of an apron: forward with the thigh, hardly back with it)
      // the apron lies on the thigh when this comes up, and falls again from the knee; how far it swings is up to whoever moves it. It is one cloth: the leg that steps forward takes the other half along
      const e = _v5.set(0, -1, 0).applyQuaternion(this.j.legs[1 - i].hip.quaternion), ahead = Math.atan2(e.z, Math.max(-e.y, -0.6)) * 0.66;
      const d = _v5.set(0, -1, 0).applyQuaternion(l.hip.quaternion), own = Math.atan2(d.z, Math.max(-d.y, -0.6)), th = Math.max(own, Math.min(ahead, 0.62)), base = -clamp(Math.max(0, own) * 0.62 + Math.min(0, own) * 0.12, -0.3, 1.5), swing = clamp(B['apron' + S].rotation.x - base, -0.35, th > 0.15 ? 0.05 : 0.3), [A, K] = this.ap[i];
      const R = this.drape; if (R) {      // it hangs from its string in front: as far out as the knee under it pushes it, never behind the plumb line of someone who leans forward; and from there it falls straight down
        const a = push(R, own, d.x * s), b = push(R, Math.atan2(e.z, Math.max(-e.y, -0.6)), -e.x * s), out = clamp(Math.max(a, b * 0.6, plumb), 0, 1.6); A.rotation.set(-(out + Math.min(0, own) * 0.22) + swing * 0.7, 0, Math.asin(clamp(d.x, -1, 1)) * 0.75); K.rotation.x = (out - plumb) * 0.92 - swing * 0.4; continue;
      }
      const x = Math.max(0, th); A.rotation.set(-(x * (0.88 + 0.12 * smooth((x - 0.2) / 0.5)) + Math.min(0, th) * 0.3) + swing * 0.7, 0, Math.asin(clamp(d.x, -1, 1)) * 0.55); K.rotation.x = x * smooth((x - 0.5) / 0.7) - swing * 0.4;
    }
  }
  /** after a shoulder / elbow has been posed (by angles or by IK): collar bone and the volume-keeping helpers */
  finishArm(i) {
    const a = this.j.arms[i], S = i === 0 ? 'L' : 'R', B = this.B;
    // the collar bone lifts and swings with the upper arm: raise your arm and the whole shoulder goes up
    const d = _v5.set(0, -1, 0).applyQuaternion(a.sh.quaternion);
    const lift = clamp((d.y + 0.35) / 1.35, 0, 1), fwd = clamp(d.z, -1, 1);
    B['clav' + S].rotation.set(0, a.s * fwd * -0.28, a.s * lift * 0.5);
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
  }
  /**
   * The same for a leg: put an ankle at a world position (a boot on a rung, a pipe, a wall). side: +1 left / -1 right. pole: a
   * world-space hint for the knee. toe / up (optional, world directions): where the foot points and what the top of it faces - the
   * sole is the other way. Call after apply(), every frame it is wanted (apply() poses the leg by angles again).
   */
  step(side, target, pole = null, toe = null, up = null, ease = 0) {
    const i = side > 0 ? 0 : 1, l = this.j.legs[i], parent = l.hip.parent; parent.updateWorldMatrix(true, false);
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
    if (toe) {      // the foot: its toes (+z) along toe, its top (+y) as near up as that allows
      l.ankle.parent.updateWorldMatrix(true, false); const z = _v1.copy(toe).normalize(), x = _v2.crossVectors(up || _v3.set(0, 1, 0), z).normalize(), y = _v3.crossVectors(z, x);
      l.ankle.quaternion.setFromRotationMatrix(_m1.makeBasis(x, y, z)).premultiply(l.ankle.parent.getWorldQuaternion(_q1).invert());
    }
  }
  ikOff(side) { const i = side > 0 ? 0 : 1; this.ikOn[i] = false; }
  handPos(side, out = new THREE.Vector3()) { const a = this.j.arms[side > 0 ? 0 : 1]; a.hand.updateWorldMatrix(true, false); return out.set(0, -1.6, 0.3).applyMatrix4(a.hand.matrixWorld); }
  headPos(out = new THREE.Vector3()) { this.j.head.updateWorldMatrix(true, false); return out.set(0, HEAD_Y, 0).applyMatrix4(this.j.head.matrixWorld); }
}

/** how far (an angle at the string) a thigh that has come up by p pushes the front of an apron out. side: how far the knee has swung outwards - there the apron, which goes round the belly, begins further back */
const push = (R, p, side) => { if (p < -0.3) return 0; const x = clamp(R.x + R.L * side, 0, R.w * 0.86); return Math.max(0, Math.atan2(R.L * Math.sin(p) + R.r * Math.cos(p) + 0.6 - Math.sqrt(R.w * R.w - x * x), R.h + R.L * Math.cos(p) - R.r * Math.sin(p))); };
const _qf = new THREE.Quaternion();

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
    p.aRp = lerp(p.aRp, 0.26 + 0.2 * hi + 0.08 * a, k); p.aRa = lerp(p.aRa, 0.46 + 0.06 * b, k); p.aRe = lerp(p.aRe, 1.36 + 0.24 * hi + 0.12 * b + tr, k); p.aRt = lerp(p.aRt, 0.12, k);
    p.aLp = lerp(p.aLp, 0.22 + 0.22 * hi - 0.08 * b, k); p.aLa = lerp(p.aLa, 0.44 - 0.05 * a, k); p.aLe = lerp(p.aLe, 1.44 + 0.2 * hi - 0.1 * a + tr2, k); p.aLt = lerp(p.aLt, -0.12, k);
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
  // ALARMED, ON HIS FEET: he has seen it run and does not know yet where it will go. The weight is on the back foot, hips and chest are off it, the head comes forward to look, and he
  // cannot keep still (t). load: the side that holds something (+1 left, -1 right, 0 neither): that arm keeps it up before his shoulder, on the open palm. style: 0 a hand held out
  // to keep it away, the other clutched to his chest; 1 both hands flung up beside the shoulders; 2 a hand to his head, the other feeling for the chair behind him.
  // hands: human.hand, for the shapes of the hands
  alarmed(p, k = 1, t = 0, style = 0, load = 0, hands = null) {
    if (k <= 0) { if (hands) for (const H of hands) { H.spread = 0; H.turn = null; H.wrist = 0; H.k = 1; } return p; }
    const m = load || (style === 1 ? -1 : 1), A = m > 0 ? 'aL' : 'aR', O = m > 0 ? 'aR' : 'aL', F = m > 0 ? 'lR' : 'lL', K = m > 0 ? 'lL' : 'lR', L = (key, v) => { p[key] = lerp(p[key], v, k); }, q = Math.sin(t * 6.1) * 0.5 + Math.sin(t * 9.7 + style) * 0.5;
    L('y', -0.42 + 0.05 * q); L('lean', -0.13); L('bend', 0.12 + 0.02 * q); L('turn', -m * 0.24); L('twist', m * 0.12); L('tilt', -m * 0.04); L('side', m * 0.07); p.headP += 0.10 * k; p.headR += m * 0.08 * k;
    L(F + 'p', 0.17); L(F + 'k', 0.11); L(F + 'a', -0.19); L(F + 's', 0.15); L(K + 'p', -0.21); L(K + 'k', 0.31); L(K + 'a', 0.39); L(K + 's', 0.12);
    const arm = (N, v) => { L(N + 'p', v[0]); L(N + 'a', v[1]); L(N + 'e', v[2]); L(N + 't', N === 'aL' ? -v[3] : v[3]); if (hands) { const H = hands[N === 'aL' ? 0 : 1]; H.turn = v[4]; H.wrist = v[5] * k; H.spread = v[6] * k; H.k = k; } };
    //              up, out, elbow, turned in | palm, wrist, spread
    const off = [0.98 + 0.05 * q, 0.40, 0.62 - 0.08 * q, -0.12, 2.9, -0.85, 0.9], chest = [0.50, 0.24, 2.0 + 0.04 * q, 0.80, 0.9, 0.1, 0.3], up = [0.62 + 0.06 * q, 0.62, 1.95, -0.42, 2.7, -0.35, 0.95], brow = [1.62, 0.50, 2.28, -0.42, 0.5, 0.2, 0.4], back = [-0.58 + 0.05 * q, 0.42, 0.50, -0.10, 1.6, 0.3, 0.6];
    arm(A, load ? [0.40, 0.45, 1.60 + 0.03 * q, -0.20, 0.05, -0.45, 0.45] : style === 1 ? up : style === 2 ? brow : chest); arm(O, style === 1 ? up : style === 2 && !load ? back : off);
    p.gripL = lerp(p.gripL, 0.05, k); p.gripR = lerp(p.gripR, 0.05, k); return p;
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
