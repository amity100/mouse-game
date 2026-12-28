// THE STAGE: things that are really there.
//
// Until now a threat was a line on the route and a moment in time. Here it is a BODY: what you see is what hits you, whatever way he got there. A body is
// given as boxes in its own frame (x to his LEFT, z ahead along the run, y up from the floor) or, for things that move by themselves, as balls in the world.
// Over it, under it, round it, onto it: whatever leaves clear air between him and it is right.
import * as THREE from 'three';
import { Hazard } from '../game/hazards.js';
import { KINDS } from '../game/debris.js';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET, VFACET_MANY } from '../world/facetprops.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease } from '../engine/util.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const TAU = Math.PI * 2, H2 = Math.PI / 2, GRAV = 105;
/** a movable thing's mesh, from a builder function */
export const mesh = (fn, shadow = true) => { const b = new FacetBuilder(); fn(b); const m = b.mesh(VFACET); m.castShadow = shadow; m.receiveShadow = true; m.layers.enable(3); return m; };
/** a debris kind as a mesh of its own (hanging on its hook, standing on a shelf - before it falls) */
export const propMesh = (name, scale = 1) => { const m = mesh((b) => KINDS[name].build(b)); m.scale.setScalar(scale); return m; };
export const win = (t, a, b, up = 0.1, down = 0.1) => smooth((t - a) / up) * (1 - smooth((t - (b - down)) / down));

/** what of him can be hit: a little less than there is of him (a near miss is a dodge) */
export const BODY = { w: 0.44, feet: 0.34, stand: 1.3, flat: 0.62, nose: 0.7, tail: 0.5 };
const NEAR = { still: 0.42, live: 1.15 };      // passed this close: a close shave (a thing that only stands there has to be brushed)
const REACH = 0.75;      // he gets onto a top this much above his feet: his forepaws do the rest
const _f = {}, _v = V();

/** how much clear air there is between him and a box (below 0: he is in it). x: his place across (+ right), y: his feet, h: his height */
const clearOf = (b, x, y, h, w = BODY.w) => Math.max(b.x0 - x - w, x - b.x1 - w, y + BODY.feet - b.y1, b.y0 - y - h);
/** which of the three lines a set of boxes takes from a rat running on the floor - and what kind of move gets past it when it takes all three */
export function readBoxes(boxes, lw = L.lane, w = BODY.w) {
  const lanes = []; let top = 0, bottom = 9;
  for (const l of [-1, 0, 1]) { const x = l * lw; let hit = false; for (const b of boxes) if (b.x0 - w - 0.1 < x && b.x1 + w + 0.1 > x && b.y1 > BODY.feet && b.y0 < BODY.stand) { hit = true; top = Math.max(top, b.y1); bottom = Math.min(bottom, b.y0); } if (hit) lanes.push(l); }
  return { lanes, kind: lanes.length < 3 ? 'lane' : bottom >= BODY.flat ? 'high' : top <= 2.5 ? 'low' : 'lane' };
}

/**
 * Something solid in his way: standing, lying, falling over, rolling. o: {
 *   s, lat (where its own origin is across the way, + his right), yaw, mesh, boxes: [{ x0, x1, y0, y1, z0, z1, top, ramp }] in its own frame (none: the mesh's own box),
 *     top: he can stand on it. ramp: [y at z0, y at z1] - a slope he runs up; launch: the leap it gives him off its end (s)
 *   move(tti, root, dt): it does something (then boxes may be a function of tti)
 *   soft: it does not stop him - he goes through it (smash(game, clip) is called once)
 *   lanes / kind: what the tools should think of it (worked out from the boxes when left out) }
 */
