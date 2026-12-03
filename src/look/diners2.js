// The people of the dining hall, as PLACEHOLDERS for composition (the character agent's new diners, the baby and the red-vest
// waiters replace them; everything they need is in anchors.tables[].seats[] and anchors.lanes):
//  - the crowd: every seated diner (and two waiters standing at tables) is posed once, then baked to static geometry from the
//    existing cast's light meshes. The hall is in three bands along z (dining2.js band()); each band is baked twice: NEAR (the
//    light body + the light head + mitten hands, ~1,700 triangles a person) and FAR (the light body + a faceted egg of a head and a
//    cap of hair, ~750). Per frame each band shows one of the two, by its distance from the lens: three draw calls for fifty
//    people, no skinning, no shadows, frozen poses (the hall's life is in the principals and the candle flames).
//  - the principals: live Humans of the existing cast: the couple by the first window, the old man with his glass, the waiter
//    crossing the rat's way with a silver cloche. They breathe, talk, look; the waiter walks his lane. Full meshes near the lens,
//    the light ones further off.
// What this reaches into (the cast agent's surface, src/world/human.js): Human(models, opt), h.pose / HP.stand / HP.walk, h.apply(),
// h.setLod(), h.setShadows(), h.meshes.lo (skinned: body, head), h.B.head / handL / handR, h.opt.scale / skin, h.HIP.
import * as THREE from 'three';
import { Human, HP } from '../world/human.js';
import { clothOf } from '../world/cast.js';
import { makeFacetMaterial as makeCharFacet } from '../engine/charmat.js';
import { hash } from './facet.js';

const SKINS = [0xf0c9b0, 0xe6b494, 0xcc9773, 0xf5d0b6, 0xb9805c, 0xedc2a2], HAIRS = [0x15100d, 0x4a2c16, 0x8a8782, 0x6b3a1a, 0x23150e, 0xb08a4a, 0x2a1a12];
// dress for an evening out: [jacket / dress, trousers]
const SUITS = [[0x7a1f24, 0x1c1c20], [0x23324f, 0x1b1d24], [0x3f5a45, 0x2a2622], [0xd9d2c4, 0x3a3f4a], [0x5a2f52, 0x1c1a20], [0x8a5a2e, 0x2b2622], [0x1f4f5a, 0x1b1d24], [0xb8a27a, 0x4a3a2c], [0x2a2a30, 0x2a2a30], [0x9a6a8a, 0x9a6a8a]];
// (dining18: the hall's guests are the new cast's people - the lady's, the old lady's and the suit's bodies, the gentleman's and the old
// man's heads - in other colours, so the room is not full of cooks) body, head, scale, extra options, [dress / jacket, skirt / trousers]
const VARIANTS = [
  ['lady', 'lady', 0.93, { headScale: 1.1, handScale: 0.7 }, [0x1f5a4a, 0x1a4c3e]], ['suit', 'elder', 0.99, { headScale: 1.1 }, [0x33363f, 0x2b2d35]], ['lady', 'lady', 0.9, { headScale: 1.1, handScale: 0.7 }, [0x2a3a6a, 0x23315a]],
  ['waiter', 'gent', 1.0, { cloth: false }, [0xf4f1ea, 0x1c1d24]], ['nonna', 'nonna', 0.88, { headScale: 1.12, handScale: 0.72 }, [0x4a2a4e, 0x432548]], ['suit', 'gent', 1.02, {}, [0x3a2a22, 0x2a201c]],
  ['lady', 'lady', 0.95, { headScale: 1.1, handScale: 0.7 }, [0xd8c8a8, 0xc8b898]], ['suit', 'waiter', 0.97, {}, [0x23324f, 0x1b1d24]], ['nonna', 'nonna', 0.9, { headScale: 1.12, handScale: 0.72 }, [0x2f4a44, 0x28403a]], ['suit', 'cookC', 0.95, {}, [0x5a2f52, 0x1c1a20]],
];
const W = 0xf4f1ea, RED = 0x9a1422;

