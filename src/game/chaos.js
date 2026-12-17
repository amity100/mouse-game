// THE CHAOS (the owner's verdict on the old film: "a chain reaction where one thing leads to another and the character is
// trapped inside the mess, thrown from one place to another"). It takes over the film from the moment the rat is up on the
// prep table and plays, as a pinball, until the "continua..." card:
//   1. NOSE TO NOSE: he lands on the table right where the chef is cooking. A glance, back to the pot, the double-take,
//      "TOPO!!!" - and the chef panics: he flings whatever is in his hand at close range, backs off along the table flailing,
//      his elbow sends things flying off the edge at the rat, he grabs the next thing and flings that too.
//   2. THE BOWL: backed into the end of the table, his elbow bangs the big bowl of vegetables: it flips and catapults the rat
//      (FLING: no input, the lens rides with him, a look at his face at the top, a hard landing) onto the floor beyond the table.
//   3. ON THE FLOOR (round 1 of the owner's new direction): a startled waiter tries to kick him (step aside), then ONE serving
//      trolley comes across his way and its waiter hauls up with it right across (flat under it) - and the run ends at END_X,
//      where the next room's run will take over. (The three trolley crossings and the wheel fling are out: see 03078a7.)
// Every threat is somebody's doing, in the same shot; every performance is a function of where the rat is (s / x) or of the
// clip's clock, so slow motion, rewinds and check-points all agree.
import * as THREE from 'three';
import { RunClip, CineClip } from './game.js';
import { Path, trafficPath } from './path.js';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET, F, poly } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { HP, Human, kickPose } from '../world/human.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, noise1, TAU, mulberry32 } from '../engine/util.js';
import { Hazard, ThrowHazard, THROWN, TS } from './hazards.js';
import { buildCart } from './hazards2.js';
import { lookAt } from './actors.js';
import { buildPanic, swatPose, shout } from './chef.js';
import { buildStoreroom } from './storeroom.js';      // STOREROOM HOOK (1/5)
import { buildDining } from './dining.js';      // DINING HOOK (1/5)
import { buildAlley } from './alley.js';      // ALLEY HOOK (1/4)
import { buildLap } from './lap.js';      // LAP HOOK (1/6): the lap of the kitchen, between the bowl and the traffic
const { C } = PR;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _a = V(), _b = V(), _c = V(), _f = {}, _g = {};
const mesh = (fn) => { const b = new FacetBuilder(); fn(b); const m = b.mesh(VFACET); m.castShadow = true; m.receiveShadow = true; return m; };
const bump = (u, a, b, ea, eb = ea) => smooth((u - a) / ea) * (1 - smooth((u - b) / eb));
const sp = (x, k) => (x / k > 30 ? x : k * Math.log(1 + Math.exp(x / k)));      // a soft max(0, x)

const SP = 17;
const LEAN_CHEF = 5.2, LEAN_COOK = -4.6;      // (the table lens' aim, sideways at its target: towards the chef's side / the cooks')                          // the run on the table and across the floor: much faster than the old film (13.5)
const T = L.A.top, TZ = L.tableZ;

// ------------------------------------------------------------------------------------------------ a trolley crossing his way
// A waiter pushes a loaded trolley ACROSS the rat's path (perpendicular), from one side (side +1 = from the rat's right), at a
// real waiter's pace (HUMAN: ~1.3 m/s). He looks where he is going; HALT s before the rat reaches his line he sees him, jolts
// and hauls up: the trolley's front edge stops at `stop` (its distance from the path's centre on his own side: +1.5 = it
// covers only his side lane, -1.5 = two lanes, -5.6 = right across: go flat under it) - so the gap is settled while the
// player decides. `through`: it never stops (passers-by, never in his way). Afterwards it rolls on. `shove` (0..1, set by a
// scene) = the waiter shoves it on in fright.
const HUMAN = 19, HALT = 0.85;
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sph = new THREE.Sphere();
/** is a figure at (x, z) (radius r, ~human height) anywhere in the picture right now? (then it must not be switched on or off) */
export function inView(game, x, z, r = 14, y = 13) {
  const cam = game.app.camera; _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
  _sph.center.set(x, y, z); _sph.radius = r; return _fr.intersectsSphere(_sph);
}

// Each encounter rolls independently. Only a newly started run chooses
// a seed, so restoring a chapter also restores the props and walking paths.
export function sideRng(game, salt) {
  const seed = game.seed ?? (Number(game.app.params?.get('seed')) || 0);
  return mulberry32((Math.imul(seed, 2654435761) + Math.imul(salt, 40503)) >>> 0);
}

// ------------------------------------------------------------------------------------------------ the banquet trolley, LOW
// (the play pass: the old one stood 9.6 tall under a three-tier cake, and from the chase lens its cloth filled half the frame as
// he went under it.) The same trolley cut down: the top at 6.2, the cloth from there to a hand above the tiles at the sides,
// its bottom shelf just as low (underside ~1.9: only flat on his belly). From the lens he looks over it. A tall brass push bar
// at the back for the waiter, at his hands' height.
const WOOD_D = { color: C.woodDark, rough: 0.75, tone: 0.2, jit: 0.03 }, WOOD_L = { color: C.woodLight, rough: 0.7, tone: 0.2, jit: 0.04 };
const BRASS = { color: C.brass, metal: 1, rough: 0.3, tone: 0.26, pair: false, dent: 0.16 };
export function buildLowBanquet(WX = 4.8, LZ = 7) {      // (WX: half its depth along his run, LZ: half its length across it - the kitchen's serving cart is narrow and long)
  const g = new THREE.Group(), TOP = 6.2, HEM = 4.75, SH = 3.7, BAR = 11.6, nPl = WX > 3 ? 3 : 2, k = LZ / 7, L2 = LZ * 2;
  g.add(mesh((b) => {
    b.add(F.tbox(WX * 2, 0.45, L2, 0.01, 0.01), { pos: [0, TOP, 0], color: 0xf4ecdc, rough: 0.85, tone: 0.1, jit: 0.04 });
    const nP = Math.round(6 * k); for (const sx of [-WX, WX]) for (let i = 0; i < nP; i++) {
      const z0 = -LZ + i * L2 / nP, z1 = z0 + L2 / nP, o = (i % 2 ? 0.24 : -0.05) * Math.sign(sx), o2 = (i % 2 ? -0.05 : 0.24) * Math.sign(sx);
      poly(b, [[sx, TOP - 0.1, z0], [sx, TOP - 0.1, z1], [sx + o2, HEM, z1], [sx + o, HEM, z0]], { color: i % 2 ? 0xb8201c : 0xcc2e26, rough: 0.9, tone: 0.14, out: [0, 4, 0] });
      poly(b, [[sx, TOP - 0.1, z0], [sx, TOP - 0.1, z1], [sx + o2, HEM - 0.45, z1], [sx + o, HEM - 0.45, z0]], { color: 0x6e1418, rough: 0.9, tone: 0.14, out: [sx * 50, 4, 0] });
      poly(b, [[sx + o, HEM, z0], [sx + o2, HEM, z1], [sx + o2, HEM - 0.45, z1], [sx + o, HEM - 0.45, z0]], { color: 0xf4ecdc, rough: 0.85, tone: 0.1, out: [0, 4, 0] });
    }
    for (const sz of [-LZ, LZ]) for (let i = 0; i < 4; i++) { const xa = -WX + i * WX / 2, xb = xa + WX / 2, dz = Math.sign(sz) * 0.06; poly(b, [[xa, TOP - 0.1, sz + dz], [xb, TOP - 0.1, sz + dz], [xb, TOP - 1.2 - (i % 2) * 0.25, sz + dz], [(xa + xb) / 2, TOP - 1.5, sz + dz * 3], [xa, TOP - 1.2 - ((i + 1) % 2) * 0.25, sz + dz]], { color: i % 2 ? 0xb8201c : 0xcc2e26, rough: 0.9, tone: 0.14, out: [0, 5, 0] }); }
    // the bottom shelf he has to get under, crockery on it, brass rails; corner posts
    b.add(F.tbox(WX * 2 - 0.4, 0.4, L2 - 0.6, 0.01, 0.01), { pos: [0, SH + 0.2, 0], ...WOOD_D });
    for (const sz of [-LZ + 0.4, LZ - 0.4]) b.add(F.tbox(WX * 2 - 0.4, 0.5, 0.34, 0.01, 0.1), { pos: [0, SH + 0.5, sz], ...BRASS });
    for (let i = 0; i < nPl; i++) PR.plateStack(b, (i - (nPl - 1) / 2) * (WX > 3 ? 3.2 : 2.2), SH + 0.4, (i % 2 ? -2 : 2.5) * k, 3 + (i % 2), 1.5);
    for (const sx of [-WX + 0.4, WX - 0.4]) for (const sz of [-LZ + 0.6, LZ - 0.6]) b.add(F.tbox(0.45, TOP - 1.2, 0.45, 0.2), { pos: [sx, (TOP + 1.2) / 2, sz], ...WOOD_D });      // (v76: the cloth is a short valance and the shelf is up under the top - four legs and clear air to the tiles: under it)
    // on top: a little two-tier cake, plates, a few glasses' worth of bottles (low: the lens looks over them)
    for (let i = 0; i < 2; i++) { const r = Math.min(2.3, WX - 0.5) - i * 0.75; b.add(F.cyl(r * 0.96, r, 1.25, 8), { pos: [0, TOP + 0.85 + i * 1.3, -1.5 * k], rot: [0, i * 0.4, 0], color: 0xfaf0dc, rough: 0.5, tone: 0.1 }); b.add(F.cyl(r * 1.04, r * 1.07, 0.32, 8, true), { pos: [0, TOP + 1.35 + i * 1.3, -1.5 * k], rot: [0, i * 0.4, 0], color: 0xe2506e, rough: 0.4, tone: 0.24 }); }
    PR.plateStack(b, -WX * 0.54, TOP + 0.22, 3.6 * k, 4, 1.7); PR.plateStack(b, WX * 0.5, TOP + 0.22, 3.8 * k, 3, 1.7);
    for (let i = 0; i < 2; i++) PR.bottle(b, -WX * 0.62 + i * 1.2, TOP + 0.22, -5.2 * k, { h: 3.4, color: i % 2 ? C.wine : C.glassG });
    // the push bar, up on brass stays at the waiter's hands
    PR.beam(b, [-3, BAR, LZ + 0.6], [3, BAR, LZ + 0.6], 0.45, WOOD_L);
    for (const sx of [-1, 1]) PR.beam(b, [sx * 2.8, TOP, LZ - 0.4], [sx * 2.8, BAR, LZ + 0.6], 0.3, BRASS);
    for (const [x, z] of [[-WX + 0.4, -LZ + 0.8], [WX - 0.4, -LZ + 0.8], [-WX + 0.4, LZ - 0.8], [WX - 0.4, LZ - 0.8]]) { b.push([x, 0.9, z]); PR.wheel(b, 0.9, 0.6); b.pop(); }
  }));
  g.userData = { len: L2, half: WX, wheels: [], barZ: LZ + 0.6, barY: BAR, barW: Math.min(2.4, WX - 0.2), back: LZ + 2.9 };
  return g;
}