export class Solid extends Hazard {
  constructor(game, path, o) {
    super({ type: 'solid', aim: 'fixed', marker: false, still: !o.move, noReact: true, lead: 130, linger: 40, tele: 1.15, lockAt: 1.15, slow: false, slowScale: 1, fail: 'bonk', ...o, sHit: o.s, kind: 'lane', lanes: [] });
    this.game = game; this.path = path; this.at = path.at(o.s, {}); this.lat = o.lat ?? 0; this.lw = path.lw || L.lane; this.half = path.half || BODY.w;      // (a wider way, something wide under him: the path knows)
    this.root = new THREE.Group(); this.place(); this.root.visible = !!o.always; game.scene.add(this.root);
    if (o.mesh) { this.mesh = o.mesh; this.root.add(o.mesh); }
    if (!o.boxes && o.mesh) { if (!o.mesh.geometry.boundingBox) o.mesh.geometry.computeBoundingBox(); const b = o.mesh.geometry.boundingBox; this.boxes = [{ x0: b.min.x + 0.12, x1: b.max.x - 0.12, y0: b.min.y, y1: b.max.y, z0: b.min.z + 0.12, z1: b.max.z - 0.12, top: o.top }]; }
    this.read(); if (o.kind) this.kind = o.kind; if (o.lanes) this.lanes = o.lanes; this.baseLanes = this.lanes.slice(); this.coilAt = this.kind === 'low' ? 0.3 : 0; this.closest = 9;
  }
  place() { const f = this.path.at(this.sHit, this.at); this.root.position.set(f.x + f.rx * this.lat, f.y, f.z + f.rz * this.lat); this.root.rotation.y = f.heading + (this.yaw || 0); }
  /** its boxes just now, in the run's frame: x to his right from the middle of the way, z ahead from sHit */
  bodies(tti = 0) {
    const src = typeof this.boxes === 'function' ? this.boxes(tti) : this.boxes, out = this._b || (this._b = []); out.length = 0;
    for (const b of src || []) out.push({ x0: this.lat - b.x1, x1: this.lat - b.x0, y0: b.y0 ?? 0, y1: b.y1, z0: b.z0, z1: b.z1, top: b.top, ramp: b.ramp, launch: b.launch, b });
    return out;
  }
  read() { const B = this.bodies(0), r = readBoxes(B.filter((b) => !b.ramp), this.lw, this.half); this.lanes = r.lanes; this.kind = r.kind; let z0 = 0, z1 = 0; for (const b of B) { z0 = Math.min(z0, b.z0); z1 = Math.max(z1, b.z1); } this.zone = [-z0 + BODY.nose, z1 + BODY.tail]; }
  onShow() { this.root.visible = true; } onHide() { this.root.visible = !!this.always; }
  onReset(game) { this.closest = 9; this.done = false; this.root.visible = !!this.always; if (this.mesh) { this.mesh.visible = true; this.mesh.position.set(0, 0, 0); this.mesh.rotation.set(0, 0, 0); } this.restore?.(game); }
  /** what is under his feet here: the top of it, if he can be up there (null: nothing) */
  floorAt(pl, s) {
    let y = null; const z = s - this.sHit;
    for (const b of this.bodies((this.sHit - s) / 17)) {
      if (!(b.top || b.ramp) || z < b.z0 - 0.5 || z > b.z1 + 0.35 || pl.x < b.x0 - 0.35 || pl.x > b.x1 + 0.35) continue;
      const h = b.ramp ? lerp(b.ramp[0], b.ramp[1], clamp((z - b.z0) / (b.z1 - b.z0))) : b.y1;
      if (pl.y >= h - (b.ramp ? 1.1 : REACH)) { if (y === null || h > y) { y = h; this.on = b; } }
    }
    return y;
  }
  update(s, dt, game, clip) {
    if (this.off) return null;
    const tti = (this.sHit - s) / clip.speed, pl = game.player;
    if (s < this.sHit - this.lead || s > this.sHit + this.linger) { if (this.active) { this.active = false; this.onHide(game); } return null; }
    if (!this.active) { this.active = true; this.onShow(game, clip); }
    this.locked = true; this.move?.(tti, this.root, dt, game); this.anim?.(tti, dt, game, clip);
    if (!this.impacted && tti <= 0) { this.impacted = true; this.onImpact?.(game, clip); }
    if (this.passed) return null;
    const B = this.bodies(tti), z = s - this.sHit, h = pl.sliding ? BODY.flat : BODY.stand; let past = true;
    for (const b of B) {
      if (z < b.z1 + BODY.tail) past = false;
      if (z < b.z0 - BODY.nose || z > b.z1 + BODY.tail) continue;
      if (b.y1 < 2.5 && pl.air) pl.overLow = true; if (b.y0 > 0.5 && pl.sliding && pl.x > b.x0 - 0.6 && pl.x < b.x1 + 0.6) pl.hold = true;      // (over it: a dive waits for the landing. Under it: he stays down till he is through)
      if (b.ramp) continue;
      const c = b.top && pl.y >= b.y1 - REACH ? 9 : clearOf(b, pl.x, pl.y, h, this.half);
      if (c < this.closest) this.closest = c;
      if (c < 0 && !this.done) {
        this.done = true;
        if (this.soft) { this.smash?.(game, clip); return null; }
        this.failCount++; game.fail(this.fail, { hazard: this, how: this.how }); return null;
      }
    }
    if (past) { this.passed = true; game.seen[this.type] = true; this.onPass?.(game, clip); return null; }
    if (this.soft || !this.lanes.length) return null;
    if (tti < this.tele && tti > -0.05) { const need = this.kind === 'lane' ? 'lane' : this.kind === 'low' ? 'up' : 'down', dang = this.kind === 'lane' ? this.lanes.includes(pl.lane) : this.kind === 'low' ? !pl.air : !pl.sliding; return { blocked: this.kind === 'lane' ? this.lanes : null, hot: z >= -this.zone[0], danger: dang, need, slow: 1 }; }
    if (this.kind === 'lane' && z < this.zone[1] && tti < this.tele + 0.7) return { blocked: this.lanes, hot: tti < 0, danger: false };
    return null;
  }
  /** (Game.passedThreat) was that a close shave? */
  get close() { return this.closest < (this.still ? NEAR.still : NEAR.live) && this.closest > -0.5; }
}