/** the sitting pose: hips on the seat, thighs forward, shins down, forearms on the table, idle talk */
export function sitPose(h, t, seatTop) {
  const p = h.pose, s = h.seat, sc = h.opt.scale, tt = t + s.t0;
  HP.stand(p, tt, 0);
  p.y = (seatTop + 2.0) / sc - h.HIP; p.lean = -0.04; p.bend = 0.14 + 0.03 * Math.sin(tt * 0.7);
  p.lLp = 1.47; p.lRp = 1.47; p.lLk = s.k; p.lRk = s.k + 0.08; p.lLa = s.k - 1.47; p.lRa = s.k - 1.39; p.lLs = 0.1; p.lRs = 0.1;
  const g = Math.max(0, Math.sin(tt * 0.9)) * Math.max(0, Math.sin(tt * 0.23 + s.mood)) * s.gest;
  p.aLp = 0.72; p.aLe = 1.28; p.aLa = 0.12; p.aRp = 0.72 + 0.5 * g; p.aRe = 1.28 + 0.5 * g; p.aRa = 0.12 + 0.2 * g; p.gripR = 0.5; p.gripL = 0.3;
  p.headY = s.headY + 0.22 * Math.sin(tt * 0.5) * s.gest; p.headP = 0.08 + 0.05 * Math.sin(tt * 0.8 + 1); p.headR = 0.05 * Math.sin(tt * 0.6);
  p.mouth = s.talk * Math.max(0, Math.sin(tt * 7.3)) * Math.max(0, Math.sin(tt * 0.8)) * 0.8 + 0.05; p.brow = -0.15 + 0.2 * Math.sin(tt * 0.4); p.twist = 0.1 * Math.sin(tt * 0.33);
  return p;
}

