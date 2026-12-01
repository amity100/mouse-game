// Runaway carts, things toppling off the pasta counter, a falling stool and the frying-pan duo.
import * as THREE from 'three';
import { FacetBuilder } from '../engine/pbr.js';
import { F, VFACET, poly } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { Hazard } from './hazards.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, TAU, noise1 } from '../engine/util.js';
const { C } = PR;
const _f = {}, _v = new THREE.Vector3();
const meshOf = (fn) => { const b = new FacetBuilder(); fn(b); const m = b.mesh(VFACET); m.castShadow = true; m.receiveShadow = true; return m; };
const wheelMesh = (r, w = 0.8) => meshOf((b) => PR.wheel(b, r, w));
const H = Math.PI / 2, WOOD = { color: C.wood, rough: 0.75, tone: 0.22, jit: 0.04 }, WOOD_D = { color: C.woodDark, rough: 0.75, tone: 0.2, jit: 0.03 }, WOOD_L = { color: C.woodLight, rough: 0.7, tone: 0.2, jit: 0.04 };
const BRASS = { color: C.brass, metal: 1, rough: 0.3, tone: 0.26, pair: false, dent: 0.16 };

// ---------------------------------------------------------------- carts: rustic timber, brass fittings, copper and crockery on board
export function buildCart(variant) {
  const g = new THREE.Group(); const wheels = [];
  const addWheels = (pts, r, w) => { for (const [x, z] of pts) { const m = wheelMesh(r, w); m.position.set(x, r, z); g.add(m); wheels.push({ m, r }); } };
  if (variant === 'A') {
    // two-shelf service trolley; the hero can run under it, but not through its wheels (5.25 apart)
    g.add(meshOf((b) => {
      const S = 2.625, Z = 5.0;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        b.add(F.tbox(0.62, 11.2, 0.62, 0.22), { pos: [sx * S, 7.6, sz * Z], rot: [0, 0.2 * sx, 0], ...WOOD_D });               // turned-down posts
        b.add(F.cone(0.42, 0.7, 4), { pos: [sx * S, 13.5, sz * Z], rot: [0, 0.78, 0], ...BRASS });                              // finials
      }
      for (const y of [3.0, 12.4]) {
        for (let i = 0; i < 2; i++) b.add(F.tbox(3.2, 0.34, 11.2, 0.01, 0.01), { pos: [(i - 0.5) * 3.2, y, 0], rot: [0, 0, (i - 0.5) * 0.02], ...(i ? WOOD_L : WOOD) });      // plank shelf
        for (const sx of [-1, 1]) b.add(F.tbox(0.24, 0.9, 11.2, 0, 0.02), { pos: [sx * 3.2, y + 0.45, 0], ...WOOD_D });
        for (const sz of [-1, 1]) b.add(F.tbox(6.4, 0.9, 0.24, 0.02, 0), { pos: [0, y + 0.45, sz * 5.6], ...WOOD_D });
      }
      PR.beam(b, [-2.9, 14.4, 5.95], [2.9, 14.4, 5.95], 0.5, WOOD_L);                                                             // push bar on brass brackets
      for (const sx of [-1, 1]) b.add(F.tbox(0.3, 2.3, 0.3, 0.3), { pos: [sx * 2.7, 13.5, 5.75], rot: [0.3, 0, 0], ...BRASS });
      // load
      PR.plateStack(b, -1.4, 12.75, -2.8, 5, 1.8); PR.plateStack(b, 1.5, 12.75, -3, 3, 1.8); PR.pot(b, 0.4, 12.75, 1.6, { r: 2.1, h: 2.8, lid: true, color: C.copper, seg: 7 });
      PR.crate(b, 0, 3.3, -1.2, { w: 5.2, h: 3.2, d: 6 }); for (let i = 0; i < 4; i++) PR.tomato(b, -1.4 + (i % 3) * 1.3, 6.2, -2.2 + Math.floor(i / 3) * 1.6, 1.1);
      PR.sack(b, 0, 3.3, 3.6, { s: 0.6, ry: 1.5 });
    }));
    addWheels([[-2.625, -5], [2.625, -5], [-2.625, 5], [2.625, 5]], 1.15, 0.8);
    g.userData = { len: 12.5, half: 2.625 };
  } else if (variant === 'truck') {
    // sack barrow leaning back with a pile of flour sacks: two wheels one lane apart
    g.add(meshOf((b) => {
      b.push([0, 1.3, 0.6], [-0.42, 0, 0]);
      for (const sx of [-1, 1]) b.add(F.tbox(0.5, 15, 0.5, 0.25), { pos: [sx * 1.9, 7.2, 0], ...WOOD_D, color: 0x8a3a22 });          // ox-blood painted shafts
      for (let i = 0; i < 4; i++) b.add(F.tbox(3.8, 0.4, 0.3, 0.02, 0.1), { pos: [0, 2.5 + i * 3.3, 0], rot: [0, 0, (i % 2 ? 0.02 : -0.02)], ...WOOD, color: 0xa04a2a });
      b.add(F.tbox(4.6, 0.28, 3.4, 0.03, 0.05), { pos: [0, 0.2, -1.6], ...BRASS, color: 0x3a3236, metal: 0.7 });                    // iron toe plate
      PR.beam(b, [-1.9, 14.6, 0.4], [1.9, 14.6, 0.4], 0.55, WOOD_L);
      for (let i = 0; i < 3; i++) b.add(F.lump(1, 1, (v) => { const k = 1 + 0.09 * Math.sin(v.x * 3.3 + i) * Math.sin(v.z * 4.1) + 0.06 * Math.sin(v.y * 5 + v.x * 2 + i); v.multiplyScalar(k); const q = 1 - 0.25 * v.y * v.y; v.x *= q; }),
        { pos: [(i % 2 ? 0.25 : -0.25), 2.1 + i * 3.2, -1.9], rot: [0, i * 0.9, 0], scale: [2.5, 1.6, 1.9], color: i === 1 ? 0xc9b084 : 0xdcc8a0, color2: i === 1 ? 0xdcc8a0 : 0xead9b4, rough: 0.9, tone: 0.18, pair: false });      // flour sacks
      b.pop();
    }));
    addWheels([[-0.875, 0], [0.875, 0]], 1.45, 0.75);
    g.userData = { len: 5, half: 0.875 };
  } else {
    // long banquet trolley draped with a cloth that almost touches the floor: only a belly-slide gets under it
    g.add(meshOf((b) => {
      b.add(F.tbox(9.6, 0.5, 13, 0.01, 0.01), { pos: [0, 9.4, 0], color: 0xf4ecdc, rough: 0.85, tone: 0.1, jit: 0.04 });
      // the crimson cloth hanging down the sides in broad folds, a cream hem; front and back are open so you can see right under it
      for (const sx of [-4.8, 4.8]) for (let i = 0; i < 6; i++) {
        const z0 = -6.5 + i * 13 / 6, z1 = z0 + 13 / 6, o = (i % 2 ? 0.28 : -0.05) * Math.sign(sx), o2 = (i % 2 ? -0.05 : 0.28) * Math.sign(sx);
        poly(b, [[sx, 9.3, z0], [sx, 9.3, z1], [sx + o2, 2.0, z1], [sx + o, 2.0, z0]], { color: i % 2 ? 0xb8201c : 0xcc2e26, rough: 0.9, tone: 0.14, out: [0, 5, 0] });
        poly(b, [[sx, 9.3, z0], [sx, 9.3, z1], [sx + o2, 1.5, z1], [sx + o, 1.5, z0]], { color: 0x6e1418, rough: 0.9, tone: 0.14, out: [sx * 50, 5, 0] });      // (its inside, seen from under the trolley)
        poly(b, [[sx + o, 2.0, z0], [sx + o2, 2.0, z1], [sx + o2, 1.5, z1], [sx + o, 1.5, z0]], { color: 0xf4ecdc, rough: 0.85, tone: 0.1, out: [0, 5, 0] });
      }
      for (const sz of [-6.5, 6.5]) for (let i = 0; i < 4; i++) { const xa = -4.8 + i * 2.4, xb = xa + 2.4, dz = Math.sign(sz) * 0.06; poly(b, [[xa, 9.3, sz + dz], [xb, 9.3, sz + dz], [xb, 7.9 - (i % 2) * 0.3, sz + dz], [(xa + xb) / 2, 7.5, sz + dz * 3], [xa, 7.9 - ((i + 1) % 2) * 0.3, sz + dz]], { color: i % 2 ? 0xb8201c : 0xcc2e26, rough: 0.9, tone: 0.14, out: [0, 8.5, 0] }); }
      // the low under-shelf he has to slide beneath, loaded with crockery
      for (const sz of [-6.2, 6.2]) b.add(F.tbox(9.2, 0.5, 0.34, 0.01, 0.1), { pos: [0, 1.6, sz], ...BRASS });
      for (let i = 0; i < 3; i++) PR.plateStack(b, -3.2 + i * 3.2, 1.75, (i % 2 ? -2 : 2.5), 3 + (i % 2), 1.5);
      b.add(F.tbox(9.2, 0.4, 12.4, 0.01, 0.01), { pos: [0, 1.5, 0], ...WOOD_D });
      // a three-tier cake and friends
      for (let i = 0; i < 3; i++) { const r = 3.0 - i * 0.8; b.add(F.cyl(r * 0.96, r, 1.7, 8), { pos: [0, 10.6 + i * 1.8, -1.5], rot: [0, i * 0.4, 0], color: 0xfaf0dc, rough: 0.5, tone: 0.1 }); b.add(F.cyl(r * 1.04, r * 1.07, 0.4, 8, true), { pos: [0, 11.3 + i * 1.8, -1.5], rot: [0, i * 0.4, 0], color: 0xe2506e, rough: 0.4, tone: 0.24 }); }
      b.add(F.ico(0.5, 0), { pos: [0, 16.2, -1.5], color: 0xc4161c, rough: 0.2, tone: 0.2 });
      PR.plateStack(b, -2.6, 9.65, 4, 5, 1.7); PR.plateStack(b, 2.4, 9.65, 4.2, 3, 1.7);
      for (let i = 0; i < 3; i++) PR.bottle(b, -3.2 + i * 1.1, 9.65, -5.4, { h: 4.2, color: i % 2 ? C.wine : C.glassG });
    }));
    addWheels([[-4.4, -5.6], [4.4, -5.6], [-4.4, 5.6], [4.4, 5.6]], 0.75, 0.6);
    g.userData = { len: 14, half: 4.4 };
  }
  g.userData.wheels = wheels;
  return g;
}
/** a thing that topples off the counter (centred on its own origin, as the fall animation spins it) */
export const fallMesh = (it) => meshOf((b) => {
  if (it === 'tomato') PR.tomato(b, 0, -0.42, 0, 1.25, true);
  else if (it === 'garlic') PR.garlic(b, 0, -0.3, 0, 1.4);
  else if (it === 'onion') PR.onion(b, 0, -0.46, 0, 1.2);
  else if (it === 'crate') { PR.crate(b, 0, -1.6, 0, { w: 4.4, h: 3.2, d: 5.2, color: C.woodLight }); for (let i = 0; i < 6; i++) PR.pastaNest(b, -1.3 + (i % 3) * 1.3, 1.0, -1 + Math.floor(i / 3) * 1.8, 1.2); PR.doughBall(b, 0, 1.3, 0, 1.2); }
});
/** ... and what is left of it on the floor afterwards */
export const restMesh = (it) => meshOf((b) => {
  if (it === 'tomato') PR.tomatoSplat(b);
  else if (it === 'crate') {
    for (let i = 0; i < 5; i++) b.add(F.tbox(4.2, 0.22, 0.9, 0.02, 0.08), { pos: [(i - 2) * 0.5, 0.12 + i * 0.05, (i - 2) * 0.9], rot: [0, i * 0.7, (i % 2 ? 0.1 : -0.06)], color: i % 2 ? C.woodLight : C.wood, rough: 0.75, tone: 0.2, jit: 0.05 });      // splintered boards
    for (let i = 0; i < 7; i++) PR.pastaNest(b, Math.cos(i * 0.9) * (1 + i * 0.3), 0.05, Math.sin(i * 0.9) * (1 + i * 0.28), 1.1);
    PR.doughBall(b, 0.6, 0.05, -0.8, 1.2); PR.flourPile(b, 0, 0.03, 0, 3.2);
  } else PR.garlic(b, 0, 0, 0, 1.3);
});

