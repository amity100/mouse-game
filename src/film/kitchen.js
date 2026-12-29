// THE KITCHEN, SECOND HALF: what happens to him after the bowl.
//   THE SLED   he comes down in the silver tray a frightened dish man has just dropped: down the whole south aisle with him on it - carve, hop, lie flat, take the ramp
//   THE GHOST  into the flour at the far wall: he comes up white - and a pastry cook bends down to look
//   THE CHASE  back along the stoves, filmed from the front: the chef right behind him
//   THE RACKS  the pan he throws after him brings the hanging racks down, one after another, over the way
//   then the corner and the traffic's first frame, as before (chaos.js: PX).
import { blind } from '../engine/flat.js';
import * as THREE from 'three';
import { RunClip, CineClip } from '../game/game.js';
import { Path } from '../game/path.js';
import { L } from '../world/layout.js';
import * as PR from '../world/props.js';
import * as K from '../game/lapkit.js';
import { inView } from '../game/chaos.js';
import { V, TAU, H2, GRAV, mesh, propMesh, win, Solid, Falling, Blow, Stack } from './stage.js';
import * as FP from './props.js';
import { Actor, HOLD, discBody, legsBody, handsBody } from './actor.js';
import { clamp, lerp, smooth, damp, ease } from '../engine/util.js';

