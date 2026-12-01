// THE FILM, part 2a (the owner's script, the beats after the bowl): "...there are food trolleys that almost run him over,
// trolley, trolley, trolley ... then a crate full of food, dough, pasta falls, and in slow motion we see things falling off
// the counter while he runs ... then a chair falls and almost hits him". Nothing here moves by itself: every threat is a
// person - a waiter pushing a trolley, a cook recoiling from the rat - and every performance is a function of tti (seconds
// until the moment of danger), so it plays the same at any frame-rate, in slow motion and after a rewind.
import * as THREE from 'three';
import { FacetBuilder } from '../engine/pbr.js';
import { F, VFACET, poly } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { HP } from '../world/human.js';
import { clamp, lerp, smooth, ease, noise1, TAU } from '../engine/util.js';
import { Hazard, ThrowHazard } from './hazards.js';
import { buildCart, FallHazard, RollHazard } from './hazards2.js';
import { lookAt } from './actors.js';
const { C } = PR;

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _f = {}, _g = {}, _a = V(), _b = V();
const meshOf = (fn) => { const b = new FacetBuilder(); fn(b); const m = b.mesh(VFACET); m.castShadow = true; m.receiveShadow = true; return m; };
const bump = (u, a, b, ea, eb = ea) => smooth((u - a) / ea) * (1 - smooth((u - b) / eb));
const WOOD_D = { color: C.woodDark, rough: 0.75, tone: 0.2, jit: 0.03 }, WOOD_L = { color: C.woodLight, rough: 0.7, tone: 0.2, jit: 0.04 };
const BRASS = { color: C.brass, metal: 1, rough: 0.3, tone: 0.26, pair: false, dent: 0.16 };
/** a line over a VISIBLE speaker's head; the voice only if the bubble was shown (one voice at a time) */
export function speak(game, h, role, text, size = 0.7) {
  const hp = h.headPos(_a); const b = game.say(text, hp.x, hp.y + 3, hp.z, { life: 1.0, size, kind: 'shout', lead: true });
  if (b) game.audio?.voice(role, text); return b;
}