export class CartHazard extends Hazard {
  constructor(game, o) {
    const variant = o.variant || 'A';
    super({ type: 'cart' + variant, variant, kind: variant === 'low' ? 'high' : 'lane', aim: variant === 'low' ? 'fixed' : 'player', lanes: [-1, 0, 1],
      lockAt: 1.05, tele: variant === 'low' ? 0.5 : 0.8, lead: 84, vCart: 10, fail: 'flat', marker: variant !== 'low', markerSize: [1.6, 3.2], linger: 80, ...o });
    this.g = buildCart(variant); this.g.visible = false; game.scene.add(this.g);
    const U = this.g.userData;
    this.zone = [0.8, 0.6 + U.len * 13.5 / (13.5 + this.vCart)];
    this.center = 0; this.centerFrom = 0; this.lockTti = 0; this.rattle = Math.random() * 10;
  }
  pickLanes(lane, rng) {
    const U = this.g.userData;
    if (this.variant === 'A') { const side = lane === 0 ? (rng() < 0.5 ? -1 : 1) : -lane; this.target = lane * L.lane + side * U.half; return [lane]; }
    if (this.variant === 'truck') { const other = lane === 0 ? (rng() < 0.5 ? -1 : 1) : 0; this.target = (lane + other) * 0.5 * L.lane; return [lane, other]; }
    return [-1, 0, 1];
  }
  onReset() { this.g.visible = false; this.center = 0; this.centerFrom = 0; this.target = 0; this.crashed = false; }
  onShow() { this.g.visible = true; }
  onHide() { this.g.visible = false; }
  onLock() { this.centerFrom = this.center; this.lockTti = this.lockAt; }
  anim(tti, dt, game, clip) {
    const U = this.g.userData, path = clip.path;
    let sC = this.sHit + this.vCart * tti + (tti < 0 ? 0 : 0);
    // before it locks on, the cart weaves about; then it swerves onto its final line
    if (!this.locked || this.variant === 'low') this.center = this.variant === 'low' ? 0 : Math.sin(tti * 2.2 + this.rattle) * 1.2;
    else this.center = lerp(this.centerFrom, this.target, ease.inOutCubic(clamp((this.lockTti - tti) / 0.36)));
    if (this.stopAt !== undefined && sC < this.stopAt) { sC = this.stopAt; if (!this.crashed) { this.crashed = true; this.onCrash?.(game, this); } }
    const f = path.at(Math.max(0, sC), _f);
    const rat = this.crashed ? 0 : 1;
    this.g.position.set(f.x + f.rx * this.center, f.y + Math.abs(noise1(tti * 21 + this.rattle)) * 0.07 * rat, f.z + f.rz * this.center);
    this.g.rotation.set(noise1(tti * 17 + this.rattle) * 0.012 * rat, f.heading + Math.PI + (this.locked ? (this.target - this.center) * -0.06 : 0), noise1(tti * 13 + 3 + this.rattle) * 0.02 * rat + (this.crashed ? 0.06 : 0));
    if (!this.crashed) for (const w of U.wheels) w.m.rotation.x = -(sC * 1.0) / w.r;
    // rumble on the floor
    if (rat && tti < 1.2 && tti > -0.6 && Math.random() < 0.3) game.fx.dust(this.g.position.x + (Math.random() - 0.5) * U.half * 2, f.y, this.g.position.z, 1, 1.5, 0.6);
  }
  onImpact(game) { game.director.shake(0.22); game.audio?.sfx('cartPass'); game.nearMiss?.(this.g.position.x, this.g.position.z, 0.5); }
}