export class CrossCart extends Hazard {
  constructor(game, o) {
    super({ type: 'cross', kind: 'lane', aim: 'fixed', lanes: [], tele: 0.95, slowScale: 1, fail: 'flat', marker: false, lead: 64, linger: 14,
      v: HUMAN, halt: HALT, side: 1, stop: 1.5, through: false, range: 99, variant: 'A', who: 'waiterA', ...o });
    this.game = game;
    const walker = this.variant === 'pot' || this.variant === 'plates';      // (a cook hurrying across with a stock-pot / a stack of plates in his arms: no trolley, never in the way)
    const g = this.g = this.variant === 'banquet' ? buildLowBanquet(this.depth ?? 4.8, this.long ?? 7) : walker ? Object.assign(new THREE.Group(), { userData: { len: 2, wheels: [], back: 1 } }) : buildCart('A'); g.visible = false; game.scene.add(g);
    const U = g.userData; this.len = U.len; this.wheels = U.wheels; this.half = this.variant === 'banquet' ? U.half + 0.1 : 3.2;
    for (const w of this.wheels) w.m.castShadow = false;      // (the phone budget: four spinning wheels, no four shadow draws)
    this.zone = this.variant === 'banquet' ? [this.half + 0.9, this.half + 0.3] : [this.half + 1.5, this.half + 0.7];
    this.back = U.back ?? 8.6; this.barZ = U.barZ ?? 5.95; this.barY = U.barY ?? 14.4; this.barW = U.barW ?? 2.1;
    const h = this.w = typeof this.who === 'function' ? this.who() : game.cast[this.who](); game.scene.add(h.root); h.root.visible = false;
    h.root.userData.tag = g.userData.tag = `${this.variant}@${this.sHit}`;      // (for the tools)
    this.walkPh = 0; this.prevA = null; this.said = 0; this.shove = 0; this.bar = [V(), V()]; this.pole = V(); this.lines = { call: null, react: null };
    if (walker) { this.pot = mesh((b) => (this.variant === 'pot' ? PR.pot(b, 0, 0, 0, { r: 2.0, h: 2.6, color: C.copper, seg: 9, lid: true }) : PR.plateStack(b, 0, 0, 0, 6, 1.9))); this.pot.castShadow = false; h.hold(-1, this.pot, [0, -2.4, 2.2], [0, 0, 0]); this.walker = true; }
  }
  onShow(game) { this.g.visible = true; this.w.root.visible = !this.walker || !inView(game || this.game, this.w.root.position.x, this.w.root.position.z); }      // (a passer-by never appears in the picture: he walks into it)
  onHide() { this.g.visible = false; this.w.root.visible = false; }
  onReset() { const on = this.walker && this.w.root.visible; this.g.visible = false; this.w.root.visible = false; this.said = 0; this.prevA = null; this.shove = 0; this._wv = on ? true : undefined; }      // (a passer-by already on his way - pre-rolled by the fling - stays on as the run picks up)
  /** the front edge's distance from the path's centre line on his own side, tti seconds before the rat reaches his line */
  a(tti) {
    if (this.through) return this.stop + this.v * tti;
    // (frozen in fright till the lens has gone by, then on his way; the banquet waiter yanks his trolley back the instant the rat
    // shoots under it, so its cloth is out of the lens' way before the camera gets there)
    const a = this.stop + this.v * sp(tti - this.halt, 0.07) - 0.8 * this.v * sp(-tti - 1.3, 0.15) - 4.6 * this.shove + (this.yank ? (this.yank === true ? 14 : this.yank) * smooth((-tti + 0.02) / (this.yankT ?? 0.42)) : 0);      // (yank: how far he hauls it back, over yankT s)
    return Math.min(a, this.range);      // (from the dish-station side there is no room: he only pushes out from the wall)
  }
  anim(tti, dt, game, clip) {
    const f = clip.path.at(this.sHit, _f), s = this.side, a = this.a(tti), lc = s * (a + this.len / 2);
    const x = f.x + f.rx * lc, z = f.z + f.rz * lc, moving = Math.abs(a - (this.prevA ?? a)) > 1e-4 ? 1 : 0;
    const yaw = Math.atan2(s * f.rx, s * f.rz), sx = Math.sin(yaw), cz = Math.cos(yaw);
    this.g.position.set(x, Math.abs(noise1(tti * 21 + s)) * 0.07 * moving, z);
    const brake = bump(tti, this.halt - 0.45, this.halt + 0.04, 0.1, 0.12) * (this.through ? 0 : 1);
    const tw = this.tow ? -1 : 1;      // (tow: he walks ahead of it and pulls it along behind him - its bar end leads)
    this.g.rotation.set(-0.035 * brake, this.tow ? yaw + Math.PI : yaw, noise1(tti * 13 + 3) * 0.015 * moving);      // (the load lurches as he hauls up)
    for (const w of this.wheels) w.m.rotation.x = -a / w.r * tw;
    // the waiter behind the bar, walking it (towing: ahead of it, one hand back on the bar)
    const h = this.w, r = h.root, p = h.pose;
    r.position.set(x + sx * this.back * tw, 0, z + cz * this.back * tw); r.rotation.y = yaw + Math.PI;
    const da = this.prevA === null ? 0 : Math.abs(a - this.prevA); this.prevA = a;
    const v = dt > 1e-5 ? da / dt : 0; this.walkPh += da * TAU / 21;
    HP.stand(p, tti); const amt = clamp(v / this.v);
    if (amt > 0.02) HP.walk(p, this.walkPh, (this.walker ? 1.15 : 0.9) * amt, this.tow ? 0.7 : 0);
    if (this.walker) { p.aRp = 1.05; p.aRe = 1.25; p.aRa = 0.15; p.aLp = 1.0; p.aLe = 1.3; p.aLa = 0.15; p.headY = 0.3 * Math.sin(tti * 2 + s); p.bend -= 0.26; p.lean -= 0.05; }      // (arms round the pot, eyes on where he is going)
    if (this.tow) { p.lean += 0.08 * amt; p.headY = 0.15 * Math.sin(tti * 1.3 + s); p.gripR = 1; p.gripL = 0.3; }      // (pulling: upright, leaning into the walk, eyes ahead)
    else { p.bend += 0.26; p.lean += 0.12 * amt; p.headP -= 0.15; p.headY = 0.2 * Math.sin(tti * 1.3 + s); p.gripL = p.gripR = 1; }
    // he sees him late: a jolt, eyes wide, leaning back on the bar to haul it up (the banquet waiter: a hop as he shoots under)
    const ts = this.halt + 0.2, see = this.walker ? 0 : smooth((ts - tti) / 0.15) * (1 - smooth((-tti - 1.0) / 0.4));
    if (see > 0.01) { lookAt(h, game.mouse.root.position, 0.9 * see); p.eye = lerp(p.eye, 1.55, see); p.brow = lerp(p.brow, -0.7, see); p.mouth = lerp(p.mouth, 0.9, see); p.y += 0.7 * see * Math.exp(-Math.max(0, ts - tti) * 5); p.lean -= 0.22 * see; p.bend -= 0.1 * see; }
    const hop = this.hopper ? bump(-tti, -0.15, 0.35, 0.1, 0.2) : 0;
    if (hop > 0) { p.lLp += 0.9 * hop; p.lLk += 1.5 * hop; p.y += 1.6 * hop; p.aLp = lerp(p.aLp, 2.6, hop); p.aRp = lerp(p.aRp, 2.7, hop); p.aLe = lerp(p.aLe, 1.0, hop); p.aRe = lerp(p.aRe, 1.0, hop); p.mouth = 1; }
    if (this.shove > 0) { p.lean += 0.3 * this.shove; p.bend += 0.2 * this.shove; p.lRp -= 0.5 * this.shove; p.mouth = 1; p.eye = 1.6; }
    h.apply(dt);
    if (this.walker) { h.ikOff(1); h.ikOff(-1); }
    else if (this.tow) {
      // his right hand back on the bar behind him, at his hip, the elbow down and a little out: the other arm swings with the walk
      // (he faces (-sx, -cz), the trolley is behind him along (sx, cz); his right is (cz, -sx))
      const q = -1, by = this.barY - 1.2; this.bar[0].set(x - sx * this.barZ - cz * q * this.barW * 0.6, by, z - cz * this.barZ + sx * q * this.barW * 0.6);
      this.pole.set(r.position.x + sx * 3 + cz * 5, 6, r.position.z + cz * 3 - sx * 5); h.ikOff(1); h.reach(q, this.bar[0], this.pole);
    } else if (hop < 0.3) {
      for (let i = 0; i < 2; i++) { const q = i ? -1 : 1; this.bar[i].set(x + sx * this.barZ - cz * q * this.barW, this.barY, z + cz * this.barZ + sx * q * this.barW); }
      for (let i = 0; i < 2; i++) { const q = i ? -1 : 1; this.pole.set(r.position.x - cz * q * 8, 10, r.position.z + sx * q * 8); h.reach(q, this.bar[i], this.pole); }
    } else { h.ikOff(1); h.ikOff(-1); }
    // went flat early for the banquet trolley (on sight, as it rolls in): he stays down until he is out the other side
    if (this.kind === 'high' && game.player.sliding && tti > 0 && tti < 1.5) game.player.hold = true;
    if (game.state === 'play') {
      if (this.said === 0 && this.lines.call && tti < 1.5 && tti > 0.9) { this.said = 1; shout(game, h, 'waiter', this.lines.call, 0.7); }      // (shout: the bubble kept inside the frame)
      if (this.said <= 1 && this.lines.react && tti < this.halt && tti > 0) { this.said = 2; shout(game, h, 'waiter', this.lines.react, 0.75); }
    }
    if (moving && tti < 1.4 && tti > -0.6 && Math.random() < 0.25) game.fx.dust(x - f.rx * s * this.len * 0.4, 0, z - f.rz * s * this.len * 0.4, 1, 1.4, 0.5);
    // nothing huge at the lens: the trolley and its waiter leave the frame the moment the camera would be in them
    const cp = game.app.camera.position, dx = cp.x - x, dz = cp.z - z, al = dx * sx + dz * cz, ac = dx * cz - dz * sx;
    const inCart = Math.abs(al) < this.len / 2 + 4.5 && Math.abs(ac) < this.half + 8 && cp.y < 18, wx = cp.x - r.position.x, wz = cp.z - r.position.z;      // (a lens high over it is not in it)
    // (the waiter is taken out of the way of a lens that comes up close to him - but switched off or back on only where he is out
    // of the picture or right at the lens: never a pop at the frame's edge)
    this.g.visible = !inCart;
    if (!this.walker) { const d2 = wx * wx + wz * wz, want = !inCart && d2 > 13 * 13; if (want !== r.visible && (d2 < 9 * 9 || inCart || !inView(game, r.position.x, r.position.z))) r.visible = want; }
    // (offHide: switched off whenever he is wholly out of the picture - the switch is never seen - and back on the moment any of him could be)
    if (this.offHide && !this.walker) r.visible = !inCart && wx * wx + wz * wz > 13 * 13 && inView(game, r.position.x, r.position.z, 7);
    if (this.walker && this._wv === undefined) this._wv = !inView(game, r.position.x, r.position.z);      // (first frame: on only if out of the picture)
    // a passer-by is never switched on or off while he is in the picture (no pops at the frame's edge): he walks in and out of it.
    // (He crosses well ahead of the rat: the lens never comes near him. Only right at the lens - inside him - is he taken out.)
    if (this.walker) { const want = wx * wx + wz * wz > 8 * 8; if (want !== this._wv) { if (!inView(game, r.position.x, r.position.z)) this._wv = want; } r.visible = this._wv ?? false; }
  }
  onImpact(game) { if (this.lanes.length) { game.audio?.sfx('cartPass'); game.nearMiss?.(this.g.position.x, this.g.position.z, 0.5); } }
}