// ------------------------------------------------------------------------------------------------ the banquet trolley
// Long, draped in a cloth to the floor at the sides, open at both ends; its bottom shelf sits so low (underside ~1.9) that the
// rat - 2.5 tall on the run - gets under it only flat on his belly. A brass push bar at the back for the waiter.
export function buildBanquet() {
  const g = new THREE.Group(), wheels = [], TOP = 9.6, HEM = 2.4, SH = 1.95, LZ = 7, WX = 4.8;
  g.add(meshOf((b) => {
    b.add(F.tbox(9.6, 0.5, 14, 0.01, 0.01), { pos: [0, TOP, 0], color: 0xf4ecdc, rough: 0.85, tone: 0.1, jit: 0.04 });
    for (const sx of [-WX, WX]) for (let i = 0; i < 6; i++) {
      const z0 = -LZ + i * 14 / 6, z1 = z0 + 14 / 6, o = (i % 2 ? 0.28 : -0.05) * Math.sign(sx), o2 = (i % 2 ? -0.05 : 0.28) * Math.sign(sx);
      poly(b, [[sx, TOP - 0.1, z0], [sx, TOP - 0.1, z1], [sx + o2, HEM, z1], [sx + o, HEM, z0]], { color: i % 2 ? 0xb8201c : 0xcc2e26, rough: 0.9, tone: 0.14, out: [0, 5, 0] });
      poly(b, [[sx, TOP - 0.1, z0], [sx, TOP - 0.1, z1], [sx + o2, HEM - 0.5, z1], [sx + o, HEM - 0.5, z0]], { color: 0x6e1418, rough: 0.9, tone: 0.14, out: [sx * 50, 5, 0] });
      poly(b, [[sx + o, HEM, z0], [sx + o2, HEM, z1], [sx + o2, HEM - 0.5, z1], [sx + o, HEM - 0.5, z0]], { color: 0xf4ecdc, rough: 0.85, tone: 0.1, out: [0, 5, 0] });
    }
    for (const sz of [-LZ, LZ]) for (let i = 0; i < 4; i++) { const xa = -WX + i * 2.4, xb = xa + 2.4, dz = Math.sign(sz) * 0.06; poly(b, [[xa, TOP - 0.1, sz + dz], [xb, TOP - 0.1, sz + dz], [xb, TOP - 1.5 - (i % 2) * 0.3, sz + dz], [(xa + xb) / 2, TOP - 1.9, sz + dz * 3], [xa, TOP - 1.5 - ((i + 1) % 2) * 0.3, sz + dz]], { color: i % 2 ? 0xb8201c : 0xcc2e26, rough: 0.9, tone: 0.14, out: [0, 8.5, 0] }); }
    // the bottom shelf (the one he must get under), crockery on it, brass rails; corner posts
    b.add(F.tbox(9.2, 0.4, 13.4, 0.01, 0.01), { pos: [0, SH + 0.2, 0], ...WOOD_D });
    for (const sz of [-6.6, 6.6]) b.add(F.tbox(9.2, 0.5, 0.34, 0.01, 0.1), { pos: [0, SH + 0.5, sz], ...BRASS });
    for (let i = 0; i < 3; i++) PR.plateStack(b, -3.2 + i * 3.2, SH + 0.4, (i % 2 ? -2 : 2.5), 3 + (i % 2), 1.5);
    for (const sx of [-4.4, 4.4]) for (const sz of [-6.4, 6.4]) b.add(F.tbox(0.45, TOP - SH, 0.45, 0.2), { pos: [sx, (TOP + SH) / 2, sz], ...WOOD_D });
    // a three-tier cake and friends on top
    for (let i = 0; i < 3; i++) { const r = 3.0 - i * 0.8; b.add(F.cyl(r * 0.96, r, 1.7, 8), { pos: [0, TOP + 1.1 + i * 1.8, -1.5], rot: [0, i * 0.4, 0], color: 0xfaf0dc, rough: 0.5, tone: 0.1 }); b.add(F.cyl(r * 1.04, r * 1.07, 0.4, 8, true), { pos: [0, TOP + 1.8 + i * 1.8, -1.5], rot: [0, i * 0.4, 0], color: 0xe2506e, rough: 0.4, tone: 0.24 }); }
    PR.plateStack(b, -2.6, TOP + 0.25, 4, 5, 1.7); PR.plateStack(b, 2.4, TOP + 0.25, 4.2, 3, 1.7);
    for (let i = 0; i < 3; i++) PR.bottle(b, -3.2 + i * 1.1, TOP + 0.25, -5.4, { h: 4.2, color: i % 2 ? C.wine : C.glassG });
    // the push bar on brass brackets (waist high for the waiter)
    PR.beam(b, [-3, TOP + 2.0, LZ + 0.6], [3, TOP + 2.0, LZ + 0.6], 0.45, WOOD_L);
    for (const sx of [-1, 1]) b.add(F.tbox(0.3, 2.4, 0.3, 0.3), { pos: [sx * 2.8, TOP + 1.0, LZ + 0.35], rot: [0.3, 0, 0], ...BRASS });
    // its casters, in the same mesh (one draw call: they hide under the cloth and the shelf, nobody sees them turn)
    for (const [x, z] of [[-4.4, -6.2], [4.4, -6.2], [-4.4, 6.2], [4.4, 6.2]]) { b.push([x, 0.9, z]); PR.wheel(b, 0.9, 0.6); b.pop(); }
  }));
  g.userData = { len: 14, half: 4.8, wheels, barZ: LZ + 0.6, barY: TOP + 2.0, barW: 2.4, back: LZ + 2.9 };
  return g;
}