// ------------------------------------------------------------------------------------------------ baking a posed person to static triangles
const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _n3 = new THREE.Matrix3(), _c = new THREE.Color();
class Bake {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.pbr = []; this.misc = []; this.fac = []; this.idx = []; }
  get count() { return this.pos.length / 3; }
  /** a skinned mesh in its current pose (world space); box: if given, only the bounding box of the posed mesh is gathered (nothing is added) */
  skinned(mesh, box) {
    const g = mesh.geometry, sk = mesh.skeleton, A = g.attributes, P = A.position, N = A.normal, C = A.color, R = A.aPbr, Ms = A.aMisc, F = A.aFacet, SI = A.skinIndex, SW = A.skinWeight;
    const mats = sk.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, sk.boneInverses[i]));
    const base = this.count, e = _m.elements;
    for (let i = 0; i < P.count; i++) {
      e.fill(0);
      const ws = [SW.getX(i), SW.getY(i), SW.getZ(i), SW.getW(i)], is = [SI.getX(i), SI.getY(i), SI.getZ(i), SI.getW(i)];
      for (let k = 0; k < 4; k++) { const w = ws[k]; if (!w) continue; const be = mats[is[k]].elements; for (let q = 0; q < 16; q++) e[q] += w * be[q]; }
      _v.fromBufferAttribute(P, i).applyMatrix4(_m);
      if (box) { box.expandByPoint(_v); continue; }
      _n.fromBufferAttribute(N, i).applyMatrix3(_n3.setFromMatrix4(_m)).normalize();
      this.pos.push(_v.x, _v.y, _v.z); this.nor.push(_n.x, _n.y, _n.z);
      this.col.push(C.getX(i), C.getY(i), C.getZ(i)); this.pbr.push(R.getX(i), R.getY(i), R.getZ(i)); this.misc.push(Ms.getX(i), Ms.getY(i), Ms.getZ(i), Ms.getW(i)); this.fac.push(F ? F.getX(i) : 0.5);
    }
    if (box) return;
    const I = g.index; if (I) for (let i = 0; i < I.count; i++) this.idx.push(base + I.getX(i)); else for (let i = 0; i < P.count; i++) this.idx.push(base + i);
  }
  /** a little solid (three.js geometry) under a world matrix: one colour */
  solid(geo, mat, color, pbr, misc) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, base = this.count; _c.set(color);
    for (let t = 0; t < P.count; t += 3) {
      const a = _v.fromBufferAttribute(P, t).applyMatrix4(mat).clone(), b = new THREE.Vector3().fromBufferAttribute(P, t + 1).applyMatrix4(mat), c = new THREE.Vector3().fromBufferAttribute(P, t + 2).applyMatrix4(mat);
      const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize(), f = hash(t, base);
      for (const p of [a, b, c]) { this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); this.col.push(_c.r, _c.g, _c.b); this.pbr.push(...pbr); this.misc.push(...misc); this.fac.push(f); }
      this.idx.push(base + t, base + t + 1, base + t + 2);
    }
    if (g !== geo) g.dispose(); geo.dispose();
  }
  /** the whole person as they stand (or sit) now. far: the light body, an egg of a head and a cap of hair (no face: they are specks); else the light body and head, eyes, mitten hands */
  human(h, far = false) {
    h.root.updateMatrixWorld(true);
    const [body, head] = h.meshes.lo, skin = h.opt.skin, sm = head?.geometry.attributes.aMisc, skMisc = sm ? [sm.getX(0), sm.getY(0), 0, 1] : [1, 0, 0, 1];
    this.skinned(body);
    if (far && head) {
      const bb = new THREE.Box3(); this.skinned(head, bb);
      const c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3()), hd = h.root.rotation.y, q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), hd);
      const r = Math.min(sz.x, sz.z) * 0.42, ry = sz.y * 0.42, fw = new THREE.Vector3(Math.sin(hd), 0, Math.cos(hd));
      this.solid(new THREE.IcosahedronGeometry(1, 1), new THREE.Matrix4().compose(c.clone().addScaledVector(fw, r * 0.12), q, new THREE.Vector3(r, ry, r * 1.08)), skin, [0.6, 0, 0], skMisc);
      this.solid(new THREE.IcosahedronGeometry(1, 1), new THREE.Matrix4().compose(c.clone().add(new THREE.Vector3(0, ry * 0.3, 0)).addScaledVector(fw, -r * 0.18), q, new THREE.Vector3(r * 1.06, ry * 0.82, r * 1.06)), h.opt.palette?.hair ?? 0x2a1a12, [0.7, 0, 0], [1, 0, 0, 0]);
    } else if (head) {
      this.skinned(head);
      h.B.head.traverse((o) => {
        if (!o.isMesh) return;
        this.solid(new THREE.IcosahedronGeometry(1, 0), o.matrixWorld, 0xeee8e0, [0.4, 0, 0], [1, 0, 0, 0]);
        const m = o.matrixWorld.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, 0, 0.62), new THREE.Quaternion(), new THREE.Vector3(0.55, 0.55, 0.55)));
        this.solid(new THREE.IcosahedronGeometry(1, 0), m, 0x2a1a12, [0.3, 0, 0], [1, 0, 0, 0]);
      });
    }
    for (const hb of [h.B.handL, h.B.handR]) {
      const m = hb.matrixWorld.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, -1.1, 0.35), new THREE.Quaternion(), new THREE.Vector3(0.95, 1.35, 0.6)));
      this.solid(new THREE.IcosahedronGeometry(1, 0), m, skin, [0.6, 0, 0], skMisc);
    }
  }
  mesh(material, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aPbr', new THREE.Float32BufferAttribute(this.pbr, 3)); g.setAttribute('aMisc', new THREE.Float32BufferAttribute(this.misc, 4)); g.setAttribute('aFacet', new THREE.Float32BufferAttribute(this.fac, 1));
    g.setIndex(this.idx); g.computeBoundingSphere(); g.computeBoundingBox();
    const m = new THREE.Mesh(g, material); m.name = name; m.castShadow = false; m.receiveShadow = true; m.userData.tris = this.idx.length / 3;
    this.pos = this.nor = this.col = this.pbr = this.misc = this.fac = this.idx = null;
    return m;
  }
}

/**
 * buildDiners(game, anchors, { DINE, root, clocheTray, band, nb }) -> { group, principals, update(dt, time, cam, inView), reset(), setLodTier(t), holdWaiter(o), stats }
 * (band(z) -> 0..nb-1: the crowd is baked per band; inView(box3) culls a band by its own box)
 * anchors.tables[].seats[]: { id, x, z, heading, seatY, who } (who: 'd' a diner, '' empty, or a principal's name: 'woman', 'man', 'old')
 */