// ------------------------------------------------------------------------------------------------ the passing trolley (round 3)
// (the owner: "someone who is passing there with a trolley anyway, and it looks completely random ... sometimes the trolley is
// more ahead, sometimes more behind, because it's really passing, and the player has to move according to the situation".)
// A waiter towing a low banquet trolley on his own way across the floor (from the pass towards the dish station), at his walking
// pace, whatever the rat does. Only WHEN he passes changes from run to run (seeded, its own dice): his trolley may just have
// cleared the way as the rat gets there (EARLY: nothing to do), its tail may still be over the far lane or two (TAIL1 / TAIL2:
// step aside behind it, or flat under it), or it may be right across all three (FULL: flat under it). Never later than that: a
// trolley that crossed behind the rat would cross between him and the lens (and its waiter, walking ahead of it, through the
// rat's lanes). What is hit is what is seen: the trolley's real place at that instant against the rat's (hits), and the lanes
// the hint and the crumbs use are the ones it really covers while he passes (setPhase).
// stop: where its near (leading) edge is, across the run, as he reaches its line; the classes keep its tail clear of the lanes'
// edges, so it is either plainly over a lane or plainly not.
export const PASS = { EARLY: [-28.5, -26.2], TAIL1: [-24.4, -23.2], TAIL2: [-21.8, -20.4], FULL: [-12.6, -9.8] };
export class PassingCart extends CrossCart {
  constructor(game, o) { super(game, o); this.phase = 'FULL'; this.tt = 9; }
  /** the lateral span (lo, hi) of the trolley across the run, tti s before he reaches its line */
  span(tti, o = this._sp || (this._sp = [0, 0])) { const a = this.a(tti), b = a + this.len; o[0] = this.side > 0 ? a : -b; o[1] = this.side > 0 ? b : -a; return o; }
  /** visibly under it: the rat's middle inside the trolley's span (the forgiving test: a whisker inside its ends) */
  covers(x, tti) { const sp = this.span(tti); return x > sp[0] + 0.1 && x < sp[1] - 0.1; }
  hits(pl) { return !pl.sliding && this.covers(pl.x, this.tt); }
  /** this run's moment: the class and the exact stop; the lanes it really covers while he passes (for the hint and the crumbs) */
  setPhase(cls, stop) {
    this.phase = cls; this.stop = stop;
    const z0 = this.zone[0] * 0.72 / SP, z1 = this.zone[1] * 0.72 / SP; this.lanes = [];
    for (const l of [-1, 0, 1]) for (let t = z0; t >= -z1; t -= 0.01) if (this.covers(l * L.lane, t)) { this.lanes.push(l); break; }
    this.halt = cls === 'FULL' ? 0.35 : cls === 'EARLY' ? -9 : 0.15;      // (when he notices the rat behind him: a glance back - he never stops)
  }
  anim(tti, dt, game, clip) { this.tt = tti; super.anim(tti, dt, game, clip); }
  inDanger(pl) { return !pl.sliding && this.lanes.includes(pl.lane); }
}

// ------------------------------------------------------------------------------------------------ the startled waiter's kick
// (round 1, the owner: "a startled waiter: he sees the rat, jumps back in fright and tries to KICK it".) A waiter walking across
// the floor from the side sees the rat come down off the bowl and run at his feet: he stops dead and hops back, hands up (the
// fright) ... then, all nerve, his knee comes up in front of him, the foot cocked (THE CAUSE, 1.4 s ahead: he holds it there,
// hopping in on his other leg to get at it) - and as the rat comes level the leg shoots out and the sole stamps the tiles on the
// rat's lane. Step aside, away from him. It comes down on the lane the rat is in as the knee comes up (or on the middle one when
// the rat is in the far lane, out of his reach) and covers exactly what is seen: that lane and the near lane the leg crosses to
// get there - never the far lane. Where his sole lands is read off his own posed skeleton (measure), so what is hit is what is
// seen. A function of tti like everything else (the bowl fling pre-rolls him), at a man's own speed: a waiter's walk, a hop, a
// kick as quick as a kick.
// (round 2, the owner: "every human motion fully realistic". The startle: a jump back onto his heels, hands up in front of his chest.
// Then he squares up to it - weight back, knees soft, the guard up, eyes on the rat, shuffling in to get at it: the cause, set 1.4 s
// ahead. The kick itself short and sharp: the knee leads up (knee), the leg drives down onto the lane (swing .. down), and the moment
// it has missed he hops back again, out of the lens' way - never a giant at the edge of the frame.)
const KT = { see: 1.4, set: 1.15, up: 1.0, shuffle: 0.5, knee: 0.42, swing: 0.24, down: 0.08, hold: -0.1, away: 0.3 };      // (round 3, the owner: people at natural speed - no guard held for a second: he sees it, hops back, squares up, two quick steps in and kicks; the lane set 1.0 s ahead like everything else)
const FOOT_C = 1.0;      // (the middle of the sole, ahead of the ankle, in his own units)
const K_ANG = 0.55;      // (to kick he turns this far from straight across towards the oncoming rat: he kicks AT it, his knee coming up
                         // seen from the side, and in the narrow portrait frame he is still in the picture as the rat comes level)
