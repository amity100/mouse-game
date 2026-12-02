// THE CHAOS (the owner's verdict on the old film: "a chain reaction where one thing leads to another and the character is
// trapped inside the mess, thrown from one place to another"). It takes over the film from the moment the rat is up on the
// prep table and plays, as a pinball, until the "continua..." card:
//   1. NOSE TO NOSE: he lands on the table right where the chef is cooking. A glance, back to the pot, the double-take,
//      "TOPO!!!" - and the chef panics: he flings whatever is in his hand at close range, backs off along the table flailing,
//      his elbow sends things flying off the edge at the rat, he grabs the next thing and flings that too.
//   2. THE BOWL: backed into the end of the table, his elbow bangs the big bowl of vegetables: it flips and catapults the rat
//      (FLING: no input, the lens rides with him, a look at his face at the top, a hard landing) onto the floor beyond the table.
//   3. CROSS TRAFFIC: full service. Waiters push loaded trolleys ACROSS his way from both sides, not at him: each sees him late
//      and hauls up - the gap is where he lives; a banquet trolley rolls on and he must go flat under it.
//   4. The last waiter, in fright, shoves his trolley on: the wheel catches him and spins him across the floor to the pasta
//      counter (FLING). A beat to shake his head. "continua..."
// Every threat is somebody's doing, in the same shot; every performance is a function of where the rat is (s / x) or of the
// clip's clock, so slow motion, rewinds and check-points all agree.
import * as THREE from 'three';
import { RunClip, CineClip } from './game.js';
import { Path } from './path.js';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET, F, poly } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { HP, Human } from '../world/human.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, noise1, TAU } from '../engine/util.js';
import { Hazard, ThrowHazard, THROWN, TS } from './hazards.js';
import { buildCart } from './hazards2.js';
import { lookAt } from './actors.js';
import { speak } from './storypart2.js';
import { buildPanic, swatPose } from './chef.js';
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

