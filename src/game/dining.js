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
//   out      (cine) across the pavement into the evening street; the end card
// FAIR BY CONSTRUCTION: every threat here is a Contact (diningacts.js): he is hit only when a shoe, a chair leg, a hand or a plate
// really touches him as drawn. The lanes each threat announces (for the crumbs, the autopilot and the tests) are where it WILL be.
// Everything of an attempt is put back by stage() (a restart, a rewind).
import * as THREE from 'three';
import { RunClip, CineClip } from './game.js';
import { Path } from './path.js';
import { Contact, Stomper, footCols } from './diningacts.js';
import { Human } from '../world/human.js';
import { BabyActor, DinerActor } from '../world/acts18.js';
import { buildDiningSet, DINE, ROUTE, PLAN, HALL, clocheTray } from '../look/dining2.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, mulberry32 } from '../engine/util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PI = Math.PI, _f = {}, _g = {}, _v = V(), _v2 = V();

export function buildDining(game, X = {}) {
  const app = game.app, scene = game.scene, mouse = game.mouse, dir = game.director, models = app.models, SP = X.speed ?? 17, CAM = X.cam, SP_B = 10.5;
  const sideRng = X.sideRng || ((g, salt) => mulberry32(salt * 7919 + 1));
  const SET = buildDiningSet(game, {}), AN = SET.anchors, LT = PLAN.long, camP = app.camera.position;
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
    cplM: add('cplM', suit('gent', 0x23324f, 0x1b1d24, 0x2a1e18, 0xe6b494, 1.02), { vis: [-1, 110], full: [-1, 90] }), cplN: add('cplN', C.nonna(), { vis: [-1, 110], full: [-1, 90] }),
    wTray: add('wTray', C.waiterT(), { vis: [-1, 130], full: [-1, 110] }),
    stepL: add('stepL', dress(0x2a4a8a, 0x243f76, 0x4a2c16, 0xf0c9b0, 0.95), { vis: [-1, 140], full: [40, 125] }),
    push1: add('push1', suit('waiter', 0x5a3a26, 0x2b2622, 0x15100d, 0xcc9773, 0.98), { seat: push[0], vis: [40, 260], full: [95, 160] }),
    push2: add('push2', dress(0x1f5a4a, 0x1a4c3e, 0x6b3a1a, 0xedc2a2, 0.92), { seat: push[1], vis: [40, 260], full: [95, 175] }),
    push3: add('push3', suit('cookC', 0x4a4e58, 0x2b2d35, 0xb08a4a, 0xf5d0b6, 0.97), { seat: push[2], vis: [40, 260], full: [95, 195] }),
    baby: add('baby', C.baby(), { baby: true, vis: [100, 1e9], full: [100, 1e9] }),
    mother: add('mother', dress(0xd8a030, 0xc89028, 0x1d1310, 0xedc2a2, 0.94), { seat: seatsBy('mother')[0], vis: [150, 1e9], full: [S_T1 - 12, 1e9] }),
    father: add('father', suit('gent', 0x2a2c34, 0x1b1d24, 0x4a2c16, 0xe6b494, 1.03), { seat: seatsBy('father')[0], vis: [150, 1e9], full: [S_T1 - 6, 1e9] }),
    stA: add('stA', suit('handA', 0x3a4a3a, 0x2a2622, 0x1b1310, 0xcf9a78, 1.06, { headScale: 1.12 }), { vis: [S_T1 - 2, 1e9], full: [S_T1 - 2, 1e9] }),
    wDrop: add('wDrop', C.waiterS(), { vis: [S_T1 - 2, 1e9], full: [S_T1 - 2, 1e9] }),
    sit1: add('sit1', dress(0x6a2a5a, 0x5a224c, 0x23150e, 0xe6b494, 0.92), { seat: sit[0], vis: [S_T1 - 2, 1e9], full: [S_T1 - 2, 1e9] }), sit2: add('sit2', suit('elder', 0x8a7a5a, 0x4a3a2c, 0xb4b1ac, 0xd9a58c, 0.98), { seat: sit[1], vis: [S_T1 - 2, 1e9] }),
    stB: add('stB', suit('cookB', 0x23324f, 0x1b1d24, 0x1b1310, 0xcc9773, 1.0), { vis: [S_T1 - 2, 1e9], full: [S_T1 + 20, 1e9] }),
    stC: add('stC', suit('handB', 0x5a3a26, 0x2b2622, 0x8a3d14, 0xf5d0b6, 1.0), { vis: [S_T1 - 2, 1e9], full: [S_T1 + 30, 1e9] }),
    runL: add('runL', dress(0xe6dcc4, 0xd6ccb4, 0x8a5a2a, 0xf5d0b6, 0.94), { vis: [S_T1 - 2, 1e9] }),
  };
  // ---- props of the game's
  const cloche = clocheTray(); cloche.castShadow = false; G.add(cloche);
  const BX = 20, BZ = 520;      // (where the small things are built: their baked light is the uproar's corner)
  const tray1 = SET.dyn.tray(AN.aisle.x, 0, 370), tray2 = SET.dyn.tray(BX, 0, BZ);
  const trayGlasses = [SET.dyn.glass(AN.aisle.x, 0, 370, true), SET.dyn.glass(AN.aisle.x, 0, 372, false)];
  const R1 = AN.tables.find((t) => t.dyn), tableM = SET.dyn.table(R1), tipG = new THREE.Group(); SET.root.add(tipG);
  const TH = DINE.TABLE_H + 0.2;
  const tableItems = [SET.dyn.plate(R1.x - 3.4, TH, R1.z - 2.6, 1), SET.dyn.plate(R1.x + 3.2, TH, R1.z + 2.8, 2), SET.dyn.glass(R1.x - 1.6, TH, R1.z + 3.4, true), SET.dyn.glass(R1.x + 2.2, TH, R1.z - 3.2, true), SET.dyn.bottle(R1.x + 0.6, TH, R1.z + 0.8, 1), SET.dyn.vase(R1.x - 1, TH, R1.z - 0.6)];
  const flyers = [['plate', 0], ['plate', 1], ['glass', 0], ['plate', 3], ['glass', 1], ['fork', 0]].map(([kind, k], i) => ({ kind, i, m: kind === 'plate' ? SET.dyn.plate(BX + i, 0, BZ, k) : kind === 'glass' ? SET.dyn.glass(BX + i, 0, BZ, !!k) : SET.dyn.cutlery(BX + i, 0, BZ, 0.5), p0: V(), p1: V(), dt: 0, done: false, off: V() }));
  // a little light under the long table (the baby is seen in there)
  const underL = { x: LT.x, y: 6, z: (LT.z0 + LT.z1) / 2, color: new THREE.Color(0xffc890), intensity: 0, base: 0, flicker: 0.04, seed: 3, next: 99, keep: true, group: 'dining' };

  // ================================================================== the dice (their own stream: nobody else's rolls move)
  const RUN = { s1: 1, cpl: 0, s3: 1, skip: -1, first: 'mother', stA: 1, stB: -1, plates: [0, 1], lines: {}, jit: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], chv: [0, 1, 0], wMid: false };
  const reroll = (g) => {
    const r = sideRng(g, 91);
    RUN.s1 = r() < 0.5 ? -1 : 1; RUN.cpl = r.int(-1, 1); RUN.s3 = r() < 0.5 ? -1 : 1; RUN.skip = r() < 0.3 ? r.int(0, 2) : -1;
    RUN.first = r() < 0.6 ? 'mother' : 'father'; RUN.stA = r() < 0.5 ? -1 : 1; RUN.stB = r() < 0.5 ? -1 : 1; { const far = r() < 0.5 ? -1 : 1; RUN.plates = [far, 0]; }
    RUN.jit = RUN.jit.map(() => r.range(-1, 1));
    RUN.lines = { mother: r.pick(['LA BAMBINA!', 'ODDIO, LA MIA BAMBINA!']), father: r.pick(["C'È UN TOPO! LA BAMBINA!", 'UN TOPO IN SALA!']), woman: r.pick(['UN TOPO!', 'AIUTO!', 'MAMMA MIA!']), stB: r.pick(['PRENDILO!', 'SCHIACCIALO!']), waiter: r.pick(['I PIATTI!', 'SIGNORI, CALMA!']) };
    RUN.chv = [0, 1, 2].map(() => (r() < 0.5 ? 0 : 1)); if (RUN.chv[0] + RUN.chv[1] + RUN.chv[2] === 0) RUN.chv[1] = 1; RUN.wMid = r() < 0.4;      // (each chair: into his side lane, or right across the middle; never the same answer three times)
    plan();
    g.diningPick = `waiter=${RUN.wMid ? 'legs' : RUN.s1 > 0 ? 'R' : 'L'} chairs=${RUN.chv.join('')} couple=${RUN.cpl} step=${RUN.s3 > 0 ? 'R' : 'L'} chairSkip=${RUN.skip} first=${RUN.first} stampA=${RUN.stA > 0 ? 'R' : 'L'} stampB=${RUN.stB > 0 ? 'R' : 'L'} plates=[${RUN.plates}]`;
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
  // ---- 1. feet
  const sC = sAt(AN.aisle.x, 330), sW = sAt(AN.aisle.x, 359), sL = sAt(AN.aisle.x, 388);      // (v36: 29 apart = 1.7 s. Each one's warning is up, alone and unchanged, for its whole 1.4 s: the one before is past (and its lane free again) before the next is announced)
  const CPL = new Contact(game, { type: 'feet', id: 'couple', sHit: sC, tele: 1.6, zone: [4.5, 4.5], fail: 'flat',
    anim() { this.cols.clear(); footCols(A.cplM.h, this.cols); footCols(A.cplN.h, this.cols); } });
  const WTR = new Contact(game, { type: 'feet', id: 'waiter', sHit: sW, tele: 1.4, zone: [5, 5], fail: 'flat', vr: 7.5 / SP,
    anim(tti) { this.cols.clear(); if (Math.abs(tti) < 0.7) footCols(A.wTray.h, this.cols, { ground: true, shin: false, r: 0.8 }); } });
  const STEP = new Contact(game, { type: 'feet', id: 'step', sHit: sL, tele: 1.4, zone: [4.5, 4.5], fail: 'flat',
    onReset() { this.went = false; },
    anim(tti) {
      this.cols.clear(); const a = A.stepL;
      if (tti <= 1.75 && !this.went && tti > 0.2) { this.went = true; const p = W(this.sHit, RUN.s3 * 4.3, _v); a.act.face = a.yaw0; a.act.goTo(p.x, p.z, 11); a.act.startle(); sfx('gasp', 0.5); }
      footCols(a.h, this.cols, { yaw: a.yaw0 });
    } });
  // ---- 2. chairs
  const chairCols = (m, cols) => { const c = Math.cos(m.rotation.y), s = Math.sin(m.rotation.y); for (const lx of [-2.55, 2.55]) for (const lz of [-2.55, 2.55]) { const x = m.position.x + lx * c + lz * s, z = m.position.z - lx * s + lz * c; cols.add(x, 0.4, z, x, 5.6, z, 0.38); } };
  const pushers = [A.push1, A.push2, A.push3];
  const CH = pushers.map((a, i) => new Contact(game, { type: 'chair', id: 'chair' + (i + 1), sHit: sAt(a.seat.table.x, PLAN.zB), lanes: [a.seat.table.z < PLAN.zB ? 1 : -1], side: a.seat.table.z < PLAN.zB ? 1 : -1, c0: Math.abs(a.chair.userData.home.z - PLAN.zB), tele: 1.2 + 0.3 * i, zone: [3.4, 3.4], fail: 'trip', a,      // (each chair is called a little earlier than the one before: what the crumbs say never changes while he is deciding)
    onReset() { this.went = false; },
    anim(tti) { this.cols.clear(); if (tti <= this.tele + 0.5 && !this.went && tti > 0.3) { this.went = true; a.act.standUp(); if (a.act.one) { a.act.one.back = this.back; a.act.one.skew *= 0.3; } } if (a.chair) chairCols(a.chair, this.cols); } }));      // (how far the chair goes is the game's: one row of its legs comes to rest ON a lane, the next lane runs clear between them)
  // ---- 3. the baby
  const BB = { spot: V(), slapT: 0, slapP: V(), turned: false, haz: null };
  const mkGrab = (id, sHit, o = {}) => new Contact(game, { type: 'grab', id, sHit, aim: 'player', lockAt: 1.15, tele: 1.2, marker: true, markerSize: [1.9, 2.3], zone: [2.6, 2.6], fail: 'squash', reach: o.reach, first: !!o.first,
    pick(l) { return [this.reach ? clamp(l, this.reach[0], this.reach[1]) : l]; },
    onReset() { this.told = this.fired = false; this.spot = null; },
    onLock() { this.spot = W(this.sHit, this.lanes[0] * L.lane); },
    anim() { this.cols.clear(); if (BB.haz === this && BB.slapT > 0) this.cols.add(BB.slapP.x, 0.5, BB.slapP.z, BB.slapP.x, 0.5, BB.slapP.z, 0.85); } });
  const sG1 = sAt(LT.x, LT.z0 + 5.5);
  const GR = [mkGrab('grab1', sG1, { reach: [-1, 0], first: true }), mkGrab('grab2', S_T0 + 22), mkGrab('grab3', S_T0 + 38), mkGrab('grab4', S_T0 + 54)];
  // ---- 4. the uproar
  const sSA = sAt(-10, PLAN.zD), sPL = sAt(19.5, 520.3) - 5, sSB = sPL + 22.5, sSC = sSB + 22.5;
  const mkStomp = (id, a, sHit, sideOf, role, line) => new Contact(game, { type: 'stomp', id, sHit, aim: 'player', lockAt: 1.2, tele: 1.25, marker: true, markerSize: [1.9, 3.4], zone: [2.4, 5], fail: 'flat', a, role, line,
    pick(l) { const sd = sideOf(); return [sd > 0 ? clamp(l, 0, 1) : clamp(l, -1, 0)]; },
    onReset() { this.cols.clear(); },
    onLock() { const p = W(this.sHit, this.lanes[0] * L.lane, _v), yw = a.h.root.rotation.y; a.st.aim(p.x - Math.sin(yw) * 0.65, p.z - Math.cos(yw) * 0.65); },
    anim() { this.cols.clear(); a.st.cols(this.cols); } });
  const STA = mkStomp('stompA', A.stA, sSA, () => RUN.stA, 'handA', 'SCHIACCIALO!'), STB = mkStomp('stompB', A.stB, sSB, () => RUN.stB, 'cook', null), STC = mkStomp('stompC', A.stC, sSC, () => -RUN.stB, 'handAB', 'ECCOLO LÌ!');
  const TIP = { t: -1, dir: V(), axis: V() };
  const PL = new Contact(game, { type: 'plates', id: 'plates', sHit: sPL, aim: 'player', lockAt: 1.4, tele: 1.25,
    pick(l) { return l === 0 ? [0, RUN.plates[0]].sort((a, b) => a - b) : [-1, 1]; },      // (two lanes of crockery; the free one is always the one beside him)
    onLock() { landings(this.lanes); }, marker: true, markerSize: [1.9, 2.6], zone: [2.6, 2.6], fail: 'squash',
    onReset() { this.went = false; for (const f of flyers) f.done = false; },
    anim(tti) {
      this.cols.clear(); const a = A.wDrop;
      if (tti <= 1.6 && !this.went && tti > 0.4) { this.went = true; say(a, 'waiter', RUN.lines.waiter, 1.3); }
      const TL = 0.95;
      for (const f of flyers) {
        const t = tti - f.dt;                                    // this one's own seconds to the floor
        if (t > TL) { f.m.visible = false; f.had = false; continue; }      // (v36: they come off the table that went over - its top is on its edge by now, facing his way)
        if (!f.had) { f.had = true; f.p0.set(R1.x + TIP.dir.x * 11.5 + TIP.axis.x * f.off.x * 2.4, 2.5 + f.i * 1.3, R1.z + TIP.dir.z * 11.5 + TIP.axis.z * f.off.x * 2.4); }
        if (t <= 0) { if (!f.done) { f.done = true; f.m.visible = false; smash(f.kind, f.p1); } continue; }
        const u = 1 - t / TL; f.m.visible = true;
        f.m.position.lerpVectors(f.p0, f.p1, u); f.m.position.y = lerp(f.p0.y, 0.2, u) + 15 * 4 * u * (1 - u) * (0.5 + 0.12 * f.i);
        f.m.rotation.set(u * (5 + f.i), u * 3, u * (2 + f.i * 0.7));
        if (f.m.position.y < 1.7 && f.lane !== null) this.cols.add(f.m.position.x, f.m.position.y + 0.3, f.m.position.z, f.m.position.x, f.m.position.y + 0.3, f.m.position.z, 1.15);
      }
    } });
  const smash = (kind, p) => {
    if (kind === 'plate') { game.fx.chunks(p.x, 0.3, p.z, 9, [0.95, 0.93, 0.88], 7, 0.42); sfx('plateSmash', 1.1); dir.shake(0.12); }
    else if (kind === 'glass') { game.fx.sparks(p.x, 0.3, p.z, 10, 0, 0, [1.6, 1.7, 1.9]); game.fx.chunks(p.x, 0.3, p.z, 5, [0.5, 0.05, 0.1], 5, 0.3); sfx('glassSmash', 1); }
    else { game.fx.sparks(p.x, 0.2, p.z, 5, 0, 0, [2.2, 2.2, 2.4]); sfx('cutlery', 0.9); }
  };
  const hazards = [CPL, WTR, STEP, ...CH, ...GR, STA, PL, STB, STC];

  function landings(pl) {
    const lanes = [pl[1], pl[0], pl[0], pl[1], pl[1], pl[0]];
    flyers.forEach((f, i) => { f.dt = [0.05, 0, -0.06, -0.12, 0.1, -0.02][i]; W(PL.sHit - f.dt * SP + (i === 3 ? 1.2 : 0), lanes[i] * L.lane + [0.2, -0.15, 0.3, -0.25, 0, 0.1][i], f.p1); f.off.set(Math.cos(i * 1.1) * 1.7, 0.3, Math.sin(i * 1.1) * 1.7); });
  }
  /** this run's plan, from the dice: who stands where, which lanes each threat takes */
  function plan() {
    const j = RUN.jit;
    CPL.sHit = CPL.sBase + j[0] * 0.4; WTR.sHit = WTR.sBase + j[1] * 0.4; STEP.sHit = STEP.sBase + j[2] * 0.4;
    // the couple: facing each other across his way, toes in. Between them (0), or both a lane over (-1 / +1: round them)
    // (their shoes, measured: his reach 2.4 either side of where he stands, hers 2.45 toward him and 2.05 behind)
    A.cplM.lat = [-6.9, -3.5, 0.9][RUN.cpl + 1]; A.cplN.lat = [-0.7, 3.6, 6.9][RUN.cpl + 1]; CPL.lanes = [[-1, 0], [-1, 1], [0, 1]][RUN.cpl + 1];
    // the waiter: a walking man's feet are wider apart than the rat's lanes. Either one shoe down the middle and one down a side
    // (two lanes his, the third free - never two lanes from the way round the couple), or straight down the middle: a shoe each
    // side of the middle lane, and the only way is BETWEEN HIS LEGS
    if (RUN.cpl) RUN.s1 = RUN.cpl;
    RUN.wLat = RUN.wMid ? 0 : RUN.s1 * 1.42; WTR.lanes = RUN.wMid ? [-1, 1] : [0, RUN.s1].sort((a, b) => a - b);
    STEP.lanes = [RUN.s3];      // (the waiter walks straight down one lane, the tray up)
    CH.forEach((h, i) => { h.off = RUN.skip === i; const mid = RUN.chv[i] === 1; h.lanes = [mid ? 0 : h.side]; h.back = mid ? h.c0 - 2.55 : h.c0 - 5.7; });      // (mid: the near legs come to rest on the middle lane; side: on his own side's lane. Either way the other row stands clear of every lane)
    GR[1].sHit = GR[1].sBase + j[3] * 0.8; GR[2].sHit = GR[2].sBase + j[4] * 0.8; GR[3].sHit = GR[3].sBase + j[5] * 0.8;
    STA.sHit = STA.sBase + j[6] * 1.2; landings([RUN.plates[0], 0]);
  }

  // ================================================================== staging: everyone back to where the section begins
  const F = {};
  const newAct = (a, o = {}) => { a.act = a.baby ? new BabyActor(a.h, { seed: a.seed }) : new DinerActor(a.h, { seed: a.seed, seatY: DINE.SEAT_TOP - 0.2, tableY: DINE.TABLE_H, ...o }); return a.act; };
  const seatHim = (a) => { const s = a.seat, sc = a.h.opt.scale; newAct(a).sitAt(s.x + Math.sin(s.heading) * 0.3 * sc, s.z + Math.cos(s.heading) * 0.3 * sc, s.heading); a.st = null; };
  const standHim = (a, p, yaw, mode = 'idle', o = {}) => { newAct(a, o).standAt(p.x, p.z, yaw); a.act.mode = mode; a.act.face = yaw; a.st = null; };
  function stage() {
    for (const k in F) delete F[k]; said.clear(); BB.slapT = 0; BB.turned = false; BB.haz = null; TIP.t = -1;
    for (const a of ACT) { a.h.B.hips.position.x = 0; a.h.B.hips.position.z = 0; if (a.seat) seatHim(a); a.h.root.visible = false; }
    A.elder.act.habit = 'drink'; A.lady.act.habit = 'listen'; A.gent.act.habit = 'talk';
    // the waiter who crosses in front of the hole with the covered dish
    standHim(A.wCross, V(64, 0, HALL.z0 + 33), -PI / 2, 'tray', { tray: cloche }); A.wCross.act.face = 'travel';
    // the feet
    { const hd = headingAt(CPL.sHit), pm = W(CPL.sHit, A.cplM.lat), pn = W(CPL.sHit + 0.5, A.cplN.lat);
      standHim(A.cplM, pm, hd - PI / 2); standHim(A.cplN, pn, hd + PI / 2); A.cplM.act.habit = 'talk';
      standHim(A.wTray, W(WTR.sHit + 40, RUN.wLat), hd + PI, 'tray', { tray: tray1 }); A.wTray.act.face = 'travel';
      const yl = hd + (RUN.s3 > 0 ? -PI / 2 : PI / 2); A.stepL.yaw0 = yl; standHim(A.stepL, W(STEP.sHit, RUN.s3 * 8.0), yl); }
    // the baby: sitting under the table's end, a little to his left, looking up the hall
    { const b = A.baby; newAct(b); b.act.mode = 'idle'; b.act.place(LT.x + 3.0, LT.z0 + 9.2, Math.atan2(-3.0, -4.4)); }
    // the uproar's people: on their feet beside his way (they got up while he was under the table)
    const stand = (a, hz, side, leg) => { const p = W(hz.sHit + 0.5, side * 4.5), yw = headingAt(hz.sHit) + PI - side * 0.22; a.act = null; a.st = new Stomper(a.h, { seed: a.seed, leg: -side }); a.st.place(p.x, p.z, yw); };
    stand(A.stA, STA, RUN.stA); stand(A.stB, STB, RUN.stB); stand(A.stC, STC, -RUN.stB);
    { const f = PATH.at(PL.sHit + 9, _f), p = V(f.x + f.rx * 7.5, 0, f.z + f.rz * 7.5); standHim(A.wDrop, p, f.heading + PI - 0.5, 'tray', { tray: tray2 }); A.wDrop.act.face = f.heading + PI - 0.5;
      // (v36) the table goes over TOWARDS where its crockery will land on his way (it stands dead ahead of him down the z 508 leg; its top comes to rest on its edge, well short of his lanes)
      const q = W(PL.sBase, 0, _v); TIP.dir.set(q.x - R1.x, 0, q.z - R1.z).normalize(); TIP.axis.set(TIP.dir.z, 0, -TIP.dir.x); }
    standHim(A.runL, V(AN.aisle.x + 6, 0, 536), PI, 'idle');
    // the table that goes over, and what is on it
    tipG.position.set(R1.x + TIP.dir.x * 2.6, 0, R1.z + TIP.dir.z * 2.6); tipG.quaternion.identity(); tipG.updateMatrixWorld(true);
    for (const m of [tableM, ...tableItems]) { const hm = m.userData.home; m.position.set(hm.x, hm.y, hm.z); m.rotation.set(0, hm.h, 0); m.visible = true; SET.root.add(m); m.updateMatrixWorld(true); tipG.attach(m); m.userData.loc = m.position.clone(); m.userData.broke = false; }
    for (const m of [tray1, tray2]) { const hm = m.userData.home; m.position.set(hm.x, hm.y, hm.z); m.rotation.set(0, hm.h, 0); }
    for (const f of flyers) { f.done = false; f.had = false; f.m.visible = false; const hm = f.m.userData.home; f.m.position.set(hm.x, hm.y, hm.z); f.m.rotation.set(0, hm.h, 0); }
    tray1.visible = tray2.visible = false; cloche.visible = false; for (const m of trayGlasses) m.visible = false;
    for (const a of ACT) if (a.chair) { const hm = a.chair.userData.home; a.chair.position.set(hm.x, 0, hm.z); a.chair.rotation.y = hm.h; }
  }

  // ================================================================== in and out of the hall
  let entered = false, hid = null, wrapped = false;
  const collect = () => {
    hid = []; const box = new THREE.Box3(), sz = V();
    for (const o of scene.children) {
      if (o === SET.root || o === mouse.root || o === game.blob || o.isLight || o.isCamera || o.isPoints || o.isInstancedMesh) continue;
      box.setFromObject(o); if (box.isEmpty() || box.max.z > HALL.z0 - 1.5) continue; box.getSize(sz);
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
  const leaveHall = () => { if (!entered) return; entered = false; showEarlier(); SET.leave(); for (const a of ACT) a.h.root.visible = false; };

  // ================================================================== the clips
  const HERO = { px: ROUTE[0].x + 1.7, py: 1.75, pz: HALL.z0 + 0.9, tx: ROUTE[0].x - 0.9, ty: 6.4, tz: HALL.z0 + 60 };      // (v36: beside the hole, at his own height: he comes out past the lens and stops IN the picture, the hall over him)
  const emerge = new CineClip(game, {
    name: 'emerge', dur: 2.3, bars: false, held: 0.5, dof: 0.55,
    onEnter(g) { enterHall(g); stage(); g.player.reset(0); mouse.override = null; mouse.root.visible = true; dir.free(HERO.px, HERO.py, HERO.pz, HERO.tx, HERO.ty, HERO.tz, 58, 0, 80); dir.cut(); g.groundY = 0; this.squeak = false; F.cur = emerge; },
    onUpdate(g, c, t) {
      const gfx = app.gfx; gfx.iris.x = 0.42; gfx.iris.y = 0.3; gfx.iris.r = t < 0.75 ? lerp(0, 1.5, ease.outCubic(t / 0.75)) : 9;
      // out of the hole, a look at all this ... and off
      const s = t < 1.0 ? lerp(-1.5, 8.3, ease.outCubic(t / 1.0)) : t < 1.75 ? 8.3 : lerp(8.3, S_OUT, ease.inQuad((t - 1.75) / 0.55));
      const f = PATH.at(Math.max(0, s), _f); mouse.root.position.set(f.x, 0, f.z + Math.min(0, s)); mouse.root.rotation.set(0, t > 1.0 && t < 1.75 ? 0.35 * Math.sin((t - 1.0) * 8.4) : 0, 0);
      mouse.setState(t > 1.0 && t < 1.75 ? 'idle' : 'run', 0.1); g.mparams.runRate = 20; g.groundY = 0;
      if (t > 1.1 && !this.squeak) { this.squeak = true; sfx('squeak', 0.6); }
      const k = smooth((t - 1.5) / 0.8);
      dir.free(HERO.px, HERO.py + 0.5 * k, HERO.pz, lerp(HERO.tx, f.x, 0.3 * k), HERO.ty - 2 * k, HERO.tz, 58, 0, 80); g.dofScale = 3.2; g.focusAt(mouse.root.position.x, 1.2, Math.max(HALL.z0 + 7, mouse.root.position.z));      // (sharp on HIM, and gently softer with distance: the waiter who crosses and the room behind are still read)
    },
    onExit(g) { app.gfx.iris.r = 9; g.dofScale = 1; dir.blend(0.75); },
  });
  PATH.lockFrom = -1; PATH.lockTo = 15;      // (out of the hole on his centre line: the cheese board lies right of it)
  const LOW = { ...CAM, dist: 16, height: 8.6, lookY: 3.6 };
  const enterRun = () => function (g, c) { enterHall(g); const natural = F.cur === clips[clips.indexOf(c) - 1] && Math.abs(c.s - c.s0) < 0.01; if (!natural) stageFor(c); F.cur = c; };
  /** a rewind or a restart into a clip: the hall as it is at that point of the story */
  function stageFor(c) {
    stage();
    if (c === baby) turnBaby(c.s); else if (c === uproar || c === out) turnBaby(S_T1 - 2);
    if ((c === uproar && PL.passed) || c === out) { TIP.t = 1.5; F.jump = F.sitUp = true; for (const m of tableItems) { m.userData.broke = true; m.visible = false; } for (const a of [A.sit1, A.sit2]) { a.act.standUp(); for (let i = 0; i < 100; i++) a.act.update(0.03, {}); } }      // (a rewind to after the table went: it lies there)
    for (const h of hazards) if (h.passed && h.type === 'chair' && !h.off) { const a = h.a; a.act.standUp(); if (a.act.one) a.act.one.back = h.back; for (let i = 0; i < 100; i++) a.act.update(0.03, {}); }
  }
  const feet = new RunClip(game, { name: 'feet', path: PATH, speed: SP, s0: S_OUT, s1: S_F1, hazards: [CPL, WTR, STEP], onEnter: enterRun('feet'),
    camKeys: [{ s: S_OUT, ...LOW }, { s: S_F1, ...LOW }] });
  const sIn = sAt(LT.x, LT.z0 - 4);
  const chairs = new RunClip(game, { name: 'chairs', path: PATH, speed: SP, s0: S_F1, s1: S_T0, hazards: [...CH, GR[0]], onEnter: enterRun('chairs'),
    camKeys: [{ s: S_F1, ...LOW }, { s: sIn - 26, ...LOW }, { s: sIn - 4, ...CAM, lookY: 2.6, height: 7.2, dist: 14.5 }, { s: S_T0 - 9, ...CAM, lookY: 2.4, height: 6.2, dist: 11 }, { s: S_T0, ...CAM, lookY: 2.2, height: 5.8, dist: 14, fovH: CAM.fovH + 8 }] });
  // under the table the lens runs AHEAD of him, low, looking back: he comes at us down the tunnel of shoes, and she after him
  const REV = { ...CAM, yaw: PI, dist: 17, height: 4.6, ahead: 9, lookY: 1.9, fovH: 37, follow: 0.6, lag: 9 };
  const baby = new RunClip(game, { name: 'baby', path: PATH, speed: SP_B, s0: S_T0, s1: S_T1, hazards: [GR[1], GR[2], GR[3]], camKeys: [{ s: S_T0, ...REV }, { s: S_T1 - 8, ...REV }, { s: S_T1, ...REV, dist: 15, height: 6.5 }],
    onEnter(g, c) { enterRun('baby').call(this, g, c); turnBaby(c.s); dir.cut(); } });
  const uproar = new RunClip(game, { name: 'uproar', path: PATH, speed: SP, s0: S_T1, s1: S_END, hazards: [STA, PL, STB, STC], camKeys: [{ s: S_T1, ...LOW, height: 6.0, dist: 12, lookY: 2.6 }, { s: S_T1 + 18, ...LOW }, { s: S_END, ...LOW }],      // (v36: it starts low, well under the table's boards, and rises once it is out)
    onEnter(g, c) { enterRun('uproar').call(this, g, c); dir.cut(); if (c.s > c.s0 + 1) { F.up = true; } } });
  const out = new CineClip(game, {
    name: 'out', dur: 1.7, bars: false, held: 0.6,
    onEnter(g) { this.c0 = { px: dir.pos.x, py: dir.pos.y, pz: dir.pos.z, tx: dir.tgt.x, ty: dir.tgt.y, tz: dir.tgt.z }; this.x0 = mouse.root.position.x; g.player.reset(0); au()?.music?.(false, 2.4); },
    onUpdate(g, c, t) {
      const z = HALL.z1 + 8 + SP * 1.15 * t; mouse.root.position.set(lerp(this.x0, AN.aisle.x, smooth(t / 0.5)), 0, z); mouse.root.rotation.set(0, 0, 0); mouse.setState('run', 0.1); g.mparams.runRate = 24; g.groundY = 0;
      const k = ease.outCubic(clamp(t / 1.2)), o = this.c0;
      dir.free(lerp(o.px, AN.aisle.x - 2.5, k), lerp(o.py, 2.8, k), lerp(o.pz, HALL.z1 + 1.5, k), lerp(o.tx, AN.aisle.x + 1, k), lerp(o.ty, 6.5, k), lerp(o.tz, HALL.z1 + 70, k), lerp(CAM.fovH, 44, k), 0, 80);      // (the lens stops ON the threshold: the room and its uproar behind it, the street in front)
      g.focusAt(AN.aisle.x, 2, z);
    },
  });
  const clips = [emerge, feet, chairs, baby, uproar, out];

  // ================================================================== the baby's chase
  /** after the cut under the table: she has turned and is after him (the cut hides the turn) */
  function turnBaby(s) { const b = A.baby, f = PATH.at(s, _f); b.act.mode = 'crawl'; b.act.place(LT.x + 0.9, f.z - 7.5, 0); BB.turned = true; }
  const _car = V();
  function babyFrame(g, c, dt, S) {
    const b = A.baby, ba = b.act, r = b.h.root, rat = mouse.root.position;
    // which grab is next
    let hz = null; for (const h of GR) if (!h.passed && !h.off && (c.hazards || []).includes(h)) { hz = h; break; }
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
      if (hz) {
        if (tti <= 1.0 && !hz.told) { hz.told = true; ba.lurch(); sfx(hz.id === 'grab3' ? 'babyBaba' : 'babySqueal', 1); }
        if (tti <= 1.0) want = lerp(7.6, 4.2, smooth((1.0 - tti) / 0.62));
        if (tti <= 0.3 && !hz.fired && hz.spot) { hz.fired = true; ba.grab(false, 0); BB.haz = hz; }
      }
      const out2 = c === uproar || c === out, done = !hz && GR[3].passed;
      // (v36) after her last try she gives up: plops down on her bottom and laughs after him, and he runs out from under the table
      // alone. So when the lens goes back behind him at the table's end she is well behind IT, and she never fills the frame
      if (done && !F.plop) { F.plop = true; ba.plop(1.4); ba.giggle(2.4); }
      ba.speed = done && !out2 ? 0 : out2 ? (S > S_T1 + 30 ? 8 : 0) : clamp(c.speed + 6.5 * (gap - want), 1.5, 26);
      if (out2 && r.position.z > LT.z1 + 4 && !F.sat) { F.sat = true; ba.mode = 'idle'; ba.giggle(3.2); }
      _car.set(lerp(LT.x, rat.x, 0.75), 0, Math.max(rat.z, r.position.z + 6) + 6); target = _car;
      if (hz && hz.fired && hz.spot && tti > -0.12) target = hz.spot;
    }
    ba.update(dt, target);
    for (const e of ba.events) {
      if (e.type === 'slap') { BB.slapP.copy(e.pos); BB.slapT = 0.15; sfx('babySlap', 1); game.fx.dust(e.pos.x, 0, e.pos.z, 3, 2, 0.5); }
      else if (e.type === 'giggle') sfx('babyGiggle', 1); else if (e.type === 'coo') { if (BB.turned) sfx('babyBabble', 0.9); } else if (e.type === 'effort' && !hz) sfx('babyBabble', 0.8);
    }
    if (BB.turned && c === baby && !F.gig && S > S_T0 + 3) { F.gig = true; sfx('babyGiggle', 1); }
  }

  // ================================================================== per frame
  let time = 0;
  const lookRat = V(), _fwd = V();
  const update = (g, dt) => {
    const c = g.clip, play = g.state === 'play' || g.state === 'fail' || g.state === 'results', on = clips.includes(c) && play;
    if (!on) { if (entered) leaveHall(); return; }
    if (!entered) { enterHall(g); stageFor(c); }
    time += dt; const run = c.type === 'run', S = run ? c.s : c === emerge ? Math.min(S_OUT, c.t * 4) : S_END + 1, rat = mouse.root.position, tier = app.quality?.tier || 'high';
    lookRat.set(rat.x, 0.8, rat.z);
    underL.intensity = underL.base = S > S_T0 - 30 && S < S_T1 + 10 ? 72 : 0;
    { const mp = mouse.root.position, zz = clamp(mp.z + (c === baby ? 5.5 : 2), LT.z0 + 3, LT.z1 - 3); underL.x = LT.x; underL.y = 6.4; underL.z = zz;      // (it goes along with him, between him and the lens: his face and hers are lit, never a hot spot to run through)
      for (const L of app.lights?.points ?? []) if (L.userData.cur === underL) L.position.set(underL.x, underL.y, underL.z); }
    SET.update(dt, app.camera);
    { const under = c === baby && S < S_T1 - 17; for (const m of overhead) if (m.visible === under) m.visible = !under;      // (v36: under the long table the lens sees shoes and floor - not the bougainvillea, not the street)
      const near = S > S_T1 - 30; for (const m of tableItems) if (!m.userData.broke && m.visible !== near) m.visible = near; }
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
      if (v && fwdCam && !a.baby && !(a.act && a.act.seated)) { const px = a.h.root.position.x - camP.x, pz = a.h.root.position.z - camP.z, al = px * cdx + pz * cdz, lat = Math.abs(px * cdz - pz * cdx); if (al < cdl - 1.5 && al > -6 && lat < 6.5) v = false; }
      if (v && c === out && !a.baby) { const px = a.h.root.position.x - camP.x, pz = a.h.root.position.z - camP.z; if (pz > -7 && Math.abs(px) < 10 && (a.outHid || pz < 5)) { v = false; a.outHid = true; } } else if (c !== out) a.outHid = false;      // (the last shot: whoever stands at the door is not a wall between the lens and the street)
      if (v && a.baby && c !== baby) { const px = a.h.root.position.x - camP.x, pz = a.h.root.position.z - camP.z; if (Math.hypot(px, pz) < (c === chairs ? 4.2 : 8)) v = false; }      // (v36: the lens never goes into her)
      if (a.h.root.visible !== v) a.h.root.visible = v;
      if (a.chair) a.chair.visible = seen(a.chair.position.x, a.chair.position.z, 9);
      if (!v) continue;
      const d = Math.hypot(a.h.root.position.x - camP.x, a.h.root.position.z - camP.z), full = S >= a.full[0] && S <= a.full[1];
      const hi = full ? d < 48 : d < (tier === 'high' ? 30 : tier === 'med' ? 24 : 0);
      a.h.setLod(!hi); a.h.setShadows(tier !== 'low' && d < 42); a.d = d; for (const m of a.eyes) m.visible = hi || d < 34;
    }
    // ---- 0. the waiter with the covered dish crosses in front of the hole
    if (A.wCross.on) { const a = A.wCross, tt = c === emerge ? c.t : 2.3 + (S - S_OUT) / SP, x = 60 - 9.2 * tt; a.h.root.position.set(Math.max(4, x), 0, HALL.z0 + 33); cloche.visible = true; a.act.update(dt, {}); }
    else cloche.visible = false;
    // ---- 1. the feet
    if (A.cplM.on) { A.cplM.act.update(dt, { look: A.cplN.h.headPos(_v) }); A.cplN.act.update(dt, { look: A.cplM.h.headPos(_v) }); }
    if (A.wTray.on) {
      const a = A.wTray, sw = WTR.sHit + (WTR.sHit - S) * WTR.vr, p = W(sw, RUN.wLat, _v); a.h.root.position.set(p.x, 0, p.z); tray1.visible = true; a.act.update(dt, {});
      trayGlasses.forEach((m, i) => { m.visible = true; m.position.copy(tray1.position); m.position.x += i ? 1.2 : -1.1; m.position.y += 0.25; m.position.z += i ? 0.6 : -0.4; m.quaternion.copy(tray1.quaternion); });
    } else { tray1.visible = false; for (const m of trayGlasses) m.visible = false; }
    if (A.stepL.on) A.stepL.act.update(dt, STEP.went ? { look: lookRat } : {});
    // ---- the seated
    for (const a of [A.lady, A.gent, A.elder, A.push1, A.push2, A.push3, A.sit1, A.sit2]) {
      if (!a.on || !a.act) continue;
      a.act.update(dt, a.act.seated ? {} : { look: lookRat });
      for (const e of a.act.events) if (e.type === 'chair' && a.d < 70) sfx('chairScrape', clamp(1.3 - a.d / 70, 0.3, 1));
      if (a.chair) { a.chair.position.set(a.act.chair.x, 0, a.act.chair.z); a.chair.rotation.y = a.act.chair.yaw; }
    }
    if (c === feet && S > sC - 30) once('vino', () => say(A.elder, 'chef', 'CAMERIERE!', 0.8));
    // ---- 3. the baby, her mother and father
    if (A.baby.on && (c === chairs || c === baby || c === uproar || c === out)) babyFrame(g, c, dt, S);
    for (const a of [A.mother, A.father]) {
      if (!a.on) continue;
      a.act.update(dt, a.act.seated ? {} : { look: lookRat, target: a.act.mode === 'panic' ? null : lookRat });
      for (const e of a.act.events) if (e.type === 'chair') sfx('chairScrape', 1);
      if (a.chair) { a.chair.position.set(a.act.chair.x, 0, a.act.chair.z); a.chair.rotation.y = a.act.chair.yaw; }
    }
    // ---- 4. the uproar
    const U = S - S_T1, first = A[RUN.first], second = RUN.first === 'mother' ? A.father : A.mother;
    if (S > S_T1 - 9 && !F.seen) { F.seen = true; first.act.startle(); }
    if (U > -1.5 && !F.up1) { F.up1 = true; if (first.act.seated) first.act.standUp(); sfx('crowdGasp', 1); say(first, RUN.first === 'mother' ? 'woman' : 'cook', RUN.lines[RUN.first], 1.5, true); au()?.scene?.('panic'); }
    if (U > 6 && !F.up2) { F.up2 = true; if (second.act.seated) second.act.standUp(); say(second, RUN.first === 'mother' ? 'cook' : 'woman', RUN.lines[RUN.first === 'mother' ? 'father' : 'mother'], 1.4, true); }
    if (U > 13 && !F.up3) { F.up3 = true; sfx('crowdScream', 1); au()?.music?.(true, 0.5); A.runL.act.mode = 'panic'; A.runL.act.face = 'travel'; A.runL.act.goTo(AN.aisle.x + 14, 500, 15); say(A.runL, 'womanB', RUN.lines.woman, 1.2); }
    for (const a of [A.mother, A.father]) if (a.act && !a.act.seated && !a.act.busy && a.act.mode === 'idle' && F.up1) a.act.mode = 'shout';
    if (U > 26 && !F.mum) { F.mum = true; A.mother.act.mode = 'panic'; A.mother.act.face = 'travel'; A.mother.act.goTo(LT.x + 4, LT.z1 + 9, 12); }
    if (A.stA.on) {
      for (const [a, hz] of [[A.stA, STA], [A.stB, STB], [A.stC, STC]]) {
        const tti = tOf(hz); if (tti < 1.25 && tti > 0.9 && hz.line) once(hz.id, () => say(a, hz.role, hz.line, 1.5, true)); if (hz === STB && tti < 1.25 && tti > 0.9) once(hz.id, () => say(a, 'cook', RUN.lines.stB, 1.4, true));
        if (a.st.pose(tti, time, dt, lookRat, smooth((tti < 4 ? 1 : 0)))) { sfx('thunk', 1.2); dir.shake(0.22); game.fx.dust(a.st.T.x, 0, a.st.T.z, 5, 3, 0.6); }
      }
      const a = A.wDrop; tray2.visible = true; a.act.update(dt, PL.went ? { look: lookRat } : {});
      // (v36) THE TABLE GOES OVER, every run: she jumps up from it in a panic and takes it with her. On the clock of the crockery
      // that comes off it (the plates' threat): up at 2.0 s, over from 1.7 to 1.0 (he is just past the first man who stamps: nothing between the lens and the table), its plates in the air from 0.95
      if (c === uproar) { const tp = tOf(PL);
        if (tp <= 2.0 && tp > 0.3 && !F.jump) { F.jump = true; if (A.sit1.act.seated) A.sit1.act.standUp(); A.sit1.act.startle(); say(A.sit1, 'womanC', 'AIUTO!', 1.2, true); }
        if (tp <= 1.7 && tp > 0.3 && TIP.t < 0) { TIP.t = 0; sfx('tableCrash', 1.3); dir.shake(0.3); A.sit2.act.startle(); } }
      A.runL.act.update(dt, {});
      if (TIP.t >= 0) {      // the table goes over, away from him; what was on it slides off and breaks
        TIP.t += dt; const th = 1.52 * (ease.inQuad(clamp(TIP.t / 0.7)) - 0.06 * Math.sin(clamp((TIP.t - 0.7) / 0.5) * PI));
        tipG.quaternion.setFromAxisAngle(TIP.axis, th);
        tableItems.forEach((m, i) => {
          if (m.userData.broke) return; const sl = Math.max(0, th - 0.15 - i * 0.03) ** 2 * 26; m.position.copy(m.userData.loc); m.position.x += TIP.dir.x * sl; m.position.z += TIP.dir.z * sl;
          if (th > 0.85 + i * 0.07) { m.userData.broke = true; m.visible = false; m.getWorldPosition(_v); smash(i < 2 ? 'plate' : 'glass', _v.setY(0.3)); }
        });
        if (TIP.t > 0.45 && !F.sitUp) { F.sitUp = true; for (const s of [A.sit1, A.sit2]) if (s.act.seated) s.act.standUp(); }
      }
    }
  };

  const overhead = ['foliage', 'street'].map((k) => SET.meshes?.[k]).filter(Boolean); { const sp = SET.root.getObjectByName('d2streetPeople'); if (sp) overhead.push(sp); }
  const reset = () => { leaveHall(); stage(); for (const h of hazards) h.reset(-999, game); };
  plan(); stage();
  if (typeof window !== 'undefined') window.__dn = { THREE, F, SET, A, hazards, RUN, PATH, HALL, TIP, R1, tableM, marks: { S_OUT, S_F1, S_T0, S_T1, S_END }, clips };
  return { clips, hazards, update, reset, reroll, owns: (c) => clips.includes(c), set: SET };
}