/**
 * SOMETHING THAT FALLS: it hangs / stands up there, it goes - and from then on it is a real body: it comes down where its weight takes it, rings, rolls,
 * lies there. o: { s, lat: where it comes down, name (debris KINDS), y: how high it hangs, land: s before he is there, scale, drift: how far across / along
 * it swings out of its place on the way (V), wind(tti): how it moves on its hook before it goes, hang: a mesh of the caller's own, onGo(game) }
 */
export class Falling extends Hazard {
  constructor(game, path, o) {
    super({ type: 'falling', aim: 'fixed', marker: false, noReact: true, noUD: true, lead: 90, linger: 30, tele: 1.15, lockAt: 1.15, land: 0.42, scale: 1, y: 24, slow: false, slowScale: 1, fail: 'squash', how: 'flat', ...o, sHit: o.s, kind: 'lane', lanes: [0] });
    this.game = game; this.path = path; const K = KINDS[o.name], f = path.at(o.s, {}); this.f = f; this.R = (K.round === 'ball' ? K.r : K.round === 'disc' ? K.r : Math.max(K.box[0], K.box[2])) * this.scale; this.hy = (K.round === 'ball' ? K.r : K.round === 'disc' ? K.h / 2 : K.box[1]) * this.scale;
    const lat = o.lat ?? 0, lw = path.lw || L.lane; this.half = path.half || BODY.w; this.lanes = [-1, 0, 1].filter((l) => Math.abs(l * lw - lat) < this.R * 0.85 + this.half); this.baseLanes = this.lanes.slice(); this.zone = [this.R + 0.6, this.R + 0.4]; this.lat = lat;
    this.to = V(f.x + f.rx * lat, f.y + this.hy, f.z + f.rz * lat); const d = o.drift || V(); this.from = V(this.to.x + f.rx * d.x + f.fx * d.z, this.y, this.to.z + f.rz * d.x + f.fz * d.z);
    this.tf = Math.sqrt((2 * (this.y - this.to.y)) / GRAV); this.body = null; this.closest = 9;
    this.hang = o.hang || propMesh(o.name, this.scale); this.hang.visible = !!o.always; if (!o.hang) game.scene.add(this.hang); this.q0 = o.q0 || new THREE.Quaternion(); this.hang.position.copy(this.from); this.hang.quaternion.copy(this.q0); game.debris?.warm([o.name]); if (K.breaks) game.debris?.warm([K.breaks[0]]);
  }
  onReset(game, passed) { this.closest = 9; this.done = false; this.body = null; this.gone = passed; if (this.hang) { this.hang.visible = !!this.always && !passed; this.hang.position.copy(this.from); this.hang.quaternion.copy(this.q0); } }      // (it hangs in its place from the first picture of the game, long before its scene)
  onShow() { if (!this.gone) this.hang.visible = true; } onHide() { if (!this.always) this.hang.visible = false; }
  update(s, dt, game, clip) {
    if (this.off) return null;
    const tti = (this.sHit - s) / clip.speed, pl = game.player;
    if (s < this.sHit - this.lead || s > this.sHit + this.linger) { if (this.active) { this.active = false; this.onHide(game); } return null; }
    if (!this.active) { this.active = true; this.onShow(game); }
    this.locked = true;
    const f = this.f;
    if (!this.gone) {
      const w = this.wind ? this.wind(tti) : { x: 0, z: 0 }, h = this.hang; h.position.copy(this.from); h.quaternion.copy(this.q0); h.rotateX(w.z || 0); h.rotateZ(w.x || 0);
      if (tti <= this.land + this.tf) {
        this.gone = true; h.visible = false; const T = Math.max(0.05, tti - this.land), v = V((this.to.x - h.position.x) / T, (this.to.y - h.position.y) / T + 0.5 * GRAV * T, (this.to.z - h.position.z) / T), D = game.debris;
        this.body = D.spawn(this.name, h.position, v, V((D.rnd() - 0.5) * 7, (D.rnd() - 0.5) * 6, (D.rnd() - 0.5) * 7), { q: h.quaternion, scale: this.scale, threat: true, soft: 0.6, whole: this.whole, onLand: (b) => { const l = (b.v.x * f.rx + b.v.z * f.rz) * 0.92; b.v.x -= f.rx * l; b.v.z -= f.rz * l; const e = (b.w.x * f.fx + b.w.z * f.fz) * 0.96; b.w.x -= f.fx * e; b.w.z -= f.fz * e; const al = b.v.x * f.fx + b.v.z * f.fz, to = Math.min(al, -5) - al, q = (b.w.x * f.rx + b.w.z * f.rz) * 0.85; b.v.x += f.fx * to; b.v.z += f.fz * to; b.w.x -= f.rx * q; b.w.z -= f.rz * q; b.w.multiplyScalar(0.6);      /* (... and towards him, never along with him) */      /* (it rolls on along the way, in the line it came down in: what he has got past stays past) */ game.fx.dust(this.to.x, 0, this.to.z, 6, 4, 0.7); if (game.state === 'play') game.nearMiss(this.to.x, this.to.z, 0.62); } });
        this.onGo?.(game);
      }
    } else if (this.body?.on && this.body.p.y > 2.5) game.markers.shade(this.body.p.x, this.body.p.y, this.body.p.z, this.R * 0.8, 0, 26);
    if (this.passed) return null;
    const b = this.body, p = game.mouse.root.position;
    if (b?.on) {
      const f = clip.frame, dx = b.p.x - p.x, dz = b.p.z - p.z, a = dx * f.fx + dz * f.fz, l = dx * f.rx + dz * f.rz, r = this.R * 0.82, hy = Math.min(this.R, this.hy + 0.4), ly = f.y + pl.y;
      const c = Math.max(Math.abs(l) - r - this.half, a - r - BODY.nose, -a - r * 0.4, ly + BODY.feet - (b.p.y + hy), b.p.y - hy - ly - (pl.sliding ? BODY.flat : BODY.stand));
      if (Math.abs(a) < r + 1.2) this.closest = Math.min(this.closest, c);
      if (c < 0 && !this.done) { this.done = true; this.failCount++; game.fail(this.fail, { hazard: this, how: b.v.y < -12 ? 'flat' : 'spin' }); return null; }
      if (a < -r - 1.2) { this.passed = true; this.onPass?.(game, clip); return null; }
    } else if (s > this.sHit + this.zone[1]) { this.passed = true; return null; }
    if (tti < this.tele && tti > -0.05) return { blocked: this.lanes, hot: tti < this.land, danger: this.lanes.includes(pl.lane), need: 'lane', slow: 1 };
    return tti > 0 && tti < this.tele + 0.7 ? { blocked: this.lanes, hot: false, danger: false } : null;
  }
  get close() { return this.closest < NEAR.live && this.closest > -0.5; }
}