// ---------------------------------------------------------------- things falling off the counter
export class FallHazard extends Hazard {
  constructor(game, o) {
    super({ type: 'fall', item: 'tomato', aim: 'random', fallT: 0.62, teeter: 0.75, tele: 0.8, zone: [0.75, 0.75], shadow: true, fail: 'splat', edgeLat: -7.6, edgeY: 13.2, ...o });
    this.type = 'fall-' + this.item; this.lead = 34;
    const it = this.item;
    this.mesh = fallMesh(it);
    this.mesh.visible = false; game.scene.add(this.mesh);
    if (it === 'crate') { this.markerSize = [3.6, 3.4]; this.fail = 'flat'; }
    // what is left on the floor afterwards
    this.rest = restMesh(it);
    this.rest.visible = false; this.rest.castShadow = false; game.scene.add(this.rest);
    this.from = new THREE.Vector3(); this.to = new THREE.Vector3();
  }
  pickLanes(lane, rng) {
    if (this.item === 'crate') { const pair = this.aim === 'player' ? (lane === 0 ? (rng() < 0.5 ? -1 : 1) : 0) : null; return pair === null ? (rng() < 0.5 ? [-1, 0] : [0, 1]) : [lane, pair]; }
    return [lane];
  }
  place(clip) {
    const f = clip.path.at(this.sHit, _f); let cx = 0; for (const l of this.lanes) cx += l; cx = (cx / this.lanes.length) * L.lane;
    this.to.set(f.x + f.rx * cx, f.y, f.z + f.rz * cx); this.from.set(f.x + f.rx * this.edgeLat, f.y + this.edgeY, f.z + f.rz * this.edgeLat); this.heading = f.heading;
  }
  onReset(game, passed) { this.mesh.visible = false; this.rest.visible = false; this.placed = false; }
  onShow(game, clip) { if (this.locked) { this.place(clip); this.placed = true; } this.mesh.visible = this.locked; }
  onLock(game, clip) { this.place(clip); this.placed = true; this.mesh.visible = true; }
  onHide() { this.mesh.visible = false; }
  anim(tti, dt, game) {
    if (!this.placed) return;
    const m = this.mesh, big = this.item === 'crate', off = big ? 1.6 : (this.item === 'garlic' ? 0.42 : 0.5);
    if (tti > this.fallT) {
      // teetering on the edge of the counter
      const k = clamp(1 - (tti - this.fallT) / this.teeter), w = Math.sin(tti * 26) * 0.2 * k * k;
      m.position.set(this.from.x, this.from.y + off, this.from.z); m.rotation.set(w, this.heading, w * 0.6 + k * (big ? 0.35 : 0.1));
    } else if (tti > 0) {
      const u = 1 - tti / this.fallT;
      m.position.set(lerp(this.from.x, this.to.x, ease.outQuad(u)), lerp(this.from.y, 0, u * u) + off, lerp(this.from.z, this.to.z, ease.outQuad(u)));
      m.rotation.set(u * (big ? 2.4 : 7), this.heading + u * 2, u * (big ? 1.3 : 4));
    }
  }
  onImpact(game) {
    const t = this.to;
    this.mesh.visible = false; this.rest.visible = true; this.rest.position.set(t.x, t.y, t.z); this.rest.rotation.y = this.heading + 0.5;
    if (this.item === 'tomato') { game.fx.chunks(t.x, 0.4, t.z, 14, [0.75, 0.06, 0.03], 7, 0.4); game.fx.ring(t.x, 0, t.z, 3, [0.9, 0.2, 0.1], 0.6); game.audio?.sfx('splat'); game.director.shake(0.15); }
    else if (this.item === 'crate') { game.fx.flour(t.x, 0.5, t.z, 26, 4.5); game.fx.chunks(t.x, 0.8, t.z, 16, [0.85, 0.7, 0.35], 9, 0.45); game.fx.ring(t.x, 0, t.z, 6, [1, 1, 0.95], 0.7); game.director.shake(0.55); game.audio?.sfx('crash'); }
    else { game.fx.dust(t.x, 0, t.z, 5, 3); game.audio?.sfx('thud'); this.rest.position.x += 1; }
    game.nearMiss?.(t.x, t.z, this.item === 'crate' ? 1 : 0.5);
  }
}