// ------------------------------------------------------------------------------------------------ a waiter and his trolley
// He walks it in at a waiter's pace on a straight line of his own (through the door, down the aisle), both hands on the bar,
// looking where HE is going; he calls out as he comes (waiter.push / .order), sees the rat late (waiter.react) and swerves.
// Its line at the meeting spot decides the move: beside him = step to the free lane; right over him = belly-slide under it;
// no lanes at all = it only passes (or swerves away), its waiter's reaction makes the next threat.
export class Trolley extends Hazard {
  constructor(game, o) {
    super({ type: 'trolley', kind: 'lane', aim: 'fixed', lanes: [0, 1], tele: 1.0, slowScale: 0.4, fail: 'flat', marker: false, lead: 150, linger: 26,
      v: 7, go: 6, lat: 0, swerve: 0, reactAt: 0.9, callAt: 4, variant: 'A', who: 'waiterA', hop: false, ...o });
    this.game = game;
    const g = this.g = this.variant === 'banquet' ? buildBanquet() : buildCart(this.variant); g.visible = false; game.scene.add(g);
    const U = g.userData; this.len = U.len; this.half = U.half; this.wheels = U.wheels;
    this.zone = [0.8, 0.6 + this.len * 13.5 / (13.5 + this.v)];
    this.back = U.back ?? 8.6; this.barZ = U.barZ ?? 5.95; this.barY = U.barY ?? 14.4; this.barW = U.barW ?? 2.1;
    const h = this.w = typeof this.who === 'function' ? this.who() : game.cast[this.who](); game.scene.add(h.root); h.root.visible = false;
    this.walkPh = 0; this.prevD = null; this.lastD = 0; this.said = 0; this.yaw = 0; this.top = V();
    this.bar = [V(), V()]; this.pole = V(); this.lines = { call: 'PERMESSO!', callRole: 'waiter', react: 'ODDIO, UN TOPO!' };
  }
  onShow() { this.g.visible = true; this.w.root.visible = true; }
  onHide() { this.g.visible = false; this.w.root.visible = false; }
  onReset() { this.g.visible = false; this.w.root.visible = false; this.said = 0; this.prevD = null; }
  /** distance he has pushed it, tti seconds before the meeting (he sets off from standstill at tti = go) */
  dist(tti) { const u = Math.max(0, this.go - tti), r = 0.5; return this.v * (u - r + r * Math.exp(-u / r)); }
  anim(tti, dt, game, clip) {
    const f = clip.path.at(this.sHit, _f), mv = tti < this.go ? 1 : 0;
    // its centre: half a trolley beyond the meeting spot at tti = 0 (the front reaches him then), coming at him down the line
    const along = Math.max(this.stopAlong ?? -1e9, this.len / 2 + this.dist(0) - this.dist(tti)), ks = smooth((this.reactAt - tti) / 0.8), lat = this.lat + this.swerve * ks;
    const x = f.x + f.fx * along + f.rx * lat, z = f.z + f.fz * along + f.rz * lat;
    this.g.position.set(x, Math.abs(noise1(tti * 21)) * 0.06 * mv, z);
    this.yaw = f.heading - Math.sign(this.swerve) * 0.3 * bump(this.reactAt - tti, 0, 1.0, 0.3, 0.6);
    this.g.rotation.set(0, this.yaw, noise1(tti * 13 + 3) * 0.015 * mv);
    const dd = this.len / 2 + this.dist(0) - along; for (const w of this.wheels) w.m.rotation.x = -dd / w.r;
    const sx = Math.sin(this.yaw), cz = Math.cos(this.yaw);
    this.top.set(x - sx * (this.len / 2 - 1), 15, z - cz * (this.len / 2 - 1));      // (its front top: where the load slides off)
    // the waiter behind the bar, walking it
    const h = this.w, r = h.root, p = h.pose;
    r.position.set(x + sx * this.back, 0, z + cz * this.back); r.rotation.y = this.yaw + Math.PI;
    const v = dt > 1e-5 ? Math.abs(dd - this.lastD) / dt : 0; this.lastD = dd;
    if (this.prevD === null) this.prevD = dd; this.walkPh += Math.abs(dd - this.prevD) * TAU / 26; this.prevD = dd;
    HP.stand(p, tti); const amt = clamp(v / this.v);
    if (amt > 0.02) HP.walk(p, this.walkPh, 0.85 * amt, 0);
    p.bend += 0.26 + 0.1 * bump(this.go - tti, 0, 0.5, 0.2); p.lean += 0.12 * amt; p.headP -= 0.2; p.headY = 0.25 * Math.sin(tti * 0.9); p.gripL = p.gripR = 1;
    // he sees him late: a jolt, eyes wide, and he hauls it aside
    const see = smooth((this.reactAt + 0.15 - tti) / 0.25) * (1 - smooth((-tti - 1.6) / 0.5));
    if (see > 0.01) { lookAt(h, game.mouse.root.position, 0.8 * see); p.eye = lerp(p.eye, 1.5, see); p.brow = lerp(p.brow, -0.7, see); p.mouth = lerp(p.mouth, 0.9, see); p.y += 0.6 * see * Math.exp(-Math.max(0, this.reactAt - tti) * 5); p.lean -= 0.12 * see; p.headP += 0.3 * see; p.twist += 0.2 * Math.sign(this.swerve || 1) * see; }
    // ... and the one the rat goes under: he shoots out between the waiter's feet - up on one leg, both hands off the bar
    const tFeet = (this.len / 2 + this.back) / (13.5 + this.v), hop = this.hop ? bump(-tti, tFeet - 0.35, tFeet + 0.35, 0.15, 0.3) : 0;
    if (hop > 0) { p.lRp += 0.9 * hop; p.lRk += 1.4 * hop; p.y += 1.2 * hop; p.aLp = lerp(p.aLp, 2.6, hop); p.aRp = lerp(p.aRp, 2.6, hop); p.aLe = lerp(p.aLe, 1.2, hop); p.aRe = lerp(p.aRe, 1.2, hop); p.headP += 0.5 * hop; p.mouth = 1; }
    h.apply(dt);
    if (hop < 0.3) {
      for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; this.bar[i].set(x + sx * this.barZ - cz * s * this.barW, this.barY, z + cz * this.barZ + sx * s * this.barW); }
      for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; this.pole.set(r.position.x - cz * s * 8, 10, r.position.z + sx * s * 8); h.reach(s, this.bar[i], this.pole); }
    } else { h.ikOff(1); h.ikOff(-1); }
    // his calls: once as he comes, once when he sees the rat (only if he is in the picture)
    if (game.state === 'play') {
      if (this.said === 0 && tti < this.callAt && tti > this.callAt - 0.6) { this.said = 1; speak(game, h, this.lines.callRole, this.lines.call); }
      if (this.said <= 1 && tti < this.reactAt && tti > this.reactAt - 0.5) { this.said = 2; speak(game, h, 'waiter', this.lines.react, 0.75); }
    }
    if (mv && tti < 1.2 && tti > -0.8 && Math.random() < 0.2) game.fx.dust(x, 0, z, 1, 1.5, 0.5);
    // nothing huge at the lens: the trolley (and its waiter) are taken out of the frame the moment the camera would be inside them
    const cp = game.app.camera.position, dx = cp.x - x, dz = cp.z - z, al = dx * sx + dz * cz, ac = dx * cz - dz * sx;
    const inCart = Math.abs(al) < this.len / 2 + (this.hop ? 7 : 11) && Math.abs(ac) < this.half + 9, wx = cp.x - r.position.x, wz = cp.z - r.position.z, wd = wx * wx + wz * wz;
    this.g.visible = !inCart; r.visible = this.hop ? wd > 12 * 12 && !(inCart && al > 0) : !inCart && wd > 18 * 18;      // (his arms must never reach into the frame from a body beside the lens)
  }
  onImpact(game) { if (this.lanes.length) { game.audio?.sfx('cartPass'); game.nearMiss?.(this.g.position.x, this.g.position.z, 0.45); } }
}