export class Kick extends Hazard {
  constructor(game, o) {
    super({ type: 'kick', kind: 'lane', aim: 'player', lockAt: KT.up, tele: KT.up, zone: [1.6, 1.4], fail: 'flat', marker: false, lead: 90, linger: 40, side: 1, who: 'waiterA', ...o });
    this.game = game; this.cause = KT.see;      // (for the tools: from this tti on the cause is in the picture)
    const h = this.w = typeof this.who === 'function' ? this.who() : game.cast[this.who](); game.scene.add(h.root); h.root.visible = false;
    h.root.userData.tag = `kick@${this.sHit}`;
    // his lines (lines.js waiter.kick): a startled cry as he hops back, then "shoo! shoo!" as he stamps; spoken with his own
    // voice (the cast's 'waiterA' -> its voice in audio.js). (lines.see, still rolled by the chaos, is no longer spoken.)
    this.lines = { see: 'ODDIO, UN TOPO!', hop: 'AAH!', stamp: 'SCIÒ! SCIÒ!' }; this.voice = typeof this.who === 'string' ? this.who : 'waiter';
    this.said = 0; this.stamped = false; this.walkPh = 0; this.prevLat = null; this._wv = undefined;
    this.measure();
  }
  /** the kicking leg is the one on the lens' side; where its sole comes down at full stretch, in his own frame (x: his left, z: ahead) */
  measure() {
    const h = this.w, p = h.pose, r = h.root; this.foot = {};
    r.position.set(0, 0, 0); r.rotation.set(0, 0, 0);
    for (const ks of [1, -1]) {
      HP.stand(p, 0); kickPose(p, 1, 1, ks); h.apply(0); r.updateMatrixWorld(true);
      h.j.legs[ks > 0 ? 1 : 0].ankle.getWorldPosition(_a);
      this.foot[ks] = { x: _a.x, y: _a.y, z: _a.z + FOOT_C * h.opt.scale };
    }
    if (this.game.app.params?.has('kickdbg')) console.log(`KICK foot L=${JSON.stringify(this.foot[-1])} R=${JSON.stringify(this.foot[1])}`);
  }
  get ks() { return -this.side; }      // (side +1: he comes from the rat's right, facing across to the left - his left leg is the lens' side)
  pickLanes(lane) { const S = this.side, l = lane === -S ? 0 : lane; return l === S ? [S] : [0, S]; }
  /** the lateral (from the path's centre line, towards his side) where the middle of his sole comes down, for these lanes */
  target(lanes) { const S = this.side; return lanes.length === 1 ? S * (L.lane + 0.2) : S * 0.6; }      // (on the middle lane: a little to his side of its centre, so the toe never reaches the far lane)
  /** how far the lens leans towards him (0..1): from just before the knee comes up until the kick is past (the table's operator does the same for the chef) */
  lean(s) { const tti = (this.sHit - s) / SP; return smooth((KT.see + 0.2 - tti) / 0.4) * (1 - smooth((0.1 - tti) / 0.3)); }      // (let go as he kicks: the lens must not keep him in the picture as it comes up to him)
  /** where he stands, turned K_ANG towards the rat, to put his sole at lateral tgt: {lat, al} (al: along the path from the mark) */
  stance(tgt) {
    const f = this.foot[this.ks], S = this.side, c = Math.cos(K_ANG), sn = Math.sin(K_ANG);
    // (his facing, in the path's right/forward: (-S cos, -sin); his left: (sin, -S cos). The sole's offset from where he stands:
    // f.x along his left + f.z along his facing)
    return { lat: tgt + f.z * S * c - f.x * sn, al: f.x * S * c + f.z * sn };
  }
  onShow(game) { if (this.w.root.visible) { this._wv = true; return; } this._wv = !inView(game || this.game, this.w.root.position.x, this.w.root.position.z) ? true : undefined; this.w.root.visible = !!this._wv; }      // (never switched on in the picture: he walks into it)
  onHide() { this.w.root.visible = false; this._wv = undefined; }
  onReset() { const on = this.w.root.visible; this._wv = on ? true : undefined; this.said = 0; this.stamped = false; this.prevLat = null; }      // (already on his way - pre-rolled by the fling - he stays on as the run picks up)
  anim(tti, dt, game, clip) {
    const S = this.side, f = clip.path.at(this.sHit, _f), h = this.w, p = h.pose, r = h.root, pl = game.player;
    const st0 = this.stance(S * (L.lane + 0.2)), home = Math.abs(st0.lat) + 0.8, back = home + 2.2;
    // where he aims: the rat's lane as he squares up to it (then it is set)
    const aim = this.locked ? this.lanes : this.pickLanes(pl.lane), st = this.stance(this.target(aim));
    // where he is: walking in across the floor ... stopped dead, a jump back ... shuffling in to his kick ... and back again after it
    const walk = HUMAN * sp(tti - KT.see, 0.05), hopB = smooth((KT.see - 0.02 - tti) / 0.24), inn = ease.inOutQuad(clamp((KT.set - tti) / (KT.set - KT.shuffle)));
    const away = ease.outCubic(clamp((KT.hold - tti) / KT.away));
    const lat = lerp(home + walk + (back - home) * hopB, Math.abs(st.lat), inn) + 6.6 * away;
    const al = lerp(st0.al - 4 + 1.2 * hopB, st.al, inn) + 1.6 * away;      // (he walks in down the middle of the south aisle, clear of the pasta counter's corner)
    // facing: straight across as he walks; on seeing it he turns towards it (the way he will kick)
    const turn = smooth((KT.see - 0.05 - tti) / 0.3) * K_ANG * (1 - 0.6 * away), dr = -S * Math.cos(turn), df = -Math.sin(turn), yaw = Math.atan2(dr * f.rx + df * f.fx, dr * f.rz + df * f.fz);
    r.position.set(f.x + f.rx * S * lat + f.fx * al, 0, f.z + f.rz * S * lat + f.fz * al); r.rotation.set(0, yaw, 0);
    // the body: steps over the ground he really covers (the walk, the shuffle in), the fright, the guard, the kick
    const t = this.sHit * 0.37 - tti;
    HP.stand(p, t);
    const dl = this.prevLat === null ? 0 : Math.abs(lat - this.prevLat); this.prevLat = lat; this.walkPh += dl * TAU / (tti > KT.see ? 21 : 9);
    const wk = clamp((tti - KT.see) * 8), sh = bump(tti, KT.shuffle, KT.set, 0.1, 0.12) * clamp(dl / Math.max(dt, 1e-4) / 10);
    if (wk > 0) HP.walk(p, this.walkPh, 0.9 * wk, 1);
    else if (sh > 0.01) HP.walk(p, this.walkPh, 0.45 * sh, 0);      // (short quick steps in)
    p.headY = 0.25 * Math.sin(tti * 1.1) * wk; p.lookY = -0.1;
    const see = smooth((KT.see - tti) / 0.1), jolt = see * Math.exp(-Math.max(0, KT.see - tti) * 7);
    const ready = smooth((KT.set + 0.05 - tti) / 0.2);
    const lift = smooth((KT.knee - tti) / (KT.knee - KT.swing)) * (1 - smooth((KT.hold + 0.02 - tti) / 0.2));
    const swing = ease.inQuad(clamp((KT.swing - tti) / (KT.swing - KT.down))) * (1 - smooth((KT.hold + 0.02 - tti) / 0.2));
    if (see > 0) {
      lookAt(h, game.mouse.root.position, 0.9 * see);
      // the fright: up off his heels and back, the hands snatched up in front of his chest (HP.flinch's guard) ...
      HP.flinch(p, t, see * (1 - ready), jolt, 5.3); p.y += 1.1 * Math.sin(Math.PI * clamp((KT.see - 0.02 - tti) / 0.24)) * (1 - ready);
      // ... then squared up to it: the weight back on his heels, knees soft, the guard still up, chin down at it
      HP.guard(p, t, ready * (1 - swing), 5.3, 0.45); p.y -= 0.45 * ready * (1 - lift); p.lean -= 0.06 * ready; p.lLk += 0.28 * ready * (1 - lift); p.lRk += 0.28 * ready * (1 - lift); p.lLp += 0.1 * ready; p.lRp += 0.1 * ready;
      p.brow = lerp(p.brow, 0.6, ready); p.mouth = lerp(p.mouth, 0.35, ready); p.eye = lerp(p.eye, 1.45, ready);
    }
    kickPose(p, lift, swing, this.ks);
    // after: he hops back out of its way (and the lens'), the hands snatched up again, staring after it
    if (away > 0) {
      const hp = Math.sin(Math.PI * away);
      p.y += 1.2 * hp; p.lLk += 0.4 * hp; p.lRk += 0.5 * hp; p.lLp += 0.15 * hp; p.lRp += 0.2 * hp; p.lean -= 0.08 * hp;
      HP.guard(p, t, away, 5.3, 0.6); lookAt(h, game.mouse.root.position, 0.45 * away); p.headP -= 0.15 * away; p.mouth = lerp(p.mouth, 0.8, away); p.eye = 1.5;
    }
    h.ikOff(1); h.ikOff(-1); h.apply(dt);
    // the stamp
    if (!this.stamped && tti <= KT.down && tti > -0.3) {
      this.stamped = true; const fx = f.x + f.rx * this.target(aim), fz = f.z + f.rz * this.target(aim);
      if (game.state === 'play') { game.audio?.sfx('stomp', 1.0); game.fx.dust(fx, 0, fz, 6, 3.5, 0.6); game.director.shake(0.16); game.nearMiss?.(fx, fz, 0.6); }
      if (game.app.params?.has('kickdbg')) {      // (the check: where the sole really is against the lanes it covers)
        h.j.legs[this.ks > 0 ? 1 : 0].ankle.getWorldPosition(_a); const lat = (q) => ((q.x - f.x) * f.rx + (q.z - f.z) * f.rz) / L.lane, al = (q) => (q.x - f.x) * f.fx + (q.z - f.z) * f.fz;
        _c.set(Math.sin(r.rotation.y), 0, Math.cos(r.rotation.y)); _b.copy(_a).addScaledVector(_c, FOOT_C * 2.2); const heel = _c.multiplyScalar(-0.8).add(_a);
        console.log(`KICK lanes=${this.lanes} pl=${pl.lane} ankle lat=${lat(_a).toFixed(2)} y=${_a.y.toFixed(2)} along=${al(_a).toFixed(2)} | toe lat=${lat(_b).toFixed(2)} heel lat=${lat(heel).toFixed(2)} (lane widths; lanes at -1,0,1, each +-0.5)`);
      }
    }
    if (tti > KT.down + 0.05) this.stamped = false;
    // (his head - where a bubble would hang - is out of the frame at both moments: the lens is low on the rat and he comes in from
    // its edge; then he is heard without a bubble)
    const cry = (text, size) => { if (!shout(game, h, this.voice, text, size)) game.audio?.voice(this.voice, text); };
    if (game.state === 'play' && this.said === 0 && tti < KT.see - 0.05 && tti > KT.set) { this.said = 1; cry(this.lines.hop, 0.7); }
    if (game.state === 'play' && this.said === 1 && tti < KT.swing && tti > KT.hold) { this.said = 2; cry(this.lines.stamp, 0.8); }      // (the first "sciò" lands with the stamp)
    if (tti > KT.see + 0.2) this.said = 0;
    // never switched on or off in the picture: on while he is out of it, off only when the lens comes right up to him
    const cp = game.app.camera.position, wx = cp.x - r.position.x, wz = cp.z - r.position.z, near = wx * wx + wz * wz < 13 * 13;
    if (this._wv === undefined) { if (!inView(game, r.position.x, r.position.z)) this._wv = true; }
    else if (this._wv === near) { if (!inView(game, r.position.x, r.position.z) || wx * wx + wz * wz < 9 * 9) this._wv = !near; }
    if (game.app.params?.has('kickdbg') && this._dv !== this._wv) { this._dv = this._wv; console.log(`KICKVIS tti=${tti.toFixed(2)} wv=${this._wv} d=${Math.sqrt(wx * wx + wz * wz).toFixed(1)} inView=${inView(game, r.position.x, r.position.z)} clip=${game.clip.name} pos=${r.position.x.toFixed(1)},${r.position.z.toFixed(1)} cam=${cp.x.toFixed(1)},${cp.z.toFixed(1)}`); }
    r.visible = !!this._wv;
  }
  onImpact() {}
}