// a rolling pin drops off the counter and rolls down the aisle at him -> jump
export class RollHazard extends Hazard {
  constructor(game, o) {
    super({ type: 'roll', kind: 'low', lanes: [-1, 0, 1], aim: 'fixed', tele: 0.42, zone: [0.5, 0.5], h: 0.85, fail: 'trip', marker: false, vRoll: 6.5, lead: 42, edgeLat: -7.6, ...o });
    this.mesh = meshOf((b) => PR.rollingPin(b, { len: 5.6, r: 0.5 })); this.mesh.visible = false; game.scene.add(this.mesh);
  }
  onReset() { this.mesh.visible = false; this.landed = false; }
  onShow() { this.mesh.visible = true; }
  onHide() { this.mesh.visible = false; }
  anim(tti, dt, game, clip) {
    const dropAt = 1.25, fallT = 0.45, m = this.mesh;
    const sLand = this.sHit + this.vRoll * dropAt;
    if (tti > dropAt) {
      const f = clip.path.at(sLand, _f), u = clamp(1 - (tti - dropAt) / fallT), k = clamp(1 - (tti - dropAt - fallT) / 0.5);
      if (tti > dropAt + fallT) { m.position.set(f.x + f.rx * this.edgeLat, 13.5, f.z + f.rz * this.edgeLat); m.rotation.set(0, f.heading + Math.PI / 2 + Math.sin(tti * 20) * 0.12 * k, 0); }
      else { m.position.set(f.x + f.rx * lerp(this.edgeLat, 0, ease.outQuad(u)), lerp(13.5, 0.5, u * u), f.z + f.rz * lerp(this.edgeLat, 0, ease.outQuad(u))); m.rotation.set(u * 5, f.heading + Math.PI / 2 * (1 - u) + u * 0.0, 0); }
    } else {
      if (!this.landed) { this.landed = true; const f = clip.path.at(sLand, _f); game.fx.dust(f.x, 0, f.z, 6, 4); game.audio?.sfx('thud'); game.director.shake(0.18); }
      const sR = this.sHit + this.vRoll * tti, f = clip.path.at(sR, _f), bounce = Math.abs(Math.sin(Math.max(0, tti - 0.8) * 16)) * Math.max(0, tti - 0.8) * 2.2;
      m.position.set(f.x, 0.5 + bounce, f.z);
      m.rotation.set(-(sR / 0.5), f.heading, 0, 'YXZ');   // rolls about its own axis; the pin lies across the aisle
    }
  }
}

