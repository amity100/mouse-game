// LA TORTA: how he gets out of the kitchen.
//   THE SUDS     the dish man comes round with a tub of soapy water, sees what is running at him, and lets go of it: a low wave across the whole floor - over it
//   THE KICK     a waiter hops back in fright and kicks at him; the soap takes his other foot away
//   THE CAKE     a wedding cake is being wheeled across in front of the door just then. There is a hand's breadth under the trolley: under it (or clean through the middle of it)
//   IN THE CAKE  the chef, right behind him, comes over the wet tiles - and through the trolley. It holds him fast, a finger short of the tail. Then what was on top of it comes down
//   then the dark corridor: he runs out at END, at full speed.
import * as THREE from 'three';
import { RunClip, CineClip } from '../game/game.js';
import { Path } from '../game/path.js';
import { F } from '../world/facetprops.js';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET, VFACET_MANY } from '../world/facetprops.js';
import { V, TAU, H2, GRAV, mesh, win, Solid, Blow } from './stage.js';
import { Actor, legsBody } from './actor.js';
import * as P from './cakeprops.js';
import { waterFilm } from '../look/fx.js';
import { clamp, lerp, smooth, damp, ease } from '../engine/util.js';

const _g = {}, _v = V(), _w = V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V(), UP = V(0, 1, 0);
const hash = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

/** soapy water let go on the floor: a low wave of foam running out in a ring, and the foam it leaves behind */
class Suds {
  constructor(game, at) {
    this.game = game; this.at = at; const b = new FacetBuilder(); P.foamLump(b, 0, 0, 0, 0.62); const N = this.N = 96;
    this.im = new THREE.InstancedMesh(b.build(), VFACET_MANY, N); this.im.castShadow = false; this.im.receiveShadow = true; this.im.frustumCulled = false; this.im.setColorAt(0, new THREE.Color(1, 1, 1)); this.im.userData.dry = true; this.im.visible = false; game.scene.add(this.im);
    this.water = waterFilm(); this.water.visible = false; this.water.position.set(at.x, 0.05, at.z); game.scene.add(this.water);          // the film of water under it
    this.k = []; for (let i = 0; i < N; i++) { const rim = i < 62, a = rim ? ((i % 31) / 31) * TAU + (i < 31 ? 0 : 0.1) + 0.05 * (hash(i) - 0.5) : hash(i * 3) * TAU; this.k.push({ rim, a, f: rim ? (i < 31 ? 1 : 0.9 + 0.05 * hash(i)) : 0.2 + 0.68 * Math.sqrt(hash(i * 7 + 1)), s: rim ? 0.95 + 0.5 * hash(i + 9) : 0.4 + 0.75 * hash(i + 5), y: hash(i * 11) * TAU }); }
    this.t = -1;
  }
  /** how far out its front is, t seconds after it hit the floor; how high it stands there */
  R(t) { return 1.4 + 15 * (1 - Math.exp(-1.05 * Math.max(0, t))); } H(t) { return lerp(1.15, 0.22, smooth((t - 0.5) / 0.8)); }
  set(t) {
    this.t = t; const on = t >= 0; this.im.visible = this.water.visible = on; if (!on) return; const R = this.R(t), H = this.H(t), at = this.at; this.water.scale.set(R * 0.97, 1, R * 0.97); this.water.time.value = t;
    for (let i = 0; i < this.N; i++) {
      const k = this.k[i], r = R * k.f, grow = smooth(t / 0.12), calm = smooth((t - 0.55) / 0.9), sz = k.s * grow * (k.rim ? lerp(1.35, 0.72, calm) : 0.95), wave = k.rim ? H * (0.45 + 0.25 * Math.sin(k.y + t * 13)) * (1 - 0.6 * calm) : 0;
      const x = clamp(at.x + Math.cos(k.a) * r, 51, 74.2), z = at.z + Math.sin(k.a) * r; _m.compose(_v.set(x, wave * 0.55 - 0.08, z), _q.setFromAxisAngle(UP, k.y), _s.set(sz, sz * (k.rim ? lerp(1.25, 0.7, calm) : 0.7), sz)); this.im.setMatrixAt(i, _m);
    }
    this.im.instanceMatrix.needsUpdate = true;
  }
  /** its front as something that can knock him over: seven bars along the arc on his side */
  body(t) { if (t < 0.02 || t > 1.1) return null; const R = this.R(t), h = this.H(t) * 0.5, at = this.at, out = this._b || (this._b = Array.from({ length: 7 }, () => ({ a: V(), b: V(), r: 0.5 }))); for (let i = 0; i < 7; i++) { const a0 = Math.PI * (0.62 + i * 0.13), a1 = a0 + Math.PI * 0.13; out[i].a.set(at.x + Math.cos(a0) * R, h, at.z + Math.sin(a0) * R); out[i].b.set(at.x + Math.cos(a1) * R, h, at.z + Math.sin(a1) * R); out[i].r = Math.max(0.2, h); } return out; }
}