// ------------------------------------------------------------------------------------------------ the bread board off the trolley
// The third waiter hauls his trolley out of the way when he sees the rat; the long board of bread on its front slides off,
// flies, slaps down right across the aisle and skids at him: no way round, only over (a crouch held early springs on time).
const BOARD = { kind: 'low', wide: 3, h: 1.0, fail: 'trip', act: 'slide', ahead: 2.0, r: 0.3, tumble: 0.6, snd: 'clatter',
  build: (b) => { b.add(F.tbox(10, 0.45, 2.6, 0.05, 0.06), { pos: [0, 0, 0], ...WOOD_L }); for (let i = 0; i < 3; i++) PR.baguette(b, -3 + i * 3, 0.35, (i - 1) * 0.6, { len: 3.6, ry: 1.57 + (i - 1) * 0.2, s: 1.1 }); PR.loaf(b, 3.6, 0.3, 0.3, { s: 0.8 }); } };
export class BoardThrow extends ThrowHazard {
  setItem() {
    const I = this.def = BOARD; this.item = 'board'; this.type = 'board'; this.kind = 'low'; this.h = I.h; this.fail = I.fail;
    this.tele = this.lowTele ?? 1.2; this.coilAt = 0.3; this.zone = [0.55, 0.6];
    if (!this.mesh) { const m = this.mesh = meshOf(I.build); m.visible = false; m.rotation.order = 'YXZ'; this.game.scene.add(m); this.meshes = { board: m }; }
  }
  onLock(game, clip) {
    const f = clip.path.at(this.sHit, _f);
    this.to.set(f.x, f.y, f.z); this.fw.set(f.fx, 0, f.fz); this.yaw = f.heading;
    this.from.copy(this.source()); this.side.copy(this.to).sub(this.from); this.along = this.side.x * f.fx + this.side.z * f.fz;
    this.side.addScaledVector(this.fw, -this.along).setY(0);
    this.mesh.visible = true; this.landed = false; game.audio?.sfx('plates');
  }
}