// a stool knocked over across two lanes
export class ChairHazard extends Hazard {
  constructor(game, o) {
    super({ type: 'chair', aim: 'random', fallT: 0.55, tele: 0.75, zone: [0.9, 0.9], fail: 'flat', shadow: true, markerSize: [4.2, 2.6], lead: 40, ...o });
    this.pivot = new THREE.Group(); this.pivot.rotation.order = 'YXZ';
    const m = meshOf((b) => PR.stool(b, 0, 0, 0, { h: 6.2, r: 1.9 })); this.pivot.add(m); this.pivot.visible = false; game.scene.add(this.pivot);
    this.side = 1;
  }
  pickLanes(lane, rng) { this.side = rng() < 0.5 ? -1 : 1; return [this.side, 0]; }
  roll(rng) { this.lanes = this.pickLanes(0, rng); }
  place(clip) { const f = clip.path.at(this.sHit, _f); this.pivot.position.set(f.x + f.rx * this.side * 5.1, f.y, f.z + f.rz * this.side * 5.1); this.heading = f.heading; this.base = { x: f.x + f.rx * this.side * 0.9, z: f.z + f.rz * this.side * 0.9 }; }
  onReset() { this.pivot.visible = false; this.placed = false; }
  onShow(game, clip) { this.place(clip); this.placed = true; this.pivot.visible = true; }
  onHide() { this.pivot.visible = false; }
  anim(tti) {
    if (!this.placed) return;
    const wob = tti > this.fallT ? Math.sin(tti * 24) * 0.07 * clamp(1 - (tti - this.fallT) / 0.5) : 0;
    const u = tti > this.fallT ? 0 : tti > 0 ? ease.inQuad(1 - tti / this.fallT) : 1;
    const bounce = tti < 0 ? Math.exp(tti * 9) * Math.abs(Math.sin(tti * 22)) * 0.16 : 0;
    // tip over sideways, towards the centre of the aisle
    this.pivot.rotation.set(0, this.heading, -this.side * (u * (Math.PI / 2) - bounce + wob));
  }
  onImpact(game) { const b = this.base; game.fx.dust(b.x, 0, b.z, 8, 5); game.fx.ring(b.x, 0, b.z, 4.5); game.director.shake(0.4); game.audio?.sfx('clatter'); game.nearMiss?.(b.x, b.z, 0.8); }
}

