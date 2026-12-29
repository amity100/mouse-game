// THE DINING ROOM (dining18): the section after the storeroom's gap. New file; chaos.js hooks it in (DINING HOOK n/5).
//
// The rat comes out of the hole in the hall's north wall and has to get to the front door, right through the evening service:
//   emerge   (cine, ~2.2 s) low by the hole: a waiter's legs cross close in front with a covered dish, the hall glows beyond
//   feet     the main aisle: two guests standing talking (he runs between or round their shoes), a waiter coming the other way
//            with a tray, a lady who steps back into his way without looking
//   chairs   a right turn in between two rows of tables: three diners get up - each chair is shoved back into his way
//   baby     a left turn UNDER the long banquet table. A baby girl is sitting under it: "oh!" - a toy! She slaps a hand down at him
//            as he passes, then comes after him on all fours (the lens turns round and runs ahead of him: he comes at us, she
//            behind him), lurching and slapping at him, squealing with joy
//   uproar   out at the table's far end. Her mother sees what her daughter is chasing: "LA BAMBINA! UN TOPO!" - the room goes up.
//            A big man stamps at him, a waiter backs into a table (it goes over) and his tray's plates and glasses rain down and
//            shatter on the floor in front of him, two more stamp at him as he threads the last tables - and out of the front door
//   out      (v58: alley.js) out through the trattoria's back door into the alley where the chef comes after him
// FAIR BY CONSTRUCTION: every threat here is a Contact (diningacts.js): he is hit only when a shoe, a chair leg, a hand or a plate
// really touches him as drawn. The lanes each threat announces (for the crumbs, the autopilot and the tests) are where it WILL be.
// Everything of an attempt is put back by stage() (a restart, a rewind).
import * as THREE from 'three';
import { RunClip, CineClip } from './game.js';
import { Path } from './path.js';
import { Contact, Stomper, Stroller, footCols } from './diningacts.js';
import { Lying } from './hazards.js';
import * as KIT from './dinekit.js';
import * as PR from '../world/props.js';
import { F as FP, fmesh } from '../world/facetprops.js';
import { Human } from '../world/human.js';
import { BabyActor, POUNCE_T } from '../world/acts18.js';
import { GuestActor, ROSE, uproar as uproarParts } from './guests.js';
import { buildDiningSet, DINE, ROUTE, PLAN, HALL, clocheTray } from '../look/dining2.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, mulberry32 } from '../engine/util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PI = Math.PI, _f = {}, _g = {}, _v = V(), _v2 = V();