/**
 * A PERSON'S BLOW: a hand, a pan, a rolling pin, a foot - where it really is, frame by frame. o: { s, lanes, kind, body(): [{ a: V, b: V, r }] the parts of it that hurt, in the
 * world (a capsule each) - or null while it is not dangerous, perform(tti, dt, game, clip): the acting }
 */
export class Blow extends Hazard {
  constructor(game, path, o) { super({ type: 'blow', aim: 'fixed', marker: false, lead: 60, linger: 40, tele: 1.1, lockAt: 1.1, zone: [1.2, 1.2], fail: 'squash', slow: false, slowScale: 1, ...o, sHit: o.s }); this.game = game; this.path = path; this.half = path.half || BODY.w; this.closest = 9; }
  onReset() { this.closest = 9; this.done = false; this.restore?.(); }
  update(s, dt, game, clip) {
    if (this.off) return null;
    const tti = (this.sHit - s) / clip.speed, pl = game.player;
    if (s < this.sHit - this.lead || s > this.sHit + this.linger) { if (this.active) { this.active = false; this.onHide?.(game); } return null; }
    if (!this.active) { this.active = true; this.onShow?.(game, clip); }
    if (!this.locked && tti <= this.lockAt) { this.locked = true; this.lanes = this.pickLanes(pl.lane, game.rng); this.onLock?.(game, clip); }
    this.perform?.(tti, dt, game, clip);
    if (!this.impacted && tti <= 0) { this.impacted = true; this.onImpact?.(game, clip); }
    if (this.passed) return null;
    const f = clip.frame, p = game.mouse.root.position, h = pl.sliding ? BODY.flat : BODY.stand;
    for (const k of this.body?.(tti) || []) {
      // (a capsule against him: looked at in a few places along it - near enough at this size)
      const n = Math.max(1, Math.ceil(k.a.distanceTo(k.b) / Math.max(0.3, k.r)));
      for (let i = 0; i <= n; i++) {
        _v.lerpVectors(k.a, k.b, i / n); const dx = _v.x - p.x, dz = _v.z - p.z, a = dx * f.fx + dz * f.fz, l = dx * f.rx + dz * f.rz, ly = f.y + pl.y;
        const c = Math.max(Math.abs(l) - k.r - this.half, a - k.r - BODY.nose, -a - k.r - BODY.tail, ly + BODY.feet - (_v.y + k.r), _v.y - k.r - ly - h);
        if (c < this.closest) this.closest = c;
        if (c < 0 && !this.done) { this.done = true; this.failCount++; game.fail(this.fail, { hazard: this, how: this.how }); return null; }
      }
    }
    if (s > this.sHit + this.zone[1]) { this.passed = true; game.seen[this.type] = true; this.onPass?.(game, clip); return null; }
    if (!this.locked) return null;
    if (this.kind === 'high' && pl.sliding && Math.abs(tti) < 0.25) pl.hold = true; if (this.kind === 'low' && pl.air && Math.abs(tti) < 0.4) pl.overLow = true;
    if (tti < this.tele && tti > -0.05) return { blocked: this.kind === 'lane' ? this.lanes : null, hot: tti < 0.12, danger: this.inDanger(pl), need: this.kind === 'lane' ? 'lane' : this.kind === 'low' ? 'up' : 'down', slow: 1 };
    return this.kind === 'lane' && tti > 0 && tti < this.tele + 0.7 ? { blocked: this.lanes, hot: false, danger: false } : null;
  }
  get close() { return this.closest < NEAR.live && this.closest > -0.5; }
}