// ------------------------------------------------------------------------------------------------ things off the counter
// Each sits on the counter's edge, teeters (seen for a good second), and drops off it - its contact shadow gathering on the
// tiles where it will land - into ONE lane (the crate: two); what is left of it stays on the floor.
const FALLS = {
  flour: { fail: 'flat', mark: [3.4, 3.4], snd: 'thud', build: (b) => PR.sack(b, 0, -1.2, 0, { s: 0.62, color: 0xe2d4b4 }), rest: (b) => { PR.sack(b, 0, 0, 0, { s: 0.6, ry: 1.2, color: 0xe2d4b4 }); PR.flourPile(b, 1.4, 0.02, 0.6, 2.6); } },
  pot: { fail: 'flat', mark: [3.6, 3.6], snd: 'clang', build: (b) => PR.pot(b, 0, -1.4, 0, { r: 2.0, h: 2.6, color: C.copper, seg: 9 }), rest: (b) => { b.push([0, 2.0, 0], [0, 0, 1.45]); PR.pot(b, 0, -1.3, 0, { r: 2.0, h: 2.6, color: C.copper, seg: 9 }); b.pop(); } },
  colander: { fail: 'flat', mark: [3.2, 3.2], snd: 'clang', build: (b) => PR.colander(b, { r: 1.9 }), rest: (b) => PR.colander(b, { r: 1.9 }) },
};
export class CounterFall extends FallHazard {
  constructor(game, o) {
    super(game, { aim: 'fixed', fallT: 0.62, teeter: 1.0, tele: 0.95, slowScale: 0.4, edgeY: 13.0, ...o });
    this.lead = o.lead ?? 48; const D = FALLS[this.item];
    if (D) {
      game.scene.remove(this.mesh, this.rest); this.mesh = meshOf(D.build); this.mesh.visible = false; game.scene.add(this.mesh);
      this.rest = meshOf(D.rest); this.rest.castShadow = false; this.rest.visible = false; game.scene.add(this.rest);
      this.fail = D.fail; this.markerSize = D.mark; this.type = 'fall-' + this.item;
    }
    this.knock = 0;
  }
  onImpact(game) {
    const D = FALLS[this.item]; if (!D) return super.onImpact(game);
    const t = this.to; this.mesh.visible = false; this.rest.visible = true; this.rest.position.set(t.x, t.y, t.z); this.rest.rotation.y = this.heading + 0.7;
    if (this.item === 'flour') game.fx.chunks(t.x, 0.4, t.z, 8, [0.95, 0.92, 0.85], 5, 0.3); else game.fx.sparks(t.x, 0.3, t.z, 6);      // (no flour cloud: it would drift into the lens)
    game.fx.dust(t.x, 0, t.z, 6, 3.5, 0.6); game.director.shake(0.3); game.audio?.sfx(D.snd); game.nearMiss?.(t.x, t.z, 0.6);
  }
}
/** the crate: on the counter top where the cook works, shoved across it by his panic, it hangs over the edge ... and goes */
export class CounterCrate extends CounterFall {
  constructor(game, o) { super(game, { item: 'crate', fallT: 0.7, teeter: 1.1, tele: 1.05, ...o }); this.start = V(); this.slide0 = this.fallT + this.teeter + 0.55; this.lead = 70; this.rest.scale.setScalar(0.6); }
  place(clip) { super.place(clip); const f = clip.path.at(this.sHit, _g); this.start.set(f.x + f.rx * (this.edgeLat + 6), this.from.y, f.z + f.rz * (this.edgeLat + 6)); }
  anim(tti, dt, game, clip) {
    if (!this.placed) return;
    const T0 = this.fallT + this.teeter;
    if (tti > T0) {
      const u = ease.outCubic(clamp((this.slide0 - tti) / (this.slide0 - T0))), m = this.mesh;
      m.position.set(lerp(this.start.x, this.from.x, u), this.from.y + 1.6, lerp(this.start.z, this.from.z, u)); m.rotation.set(0, this.heading + 0.3 * u, 0);
      if (u > 0.02 && u < 0.97 && Math.random() < 0.35) game.fx.dust(m.position.x, this.from.y, m.position.z, 1, 1.2, 0.4);
      return;
    }
    if (!this.creak && tti < T0) { this.creak = true; game.audio?.sfx('cratecreak'); }
    if (tti > T0 + 0.1) this.creak = false;
    super.anim(tti, dt, game, clip);
  }
  onImpact(game) {
    const t = this.to; this.mesh.visible = false; this.rest.visible = true; this.rest.position.set(t.x, t.y, t.z); this.rest.rotation.y = this.heading + 0.5;
    game.fx.dust(t.x, 0, t.z, 6, 3.5, 0.6); game.fx.chunks(t.x, 0.6, t.z, 12, [0.85, 0.7, 0.35], 6, 0.3);
    game.director.shake(0.45); game.audio?.sfx('crash'); game.nearMiss?.(t.x, t.z, 0.9);
  }
}
/** a rolling pin, nudged by the crash, rolls along the counter's edge, drops off it and rolls back down the aisle at him: jump */
export class PinRoll extends RollHazard {
  constructor(game, o) {
    super(game, { tele: 1.2, coilAt: 0.3, h: 1.1, zone: [0.6, 0.6], slowScale: 0.4, lead: 60, ...o });
    game.scene.remove(this.mesh); this.mesh = meshOf((b) => PR.rollingPin(b, { len: 10, r: 0.8 })); this.mesh.visible = false; game.scene.add(this.mesh);
  }
  anim(tti, dt, game, clip) {
    const dropAt = 1.25, fallT = 0.5, m = this.mesh, R = 0.8, sLand = this.sHit + this.vRoll * dropAt;
    if (tti > dropAt) {
      const f = clip.path.at(sLand, _f), u = clamp(1 - (tti - dropAt) / fallT), k = clamp(1 - (tti - dropAt - fallT) / 0.9);
      if (tti > dropAt + fallT) { const roll = 3 * k * k; m.position.set(f.x + f.rx * (this.edgeLat + 3 - roll), 13.0 + R, f.z + f.rz * (this.edgeLat + 3 - roll)); m.rotation.set(-roll / R, f.heading + Math.PI / 2 + Math.sin(tti * 20) * 0.06 * k, 0, 'YXZ'); }
      else { m.position.set(f.x + f.rx * lerp(this.edgeLat, 0, ease.outQuad(u)), lerp(13.0 + R, R, u * u), f.z + f.rz * lerp(this.edgeLat, 0, ease.outQuad(u))); m.rotation.set(u * 5, f.heading + Math.PI / 2 * (1 - u), 0, 'YXZ'); }
      if (tti < dropAt + fallT + 0.9 && tti > dropAt) { const g = clip.path.at(sLand, _g); game.markers.show(g.x, 0, g.z, 1 - (tti - dropAt) / (fallT + 0.9), 9.5, 1.8, -g.heading, 0.6, 0.6); }
    } else {
      if (!this.landed) { this.landed = true; const f = clip.path.at(sLand, _f); game.fx.dust(f.x, 0, f.z, 6, 4); game.audio?.sfx('thunk'); game.director.shake(0.2); }
      const sR = this.sHit + this.vRoll * tti, f = clip.path.at(sR, _f), bounce = Math.abs(Math.sin(Math.max(0, tti - 0.8) * 16)) * Math.max(0, tti - 0.8) * 2.2;
      m.position.set(f.x, R + bounce, f.z); m.rotation.set(-(sR / R), f.heading, 0, 'YXZ');
    }
  }
}