// ------------------------------------------------------------------------------------------------ the banquet trolley, LOW
// (the play pass: the old one stood 9.6 tall under a three-tier cake, and from the chase lens its cloth filled half the frame as
// he went under it.) The same trolley cut down: the top at 6.2, the cloth from there to a hand above the tiles at the sides,
// its bottom shelf just as low (underside ~1.9: only flat on his belly). From the lens he looks over it. A tall brass push bar
// at the back for the waiter, at his hands' height.
const WOOD_D = { color: C.woodDark, rough: 0.75, tone: 0.2, jit: 0.03 }, WOOD_L = { color: C.woodLight, rough: 0.7, tone: 0.2, jit: 0.04 };
const BRASS = { color: C.brass, metal: 1, rough: 0.3, tone: 0.26, pair: false, dent: 0.16 };
export function buildLowBanquet(WX = 4.8, LZ = 7) {      // (WX: half its depth along his run, LZ: half its length across it - the kitchen's serving cart is narrow and long)
  const g = new THREE.Group(), TOP = 6.2, HEM = 2.35, SH = 1.95, BAR = 11.6, nPl = WX > 3 ? 3 : 2, k = LZ / 7, L2 = LZ * 2;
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
    for (const sx of [-WX + 0.4, WX - 0.4]) for (const sz of [-LZ + 0.6, LZ - 0.6]) b.add(F.tbox(0.45, TOP - SH, 0.45, 0.2), { pos: [sx, (TOP + SH) / 2, sz], ...WOOD_D });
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
    this.g.rotation.set(-0.035 * brake, yaw, noise1(tti * 13 + 3) * 0.015 * moving);      // (the load lurches as he hauls up)
    for (const w of this.wheels) w.m.rotation.x = -a / w.r;
    // the waiter behind the bar, walking it
    const h = this.w, r = h.root, p = h.pose;
    r.position.set(x + sx * this.back, 0, z + cz * this.back); r.rotation.y = yaw + Math.PI;
    const da = this.prevA === null ? 0 : Math.abs(a - this.prevA); this.prevA = a;
    const v = dt > 1e-5 ? da / dt : 0; this.walkPh += da * TAU / 21;
    HP.stand(p, tti); const amt = clamp(v / this.v);
    if (amt > 0.02) HP.walk(p, this.walkPh, (this.walker ? 1.15 : 0.9) * amt, 0);
    if (this.walker) { p.aRp = 1.05; p.aRe = 1.25; p.aRa = 0.15; p.aLp = 1.0; p.aLe = 1.3; p.aLa = 0.15; p.headY = 0.3 * Math.sin(tti * 2 + s); p.bend -= 0.26; p.lean -= 0.05; }      // (arms round the pot, eyes on where he is going)
    p.bend += 0.26; p.lean += 0.12 * amt; p.headP -= 0.15; p.headY = 0.2 * Math.sin(tti * 1.3 + s); p.gripL = p.gripR = 1;
    // he sees him late: a jolt, eyes wide, leaning back on the bar to haul it up (the banquet waiter: a hop as he shoots under)
    const ts = this.halt + 0.2, see = this.walker ? 0 : smooth((ts - tti) / 0.15) * (1 - smooth((-tti - 1.0) / 0.4));
    if (see > 0.01) { lookAt(h, game.mouse.root.position, 0.9 * see); p.eye = lerp(p.eye, 1.55, see); p.brow = lerp(p.brow, -0.7, see); p.mouth = lerp(p.mouth, 0.9, see); p.y += 0.7 * see * Math.exp(-Math.max(0, ts - tti) * 5); p.lean -= 0.22 * see; p.bend -= 0.1 * see; }
    const hop = this.hopper ? bump(-tti, -0.15, 0.35, 0.1, 0.2) : 0;
    if (hop > 0) { p.lLp += 0.9 * hop; p.lLk += 1.5 * hop; p.y += 1.6 * hop; p.aLp = lerp(p.aLp, 2.6, hop); p.aRp = lerp(p.aRp, 2.7, hop); p.aLe = lerp(p.aLe, 1.0, hop); p.aRe = lerp(p.aRe, 1.0, hop); p.mouth = 1; }
    if (this.shove > 0) { p.lean += 0.3 * this.shove; p.bend += 0.2 * this.shove; p.lRp -= 0.5 * this.shove; p.mouth = 1; p.eye = 1.6; }
    h.apply(dt);
    if (this.walker) { h.ikOff(1); h.ikOff(-1); }
    else if (hop < 0.3) {
      for (let i = 0; i < 2; i++) { const q = i ? -1 : 1; this.bar[i].set(x + sx * this.barZ - cz * q * this.barW, this.barY, z + cz * this.barZ + sx * q * this.barW); }
      for (let i = 0; i < 2; i++) { const q = i ? -1 : 1; this.pole.set(r.position.x - cz * q * 8, 10, r.position.z + sx * q * 8); h.reach(q, this.bar[i], this.pole); }
    } else { h.ikOff(1); h.ikOff(-1); }
    // went flat early for the banquet trolley (on sight, as it rolls in): he stays down until he is out the other side
    if (this.kind === 'high' && game.player.sliding && tti > 0 && tti < 1.5) game.player.hold = true;
    if (game.state === 'play') {
      if (this.said === 0 && this.lines.call && tti < 1.5 && tti > 0.9) { this.said = 1; speak(game, h, 'waiter', this.lines.call); }
      if (this.said <= 1 && this.lines.react && tti < this.halt && tti > 0) { this.said = 2; speak(game, h, 'waiter', this.lines.react, 0.75); }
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
  table.hazards.push(...TH);

  // ================================================================== the bowl and the vegetables
  const resetBowl = () => { BOWL0.x = CH.flipX - 1.6; bowl.position.copy(BOWL0); bowl.rotation.set(0, 0, 0); bowl.visible = true; for (const v of VEG) v.m.visible = false; };
  const VS = VEG.map((v, i) => ({ ...v, p: V(), vel: V(), spin: 3 + (i % 4) * 2 }));

  // ================================================================== 2. the bowl fling: off the table, over its end, onto the floor
  const PX = new Path([{ x: 71, z: -44 }, { x: 64.5, z: -31, r: 8 }, { x: 64, z: 13 }]);
  const FL = { hit: 0.12, land: 0.95, dur: 1.42 };
  const P1 = V(), LA = V(), P2 = V(), fdir = V(), camA = {}, camB = {}, fF = {};
  const LANDS = { skid: { land: V(68.5, 0, -45.5), spin: -TAU, turns: -1 }, wall: { land: V(82.5, 0, -47.5), spin: TAU * 0.75, turns: 0 } };
  let land1 = LANDS.skid;
  const ratFace = (p) => { p.eye = 1.7; p.brow = -0.9; p.mouth = 1.0; p.earB = 0.5; };
  const fling1 = new CineClip(game, {
    name: 'bowl', dur: FL.dur, bars: false, dof: 0.25,
    onEnter(g) {
      this.hit = this.down = this.bonk = this.boing = false; g.player.reset(0); mouse.override = null; dir.held(1.4);
      P1.copy(mouse.root.position); PX.at(0, fF); P2.set(fF.x, 0, fF.z); LA.copy(land1.land);
      this.c0 = { px: dir.pos.x, py: dir.pos.y, pz: dir.pos.z, tx: dir.tgt.x, ty: dir.tgt.y, tz: dir.tgt.z };
      playCam(fF, camB); CH.mode = 'flip'; CH.tf = 0;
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
      // the traffic's first beat is already on its way as he lands: the first trolleys and the passer-by roll in on its clock
      for (const x of FIRST) if (!x.off) { if (!x.active) { x.active = true; x.onShow(g); } x.anim(x.sHit / SP + (FL.dur - t), dt, g, traffic); x.preSaid = x.said; }      // (from the start of the fling - far off, out of the way - so nothing pops into the shot; a call made here is not made again)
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
        freeLerpD(camA, camB, e, lerp(52, CAM.fovH, e), 0);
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

  // ================================================================== 3. CROSS TRAFFIC (the floor east of the table, full service)
  const mkWaiter = (head, scale, skin, hair) => () => { const h = new Human(game.app.models, { body: 'waiter', head, scale, skin, iris: 0x2e1c10, palette: { jacket: 0xf4f1ea, trim: 0x18181c, apron: 0x16161a, trousers: 0x121214, hair }, buttons: null }); game.people.push(h); return h; };
  const waiterB = mkWaiter('cookC', 0.96, 0xa8714c, 0x15100d), waiterC = mkWaiter('waiter', 1.02, 0xf0c9a8, 0x3a2414);
  // The rhythm (SP 17: one beat ~ 1 s): a passer-by ... X1 step aside ... a passer-by ... X2 flat under ... a passer-by ... X3
  // step aside / the wheel. Everybody walks at a waiter's pace and halts HALT s before he gets there, so what is in the way
  // has settled ~0.85 s before he reaches it: see it, decide, swipe.
  // X1: out of the south aisle (from his right, the west) - and, in one pattern, one pushed out from the dish station (left)
  // (both haul their trolleys back the instant he is past: the lens, coming on behind him, never runs into one)
  const X1w = new CrossCart(game, { sHit: 17.5, side: 1, who: 'waiterA', yank: 10, yankT: 0.6 });
  const X1e = new CrossCart(game, { sHit: 18.5, side: -1, range: 7.5, who: waiterB, yank: 10, yankT: 0.6 });
  // X2: a banquet trolley pushed across the floor from the dish station side; the waiter sees him and hauls up with it right
  // across the way, its cloth a hand above the tiles: only flat under it
  const X2 = new CrossCart(game, { sHit: 34, side: -1, variant: 'banquet', kind: 'high', lanes: [-1, 0, 1], stop: -5.6, tele: 1.0, yank: true, who: waiterC });
  // X3: pushed out from the dish station side, two lanes; the waiter sees him ... and in fright shoves on (the second fling)
  const X3 = new CrossCart(game, { sHit: 50.5, side: -1, range: 6, who: 'waiterA' });
  // and the kitchen beyond, never in his way: a trolley crossing far ahead by the door
  const XA = new CrossCart(game, { sHit: 62, side: 1, through: true, stop: -4, lanes: [], lead: 34, who: waiterB });
  // ... and cooks hurrying across with pots and plates from both sides, a beat ahead of him: the floor is never still
  // (each crosses ~2 s ahead of him, well beyond the next thing in his way - seen between and over the trolleys, never in front
  // of what he has to read - and is long gone before he gets there)
  // (each is switched on and off only while out of the picture: CrossCart.anim)
  const W0 = new CrossCart(game, { sHit: 37, side: -1, through: true, stop: -38, lanes: [], variant: 'plates', who: 'cookB', lead: 48 });
  const W1 = new CrossCart(game, { sHit: 54, side: 1, v: 20, through: true, stop: -40, lanes: [], variant: 'pot', who: 'cookB', lead: 60 });
  const W2 = new CrossCart(game, { sHit: 63, side: -1, v: 20, through: true, stop: -40, lanes: [], variant: 'pot', who: 'cookC', lead: 60 });      // (across while the banquet is behind him: off to the side before the last trolley needs reading)
  const XH = [X1w, X1e, X2, X3, XA, W0, W1, W2], FIRST = [X1w, X1e, W0];
  const END_X = 53.5;
  const traffic = new RunClip(game, {
    name: 'traffic', path: PX, speed: SP, s1: END_X,
    camKeys: [{ s: 0, ...CAM }, { s: END_X, ...CAM }],
    onEnter(g, c) {
      g.quiet = true; mouse.cheeseVisible = true; mouse.override = null; dir.blend(c.s < 1 ? 0.12 : 0.01); CH.mode = 'after'; for (const v of VEG) v.m.visible = false;
      dir.heading = PX.at(c.s, _g).heading; dir.headingInit = true; dir.latX = 0; dir.latV = 0;      // (the fling already put the lens behind him: no swing round)
      for (const x of FIRST) { if (c.s < 1 && x.preSaid) x.said = x.preSaid; x.preSaid = 0; }
    },
  });
  traffic.hazards.push(...XH);

  // ================================================================== 4. the wheel: spun across the floor to the pasta counter, a beat, the card
  const SHELF = V(46.5, 0, 8.6), SACK = V(48.6, 0, -0.6);
  const sackM = mesh((b) => { PR.sack(b, SACK.x, 0, SACK.z, { s: 0.8, ry: 0.6, color: 0xe2d4b4 }); PR.flourPile(b, SACK.x + 1.8, 0.02, SACK.z + 1.2, 2.2); PR.crate(b, 45.5, 0, -0.6, { w: 5, h: 3.6, d: 4.4, ry: 0.1 }); }); scene.add(sackM);
  const parked = buildCart('A'); parked.position.copy(SHELF); parked.rotation.y = Math.PI / 2 + 0.08; scene.add(parked); parked.traverse((o) => { if (o.isMesh && o !== parked.children[0]) o.castShadow = false; });      // (a trolley left by the pass: its bottom shelf is a hiding place)
  // where he ends up, and the lens for the beat (low, on his face; he looks at us)
  const ENDS = { shelf: { at: V(SHELF.x + 1, 0, SHELF.z - 0.1), cam: V(2.6, 1.9, -6.4) }, sack: { at: V(SACK.x + 3.4, 0, SACK.z + 2.4), cam: V(7.5, 2.6, 2.5) } };
  for (const k in ENDS) { const e = ENDS[k]; e.face = Math.atan2(e.cam.x, e.cam.z); }
  let end2 = ENDS.shelf;
  const F2 = { hit: 0.1, stop: 0.72, dur: 1.85 }, Q0 = V(), Q1 = V(), c2 = {}, c3 = {}, SHK = { t: 0, k: 0 };
  const shakePose = (p) => { const t = SHK.t, sh = SHK.k; p.headY += 0.55 * Math.sin(t * 40) * sh; p.headR += 0.2 * Math.sin(t * 40 + 1) * sh; p.eye = 1.3 - 0.4 * sh; p.mouth = 0.1; };
  const fling2 = new CineClip(game, {
    name: 'wheel', dur: F2.dur, bars: false, dof: 0.3,
    onEnter(g) {
      this.hit = this.stopped = this.gulp = false; g.player.reset(0); mouse.override = null; dir.held(1.2);
      Q0.copy(mouse.root.position); Q1.copy(end2.at); this.c0 = { px: dir.pos.x, py: dir.pos.y, pz: dir.pos.z, tx: dir.tgt.x, ty: dir.tgt.y, tz: dir.tgt.z };
      this.yaw0 = mouse.root.rotation.y;
    },
    onUpdate(g, c, t, dt) {
      const mp = mouse.root.position;
      // the waiter's shove: his trolley lurches on, its front wheel catches the rat
      X3.shove = ease.outCubic(clamp(t / 0.16)); for (const x of XH) if (x.active && !x.off) x.anim((x.sHit - END_X) / SP - t, dt, g, traffic);      // (the kitchen goes on)
      g.slowTarget = t > F2.hit && t < F2.hit + 0.16 ? 0.45 : 1;
      if (t < F2.hit) { mp.set(Q0.x + PX.at(END_X, _g).fx * SP * t, 0, Q0.z + SP * t); mouse.setState('run', 0.05); }
      else if (t < F2.stop) {
        if (!this.hit) { this.hit = true; this.q = mp.clone(); g.stop(0.06); dir.impact(0.6, 1, 0.3); g.audio?.sfx('hit'); g.audio?.sfx('squeak'); g.fx.stars(mp.x, 1.5, mp.z, 6); mouse.setState('tumble', 0.04); }
        // spinning across the tiles on his back, fast
        const u = (t - F2.hit) / (F2.stop - F2.hit), e = ease.outQuad(u);
        mp.set(lerp(this.q.x, Q1.x, e), 0.4 + 1.2 * Math.sin(Math.PI * clamp(u * 2.2)) * (1 - u), lerp(this.q.z, Q1.z, e)); g.groundY = 0;
        mouse.root.rotation.set(0.5 * Math.sin(u * 12), this.yaw0 - TAU * 2.25 * e, Math.PI * 0.4 * (1 - u));
        mouse.override = ratFace;
        if (Math.random() < 0.4) g.fx.dust(mp.x, 0, mp.z, 1, 1.5, 0.5);
      } else {
        if (!this.stopped) {
          this.stopped = true; dir.impact(0.45, -1, 0.3); g.fx.dust(mp.x, 0, mp.z, 6, 3);
          if (end2 === ENDS.shelf) { g.audio?.sfx('plates'); } else { g.audio?.sfx('thud'); g.fx.flour(SACK.x + 1, 2, SACK.z + 1, 10, 2); }
          mouse.setState('dazed', 0.08);
        }
        // the "phew": he sits there a moment, shakes his head, swallows
        const u = t - F2.stop; mp.copy(Q1); mp.y = end2 === ENDS.sack ? 0.6 * Math.max(0, Math.sin(Math.PI * clamp(u / 0.25))) : 0; mouse.root.rotation.set(0, end2.face, 0);
        if (u > 0.45) mouse.setState('freeze', 0.15);
        SHK.t = t; SHK.k = bump(u, 0.5, 0.95, 0.06, 0.08); mouse.override = u > 0.45 ? shakePose : null;
        if (u > 1.0 && !this.gulp) { this.gulp = true; g.audio?.sfx('gulp'); }
      }
      // the lens: whipped round after him (always on him, low), arriving where it will hold his face for the beat
      const k = ease.inOutCubic(clamp((t - 0.03) / (F2.stop + 0.15))), ka = smooth(t / 0.14);
      c2.px = lerp(this.c0.px, Q1.x + end2.cam.x, k); c2.py = lerp(this.c0.py, end2.cam.y, k); c2.pz = lerp(this.c0.pz, Q1.z + end2.cam.z, k);
      c2.tx = lerp(this.c0.tx, mp.x, ka); c2.ty = lerp(this.c0.ty, mp.y + 1.1, ka); c2.tz = lerp(this.c0.tz, mp.z, ka);
      dir.free(c2.px, c2.py, c2.pz, c2.tx, c2.ty, c2.tz, lerp(48, 40, k), 0.1 * Math.sin(clamp((t - F2.hit) / 0.6) * 9) * (1 - k), 90);
      g.focusAt(mp.x, mp.y + 1, mp.z);
    },
    onExit(g) { mouse.override = null; },
  });

  // ================================================================== the chef, every frame
  const chefPerform = (g, dt) => {
    const h = chef.h, p = h.pose, r = h.root, mp = mouse.root.position; CH.t += dt; const t = CH.t;
    chef.mode = 'cine'; chef.script = null;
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
  const clips = [table, fling1, traffic, fling2];
  const lensThings = TH.filter((th) => th.mesh);      // (the cook's Smash has no prop of its own: his pin is his)
  const update = (g, dt) => {
    const c = g.clip;
    chefPerform(g, dt);
    if (c === table || c === X.runA) screamSlow(g);
    // a thrown thing he has run past must not swell in front of the lens
    if (c === table) for (const th of lensThings) if (th.mesh.visible && th.locked && th.landed && th.mesh.position.x < mouse.root.position.x - 0.5) th.mesh.visible = false;
    // the dishwasher's corner is the traffic's: he steps out of the way while the rat is down there
    // (... and only while he is out of the picture: he never vanishes in front of us - he is simply not there when we look back)
    const down = c === fling1 || c === traffic || c === fling2; if (X.dishW) { const r = X.dishW.h.root; if (r.visible !== !down && (!down || !inView(g, r.position.x, r.position.z))) r.visible = !down; }
  };
  return {
    clips, update, chefPerform, hazards: [...TH, ...XH], lensPeople: XH.map((x) => x.w), owns: (c) => clips.includes(c),
    onRunA(g) { CH.mode = 'work'; },
    reset() { CH.mode = 'work'; CH.said = 0; CH.x = XC; bowlAt.rang = false; for (const h of TH) h.reset(-999, game); PN.reset(); place(); resetBowl(); for (const x of XH) x.shove = 0; },
    reroll(g) {
      const rng = g.rng, used = new Set();
      // the table (chef.js rolls the panic from these: the same six draws as ever, so the traffic's dice do not move)
      const dr = [rng(), rng.range(-1.2, 1.2), rng(), rng.range(-1.2, 1.2), rng(), rng.range(-1.2, 1.2)];
      PN.RUN.scream = rng() < 0.6 ? 'TOPO!!!' : 'UN TOPO!!!';
      const e2 = Math.floor(rng() * 4096) % 2;
      // the traffic: which pattern at the first crossing (the gap in the middle / two lanes from one side), the beats, the calls
      rng.pick([0, 1, 2]);      // (the play pass: the 'pair' left him nothing to do at the first crossing - the gap was where he lands - and 'east2'
      // put him in the one lane the last trolley cannot reach. Only 'west2' asks for a move at both. The draw is kept: the dice after it do not move)
      const pat = 'west2';
      X1w.off = pat === 'east2'; X1e.off = pat === 'west2';
      X1w.stop = pat === 'west2' ? -1.5 : 1.5; X1w.lanes = pat === 'west2' ? [1, 0] : pat === 'pair' ? [1] : [];
      X1e.stop = pat === 'east2' ? -1.5 : 1.5; X1e.lanes = pat === 'east2' ? [-1, 0] : pat === 'pair' ? [-1] : [];
      X1e.range = X1e.stop + 6;
      // X3: two lanes, or just the near one (then the shove catches him all the same)
      rng(); const two = pat !== 'west2'; X3.stop = two ? -1.5 : 1.5;      // (after west2 he is in the left lane: one swipe, never two in one breath; after the pair, in the middle: two lanes, so there is always a move to make)
      X3.lanes = two ? [-1, 0] : [-1]; X3.range = X3.stop + 6;
      for (const x of [X1w, X1e, X2, X3]) { x.sHit = x.sBase + rng.range(-0.8, 0.8); x.failCount = 0; }
      // (the play lens all the way: the three lanes and what is coming always in the picture)
      traffic.camKeys = [{ s: 0, ...CAM }, { s: END_X, ...CAM }];
      X1w.lines.call = rng.pick(['PERMESSO!', 'LARGO, LARGO!', 'ATTENZIONE!']); X1w.lines.react = pat === 'east2' ? null : null;
      X2.lines.call = rng.pick(['CALDO CALDO, SCOTTA!', 'OCCHIO! PASSO IO!']); X2.lines.react = rng.pick(['NON NEL MIO CARRELLO!', 'MADONNA SANTA!']);
      X3.lines.react = rng.pick(['ODDIO, UN TOPO!', 'MAMMA MIA, CHE SCHIFO!']);
      land1 = Math.floor(rng() * 4096) % 2 ? LANDS.wall : LANDS.skid;      // (where the bowl throws him; the low bits: neighbouring seeds' first draws run close together)
      end2 = e2 ^ (land1 === LANDS.wall) ? ENDS.sack : ENDS.shelf; parked.visible = end2 === ENDS.shelf; sackM.visible = end2 === ENDS.sack; XA.off = end2 === ENDS.shelf;      // (where the wheel spins him to)
      PN.reroll(g, dr); place();
      g.chaosPick = `${PN.RUN.pick} land=${land1 === LANDS.wall ? 'wall' : 'skid'} end=${end2 === ENDS.sack ? 'sack' : 'shelf'} first=${pat} last=${X3.lanes.join(',')}`;      // (for the tools: which variants this run plays)
    },
  };
}