export function buildDiners(game, anchors, { DINE, root, clocheTray, band, nb = 3 }) {
  const models = game.app.models, group = new THREE.Group(); group.name = 'd2people'; root.add(group);
  const T = DINE;
  // ---- the crowd: a few people, posed and baked seat after seat, twice (near / far)
  const vari = VARIANTS.map(([body, head, scale, extra, suit], i) => {
    const hair = HAIRS[(i * 3) % HAIRS.length], skin = SKINS[i % SKINS.length], has = (n) => !models.has || models.has(n);
    const ok = has('body.' + body) && has('head.' + head);
    const h = new Human(models, { body: ok ? body : 'waiter', head: ok ? head : 'waiter', scale, cloth: false, skin, iris: [0x4a2d16, 0x3a5a36, 0x3d6f8f][i % 3], buttons: null, ...extra,
      palette: { jacket: suit[0], trim: body === 'suit' ? 0x7a1826 : suit[0], apron: body === 'suit' ? 0xf4f1ea : suit[1], trousers: suit[1], dress: suit[0], skirt: suit[1], leg: body === 'nonna' ? 0x6a5850 : skin, shoe: 0x1a1416, sole: 0x0c0a0a, hair: head === 'elder' || head === 'nonna' ? 0xb9b6b0 : hair, hat: hair, lip: 0xb5343a, petal: 0xf2ece2, gold: 0xd9a84a, pearl: 0xf0ebe0 } });
    h.setLod(true); return h;
  });
  // (v36) ONE near and ONE far mesh for the whole room, and each person's own run of indices remembered: per frame the people who
  // are in the lens's view are picked one by one - near ones from the near mesh, the rest from the far - and the two index buffers
  // are rewritten when the pick changes. (Before: a whole bay of people switched together, by z alone, seen or not: up to 80k
  // triangles of diners, most of them behind the lens or outside the frame.)
  const bkN = new Bake(), bkF = new Bake(), persons = [];
  const put = (h, z) => { const n0 = bkN.idx.length, f0 = bkF.idx.length; bkN.human(h); bkF.human(h, true); persons.push({ x: h.root.position.x, z: h.root.position.z, n0, nn: bkN.idx.length - n0, f0, fn: bkF.idx.length - f0, st: 0 }); };
  const seatsByWho = {};
  let nCrowd = 0;
  for (const t of anchors.tables) for (const s of t.seats) {
    if (s.actor) continue;      // (a live actor's seat: the game's, src/game/dining.js)
    if (s.who && s.who !== 'd') { seatsByWho[s.who] = { ...s, table: t }; continue; }
    if (s.who !== 'd') continue;
    const k = Math.floor(hash(s.x * 0.37, s.z * 0.11) * VARIANTS.length), h = vari[k];
    h.seat = { t0: hash(s.x, s.z) * 20, talk: 0.5, headY: (hash(s.z, s.x) - 0.5) * 0.9, k: 1.5, mood: k % 3, gest: 1 };
    h.root.position.set(s.x - Math.sin(s.heading) * 0.4, 0, s.z - Math.cos(s.heading) * 0.4); h.root.rotation.y = s.heading;
    sitPose(h, 0, T.SEAT_TOP); h.apply(0.016);
    put(h, s.z); nCrowd++;
  }
  // two waiters standing at tables, taking an order / pouring (baked too)
  const waiterOpt = (skin = 0xe6b494) => ({ body: 'waiter', head: 'waiter', scale: 1.0, skin, iris: 0x2e1c10, buttons: null, palette: { jacket: W, trim: 0x8f1722, apron: 0x9c1a26, trousers: 0x1b1b20, hair: 0x15100d, hat: 0x15100d, shoe: 0x141112 } });
  {
    const stand = (x, z, hd, pour) => {
      const h = new Human(clothOf(models, 'redwaiter'), waiterOpt(0xd9a07c)); h.setLod(true); h.root.position.set(x, 0, z); h.root.rotation.y = hd;
      HP.stand(h.pose, hash(x, z) * 10, 0); if (pour) { h.pose.aRp = 0.9; h.pose.aRe = 0.7; h.pose.aRa = 0.2; h.pose.headP = 0.25; h.pose.bend = 0.12; } else { h.pose.aLp = 0.5; h.pose.aLe = 1.4; h.pose.headP = 0.18; }
      h.apply(0.016); put(h, z); nCrowd++;
    };
    const tB3 = anchors.tables.find((t) => t.id === 'M1'), tA5 = anchors.tables.find((t) => t.id === 'W2');
    if (tB3) stand(tB3.x + 9.5, tB3.z - 9.5, Math.atan2(-9.5, 9.5), true);
    if (tA5) stand(tA5.x - 6, tA5.z - 12, Math.atan2(6, 12), false);
  }
  const mat = makeCharFacet({ person: true, gloss: 0.3 });
  const srcN = Uint32Array.from(bkN.idx), srcF = Uint32Array.from(bkF.idx);
  const near = bkN.mesh(mat, 'd2crowd'), far = bkF.mesh(mat, 'd2crowdFar'); group.add(near, far);
  for (const [m, src] of [[near, srcN], [far, srcF]]) { m.frustumCulled = false; m.userData.full = src.length / 3; const ia = new THREE.BufferAttribute(new Uint32Array(src.length), 1); ia.setUsage(THREE.DynamicDrawUsage); m.geometry.setIndex(ia); m.geometry.setDrawRange(0, 0); m.visible = false; }
  const crowd = [{ near, far }];
  // a few passers-by on the far pavement of the street outside (baked, the far kind: specks through the door)
  if (anchors.street?.people?.length) {
    const sbk = new Bake();
    anchors.street.people.forEach((q, i) => { const h = vari[(i * 3 + 1) % vari.length]; h.root.position.set(q.x, 0, q.z); h.root.rotation.y = q.h; HP.stand(h.pose, i * 3, 0); if (q.walk) HP.walk(h.pose, 1.2 + i, 0.9, 1); h.apply(0.016); sbk.human(h, true); });
    group.add(sbk.mesh(mat, 'd2streetPeople'));
  }
  for (const h of vari) h.root.removeFromParent?.();

  // ---- the principals: the game's own actors now (src/game/dining.js) - nobody live here
  const principals = {}, live = [], tray = null;

  // ---- per frame
  const _cam = new THREE.Vector3(), _fw = new THREE.Vector3();
  let tier = 'high';
  const NEAR = { high: 30, med: 17, low: 0 }, FARMAX = { high: 100, med: 78, low: 60 };
  const update = (dt, t, cam, inView) => {
    if (cam) _cam.copy(cam.position);
    // each person: 0 not drawn (behind the lens, outside the frame, or a speck beyond FARMAX in the haze), 1 near, 2 far
    let ch = false;
    if (cam) {
      cam.getWorldDirection(_fw); const fl = Math.hypot(_fw.x, _fw.z) || 1, fx = _fw.x / fl, fz = _fw.z / fl, th = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect + 0.12, pitch = Math.abs(_fw.y) > 0.75;
      for (const q of persons) {
        const dx = q.x - _cam.x, dz = q.z - _cam.z, al = dx * fx + dz * fz, lat = Math.abs(dx * fz - dz * fx), d = Math.hypot(dx, dz);
        const st = (!pitch && (al < -9 || lat > Math.max(al, 0) * th + 11)) || d > FARMAX[tier] ? 0 : d < NEAR[tier] ? 1 : 2;
        if (st !== q.st) { q.st = st; ch = true; }
      }
    } else for (const q of persons) if (q.st !== 2) { q.st = 2; ch = true; }
    if (ch) {
      const iN = near.geometry.index, iF = far.geometry.index; let n = 0, f = 0;
      for (const q of persons) { if (q.st === 1) { iN.array.set(srcN.subarray(q.n0, q.n0 + q.nn), n); n += q.nn; } else if (q.st === 2) { iF.array.set(srcF.subarray(q.f0, q.f0 + q.fn), f); f += q.fn; } }
      near.geometry.setDrawRange(0, n); far.geometry.setDrawRange(0, f); iN.needsUpdate = iF.needsUpdate = true; near.visible = n > 0; far.visible = f > 0; near.userData.tris = n / 3; far.userData.tris = f / 3;
    }
  };
  const reset = () => { update(0, 0, null); };
  /** stop the crossing waiter where his lane passes x, mid-stride, walking west (dir 1) or east (-1); or anywhere ({ x, z, heading }: a composed still, the preview's reference shot). null lets him walk again */
  const holdWaiter = () => {};
  const setLodTier = (t) => { tier = t; for (const h of live) h.setShadows(t === 'high'); };
  reset();
  const tri = (ms) => ms.reduce((a, m) => a + m.userData.tris, 0);
  return { group, principals, live, tray, update, reset, setLodTier, holdWaiter,
    stats: { crowd: nCrowd, crowdNearTris: near.userData.full, crowdFarTris: far.userData.full, live: live.length } };
}