// ---------------------------------------------------------------- a frying pan slammed down by one of the kitchen hands
export class PanHazard extends Hazard {
  constructor(game, o) {
    super({ type: 'pan', aim: 'player', lockAt: 0.6, tele: 0.6, zone: [0.95, 0.95], fail: 'flat', shadow: true, markerSize: [2.5, 2.5], lead: 26, linger: 14, ...o });
    this.who = o.who;                       // Chaser
    this.pan = this.who.pan; this.H = new THREE.Vector3();
  }
  pickLanes(lane) { return [lane]; }
  onReset() { this.who.swing = null; }
  onLock(game, clip) { const f = clip.path.at(this.sHit, _f), l = this.lanes[0]; this.H.set(f.x + f.rx * l * L.lane, f.y + 0.3, f.z + f.rz * l * L.lane); game.audio?.sfx('whoosh'); }
  anim(tti) {
    if (!this.locked) { if (tti < 1.3) this.who.swing = { k: 0, raise: smooth(1 - (tti - this.lockAt) / 0.7), H: null }; return; }
    // 0.6 -> 0.14 s: hoist it even higher (anticipation); 0.14 -> 0: SLAM; then it sticks a moment and lifts
    let k, raise = 1;
    if (tti > 0.14) { k = 0; raise = 1 + 0.5 * ease.outCubic(1 - (tti - 0.14) / 0.46); }
    else if (tti > 0) k = ease.inCubic(1 - tti / 0.14);
    else if (tti > -0.16) k = 1;
    else { k = 1 - ease.inOutQuad(clamp((-tti - 0.16) / 0.4)); raise = 1 - 0.6 * (1 - k); }
    this.who.swing = tti < -0.6 ? null : { k, raise, H: this.H };
  }
  onImpact(game) {
    const h = this.H; game.fx.ring(h.x, 0, h.z, 5.5, [1, 0.95, 0.85], 0.8); game.fx.dust(h.x, 0, h.z, 9, 6, 0.9); game.fx.sparks(h.x, 0.2, h.z, 8);
    game.director.shake(0.4); game.director.punch(2.5); game.audio?.sfx('clang'); navigator.vibrate?.(25);
    game.nearMiss?.(h.x, h.z, this.type === 'pan2' ? 0.95 : 0.7);
  }
}