/** a stack / pyramid / row of things that is one still picture until something goes into it - then every piece of it is a body of its own.
 *  items: [{ name, p: V, q?, scale?, tint? }] in the world */
export class Stack {
  constructor(game, items) {
    this.game = game; this.items = items; this.group = new THREE.Group(); game.scene.add(this.group); this.up = true; const by = {};
    for (const i of items) (by[i.name] ||= []).push(i);
    for (const n in by) {
      const l = by[n], b = new FacetBuilder(); KINDS[n].build(b); const im = new THREE.InstancedMesh(b.build(), VFACET_MANY, l.length), m = new THREE.Matrix4(), s = V(), q = new THREE.Quaternion(), c = new THREE.Color();
      l.forEach((i, k) => { m.compose(i.p, i.q || q, s.setScalar(i.scale || 1)); im.setMatrixAt(k, m); im.setColorAt(k, i.tint ? c.set(i.tint) : c.setRGB(1, 1, 1)); }); im.castShadow = im.receiveShadow = true; im.layers.enable(3); im.frustumCulled = false; this.group.add(im); game.debris?.warm([n]);
    }
  }
  set visible(v) { this.group.visible = v && this.up; this.want = v; }
  reset() { this.up = true; this.group.visible = this.want !== false; }
  /** knocked down: from the point p, pushed along v (units/s) */
  burst(p, v, power = 1) {
    if (!this.up) return; this.up = false; this.group.visible = false; const D = this.game.debris;
    for (const i of this.items) {
      const dx = i.p.x - p.x, dy = i.p.y - p.y, dz = i.p.z - p.z, d = Math.hypot(dx, dy, dz) || 1, k = clamp(1.5 - d / 9, 0.12, 1) * power;
      D.spawn(i.name, i.p, V(v.x * k * 0.8 + (dx / d) * 11 * k, 5 * k + 13 * k * D.rnd(), v.z * k * 0.8 + (dz / d) * 11 * k), V((D.rnd() - 0.5) * 16 * k, (D.rnd() - 0.5) * 12 * k, (D.rnd() - 0.5) * 16 * k), { q: i.q, scale: i.scale, tint: i.tint, whole: i.whole });
    }
  }
}