export function buildCake(game, X) {
  const { PX, SP, crowd, kitchen } = X, mouse = game.mouse, dir = game.director, scene = game.scene, pl = game.player, D = game.debris, au = () => game.audio, rat = mouse.root.position;
  // on from the chase's last corner, straight through the door
  const a0 = PX.at(0, {}), PK = new Path([{ x: a0.x, z: a0.z }, { x: 64.5, z: -31, r: 8 }, { x: 62.2, z: 26, r: 30 }, { x: 62.2, z: 70 }]), sz = (z) => PK.nearest(63, z);
  const END = { x: 62.2, z: 40 }, hazards = [];
  D.warm(['cream', 'creamBig', 'sponge', 'strawberry', 'plate', 'shard']);
  const { chef, trayMan, plateMan } = kitchen.actors, dishH = (crowd?.workers || []).find((w) => w.role === 'dish'), dish = new Actor(game, dishH.h, { worker: dishH, voice: 'cook', seed: 61 }), men = [chef, trayMan, plateMan, dish]; for (const a of men) a.lent = true;

  // ================================================================== the suds
  const SUD = { s: sz(-21.5), at: V(70.7, 0, -19.4), burst: 0.34, fall: 0.4, x: 72.2 }, suds = new Suds(game, SUD.at);
  const tub = mesh((b) => P.washtub(b)), foam = mesh((b) => P.tubFoam(b), false); tub.add(foam); tub.visible = false; scene.add(tub); const TB = { t: -1, p: V(), y0: 9, spill: false }, hl = V(), hr = V();
  const wave = new Blow(game, PK, { s: SUD.s, id: 'wave', kind: 'low', lanes: [-1, 0, 1], how: 'spin', lead: 60, linger: 30, tele: 1.0, coilAt: 0.32, zone: [2.5, 6], body: (tti) => (TB.t >= SUD.fall ? suds.body(TB.t - SUD.fall) : null), restore() { TB.t = -1; TB.spill = false; } });
  // ================================================================== the kick
  const KICK = { s: sz(-1.2), z: -1.2 };
  const kick = plateMan.blow(PK, { s: KICK.s, id: 'kick', lat: 0.5, lanes: [0, 1], clip: 'kick_low', time: 1.12, side: 'footR', step: 9, y: 0.75, from: 0.13, until: 0.3, lead: 60, how: 'fling', body: legsBody(plateMan, 0.8), onWind: () => plateMan.say('SCIÒ! SCIÒ!', { key: 'kick' }), onHit: () => { au()?.sfx('whoosh', 1.1); au()?.sfx('skid', 0.5); plateMan.play(['startle_back_b', 'startle_back', 'startle_a'], { fade: 0.16 }); } });
  // ================================================================== the trolley with the cake
  const T = P.CART, CT = { s: sz(18.2), z: 18.2, x: 62.4, x0: 50, v: 6.4, stop: 0.62, lurch: 0, rock: 0, rockV: 0 }, cartX = (tti) => { const u = tti - CT.stop; return Math.max(CT.x0, CT.x - CT.v * (u > 0 ? u + 0.18 * (Math.exp(-u / 0.18) - 1) : 0)); };
  const cart = new THREE.Group(), body = mesh((b) => P.trolley(b)), cakeG = new THREE.Group(), tiers = P.TIERS.map((t, i) => { const m = mesh((b) => P.tier(b, i)); return m; }), pair = mesh((b) => P.couple(b)); { let y = 0; tiers.forEach((m, i) => { m.userData.y = y; m.position.y = y; cakeG.add(m); y += P.TIERS[i].h; }); pair.userData.y = y; pair.position.y = y; cakeG.add(pair); }
  cakeG.position.set(1.6, T.top, 0); cart.add(body, cakeG); cart.visible = false; scene.add(cart); CT.topY = T.top + pair.userData.y;
  const under = new Solid(game, PK, { s: CT.s, id: 'cake', lat: 0, how: 'bonk', still: false, lead: 130, linger: 60, tele: 1.15, boxes: (tti) => {
    const x = cartX(tti) - PK.at(CT.s, _g).x, h = T.len / 2, d = T.depth / 2, B = [{ x0: x - h + 0.3, x1: x + h - 0.3, y0: T.shelf[0], y1: T.shelf[1], z0: -d + 0.35, z1: d - 0.35 }, { x0: x - h, x1: x + h, y0: T.hem + 0.3, y1: 18, z0: -d, z1: d }]; for (const sx of [-1, 1]) for (const e of [-1, 1]) B.push({ x0: x + sx * (h - 0.45) - 0.4, x1: x + sx * (h - 0.45) + 0.4, y0: 0, y1: 1.2, z0: e * (d - 0.4) - 0.5, z1: e * (d - 0.4) + 0.5 }); return B; } });
  hazards.push(wave, kick, under);
  // sparklers on the top tier: seen from the far end of the kitchen
  let spk = 0; const sparkle = (g, dt) => { spk -= dt; if (spk > 0 || !cart.visible || CK.fell) return; spk = 0.045; pair.getWorldPosition(_v); const c = g.app.camera.position; if (_v.distanceTo(c) > 95) return; for (const s of [-1, 1]) g.fx.sparks(_v.x + s * 1.25, _v.y + 0.5, _v.z, 1, s * 0.25, 0, [4, 3.0, 1.4]); };

  // ------------------------------------------------------------------ who does what, on the way there
  const ST = {}, once = (k, on = true) => { if (on && !ST[k]) { ST[k] = true; return true; } return false; };
  /** all of them in their places: before he comes round the corner */
  const setUp = (s) => {
    for (const k in ST) delete ST[k]; for (const a of men) a.leave(); suds.set(-1); tub.visible = false; TB.t = -1; TB.spill = false; cartReset();
    cart.visible = true; trayMan.enter(cartX(9) - T.back, CT.z, H2, 'idle_a');
    if (s < SUD.s + 4) { dish.enter(SUD.x, -5.5, Math.PI, 'carry_pot'); dish.m.walkTo(SUD.x, SUD.at.z + 4.2, { style: 'carry_pot', speed: 4.4, face: Math.PI, then: 'stand_stack' }); tub.visible = true; foam.visible = true; } else { suds.set(3); tub.visible = true; foam.visible = false; tub.position.copy(SUD.at); tub.rotation.set(0, 0, 0); TB.t = 9; TB.spill = true; dish.enter(SUD.x + 0.6, SUD.at.z + 7, Math.PI + 0.4, 'idle_a'); ST.see = ST.drop = true; }
    plateMan.enter(54.4, KICK.z - 6, 0.95, 'idle_a'); ST.on = true;
  };
  /** the tub against his belt, a hand through each of its handles: it goes where his hips go, the arms follow it */
  const dl = V(), dr = V(), hug = (s) => {
    const m = dish.m, B = m.P, r = P.TUB.r * 1.02 + 0.42, y = P.TUB.h * 0.78 + 0.1, tilt = 0.05 * Math.sin(s * 0.9), roll = 0.04 * Math.sin(s * 1.3);
    m.toWorld(B[0] * 0.8, B[1] - 2.7, B[2] + 4.65, tub.position); tub.rotation.set(tilt, m.yaw, roll); tub.updateMatrixWorld(true); dl.set(r, y, 0).applyMatrix4(tub.matrixWorld); dr.set(-r, y, 0).applyMatrix4(tub.matrixWorld);
    m.handTo('L', dl, { rate: 30 }); m.handTo('R', dr, { rate: 30 }); m.shape('L', 'grip'); m.shape('R', 'grip');
  }, free = () => { const m = dish.m; m.handTo('L', null); m.handTo('R', null); m.shape('L', null); m.shape('R', null); };
  const cartReset = () => { CT.lurch = CT.rock = CT.rockV = 0; cakeG.visible = true; cakeG.position.set(1.6, T.top, 0); cakeG.rotation.set(0, 0, 0); [...tiers, pair].forEach((m) => { m.visible = true; m.position.set(0, m.userData.y, 0); m.rotation.set(0, 0, 0); }); cakeG.attach && pair.parent !== cakeG && cakeG.add(pair); wreck.visible = false; head.visible = false; plug.visible = lidL.visible = lidR.visible = true; CK.fell = false; cart.rotation.set(0, 0, 0); };
  const cast = (g, c, dt) => {
    const s = c.s, tS = (SUD.s - s) / SP, tC = (CT.s - s) / SP, m = dish.m;
    // --- the dish man: the tub in his arms, his eyes on the water - then on what is coming at his feet
    dish.look(tS < 1.35 ? rat : null); if (once('see', tS < 1.15)) { dish.h.feel?.('fear', 1, 0.08); dish.say('UN TOPO!', { key: 'dish' }); } if (once('drop', tS < SUD.burst + SUD.fall + 0.06)) { free(); dish.play('startle_a', { fade: 0.1, root: 'stay' }); TB.t = 0; TB.p.copy(tub.position); TB.y0 = tub.position.y; }
    if (TB.t < 0) hug(s);
    // --- the waiter who has just swept up eleven plates: he hops back - and kicks
    plateMan.look(s < KICK.s + 3 ? rat : dish.pos); if (once('gasp', (KICK.s - s) / SP < 1.3)) plateMan.h.feel?.('fear', 1, 0.08); if (once('ouch', kick.b?.hit && s > KICK.s + 5)) { au()?.sfx('thud', 0.9); plateMan.h.feel?.('disgust', 0.7, 0.2); }
    // --- the cake: he is bringing it in, very slowly, both hands on the bar, his eyes on the top tier. And then he looks down
    const x = cartX(tC), mv = clamp((cartX(tC - 0.02) - x) / 0.02 / CT.v); if (once('push', cartX(tC) > CT.x0 + 0.02)) { trayMan.m.walkTo(CT.x - T.back, CT.z, { style: 'walk_elegant', time: Math.max(0.3, tC - CT.stop + 0.05), face: H2 }); trayMan.say('PERMESSO!', { key: 'perm', quiet: true }); }
    if (!ST.fright) { hl.set(x - T.len / 2 - 0.7, T.bar, CT.z - 1.6); hr.set(x - T.len / 2 - 0.7, T.bar, CT.z + 1.6); trayMan.m.handTo('L', hl, { rate: 12 }); trayMan.m.handTo('R', hr, { rate: 12 }); }
    trayMan.look(tC < 1.25 ? rat : _w.set(x + 1.6, 16, CT.z)); if (once('fright', tC < 0.8)) { trayMan.m.handTo('L', null); trayMan.m.handTo('R', null); trayMan.play(['startle_back_b', 'startle_back', 'startle_a'], { fade: 0.15 }); trayMan.h.feel?.('fear', 1, 0.1); trayMan.say('NON NEL MIO CARRELLO!', { key: 'cart', quiet: true });          // (heard, not written: the words would lie over the cake or over the way through)
      au()?.sfx('skid', 0.6); }
    CT.mv = mv; cart.position.set(x, 0.05 * Math.abs(Math.sin(x * 4)) * mv, CT.z); { let y = 0; tiers.forEach((t, i) => { t.rotation.z = -0.012 * (i + 1) * Math.sin(s * 0.8) * mv + (tC < CT.stop ? 0.05 * (i + 1) * Math.exp(-3 * (CT.stop - tC)) * Math.sin((CT.stop - tC) * 15) : 0); }); }
    // --- the chef is right behind the lens the whole time
    if (once('v1', s > 7)) au()?.voice('chef', 'FERMATI!', 1.2, chefAt(s)); if (once('v2', s > 46)) au()?.voice('chef', 'TI PRENDO!', 1.3, chefAt(s));
  };
  const chefAt = (s) => { const f = PK.at(Math.max(0, s - 22), _g); return { x: f.x, y: 20, z: f.z }; };
  /** the tub: out of his hands, straight down; the water goes on without it */
  const spill = (g, dt) => {
    if (TB.t < 0) return; TB.t += dt; const t = TB.t, u = clamp(t / SUD.fall), p = tub.position; if (t < SUD.fall) { p.set(lerp(TB.p.x, SUD.at.x, u), lerp(TB.y0, 0, u * u), lerp(TB.p.z, SUD.at.z, u)); tub.rotation.set(-0.16 * u, 0, 0.1 * u); return; }
    if (!TB.spill) { TB.spill = true; foam.visible = false; au()?.sfx('clang', 1.3); au()?.sfx('splat', 1.3); dir.impact(0.4, -1, 0.2); navigator.vibrate?.(25); for (let i = 0; i < 16; i++) { const a = i * 0.4; g.fx.drops(p.x + Math.cos(a) * 2, 1.6, p.z + Math.sin(a) * 2, 3, 11, 0.5); } g.fx.steam(p.x, 1.5, p.z, 6, 2.2); }
    const q = t - SUD.fall, k = Math.exp(-5 * q); p.set(SUD.at.x, 0.7 * Math.abs(Math.sin(q * 13)) * k, SUD.at.z); tub.rotation.set(-0.16 * Math.cos(q * 13) * k, 0, 0.14 * Math.sin(q * 17) * k); if (q < 3 || suds.t < 0) suds.set(q);
    // he splashes through it
    if (g.clip === run && !pl.air && q > 0.1) { const d = Math.hypot(rat.x - SUD.at.x, rat.z - SUD.at.z); if (d < suds.R(q)) { this_.wet = (this_.wet || 0) - dt; if (this_.wet <= 0) { this_.wet = 0.05; g.fx.drops(rat.x, 0.3, rat.z, 5, 5.5, 0.32); } } }
  };
  const this_ = {};

  const LOW = { ...X.CAM, dist: 12.2, height: 6.6, ahead: 13, lookY: 5.6, fovH: 46, follow: 0.6, followY: 0.35, lag: 9, vmax: 110 };
  const run = new RunClip(game, {
    name: 'traffic', path: PK, speed: SP, s1: CT.s + T.depth / 2 + 0.9,
    camKeys: [{ s: 0, ...X.CAM0 }, { s: 13, ...LOW }, { s: KICK.s - 8, ...LOW, follow: 0.8 }, { s: KICK.s + 3, ...LOW, height: 8, follow: 1.0 }, { s: KICK.s + 12, ...LOW, height: 7.4, follow: 0.9 }, { s: CT.s - 2, ...LOW, dist: 11, height: 3.6, lookY: 4.4 }],
    onEnter(g, c) { g.quiet = true; mouse.cheeseVisible = true; mouse.override = null; X.CH.mode = 'after'; if (!(ST.on && c.s < 1)) setUp(c.s); if (c.s > 1) dir.headingInit = false; dir.blend(c.s < 1 ? 0.2 : 0.01); },
    onUpdate(g, c, dt) { mouse.fear = 0.8; mouse.flour = clamp(0.12 - c.s * 0.004, 0, 1); },
    leave() { mouse.fear = 0; },
  });
  run.hazards.push(wave, kick, under);

  // ================================================================== in the cake
  const CK = { fell: false, ev: {} }, cue = (k, on = true) => { if (on && !CK.ev[k]) { CK.ev[k] = true; return true; } return false; };
  const wreck = mesh((b) => P.wreck(b, T.depth / 2 + 1.4)), head = new THREE.Group(), hood = mesh((b) => P.headCream(b)), lidL = mesh((b) => P.headLid(b, 1)), lidR = mesh((b) => P.headLid(b, -1)), plug = mesh((b) => P.headPlug(b)); wreck.visible = head.visible = false; cart.add(wreck); head.add(hood, lidL, lidR, plug); chef.h.B.head.add(head);
  // (seconds into the shot)
  const W = { dive: 0.38, grab: 0.95, creak: 1.35, berry: 1.6, plop: 1.95, up: 2.0, tip: 2.12, splat: 2.56, two: 2.9, eyes: 3.3, roar: 3.72, off: 3.8, dur: 4.42 }, B0 = { z: -15.4 };
  const RX = 60.5, grab = V(), nose = V(), berry = mesh((b) => P.strawberry(b, 0, 0, 0, 1.25)); berry.visible = false; scene.add(berry);
  const cine = new CineClip(game, {
    name: 'cake', dur: W.dur, bars: false, skippable: true, dof: 0.3,
    onEnter(g) {
      CK.ev = {}; CK.x0 = rat.x; CK.z0 = rat.z; if (!ST.on) setUp(99); cartReset(); cart.visible = true; cart.position.set(CT.x, 0, CT.z); g.quiet = true; pl.reset(0); mouse.override = null; dir.held(0.55); dir.cut(); g.groundY = 0;
      chef.enter(59.4, B0.z, 0, 'windmill', { at: 0.5 }); chef.h.feel?.('surprise', 1, 0.05); grab.set(58.2, 0.4, 30.2); plateMan.enter(51.5, -3, 0.9, 'sit_dazed');
    },
    onUpdate(g, c, t, dt) {
      const r = mouse.root, m = chef.m, face = m.headPos(_w);
      // --- him: out from under it on his belly, round, and there he sits - till there is nothing left to look at
      { const u = clamp(t / 0.72), z = lerp(CK.z0, 31.3, ease.outCubic(u)), hop = win(t, W.grab - 0.02, W.grab + 0.24, 0.1, 0.12), back = smooth((t - W.grab + 0.02) / 0.22), off = Math.max(0, t - W.off), go = off > 0.12 ? 34 * (off - 0.12) ** 2 * 0.62 : 0;
        const zz = Math.min(END.z, z + 1.7 * back + go), x = lerp(CK.x0, RX, smooth(t / 0.6)) + (END.x - RX) * smooth(off / 0.5); r.position.set(x, 1.1 * Math.sin(Math.PI * clamp((t - W.grab) / 0.24)) * (hop > 0 ? 1 : 0), zz); g.groundY = 0;
        const turn = t < W.off ? Math.PI * smooth((t - 0.12) / 0.42) : Math.PI * (1 + smooth(off / 0.18)); r.rotation.set(0, turn, 0);
        mouse.setState(t < 0.3 ? 'slide' : t < 0.72 ? 'run' : off > 0.06 ? 'run' : 'freeze', 0.09); g.mparams.runRate = off > 0 ? 24 : 9; mouse.fear = t < W.off ? 1 : 0.4;
        const up = win(t, W.creak + 0.1, W.splat, 0.15, 0.1), duck = win(t, W.splat - 0.06, W.splat + 0.4, 0.06, 0.2), gawk = smooth((t - W.splat - 0.2) / 0.2); mouse.override = (p) => { p.eye = lerp(1.3, 1.65, Math.max(gawk, up)); p.brow = -0.8; p.headP = (p.headP || 0) + 0.45 * up - 0.4 * duck; p.mouth = Math.max(0.35 * up, 0.55 * win(t, W.eyes, W.off + 0.3, 0.1, 0.2)); }; if (cue('sq', t > W.grab)) au()?.sfx('squeak', 1.1); if (cue('gulp', t > W.eyes + 0.18)) au()?.sfx('gulp', 0.9); }
      // --- the chef: over the soap on one leg, and in through the middle of it, hands first
      if (cue('dive', t > W.dive)) { CK.b = m.hit('dive', { target: grab, time: W.grab - t, at: 0.32, fade: 0.14, hold: true }); au()?.voice('chef', 'VIENI QUA!', 1.4, { x: 62, y: 10, z: 10 }); chef.h.feel?.('rage', 1, 0.08); }
      if (CK.b && !CK.b.hit) CK.b.time = Math.max(0.001, W.grab - t); m.y = 1.25 * smooth((t - W.dive - 0.15) / 0.35);
      if (cue('slam', t > W.grab)) { CT.rockV = 1; CK.t0 = t; g.stop(0.05); dir.impact(1.0, 1, 0.5); au()?.sfx('crash', 1.1); au()?.sfx('thud', 1.4); au()?.sfx('plates', 0.9); navigator.vibrate?.(50); g.fx.dust(62, 0, 30.4, 14, 7, 0.9); chef.say('TI PRENDO!', { key: 'ck', at: [0.5, 0.16] }); for (let i = 0; i < 6; i++) D.spawn('plate', V(CT.x - 5 + i * 0.2, T.top + 0.6, CT.z + 1), V(-5 - 5 * hash(i), 8 + 6 * hash(i + 3), 3 + 4 * hash(i + 6)), V(5, 3, 4), {}); }
      // (he claws at the floor: an inch short)
      const claw = t > W.grab + 0.12 && t < W.up ? 1 : 0; if (claw) { hl.set(62.9, 0.7 + 0.5 * Math.max(0, Math.sin(t * 17)), 30.6 + 0.5 * Math.sin(t * 17)); hr.set(58.0, 0.7 + 0.5 * Math.max(0, Math.sin(t * 17 + 2.4)), 30.7 + 0.5 * Math.sin(t * 17 + 2.4)); m.handTo('L', hl, { rate: 18 }); m.handTo('R', hr, { rate: 18 }); m.shape('L', 'claw'); m.shape('R', 'claw'); } else if (t >= W.up) { m.handTo('L', null); m.handTo('R', null); }
      // --- where his eyes are: the rat; the strawberry; what is over him; nothing at all; the rat
      if (t > W.dive + 0.2) { const at = t < W.plop ? nose.set(rat.x + 0.8, 4.4, rat.z + 3) : t < W.up + 0.02 ? nose.set(62.2, 2.6, 34) : t < W.splat + 0.3 ? nose.set(63.2, 13, 34) : nose.set(61.8, t < W.off ? 6.4 : 5, 40); chef.stare(_v.copy(at), { rate: t > W.up && t < W.splat ? 14 : 9, max: 1.2, chest: 0.12 }); }
      if (cue('huh', t > W.plop + 0.03)) chef.h.feel?.('surprise', 1, 0.08); if (cue('oh', t > W.up + 0.12)) chef.h.feel?.('fear', 1, 0.08);
      // --- the trolley has had a blow: it rocks, and what is on top rocks more. It leans; it goes
      const q = t - W.grab; if (q > 0) { const a = 0.05 * Math.exp(-2.2 * q) * Math.sin(q * 16); cart.rotation.set(a, 0, 0.5 * a); cart.position.z = CT.z + 0.7 * smooth(q / 0.08); }
      if (t < W.tip) { const k = smooth(q / 0.1) * (0.035 + 0.05 * smooth((t - W.creak) / 0.7)), lean = 0.2 * smooth((t - W.creak) / 0.78) ** 2; if (q > 0) { let z = 0; tiers.forEach((m, i) => { z += (lean * 1.2 + k * Math.sin(q * (7.5 - i * 0.4) - i * 0.7)) * 0.9; m.position.set(0.25 * k * Math.sin(q * 6 + i), m.userData.y, z); m.rotation.set(lean + k * Math.sin(q * 7.5 - i * 0.7), 0, 0.4 * k * Math.sin(q * 6.1 - i)); }); pair.position.set(0, pair.userData.y, z + 0.4 * lean); pair.rotation.set(lean + k * Math.sin(q * 7 - 3), 0, 0); } }
      else if (!CK.fell) { // over the edge: the top ones first and furthest
        const u = (t - W.tip) / (W.splat - W.tip); [...tiers, pair].forEach((m, i) => { const v = clamp(u * 1.12 - (4 - i) * 0.035 + 0.02), y0 = m.userData.y + T.top, y1 = 3.6 + i * 0.9; m.position.set(-1.4 * v * (0.5 + 0.1 * i), lerp(y0, y1, v * v) - T.top, lerp(1.2 + i * 0.28, 5.2 + i * 0.55, v)); m.rotation.set(0.2 + 1.25 * v * v, 0, 0.2 * v * (i % 2 ? 1 : -1)); });
      }
      if (cue('creak', t > W.creak)) au()?.sfx('cratecreak', 1.1);
      // one strawberry, on ahead
      if (t > W.berry && t < W.splat) { const fall = W.plop - W.berry, u = (t - W.berry) / fall; berry.visible = true; if (u < 1) berry.position.set(62.5, lerp(13.2, 0.45, u * u), 26.9); else { const b = t - W.plop; berry.position.set(62.5 - 0.6 * smooth(b / 0.3), 0.45 + 1.1 * Math.max(0, Math.sin(b * 14)) * Math.exp(-7 * b), 26.9 + 0.5 * smooth(b / 0.3)); } berry.rotation.set(t * 5, 0, t * 3); if (cue('plop', u >= 1)) au()?.sfx('thunk', 0.5); }
      // --- and down it comes
      if (cue('splat', t > W.splat)) {
        CK.fell = true; for (const m of tiers) m.visible = false; berry.visible = false; wreck.visible = head.visible = true; lidL.visible = lidR.visible = plug.visible = true; dir.impact(1.2, -1, 0.9); g.stop(0.06); au()?.sfx('splat', 1.6); au()?.sfx('thud', 1.5); navigator.vibrate?.([60, 40, 30]);
        for (let i = 0; i < 26; i++) { const a = hash(i) * TAU, v = 9 + 20 * hash(i + 30); D.spawn(i % 5 === 0 ? 'creamBig' : i % 5 === 1 ? 'sponge' : 'cream', V(62.3 + Math.cos(a) * 1.6, 5 + 3 * hash(i + 7), 24.6 + Math.sin(a)), V(Math.cos(a) * v, 8 + 18 * hash(i + 60), (i % 5 === 0 ? -4 : 0) + 9 * hash(i + 90)), V(6 * hash(i) - 3, 4, 3), {}); }
        for (let i = 0; i < 9; i++) { const a = hash(i + 200) * TAU; D.spawn('strawberry', V(62.3, 7, 24.8), V(Math.cos(a) * 15, 12 + 16 * hash(i + 230), 5 + 13 * hash(i + 260)), V(5, 5, 5), {}); }
        for (let i = 0; i < 5; i++) g.fx.flour(62.3 + (i - 2) * 1.6, 4 + (i % 2) * 2, 25, 7, 8, [1, 0.97, 0.92]); chef.h.feel?.('calm', 1, 0.05);
      }
      // the two of them come down last, and stay standing
      if (CK.fell) { if (pair.parent !== head) { head.updateWorldMatrix(true, false); head.add(pair); } const u = clamp((t - W.splat) / (W.two - W.splat)), b = Math.max(0, t - W.two), y = u < 1 ? lerp(9.5, 0, u * u) : 0.7 * Math.abs(Math.sin(b * 12)) * Math.exp(-7 * b); pair.position.set(P.HEADCAKE.x, P.HEADCAKE.top + y, P.HEADCAKE.z); pair.rotation.set(P.HEADCAKE.tilt + 0.35 * (1 - u) + 0.12 * Math.exp(-5 * b) * Math.sin(b * 20), 0.2, 0.09 + 0.2 * Math.exp(-5 * b) * Math.sin(b * 15)); if (cue('two', t > W.two)) au()?.sfx('glass', 0.7); }
      // --- two eyes. They find him
      if (cue('eyes', t > W.eyes)) { lidL.visible = lidR.visible = false; chef.h.feel?.('rage', 1, 0.3); head.updateWorldMatrix(true, false); for (const s of [-1, 1]) { _v.set(s * 0.85, 1.9, 2.4).applyMatrix4(head.matrixWorld); D.spawn('cream', _v, V(s * 3, 3, 5), V(3, 2, 1), { scale: 0.6 }); } }
      m.face.eye = t < W.grab ? null : t < W.splat ? 1.3 : t < W.eyes ? 0 : t < W.eyes + 0.12 ? 1.2 : t < W.eyes + 0.2 ? 0.1 : 1.35;
      if (cue('roar', t > W.roar)) { plug.visible = false; chef.said = {}; chef.say('TOPO!!!', { key: 'roar', power: 1.9, at: [0.5, 0.15] }); chef.h.feel?.('scream', 1, 0.05); dir.impact(0.6, 1, 0.1); head.updateWorldMatrix(true, false); for (let i = 0; i < 18; i++) { _v.set((hash(i) - 0.5) * 1.6, 0.3 + 0.5 * hash(i + 4), 2.6).applyMatrix4(head.matrixWorld); D.spawn('cream', _v, V((hash(i + 8) - 0.5) * 22, 4 + 9 * hash(i + 12), 14 + 14 * hash(i + 16)), V(4, 4, 2), { scale: 0.22 + 0.3 * hash(i + 20) }); } }
      if (t > W.roar) m.face.mouth = 1; if (cue('go', t > W.off + 0.12)) au()?.sfx('scurry', 1);
      // --- the lens: down in the dark passage with him, looking back; it creeps in, and does not look away
      const k = ease.inOutCubic(clamp((t - 0.2) / 1.7)), k2 = smooth((t - W.two) / 0.9), wd = g.app.camera.aspect > 1 ? 1 : 0;          // (a wide screen is low: further back and wider open, so that the giant's whole head stays in the picture)
      dir.free(lerp(61.2, 62.4, k), lerp(2.0, 2.7, k) - 0.3 * wd, lerp(44.5, wd ? 45 : 43.7, k) - (wd ? 1.4 : 0.8) * k2, lerp(62.4, 63.7, k), lerp(8.6, 7.3, k) - 0.7 * k2 + wd * (0.4 + 1.6 * k), 22, wd ? lerp(82, 96, k) : lerp(47, 46, k), 0.02, 96); g.focusAt(63.5, 5, 28);
    },
    onExit(g) { mouse.override = null; mouse.fear = 0; mouse.root.position.set(END.x, 0, END.z); chef.m.face.eye = null; if (!CK.fell) { CK.fell = true; for (const m of tiers) m.visible = false; wreck.visible = head.visible = true; berry.visible = false; } lidL.visible = lidR.visible = plug.visible = false; },
  });

  const clips = [run, cine], film = {
    clips, hazards, path: PK, run, cine, END, men,
    update(g, dt) {
      const c = g.clip; if (c?.name === 'chase' && c.s > c.s1 - 52 && !ST.on) setUp(0); if (c === run) cast(g, c, dt); else if (c?.name === 'chase' && ST.on) cast(g, { s: c.s - c.s1 }, dt);
      const mine = clips.includes(c) || (c?.name === 'chase' && ST.on) || c?.name === 'escape'; if (mine) { spill(g, dt); sparkle(g, dt); dish.update(dt); } else if (ST.on) film.reset();      // (the other three are the kitchen's: it moves them)
    },
    reset() { for (const k in ST) delete ST[k]; for (const a of men) a.leave(); suds.set(-1); tub.visible = false; TB.t = -1; TB.spill = false; cartReset(); cart.visible = false; berry.visible = false; CK.ev = {}; for (const h of hazards) h.reset(-999, game); },
    restart() { this.reset(); }, reroll() {},
  };
  film.reset(); (game.film ||= {}).cake = film; return film;
}