// ------------------------------------------------------------------------------------------------ the chair
// A kitchen chair against the counter; the cook running away ahead of the rat catches it with his hip: it rocks on two legs
// ... and goes over sideways into the aisle, slow, its seat and legs across two lanes. Way out: the third lane.
export class ChairFall extends Hazard {
  constructor(game, o) {
    super({ type: 'chair', kind: 'lane', aim: 'fixed', lanes: [1, 0], fallT: 0.6, teeter: 0.8, tele: 0.95, zone: [1.0, 1.0], fail: 'flat', slowScale: 0.4, marker: false, lead: 70, side: 1, edgeLat: 9.0, ...o });
    this.pivot = new THREE.Group(); this.pivot.rotation.order = 'YXZ';
    const m = meshOf((b) => {
      const SY = 4.6, LW = 1.6;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(F.tbox(0.42, SY, 0.42, 0.15), { pos: [sx * LW, SY / 2, sz * LW], rot: [0, 0, sx * 0.04], ...WOOD_D });
      b.add(F.tbox(3.9, 0.45, 3.9, 0.04, 0.06), { pos: [0, SY + 0.2, 0], ...WOOD_L, color: 0xb0743e });
      for (const sx of [-1, 1]) b.add(F.tbox(0.42, 3.4, 0.42, 0.15), { pos: [sx * LW, SY + 1.9, -LW], ...WOOD_D });
      for (const y of [SY + 1.8, SY + 3.3]) b.add(F.tbox(3.6, 0.7, 0.3, 0.04, 0.04), { pos: [0, y, -LW], ...WOOD_D, color: 0x7a3e22 });
      for (const sz of [-1, 1]) b.add(F.tbox(3.0, 0.28, 0.28, 0.02, 0.02), { pos: [0, 1.6, sz * LW], ...WOOD_D });
    });
    m.position.x = -1.6; this.pivot.add(m); this.pivot.visible = false; game.scene.add(this.pivot);     // (pivoting on its two legs nearest the aisle)
  }
  place(clip) {
    const f = clip.path.at(this.sHit, _f), l = this.side * this.edgeLat;
    this.pivot.position.set(f.x + f.rx * (l - this.side * 1.6), 0, f.z + f.rz * (l - this.side * 1.6)); this.heading = f.heading;
    this.pivot.children[0].position.x = -this.side * 1.6;      // (local +x is the rat's LEFT)
    this.base = { x: f.x + f.rx * this.side * 1.5, z: f.z + f.rz * this.side * 1.5 };
  }
  onReset() { this.pivot.visible = false; this.placed = false; }
  onShow(game, clip) { this.place(clip); this.placed = true; this.pivot.visible = true; }
  onHide() { this.pivot.visible = false; }
  anim(tti, dt, game, clip) {
    if (!this.placed) return;
    const T0 = this.fallT + this.teeter, k = clamp(1 - (tti - this.fallT) / this.teeter);
    const rock = tti > this.fallT ? (tti < T0 ? 0.12 * Math.abs(Math.sin((T0 - tti) * 9)) * (0.5 + k) : 0) : 0;
    const u = tti > this.fallT ? 0 : tti > 0 ? ease.inQuad(1 - tti / this.fallT) : 1;
    const bounce = tti < 0 ? Math.exp(tti * 9) * Math.abs(Math.sin(tti * 22)) * 0.12 : 0;
    this.pivot.rotation.set(0, this.heading, -this.side * (rock + u * (Math.PI / 2) - bounce));
    // where it will land: a long shadow across the two lanes, gathering as it comes down
    if (tti < T0 + 0.2 && tti > -0.1) { const f = clip.path.at(this.sHit, _f), l = this.side * 1.2; game.markers.show(f.x + f.rx * l, 0, f.z + f.rz * l, clamp(1 - tti / (T0 + 0.2)), 9.5, 4.2, -f.heading, u, 0.5); }
    // the lens passes over it after he does: out of the frame then
    const cp = game.app.camera.position, p = this.pivot.position, f2 = clip.path.at(this.sHit, _g), mx = (p.x + f2.x) / 2, mz = (p.z + f2.z) / 2; this.pivot.visible = (cp.x - mx) ** 2 + (cp.z - mz) ** 2 > 11 * 11;
  }
  onImpact(game) { const b = this.base; game.fx.dust(b.x, 0, b.z, 8, 5); game.director.shake(0.4); game.audio?.sfx('chair'); game.nearMiss?.(b.x, b.z, 0.8); }
}