const _f = {}, _g = {}, _v = V(), _w = V(), _st = V(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();
const C = PR.C;

/** the sled: the tray under him, how it carries him, what it throws up. One for the film */
export class Sled {
  constructor(game) {
    this.game = game; this.root = new THREE.Group(); this.root.visible = false; game.scene.add(this.root);
    this.mesh = mesh((b) => FP.tray(b)); this.root.add(this.mesh); this.reset();
  }
  reset() { this.yaw = 0; this.spin = 0; this.tilt = this.roll = this.slew = 0; this.sp = 0; this.duck = 0; this.spinHim = 0; this.root.visible = false; this.fear = 0.4; }
  /** every frame of the ride: after he has been put on the route. Turns him too: the tray slews, he leans into it */
  ride(g, c, dt) {
    const pl = g.player, m = g.mouse, r = m.root, f = c.frame, vx = pl.vx, air = pl.air;
    const bend = (f.heading - (this.h0 ?? f.heading)); this.h0 = f.heading; this.turn = damp(this.turn || 0, dt > 1e-4 ? clamp(Math.atan2(Math.sin(bend), Math.cos(bend)) / dt / 1.6, -1, 1) : 0, 8, dt);      // (the way itself bends: it leans into that as well)
    const lean = clamp(vx / 13 - this.turn, -1, 1); this.roll = damp(this.roll, lean, 14, dt); this.tilt = damp(this.tilt, air ? clamp(pl.vyN, -0.7, 1) * 0.42 : 0, air ? 16 : 9, dt);
    this.spin = damp(this.spin, 0, 1.6, dt); this.yaw += (this.spin + 0.9 + vx * 0.16) * dt; this.slew = damp(this.slew, -lean * 0.5, 9, dt);
    this.duck = damp(this.duck, pl.sliding ? 1 : 0, 16, dt);
    const x = f.x + f.rx * pl.x, z = f.z + f.rz * pl.x, y = f.y + pl.y;
    this.root.visible = true; this.root.position.set(x, y + (air ? 0.05 : 0), z);
    // (level with the way, rolled into the turn, its nose up as it leaves the floor - and turning all the time under him)
    _q.setFromEuler(_e.set(-this.tilt, f.heading, this.roll * 0.13, 'YXZ')); this.root.quaternion.copy(_q); this.mesh.rotation.y = this.yaw;
    r.position.y = y + FP.TRAY.y; r.rotation.set(-this.tilt * 0.8, f.heading + this.slew + this.spinHim, this.roll * 0.2, 'YXZ');
    g.groundY = y + FP.TRAY.y;
    m.surf = { lean: this.roll, air: air ? 1 : 0, duck: this.duck, vy: pl.vyN, speed: 1, fear: this.fear };
    // the rim on the tiles: a spray of sparks from the side it digs in on
    if (!air && c.s < c.s1 - 0.5) {
      this.sp -= dt; const hard = Math.abs(this.roll);
      if (this.sp <= 0) { this.sp = hard > 0.35 ? 0.02 : 0.05; const sd = hard > 0.12 ? Math.sign(this.roll) : (g.rng() < 0.5 ? -1 : 1), R = FP.TRAY.r * 0.92; g.fx.sparks(x - f.fx * 0.9 + f.rx * sd * R, y + 0.12, z - f.fz * 0.9 + f.rz * sd * R, hard > 0.35 ? 4 : 1, -f.fx * 1.4 + f.rx * sd * hard, -f.fz * 1.4 + f.rz * sd * hard); }
    }
  }
}

export function buildKitchenFilm(game, X) {
  const { PX, SP, CAM } = X, mouse = game.mouse, dir = game.director, scene = game.scene, pl = game.player, D = game.debris, au = () => game.audio;
  const AS = L.aisleS + 0.5, AN = L.aisleN, hazards = [], things = [], sled = new Sled(game);
  const show = (o, v) => { if (o.visible !== v) o.visible = v; };
  D.warm(['can', 'tomato', 'crate', 'box', 'silver', 'plate', 'shard', 'saucepan', 'pan', 'pot', 'potS', 'lid', 'ladle', 'colander', 'chip', 'flourSack', 'stockpot', 'pepper']);

  // ================================================================== I. THE SLED
  // From the table's east end, where the dish man has let the tray fall, round its corner and straight down the aisle to the flour at the west wall: that
  // is in the picture from the first straight yard
  const SV = 25, PS = new Path([{ x: 71, z: -47 }, { x: 69.5, z: AS, r: 15 }, { x: -103, z: AS }]), sx = (x) => PS.nearest(x, AS), S_END = sx(-92.5);
  PS.lw = 3.1; PS.half = 1.15;      // (he has the whole aisle to carve in: the lines are nearly twice as far apart - and there is a tray under him)
  const R1 = { hz: [] }, solid = (o) => { const h = new Solid(game, PS, o); R1.hz.push(h); hazards.push(h); return h; };
  // --- the ramp: somebody has leaned the pasta board on a crate. Up it, and over everything behind it - or past it on the left
  const RAMP = { s: sx(4), w: 5.0, len: 9.4, rise: 3.0 }; let run = 0;
  const rampM = mesh((b) => { run = FP.board(b, { w: RAMP.w, len: RAMP.len, rise: RAMP.rise }); K.crate(b, 0, 0, Math.sqrt(RAMP.len ** 2 - RAMP.rise ** 2) + 1.2, { w: 5.4, h: 3.1, d: 3.6, ry: 0.07, kind: null, mark: 'tomato', seed: 5 }); });
  const ramp = solid({ s: RAMP.s, id: 'ramp', lat: 0.2, mesh: rampM, boxes: [{ x0: -RAMP.w / 2, x1: RAMP.w / 2, y0: 0, y1: RAMP.rise, z0: 0, z1: run, ramp: [0.1, RAMP.rise], launch: 1.0 }], lanes: [], noClose: true });
  // --- behind it: the vegetables' crates it was all standing on, across the middle and the right
  const crates = solid({ s: RAMP.s + run + 8.5, id: 'crates', lat: 2.2, mesh: mesh((b) => { K.crate(b, 0.6, 0, 0, { ry: 0.12, kind: 'tomato', seed: 3 }); K.crate(b, -4.6, 0, 0.7, { ry: -0.2, w: 5, kind: 'pepper', seed: 6 }); }), boxes: [{ x0: -6.6, x1: 3.2, y0: 0, y1: 4.2, z0: -2.2, z1: 2.8 }], noTrail: true }); crates.lanes = [1]; crates.baseLanes = [1];      // (in the middle there is the ramp: over them)
  // --- the stock pot: knocked off the pasta counter as he flies by, it comes down on the floor and rolls across
  const POT = { s: sx(-35), r: 1.8, half: 1.7, y: L.B.top + 1.7, fall: 1.72 }, potM = propMesh('stockpot'), potG = new THREE.Group(); potG.add(potM);
  const potLat = (tti) => -1.5 - 7.6 * tti, POT_T = Math.sqrt((2 * (POT.y - POT.r)) / GRAV);
  const potY = (tti) => { const t = POT.fall - tti; if (t < 0) return POT.y; if (t < POT_T) return POT.y - 0.5 * GRAV * t * t; const b = t - POT_T, T1 = 0.24; return POT.r + (b < T1 ? 0.5 * GRAV * b * (T1 - b) : 0); };
  const pot = solid({ s: POT.s, id: 'stockpot', still: false, mesh: potG, how: 'spin', boxes: (tti) => { const x = -potLat(tti), y = potY(tti); return [{ x0: x - POT.r * 0.85, x1: x + POT.r * 0.85, y0: y - POT.r, y1: y + POT.r * 0.8, z0: -POT.half, z1: POT.half }]; },
    move(tti) { const t = POT.fall - tti, x = -potLat(Math.min(tti, POT.fall)), y = potY(tti); potG.position.set(x, y, 0); potM.rotation.set(H2, 0, 0); potG.rotation.set(0, 0, t < 0 ? -H2 * 0 : (x / POT.r) * 1.0 * smooth(t / 0.3)); if (t < 0) { potM.rotation.set(0, 0, 0); potG.position.y = POT.y; } else potM.rotation.set(H2 * smooth(t / 0.2), 0, 0);
      if (t > POT_T && !this.rang) { this.rang = true; au()?.sfx('pot', 1); game.fx.dust(this.root.position.x, 0, this.root.position.z + 1, 5, 3); } }, restore() { this.rang = false; } });
  // --- THE TUNA: two of them are bringing it in, right across the way, and it is slipping
  const tunaM = mesh((b) => FP.tuna(b)), TUNA_X = -60;
  const tunaY = (tti) => lerp(10.4, 3.75, smooth((1.75 - tti) / 1.1)) + 0.3 * Math.sin(tti * 9) * win(tti, 0.7, 2.2, 0.3, 0.4);
  // (he is through: with a last heave they have it up again - over the lens, which comes through under it after him - and then it is gone for good)
  const TUNA_UP = 0.62, tunaAt = (tti) => (tti > 0 ? tunaY(tti) : tti > -TUNA_UP ? lerp(tunaY(0), 6.4, ease.outCubic(clamp(-tti / 0.36))) : Math.max(1.9, 6.4 - 52 * (tti + TUNA_UP) ** 2));
  const tuna = solid({ s: sx(TUNA_X), id: 'tuna', lat: 0, mesh: tunaM, how: 'bonk', still: false, boxes: (tti) => { const y = tunaAt(tti); return [{ x0: -9.6, x1: 7.6, y0: y - 2.5, y1: y + 2.6, z0: -1.6, z1: 1.6 }]; },
    move(tti) { const t = -tti - TUNA_UP, y = tunaAt(tti); tunaM.position.set(0, y, 0); tunaM.rotation.set(0.05 * Math.sin(tti * 7), 0.05 * Math.sin(tti * 3.1), t < 0 ? 0.06 * Math.sin(tti * 5) : 0.12 * Math.exp(-6 * t) * Math.sin(t * 24)); if (t > 0.3 && !this.fell) { this.fell = true; au()?.sfx('splat', 1.2); au()?.sfx('thud', 1); } }, restore() { this.fell = false; } });
  // --- a pyramid of tinned tomatoes by the wall: straight through it, if he likes
  const CANS = { s: sx(-73), lat: -3.4 }, canAt = PS.at(CANS.s, {}), pile = [];
  for (let r = 0, n = 4; n > 0; r++, n--) for (let i = 0; i < n; i++) pile.push({ name: 'can', p: V(canAt.x, 0.86 + r * 1.72, canAt.z + canAt.rz * CANS.lat + (i - (n - 1) / 2) * 1.72), q: new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), i * 1.7 + r), tint: (i + r) % 3 === 1 ? 0xffd9a0 : undefined });
  const canStack = new Stack(game, pile); canStack.visible = false;
  const cans = solid({ s: CANS.s, id: 'cans', lat: CANS.lat, soft: true, boxes: [{ x0: -3.3, x1: 3.3, y0: 0, y1: 3.2, z0: -0.9, z1: 0.9 }], lanes: [], noClose: true,
    smash(g, c) { const p = mouse.root.position; canStack.burst(V(p.x, 0.8, p.z), V(c.frame.fx * 30, 0, c.frame.fz * 30), 1.15); au()?.sfx('clang', 1); au()?.sfx('crash', 0.9); g.stop(0.05); dir.impact(0.45, 0, 0.2); g.burst = 1; navigator.vibrate?.(30); g.fx.sparks(p.x, 1.2, p.z, 10); } });
  cans.onShow = () => { canStack.visible = true; }; cans.onHide = () => { canStack.visible = false; }; cans.restore = () => canStack.reset();
  // --- the flour of the week, against the far wall: the end of the ride
  const FLX = -99.5, sacks = [];
  { let i = 0; for (const [y, xs, zs] of [[0, [0], [-9.2, -4.6, 0, 4.6, 9.2]], [2.2, [-0.5], [-6.9, -2.3, 2.3, 6.9]], [4.35, [-0.8], [-4.6, 0, 4.6]], [6.5, [-1.0], [-2.3, 2.3]]]) for (const x of xs) for (const z of zs) { sacks.push({ name: 'flourSack', p: V(FLX + x + 0.25 * Math.sin(i * 2.3), y + 1.12, AS + z), q: new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), H2 + 0.12 * Math.sin(i * 1.7) + (i % 2 ? Math.PI : 0)), tint: [0xffffff, 0xf4ead4, 0xfff6e2][i % 3], mid: Math.abs(z) < 4.7 }); i++; } }
  const pileMid = new Stack(game, sacks.filter((s) => s.mid)), pileSide = new Stack(game, sacks.filter((s) => !s.mid)); pileMid.visible = pileSide.visible = false;

  // ------------------------------------------------------------------ the people of the ride
  const cast = game.cast, rat = mouse.root.position, hands = (X.crowd?.workers || []), of = (role, o) => { const w = hands.find((w) => w.role === role); return new Actor(game, w.h, { worker: w, voice: 'cook', ...o }); }, chef = new Actor(game, X.chef.h, { voice: 'chef', seed: 3, standing: true, power: 1.3, rest: 'idle_a' });
  if (game.app.params?.has('shot')) window.__kf = { chef };      // (the tests' handle on him)
  const trayMan = new Actor(game, cast.waiterA(), { voice: 'waiter', seed: 5 }), plateMan = new Actor(game, cast.waiterK({ cloth: false }), { voice: 'waiter', seed: 8 }), potMan = new Actor(game, cast.cookF(), { voice: 'cook', seed: 12 });
  const tunaN = new Actor(game, cast.handC(), { voice: 'handB', seed: 21 }), tunaS = new Actor(game, cast.handA(), { voice: 'handA', seed: 34 });
  const baker = of('pastry', { seed: 17 }), folk = [chef, trayMan, plateMan, potMan, tunaN, tunaS, baker];
  // --- THE CHEF has turned from the table with his iron pan: he sees what comes round the corner, and brings it down
  const PAN = { r: 2.15, m: mesh((b) => PR.fryingPan(b, 0, -0.2, 0, { r: 2.15, color: 0x3a3a44, metal: 0.85, rough: 0.34 })) }, panIn = () => chef.hold('R', PAN.m, HOLD.pan(PAN.r + 2.1));
  PAN.tool = { tip: () => chef.tip('R', [0, -0.3, 0]), body: discBody(PAN.m, PAN.r) };
  const slammed = (g, x, z, k = 1) => { au()?.sfx('pan', 1.2 * k); au()?.sfx('clang', 1.1 * k); au()?.sfx('thud', k); dir.impact(0.7 * k, 0, 0.5 * k); g.stop(0.035); navigator.vibrate?.(35); g.fx.dust(x, 0, z, 14, 9, 0.9); g.fx.sparks(x, 0.4, z, 16); D.blast(x, 0, z, 13, 20 * k); };
  const slam1 = chef.blow(PS, { s: sx(41), id: 'slam1', lat: 1.75, lanes: [0, 1], clip: 'smash_a', time: 1.25, step: 9, y: 0.3, tool: PAN.tool, until: 0.5, onWind: () => chef.say('FERMATI!', { key: 'slam1' }), onHit(g) { slammed(g, slam1.T.x, slam1.T.z); } }); R1.hz.push(slam1); hazards.push(slam1);
  // --- THE WAITER with half the dining room's plates in his arms: he stops dead, one foot either side of whatever that was - and lets go
  const PLN = 11, platesM = mesh((b) => { for (let i = 0; i < PLN; i++) { b.push([0.1 * Math.sin(i * 2.1), i * 0.34, 0.1 * Math.cos(i * 1.7)]); PR.plate(b, 0, 0, 0, { r: 1.6 }); b.pop(); } }), platesG = new THREE.Group(); platesG.add(platesM); platesG.visible = false; scene.add(platesG);
  const PLS = { s: sx(16), x: 16, tip: 0, gone: false }, plHand = { L: V(), R: V() };
  const legs = new Blow(game, PS, { s: PLS.s, id: 'legs', lanes: [-1, 1], kind: 'lane', how: 'spin', lead: 60, tele: 1.1, zone: [1.6, 1.6], body: legsBody(plateMan, 1.0), restore() { PLS.gone = false; PLS.t = 0; } }); R1.hz.push(legs); hazards.push(legs);
  const tuG = { N: V(), S: V(), N2: V(), S2: V() };
  const rideCast = (g, c, dt) => {
    const s = c.s, t = PLS.t = (PLS.t || 0) + dt, m1 = plateMan.m, tti = (PLS.s - s) / SV;
    // (they are all where they are before he comes round the corner: nobody arrives on a mark)
    if (!plateMan.on) { plateMan.enter(PLS.x - 15, AS + 0.8, H2, 'walk_stack'); m1.walkTo(PLS.x, AS, { style: 'walk_stack', speed: 9.5, face: H2 }); platesG.visible = true; PLS.gone = false; }
    if (!potMan.on) { potMan.enter(-34.5, L.B.z1 - 1 + 4.0, Math.PI, 'idle_hips'); }
    if (!tunaN.on) { tunaN.enter(TUNA_X, AS - 12.4, 0, 'heave'); tunaS.enter(TUNA_X, AS + 11.6, Math.PI, 'heave'); }
    chef.look(rat); if (s > slam1.sHit + 24 && chef.on) chef.leave();      // (he is left behind: he will be back)
    // the waiter: his eyes on the plates - then on what is coming
    const seen = tti < 1.3; m1.lookAt(seen ? rat : null, 1); plateMan.h.feel?.(tti < 0.2 ? 'fear' : seen ? 'surprise' : 'calm', 1, 0.12);
    if (seen && !PLS.seen) { PLS.seen = true; plateMan.say('ODDIO, UN TOPO!', { key: 'pl', life: 0.9 }); plateMan.play('stop_short', { fade: 0.2, marker: 'stop', by: 0.5 }); }
    if (tti < 0.76 && !PLS.stride) { PLS.stride = true; plateMan.play('stride_over', { fade: 0.14, marker: 'over', by: 0.72, then: 'astride' }); }
    if (!PLS.gone) {
      const hl = m1.handPos('L', _v), hr = m1.handPos('R', _w); platesG.position.set((hl.x + hr.x) / 2, (hl.y + hr.y) / 2 + 0.55, (hl.z + hr.z) / 2); platesG.rotation.set(0.06 * Math.sin(t * 7), m1.yaw, 0.05 * Math.sin(t * 5.3) + (seen ? 0.12 * Math.sin(t * 19) : 0));
      if (tti < 0.66) {      // --- his feet go apart, and his hands
        PLS.gone = true; platesG.visible = false; m1.shape('L', 'open'); m1.shape('R', 'open'); au()?.sfx('plates', 1.1); plateMan.say('I PIATTI!', { key: 'pl2', quiet: true });
        for (let i = 0; i < PLN; i++) { const sd = i % 2 ? 1 : -1, k = i / PLN; D.spawn('plate', V(platesG.position.x + 0.2 * i, platesG.position.y + i * 0.34, platesG.position.z + 0.12 * sd), V(1 + 9 * D.rnd(), 7 + 15 * k, sd * (7 + 11 * D.rnd())), V((D.rnd() - 0.5) * 14, (D.rnd() - 0.5) * 10, (D.rnd() - 0.5) * 14), {}); }
      }
    }
    // the cook at the pasta counter jumps - his elbow, the stock pot
    const tp = (pot.sHit - s) / SV; if (tp < POT.fall + 0.32 && !PLS.pot) { PLS.pot = true; potMan.play(['startle_back', 'startle_a'], { fade: 0.12 }); potMan.say('MADONNA!', { key: 'pm' }); } potMan.look(tp < POT.fall + 0.5 ? rat : null);
    // the two with the tuna: it hangs in their hands, and it is slipping
    const tt = (tuna.sHit - s) / SV, y = tunaAt(Math.max(tt, -TUNA_UP)), held = tt > -TUNA_UP; tunaN.look(tt < 2.2 ? rat : tunaS.pos); tunaS.look(tt < 2 ? rat : tunaN.pos);
    if (tt < 1.75 && !PLS.tuna) { PLS.tuna = true; tunaS.say('ATTENZIONE!', { key: 'tu', role: 'waiter' }); for (const a of [tunaN, tunaS]) a.play('heave_slip', { marker: 'low', by: Math.max(0.3, tt - 0.25), fade: 0.25 }); }
    if (held) { for (const [a, d, k] of [[tunaN, -1, 'N'], [tunaS, 1, 'S']]) { const z = AS + d * 8.3; tuG[k].set(TUNA_X - 1.5, y - 0.9, z); tuG[k + '2'].set(TUNA_X + 1.5, y - 0.9, z); a.m.handTo(d < 0 ? 'R' : 'L', tuG[k], { rate: 14 }); a.m.handTo(d < 0 ? 'L' : 'R', tuG[k + '2'], { rate: 14 }); a.m.lean(0, y < 8 ? 0.5 : 0.15); } }
    else if (!PLS.tunaOff) { PLS.tunaOff = true; for (const a of [tunaN, tunaS]) { a.m.handTo('L', null); a.m.handTo('R', null); a.play(['startle_back', 'startle_a'], { fade: 0.15 }); } }
  };
  const rideReset = () => { for (const k of ['seen', 'stride', 'pot', 'tuna', 'tunaOff']) PLS[k] = false; PLS.gone = false; platesG.visible = false; };

  const SCAM = { ...CAM, dist: 13.5, height: 9.4, ahead: 24, lookY: 2.6, fovH: 46, follow: 0.7, followY: 0.45, lag: 8, vmax: 92 };
  const SCAM0 = { ...SCAM, dist: 11, height: 8.2, fovH: 50, lookY: 1.6, ahead: 16 };
  const ride = new RunClip(game, {
    name: 'sled', path: PS, speed: SV, s1: S_END, camKeys: [{ s: 0, ...SCAM0 }, { s: 34, ...SCAM }, { s: S_END - 26, ...SCAM }, { s: S_END, ...SCAM, dist: 10, height: 6.4, fovH: 54, lookY: 4 }],
    pace: (s) => lerp(0.5, 1, smooth(s / 15)),
    pose(g) { mouse.setState(mouse.has?.('surf') ? 'surf' : pl.air ? 'air' : pl.sliding ? 'slide' : 'freeze', 0.08); if (pl.air) { g.mparams.u = pl.jumpU; g.mparams.vy = pl.vyN; } return true; },
    place(g, c, dt) { sled.ride(g, c, dt); },
    onEnter(g, c) {
      g.quiet = true; pl.soft = 0.46; const yaw = sled.yaw; sled.reset(); sled.yaw = yaw; sled.h0 = PS.at(c.s, _g).heading; staging(true); dir.blend(c.s < 1 ? 0.2 : 0.01);
      if (c.s < 1) { sled.spin = 11; dir.heading = _g.heading; dir.headingInit = true; dir.latX = dir.latV = 0; }
      // (back a moment after a hit: whoever he has yet to pass stands as he stood before it)
      else { if (c.s < PLS.s - 3) { PLS.seen = PLS.stride = false; plateMan.leave(); } if (c.s < pot.sHit - 6) { PLS.pot = false; potMan.leave(); } if (c.s < tuna.sHit - 6) { PLS.tuna = PLS.tunaOff = false; tunaN.leave(); tunaS.leave(); } }
    },
    onCam(g, c, cam) { const q = win(c.s, PLS.s - 12, PLS.s + 13, 9, 7), qt = win(c.s, tuna.sHit - 13, tuna.sHit + 17, 9, 6); cam.height = lerp(lerp(cam.height, 5.2, q), 2.9, qt); cam.lookY = lerp(lerp(cam.lookY, 4.4, q), 3.4, qt); cam.follow = lerp(cam.follow, 0.35, q); cam.dist = lerp(cam.dist, 11.5, qt); cam.roll = -clamp(pl.vx * 0.0085, -0.12, 0.12) + sled.turn * 0.07; if (pl.air) cam.fovH += 4 * pl.jumpU; },
    onUpdate(g, c, dt) {
      // the last yards: it turns round under him - he comes in backwards, sees the whole kitchen after him, and then what is behind him
      const u = smooth((c.s - (S_END - 20)) / 13); sled.spinHim = Math.PI * u; if (u > 0 && u < 1) sled.spin = 7; sled.fear = u > 0.1 ? 1 : 0.4;
    },
    onLaunch(g, c) { const p = mouse.root.position; au()?.sfx('whoosh', 1.1); g.burst = 1; dir.punch(7); g.fx.streaks(p.x, p.y, p.z, c.frame.fx, c.frame.fz, 6); sled.spin = 9; },
    leave() { pl.soft = 1; sled.spinHim = 0; },
  });
  ride.hazards.push(slam1, legs, ramp, crates, pot, tuna, cans);

  // ================================================================== II. THE GHOST
  // Into the sacks: everything is white. Two eyes open in it. The pastry cook, whose flour it is, bends down to look - nose to nose. Neither of them has ever seen anything like it
  const wideH = (A, v) => Math.atan(Math.tan(v * Math.PI / 360) * Math.min(A, 1.9)) * 360 / Math.PI;          // (how wide the lens has to open on a wide screen to see `v` degrees from top to bottom)
  const GH = { dur: 3.85, rev: 1.42, cut: 2.82, x: -93.6, z: AS, ev: {} }, once = (k, on) => { if (on && !GH.ev[k]) { GH.ev[k] = true; return true; } return false; };
  const cloud = (x, y, z, n, spread) => game.fx.flour(x, y, z, n, spread), BAKER = { x: -82, z: AS - 0.3 }, face = V();
  const ghost = new CineClip(game, {
    name: 'ghost', dur: GH.dur, bars: false, skippable: true, dof: 0.35,
    onEnter(g) {
      GH.ev = {}; g.quiet = true; pl.reset(0); g.player.soft = 1; staging(true); mouse.override = null; dir.held(0.6); for (const a of [trayMan, plateMan, potMan, tunaN, tunaS]) a.leave(); platesG.visible = false;
      this.p0 = mouse.root.position.clone();
      // he goes in: the middle of the stack bursts, the tray goes on alone, up the wall
      pileMid.burst(V(FLX + 3.5, 2.4, AS), V(-14, 0, 0), 1.25); sled.root.visible = false; D.spawn('silver', V(this.p0.x, 1.2, this.p0.z), V(-9, 26, 9), V(3, 9, -7), {});
      g.stop(0.07); dir.impact(1.1, 1, 0.8); au()?.sfx('crash', 1.2); au()?.sfx('thud', 1.4); navigator.vibrate?.(60);
      for (let i = 0; i < 7; i++) cloud(FLX + 3 + i * 0.9, 1 + (i % 3) * 2.2, AS + ((i * 2.6) % 9) - 4.5, 14, 9);
    },
    onUpdate(g, c, t, dt) {
      if (once('in', true)) baker.enter(BAKER.x, BAKER.z, -H2, 'idle_a');      // (with the cut: a picture earlier the lens still stands where he is going to stand)
      const r = mouse.root, gx = GH.x, gz = GH.z, C2 = t >= GH.cut, m = baker.m;
      g.app.gfx.look.flash = t < 0.5 ? 0.96 * smooth(t / 0.07) : 0.96 * (1 - smooth((t - 0.5) / 0.5)); mouse.flour = 1; g.groundY = 0;
      if (once('ring', t > 0.55)) au()?.sfx('trayDrop', 0.8); if (once('cough', t > 1.35)) { cloud(gx + 1.2, 1.2, gz, 5, 2.4); au()?.sfx('squeak', 0.5); }
      if (t > 0.3 && t < 1.6) { this.pf = (this.pf || 0) - dt; if (this.pf <= 0) { this.pf = 0.09; cloud(gx - 3 + 6 * g.rng(), 2 + 4 * g.rng(), gz - 5 + 10 * g.rng(), 2, 2.2); } }
      if (!C2) {
        // --- the lens right down with him, his eyes the only thing that is not white. Then there is somebody else in the picture
        r.position.set(gx, 0, gz); r.rotation.set(0, t < GH.rev ? H2 * 0.75 : H2 * 1.04, 0); mouse.setState(t < 0.9 ? 'dazed' : 'freeze', 0.1);
        const shut = t < 0.95 ? 1 : win(t, 1.12, 1.24, 0.05, 0.06), aw = smooth((t - 2.12) / 0.07), sees = smooth((t - 1.9) / 0.16); mouse.override = (p) => { p.eye = lerp(1.5, 0, shut); p.brow = -0.7; p.mouth = Math.max(win(t, 1.3, 1.5, 0.05, 0.1) * 0.9, aw); };
        if (once('peer', t > 0.12)) baker.play(['peer_down', 'idle_hips'], { marker: 'low', by: 1.12, fade: 0.3 }); baker.stare(t < 2.3 ? face.set(gx + 0.2, 2.2, gz) : null, { max: 1.6 });
        baker.h.feel?.(aw ? 'scream' : sees > 0.02 ? 'surprise' : 'curious', aw ? 1 : lerp(0.75, 1, sees), 0.07);
        if (once('scream', t > 2.12)) { baker.say('MAMMA MIA!', { key: 'gh', power: 1.8, at: [0.36, 0.145] }); au()?.sfx('squeak', 1.2); au()?.sfx('sting', 0.7); dir.impact(0.3, 1, 0.1); } if (once('sit', t > 2.3)) { baker.play(['startle_back', 'startle_a'], { fade: 0.24 }); m.lookAt(null); }
        // (his eyes open, close by; then what they see, over his shoulder: a face as big as a door, coming down to him)
        if (t < GH.rev) { const a = -0.3 + 0.1 * t, d = 4.6; dir.free(gx + Math.cos(a) * d, 1.6, gz + Math.sin(a) * d, gx - 0.4, 1.35, gz, 40, 0.03, 90); if (t < 0.12) dir.cut(); g.focusAt(gx, 1.3, gz); }
        else { const u = (t - GH.rev) / (GH.cut - GH.rev), k = smooth((t - 2.28) / 0.35); if (once('rev', true)) dir.cut(); const A = g.app.camera.aspect, w = clamp((A - 1.2) / 0.3); dir.free(gx - 4.4 + 0.5 * u, lerp(2.5, 1.5, w), gz + 2.5, lerp(gx + 4.4, gx + 7, k), lerp(lerp(4.2, 7.5, k), lerp(4.3, 6.4, k), w), gz - 0.4, lerp(lerp(47, 52, k), wideH(A, 67), w), 0.02, 90); dir.lim = lerp(0.52, 0.9, w); g.focusAt(gx + 4.8, 4.3, gz); }
      } else {
        // --- and behind him: the chef, who knows a rat when he sees one
        const u = t - GH.cut, f = PC.at(0, _g); if (once('cut', true)) { dir.cut(); baker.enter(BAKER.x + 4.5, BAKER.z + 1.5, -H2, 'idle_a'); baker.play('startle_back', { at: 1.0, fade: 0.01 }); chef.enter(-81.5, -16.5, Math.atan2(-91 + 81.5, -26.4 + 16.5), 'idle_hips'); panIn(); slam0.T = V(-91.2, 0.35, -26.2); slam0.b = chef.m.hit('smash_a', { target: slam0.T, time: GH.dur - GH.cut + 0.12, tool: { tip: PAN.tool.tip() }, step: 9, onHit: () => { slammed(g, slam0.T.x, slam0.T.z, 1.1); pileSide.burst(V(FLX + 3, 2, AS), V(4, 0, 0), 0.35); for (let i = 0; i < 6; i++) cloud(-91 + 3 * Math.sin(i * 2), 1 + i * 0.7, -26 + 3 * Math.cos(i * 2), 9, 7); } }); chef.say('TOPO!!!', { key: 'gh', power: 2 }); }
        r.position.set(f.x, 0, f.z); r.rotation.set(0, lerp(0.15, f.heading, ease.inOutCubic(clamp((u - 0.62) / 0.3))), 0); mouse.setState(u < 0.62 ? 'freeze' : 'run', 0.1); g.mparams.runRate = 9; mouse.override = (p) => { p.eye = 1.5; p.brow = -1; p.mouth = 0.5; }; chef.look(rat);
        { const A = g.app.camera.aspect, w = clamp((A - 1.2) / 0.3); dir.free(-89.6, lerp(1.7, 1.5, w), lerp(-37.6, -42.6, w), lerp(-88.3, -90, w), lerp(8.6, 7.6, u) + 1.7 * w, -20, lerp(55, wideH(A, 62), w), 0.02, 90); dir.lim = lerp(0.52, 0.86, w); } g.focusAt(f.x, 1.3, f.z);
      }
      if (slam0.b && !slam0.b.hit) slam0.b.time = Math.max(0.001, GH.dur + 0.12 - t);
    },
    onExit(g) { g.app.gfx.look.flash = 0; mouse.override = null; },
  }), slam0 = { b: null, T: null };

  // ================================================================== III. THE CHASE, from the front: whatever comes, comes from behind him
  const f0 = PX.at(0, {}), XNE = f0.x + (f0.fx / f0.fz) * (AN - f0.z), PC = new Path([{ x: -90.5, z: -27 }, { x: -85, z: AN, r: 13 }, { x: XNE, z: AN, r: 11 }, { x: f0.x + f0.fx * 30, z: f0.z + f0.fz * 30 }]);
  const cx = (x) => PC.nearest(x, AN), C_END = PC.nearest(f0.x, f0.z), TURN = { a: cx(-23.5), b: cx(-12) };
  const FRONT = { ...CAM, dist: 13.6, height: 5.2, ahead: 7.5, lookY: 5.6, fovH: 48, follow: 0.82, followY: 0.3, lag: 9, yaw: Math.PI, vmax: 110 }, BACK = { ...CAM, dist: 12.6, height: 8.8, ahead: 13, lookY: 3.6, fovH: 47, follow: 0.62, vmax: 110 };
  // ================================================================== IV. THE RACKS: over the range's front edge, all its length, with everything that hangs there. One after another they let go
  const RK = { y: 27.5, z: -65.6, list: [] };
  const RX = [[11, 0, 'potS', 1.05], [20.5, 6.3, 'pan', 1.0], [29, -2.3, 'pot', 0.92], [38.5, 6.2, 'saucepan', 1.15], [47, 1.6, 'pan', 1.12]];      // (every second one drops its big piece where he runs, the others beside the way: one thing to do at a time)
  // --- the chef right behind him: a slam where he is, the pan along the floor, a slam with both hands - and then he throws it
  const PAN2 = { m: mesh((b) => PR.fryingPan(b, 0, -0.2, 0, { r: PAN.r, color: 0x3a3a44, metal: 0.85, rough: 0.34 })), t: 9, p: V(), v: V() }; PAN2.body = discBody(PAN2.m, PAN.r); PAN2.m.visible = false; scene.add(PAN2.m);
  const hit = (o) => { const h = chef.blow(PC, { tool: PAN.tool, step: 15, y: 0.3, from: 0.1, until: 0.34, lead: 30, linger: 30, ...o }); hazards.push(h); return h; }, bang = (k) => function (g, c, h) { slammed(g, h.T.x, h.T.z, k); };
  const run1 = hit({ s: 24, id: 'run1', aim: 'player', clip: 'smash_a', time: 1.12, onWind: () => chef.say('VIENI QUA!', { key: 'r1' }), onHit: bang(1) });
  const run2 = hit({ s: 48, id: 'run2', kind: 'low', lanes: [-1, 0, 1], how: 'trip', clip: 'sweep_floor', time: 1.0, y: 0.75, from: 0.14, until: 0.16, onWind: () => {}, onHit: (g) => { au()?.sfx('whoosh', 1.2); dir.impact(0.25, 1, 0); } });
  const run3 = hit({ s: 71, id: 'run3', aim: 'player', clip: 'smash_b', time: 1.05, onWind: () => chef.say('MALEDETTO!', { key: 'r3' }), onHit: bang(1.2) });
  // --- the throw: it comes flat over the floor, over him if he lies down - strikes the tiles, and goes up into the first rack
  const TH4 = { s: 95, rel: 0.36, b: null, from: V(), hit: V(), up: V() }, xRack = RX[0][0] + 2.6;
  const run4 = new Blow(game, PC, { s: TH4.s, id: 'run4', kind: 'high', lanes: [-1, 0, 1], how: 'bonk', lead: 30, linger: 34, lockAt: 1.1, tele: 1.1, zone: [2.2, 2.2],
    body: (tti) => (PAN2.t < 9 && tti < 0.2 && tti > -0.22 ? PAN2.body() : null),
    perform(tti, dt, g) {
      if (tti <= 0.94 && !TH4.b && tti > 0.4) { const f = PC.at(TH4.s, _g); TH4.hit.set(f.x, 1.32, f.z); TH4.b = chef.m.hit('throw_b', { target: TH4.hit, time: tti - TH4.rel, at: 0.46, travel: 0.6, fade: 0.2, onHit: () => { chef.hand.R?.mesh.getWorldPosition(TH4.from); chef.empty('R'); PAN2.t = 0; PAN2.m.visible = true; au()?.sfx('whoosh', 1.3); } }); chef.say('PRENDI QUESTO!', { key: 'r4', quiet: true }); }
      if (TH4.b && !TH4.b.hit) TH4.b.time = Math.max(0.001, tti - TH4.rel);
      if (PAN2.t < 9 && PAN2.m.visible) flyPan(g, tti, dt);
    }, restore() { TH4.b = null; PAN2.t = 9; PAN2.m.visible = false; this.rang = this.rack = false; } });
  hazards.push(run4);
  const T_DOWN = -0.2, T_RACK = -0.86;      // (seconds after he is under it: it strikes the floor; it is in the rack)
  const flyPan = (g, tti, dt) => {
    PAN2.t += dt; const p = PAN2.p, q = PAN2.m; const fl = TH4.hit, dn = _w.set(fl.x + 11.5, 0.5, fl.z);
    if (tti > 0) { const u = clamp(1 - tti / TH4.rel); p.lerpVectors(TH4.from, fl, u); p.y += 1.6 * u * (1 - u) * 4 * 0.6; }
    else if (tti > T_DOWN) p.lerpVectors(fl, dn, clamp(tti / T_DOWN));
    else { const T = T_DOWN - T_RACK, t = Math.min(T, T_DOWN - tti), y1 = RK.y - 4.6; if (!run4.rang) { run4.rang = true; au()?.sfx('clang', 1.4); g.fx.sparks(dn.x, 0.3, dn.z, 18, 1, 0); dir.impact(0.35, 1, 0.1); } p.set(lerp(dn.x, xRack, t / T), 0.5 + ((y1 - 0.5) / T + 0.5 * GRAV * T) * t - 0.5 * GRAV * t * t, lerp(dn.z, RK.z, t / T));
      if (t >= T && !run4.rack) { run4.rack = true; q.visible = false; PAN2.t = 9; au()?.sfx('clang', 1.5); au()?.sfx('crash', 1); dir.impact(0.6, -1, 0.2); g.fx.sparks(p.x, p.y, p.z, 26); D.spawn('pan', p, V(9, 6, 14), V(9, 5, 7), { tint: 0x6a6a72 }); RK.list[0].shake = 1; } }
    q.position.copy(p); q.rotation.set(0.12 * Math.sin(PAN2.t * 20), -PAN2.t * 26, tti < T_DOWN ? PAN2.t * 19 : 0.1, 'YXZ');
  };
  // --- the men at the range and at the table, along whose backs all this comes: they are moved where the lens will not run into them while nobody looks, and get out of the way as he comes
  const beside = [of('chop', { seed: 40 }), of('sauce', { seed: 43, keep: true }), of('fry', { seed: 46 }), of('expo', { seed: 49 })]; folk.push(...beside);
  const [rosa, beppe, longCook, redCook] = beside, tail = [[rosa, -62, -39, 28, -4.3], [beppe, -65.5, -34, 34, 3.6]], ends = [[longCook, 77.2, -73.4, -1.05], [redCook, 75.0, -69.8, -1.2]];
  // (before he throws, his free hand goes out for the rat, wide open, right into the picture, the pan far behind him: art/targets/p3)
  const CLAW = { at: V(), q: new THREE.Quaternion(), on: false, f: V(), n: V(), x: V(), sh: V(), m: new THREE.Matrix4() };
  const claw = (on) => {
    if (on === CLAW.on) return; CLAW.on = on; const m = chef.m; if (!on) { m.handTo('L', null, {}); m.shape('L', null); m.lean(0, 0); return; }
    m.handTo('L', CLAW.at, { w: 1, rate: 4.2, q: CLAW.q, elbow: [4.4, -4.2, 3] }); m.shape('L', 'open'); m.lean(0.85, 0); chef.h.feel?.({ rage: 1, scream: 0.95 }, 1, 0.1);
  };
  const clawAt = (t) => {
    const { at, q, f, n, x, sh, m } = CLAW; chef.m.shoulder('L', sh); f.copy(rat).sub(sh); f.y = 0; f.normalize(); const sn = 0.5 * Math.sin(t * 13);
    at.copy(sh).addScaledVector(f, 7.4 + sn).add(x.set(f.z, 0, -f.x).multiplyScalar(2.3)).setY(sh.y - 4.6 + 0.4 * Math.sin(t * 9)); n.copy(f).multiplyScalar(0.72); n.y = -0.7; f.multiplyScalar(0.72); f.y = 0.7; f.addScaledVector(x, 0.12); n.addScaledVector(f, -n.dot(f)).normalize(); f.negate(); x.crossVectors(f, n); q.setFromRotationMatrix(m.makeBasis(x, f, n));
  };
  const runCast = (g, c, dt) => {
    if (c === ghost) return; const s = c.s, sp = SP; if (!chef.on && s < 90) { const q = PC.at(Math.max(0, s - 14), _g), d = Math.max(0, 14 - s); chef.enter(q.x - q.fx * d, q.z - q.fz * d, q.heading, 'idle_a'); panIn(); }      // (the way begins under the rat's own feet: he stands before its beginning)
    // (from the front we see his face, however deep he bends: he never takes his eyes off the rat - art/targets/p3)
    if (chef.on) chef.stare(s < TURN.a + 4 ? _st.copy(g.app.camera.position).sub(rat).multiplyScalar(0.55).add(rat).setY(5.5) : null, { max: 0.5, chest: 0, rate: 9 });
    if (chef.on) { chef.look(rat); const next = c.hazards.find((h) => h.actor === chef && !h.passed) || (run4.passed ? null : run4); if (!run4.b && !TH4.b) chef.pursue(PC, s, next ? 13 : 16, dt, { lat: pl.tx * 0.8, base: sp, style: 'chase_low', max: 38, rest: s > run3.sHit ? 0.08 : 0.26 });      // (after the third blow he comes on, round the table's corner into the aisle: there he throws, where everybody sees him)
    else if (TH4.b?.hit && s > TH4.s + 6) chef.pursue(PC, s, 20, dt, { base: sp, style: 'run_a', rest: 0.5 }); if (s > 150) chef.leave(); }
    { const tti = (TH4.s - s) / sp, on = chef.on && !run4.passed && tti < 1.42 && tti > 0.62; claw(on); if (chef.on && tti < 1.5 && tti > 0.2) clawAt(s / sp); }
    // (everybody who hears it comes running: round the table's corner, after the chef)
    tail.forEach(([a, x, z, gap, lat], i) => { const at = !a.on && s > 54 + 3 * i && s < 76 && [[x, z], [-58, -30], [-53, -27.5], [-46, -26]].find((q) => !inView(g, q[0], q[1], 15)); if (at) { a.enter(at[0], at[1], at[0] === x ? Math.PI - 0.2 : -2.3, 'run_a');      /* (from where the lens does not see him begin, however wide the picture) */ a.h.feel?.(i ? 'rage' : 'surprise', 1, 0.1); a.say(i ? 'PRENDETELO!' : 'UN TOPO!', { key: 'tail', quiet: i > 0 }); } if (!a.on) return; a.look(rat); a.pursue(PC, s, gap, dt, { lat, base: sp, style: i ? 'jog_a' : 'run_a', max: 34, from: s - gap - 6 }); if (s > 130) a.leave(); });
    // (and at the end of the range two of them see everything that hangs there come down, one after the other, towards them)
    ends.forEach(([a, x, z, h], i) => { if (!a.on && s < C_END - 6) { a.enter(x, z, h, 'idle_a'); } if (!a.on) return; const d = cx(58) - s; a.look(rat); a.h.feel?.(d > 60 ? 'surprise' : 'fear', 1, 0.3); if (d < 58 - 9 * i && !a.jumped) { a.jumped = true; a.play('startle_a', { fade: 0.15, root: 'stay' }); if (!i) a.say('AIUTO!', { key: 'jump' }); } if (d < 34 - 13 * i && !a.ducked) { a.ducked = true; a.play('cover_head', { fade: 0.18 }); } });
  };
  // (a picture held upright is too narrow for the two of them side by side: there the lens goes round the rat until the chef is right behind him - as far as there is room on that side)
  const ORB = { a: 0, p: 0, s: -99 }, _oh = V(), orbit = (g, s, cam, k) => {
    cam.aim = 0; const up = clamp((1.2 - g.app.camera.aspect) / 0.4) * (1 - k); if (up <= 0 || !chef.on) { ORB.s = -99; ORB.a = ORB.p = 0; return; }
    const f = PC.at(s, _g), dx = chef.pos.x - rat.x, dz = chef.pos.z - rat.z, side = dx * f.rx + dz * f.rz, back = -(dx * f.fx + dz * f.fz), D = cam.dist * 0.8, lx = pl.x * cam.follow, room = f.x + f.fx * D > -67 ? 4.4 : 8.5;
    let a = back > 0 ? 0.74 * Math.atan2(side, Math.max(10, back)) : ORB.a; a = clamp(a, -Math.asin(clamp((room - lx) / D, 0, 0.42)), Math.asin(clamp((room + lx) / D, 0, 0.42)));
    const ds = s - ORB.s, e = ds < 0 || ds > 6 ? 1 : 1 - Math.exp(-ds * 0.2); ORB.a = lerp(ORB.a, a, e); ORB.s = s;
    // (where there is not room enough it looks a little towards him as well: his face just inside the picture, the rat well inside it on the other side)
    const c = Math.cos(ORB.a), q = Math.sin(ORB.a), bx = f.x + f.rx * lx, bz = f.z + f.rz * lx, ox = bx + D * (c * f.fx - q * f.rx), oz = bz + D * (c * f.fz - q * f.rz), A = cam.ahead * c, tx = bx - f.fx * A - ox, tz = bz - f.fz * A - oz, L = Math.hypot(tx, tz), ux = tx / L, uz = tz / L;
    const ang = (x, z) => Math.atan2((z - oz) * ux - (x - ox) * uz, (x - ox) * ux + (z - oz) * uz), H = Math.tan(cam.fovH * Math.PI / 360), h = chef.m.headPos(_oh), tc = ang(h.x, h.z), tr = ang(rat.x, rat.z), i1 = Math.atan(0.62 * H), i2 = Math.atan(0.56 * H);
    const p = Math.abs(tc) > 1.1 ? 0 : tc < 0 ? Math.max(Math.min(0, tc + i1), Math.min(0, tr - i2)) : Math.min(Math.max(0, tc - i1), Math.max(0, tr + i2)); ORB.p = lerp(ORB.p, p, e); cam.yaw += ORB.a * up; cam.aim = L * Math.tan(ORB.p) * up;
    { const r = 2.6 * up * (1 - smooth((Math.hypot(ox + 47.8, oz + 64.4) - 1.6) / 6.5)); cam.height += r / 0.64; cam.lookY += r * 0.35; }          // (over the copper pot that stands at the foot of the range, not through it)
  };
  // (a wide screen would cut the man off at the belt: there the lens lies low and opens as wide as it takes, the rat at the foot of the picture, the chef towering over him with his whole figure and his face: art/targets/p3, p5)
  const TOW = { v: 57, c: 14, s: -99 }, _th = V(), tower = (g, s, cam, k) => {
    const A = g.app.camera.aspect, w = clamp((A - 1.2) / 0.3) * (1 - k); cam.lim = 0; if (w <= 0) { TOW.s = -99; return; }
    const f = PC.at(s, _g), dist = 16.4, D = dist * 0.8, ly = 2.24, lx = pl.x * cam.follow, ox = f.x + f.rx * lx + f.fx * D, oz = f.z + f.rz * lx + f.fz * D, R = 180 / Math.PI, foot = -Math.atan(ly / D) * R - 5.5; let v = 57, c = foot + 28.5;
    if (chef.on) { const h = chef.m.headPos(_th), dx = h.x - ox, dz = h.z - oz, d = Math.hypot(dx, dz); if (dx * f.fx + dz * f.fz < -6) { const top = Math.atan((h.y + 6.4 - ly) / d) * R + 1; v = clamp(top - foot, 53, 64); c = foot + v / 2; } }
    const ds = s - TOW.s, e = ds < 0 || ds > 6 ? 1 : 1 - Math.exp(-ds * 0.16); TOW.v = lerp(TOW.v, v, e); TOW.c = lerp(TOW.c, c, e); TOW.s = s;
    cam.dist = lerp(cam.dist, dist, w); cam.height = lerp(cam.height, ly / 0.64, w); cam.lookY = lerp(cam.lookY, ly + Math.tan(TOW.c / R) * (D + cam.ahead) - 0.38, w); cam.fovH = lerp(cam.fovH, wideH(A, TOW.v), w); cam.lim = 0.9 * w;
  };
  const chase = new RunClip(game, {
    name: 'chase', path: PC, speed: SP, s1: C_END,
    camKeys: [{ s: 0, ...FRONT, dist: 12, height: 3.4, lookY: 6.4, fovH: 52, lag: 30 }, { s: 14, ...FRONT, lag: 24 }, { s: 34, ...FRONT }, { s: TURN.a, ...FRONT }, { s: TURN.b, ...BACK }, { s: C_END - 12, ...BACK }, { s: C_END, ...CAM }],
    onEnter(g, c) { g.quiet = true; staging(true); if (!baker.on) { baker.enter(BAKER.x + 4.5, BAKER.z + 1.5, -H2, 'idle_a'); baker.play('startle_back', { at: 1.2, fade: 0.01 }); }      // (begun here, after the last heart: the pastry cook is where the flour left him, not at his table by the way)
      mouse.cheeseVisible = true; dir.headingInit = false; dir.blend(c.s < 1 ? 0.3 : 0.01); mouse.root.visible = true;
      if (c.s > 1) { for (const [a] of ends) if (c.s < cx(58) - 20) { a.jumped = a.ducked = false; a.leave(); } for (const R of RK.list) if (R.h && c.s < R.h.sHit - 3) { R.t = -1; R.chL.visible = true; } } },          // (and so do the two at the end of the range, and the racks)
    onUpdate(g, c, dt) { mouse.fear = 0.8; mouse.flour = clamp(1 - (c.s - 40) / 100, 0.12, 1); if (c.s < 90) { this.pf = (this.pf || 0) - dt; if (this.pf <= 0) { this.pf = 0.03 + c.s * 0.0012; const p = mouse.root.position, h = mouse.root.rotation.y; g.fx.wisp(p.x - Math.sin(h), p.y + 0.6, p.z - Math.cos(h), -Math.sin(h), -Math.cos(h)); } } mouse.lookBack = c.s > 8 && c.s < TURN.a ? win(c.s, 30, 42, 3, 3) + win(c.s, 56, 66, 3, 3) + win(c.s, 78, 88, 3, 3) : 0; },
    // the lens lets him run past: it turns round on the spot as the pan flies over, close by his side - and is behind him
    leave() { mouse.fear = 0; },
    onCam(g, c, cam) { const k = clamp((c.s - TURN.a) / (TURN.b - TURN.a)); orbit(g, c.s, cam, k); tower(g, c.s, cam, k); if (k > 0 && k < 1) { const q = Math.sin(Math.PI * k); cam.dist *= 1 - 0.36 * q; cam.ahead *= 1 - 0.92 * q; cam.lookY = lerp(cam.lookY, 3, q); cam.lag = lerp(cam.lag, 46, Math.min(1, 2 * q)); } },
  });
  chase.hazards.push(run1, run2, run3, run4);
  RX.forEach(([x, lat, name, sc], i) => {
    const s = cx(x), hx = x + 2.6, load = [['ladle', -3.4], ['garlic', -1.6], ['ladle', 3.5]].map(([k, lx]) => ({ x: lx, build: FP.hung[k]() }));
    const G = new THREE.Group(), fr = mesh((b) => FP.rack(b, { load })), chL = mesh((b) => FP.chain(b, 4.2, 16)), chR = mesh((b) => FP.chain(b, 4.2, 16));
    G.position.set(hx, RK.y, RK.z); chL.position.set(-4.3, 0, 0); chR.position.set(4.3, 0, 0); const piv = new THREE.Group(); piv.add(fr); G.add(piv, chL, chR); scene.add(blind(G, 'ghost cake escape')); things.push(G);
    const R = { i, x: hx, G, piv, fr, chL, chR, t: -1 }; RK.list.push(R);
    // (its big piece hangs in the middle of it, by its handle)
    const K0 = { pan: 1.7, potS: 1.45, pot: 2.0, saucepan: 1.35 }[name] * sc, hangY = RK.y - 4.35 - K0 - 2.6;
    const h = new Falling(game, PC, { s, lat, name, scale: sc, y: hangY, always: true, land: 0.42, drift: V((RK.z - AN) * PC.at(s, {}).rz - lat, 0, hx - x), q0: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, H2)), whole: true, id: 'rack' + i,
      wind: (tti) => { const k = win(tti, 0.2, 1.7, 0.4, 0.2); return { x: 0.22 * k * Math.sin(tti * 11 + i), z: 0.16 * k * Math.sin(tti * 8.3) }; }, onGo: () => { R.t = 0; au()?.sfx('clang', 0.8); au()?.sfx('cratecreak', 0.6); } });
    blind(h.hang, 'ghost cake escape'); chase.hazards.push(h); hazards.push(h); R.h = h;
  });
  // --- and the last of them, the one that hangs across the way at the end of the range, comes down whole: over it
  const BAR = { x: 58, y: RK.y - 4.2, land: 0.8 }, BAR_T = Math.sqrt((2 * (BAR.y - 0.2)) / GRAV), barM = mesh((b) => { b.push([0, 4.2, 0], [0, 0, 0]); FP.rack(b, { long: 9.6, wide: 2.3 }); b.pop(); for (const [x, r, h, ry, c] of [[-3.4, 1.15, 1.35, 0.5, C.copper], [-0.7, 1.3, 1.6, 2.4, C.copper], [2.2, 1.05, 1.2, 3.6, 0xa9a39a], [4.0, 0.8, 1.0, 1.0, C.copper]]) PR.saucepan(b, x, 0.12, 0.1 * Math.sin(x * 3), { r, h, ry, color: c }); }), barY = (tti) => { const t = BAR.land + BAR_T - tti; if (t < 0) return BAR.y; if (t < BAR_T) return BAR.y - 0.5 * GRAV * t * t; const b = t - BAR_T; return 0.2 + (b < 0.26 ? 0.5 * GRAV * b * (0.26 - b) : 0); };
  const bar = new Solid(game, PC, { s: cx(BAR.x), id: 'bar', still: false, always: true, how: 'trip', mesh: barM, boxes: (tti) => { const y = barY(tti); return [{ x0: -5, x1: 5, y0: y - 0.2, y1: y + 1.5, z0: -1.2, z1: 1.2 }]; },
    move(tti) { const y = barY(tti), t = BAR.land + BAR_T - tti, f = t > 0 ? smooth(t / 0.3) : 0; barM.position.y = y; barM.rotation.set(0, 0.1 * f, t > 0 && t < BAR_T ? 0.12 * Math.sin(t * 9) : 0.05 * Math.sin(t * 40) * Math.exp(-Math.max(0, t - BAR_T) * 9) * (t > 0 ? 1 : 0)); barCh.visible = t < 0.02; if (t > BAR_T && !this.rang) { this.rang = true; const p = this.root.position; au()?.sfx('clang', 1.4); au()?.sfx('trayDrop', 0.8); game.fx.sparks(p.x, 0.3, p.z, 20); game.fx.dust(p.x, 0, p.z, 8, 6, 0.8); dir.impact(0.3, -1, 0.2); } },
    restore() { this.rang = false; barM.position.y = BAR.y; barM.rotation.set(0, 0, 0); barCh.visible = true; } });
  const barCh = new THREE.Group(); { const c1 = mesh((b) => FP.chain(b, 4.2, 16)), c2 = mesh((b) => FP.chain(b, 4.2, 16)); c1.position.set(0, RK.y, -4.7); c2.position.set(0, RK.y, 4.7); barCh.add(c1, c2); barCh.position.set(BAR.x, 0, AN); scene.add(blind(barCh, 'ghost cake escape')); blind(bar.root, 'ghost cake escape'); } bar.restore(); chase.hazards.push(bar); hazards.push(bar);
  const rackMove = (dt) => { for (const R of RK.list) { if (R.shake > 0) R.shake = Math.max(0, R.shake - dt * 1.6);
    if (R.t < 0) { const h = R.h, tti = h.active ? (h.sHit - chase.s) / SP : 9, k = win(tti, 0.2, 1.7, 0.4, 0.2) + 3 * (R.shake || 0); R.piv.rotation.set(0.05 * k * Math.sin(tti * 9), 0, 0.03 * k * Math.sin(tti * 12)); R.piv.position.set(0, 0, 0); continue; }
    // (its west chain has gone: it swings down on the other one, and hangs there)
    R.t += dt; const a = 1.28 * (1 - Math.exp(-3.2 * R.t) * Math.cos(6.4 * R.t)); R.piv.position.set(4.3 - 4.3 * Math.cos(a) - 4.2 * Math.sin(a) * 0, -4.3 * Math.sin(a) * 0, 0); R.piv.position.x = 4.3 * (1 - Math.cos(a)); R.piv.position.y = -4.3 * Math.sin(a); R.piv.rotation.set(0.1 * Math.sin(R.t * 5) * Math.exp(-R.t), 0, a); show(R.chL, false);
  } };

  // --- the day's wine, brought up from the cellar and stood down by the west wall's corner: three demijohns in their straw. There from the start: the first run goes past them
  const wine = mesh((b) => {
    K.demijohn(b, 0.85, 0, -1.2, { r: 2.1, h: 6.3, ry: 0.4 }); K.demijohn(b, -1.3, 0, 2.0, { r: 1.7, h: 5.2, ry: 2.1, straw: 0xa07a3c }); K.demijohn(b, 1.65, 0, 2.6, { r: 1.3, h: 4.2, ry: 1.1, glass: 0x4f6f34, straw: 0xc09a58 });
    K.scraps(b, [[-2.3, -0.9], [0.1, 0.9], [2.5, 0.5], [-0.5, 4.0], [-3.2, 3.1], [1.2, -3.6]], 0xc9a85e, 1.3);
  }); wine.position.set(-77.5, 0, -43.06); wine.rotation.y = Math.PI; scene.add(wine);

  // ------------------------------------------------------------------ the stage: what is there only for this, and what has to be out of the way
  let on = false;
  const staging = (v) => {
    if (v === on) return; on = v; pileSide.visible = v; pileMid.visible = v; if (v) { pileSide.reset(); pileMid.reset(); }
    for (const o of [X.climbCrate, X.k1Crates]) if (o) o.visible = !v; if (X.broom) X.broom.lapHide = v;
  };
  const clips = [ride, ghost, chase], TAIL = ['traffic', 'cake', 'escape'];
  const film = {
    actors: { chef, trayMan, plateMan, potMan, tunaN, tunaS, baker, rosa, beppe, longCook, redCook },
    clips, hazards, sled, path: PS, ride, ghost, chase, cam0: SCAM0, land: V(71, 0, -46.5), wine: { x: wine.position.x, z: wine.position.z, across: 2.95, along: 3.6 },
    /** the chef has turned round from the table, the pan in his hand: he stands in the aisle and sees it come */
    chefIn(g) { X.CH.mode = 'hunt'; X.chef.show?.(null); chef.enter(29.6, AS - 5.9, H2 - 0.12, 'idle_hips'); panIn(); },
    /** the end of the bowl's throw (chaos.js): the tray, let go by the dish man, comes down spinning just in time. t: seconds till he lands in it */
    pre(g, t) {
      if (t < 0.5 && !chef.on) { this.chefIn(g); trayMan.enter(75.6, -37.5, -H2 - 0.5, 'idle_a'); }
      if (t < 0.45 && !this.fright) { this.fright = true; trayMan.play(['startle_back', 'startle_a'], { fade: 0.1 }); trayMan.say('IL MIO VASSOIO!', { key: 'tray' }); } if (trayMan.on) trayMan.look(rat);
      const T = 0.62, L0 = this.land; if (t > T) { sled.root.visible = false; this.fright = false; return; }
      const u = clamp(1 - t / T), drop = u < 0.55 ? 1 - (u / 0.55) ** 2 : 0, ring = u >= 0.55 ? (1 - u) / 0.45 : 1;
      sled.root.visible = true; sled.yaw = 3 + u * 11; sled.mesh.rotation.y = sled.yaw; sled.root.position.set(lerp(L0.x + 4.5, L0.x, smooth(u / 0.6)), 7.5 * drop + (u >= 0.55 ? 0.25 * ring : 0), lerp(L0.z + 6, L0.z, smooth(u / 0.6))); sled.root.rotation.set(0.5 * drop + 0.2 * ring * Math.sin(u * 40), 0, 0.4 * drop + 0.2 * ring * Math.cos(u * 40));
      if (u >= 0.55 && !this.rang) { this.rang = true; au()?.sfx('trayDrop', 1); } if (u < 0.5) this.rang = false;
    },
    folk,
    update(g, dt) {
      const c = g.clip; if (c === ride) { if (!chef.on && c.s < slam1.sHit) this.chefIn(g); rideCast(g, ride, dt); } else if (c === ghost || c === chase) runCast(g, c, dt); else if (c?.name === 'bowl' && chef.on) chef.look(rat);
      for (const a of folk) a.update(dt);
      const over = on && !clips.includes(c) && c?.name !== 'bowl', tail = over && TAIL.includes(c?.name); if (over) { for (const a of folk) if (!(tail && a.lent)) a.leave(); platesG.visible = false; if (!tail) staging(false); }      // (TAIL: the finale, film/cake.js - its own people stay)
      rackMove(dt); if (!clips.includes(c) && c?.name !== 'traffic') mouse.flour = 0; if (c !== ride && c !== ghost && c?.name !== 'bowl') sled.root.visible = false; },
    reset() { for (const a of folk) a.leave(); for (const a of beside) a.jumped = a.ducked = false; TH4.b = null; slam0.b = null; PAN2.t = 9; PAN2.m.visible = false; rideReset(); this.fright = false; for (const h of hazards) h.reset(-999, game); sled.reset(); canStack.reset(); canStack.visible = false; pileMid.reset(); pileSide.reset(); on = true; staging(false); for (const R of RK.list) { R.t = -1; R.chL.visible = true; } mouse.flour = 0; game.app.gfx.look.flash = 0; },
    restart() { this.reset(); }, reroll() {},
  };
  (game.film ||= {}).kitchen = film; return film;
}