export function buildChaos(game, X) {
  const { chef, bowl, VEG, CAM, WIDE, lowCam, X_SHOCK, X_LAND, crowd } = X;
  const scene = game.scene, mouse = game.mouse, dir = game.director;
  mouse.root.rotation.order = 'YXZ';      // (a fling spins him about his own axes: pitch end over end, whatever way he faces)

  // ================================================================== the chef's station: a pot on the table, his pepper mill / ladle
  // (his station: far enough down the table that, from the play lens, he is a whole figure in the picture when he sees the rat;
  // the pot between the right lane and the table's edge: at this x the rat may already be in the right lane)
  const XC = -7, ZC = -30.3, POT = V(XC + 0.6, T, -36.0);
  scene.add(mesh((b) => { PR.pot(b, POT.x, T, POT.z, { r: 2.0, h: 2.8, color: C.copper, seg: 9, inside: 0x9c2a14 }); PR.cuttingBoard(b, XC + 6.5, T, -36.2, { w: 5, d: 3, ry: 0.1 }); PR.tomato(b, XC + 6, T + 0.4, -36.4, 1.1); PR.onion(b, XC + 7.4, T + 0.3, -35.9, 1.0); }));
  const CH = { t: 0, xr: -999, x: XC, yaw: Math.PI, ph: 0, mode: 'work', tf: 0, said: 0, flipX: 0 };

  // ================================================================== the table run
  const PT = new Path([{ x: X_SHOCK, z: TZ }, { x: 64, z: TZ }], () => T);
  const xOf = (s) => X_SHOCK + s;
  const END_T = 72;
  // THE PANIC (chef.js): the chef as a frightened man, and the three accidents of his panic that the rat has to get past.
  // What is thrown is a real prop: lying on the table, taken in a hand, let go, flying on its own.
  const PN = buildPanic(game, { chef, PT, SP, T, X_LAND, X_SHOCK, XC, ZC, POT, END_T, crowd, quietCrowd: X.quietCrowd, bowl });
  const TH = PN.hazards;
  const place = () => { PN.place(); CH.flipX = PN.chefX(xOf(END_T) + 0.1 * SP); };
  const BOWL0 = V(0, T, -38.0);
  // A ladle balanced on a salad bowl. Stay by the plates or skim under
  // the handle to take a running start into the skid. The bowl itself is
  // outside all three lanes, only the projecting handle can catch him.
  const saladS=63.8;
  const salad=mesh(b=>{
    PR.bowl(b,0,0,0,{r:1.93,h:1.75,color:C.copper,seg:12});
    PR.tomato(b,.57,1.76,.18,.94);PR.onion(b,-.77,1.6,.34,.7);
  });
  salad.position.set(xOf(saladS),T,TZ+6.42);
  const spoon=mesh(b=>PR.ladle(b,0,4.29,0,{s:1.1}));
  spoon.position.set(xOf(saladS),T+1.82,TZ+6.42);
  spoon.rotation.x=-1.53; scene.add(salad,spoon);
  const overhang=new Hazard({
    type:'salad', kind:'high', sHit:saladS, lanes:[1], zone:[.75,.9],
    marker:false, noTrail:true, tele:.88, fail:'trip',
    onReset(){this.rattle=false;spoon.rotation.set(-1.53,0,0);},
    anim(tti,dt,g) {
      if(!this.stumbled||tti>0)return;
      if(!this.rattle){ this.rattle=true; g.audio?.sfx('clang',.65); }
      const t=-tti;
      spoon.rotation.set(-1.53-.28*Math.sin(18*t)*Math.exp(-6*t),-.78*smooth(t/.42),0);
    },
    onPass(g) {
      if(g.player.lane===1 && g.player.sliding) {
        g.reward(); g.audio?.sfx('swish');
      }
    }
  });
  const table = new RunClip(game, {
    name: 'table', path: PT, speed: SP, s1: END_T,
    camKeys: [{ s: 0, ...WIDE }, { s: END_T, ...WIDE }],
    onEnter(g, c) {
      g.quiet = true; mouse.cheeseVisible = true; dir.blend(c.s < 1 ? 0.15 : 0.01); CH.mode = 'table';
      mouse.override = (p) => { p.eye = 1.45; p.brow = -0.55; p.mouth = 0.2; p.lookY = 0.3; p.headP -= 0.1; };
      resetBowl();
    },
    onUpdate(g, c) {
      // THE OPERATOR leans the aim to whoever is about to act: the chef beside the table (his whole figure and his face) - or,
      // for his beat, the cook across it (in place before the shadow of what is coming appears, held until it has landed) -
      // while the rat stays near the middle and the lanes ahead stay in the picture. (A lean, not a pan: a few degrees.)
      const f = c.frame, k = lerp(LEAN_CHEF + 0.5 * clamp(PN.aisle(), -1, 4), LEAN_COOK, PN.cookLean(c.s));      // (and further when he is out in the aisle)
      dir.wantTgt.x += f.rx * k; dir.wantTgt.z += f.rz * k;
    },
  });
  table.hazards.push(...TH,overhang);

  // ================================================================== the bowl and the vegetables
  const resetBowl = () => { BOWL0.x = CH.flipX - 1.6; bowl.position.copy(BOWL0); bowl.rotation.set(0, 0, 0); bowl.visible = true; for (const v of VEG) v.m.visible = false; };
  const VS = VEG.map((v, i) => ({ ...v, p: V(), vel: V(), spin: 3 + (i % 4) * 2 }));

  // ================================================================== 2. the bowl fling: off the table, over its end, onto the floor
  let LAP = null;
  const PX = trafficPath();
  const FL = { hit: 0.12, land: 0.95, dur: 1.42 };
  const P1 = V(), LA = V(), P2 = V(), fdir = V(), camA = {}, camB = {}, fF = {};
  const LANDS = { skid: { land: V(68.5, 0, -45.5), spin: -TAU, turns: -1 }, wall: { land: V(82.5, 0, -47.5), spin: TAU * 0.75, turns: 0 } };
  let land1 = LANDS.skid;
  const ratFace = (p) => { p.eye = 1.7; p.brow = -0.9; p.mouth = 1.0; p.earB = 0.5; };
  const fling1 = new CineClip(game, {
    name: 'bowl', dur: FL.dur, bars: false, dof: 0.25,
    onEnter(g) {
      if(g.storyRules) {
        land1=g.player.lane===1 && !overhang.stumbled ? LANDS.skid : LANDS.wall;
        g.bowlLanding=land1===LANDS.skid?'skid':'wall';
      }
      this.hit = this.down = this.bonk = this.boing = false; g.player.reset(0); mouse.override = null; dir.held(1.4);
      P1.copy(mouse.root.position); PX.at(0, fF); P2.set(fF.x, 0, fF.z); LA.copy(land1.land);
      this.c0 = { px: dir.pos.x, py: dir.pos.y, pz: dir.pos.z, tx: dir.tgt.x, ty: dir.tgt.y, tz: dir.tgt.z };
      playCam(fF, camB, LAP ? LAP.cam0 : CAM); CH.mode = 'flip'; CH.tf = 0;      // (the lap opens tipped up at the chef: the lens lands that way)
    },
    onUpdate(g, c, t, dt) {
      const mp = mouse.root.position; CH.tf = t;
      g.slowTarget = t > 0.42 && t < 0.6 ? 0.4 : 1;      // ("oh no": a breath at the top, on his face)
      if (t < FL.hit) {
        // he runs on into it ...
        const u = t / FL.hit; mp.set(P1.x + SP * t, T, lerp(P1.z, -40.6, u)); mouse.root.rotation.set(0, Math.PI / 2, 0); mouse.setState('run', 0.05); g.mparams.runRate = 26; g.groundY = T;
      } else if (t < FL.land) {
        if (!this.hit) {
          this.hit = true; this.p0 = mp.clone(); fdir.set(LA.x - mp.x, 0, LA.z - mp.z).normalize();
          g.stop(0.05); dir.impact(0.55, -1, 0.2); g.audio?.sfx('clang', 1.2); g.audio?.sfx('squeak'); g.audio?.sfx('veg');
          g.fx.chunks(mp.x, T + 1, mp.z, 14, [0.8, 0.12, 0.05], 9, 0.4); mouse.setState('tumble', 0.04); launchVeg(this.p0);
        }
        // up, end over end (slowest at the top, where we see his face), over the table's end, down onto the tiles
        const u = (t - FL.hit) / (FL.land - FL.hit), p0 = this.p0, e = ease.inOutQuad(u);
        mp.set(lerp(p0.x, LA.x, u), lerp(T + 0.5, 0.45, u * u) + 15 * Math.sin(u * Math.PI) * (1 - 0.25 * u), lerp(p0.z, LA.z, u)); g.groundY = 0;
        const spin = u < 0.5 ? ease.outCubic(u / 0.5) : 1 + ease.inCubic((u - 0.5) / 0.5);
        mouse.root.rotation.set(-TAU * spin, Math.atan2(fdir.x, fdir.z) + land1.spin * 0.3 * smooth((u - 0.6) / 0.4), 0.4 * Math.sin(u * 9) * (1 - bump(u, 0.35, 0.62, 0.08)));      // (square to the lens at the top: his face)
        mouse.override = ratFace;
        if (!this.bonk && t > FL.land - 0.12) { this.bonk = true; g.audio?.sfx('whoosh'); }
      } else {
        if (!this.down) { this.down = true; g.audio?.sfx('thud', 1.2); g.audio?.sfx('fall'); g.fx.dust(LA.x, 0, LA.z, 8, 4); dir.impact(0.75, land1 === LANDS.wall ? -1 : 1, 0.6); g.stop(0.07); mouse.setState('dazed', 0.06); g.fx.stars(LA.x, 1.8, LA.z, 6); }
        // the landing: skid spinning on the tiles (or a ricochet off the wall's stone course) and up, facing the way of the run
        const u = clamp((t - FL.land) / (FL.dur - FL.land - 0.1)), e = ease.outCubic(u), rico = land1 === LANDS.wall;
        if (rico && u < 0.3 && !this.boing) { this.boing = true; g.audio?.sfx('bump'); g.fx.dust(LA.x + 3, 1, LA.z, 4, 2); }
        const hop = rico ? 2.2 * Math.sin(Math.PI * clamp(u / 0.6)) : 0.5 * Math.sin(Math.PI * clamp(u / 0.4));
        mp.set(lerp(LA.x, P2.x, e), hop, lerp(LA.z, P2.z, e)); g.groundY = 0;
        mouse.root.rotation.set(0, lerp(Math.atan2(fdir.x, fdir.z) + land1.spin * 0.3, fF.heading + land1.turns * TAU, e), 0);
        mouse.override = u < 0.6 ? ratFace : null;
        if (u > 0.55) { mouse.setState('run', 0.1); g.mparams.runRate = 26; }
      }
      animVeg(g, t - FL.hit, dt);
      if (LAP && t >= FL.land) { CH.mode = 'hunt'; LAP.pre(g, dt, t - FL.land); }      // (the lap: he is already there, ahead, as the lens comes round behind the rat - the pan going up)
      // the traffic's first beat is already on its way as he lands: the first trolleys and the passer-by roll in on its clock
      if (!LAP) for (const x of FIRST) if (!x.off) { if (!x.active) { x.active = true; x.onShow(g); } x.anim(x.sHit / SP + (FL.dur - t), dt, g, traffic); x.preSaid = x.said; }      // (LAP HOOK (2/6): with the lap between, it rolls them in itself - as he comes round its last corner)      // (from the start of the fling - far off, out of the way - so nothing pops into the shot; a call made here is not made again)
      // THE LENS: rides the throw - chases him, banks, whips round to his face at the top, falls with him, takes the landing,
      // and settles behind him on the floor (facing the new way) in one eased move before the traffic needs a swipe
      if (t < FL.hit) {
        const k = t / FL.hit; freeLerpD(this.c0, this.c0, 0, 46 - 4 * k, -0.04 * k);
      } else if (t < FL.land) {
        const u = (t - FL.hit) / (FL.land - FL.hit), side = land1 === LANDS.wall ? -1 : 1;
        const d = lerp(7, 3.8, smooth((u - 0.62) / 0.3));      // (closing in as he falls: down WITH him, not watching from the table)
        camA.px = mp.x - fdir.x * d - fdir.z * side * 2.5; camA.py = mp.y + 3.2 - 1.5 * u; camA.pz = mp.z - fdir.z * d + fdir.x * side * 2.5;
        if (camA.px < L.A.x1 + 1.5 && camA.pz > L.A.z0 - 2 && camA.pz < L.A.z1 + 2) camA.py = Math.max(camA.py, T + 2.5);      // (it comes over the table's end after him, never through it)
        const ah = 5 * (1 - smooth((u - 0.6) / 0.25));      // (on the way down the lens looks AT him: he must never drop out of the bottom of the frame)
        camA.tx = mp.x + fdir.x * ah; camA.ty = mp.y + 0.3; camA.tz = mp.z + fdir.z * ah;
        // the reaction shot: whipped round in front of him, his face coming at us - and it stays there, falling with him,
        // down to the tiles where he slams in right in front of the lens
        const w = smooth((u - 0.34) / 0.07), fa = lerp(4.6, 5.4, smooth((u - 0.6) / 0.4));
        let qx = Math.min(mp.x + fdir.x * fa + fdir.z * side * 1.4, L.room.x1 - 1.6), qy = Math.max(1.7, mp.y - 0.5 - 1.2 * smooth((u - 0.6) / 0.4)), qz = mp.z + fdir.z * fa - fdir.x * side * 1.4;
        if (qx < L.A.x1 + 1.5 && qz > L.A.z0 - 2 && qz < L.A.z1 + 2) qy = Math.max(qy, T + 2.5);
        camA.px = lerp(camA.px, qx, w); camA.py = lerp(camA.py, qy, w); camA.pz = lerp(camA.pz, qz, w);
        camA.tx = lerp(camA.tx, mp.x, w); camA.ty = lerp(camA.ty, mp.y + 0.8, w); camA.tz = lerp(camA.tz, mp.z, w);
        const k0 = smooth(u / 0.15);      // (from wherever the table left the lens)
        freeLerpD(this.c0, camA, k0, lerp(48, 52, w), side * 0.32 * Math.sin(Math.PI * u) * (1 - w));
        g.focusAt(mp.x, mp.y + 0.8, mp.z);
      } else {
        const u = clamp((t - FL.land) / (FL.dur - FL.land)), e = ease.inOutCubic(clamp((u - 0.1) / 0.9));
        const side = land1 === LANDS.wall ? -1 : 1;
        camA.px = Math.min(LA.x + fdir.x * 5.4 + fdir.z * side * 1.4, L.room.x1 - 1.6); camA.py = 1.7; camA.pz = LA.z + fdir.z * 5.4 - fdir.x * side * 1.4; camA.tx = mp.x; camA.ty = mp.y + 0.8; camA.tz = mp.z;
        freeLerpD(camA, camB, e, lerp(52, (LAP ? LAP.cam0 : CAM).fovH, e), 0);
      }
    },
    onExit(g) { g.slowTarget = 1; mouse.override = null; for (const v of VEG) v.m.visible = false; },
  });
  // the play lens (the rig's CAM frame, exactly) at a path frame: a fling lands the camera there, so the run picks up without a move
  const playCam = (f, o, K = CAM) => { const D = K.dist * 0.8, H = K.height * 0.64; o.px = f.x - f.fx * D; o.py = f.y + H; o.pz = f.z - f.fz * D; o.tx = f.x + f.fx * K.ahead; o.ty = f.y + K.lookY + 0.38; o.tz = f.z + f.fz * K.ahead; return o; };
  const freeLerpD = (a, b, k, fov, roll = 0) => dir.free(lerp(a.px, b.px, k), lerp(a.py, b.py, k), lerp(a.pz, b.pz, k), lerp(a.tx, b.tx, k), lerp(a.ty, b.ty, k), lerp(a.tz, b.tz, k), fov, roll, 90);
  const launchVeg = (p0) => {
    for (const v of VS) { v.p.set(BOWL0.x + Math.cos(v.a) * v.r, T + 2, BOWL0.z + Math.sin(v.a) * v.r); v.vel.set(fdir.x * (14 + v.up * 3) + Math.cos(v.a) * 5, 9 + v.up * 3, fdir.z * (14 + v.up * 3) + Math.sin(v.a) * 5); v.m.visible = true; v.m.position.copy(v.p); }
  };
  const animVeg = (g, tv, dt) => {
    if (tv < 0) return;
    for (const v of VS) {
      if (!v.m.visible) continue;
      v.vel.y -= 38 * dt; v.p.addScaledVector(v.vel, dt);
      const floor = v.p.x > L.A.x1 || v.p.z > L.A.z1 || v.p.z < L.A.z0 ? 0.8 : T + 0.8;
      if (v.p.y < floor) { v.p.y = floor; v.vel.y *= -0.45; v.vel.x *= 0.7; v.vel.z *= 0.7; }
      v.m.position.copy(v.p); v.m.rotation.set(tv * v.spin + v.a, tv * 5, 0);
    }
  };
  // the bowl itself: banged by his elbow, it flips up into the air and comes down upside down on the table, ringing
  const bowlAt = (t) => {
    if (t < FL.hit - 0.06) { bowl.position.copy(BOWL0); bowl.rotation.set(0, 0, 0.12 * smooth(t / 0.06)); return; }
    const u = t - (FL.hit - 0.06), up = Math.max(0, 14 * u - 19 * u * u), done = u > 0.74;
    bowl.position.set(BOWL0.x - 2 * Math.min(u, 0.74), T + (done ? 0 : up), BOWL0.z - 3 * Math.min(u, 0.74)); bowl.rotation.set(-Math.min(u / 0.74, 1) * Math.PI + (done ? 0.12 * Math.sin(u * 30) * Math.exp(-4 * (u - 0.74)) : 0), 0, 0.3 * Math.min(u, 0.74));
    if (done && !bowlAt.rang) { bowlAt.rang = true; game.audio?.sfx('pot'); }
  };

  // ================================================================== 3. ON THE FLOOR (the owner, round 1: the three trolley crossings out)
  // Down off the bowl, on the floor east of the table, south towards the pass. Two things, ~1.45 s apart, each with its cause
  // 1.4 s ahead and each asking for a different move:
  //   KICK     a waiter crossing the floor sees the rat land, hops back in fright - and then lifts his knee, foot cocked, and
  //            kicks at it as it comes level: the sole stamps the rat's lane. Step aside (away from him).
  //   TROLLEY  ONE serving trolley, pushed across the floor from one side or the other (as it happens); the waiter sees the rat
  //            and hauls up with it right across the way, its cloth a hand above the tiles: flat under it.
  // ... and the run ends at END_X, on the floor before the pass, where the next room's run will take over (the wheel fling and
  // its landing are out, as the owner asked: see 03078a7 for them).
  const mkWaiter = (head, scale, skin, hair) => () => { const h = new Human(game.app.models, { body: 'waiter', head, scale, skin, iris: 0x2e1c10, palette: { jacket: 0xf4f1ea, trim: 0x18181c, apron: 0x16161a, trousers: 0x121214, hair }, buttons: null }); game.people.push(h); return h; };
  const waiterB = mkWaiter('cookC', 0.96, 0xa8714c, 0x15100d);
  const END_X = 53.5;      // (the hand-off: path PX and this point do not move)
  const KICK = new Kick(game, { sHit: 24.4, side: 1, who: 'waiterK' });
  // (round 2, the owner: a trolley that PASSES. A waiter crossing the floor at his own walking pace towing a low banquet trolley
  // behind him - its cloth a hand above the tiles - that happens to be right across the rat's way as he gets there: flat under it.
  // Neither stops; on they go, out of the picture. He walks AHEAD of it, so nobody crosses in front of the lens after the rat has gone
  // under (a waiter pushing from behind would): he is over the rat's lanes ~0.35 s before the rat gets there, the trolley right
  // across them while the rat is under it. Narrow, so the rat is out from under it well before END_X.)
  // (round 3: PassingCart - the same waiter and trolley, but WHEN he passes is this run's own: see PASS above. tele 1.3: the hint
  // and the bots' clock - nothing about it is decided late (his walk is his own), and he and his trolley are in the picture from
  // 1.6 s (he comes late) to 2.8 s (he is early) ahead.)
  const CART = new PassingCart(game, { sHit: 47, side: 1, variant: 'banquet', depth: 2.4, long: 9.75, kind: 'high', lanes: [-1, 0, 1], through: true, tow: true, stop: -11.5, tele: 1.3, halt: 0.35, who: waiterB, lead: 70, linger: 40 });
  CART.cause = 1.3;      // (for the tools: when the waiter comes into the picture - set per run in reroll)
  // (no passers-by crossing in front of him any more: the stage is the kicker's, then the trolley's)
  const XH = [KICK, CART], FIRST = [KICK, CART];
  // (the play lens, tipped up a little once he is down on the floor: the waiters here stand and walk a few strides from him, and in
  // the play frame they were cut off at the chest - giants. A little higher aim keeps each one whole while the lanes still read.)
  const TRAFFIC_CAM = [{ s: 0, ...CAM }, { s: 11, ...CAM, lookY: 5.4, fovH: CAM.fovH + 5 },
    { s: 24, ...CAM, lookY: 5.4, fovH: CAM.fovH + 5 }, { s: 39, ...CAM, lookY: 4.2 },
    { s: END_X, ...CAM, lookY: 4.2 }];
  const traffic = new RunClip(game, {
    name: 'traffic', path: PX, speed: SP, s1: END_X,
    camKeys: TRAFFIC_CAM,
    onEnter(g, c) {
      g.quiet = true; mouse.cheeseVisible = true; mouse.override = null; dir.blend(c.s < 1 ? 0.12 : 0.01); CH.mode = 'after'; for (const v of VEG) v.m.visible = false;
      if (!(LAP && g.clips[g.ci - 1] === LAP.clip && c.s < 1 && LAP.handed())) { dir.heading = PX.at(c.s, _g).heading; dir.headingInit = true; dir.latX = 0; dir.latV = 0; }      // (the fling already put the lens behind him: no swing round. LAP HOOK (3/6): off the lap it runs straight on, in his lane)
      for (const x of FIRST) { if (c.s < 1 && x.preSaid) x.said = x.preSaid; x.preSaid = 0; }
    },
    onUpdate(g, c) {
      // THE OPERATOR leans the aim a few degrees towards the waiter for his beat: his knee coming up and the kick stay in the picture
      // ... and towards the waiter coming in with the trolley, so he and it are in the picture 1.4 s ahead (let go as he crosses)
      // (round 3: towards him while he is still out on the side he comes from - wherever his walk has him this run - and back as he crosses)
      const ct = (CART.sHit - c.s) / SP, wl = CART.a(ct) + CART.len / 2 - CART.back, kc = CART.side * clamp(0.35 * wl, 0, 3.5) * smooth((2.4 - ct) / 0.3) * (1 - smooth((0.3 - ct) / 0.3));
      const k = 3.35 * KICK.side * KICK.lean(c.s) + kc, f = c.frame; if (k) { dir.wantTgt.x += f.rx * k; dir.wantTgt.z += f.rz * k; }
      // (... and tipped up a little while he walks across close in front of the rat - the runs where he passes late: he stays a whole man)
      dir.wantTgt.y += 3 * clamp(1 - (Math.abs(wl) - 4) / 10) * bump(ct, 0.25, 1.4, 0.2, 0.25);
    },
  });
  traffic.hazards.push(...XH);

  // ================================================================== the chef, every frame
  const chefPerform = (g, dt) => {
    const h = chef.h, p = h.pose, r = h.root, mp = mouse.root.position; CH.t += dt; const t = CH.t;
    chef.mode = 'cine'; chef.script = null;
    if (CH.mode === 'hunt') { if (g.clip === fling1) bowlAt(CH.tf); else if (bowl.position.y > T + 0.01) bowlAt(9); return; }      // (the lap: the chef is its own - the pan up, and then on his tail. lap.js)
    const xr = CH.mode === 'work' || CH.mode === 'table' ? (mp.y > T - 1 && mp.x > X_LAND - 6 ? mp.x : -999) : CH.xr;
    if (CH.mode === 'work' || CH.mode === 'table') CH.xr = xr;
    const u = (xr - X_LAND) / SP;            // seconds since he landed on the table
    // at his pot, the panic along the table, and his elbow coming back onto the bowl: chef.js (one performance, no cut)
    if (CH.mode === 'work' || CH.mode === 'table' || (CH.mode === 'flip' && CH.tf < FL.hit + 0.06)) {
      const xe = CH.mode === 'flip' ? CH.xr + SP * CH.tf : xr; PN.perform(g, dt, t, (xe - X_LAND) / SP, xe); CH.x = r.position.x;
      if (CH.mode === 'flip') { bowlAt(CH.tf); const cp = g.app.camera.position; r.visible = (cp.x - CH.x) ** 2 + (cp.z - r.position.z) ** 2 > 12 * 12; }
      return;
    }
    HP.stand(p, t);
    let x = XC, z = ZC, yawWant = Math.PI;
    p.bend = 0.06; p.headP += 0.15; p.lookY = -0.3; p.aRp = 0.4; p.aRe = 0.6; p.aRa = 0.3;
    {
      // the flip and after: his hand has just come down on the bowl's rim (chef.js), he cowers from the shower of vegetables
      // ... then stands there, aghast, shaking his fist after it
      const tf = CH.mode === 'flip' ? CH.tf : 9;
      x = CH.flipX; z = ZC + 0.8; yawWant = Math.atan2(BOWL0.x - 8 - x, BOWL0.z - z);
      const el = 1 - smooth((tf - FL.hit - 0.04) / 0.22), cower = bump(tf, FL.hit + 0.08, 1.3, 0.14, 0.4), after = smooth((tf - 1.1) / 0.4);
      HP.guard(p, t, 1 - el, 1.7, 0.6); swatPose(p, el);
      HP.cower(p, cower);
      if (after > 0) { lookAt(h, mp, after); p.aRp = lerp(p.aRp, 1.55 + 0.15 * Math.sin(t * 15), after); p.aRe = lerp(p.aRe, 1.5, after); p.aRa = lerp(p.aRa, 0.3, after); p.aLp = lerp(p.aLp, 0.5, after); p.aLe = lerp(p.aLe, 0.9, after); p.mouth = lerp(p.mouth, 1, after); p.eye = 1.4; }
      if (CH.mode === 'flip') bowlAt(tf); else if (bowl.position.y > T + 0.01) bowlAt(9);
    }
    // turn (quick, panicky) and place
    let dy = yawWant - r.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); r.rotation.set(0, r.rotation.y + dy * (1 - Math.exp(-14 * dt)), 0);
    CH.x = x; r.position.set(x, 0, z);
    if (CH.mode === 'flip') { const cp = g.app.camera.position; r.visible = CH.tf < FL.hit + 0.05 && (cp.x - x) ** 2 + (cp.z - z) ** 2 > 12 * 12; }      // (once the lens rides the fling, no sleeve may wander into it) else if (!r.visible && !h._lensHid) r.visible = true;      // (never a sleeve across the lens while it rides the fling)
    if (chef.holding) chef.show(null);
    h.ikOff(1); h.ikOff(-1); h.apply(dt);
    h.handPos(1, chef.hand);
  };

  // the scream: a breath of slow motion while it hits ("oh no")
  const screamSlow = (g) => {
    const u = (CH.xr - X_LAND) / SP;
    if (CH.mode === 'table' || CH.mode === 'work') { const k = bump(u, 0.58, 0.85, 0.04, 0.08); if (k > 0.01) g.slowTarget = Math.min(g.slowTarget, lerp(1, 0.5, k)); }
  };

  // ================================================================== per frame (called by the story after its clip)
  LAP = game.app.params?.has('nolap') ? null : buildLap(game, { PX, SP, CAM, traffic, FIRST, chef, crowd, CH, sideRng, inView, VEG, LESSON_PROPS: X.LESSON_PROPS, broom: X.broom, climbCrate: X.climbCrate, k1Crates: X.k1Crates });      // LAP HOOK (4/6) (?nolap=1: the film as it was, straight from the bowl to the traffic)
  const SR = buildStoreroom(game, { path: PX, s: END_X, speed: SP, cam: CAM, traffic, LESSON_PROPS: X.LESSON_PROPS, seen: [fling1, traffic, ...(LAP ? [LAP.clip] : [])] });      // STOREROOM HOOK (2/5): the section after the traffic
  const DN = buildDining(game, { speed: SP, cam: CAM, sideRng });      // DINING HOOK (2/5): the section after the storeroom's gap
  const AL = buildAlley(game, { speed: SP, cam: CAM });      // ALLEY HOOK (2/4): out of the back door, up the scaffold, over the roofs
  const clips = [table, fling1, ...(LAP ? [LAP.clip] : []), traffic, ...SR.clips, ...DN.clips, ...AL.clips];      // LAP HOOK (5/6)
  const lensThings = TH.filter((th) => th.mesh);      // (the cook's Smash has no prop of its own: his pin is his)
  const update = (g, dt) => {
    const c = g.clip;
    chefPerform(g, dt);
    if (c === table || c === X.runA) screamSlow(g);
    // a thrown thing he has run past must not swell in front of the lens
    if (c === table) for (const th of lensThings) if (th.mesh.visible && th.locked && th.landed && th.mesh.position.x < mouse.root.position.x - 0.5) th.mesh.visible = false;
    // the dishwasher's corner is the traffic's: he steps out of the way while the rat is down there
    // (... and only while he is out of the picture: he never vanishes in front of us - he is simply not there when we look back)
    const down = c === fling1 || c === traffic || (LAP && c === LAP.clip); if (X.dishW) { const r = X.dishW.h.root; if (r.visible !== !down && (!down || !inView(g, r.position.x, r.position.z))) r.visible = !down; }
    LAP?.update(g, dt);      // LAP HOOK (6/6)
    SR.update(g, dt);      // STOREROOM HOOK (3/5)
    DN.update(g, dt);      // DINING HOOK (3/5)
    AL.update(g, dt);      // ALLEY HOOK (3/4)
  };
  return {
    lapWine: LAP ? LAP.wine : null,
    clips, update, chefPerform, hazards: [...TH,overhang, ...(LAP ? LAP.hazards : []), ...XH, ...SR.hazards, ...DN.hazards, ...AL.hazards], lensPeople: XH.map((x) => x.w), owns: (c) => clips.includes(c), END_X, cookInRun: () => PN.cookInRun(),
    onRunA(g) { CH.mode = 'work'; },
    reset() { CH.mode = 'work'; CH.said = 0; CH.x = XC; bowlAt.rang = false; for (const h of TH) h.reset(-999, game); PN.reset(); place(); resetBowl(); for (const x of XH) x.shove = 0; LAP?.reset(); SR.reset(); DN.reset(); AL.reset(); },      // ALLEY HOOK (4/4)      // STOREROOM HOOK (4/5), DINING HOOK (4/5)
    /** a restart (one hit = back to the start): nothing of the last attempt stays on the floor - every one of them back off-stage */
    restart(g) { for (const h of [...TH, ...XH]) { h.reset(-999, g); h.active = false; h.onHide?.(g); h.preSaid = 0; } LAP?.restart(g); this.reset(); },
    reroll(g) {
      const rng = g.rng, used = new Set();
      // the table (chef.js rolls the panic from these: the same six draws as ever, so the traffic's dice do not move)
      const dr = [rng(), rng.range(-1.2, 1.2), rng(), rng.range(-1.2, 1.2), rng(), rng.range(-1.2, 1.2)];
      PN.RUN.scream = rng() < 0.6 ? 'TOPO!!!' : 'UN TOPO!!!';
      // the floor: which side the waiter who kicks is crossing from, the beats, the calls. (The trolley always comes from the pass
      // side, west: on the dish station's side there is no room for it to roll in from.)
      const ks = KICK.side;      // (he comes from the south aisle's side: on the other, the dishwasher's corner has no room to walk in from)
      KICK.lines.see = rng.pick(['ODDIO, UN TOPO!', 'MADONNA SANTA!']);
      KICK.sHit = KICK.sBase + rng.range(-0.4, 0.4); CART.sHit = KICK.sHit + 24.9 + rng.range(0, 0.6); KICK.failCount = CART.failCount = 0;      // (1.46-1.50 s apart; out from under the trolley ~0.2 s before END_X)
      // (round 3: when the passing waiter gets there - from its own dice, so nothing after it moves: see PASS)
      { const r2 = sideRng(g, 47); r2(); const cls = 'FULL'; CART.setPhase(cls, r2.range(...PASS[cls]));      // (the owner: "it doesn't really cross his way - it has to come when you must go under it": always right across all three)
        let tc = 0.5; while (tc < 3 && CART.side * (CART.a(tc) + CART.len / 2 - CART.back) < 0.315 * (15 + SP * tc) + 3.5) tc += 0.02; CART.cause = tc; }      // (when he comes into the picture from the side, with the lens leaning his way)
      traffic.camKeys = TRAFFIC_CAM;
      CART.lines.call = null; CART.lines.react = rng.pick(['NON NEL MIO CARRELLO!', 'MAMMA MIA, CHE SCHIFO!']);      // (one line: as he sees the rat and hauls up)
      land1 = Math.floor(rng() * 4096) % 2 ? LANDS.wall : LANDS.skid;      // (where the bowl throws him; the low bits: neighbouring seeds' first draws run close together)
      PN.reroll(g, dr); place();
      LAP?.reroll(g);      // (its own stream of dice: nothing after it moves)
      SR.reroll(g);      // STOREROOM HOOK (5/5) (its dice come after all of the chaos's own)
      DN.reroll(g);      // DINING HOOK (5/5) (its own stream of dice)
      g.chaosPick = `${PN.RUN.pick} land=${land1 === LANDS.wall ? 'wall' : 'skid'} kick=${ks > 0 ? 'right' : 'left'} trolley=${CART.phase}:${CART.stop.toFixed(1)}[${CART.lanes}]`;      // (for the tools: which variants this run plays)
    },
  };
}