export function buildDining(game, X = {}) {
  const app = game.app, scene = game.scene, mouse = game.mouse, dir = game.director, models = app.models, SP = X.speed ?? 17, CAM = X.cam, SP_B = 10.5;      // (v39: under the table a little slower - she is after him for longer)
  const sideRng = X.sideRng || ((g, salt) => mulberry32(salt * 7919 + 1));
  const SET = game.app.early?.dining || buildDiningSet(game, {}), AN = SET.anchors, LT = PLAN.long, camP = app.camera.position;
  const PATH = new Path(ROUTE), sAt = (x, z) => PATH.nearest(x, z);
  /** a point beside his way: s along it, lat across it (+ = his right) */
  const W = (s, lat, out = V()) => { const f = PATH.at(s, _g); return out.set(f.x + f.rx * lat, 0, f.z + f.rz * lat); };
  const headingAt = (s) => PATH.at(s, _g).heading;
  // ---- the route's marks
  const S_OUT = 9, S_F1 = sAt(AN.aisle.x, PLAN.zB - 9), S_T0 = sAt(LT.x, LT.z0 + 8.3), S_T1 = sAt(LT.x, LT.z1 + 2.5), S_END = sAt(AN.aisle.x, HALL.z1 + 8);
  const G = new THREE.Group(); G.name = 'd2actors'; SET.root.add(G);
  const au = () => game.audio;

  // ================================================================== the people
  const P = (o) => new Human(models, o);
  const suit = (head, jacket, trousers, hair, skin, scale = 1, extra = {}) => P({ body: 'suit', head, scale, headScale: 1.08, skin, iris: 0x3a2a1a, buttons: null, palette: { jacket, trousers, apron: 0xf4f1ea, trim: 0x7a1826, hair, shoe: 0x141112 }, ...extra });
  const dress = (c1, c2, hair, skin, scale = 0.93) => P({ body: 'lady', head: 'lady', scale, headScale: 1.1, handScale: 0.7, skin, iris: 0x3a2416, buttons: null, palette: { dress: c1, skirt: c2, leg: skin, shoe: 0x2a0b0d, sole: 0x140808, trim: 0xf3efe6, hair, lip: 0xb5343a, petal: c1, gold: 0xd9a84a } });
  const C = game.cast, ACT = [], seatOf = (id) => { for (const t of AN.tables) for (const s of t.seats) if (s.id === id) return { ...s, table: t }; return null; };
  const seatsBy = (role) => AN.tables.flatMap((t) => t.seats.filter((s) => s.role === role).map((s) => ({ ...s, table: t })));
  /** an actor: h (the person), vis [s0, s1] (the stretch of the route over which he is on), full: the full meshes whatever the tier / distance */
  const add = (name, h, o = {}) => {
    const i = game.people.indexOf(h); if (i >= 0) game.people.splice(i, 1);      // (their detail and shadows are this file's: who is a principal changes with the phase)
    G.add(h.root); const a = { name, h, seed: ACT.length * 3 + 5, vis: [-1, 1e9], full: [1e9, -1], baby: false, seat: null, chair: null, act: null, st: null, ...o };
    if (a.seat) a.chair = SET.dyn.chairs[a.seat.id] || null;
    a.eyes = []; h.B.head.traverse((m) => { if (m.isMesh && !m.isSkinnedMesh) a.eyes.push(m); });      // (two glossy spheres, 1344 triangles apiece: only on a face that is near)
    ACT.push(a); return a;
  };
  const push = seatsBy('push'), sit = seatsBy('sit');
  const A = {
    lady: add('lady', C.lady(), { seat: seatOf('E1.1'), vis: [-1, 120] }), gent: add('gent', C.gent(), { seat: seatOf('E1.2'), vis: [-1, 120] }),
    elder: add('elder', C.elder(), { seat: seatsBy('elder')[0], vis: [-1, 130] }),
    wCross: add('wCross', C.waiterR(), { vis: [-1, 60], full: [-1, 40] }),
    // (v39) the feet: people on errands of their own. cplM and stepL are the two who nearly tread on him
    cplM: add('cplM', suit('gent', 0x3a3438, 0x332a2a, 0x2a1e18, 0xe6b494, 1.02), { vis: [-1, 125], full: [-1, 110] }), cplN: add('cplN', C.nonna(), { vis: [-1, 110], full: [-1, 90] }),
    wTray: add('wTray', C.waiterT(), { vis: [-1, 105], full: [-1, 100] }), wGirl: add('wGirl', C.waitress(), { vis: [-1, 118], full: [-1, 100] }),
    stepL: add('stepL', dress(0x64323e, 0x562a36, 0x4a2c16, 0xf0c9b0, 0.95), { vis: [-1, 110], full: [-1, 100] }),
    push1: add('push1', suit('waiter', 0x5a3a26, 0x2b2622, 0x15100d, 0xcc9773, 0.98), { seat: push[0], vis: [40, 260], full: [95, 195] }),
    push2: add('push2', suit('cookC', 0x4e4244, 0x352a2a, 0x5a3826, 0xf5d0b6, 0.97), { seat: push[1], vis: [40, 260], full: [95, 195] }),
    baby: add('baby', Object.assign(C.baby(), { near: 2.4 }), { baby: true, vis: [100, 1e9], full: [100, 1e9] }),
    mother: add('mother', dress(0xd6bfa2, 0xc6a88c, 0x1d1310, 0xedc2a2, 0.94), { seat: seatsBy('mother')[0], vis: [150, 1e9], full: [S_T1 - 12, 1e9] }),
    father: add('father', suit('gent', 0x352f34, 0x2e2424, 0x4a2c16, 0xe6b494, 1.03), { seat: seatsBy('father')[0], vis: [150, 1e9], full: [S_T1 - 6, 1e9] }),
    stA: add('stA', suit('handA', 0x3a4a3a, 0x2a2622, 0x1b1310, 0xcf9a78, 1.06, { headScale: 1.12 }), { vis: [S_T1 - 2, 1e9], full: [S_T1 - 2, 1e9] }),
    wDrop: add('wDrop', C.waiterS(), { vis: [S_T1 - 2, 1e9], full: [S_T1 - 2, 1e9] }),
    sit1: add('sit1', dress(0x6a2a5a, 0x5a224c, 0x23150e, 0xe6b494, 0.92), { seat: sit[0], vis: [S_T1 - 2, 1e9], full: [S_T1 - 2, 1e9] }), sit2: add('sit2', suit('elder', 0x5c4a46, 0x42363a, 0xb4b1ac, 0xd9a58c, 0.98), { seat: sit[1], vis: [S_T1 - 2, 1e9] }),
    stB: add('stB', suit('cookB', 0xe2d8c0, 0x857560, 0x1b1310, 0xcc9773, 1.0), { vis: [S_T1 - 2, 1e9], full: [S_T1 + 20, 1e9] }),
    stC: add('stC', suit('handB', 0x5a3a26, 0x2b2622, 0x5c2c18, 0xf5d0b6, 1.0), { vis: [S_T1 - 2, 1e9], full: [S_T1 + 30, 1e9] }),
    runL: add('runL', dress(0xe6dcc4, 0xd6ccb4, 0x6a3a24, 0xf5d0b6, 0.94), { vis: [S_T1 - 2, 1e9] }),
    // (v40) the two who are on their feet at the long table's end when he comes out from under it: the panic shot's faces
    pan1: add('pan1', suit('cookC', 0xcfc4b8, 0x4e4648, 0x3a2a1a, 0xe6b494, 1.0), { vis: [S_T1 - 18, S_T1 + 15], full: [S_T1 - 18, S_T1 + 15] }),
    pan2: add('pan2', dress(0x6c3440, 0x5a2a36, 0x1b1310, 0xf0c9b0, 0.95), { vis: [S_T1 - 18, S_T1 + 15], full: [S_T1 - 18, S_T1 + 15] }),
  };
  // ---- props of the game's
  const cloche = fmesh((b) => b.put('cloche', { seed: 3, k: 0.86 }), { shadow: false }); G.add(cloche);
  const BX = 20, BZ = 520;      // (where the small things are built: their baked light is the uproar's corner)
  const tray1 = SET.dyn.tray(AN.aisle.x, 0, 370), tray2 = SET.dyn.tray(BX, 0, BZ);
  const trayG = SET.dyn.tray(AN.aisle.x, 0, 372), wineG = [SET.dyn.glass(AN.aisle.x, 0, 372, true), SET.dyn.glass(AN.aisle.x, 0, 374, true)];
  const trayGlasses = [SET.dyn.glass(AN.aisle.x, 0, 370, true), SET.dyn.glass(AN.aisle.x, 0, 372, false)];
  const TH = DINE.TABLE_H + 0.2;
  // (v30) THE TWO TABLES THAT GO OVER, whole, one from either side: each lies down on the rim of its top right across two of his lanes
  const TIPS = AN.tables.filter((t) => t.dyn).map((R) => {
    const M = SET.dyn.table(R), Gt = new THREE.Group(); SET.root.add(Gt);
    const items = [SET.dyn.plate(R.x - 3.4, TH, R.z - 2.6, 1), SET.dyn.plate(R.x + 3.2, TH, R.z + 2.8, 2), SET.dyn.glass(R.x - 1.6, TH, R.z + 3.4, true), SET.dyn.glass(R.x + 2.2, TH, R.z - 3.2, true), SET.dyn.bottle(R.x + 0.6, TH, R.z + 0.8, 1), SET.dyn.vase(R.x - 1, TH, R.z - 0.6)];
    return { R, M, G: Gt, items, t: -1, th: 0, dir: V(), axis: V(), shove: 0, base: V() };
  });
  // (v71) the crockery of the crash: three volleys, each two plates on the two lanes it takes and a glass that bursts just off the way
  const flyers = [['plate', 0], ['plate', 2], ['glass', 1]].map(([kind, k], i) => ({ kind, i, w: (i / 3) | 0, j: i % 3, m: kind === 'plate' ? SET.dyn.plate(BX + i, 0, BZ, k) : SET.dyn.glass(BX + i, 0, BZ, !!k), p0: V(), p1: V(), pa: V(), dt: 0, done: false, had: false, off: V() }));
  // a little light under the long table (the baby is seen in there)
  const LAMP = { x: 0, y: 0, z: 0, r: 15, c: [1.0, 0.72, 0.5] };
  const underL = { x: LT.x, y: 6, z: (LT.z0 + LT.z1) / 2, color: new THREE.Color(0xffc890), intensity: 0, base: 0, flicker: 0.04, seed: 3, next: 99, keep: true, group: 'dining' };

  // ================================================================== the dice (their own stream: nobody else's rolls move)
  const RUN = { chSide: 1, chMid: false, foot: [1, 1], footL: [-1, -1], vm: false, s1: 1, cpl: 0, s3: 1, skip: -1, first: 'mother', stA: 1, stB: -1, brd: 1, slip: -1, chT: [0.5, 0.5, 0.5, 0.5], lines: {}, jit: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], chv: [0, 1, 0], wMid: false };
  const reroll = (g) => {
    const r = sideRng(g, 91);
    RUN.s1 = r() < 0.5 ? -1 : 1; RUN.cpl = r.int(-1, 1); RUN.s3 = r() < 0.5 ? -1 : 1; RUN.skip = r() < 0.3 ? r.int(0, 2) : -1;
    RUN.first = r() < 0.6 ? 'mother' : 'father'; RUN.stA = r() < 0.5 ? -1 : 1; RUN.stB = r() < 0.5 ? -1 : 1; RUN.slip = RUN.stB; RUN.brd = -RUN.slip; r();
    RUN.jit = RUN.jit.map(() => r.range(-1, 1));
    RUN.lines = { mother: r.pick(['LA BAMBINA!', 'ODDIO, LA MIA BAMBINA!']), father: r.pick(["C'È UN TOPO! LA BAMBINA!", 'UN TOPO IN SALA!']), woman: r.pick(['UN TOPO!', 'AIUTO!', 'MAMMA MIA!']), stB: r.pick(['PRENDILO!', 'SCHIACCIALO!']), waiter: r.pick(['I PIATTI!', 'SIGNORI, CALMA!']) };
    RUN.chSide = r() < 0.5 ? -1 : 1; r(); r(); RUN.foot = [1, 1]; r(); RUN.chT = [r(), r(), r(), r()];      // (which of the two men gets up. v72: each stroller comes down on his INNER foot - the one nearer the middle of the aisle)
    // (v71) the run's own pattern - never his: where each walker's foot comes down, whether the chair comes out into the middle too,
    // which way the crash's staircase steps across the way
    r(); r(); RUN.footL = [-1, -1]; RUN.chMid = r() < 0.5; RUN.vm = r() < 0.5;      // (v72: each walker keeps to the LEFT side of the aisle, puts the inner foot down on the left lane and turns off to the left - away from him and the lens)
    plan();
    g.diningPick = `chair=${RUN.chSide > 0 ? 'N' : 'S'}${RUN.chMid ? '+mid' : ''} feet=${RUN.footL} first=${RUN.first} crash=${RUN.vm ? 'R>L' : 'L>R'}`;
  };

  // ================================================================== sound
  const said = new Set();
  const headOf = (a) => () => a.h.headPos(_v2);
  /** a line from someone in the hall: always from where he stands (role: lines.js; key: one line per speaker) */
  const say = (a, role, text, power = 1.2, bubble = false) => {
    if (bubble) { const hp = a.h.headPos(_v); game.say?.(text, hp.x, hp.y + 3, hp.z, { life: 1.0, size: 0.7, kind: 'shout', lead: true }); }
    au()?.voice(role, text, power, headOf(a));
  };
  const once = (k, fn) => { if (!said.has(k)) { said.add(k); fn(); } };
  const sfx = (n, a = 1) => au()?.sfx(n, a);

  // ================================================================== THE THREATS
  const lanesNear = (lats, r = 0.68) => [-1, 0, 1].filter((l) => lats.some((x) => Math.abs(x - l * L.lane) < r + 0.52 - 0.05));
  // ---- 1. feet (v39): the hall is full of people on their way somewhere, and two of them put a foot down exactly where he is.
  // Each is a Stroller (diningacts.js): a planned walk whose footprints are laid so that one sole lands ON the lane he is in at
  // the moment he gets there. He was heading for the lane the rat was in 2.6 s before; the last two steps bend to the lane the
  // rat is in 1.2 s before (the lock) - a step a little longer, a little to one side, as anyone alters course in a crowd.
  const sT1 = sAt(AN.aisle.x, 338.5), sT2 = sT1 + 42.3, TSTEP = 0.56;      // (v73: a good second after the old man's stick, which lies between them)      // (v43, the owner: at an ordinary brisk walk - no slow motion here any more)
  const ratLat = (x, z) => { const s0 = sAt(x, z), f = PATH.at(s0, _g); return [s0, (x - f.x) * f.rx + (z - f.z) * f.rz]; };
  const WK = [
    // (v71) each comes down the aisle towards him, and right after the step that matters TURNS OFF to where they were going - so they
    // are out of the aisle before the lens gets there, and the next thing on the floor is in the open. (v72) Both keep to the LEFT side
    // of the aisle, as people do on the way to their own table: the foot comes down on the left lane, he passes on their right, and
    // they turn away from him and the lens. (They walked on down the aisle
    // before - towards the lens, filling the frame for a second just as the stick or the rolls came: unseen.)
    { a: A.stepL, k: 0, step: 0.92, nBack: 12, nFwd: 6, base: 0, turn: true, yawOf: (sH) => headingAt(sH) + PI,      // a lady with her glass, coming down the aisle to her friends' table on the left
      from: [{ x: 41.6, z: 372 }, { x: 40.5, z: 396 }, { x: 28, z: 406 }, { x: -10, z: 406 }], to: [{ x: 47, z: 336.6 }, { x: 55, z: 332.2 }, { x: 61.5, z: 331 }] },
    { a: A.cplM, k: 1, step: 0.9, nBack: 11, nFwd: 7, base: 0, turn: true, yawOf: (sH) => headingAt(sH) + PI,      // a man coming back down the aisle to his place at the window table on the left
      from: [{ x: 41.6, z: 397.3 }, { x: 40, z: 410 }, { x: 30, z: 422 }], to: [{ x: 47, z: 379.1 }, { x: 52.5, z: 378.1 }, { x: 55.5, z: 379.5 }] },
  ];
  // the others who are about (never on his lanes when he gets there): a waiter crossing with a tray further down, an old lady who waits at the aisle's edge to cross
  const AMB = {
    wTray: { opt: { gait: 'walk_elegant', carry: { hand: -1 }, arms: 0.7 }, pts: [{ x: 56, z: 392 }, { x: 46, z: 389 }, { x: 33, z: 387 }, { x: 24, z: 388 }], walk: { t0: -0.9, period: 0.54, step: 0.95 } },      // (v71: a stride further on - clear of the rolls)
    // the waitress with two glasses of red, walking away down the hall as he looks out: always a good way ahead of him; where he turns west she goes straight on
    wGirl: { opt: { gait: 'walk_elegant', rest: 'idle_lady', carry: { hand: -1 }, arms: 0.8, glances: [{ t: -3.3, len: 0.8, yaw: 0.5 }, { t: 1.4, len: 1, yaw: -0.5 }] }, pts: [{ x: 38, z: 330 }, { x: 35.4, z: 352 }, { x: 34.8, z: 378 }, { x: 37.5, z: 396 }, { x: 41.5, z: 414 }, { x: 43, z: 440 }, { x: 51, z: 456, stop: 40 }, { x: 52, z: 457 }], walk: { t0: -5.2, period: 0.56, step: 0.94, half: 0.6 } },
    cplN: { opt: { gait: 'walk_old', rest: 'idle_lady', arms: 0.6, amp: 0.8, glances: [{ t: -0.6, len: 1.6, yaw: -0.8 }, { t: 1.6, len: 2, yaw: 0.7 }] }, pts: [{ x: 22, z: 388 }, { x: 29, z: 381 }, { x: 29.6, z: 379, stop: 30 }, { x: 30.2, z: 378.6 }], walk: { t0: -2.4, period: 0.72, step: 0.72 } },
  };
  const DODGE = [];      // (the lens's reckoning of who is in its way: at, room, weight)
  const JH = { on: false, jumped: false, s: -1 };      // the jump's hand (the pounce)
  /** his way and his footprints for a footfall on lane `lock`, coming from a line that was heading for lane `pre` */
  function chainOf(w, sHit, lock, pre) {
    const sc = w.a.h.opt.scale, Ls = w.st.stride * w.step, hw = 0.78 * sc, yaw = w.yawOf(sHit), dx = Math.sin(yaw), dz = Math.cos(yaw), lx = Math.cos(yaw), lz = -Math.sin(yaw), side = RUN.foot[w.k];
    const centre = (lane) => { const q = W(sHit, lane * L.lane, V()); q.x -= dx * 0.65 * sc + lx * side * hw; q.z -= dz * 0.65 * sc + lz * side * hw; return q; };      // (the middle of the shoe on the lane's middle)
    const c0 = centre(lock), cp = centre(pre);
    const back = [c0, { x: cp.x - dx * Ls * 2, z: cp.z - dz * Ls * 2 }, ...w.from], fwd = w.turn ? [c0, ...w.to] : [c0, { x: c0.x + dx * Ls * 1.5, z: c0.z + dz * Ls * 1.5 }, ...w.to];      // (turn: off to the side at once)
    const along = (pts, d) => { for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i], p1 = pts[i + 1], l = Math.hypot(p1.x - p0.x, p1.z - p0.z); if (d <= l || i === pts.length - 2) { const u = Math.min(1, d / l); return { x: p0.x + (p1.x - p0.x) * u, z: p0.z + (p1.z - p0.z) * u }; } d -= l; } return pts[0]; };
    const C = [], i0 = w.nBack; for (let k = -w.nBack; k <= w.nFwd; k++) C.push(k < 0 ? along(back, -k * Ls) : along(fwd, k * Ls));
    for (let pass = 0; pass < 2; pass++) for (let i = 1; i < C.length - 1; i++) if (Math.abs(i - i0) >= 2) C[i] = { x: (C[i - 1].x + 2 * C[i].x + C[i + 1].x) / 4, z: (C[i - 1].z + 2 * C[i].z + C[i + 1].z) / 4 };
    return C.map((q, i) => { const k = i - i0, p0 = C[Math.max(0, i - 1)], p1 = C[Math.min(C.length - 1, i + 1)], yw = k === 0 ? yaw : Math.atan2(p1.x - p0.x, p1.z - p0.z), sd = side * (k % 2 === 0 ? 1 : -1);
      return { x: q.x + Math.cos(yw) * sd * hw, z: q.z - Math.sin(yw) * sd * hw, yaw: yw + sd * 0.1, side: sd, t: k * TSTEP, k, high: k === 0 ? 1.3 : 1 }; });
  }
  /** the walk as it stands now: what is already behind him is never changed by what the rat does next */
  function printsOf(w, hz) {
    const pre = hz.pre ?? w.base, lock = hz.lock ?? pre, key = `${hz.sHit.toFixed(2)}|${lock}|${pre}|${RUN.foot[w.k]}`; if (w.key === key) return w.prints;
    const c0 = chainOf(w, hz.sHit, w.base, w.base), c1 = pre === w.base ? c0 : chainOf(w, hz.sHit, pre, pre), c2 = lock === pre ? c1 : chainOf(w, hz.sHit, lock, pre);
    const P = c0.map((q, i) => (q.k >= -1 ? c2[i] : q.k >= -3 ? c1[i] : q)), q0 = P[0];
    P.unshift({ ...q0, x: q0.x - Math.cos(q0.yaw) * q0.side * 1.5, z: q0.z + Math.sin(q0.yaw) * q0.side * 1.5, side: -q0.side, t: q0.t - TSTEP, k: q0.k - 1 });
    w.key = key; w.prints = P; w.st.plan(P, TSTEP); return P;
  }
  /** the lanes a walk takes from him round the footfall: wherever one of its shoes is on the floor as he gets there */
  function lanesOf(w, P, sHit, own) {
    const out = new Set([own]), sc = w.a.h.opt.scale;
    for (let i = 1; i < P.length - 1; i++) {
      const q = P[i]; if (q.k === 0 || Math.abs(q.k) > 2) continue; const t0 = q.t - 0.1, t1 = P[i + 1].t + 0.13 * TSTEP + 0.04;
      for (const o of [-1, 0.65, 2.3]) { const [sq, lat] = ratLat(q.x + Math.sin(q.yaw) * o * sc, q.z + Math.cos(q.yaw) * o * sc), tau = (sq - sHit) / SP; if (tau + 0.16 < t0 || tau - 0.16 > t1) continue; for (const l of [-1, 0, 1]) if (Math.abs(lat - l * L.lane) < 0.68 * sc + 0.52 - 0.05) out.add(l); }
    }
    return [...out].sort((x, y) => x - y);
  }
  // (v71, the owner: the hall played the new way - things you SEE coming, not a foot aimed at you at the last moment) each walk is
  // planned from the start to come down on the run's own spot (RUN.footL), and that spot is lit on the floor from 1.4 s out
  const mkFoot = (id, sHit, w, k) => new Contact(game, { type: 'feet', id, sHit, aim: 'fixed', lanes: [RUN.footL[k]], tele: 0.8, zone: [3.6, 3.6], fail: 'flat', marker: true, markerSize: [1.9, 3.3], w, pre: null, lock: null,
    fix() { const l = RUN.footL[k]; this.pre = this.lock = l; w.key = ''; if (w.st) { const ls = lanesOf(w, printsOf(w, this), this.sHit, l); this.lanes = ls.length < 3 ? ls : [l]; } else this.lanes = [l]; this.baseLanes = this.lanes.slice(); },
    onReset() { this.landed = false; this.fix(); },
    anim(tti) { this.cols.clear(); if (w.st && tti < 0.9 && tti > -0.9) w.st.cols(this.cols); } });
  const FT = [mkFoot('foot1', sT1, WK[0], 0), mkFoot('foot2', sT2, WK[1], 1)]; WK[0].hz = FT[0]; WK[1].hz = FT[1];
  // ---- 2. the chair (v39): ONE man gets up - the one on the rat's side of the way (down the middle: either). Hands on the table's
  // edge, he pushes himself and his chair back, and as he rises the backs of his knees shove it the rest of the way: its back
  // legs come to rest ON the lane the rat is in. Nothing moves that he does not move.
  const chairCols = (m, cols) => { const c = Math.cos(m.rotation.y), s = Math.sin(m.rotation.y); for (const lx of [-2.55, 2.55]) for (const lz of [-2.55, 2.55]) { const x = m.position.x + lx * c + lz * s, z = m.position.z - lx * s + lz * c; cols.add(x, 0.4, z, x, 5.6, z, 0.38); } };
  const pushers = [A.push1, A.push2], sideOfP = (a) => (ratLat(a.seat.x, a.seat.z)[1] > 0 ? 1 : -1);
  // (v43, the owner: "random - people move with them, not timed", and right INTO his way) the dice of the run (RUN.chT) say when the
  // man goes (his chair is out in the way 0.7 .. 1.4 s before the rat gets there), how hard and how long he takes over it, which
  // way the chair slews round as his legs shove it, and how far past the middle of the lane its back legs end. The other man, across
  // the way, has his own fidget at his own moment: he hitches his chair back a little, or starts in his seat - never into the lane left free.
  const CHS = { a: null, o: null, mid: false, went: false, oWent: false, done: null };
  const chDice = () => { const T = RUN.chT; return { go: 2.4 - 0.35 * T[0], push: 0.35 + 0.25 * T[1], len: 0.95 + 0.25 * T[2], deep: 0.1 + 0.22 * T[3], skew: (0.07 + 0.13 * T[2]) * ((T[0] * 7.3) % 1 < 0.5 ? -1 : 1), slide: 0.45 + 0.6 * T[1],
    oT: 3.3 - 2.6 * ((T[1] * 5.1) % 1), oScoot: false,      // (v73: the other man only starts in his seat - his chair stays at his table: with the lens over the rows now, a chair hitched out on the free side stood up into the picture)
     oD: -(0.7 + 0.9 * ((T[2] * 4.3) % 1)) }; };
  // (v71) whose chair, and how far, is the run's (RUN.chSide, RUN.chMid) - not his lane: where its legs will stop is lit on the floor
  const CH = new Contact(game, { type: 'chair', id: 'chair', sHit: sAt(pushers[0].seat.table.x, PLAN.zB), aim: 'fixed', lanes: [1], tele: 1.2, zone: [3.4, 3.4], fail: 'trip', marker: true, markWide: true, markerSize: [1.9, 5.4],
    fix() { const sd = RUN.chSide; CHS.a = pushers.find((a) => sideOfP(a) === sd) || pushers[0]; CHS.o = pushers.find((a) => a !== CHS.a); CHS.mid = RUN.chMid; CHS.sd = sideOfP(CHS.a); this.lanes = CHS.mid ? [0, CHS.sd].sort((x, y) => x - y) : [CHS.sd]; this.baseLanes = this.lanes.slice(); },
    onReset(g, passed) { CHS.went = false; this.fix(); if (!passed) CHS.oWent = false; },
    anim(tti) {
      this.cols.clear(); const D = chDice();
      if (CHS.a && !CHS.went && tti <= D.go && tti > 0.4) { CHS.went = true; chairGo(CHS.a, CHS.mid); }
      if (CHS.o && !CHS.oWent && tti <= D.oT && tti > 0.2 && CHS.o.act && !CHS.o.act.busy) { CHS.oWent = true; if (D.oScoot) CHS.o.act.scoot(D.oD); else CHS.o.act.startle(); }
      if (CHS.a && CHS.a.chair && tti < 2.4) chairCols(CHS.a.chair, this.cols);
    } });
  /** how far the chair has to go: its back legs onto the lane beside it and a little past its middle (c0 - 4.3 + deep), or onto the middle one */
  function chairGo(a, mid, now = false) {
    const D = chDice(), c0 = Math.abs(ratLat(a.chair.userData.home.x, a.chair.userData.home.z)[1]), total = c0 - (mid ? 0 : L.lane) - 2.55 + (mid ? 0.4 : 1) * D.deep, slide = mid ? total - 2.6 : D.slide, back = total - slide;
    a.act.pushBack(slide, D.push, { len: D.len, back, skew: D.skew }); a.act.then = ROSE[a.name]();
    if (now) for (let i = 0; i < 120; i++) a.act.update(0.03, {});
  }
  // ---- 3. the baby
  const BB = { spot: V(), slapT: 0, slapP: V(), turned: false, haz: null };
  const mkGrab = (id, sHit, o = {}) => new Contact(game, { type: 'grab', id, sHit, aim: 'player', lockAt: 1.15, tele: 1.2, marker: true, markerSize: [1.9, 2.3], zone: [2.6, 2.6], fail: 'squash', reach: o.reach, first: !!o.first,
    pick(l) { return [this.reach ? clamp(l, this.reach[0], this.reach[1]) : l]; },
    onReset() { this.told = this.fired = false; this.spot = null; },
    onLock() { this.spot = W(this.sHit, this.lanes[0] * L.lane); },
    anim() { this.cols.clear(); if (BB.haz === this && BB.slapT > 0) this.cols.add(BB.slapP.x, 0.5, BB.slapP.z, BB.slapP.x, 0.5, BB.slapP.z, 0.85); } });
  const sG1 = sAt(LT.x, LT.z0 + 5.5);
  const GR = [mkGrab('grab1', sG1, { first: true }), mkGrab('grab2', S_T0 + 12.5)];
  // (v30) THE LEGS UNDER THE TABLE. In the middle of the chase the lens is where SHE is: her eyes, his tail in front of them, her own two
  // hands reaching after him - and the way ahead of him between the guests' shoes. Somebody stretches a leg out there: a lady's, with
  // its red shoe, over two of the lanes (round it, or over it); a long man's, right across (over it).
  const P0 = S_T0 + 17, P1 = S_T0 + 57.5;      // (from here to here we are in her eyes)
  const legMesh = (lady) => fmesh((b) => {      // (the heel on the tiles, the toe up: the way anyone stretches a leg out in front of him. Its toe's side towards -x, the leg back along +x to a knee that is lost in the dark under the table's edge)
    const SK = lady ? { color: 0xdca27e, color2: 0xf0c09c, rough: 0.55, tone: 0.1 } : { color: 0x4c4352, color2: 0x62576a, rough: 0.9, tone: 0.12, mat: 'cloth' }, SH = lady ? { color: 0xb81828, color2: 0xe04048, rough: 0.26, tone: 0.08 } : { color: 0x5a2f1a, color2: 0x82492a, rough: 0.28, tone: 0.12 }, SO = { color: 0x1a100c, rough: 0.8 };
    const k = lady ? 0.84 : 1, X = 1.0, Y = 0.5 * k, A = lady ? -0.62 : -0.98, ca = Math.cos(A), sa = Math.sin(A), q = (x, y) => [X + (x * ca - y * sa) * k, Y + (x * sa + y * ca) * k, 0], S3 = (a) => a.map((v) => v * k);      // (the shoe's own frame: its heel at 0, its toe at -x, turned up round the heel)
    b.fadd(FP.ico(1, 2), { pos: q(-1.75, 0.25), scale: S3([1.3, lady ? 0.46 : 0.62, lady ? 0.62 : 0.84]), rot: [0, 0, A], ...SH }); b.fadd(FP.ico(1, 2), { pos: q(-0.1, 0.55), scale: S3([1.0, 0.85, lady ? 0.6 : 0.78]), rot: [0, 0, A], ...SH });
    if (lady) { b.fadd(FP.cyl(0.3, 0.13, 1.25, 7), { pos: q(0.45, -0.55), rot: [0, 0, A], ...SH }); b.fadd(FP.ico(1, 1), { pos: q(-0.95, 0.75), scale: S3([1.0, 0.42, 0.5]), rot: [0, 0, A - 0.35], ...SK }); }
    else { b.fadd(FP.tbox(2.7, 0.2, 1.5, 0.1, 0.1), { pos: q(-1.75, -0.32), rot: [0, 0, A], ...SO }); b.fadd(FP.tbox(1.1, 0.55, 1.4, 0, 0), { pos: q(0.1, -0.35), rot: [0, 0, A], ...SO }); for (const x of [-0.75, -1.1, -1.45]) b.fadd(FP.tbox(0.12, 0.1, 0.85, 0, 0), { pos: q(x, 0.98 + x * 0.12), rot: [0, 0, A], color: 0x2a1610, rough: 0.8 }); }
    const L0 = 12, tilt = 0.19, at = (d) => [X + 0.35 + d * Math.cos(tilt), 1.15 * k + d * Math.sin(tilt), 0];
    if (lady) for (const [d0, d1, r0, r1] of [[-0.2, 1.4, 0.44, 0.42], [1.4, 3.4, 0.42, 0.66], [3.4, 5.6, 0.66, 0.9], [5.6, 8, 0.9, 0.84], [8, L0, 0.84, 0.96]]) b.fadd(FP.cyl(r1, r0, (d1 - d0) * 1.02, 12), { pos: at((d0 + d1) / 2), rot: [0, 0, tilt - PI / 2], ...SK });
    else { b.fadd(FP.cyl(0.62, 0.6, 1.7, 9), { pos: at(0.5), rot: [0, 0, tilt - PI / 2], color: 0x9a1c2c, color2: 0xc03a44, rough: 0.9 }); b.fadd(FP.cyl(1.16, 1.2, 0.5, 11), { pos: at(1.5), rot: [0, 0, tilt - PI / 2], color: 0x3a323f, rough: 0.9 });      // (a red sock, the turned-up trouser, its folds)
      for (const [d0, d1, r0, r1, w] of [[1.6, 3.2, 1.06, 1.2, 0.03], [3.2, 4.4, 1.24, 1.1, -0.04], [4.4, 6.8, 1.14, 1.3, 0.02], [6.8, 8.2, 1.36, 1.22, -0.03], [8.2, L0, 1.26, 1.5, 0]]) b.fadd(FP.cyl(r1, r0, (d1 - d0) * 1.03, 11), { pos: at((d0 + d1) / 2), rot: [w, 0, tilt - PI / 2 + w], ...SK }); }
  }, { shadow: true });
  const mkLeg = (id, sHit, o) => {
    const m = legMesh(o.lady); m.visible = false; m.frustumCulled = false; G.add(m);
    const h = new Contact(game, { type: 'leg', id, sHit, kind: o.kind, aim: 'fixed', lanes: o.lanes, tele: 1.15, lockAt: 1.15, coilAt: 0.3, zone: [1.9, 1.7], fail: 'trip', h: 1.0, m, sd: o.sd, toe: o.toe,
      onReset() { this.out = 0; m.visible = false; },
      anim(tti, dt) {
        this.cols.clear(); m.visible = tti < 3.2 && tti > -2; if (!m.visible) return; const f = PATH.at(this.sHit, _g), u = clamp((1.75 - tti) / 0.5), k = u >= 1 ? 1 + 0.03 * Math.exp(-7 * (1.25 - tti)) * Math.sin((1.25 - tti) * 24) : ease.inOutQuad(u), idle = 0.25 * Math.sin((game.playTime ?? 0) * 6) * (1 - u);      // (the toe taps at the edge of the way; then the whole leg comes out, heel sliding on the tiles)
        const lat = lerp(o.sd * 6.6, o.toe, k), yaw = f.heading, dirX = f.rx * o.sd, dirZ = f.rz * o.sd; m.position.set(f.x + f.rx * lat, Math.max(0, idle), f.z + f.rz * lat); m.rotation.set(0, Math.atan2(-dirZ, dirX), 0);
        if (u >= 1 && !this.out) { this.out = 1; sfx('thud', 0.5); game.fx.dust(m.position.x, 0, m.position.z, 3, 2, 0.35); }
        if (u > 0.6) for (const [a, y] of [[0.3, 0.75], [3.4, 1.0]]) this.cols.add(m.position.x + dirX * a, y, m.position.z + dirZ * a, m.position.x + dirX * (a + 3.6), y + 0.35, m.position.z + dirZ * (a + 3.6), 0.6);
      } }); return h;
  };
  // her own two hands before the lens, on all fours: one on the tiles while the other goes out after his tail and comes down with a slap
  const babyHand = (sd) => fmesh((b) => {      // (the wrist at the origin, the fingers along +z, the palm down)
    const SK = { color: 0xf0a987, color2: 0xffc6a6, rough: 0.6, tone: 0.07 };
    b.fadd(FP.ico(1, 2), { pos: [0, 0.32, 0.85], scale: [0.72, 0.38, 0.78], ...SK });
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.36, l = [0.52, 0.62, 0.58, 0.46][sd > 0 ? i : 3 - i], a = (i - 1.5) * 0.16; b.fadd(FP.ico(1, 2), { pos: [x + Math.sin(a) * 0.3, 0.27, 1.55], scale: [0.2, 0.2, 0.42], rot: [0.1, a, 0], ...SK }); b.fadd(FP.ico(1, 2), { pos: [x + Math.sin(a) * l * 1.3, 0.19, 1.6 + l * 0.8], scale: [0.18, 0.17, 0.34], rot: [0.3, a, 0], ...SK }); }
    b.fadd(FP.ico(1, 2), { pos: [-sd * 0.78, 0.24, 0.95], scale: [0.21, 0.2, 0.46], rot: [0.1, -sd * 0.75, 0], ...SK });
    b.fadd(FP.ico(1, 2), { pos: [0, 0.62, -0.75], scale: [0.62, 0.6, 1.0], rot: [0.45, 0, 0], ...SK }); b.fadd(FP.ico(1, 2), { pos: [0, 1.35, -2.0], scale: [0.78, 0.74, 1.15], rot: [0.5, 0, 0], ...SK });
  }, { shadow: true });
  const BH = [-1, 1].map((sd) => { const m = babyHand(sd); m.visible = false; m.frustumCulled = false; G.add(m); return { m, sd, down: true, lat: 0 }; });
  const handsFrame = (on, S, lat) => {      // (S: where he is; lat: where the lens is, across)
    for (const H of BH) {
      H.m.visible = on; if (!on) continue; const p = ((S / 9.5 + (H.sd > 0 ? 0.5 : 0)) % 1 + 1) % 1, air = p < 0.45, u = clamp(p / 0.45), s = S - (air ? lerp(9.2, 4.3, ease.inOutQuad(u)) : lerp(4.3, 9.2, (p - 0.45) / 0.55)), f = PATH.at(s, _g), l = lat + H.sd * (air ? lerp(3.7, 1.95, smooth(u * 1.1)) : lerp(1.95, 3.7, ((p - 0.45) / 0.55) ** 3));      // (down: it stays on its tile while she goes over it)
      H.m.position.set(f.x + f.rx * l, air ? 1.05 * Math.sin(PI * u) : 0, f.z + f.rz * l); H.m.rotation.set(air ? -0.55 * Math.sin(PI * Math.min(1, u * 1.15)) : 0, f.heading + H.sd * -0.12, 0, 'YXZ');
      if (!air && !H.down) { sfx('slap', 0.35); game.fx.dust(H.m.position.x, 0, H.m.position.z + 1, 2, 1.5, 0.25); } H.down = !air;
    }
  };
  const LG = [mkLeg('leg1', S_T0 + 31.5, { lady: true, kind: 'lane', lanes: [-1, 0], sd: -1, toe: 0.1 }), mkLeg('leg2', S_T0 + 42.5, { lady: false, kind: 'lane', lanes: [0, 1], sd: 1, toe: -0.1 }), mkLeg('leg3', S_T0 + 54, { lady: false, kind: 'low', lanes: [-1, 0, 1], sd: -1, toe: 2.9 })];
  // (v39) THE POUNCE, her last try: up on her knees with both arms flung wide, and down on her tummy right behind him. (v43, the
  // owner: he gets out of it DOWN - the arrow points down) her arms are flung out ahead of her at the height of his head and her
  // hands come together on him: a clap. Flat on his belly it closes over his back; running tall (or jumping) it closes on him -
  // in any lane: her hands go where he is. Only the hands count (her chest comes down behind him)
  const POUNCE_PRE = 0.42;      // (v77: she lunges after him with her arms out over him this long before they come down)
  const PN = new Contact(game, { type: 'pounce', id: 'pounce', sHit: S_T0 + 66.5, kind: 'high', lanes: [-1, 0, 1], aim: 'fixed', tele: 1.3, marker: false, zone: [2.4, 2.4], fail: 'squash',
    onReset() { this.told = this.fired = false; },
    anim(tti, dt, g) {
      if (g.player.sliding && tti > 0 && tti < 1.4) g.player.hold = true;      // (down early: he stays down till it is over him)
      this.cols.clear(); const ba = A.baby.act; if (!ba || !ba.down || BB.haz !== this || !(ba.clapK > 0.35)) return;
      const [h1, h2] = ba.limbs.filter((q) => q.kind === 'hand');      // (the hands, and the closing gap between them, no lower than they are)
      this.cols.add(h1.cur.x, Math.max(1.22, h1.cur.y), h1.cur.z, h2.cur.x, Math.max(1.22, h2.cur.y), h2.cur.z, 0.42);
    } });
  // ---- 4. the uproar (v40): the table and its plates (a side step) - the bread (under it) - the tomato and the man who slips on it
  // (a side step: his head) - the mop (over it). Slower than the hall's run: there is a lot to read.
  const SP_U = 14, UCUT = 14, sDK = S_T1 + 87, sMP = S_T1 + 105.5, MOPL = 15;      // (v73: each far enough past the one before it that a rewind has a clear place to pick up between them)
  const CLW = 8.2, CLH = 9.0, CLY = 12.6, clothM = SET.dyn.cloth(BX, 14, BZ, CLW, CLH);      // (v30: the cloth two of the guests hold out across his way)
  const mopM = fmesh((b) => b.put('mopstick', {}), { shadow: false });
  const mopH = fmesh((b) => b.put('dustmop', {}), { shadow: false }), _mq = new THREE.Quaternion(), _my = V(0, 1, 0);      // (v73: its head apart from its shaft - it lies flat on the tiles whatever the shaft's lean)
  for (const m of [clothM, mopM, mopH]) { m.visible = false; m.frustumCulled = false; G.add(m); }
  for (const { M } of TIPS) { const cA = M.geometry.attributes.color; if (cA) { for (let i = 0; i < cA.count; i++) if (cA.getX(i) > 0.7 && cA.getY(i) > 0.7 && cA.getZ(i) > 0.6) cA.setXYZ(i, cA.getX(i) * 0.62, cA.getY(i) * 0.6, cA.getZ(i) * 0.56); cA.needsUpdate = true; } }      // (v41: the cloth of the table that goes over stays under white - its folds show as it comes round)
  const CLO = { t: 0, open: 0, h: [0, 1, 2, 3].map(() => V()) }, MOP = { p: V(0, 9, 0) };
  const _ac = V(), _al = V();
  // THE CRASH (v30, the owner: "the things that fall from the tables ... clearer, more fun"). BIG THINGS, ONE AT A TIME: a load of
  // plates flung at him - the table on his left goes over as she leaps up, across two of his lanes - the table on his right is heaved
  // over at him, across the other two - and then the bread and the mop. A table seven feet across is seen from the far end of the
  // hall, rocks, and comes down a good half second before he gets there: he swerves round its rim, and it lies there beside him.
  const sV0 = S_T1 + 28, VFLY = [1.05], VHY = [8], VTA = 0.3, VAH = 7;      // (the plates are up and OVER THEIR OWN LANES by a third of their flight, their faces to him, and come down the lane with their shadow under them)
  const VTH = [{ w: 0, a: A.stC, hand: V(), q: new THREE.Quaternion(), line: 'ECCOLO LÌ!', role: 'handAB', at: [1, 17.5] }];      // who throws the load
  const VFREE = () => (RUN.vm ? [0] : [-1]);      // the lane it leaves free (never the right one: that is where the first table sends him)
  const _pq0 = new THREE.Quaternion(), _pe = new THREE.Euler();
  /** a thrower's load on his palm: one on the other, as the hand turns */
  const _n = V(), ride = (f, T) => { f.m.quaternion.copy(T.q); f.m.position.copy(T.hand).addScaledVector(_n.set(0, 1, 0).applyQuaternion(T.q), 0.12 + f.j * 0.24); f.m.rotateY(f.i * 1.7); };
  const mkVolley = (w) => new Contact(game, { type: 'plates', id: 'plates' + (w + 1), sHit: sV0, aim: 'fixed', lanes: [0, 1], tele: 0.76, shadow: true, postPre: false, marker: true, markWide: true, markerSize: [1.9, 2.8], zone: [2.4, 2.4], fail: 'squash',
    onReset(g, passed) { for (const f of flyers) if (f.w === w) { f.done = !!passed; f.had = false; f.m.visible = false; } },      // (a load already behind him at a rewind has burst: not again)
    anim(tti) {
      this.cols.clear(); const TL = VFLY[w], HY = VHY[w];
      for (const f of flyers) {
        if (f.w !== w) continue;
        const t = tti - f.dt;                                    // this one's own seconds to the floor
        const T = VTH[w];
        if (t > TL) { f.had = false; f.m.scale.setScalar(1); f.m.visible = !!T && T.a.h.root.visible; if (f.m.visible) ride(f, T); continue; }      // (a thrower's load rides in his hand until he lets go)
        if (!f.had) { f.had = true; if (T) f.p0.copy(T.hand); else f.p0.copy(f.pa); }
        if (t <= 0) { if (!f.done) { f.done = true; f.m.visible = false; smash(f.kind, f.p1); } continue; }
        const u = 1 - t / TL; f.m.visible = true; f.m.scale.setScalar(f.kind === 'plate' ? 1 + 0.95 * clamp(u / 0.2) : 1.5); const hdg = headingAt(this.sHit) + PI, face = (tilt) => f.m.quaternion.setFromEuler(_pe.set(tilt, hdg, 0, 'YXZ')).multiply(_pq0.setFromAxisAngle(_my, f.i + u * 9));      // (what is on the plate is turned to him: a round bright face, not an edge)
        if (u < VTA) { const a = u / VTA, hk = ease.outQuad(a);      // up off the table and out over its spot, slowing to a stop above it ...
          f.m.position.lerpVectors(f.p0, f.pa, hk); f.m.position.y = lerp(f.p0.y, HY, ease.outQuad(a));
          face(1.0 - (1 - hk) * 5); }
        else { const b2 = (u - VTA) / (1 - VTA);                     // ... and straight down onto it
          f.m.position.lerpVectors(f.pa, f.p1, b2 * (0.55 + 0.45 * b2)); f.m.position.y = HY - (HY - 0.25) * b2 * b2;
          face(1.0 + 0.14 * Math.sin(b2 * 9 + f.i) - 0.35 * b2 * b2); }
        if (f.j < 2) game.markers.shade(f.m.position.x, f.m.position.y, f.m.position.z, 1.3, 0, 10);
        if (f.j < 2 && f.m.position.y < 1.7) this.cols.add(f.m.position.x, f.m.position.y + 0.3, f.m.position.z, f.m.position.x, f.m.position.y + 0.3, f.m.position.z, 1.15);
      }
    } });
  const VO = [mkVolley(0)];
  // the tables: where each stands beside his way, how far it is shoved as it goes over (its rim ends just past the middle lane)
  const TIPT = 1.45, TIPD = 0.8, LIE = 1.15, REACH = 14.0;      // (seconds before he is there that it starts to go; its fall; how it lies; from its middle to its rim on the floor)
  TIPS.forEach((T, i) => { const s = sAt(T.R.x, T.R.z), f = PATH.at(s, _f), lat = (T.R.x - f.x) * f.rx + (T.R.z - f.z) * f.rz, sd = lat > 0 ? 1 : -1; T.s = s; T.sd = sd; T.dir.set(-sd * f.rx, 0, -sd * f.rz); T.axis.set(T.dir.z, 0, -T.dir.x); T.shove = Math.max(0, Math.abs(lat) - REACH + 0.72); T.along = V(Math.sin(f.heading), 0, Math.cos(f.heading)); T.rim = V(f.x - sd * f.rx * 0.72, 0, f.z - sd * f.rz * 0.72); T.i = i; });
  const TB = TIPS.map((T) => new Contact(game, { type: 'tablefall', id: 'table' + T.i, sHit: T.s - 5.4, aim: 'fixed', lanes: T.sd > 0 ? [0, 1] : [-1, 0], tele: 1.3, lockAt: 1.3, zone: [2.6, 11.5], fail: 'squash', how: 'spin', marker: false,
    anim() { this.cols.clear(); if (T.th < LIE - 0.35) return; const o = T.dir, a = T.along, p = T.rim; for (const [q, w] of [[-0.75, 4.4], [-2.6, 5.4], [-4.6, 5.4]]) this.cols.add(p.x + o.x * q - a.x * w, 1.0, p.z + o.z * q - a.z * w, p.x + o.x * q + a.x * w, 1.0, p.z + o.z * q + a.z * w, 0.75); } }));
  // THE CLOTH (v30; it was a loaf that came spinning at him, and nobody could say whether it flew or lay there): two of the guests, one
  // either side of his way, shake a table cloth open between them to catch him in it. A pale wall right across, its red hem a hand's
  // breadth off the tiles, and the light of the floor beyond it under the hem: there is one way through - under it
  const DK = new Contact(game, { type: 'cloth', id: 'cloth', kind: 'high', noTrail: true, lanes: [-1, 0, 1], sHit: sDK, tele: 0.95, lockAt: 0.95, zone: [2.4, 2.0], fail: 'trip',
    onReset() { this.cols.clear(); },
    anim(tti) { this.cols.clear(); if (CLO.open < 0.9 || tti < -0.12) return; const f = PATH.at(this.sHit, _g); this.cols.add(f.x - f.rx * 3.7, 1.25, f.z - f.rz * 3.7, f.x + f.rx * 3.7, 1.25, f.z + f.rz * 3.7, 0.45); } });
  // THE MOP (v73): the waiter by the door swings it round and slaps it down flat ACROSS the way - its head lies over all three lanes a
  // good second before he gets there, and is held there: a pale bar on the tiles, read from afar - over it
  const MP = new Contact(game, { type: 'mop', id: 'mop', kind: 'low', noTrail: true, lanes: [-1, 0, 1], sHit: sMP, tele: 1.0, lockAt: 1.0, coilAt: 0.3, zone: [2.4, 1.8], fail: 'trip', h: 1.0,
    onReset() { this.cols.clear(); },
    anim() { this.cols.clear(); if (MOP.p.y > 1.5) return; const f = PATH.at(this.sHit, _g); this.cols.add(MOP.p.x - f.rx * 3.6, 0.7, MOP.p.z - f.rz * 3.6, MOP.p.x + f.rx * 3.6, 0.7, MOP.p.z + f.rz * 3.6, 0.7); } });
  const smash = (kind, p) => {
    if (kind === 'plate') { game.fx.chunks(p.x, 0.3, p.z, 9, [0.95, 0.93, 0.88], 7, 0.42); sfx('plateSmash', 1.1); dir.shake(0.12); }
    else if (kind === 'glass') { game.fx.sparks(p.x, 0.3, p.z, 10, 0, 0, [1.6, 1.7, 1.9]); game.fx.chunks(p.x, 0.3, p.z, 5, [0.5, 0.05, 0.1], 5, 0.3); sfx('glassSmash', 1); }
    else { game.fx.sparks(p.x, 0.2, p.z, 5, 0, 0, [2.2, 2.2, 2.4]); sfx('cutlery', 0.9); }
  };
  // ---- (v71) WHAT LIES ABOUT THE HALL (the owner: the hall played the kitchen's new way - things you see coming, each where it has
  // its reason, "as if thrown or put down at random"): dinekit.js builds them. Each in the hall's own group (it goes with the hall).
  const lie = (o) => { const H = new Lying(game, PATH, o); if (H.root) { H.root.removeFromParent(); G.add(H.root); H.mesh = o.mesh; } return H; };
  const fm = (fn) => fmesh(fn, { shadow: true });
  // THE OLD MAN'S STICK: the old man at the first table on the right, calling for the waiter, had it hooked on the table's edge -
  // it has slid off and lies out across the right half of the aisle, its foot under the cloth, its handle in the middle of the way (over it - or round it on the left)
  const CANE = lie({ type: 'cane', s: 72.2, kind: 'low', lanes: [0, 1], al: 1.5, lat: 5.65, yaw: 0.12, mesh: fm((b) => KIT.cane(b, 0, 0)) });
  // THE BALL: the little one's, from the long table ahead on the left - it comes rolling out into the way and stops on the middle lane
  const BALL = lie({ type: 'ball', s: 176.5, kind: 'lane', lanes: [0], al: 1.4, mesh: fm((b) => KIT.ball(b, 0, 0)),
    anim(tti) { const m = this.mesh; if (!m) return; const k = clamp((1.75 - tti) / 0.95), d = 22 * (1 - ease.outCubic(k)), wob = k >= 1 ? 0.06 * Math.sin(time * 6) * clamp(1 - (1.1 - tti) / 1.2) : 0;      // (it comes rolling in from under the tables on the left, slows, rocks to a stop)
      const th = (22 - d) / 1.5 + wob; m.position.set(d + 1.5 * Math.sin(th), 1.5 * (1 - Math.cos(th)), 0); m.rotation.set(0, 0, th); m.visible = tti < 1.75; } });      // (v73: it comes out as the chair is behind him - one thing at a time)
  /** the things of the run's dice: the walkers' spots, the chair, the bucket's side */
  function place() {
    for (const f of FT) f.fix(); CH.fix();
  }
  const hazards = [...FT, CANE, CH, BALL, GR[0], GR[1], ...LG, PN, ...VO, ...TB, DK, MP];

  /** (v71) the crash's staircase for this run: each volley's two lanes, and where each of its pieces comes down */
  function vplan() {
    const fr = VFREE();
    VO.forEach((H, w) => {
      const ls = [-1, 0, 1].filter((l) => l !== fr[w]); H.lanes = ls; H.baseLanes = ls.slice();
      const out = ls[0] + ls[1] >= 0 ? 1 : -1;
      const mid = ls[1] - ls[0] === 1 ? (ls[0] + ls[1]) / 2 * L.lane : ls[out > 0 ? 1 : 0] * L.lane;      // (the glass: in the middle of the load - or, with the middle lane free, behind one of its plates)
      flyers.filter((f) => f.w === w).forEach((f) => { f.dt = [0.04, 0, 0.1][f.j]; W(H.sHit - f.dt * SP_U + (f.j < 2 ? 0 : ls[1] - ls[0] === 1 ? 0.5 : 1.4), f.j < 2 ? ls[f.j] * L.lane + [0.1, -0.1][f.j] : mid, f.p1); W(H.sHit + VAH, f.j < 2 ? ls[f.j] * L.lane : mid, f.pa); f.off.set(Math.cos(f.i * 1.3) * 2.6, 0, Math.sin(f.i * 1.3) * 2.6); });
    });
  }
  /** this run's plan, from the dice: who stands where, which lanes each threat takes */
  function plan() {
    const j = RUN.jit;
    FT[0].sHit = FT[0].sBase + j[0] * 0.5; FT[1].sHit = FT[1].sBase + j[1] * 0.5; for (const w of WK) w.key = '';
    GR[1].sHit = GR[1].sBase + j[3] * 0.8; PN.sHit = PN.sBase + j[7] * 0.6;
    vplan(); place();
  }

  // ================================================================== staging: everyone back to where the section begins
  const F = {};
  const REST = { lady: 'idle_lady', mother: 'idle_lady', pan2: 'idle_lady', sit1: 'idle_lady', runL: 'idle_lady', stB: 'idle_hips' };      // (how each of them stands when nothing is happening)
  const newAct = (a, o = {}) => { a.act = a.baby ? new BabyActor(a.h, { seed: a.seed }) : new GuestActor(a.h, { lib: app.motion, rest: REST[a.name], seed: a.seed, seatY: DINE.SEAT_TOP - 0.2, tableY: DINE.TABLE_H, ...o }); return a.act; };
  const seatHim = (a) => { const s = a.seat, sc = a.h.opt.scale; newAct(a).sitAt(s.x + Math.sin(s.heading) * 0.3 * sc, s.z + Math.cos(s.heading) * 0.3 * sc, s.heading); a.st = null; };
  const standHim = (a, p, yaw, mode = 'idle', o = {}) => { newAct(a, o).standAt(p.x, p.z, yaw); a.act.mode = mode; a.act.face = yaw; a.st = null; };
  function stage() {
    for (const k in F) delete F[k]; said.clear(); BB.slapT = 0; BB.turned = false; BB.haz = null; for (const T of TIPS) T.t = -1, T.th = 0;
    for (const a of ACT) { a.h.B.hips.position.x = 0; a.h.B.hips.position.z = 0; if (a.seat) seatHim(a); a.h.root.visible = false; }
    A.elder.act.habit = 'drink'; A.lady.act.habit = 'listen'; A.gent.act.habit = 'talk';
    // the waiter who crosses in front of the hole with the covered dish
    { const a = A.wCross; a.act = null; a.st = new Stroller(a.h, { lib: app.motion, gait: 'walk_elegant', seed: a.seed, carry: { hand: 1 }, glances: [{ t: 2.0, len: 0.9, yaw: 0.45, down: 0.1 }] }).route([{ x: 66, z: HALL.z0 + 33 }, { x: 2, z: HALL.z0 + 33 }, { x: -4, z: HALL.z0 + 33.5 }], { t0: -0.6, period: 0.68, step: 0.68 }); }
    // the feet: everyone who is walking about (their walks are functions of the clock: nothing to put back but the plan)
    for (const w of WK) { w.a.act = null; w.a.pass = true; w.st = w.a.st = new Stroller(w.a.h, { lib: app.motion, gait: w.k ? 'walk_a' : 'walk_elegant', rest: w.k ? 'idle_a' : 'idle_lady', seed: w.a.seed, carry: w.k === 0 ? { hand: -1, glass: true } : null, arms: w.k ? 1 : 0.8, glances: w.k ? [{ t: -3.4, len: 0.9, yaw: 0.6 }, { t: 1.2, len: 0.8, yaw: -0.5 }] : [{ t: -4.6, len: 0.8, yaw: -0.5 }, { t: -2.0, len: 0.7, yaw: 0, down: 0.18 }] }); w.key = ''; printsOf(w, w.hz); }
    for (const [k, o] of Object.entries(AMB)) { const a = A[k]; a.act = null; a.st = new Stroller(a.h, { lib: app.motion, seed: a.seed, ...o.opt }).route(o.pts, o.walk); }
    // the baby: sitting under the table's end, a little to his left, looking up the hall
    { const b = A.baby; newAct(b); b.act.mode = 'idle'; b.act.place(LT.x + 0.7, LT.z0 + 9.7, Math.atan2(-0.7, -4.2)); }      // (v39: in the middle of his way, so that her hand reaches whichever lane he comes down)
    // the uproar's people (v40)
    { for (const [a, sd] of [[A.stA, -1], [A.runL, 1]]) standHim(a, W(DK.sHit + 2.6, sd * 8.6), headingAt(DK.sHit) + PI - sd * 0.12);      // the two with the cloth: one either side of his way, their faces to him
      for (const T of VTH) if (T) { const H = VO[T.w], pc = W(H.sHit + T.at[0], T.at[1]), tc = W(H.sHit + 1, 0, _v); standHim(T.a, pc, Math.atan2(tc.x - pc.x, tc.z - pc.z)); T.hand.set(pc.x, 9, pc.z); }      // the two with the plates: each ahead of where his load comes down, beside the way
      const fm = PATH.at(MP.sHit, _f), pm = W(MP.sHit + 0.8, -7.6); standHim(A.wDrop, pm, Math.atan2(fm.rx, fm.rz));      // the waiter with the mop: by the door, facing across the way
      CLO.t = CLO.open = 0; MOP.p.set(0, 9, 0);
      for (const m of [clothM, mopM, mopH]) m.visible = false;
      standHim(A.pan1, V(-41, 0, 496.5), 1.2, 'idle'); standHim(A.pan2, V(-42.6, 0, 505.4), 1.35, 'idle');      // (far enough from the lens that her skirt does not hang before it)
      { const T = TIPS[1], pb = _v2.copy(T.dir).multiplyScalar(-10.6); pb.x += T.R.x; pb.z += T.R.z; standHim(A.stB, V(pb.x, 0, pb.z), Math.atan2(T.dir.x, T.dir.z)); } }      // the one behind the second table, his hands on its edge
    // what each of them does in the uproar, on its clock (guests.js)
    { const rel = (h, fly) => (h.sHit - S_T1) / SP_U - fly, P = uproarParts({ first: RUN.first, LT, out: { x: AN.aisle.x + 14, z: 500 }, rel: { stC: rel(VO[0], VFLY[0]), tipA: rel(TB[0], TIPT), stB: rel(TB[1], TIPT - 0.2), cl: rel(DK, 0), mop: rel(MP, 1.05) }, at: { stC: W(VO[0].sHit, 0).setY(6), stB: W(TB[1].sHit + 5, 0).setY(5)  } }); for (const k in P) A[k].act.learn(P[k]); }
    // the table that goes over, and what is on it
    for (const T of TIPS) {
      T.base.set(T.R.x + T.dir.x * 2, 0, T.R.z + T.dir.z * 2); T.G.position.copy(T.base); T.G.quaternion.identity(); T.G.updateMatrixWorld(true); T.G.visible = true;
      for (const m of [T.M, ...T.items]) { const hm = m.userData.home; m.position.set(hm.x, hm.y, hm.z); m.rotation.set(0, hm.h, 0); m.visible = true; SET.root.add(m); m.updateMatrixWorld(true); T.G.attach(m); m.userData.loc = m.position.clone(); m.userData.broke = false; }
    }
    for (const m of [tray1, tray2]) { const hm = m.userData.home; m.position.set(hm.x, hm.y, hm.z); m.rotation.set(0, hm.h, 0); }
    for (const f of flyers) { f.done = !!VO[f.w].passed; f.had = false; f.m.visible = false; f.m.scale.setScalar(1); const hm = f.m.userData.home; f.m.position.set(hm.x, hm.y, hm.z); f.m.rotation.set(0, hm.h, 0); }
    tray1.visible = tray2.visible = false; cloche.visible = false; for (const m of trayGlasses) m.visible = false;
    for (const a of ACT) if (a.chair) { const hm = a.chair.userData.home; a.chair.position.set(hm.x, 0, hm.z); a.chair.rotation.y = hm.h; }
    JH.on = false; for (const H of HANDS) H.st = null;
  }

  // ================================================================== in and out of the hall
  let entered = false, hid = null, wrapped = false;
  // (people by a box round the place they stand: three's own measuring poses every point of their skin - a fifth of a second)
  const around = (box, o) => { box.makeEmpty(); o.updateWorldMatrix(false, false); const add = (m) => { if (m.isSkinnedMesh) { q3.setFromMatrixPosition(m.matrixWorld); box.expandByPoint(q3.addScalar(-14)); box.expandByPoint(q3.addScalar(28)); return; } if (m.geometry) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b3.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); box.union(b3); } for (const c of m.children) { c.updateWorldMatrix(false, false); add(c); } }; add(o); }, b3 = new THREE.Box3(), q3 = V();
  const collect = () => {
    hid = []; const box = new THREE.Box3(), sz = V();
    for (const o of scene.children) {
      if (o === SET.root || o === mouse.root || o === game.blob || o.isLight || o.isCamera || o.isPoints || o.isInstancedMesh || o.userData.marker) continue;      // (v73: never the floor marks - a mark last lit big in the storeroom was taken for a thing of that room, and its rim stayed dark all through the hall)
      around(box, o); if (box.isEmpty() || box.max.z > HALL.z0 - 1.5) continue; box.getSize(sz);
      if (Math.max(sz.x, sz.y, sz.z) > 6) hid.push(o);
    }
  };
  const hideEarlier = () => { if (!hid) collect(); for (const o of hid) if (o.visible) { o.visible = false; o._dnHid = true; } };
  const showEarlier = () => { if (hid) for (const o of hid) if (o._dnHid) { o.visible = true; o._dnHid = false; } };
  const enterHall = (g) => {
    if (entered) return; entered = true; SET.enter();
    if (app.lights && !app.lights.practicals.includes(underL)) app.lights.practicals.push(underL);
    if (!wrapped && g.level) {      // (after everything else has had its frame: the rooms behind the wall stay off; and before anything of a restart: they come back first)
      wrapped = true; const lv = g.level, u0 = lv.update, r0 = lv.restart;
      lv.update = function (gg, dt, dtReal) { const r = u0.call(this, gg, dt, dtReal); if (entered) hideEarlier(); return r; };
      lv.restart = function (gg) { leaveHall(); return r0.call(this, gg); };
    }
    hideEarlier();
    const a = au(); if (a) { if (!a.ear) a.ear = () => mouse.root.position; a.scene('dining'); }
  };
  const leaveHall = () => { game.markers.fadeNear = null; dir.wallZ = undefined; if (!entered) return; entered = false; showEarlier(); SET.leave(); for (const a of ACT) a.h.root.visible = false; };

  // ================================================================== the clips
  const HERO = { px: ROUTE[0].x + 1.7, py: 1.75, pz: HALL.z0 + 0.9, tx: ROUTE[0].x - 0.9, ty: 6.4, tz: HALL.z0 + 60 };      // (v36: beside the hole, at his own height: he comes out past the lens and stops IN the picture, the hall over him)
  const emerge = new CineClip(game, {
    name: 'emerge', dur: 2.3, bars: false, held: 0.5, dof: 0.4,
    onEnter(g) { enterHall(g); stage(); g.player.reset(0); mouse.override = null; mouse.root.visible = true; dir.free(HERO.px, HERO.py, HERO.pz, HERO.tx, HERO.ty, HERO.tz, 58, 0, 80); dir.cut(); g.groundY = 0; this.squeak = false; F.cur = emerge; },
    onUpdate(g, c, t) {
      const gfx = app.gfx; gfx.iris.x = 0.42; gfx.iris.y = 0.3; gfx.iris.r = t < 0.75 ? lerp(0, 1.5, ease.outCubic(t / 0.75)) : 9;
      // out of the hole, a look at all this ... and off
      const s = t < 1.0 ? lerp(-1.5, 8.3, ease.outCubic(t / 1.0)) : t < 1.75 ? 8.3 : lerp(8.3, S_OUT, ease.inQuad((t - 1.75) / 0.55));
      const f = PATH.at(Math.max(0, s), _f); mouse.root.position.set(f.x, 0, f.z + Math.min(0, s)); mouse.root.rotation.set(0, -0.95 * smooth((t - 0.75) / 0.35) * (1 - smooth((t - 1.6) / 0.35)), 0);      // (he turns to the room and looks along it, then off)
      mouse.setState(t > 1.0 && t < 1.75 ? 'idle' : 'run', 0.1); g.mparams.runRate = 20; g.groundY = 0;
      if (t > 1.1 && !this.squeak) { this.squeak = true; sfx('squeak', 0.6); }
      const k = smooth((t - 1.5) / 0.8);
      dir.free(HERO.px, HERO.py + 0.5 * k, HERO.pz + 1.7 * k, lerp(HERO.tx, f.x, 0.3 * k), HERO.ty - 2 * k, HERO.tz, 58, 0, 80); g.dofScale = 5; g.focusAt(mouse.root.position.x, 1.2, Math.max(HALL.z0 + 7, mouse.root.position.z));      // (sharp on HIM, and gently softer with distance: the waiter who crosses and the room behind are still read)
    },
    onExit(g) { app.gfx.iris.r = 9; g.dofScale = 1; dir.blend(0.75); },
  });
  PATH.lockFrom = -1; PATH.lockTo = 15;      // (out of the hole on his centre line: the cheese board lies right of it)
  const LOW = { ...CAM, dist: 16, height: 8.6, lookY: 3.6 };
  const WIDE = { ...LOW, dist: 21, height: 10.5, lookY: 6.2, fovH: CAM.fovH + 9 };      // (v39: the man who gets up is IN the picture, head to foot, from his first move)
  // (v73) THE HALL FROM OVER HIS SHOULDER: higher than the people's knees, looking down the aisle at the floor ahead of him - what lies
  // on it and what is lit on it is read over the chairs and past the legs (the low lens saw skirts and chair legs, and little floor)
  const OVER = { ...CAM, dist: 17, height: 16.5, lookY: 2.2, fovH: CAM.fovH + 6 };
  const ROWS = { ...OVER, dist: 20, height: 28, lookY: 1.0 };      // (between the two rows of tables: from above the chairs' backs - the floor between them, not a fence of chair legs)
  const enterRun = () => function (g, c) { enterHall(g); const natural = F.cur === clips[clips.indexOf(c) - 1] && Math.abs(c.s - c.s0) < 0.01; if (!natural) stageFor(c); F.cur = c; };
  /** a rewind or a restart into a clip: the hall as it is at that point of the story */
  function stageFor(c) {
    stage();
    if (c === baby) turnBaby(c.s); else if (c === uproar) turnBaby(S_T1 - 2);
    if (c === uproar) TIPS.forEach((T, i) => { if (!TB[i].passed) return; T.t = 2.2; if (!i) F.jump = F.sitUp = true; for (const m of T.items) { m.userData.broke = true; m.visible = false; } });      // (a rewind to after a table went: it lies there)
    if (CH.passed && CHS.a) chairGo(CHS.a, CHS.mid, true);      // (a rewind to after the man got up: he is on his feet, his chair where he left it)
    if (CH.passed && CHS.o && CHS.oWent && chDice().oScoot && CHS.o.act.scoot(chDice().oD)) for (let i = 0; i < 40; i++) CHS.o.act.update(0.03, {});      // (and the other man's chair where he hitched it)
  }
  const feet = new RunClip(game, { name: 'feet', path: PATH, speed: SP, s0: S_OUT, s1: S_F1, hazards: [FT[0], CANE, FT[1]], onEnter: enterRun('feet'),
    camKeys: [{ s: S_OUT, ...LOW }, { s: S_OUT + 20, ...OVER }, { s: S_F1, ...OVER }] });
  const sIn = sAt(LT.x, LT.z0 - 4);
  const chairs = new RunClip(game, { name: 'chairs', path: PATH, speed: SP, s0: S_F1, s1: S_T0, hazards: [CH, BALL, GR[0]], onEnter: enterRun('chairs'),
    camKeys: [{ s: S_F1, ...OVER }, { s: S_F1 + 7, ...OVER, dist: 12 }, { s: S_F1 + 12, ...OVER, dist: 12 }, { s: S_F1 + 22, ...ROWS }, { s: BALL.sBase + 3, ...ROWS }, { s: sIn - 9, ...LOW }, { s: sIn - 4, ...CAM, lookY: 2.6, height: 7.2, dist: 14.5 }, { s: S_T0 - 9, ...CAM, lookY: 2.4, height: 6.2, dist: 11 }, { s: S_T0, ...CAM, lookY: 2.2, height: 5.8, dist: 14, fovH: CAM.fovH + 8 }] });
  // under the table the lens runs AHEAD of him, low, looking back: he comes at us down the tunnel of shoes, and she after him
  const REV = { ...CAM, yaw: PI, dist: 17, height: 4.6, ahead: 9, lookY: 1.9, fovH: 37, follow: 0.6, followY: 0, lag: 9 };      // (followY 0: when he jumps the pounce the lens stays where it is, under the boards)
  const EYES = { ...CAM, dist: 11.5, height: 5.8, ahead: 7, lookY: 2.0, fovH: 47, follow: 0.42, followY: 0.2, lag: 9 };      // (in her eyes: over her own hands, down the tunnel of shoes ahead of him)
  const baby = new RunClip(game, { name: 'baby', path: PATH, speed: SP_B, s0: S_T0, s1: S_T1, hazards: [GR[1], ...LG, PN], camKeys: [{ s: S_T0, ...REV }, { s: P0, ...REV }, { s: P0 + 0.05, ...EYES }, { s: P1, ...EYES }, { s: P1 + 0.05, ...REV }, { s: S_T1 - 6, ...REV }, { s: S_T1, ...REV, dist: 15, height: 6.5 }],
    onEnter(g, c) { enterRun('baby').call(this, g, c); turnBaby(c.s); dir.cut(); } });
  // (v40) THE PANIC SHOT: as he comes out from under the long table the lens is still ahead of him, looking back - it rises to the faces
  // of the people at the table's end (on their feet, arms up, TOPO! TOPO!) with him running out under them; then it cuts to behind him.
  const PANIC = { ...CAM, yaw: PI, dist: 13, height: 14, ahead: 8, lookY: 9, fovH: 46, follow: 0.5, followY: 0, lag: 9 };
  // (v71) THE CRASH from above and behind him, the game's own chase height: the floor ahead with its lit spots - two volleys of them
  // at once, the staircase read whole - the table going over at the left of the frame, what comes off it flying across the picture.
  // (It was shot low and swung out to the right: the lens went through the cloth of the table there, and the floor was not seen.)
  const CRASH = { ...CAM, dist: 18, height: 14, lookY: 1.4, fovH: CAM.fovH + 9, yaw: -0.14 };
  const CHASE = { ...LOW, dist: 16, height: 10.5, lookY: 3.6, fovH: CAM.fovH + 6 };      // (v73: one steady picture from the last load to the door - the bread, then the mop: nothing swings round while he has something to read)
  const uproar = new RunClip(game, { name: 'uproar', path: PATH, speed: SP_U, s0: S_T1, s1: S_END, hazards: [...VO, ...TB, DK, MP], noArrow: true,
    // (a wide window's low lens went right through the first table as it lay there: here it goes over it, as the upright one does)
    onCam(g, c, cam) { if (g.app.camera.aspect <= 1) return; const k = smooth((c.s - TB[0].sHit - 1) / 7) * (1 - smooth((c.s - TB[0].sHit - 22) / 9)); cam.lift = k; cam.height += 9 * k; },
    camKeys: [{ s: S_T1 + 1, ...PANIC, dist: 17, height: 13, lookY: 8 }, { s: S_T1 + 7, ...PANIC, yaw: PI - 0.55, dist: 18, height: 13, lookY: 8.4 }, { s: S_T1 + UCUT, ...PANIC, yaw: PI - 1.3, dist: 17, height: 12.5, lookY: 8 },      // (far enough back that he stays in the picture under the faces; it stands still as he turns off past it - swung round with him it went through the next table)
      { s: S_T1 + UCUT + 0.05, ...CRASH }, { s: TB[0].sHit + 2, ...CRASH }, { s: TB[0].sHit + 11, ...CRASH, dist: 14, height: 31, lookY: 0.4 }, { s: TB[1].sHit - 5, ...CRASH, dist: 14, height: 31, lookY: 0.4 }, { s: TB[1].sHit + 6, ...CRASH, yaw: 0 }, { s: sDK - 8, ...CHASE }, { s: S_END, ...CHASE }],
    onEnter(g, c) {
      enterRun('uproar').call(this, g, c);
      // (v71) the crash's staircase starts where HE is as it begins: out on a side lane, the first volley leaves him that lane (the plates
      // burst on the other two, beside him: the lights on the floor are read for the first time with nothing to do but watch) and it
      // steps across from there; in the middle, the run's dice. Never changed again until the hall is played afresh (a rewind keeps it).
      if (Math.abs(c.s - c.s0) < 0.01 && g.player.lane && (g.player.lane > 0) !== RUN.vm) { RUN.vm = g.player.lane > 0; vplan(); for (const h of VO) h.reset(c.s, g); }
      dir.cut(); if (c.s > c.s0 + 1) { F.up = true; } } });
  const HANDS = [[() => baby, PN, 'up', 1.3], [() => uproar, DK, 'down', 1.0], [() => uproar, MP, 'up', 0.85]];      // the hand on the screen: the moves the picture does not say by itself
  // (v58) out of the door: the alley's 'out' clip (alley.js) - out through the trattoria's back door into the alley where the chef comes after him
  const clips = [emerge, feet, chairs, baby, uproar];
  // (v71) THE CRUMBS ARE THE LINE (as in the lap): what always lies here has its line laid once - close by it, over the low ones (the
  // threats of the run's dice lay their own as they come, on the free lane: game.trail)
  { const pk = game.pickups, line = (clip, a, b, lane) => { for (let s = a; s <= b + 0.01; s += 2.6) pk.add(clip, s, lane); };
    const arc = (clip, h, lane, sp) => { const a = h.sHit - 0.3 * sp, b = h.sHit + 0.3 * sp; for (let s = a; s <= b + 0.01; s += 2.4) { const u = clamp((s - a) / (b - a)); pk.add(clip, s, lane, 0.95 + 2.8 * 4 * u * (1 - u)); } };
    line(feet, 14, 38, 0); line(feet, CANE.sHit - 11, CANE.sHit - 6.5, 1); arc(feet, CANE, 1, SP); line(chairs, S_F1 + 16, S_F1 + 30, 0);
    line(uproar, MP.sHit + 4, MP.sHit + 9, 0); }

  // ================================================================== the baby's chase
  /** after the cut under the table: she has turned and is after him (the cut hides the turn) */
  function turnBaby(s) { const b = A.baby, f = PATH.at(s, _f); b.act.mode = 'crawl'; b.act.vMax = 30; b.act.shy = mouse.root.position; b.act.place(LT.x + 0.9, f.z - 7.5, 0); BB.turned = true; }
  const _car = V();
  function babyFrame(g, c, dt, S) {
    const b = A.baby, ba = b.act, r = b.h.root, rat = mouse.root.position;
    // which grab is next
    let hz = null; for (const h of [...GR, PN]) if (!h.passed && !h.off && (c.hazards || []).includes(h)) { hz = h; break; }
    const tti = hz ? (hz.sHit - S) / c.speed : 99;
    BB.slapT = Math.max(0, BB.slapT - dt);
    let target = null;
    if (!BB.turned) {      // sitting there: she sees him come in
      target = rat;
      if (hz && hz.first) {
        if (tti <= 1.5 && !hz.told) { hz.told = true; ba.look(0.45); sfx('babyOh', 1); }
        if (tti <= 0.3 && !hz.fired && hz.spot) { hz.fired = true; ba.grab(false, 0); BB.haz = hz; }
        if (hz.fired && hz.spot && BB.slapT <= 0 && tti > -0.1) target = hz.spot;
      }
    } else {
      const gap = rat.z - r.position.z; let want = 7.6;
      if (hz && !LG.includes(hz)) {
        if (hz === PN) {      // the pounce: she closes right up behind him, rears up, and throws herself flat where he is
          if (tti <= 1.25 && !hz.told) { hz.told = true; sfx('babySqueal', 1); }
          if (tti <= 1.25) want = lerp(7.6, 3.0, smooth((1.25 - tti) / 0.7));
          if (tti <= POUNCE_T + POUNCE_PRE + 0.02 && !hz.fired && tti > 0.1) { hz.fired = true; ba.pounce(W(PN.sHit, 0, _v), 1.1, mouse.root.position, c.speed, Math.max(0, tti - POUNCE_T)); BB.haz = hz; }
        } else {
          if (tti <= 1.0 && !hz.told) { hz.told = true; ba.lurch(); sfx(hz.id === 'grab3' ? 'babyBaba' : 'babySqueal', 1); }
          if (tti <= 1.0) want = lerp(7.6, 4.7, smooth((1.0 - tti) / 0.62));
          if (tti <= 0.3 && !hz.fired && hz.spot) { hz.fired = true; ba.grab(false, 0); BB.haz = hz; }
        }
      }
      const out2 = c === uproar, done = !hz && PN.passed;
      // (v36) after her last try she gives up: plops down on her bottom and laughs after him, and he runs out from under the table
      // alone. So when the lens goes back behind him at the table's end she is well behind IT, and she never fills the frame
      if (done && !F.plop) { F.plop = true; if (!PN.fired) ba.plop(1.4); ba.giggle(2.4); }
      ba.speed = done && !out2 ? 0 : out2 ? (S > S_T1 + 30 ? 8 : 0) : clamp(c.speed + 6.5 * (gap - want), 1.5, 26);
      if (out2 && r.position.z > LT.z1 + 4 && !F.sat) { F.sat = true; ba.mode = 'idle'; ba.giggle(3.2); }
      _car.set(lerp(LT.x, rat.x, 0.85), 0, Math.max(rat.z, r.position.z + 6) + 6); target = _car;
      if (hz && hz !== PN && !LG.includes(hz) && hz.fired && hz.spot && tti > -0.12) target = hz.spot;
    }
    ba.update(dt, target);
    for (const e of ba.events) {
      if (e.type === 'plop') { sfx('babySlap', 1.2); dir.shake(0.1); game.fx.dust(e.pos.x, 0, e.pos.z, 5, 3, 0.6); }
      else if (e.type === 'clap') sfx('babySlap', 1);
      else if (e.type === 'slap') { BB.slapP.copy(e.pos); BB.slapT = 0.15; sfx('babySlap', 1); game.fx.dust(e.pos.x, 0, e.pos.z, 3, 2, 0.5); }
      else if (e.type === 'giggle') sfx('babyGiggle', 1); else if (e.type === 'coo') { if (BB.turned) sfx('babyBabble', 0.9); } else if (e.type === 'effort' && !hz) sfx('babyBabble', 0.8);
    }
    if (BB.turned && c === baby && !F.gig && S > S_T0 + 3) { F.gig = true; sfx('babyGiggle', 1); }
  }

  // ================================================================== per frame
  let time = 0; const NEARF = { p: camP, d0: 5.5, d1: 9.5 };
  const lookRat = V(), _fwd = V();
  const update = (g, dt) => {
    const c = g.clip, play = g.state === 'play' || g.state === 'fail' || g.state === 'results', on = clips.includes(c) && play;
    if (!on) { if (entered) leaveHall(); return; }
    if (!entered) { enterHall(g); stageFor(c); }
    game.markers.fadeNear = c === baby ? NEARF : null;      // (v73: under the table the lens runs ahead of him - her next spot is lit as it comes into the picture, never as a glare right under the lens)
    dir.wallZ = c === feet && c.s < S_OUT + 18 ? HALL.z0 + 2.6 : undefined;          // (on a tall screen the chase starts so far behind him that the lens rose through the stone over the hole)
    time += dt; const run = c.type === 'run', S = run ? c.s : c === emerge ? Math.min(S_OUT, c.t * 4) : S_END + 1, rat = mouse.root.position, tier = app.quality?.tier || 'high';
    lookRat.set(rat.x, 0.8, rat.z);
    underL.intensity = 0; if (app.lights) app.lights.lamp = c === baby || (c === chairs && S > S_T0 - 30) ? LAMP : null;
    { const mp = mouse.root.position, zz = clamp(mp.z + (c === baby ? 5.5 : 2), LT.z0 + 3, LT.z1 - 3); underL.x = LT.x; underL.y = 6.4; underL.z = zz;      // (it goes along with him, between him and the lens: his face and hers are lit, never a hot spot to run through)
      if (c === baby) { LAMP.x = LT.x - 1.5; LAMP.y = 7.5; LAMP.z = mp.z + 9; } else { LAMP.x = LT.x; LAMP.y = 7; LAMP.z = LT.z0 + 4; } }
    SET.update(dt, app.camera);
    { const under = c === baby && S < S_T1 - 17; for (const m of overhead) if (m.visible === under) m.visible = !under;      // (v36: under the long table the lens sees shoes and floor - not the bougainvillea, not the street)
      const near = S > S_T1 - 30; for (const T of TIPS) for (const m of T.items) if (!m.userData.broke && m.visible !== near) m.visible = near; }
    const tOf = (h) => (h.sHit - S) / (run ? c.speed : SP);
    // ---- who is on
    let cdx = rat.x - camP.x, cdz = rat.z - camP.z; const cdl = Math.hypot(cdx, cdz) || 1, fwdCam = run && c !== baby; cdx /= cdl; cdz /= cdl;
    app.camera.getWorldDirection(_fwd); const fl = Math.hypot(_fwd.x, _fwd.z) || 1, fwx = _fwd.x / fl, fwz = _fwd.z / fl, tanH = Math.tan((app.camera.fov * PI) / 360) * app.camera.aspect + 0.15, flat = Math.abs(_fwd.y) < 0.75;
    /** (v36) is something at (x, z), r wide, in the lens's view at all? What is behind it or outside the frame is not drawn */
    const seen = (x, z, r) => { if (!flat) return true; const px = x - camP.x, pz = z - camP.z, al = px * fwx + pz * fwz; return al > -r && Math.abs(px * fwz - pz * fwx) < Math.max(al, 0) * tanH + r; };
    for (const a of ACT) {
      let v = S >= a.vis[0] && S <= a.vis[1]; a.on = v;
      if (v && !seen(a.h.root.position.x, a.h.root.position.z, 13)) v = false;
      // (nobody swells in front of the lens: someone he has run past, standing between the lens and him, is taken out)
      if (v && fwdCam && !a.baby && !a.lying && !(a.act && a.act.seated)) { const px = a.h.root.position.x - camP.x, pz = a.h.root.position.z - camP.z, al = px * cdx + pz * cdz, lat = Math.abs(px * cdz - pz * cdx); if (al > -6 && ((al < (a.pass ? 5 : cdl - 1.5) && lat < 2.6) || (al < Math.min(cdl - 1.5, a.pass ? 3 : 6.5) && lat < 6.5))) v = false; }
      if (v && a.baby && c === uproar && S > S_T1 + UCUT && S < S_T1 + 25 && a.h.root.position.z > rat.z - 16) v = false;      // (v39: she lies where she pounced, behind the lens as it turns round: never drawn there)
      if (v && a.baby && c !== baby) { const px = a.h.root.position.x - camP.x, pz = a.h.root.position.z - camP.z; if (Math.hypot(px, pz) < (c === chairs ? 4.2 : 8)) v = false; }      // (v36: the lens never goes into her)
      if (v && c === uproar && S < S_T1 + UCUT && a !== A.pan1 && a !== A.pan2 && Math.hypot(a.h.root.position.x - camP.x, a.h.root.position.z - camP.z) < 23) v = false;      // (v41: the panic shot - nobody out of focus in front of the lens)
      if (a.h.root.visible !== v) a.h.root.visible = v; if (a.act) a.act.d = v ? a.d || 0 : 99;
      if (a.chair) a.chair.visible = seen(a.chair.position.x, a.chair.position.z, 9) && !(a === CHS.a && S > CH.sHit + 2.5 && Math.hypot(a.chair.position.x - camP.x, a.chair.position.z - camP.z) < 11);      // (the chair he left in the way: the lens does not go through it)
      if (!v) continue;
      const d = Math.hypot(a.h.root.position.x - camP.x, a.h.root.position.z - camP.z), full = S >= a.full[0] && S <= a.full[1];
      const hi = full ? d < 48 : d < (tier === 'high' ? 30 : tier === 'med' ? 24 : 0);
      a.h.setLod(!hi); a.h.setShadows(tier !== 'low' && d < 42); a.d = d; for (const m of a.eyes) m.visible = hi || d < 34;
    }
    // ---- 0. the waiter with the covered dish crosses in front of the hole
    if (A.wCross.on) { const a = A.wCross, tt = c === emerge ? c.t : 2.3 + (S - S_OUT) / SP; a.st.pose(tt, dt, {}); a.st.handPos(cloche.position, 1); cloche.position.y += 0.25; cloche.rotation.set(0, a.h.root.rotation.y, 0); cloche.visible = true; }
    else cloche.visible = false;
    // ---- 1. the feet: everyone walks by the clock of the first footfall (through the cine too: they are already on their way when he looks out)
    const tW = (hz) => (run ? (hz.sHit - S) / c.speed : c === emerge ? (hz.sHit - S_OUT) / SP + (emerge.dur - c.t) : 99);
    for (const w of WK) {
      if (!w.a.on || !w.st) continue; const tti = tW(w.hz); printsOf(w, w.hz); w.st.pose(-tti, dt, {});
      if (run && c === feet && !w.hz.landed && tti <= 0 && tti > -0.2) { w.hz.landed = true; const q = w.prints.find((x) => x.k === 0); sfx('thud', 0.8); dir.shake(0.1); game.fx.dust(q.x + Math.sin(q.yaw), 0, q.z + Math.cos(q.yaw), 4, 2.5, 0.5); }
    }
    { const g0 = trayGlasses[0], on = A.stepL.on && !!WK[0].st; g0.visible = on; if (on) { WK[0].st.fistPos(g0.position, -1); g0.position.y -= 0.6; g0.rotation.set(0, 0, 0); } }
    const tA = -tW(FT[0]);
    for (const k in AMB) { const a = A[k]; if (a.on && a.st) a.st.pose(tA, dt, {}); }
    { const on = A.wTray.on && !!A.wTray.st; tray1.visible = on; trayGlasses[1].visible = on; if (on) { A.wTray.st.handPos(tray1.position, -1); tray1.position.y += 0.25; tray1.rotation.set(0, A.wTray.h.root.rotation.y, 0); trayGlasses[1].position.copy(tray1.position); trayGlasses[1].position.y += 0.25; trayGlasses[1].rotation.set(0, 0, 0); } }
    { const a = A.wGirl, on = a.on && !!a.st; trayG.visible = on; if (on) { a.st.handPos(trayG.position, -1); trayG.position.y += 0.25; trayG.rotation.set(0, a.h.root.rotation.y, 0); } wineG.forEach((q, i) => { q.visible = on; if (on) { const y = a.h.root.rotation.y, d = i ? 0.8 : -0.8; q.position.set(trayG.position.x + Math.cos(y) * d, trayG.position.y + 0.25, trayG.position.z - Math.sin(y) * d); q.rotation.set(0, 0, 0); } }); }
    // (v71) THE OPERATOR STEPS ROUND THEM: whoever is in the aisle as the lens comes by - walking it, crossing it, waiting at its edge,
    // sitting at a table by it - is passed with room to spare: the lens drifts early, while they are still well ahead, to the place in
    // the aisle with the most room (as an operator with the camera on his shoulder would): never through a skirt or into a back, and
    // nobody has to be taken out of the picture for it. Where each will be as the lens comes level counts (one crossing is passed
    // behind, on the side they are leaving).
    if (run && (c === feet || c === chairs) && g.state === 'play' && dt > 0) {
      const wp = dir.wantPos, f = c.frame, hx = Math.sin(f.heading), hz = Math.cos(f.heading), LIM = 4.6;
      const cl = (wp.x - f.x) * f.rx + (wp.z - f.z) * f.rz, ca = (wp.x - f.x) * hx + (wp.z - f.z) * hz, P = DODGE; P.length = 0; let hit = false;
      for (const a of ACT) {
        if (!a.h.root.visible || a.baby || a.lying) { a._dpl = undefined; continue; }
        const p = a.h.root.position, pl = (p.x - f.x) * f.rx + (p.z - f.z) * f.rz, pa = (p.x - f.x) * hx + (p.z - f.z) * hz - ca;      // (pa: how far ahead of the lens)
        if (Math.abs(pl) > 12 || pa < -5 || pa > 27) { a._dpl = undefined; continue; }
        if (a._dpl === undefined) { a._dvl = 0; a._dva = c.speed; } else { a._dvl = lerp(a._dvl, clamp((pl - a._dpl) / dt, -14, 14), 0.25); a._dva = lerp(a._dva, clamp((a._dpa - pa) / dt, 4, 60), 0.25); }
        a._dpl = pl; a._dpa = pa;
        const w = smooth((24 - pa) / 8) * (1 - smooth((-1.5 - pa) / 2.5)); if (w <= 0) continue;
        const at = pl + a._dvl * clamp(pa / a._dva, 0, 1.2), r = a.act && a.act.seated ? 3.8 : 4.8;      // (where they will be as the lens comes level)
        P.push(at, r, w); if (Math.abs(at - cl) < r) hit = true;
      }
      if (hit) {
        const prev = F.dodX ?? cl; let best = cl, bc = Infinity;
        for (let x = -LIM; x <= LIM + 1e-6; x += 0.2) {
          let cost = 0.03 * (x - cl) ** 2 + 0.06 * (x - prev) ** 2;
          for (let k = 0; k < P.length; k += 3) { const d = Math.abs(x - P[k]); if (d < P[k + 1]) cost += P[k + 2] * 10 * (P[k + 1] - d) ** 2; }
          if (cost < bc) { bc = cost; best = x; }
        }
        F.dodX = best; const d = best - cl; wp.x += f.rx * d; wp.z += f.rz * d;
      } else F.dodX = cl;
    }
    // ---- the uproar's clock: 0 as he is out from under the long table (under it he runs slower)
    const U = S - S_T1, TT = U < 0 ? U / SP_B : U / SP_U;
    // ---- the seated
    for (const a of [A.lady, A.gent, A.elder, A.push1, A.push2, A.sit1, A.sit2]) {
      if (!a.on || !a.act) continue;
      const cx = a.act.seated ? {} : { look: lookRat }; if (a.act.part) a.act.clock(TT, dt, cx); else a.act.update(dt, cx);
      for (const e of a.act.events) if (e.type === 'chair' && a.d < 70) sfx('chairScrape', clamp(1.3 - a.d / 70, 0.3, 1));
      if (a.chair) { a.chair.position.set(a.act.chair.x, 0, a.act.chair.z); a.chair.rotation.y = a.act.chair.yaw; }
    }
    if (c === feet && S > sT1 - 30) once('vino', () => say(A.elder, 'chef', 'CAMERIERE!', 0.8));
    // ---- the pounce is JUMPED: the hand on the screen shows the swipe up, on every attempt, until he has jumped (as the storeroom's shows the slide)
    { const HW = 0.45; let show = null;
      for (const H of HANDS) { if (c !== H[0]()) continue; const hz = H[1], tti = (hz.sHit - S) / c.speed, HS = H[3], st = H.st || (H.st = { done: false, s: -1 });
        if (S < st.s - 0.5) st.done = false; st.s = S; if ((H[2] === 'up' ? g.player.air : g.player.sliding) && tti < HS && tti > -0.3) st.done = true;
        if (g.state === 'play' && !st.done && tti < HS && tti > -0.1) show = [H[2], (HS - tti) / (HS - HW), clamp((tti + 0.1) / 0.2)]; }
      void show; }      // (the jumps and slides here: THE ARROW, game.js - the hands they had are gone)
    // ---- 3. the baby, her mother and father
    if (A.baby.on && (c === chairs || c === baby || c === uproar)) babyFrame(g, c, dt, S);
    for (const a of [A.mother, A.father]) {
      if (!a.on) continue;
      a.act.clock(TT, dt, a.act.seated ? {} : { look: lookRat });
      for (const e of a.act.events) if (e.type === 'chair') sfx('chairScrape', 1);
      if (a.chair) { a.chair.position.set(a.act.chair.x, 0, a.act.chair.z); a.chair.rotation.y = a.act.chair.yaw; }
    }
    // ---- 4. the uproar
    const first = A[RUN.first], second = RUN.first === 'mother' ? A.father : A.mother;      // (what they all do: their parts, guests.js; here is what is heard)
    if (U > -8 && !F.up1) { F.up1 = true; sfx('crowdGasp', 1); say(first, RUN.first === 'mother' ? 'woman' : 'cook', RUN.lines[RUN.first], 1.5, true); au()?.scene?.('panic'); }
    if (U > -3 && !F.up2) { F.up2 = true; say(second, RUN.first === 'mother' ? 'cook' : 'woman', RUN.lines[RUN.first === 'mother' ? 'father' : 'mother'], 1.4, true); }
    if (U > 13 && !F.up3) { F.up3 = true; sfx('crowdScream', 1); au()?.music?.(true, 0.5); say(A.runL, 'womanB', RUN.lines.woman, 1.2); }
    // the panic shot's two, at the table's end
    if (A.pan1.on || A.pan2.on) {
      const bub = (a, text) => { const hp = a.h.headPos(_v); game.say?.(text, hp.x, hp.y + 3, hp.z, { life: 1.1, size: 0.8, kind: 'shout', lead: true }); };
      const bub2 = (a, text) => { const hp = a.h.headPos(_v); game.say?.(text, hp.x, hp.y - 5.5, hp.z, { life: 0.95, size: 0.9, kind: 'shout', lead: true }); };
      for (const a of [A.pan1, A.pan2]) if (a.act) a.act.clock(TT, dt, { look: lookRat });
      if (U > -6 && !F.pan2) { F.pan2 = true; sfx('chairScrape', 1); au()?.voice('womanB', 'UN TOPO!', 1.5, headOf(A.pan2)); }
      if (U > 0.5 && !F.pan2b && c === uproar) { F.pan2b = true; bub2(A.pan2, 'TOPO! TOPO!'); }
      if (U > 2 && !F.pan1) { F.pan1 = true; sfx('chairScrape', 0.8); au()?.voice('cook', 'UN TOPO IN SALA!', 1.4, headOf(A.pan1)); }
    }
    { const eyes = c === baby && S > P0 + 0.05 && S < P1 + 0.05; if (c === baby && F.eyes !== undefined && eyes !== F.eyes) dir.cut(); F.eyes = eyes; for (const o of A.baby.h.root.children) { if (eyes && o.visible) { o.visible = false; o._eyes = true; } else if (!eyes && o._eyes) { o.visible = true; o._eyes = false; } } { const q = rat; handsFrame(eyes, S, ratLat(q.x, q.z)[1] * 0.42); } }      // (nobody sees herself)
    if (c === uproar) { const after = U > UCUT + 0.05; if (after !== F.cutB) { F.cutB = after; dir.cut(); } }
    if (A.stA.on) uproarFrame(g, c, dt, S, TT); else for (const m of [clothM, mopM, mopH]) if (m.visible) m.visible = false;
  };
  function uproarFrame(g, c, dt, S, TT) {
    const sp = c === uproar ? c.speed : SP_U, tOf = (h) => (h.sHit - S) / sp;
    // ---- THE TABLES GO OVER: she leaps up from the first and takes it with her; the second is heaved at him
    TIPS.forEach((T, n) => {
      const tp = tOf(TB[n]);
      if (c === uproar && tp <= TIPT && tp > 0.3 && T.t < 0) { T.t = 0; sfx('tableCrash', 1.3); dir.shake(0.22); say(n ? A.stB : A.sit1, n ? 'cook' : 'womanC', n ? 'PRENDILO!' : 'AIUTO!', 1.3); }
      const rock = T.t < 0 && tp < TIPT + 0.5 ? 0.05 * Math.abs(Math.sin((TIPT + 0.5 - tp) * 12.6)) : 0;      // (it rocks before it goes)
      if (T.t < 0 && !rock) { if (T.th) { T.th = 0; T.G.quaternion.identity(); } return; }
      if (T.t >= 0) T.t += dt; const tl = TIPD * Math.sqrt(LIE / 1.52), q = Math.max(0, T.t);
      T.th = T.t < 0 ? rock : Math.min(1.52 * ease.inQuad(clamp(q / TIPD)), LIE) - 0.085 * Math.abs(Math.sin(clamp((q - tl) / 0.42) * PI)) - 0.022 * Math.abs(Math.sin(clamp((q - tl - 0.42) / 0.24) * PI));      // (it comes to lie on the rim of its top and the edge of its foot, as a round table does - never through the floor - and bounces twice)
      T.G.quaternion.setFromAxisAngle(T.axis, T.th); T.G.position.copy(T.base).addScaledVector(T.dir, T.shove * smooth(q / tl));
      if (T.t >= tl && !T.landed) { T.landed = true; if (c === uproar && q < 1.2) { sfx('tableCrash', 1.1); sfx('thud', 1.2); dir.shake(0.4); for (const w of [-5, -2.5, 0, 2.5, 5]) game.fx.dust(T.rim.x + T.along.x * w, 0, T.rim.z + T.along.z * w, 4, 4, 0.8); } } else if (T.t < tl) T.landed = false;
      T.items.forEach((m, i) => {
        if (m.userData.broke) return; const sl = Math.max(0, T.th - 0.15 - i * 0.03) ** 2 * 26; m.position.copy(m.userData.loc).addScaledVector(T.dir, sl);
        if (T.th > 0.62 + i * 0.07) { m.userData.broke = true; m.visible = false; m.getWorldPosition(_v); if (i < 2) smash('plate', _v.setY(0.3)); else game.fx.chunks(_v.x, 0.3, _v.z, 3, [0.9, 0.88, 0.84], 4, 0.3); }
      });
    });
    A.stB.act.clock(TT, dt, { look: lookRat });
    // ---- THE CLOTH: up in their fists, shaken open a good second and a half before he is there, held taut - and let go as he goes under it
    { const tti = tOf(DK), f = PATH.at(DK.sHit, _f), m = clothM, up = smooth((2.75 - tti) / 0.45), fall = clamp((-0.03 - tti) / 0.2), O = clamp((1.95 - tti) / 0.3), ho = Math.max(0, 1.95 - tti);
      CLO.open = O * (1 - fall); const top = lerp(8.6, CLY, up) - (CLY - 0.5) * fall * fall, wind = 0.05 * Math.sin(ho * 5.2);
      m.visible = A.stA.on && tti > -3; m.position.set(f.x, top, f.z); m.rotation.order = 'YXZ'; m.rotation.set(0.34 * Math.exp(-3.4 * ho) * Math.sin(ho * 11) * (O > 0 ? 1 : 0) + wind + 1.45 * fall, f.heading, 0); m.scale.set(1, 0.22 + 0.78 * O * (1 + 0.1 * Math.exp(-5 * ho) * Math.sin(ho * 20)), 1 + 0.6 * (1 - O));
      if (c === uproar && tti < 1.95 && tti > 1.2) once('cloth', () => { sfx('swish', 1.5); say(A.stA, 'handA', 'PRENDILO!', 1.5); }); if (fall >= 1) once('clothD', () => game.fx.dust(f.x, 0, f.z, 5, 5, 0.5));
      [[A.stA, -1], [A.runL, 1]].forEach(([a, sd], n) => {
        const b = a.act.body, held = tti < 2.9 && tti > -0.05;
        for (const k of [0, 1]) { const H = CLO.h[n * 2 + k], lat = sd * (k ? CLW - 0.2 : CLW - 3.4), sag = 1.1 * (1 - (lat / CLW) ** 2); H.set(f.x + f.rx * lat, top - sag + 0.2, f.z + f.rz * lat); const side = (sd < 0) === (k === 0) ? 'L' : 'R'; b.handTo(side, held ? H : null, held ? { rate: 14, out: 0.6 } : undefined); b.shape(side, held ? 'grip' : null); }
        a.act.clock(TT, dt, { look: lookRat });
      }); }
    // ---- THE TWO WITH THE PLATES: each lets his load go as it has to leave to come down on its beat
    for (const T of VTH) { if (!T) continue; const tti = tOf(VO[T.w]), tau = tti - VFLY[T.w];
      T.a.act.clock(TT, dt, { look: lookRat }); T.a.act.carries(T.hand, T.q, 'dish'); if (tau > 0) for (const f of flyers) if (f.w === T.w && f.m.visible && !f.had) ride(f, T);
      if (T.line && c === uproar && tau < 0.5 && tau > 0) once('thr' + T.w, () => say(T.a, T.role, T.line, 1.4)); }
    // ---- THE MOP
    { const a = A.wDrop, tti = tOf(MP), f = PATH.at(MP.sHit, _f), sd = -1; _ac.set(-sd * f.rx, 0, -sd * f.rz); _al.set(Math.sin(f.heading), 0, Math.cos(f.heading));
      const tm = tti > 1.75 ? 1.25 : tti > 1.05 ? 1.25 * ease.inOutQuad((tti - 1.05) / 0.7) : 0;      // (the pose's own clock: up and round, down across the way - and held)
      a.act.mops(tm, W(MP.sHit, 0, _v2), _ac, _al, mopM, MOPL, MOP.p); a.act.clock(TT, dt, { look: lookRat }); mopM.visible = mopH.visible = a.on; mopH.position.copy(MOP.p); mopH.position.y = Math.max(0, MOP.p.y - 0.6); mopH.quaternion.copy(mopM.quaternion).slerp(_mq.setFromAxisAngle(_my, Math.atan2(f.rx, f.rz)), 1 - smooth((tm - 0.1) / 0.6));
      if (c === uproar && tti < 2.0 && tti > 1.2) once('mopL', () => say(a, 'waiter', 'UN TOPO! IN SALA!', 1.4)); if (tti < 1.08 && tti > 0.6) once('mopS', () => { sfx('thunk', 0.9); game.fx.dust(MOP.p.x, 0, MOP.p.z, 4, 2, 0.5); }); }
  }

  const overhead = ['foliage', 'street'].map((k) => SET.meshes?.[k]).filter(Boolean); { const sp = SET.root.getObjectByName('d2streetPeople'); if (sp) overhead.push(sp); }
  const reset = () => { leaveHall(); stage(); for (const h of hazards) h.reset(-999, game); };
  for (const m of [clothM, mopM, mopH, ...flyers.map((f) => f.m)]) m.userData.held = true;      // (the tools' lens: a person's own things stay with him in his picture)
  plan(); stage();
  if (typeof window !== 'undefined') window.__dn = { THREE, ACT, A, BB, RUN, clothM, ratLat, F, SET, CLO, MOP, VO, DK, MP, TIPS, TB, PATH, CANE, BALL, Stroller, WK, FT, CH, CHS, PN, lanesT: (i, l, pre, foot) => { const w = WK[i], f0 = RUN.foot[i]; RUN.foot[i] = foot; const hz = { sHit: FT[i].sHit, lock: l, pre }; w.key = ""; const P = printsOf(w, hz), r = lanesOf(w, P, hz.sHit, l); RUN.foot[i] = f0; w.key = ""; return r.join(""); }, A, hazards, RUN, PATH, HALL, marks: { S_OUT, S_F1, S_T0, S_T1, S_END }, clips };
  return { clips, hazards, update, reset, reroll, owns: (c) => clips.includes(c), set: SET };
}