// ------------------------------------------------------------------------------------------------ the cooks at the pasta counter
// One kneads at the counter's near side as the rat tears up the aisle behind him: he sees it, throws up his hands - and drags the
// crate of pasta and dough across the marble and over the edge. Another works the counter's other side; when the rat comes round
// along HIS aisle, he bolts: he runs away ahead of it, elbows flying, and everything on the counter's edge he brushes past teeters
// and goes over behind him - the sack, the pot, and at the end the chair.
export class PanicCook {
  constructor(game, kind, home, yaw = 0) {
    this.game = game; const h = this.h = game.cast[kind](); game.scene.add(h.root); this.home = home.clone(); this.yaw = yaw;
    this.t = Math.random() * 5; this.phase = 0; this.pos = V(); this.said = 0;
  }
  /** cr: crate tti (or null), run: {x, z, yaw, v} while he flees (or null) */
  update(dt, crTti, run) {
    this.t += dt; const h = this.h, p = h.pose, r = h.root, t = this.t; HP.stand(p, t);
    if (run) {
      r.position.set(run.x, 0, run.z); r.rotation.y = run.yaw; this.phase += dt * (4 + 6 * run.v);
      HP.run(p, this.phase, 0.4 + 0.6 * run.v);
      // a man fleeing a rat: arms up and flailing, looking back over his shoulder, mouth wide
      p.aLp = lerp(p.aLp, 2.4 + 0.4 * Math.sin(t * 17), 0.7); p.aRp = lerp(p.aRp, 2.5 + 0.4 * Math.sin(t * 15 + 1), 0.7); p.aLe = 1.1; p.aRe = 1.0; p.aLa = 0.6; p.aRa = 0.6;
      p.headY = -1.0 * run.look; p.twist -= 0.3 * run.look; p.mouth = 1; p.eye = 1.5; p.brow = -0.7;
    } else {
      const tt = crTti ?? 9;
      r.position.copy(this.home); r.rotation.y = this.yaw;
      // at work: kneading, bent over the counter
      const work = smooth((tt - 2.9) / 0.3);
      p.bend = 0.35 * work + 0.1; p.aLp = 1.0 + 0.15 * Math.sin(t * 7) * work; p.aRp = 1.0 + 0.15 * Math.sin(t * 7 + 2) * work; p.aLe = 0.7; p.aRe = 0.7; p.headP += 0.3 * work;
      // he sees it (2.9), recoils with his hands up (2.7 -> 2.35) - the shove - and stands there, hands on his head, as it goes
      const see = 1 - work, shove = bump(tt, 2.2, 2.7, 0.12, 0.15), horror = smooth((2.2 - tt) / 0.3);
      p.eye = lerp(p.eye, 1.5, see); p.brow = lerp(p.brow, -0.7, see); p.mouth = lerp(p.mouth, 0.9, see); p.y += 0.6 * see * Math.exp(-Math.max(0, 2.9 - tt) * 4);
      p.aLp += 1.2 * shove; p.aRp += 1.3 * shove; p.aLe -= 0.5 * shove; p.aRe -= 0.5 * shove; p.lean += 0.25 * shove - 0.2 * see * (1 - shove);
      if (horror > 0) { p.aLp = lerp(p.aLp, 2.7, horror); p.aRp = lerp(p.aRp, 2.7, horror); p.aLe = lerp(p.aLe, 2.0, horror); p.aRe = lerp(p.aRe, 2.0, horror); p.aLa = 0.5 * horror; p.aRa = 0.5 * horror; p.headP += 0.3 * horror; }
      if (see > 0.05) lookAt(h, this.game.mouse.root.position, see);
    }
    h.apply(dt);
  }
}
