// ACT 2 - "La Sala": out of the swing doors and through the dining room. Under the table cloths, between the diners' shoes,
// past a waiter's trolley, a stomping heel, a toddler who wants a new pet, a tray of plates - to the front door.
import * as THREE from 'three';
import { RunClip, CineClip } from './game.js';
import { Path } from './path.js';
import { Hazard, Obstacle } from './hazards.js';
import { CartHazard } from './hazards2.js';
import { StompHazard, PlateHazard, GrabHazard } from './level2haz.js';
import { buildDining, sitPose, DR, TABLE_H } from '../world/dining.js';
import { Human, HP } from '../world/human.js';
import { lookAt } from './actors.js';
import { Builder, G, VPBR } from '../engine/pbr.js';
import * as PR from '../world/props.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, smoother, ease, damp } from '../engine/util.js';

const PI = Math.PI, H = PI / 2;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _f = {};
const meshOf = (fn) => { const b = new Builder(); fn(b); const m = b.mesh(VPBR); m.castShadow = true; return m; };

export function extendLevel(game, ctx) {
  const { clips, V, chasers } = ctx;
  const scene = game.scene, pk = game.pickups, dir = game.director, mouse = game.mouse, SPEED = 13.5;
  const FIRST = clips.length;

  // ------------------------------------------------------------------ the route: three legs with two gentle jogs
  const P4 = new Path([{ x: 62, z: 138 }, { x: 62, z: 204, r: 14 }, { x: 54, z: 236, r: 14 }, { x: 54, z: 334, r: 14 }, { x: 68, z: 368, r: 14 }, { x: 68, z: DR.z1 }]);
  const S = (x, z) => P4.nearest(x, z);
  const at = (s, lat = 0, out = new THREE.Vector3()) => { const f = P4.at(s, _f); return out.set(f.x + f.rx * lat, 0, f.z + f.rz * lat); };
  const sT1 = S(62, 186), sCART = 77, sT2 = S(54, 244), sSTOMP = S(54, 262), sBAR = S(54, 283.4), SA = S(54, 306), sSTOPB = SA + 4;
  const sG1 = S(54, 331), sG2 = S(63, 356), sSWING = S(68, 366), sT5 = S(68, 398), sPL = S(68, 420), sUMB = S(68, 438), sCART2 = S(68, 458), END4 = S(68, 471);

  // ------------------------------------------------------------------ the room
  const plan = {
    keepClear: (x, z, r) => { const s = P4.nearest(x, z), f = P4.at(s, _f); return Math.hypot(f.x - x, f.z - z) > r + 4 && !(z < 156 && Math.abs(x - 62) < 22) && !(z > 468 && Math.abs(x - 68) < 26); },
    tables: [
      { kind: 'round', x: 56, z: 160, R: 8, seats: [{ a: -H, diner: true }, { a: PI + 0.6, diner: true }, { a: -0.6 }] },
      { kind: 'round', x: 62, z: 186, R: 8, seats: [{ a: H, out: 3.3, diner: true }, { a: -H, out: 3.3, diner: true }] },
      { kind: 'round', x: 55.75, z: 244, R: 8, seats: [{ a: H, out: 3.5, diner: true }, { a: -H, out: 3.6, diner: true }] },
      { kind: 'rect', x: 54, z: 262, w: 13, d: 13, seats: [{ x: 63.4, z: 262, ry: -H, diner: { body: 'cookSlim', palette: { jacket: 0xa3162a, trim: 0xa3162a, apron: 0xa3162a, trousers: 0xd9a58a, hair: 0x5a2410, shoe: 0xa3162a }, skin: 0xf2c9b0, scale: 0.92 } }, { x: 43.6, z: 262, ry: H, diner: { body: 'waiter', palette: { jacket: 0x1c2230, trim: 0xf4f1ea, apron: 0x1c2230, trousers: 0x1c2230, hair: 0x15100d } } }] },
      { kind: 'rect', x: 54, z: 305, w: 13, d: 44, seats: [
        { x: 64.6, z: 291, ry: -H, diner: true }, { x: 64.6, z: 302, ry: -H }, { x: 64.6, z: 313, ry: -H, diner: true },
        { x: 43.4, z: 291, ry: H, diner: true }, { x: 42.4, z: 303, ry: H, skew: 0.5 }, { x: 43.4, z: 314, ry: H, diner: true }] },
      { kind: 'round', x: 66.25, z: 398, R: 8, seats: [{ a: H, out: 3.5, diner: true }, { a: -H, out: 3.5, diner: true }] },
      { kind: 'round', x: 50, z: 440, R: 7.4, seats: [{ a: 0, diner: true }, { a: PI }, { a: -H }] },
    ],
  };
  const room = buildDining(game, plan);
  const her = plan.tables[3].seats[0].h, him = plan.tables[3].seats[1].h;
  her.seat.k = 2.05; her.seat.headY = 0; him.seat.headY = 0; her.seat.talk = 0.8;
  const herX = her.root.position.x;
  room.fold();
  const people = room.diners.slice();

  // props that belong to the route
  { const b = new Builder(), p = at(sT2 + 0.6, 0);
    // a handbag parked under the table, right in the middle lane
    b.add(G.rbox(1.9, 1.7, 1.0, 0.3, 2), { pos: [p.x, 0.86, p.z], rot: [0, 0.3, 0], color: 0x7a1f24, color2: 0x9a2b25, rough: 0.5 });
    b.add(G.torus(0.62, 0.09, 6, 14, PI), { pos: [p.x, 1.7, p.z], rot: [0, 0.3, 0], color: 0xc9a14a, rough: 0.3, metal: 1 });
    b.add(G.box(0.5, 0.3, 0.2), { pos: [p.x + 0.5, 1.25, p.z + 0.2], rot: [0, 0.3, 0], color: 0xc9a14a, rough: 0.3, metal: 1 });
    scene.add(b.mesh(VPBR)); }
  const barMesh = meshOf((b) => { const p = at(sBAR, 0); b.add(G.rbox(12.4, 1.1, 0.9, 0.25, 1), { pos: [p.x, 1.95, p.z], color: 0x4a2c1a, color2: 0x6a4126, rough: 0.5 }); for (const s of [-1, 1]) b.add(G.box(1.2, 5.2, 1.2), { pos: [p.x + s * 5.9, 2.6, p.z], color: 0x4a2c1a, rough: 0.5 }); });
  const umbMesh = meshOf((b) => { const p = at(sUMB, 0); b.push([p.x, 0.45, p.z], [0, 0.12, 0]); b.add(G.cyl(0.42, 0.2, 8.6, 10), { rot: [0, 0, H], color: 0x16161a, rough: 0.6 }); b.add(G.cyl(0.07, 0.07, 10.6, 6), { rot: [0, 0, H], color: 0xb9bdc1, rough: 0.3, metal: 1 }); b.add(G.torus(0.55, 0.16, 6, 12, PI), { pos: [5.2, 0, 0.55], rot: [H, 0, H], color: 0x6a4126, rough: 0.4 }); b.pop(); });

  // ------------------------------------------------------------------ cast
  const waiter = game.cast.waiterA(), trayMan = game.cast.waiterA(), chef = game.cast.chef();
  for (const h of [waiter, trayMan, chef]) { scene.add(h.root); h.root.visible = false; }
  const tray = meshOf((b) => { b.add(G.cyl(3.1, 3.1, 0.18, 22), { color: 0xc3c9cd, rough: 0.25, metal: 1 }); b.add(G.torus(3.1, 0.14, 6, 22), { rot: [H, 0, 0], color: 0xaeb5ba, rough: 0.25, metal: 1 }); });
  scene.add(tray); tray.visible = false;
  const TRAY = at(sPL - 1, -8.2); trayMan.root.position.copy(TRAY); trayMan.root.rotation.y = P4.at(sPL, _f).heading + PI + 0.9;
  // the toddler: a small body with a big head, in a sky-blue romper
  const tod = new Human(game.app.models, { body: 'cookSlim', head: 'waiter', scale: 0.4, skin: 0xf8d8c2, iris: 0x3d6f8f, buttons: null, palette: { jacket: 0x9cc3ea, trim: 0xf4f1ea, apron: 0x9cc3ea, trousers: 0x9cc3ea, hair: 0xd8b060, shoe: 0xf4f1ea } });
  scene.add(tod.root); tod.root.visible = false; tod.setLod(true);
  // none of the sculpted heads is a child's: fold the adult head away and give him his own round, big-eyed one
  const babyHead = new THREE.Group(); babyHead.position.copy(tod.B.head.position); tod.B.head.scale.setScalar(0.001); tod.B.head.parent.add(babyHead);
  babyHead.add(meshOf((b) => {
    const SK = 0xf8d8c2, RO = 0xf3b9a6, HA = 0xd8b060;
    b.add(G.sphere(3.9, 28, 20), { pos: [0, 3.0, 0.2], scale: [1, 0.98, 1], color: SK, rough: 0.55 });
    for (const s of [-1, 1]) {
      b.add(G.sphere(1.25, 14, 10), { pos: [s * 2.05, 1.6, 2.2], scale: [1, 0.85, 0.75], color: 0xf6cdb8, rough: 0.55 });
      b.add(G.sphere(0.9, 12, 8), { pos: [s * 3.85, 2.7, 0.1], scale: [0.5, 1, 0.8], color: SK, rough: 0.55 });
      b.add(G.sphere(1.0, 16, 12), { pos: [s * 1.5, 3.35, 3.2], scale: [1, 1.12, 0.6], color: 0xffffff, rough: 0.15 });
      b.add(G.sphere(0.6, 14, 10), { pos: [s * 1.45, 3.3, 3.62], scale: [1, 1.1, 0.5], color: 0x3f7fb0, rough: 0.2 });
      b.add(G.sphere(0.33, 10, 8), { pos: [s * 1.45, 3.3, 3.8], scale: [1, 1.1, 0.5], color: 0x0a0a0c, rough: 0.1 });
      b.add(G.sphere(0.12, 6, 5), { pos: [s * 1.45 + 0.2, 3.58, 3.95], color: 0xffffff, rough: 0.1, emit: 2 });
      b.add(G.capsule(0.14, 1.0, 6, 3), { pos: [s * 1.5, 4.75, 3.25], rot: [0, 0, H + s * 0.22], color: 0xb89048, rough: 0.7 });
    }
    b.add(G.sphere(0.52, 10, 8), { pos: [0, 2.3, 3.95], color: RO, rough: 0.5 });
    b.add(G.sphere(0.9, 14, 10), { pos: [0, 1.1, 3.5], scale: [1.25, 0.8, 0.45], color: 0x6a1820, rough: 0.5 });
    b.add(G.sphere(0.5, 10, 8), { pos: [0, 0.82, 3.6], scale: [1.2, 0.5, 0.45], color: 0xe8848a, rough: 0.4 });
    for (const s of [-1, 1]) b.add(G.box(0.34, 0.3, 0.12), { pos: [s * 0.2, 1.58, 3.84], color: 0xffffff, rough: 0.2 });
    b.add(G.hemi(4.08, 24, 8), { pos: [0, 3.25, -0.05], rot: [-0.32, 0, 0], color: HA, rough: 0.6 });
    for (let i = 0; i < 5; i++) b.add(G.sphere(0.8, 8, 6), { pos: [-1.6 + i * 0.8, 6.55 - Math.abs(i - 2) * 0.25, 2.3], scale: [1, 0.7, 1.2], color: HA, rough: 0.6 });
    b.add(G.torus(0.5, 0.2, 6, 10), { pos: [0.4, 7.3, 0.6], rot: [0.5, 0, 0.3], color: HA, rough: 0.6 });
  }));
  const TOD0 = V(50.6, 0, 304.6), todS = { mode: 'sit', s: 0, lat: 0, ph: 0, k: 0, look: 0, joy: 0 };
  const THIGH = Math.abs(tod.B.kneeL.position.y), SHIN = Math.abs(tod.B.ankleL.position.y);
  function todPose(t, dt) {
    const p = tod.pose, sc = tod.opt.scale, crawl = todS.k;
    HP.stand(p, t, 0);
    // sitting on the floor with his legs out  <->  on hands and knees
    p.y = lerp(1.7 / sc, THIGH + 0.4, crawl) - tod.HIP; p.lean = lerp(-0.08, 1.3, crawl); p.bend = lerp(0.25, -0.1, crawl);
    const sw = Math.sin(todS.ph), cw = Math.cos(todS.ph);
    p.lLp = lerp(1.5, 1.3 + 0.38 * sw, crawl); p.lRp = lerp(1.45, 1.3 - 0.38 * sw, crawl); p.lLk = lerp(0.25, 1.55, crawl); p.lRk = lerp(0.3, 1.55, crawl); p.lLs = lerp(0.35, 0.12, crawl); p.lRs = lerp(0.35, 0.12, crawl); p.lLa = -0.5 * crawl; p.lRa = -0.5 * crawl;
    p.aLp = lerp(0.55 + 0.25 * Math.sin(t * 5), 1.45 - 0.4 * sw, crawl); p.aRp = lerp(0.6 + 0.25 * Math.sin(t * 5 + 2), 1.45 + 0.4 * sw, crawl); p.aLe = lerp(1.1, 0.12 + 0.3 * Math.max(0, cw), crawl); p.aRe = lerp(1.2, 0.12 + 0.3 * Math.max(0, -cw), crawl); p.aLa = 0.2; p.aRa = 0.2;
    p.headP = lerp(0.1, -0.95, crawl); p.tilt = 0.06 * sw * crawl; p.twist = 0.12 * cw * crawl;
    p.eye = 1.05 + 0.4 * todS.joy; p.brow = -0.35 - 0.5 * todS.joy; p.mouth = 0.1 + 0.75 * todS.joy + 0.1 * Math.sin(t * 9) * todS.joy;
    if (todS.look > 0) { lookAt(tod, mouse.root.position, todS.look * (1 - crawl)); }
  }

  // ------------------------------------------------------------------ helpers
  const line = (run, s0, s1, lane, y = 0.95) => { for (let s = s0; s <= s1; s += 2.4) pk.add(run, s, lane, y); };
  const arc = (run, s, lane, len = 6.5, h = 2.4) => { for (let i = 0; i < 5; i++) pk.add(run, s - len / 2 + (i / 4) * len, lane, 0.95 + Math.sin((i / 4) * PI) * h); };
  const post = (sHit, lanes) => new Hazard({ type: 'tleg', sHit, lanes, kind: 'lane', aim: 'fixed', tele: 0.92, zone: [0.75, 0.75], fail: 'bonk', markerSize: [1.7, 1.7], lead: 40 });

  // =================================================================== THE REVEAL (cine): he lands, skids in under a table - and sees the room
  const LAND = P4.at(13, {}), STOP = P4.at(20, {});
  const reveal = new CineClip(game, {
    name: 'sala', dur: 3.1, bars: true, dof: 0.7,
    onEnter(g) {
      for (const c of chasers) { c.h.root.visible = false; c.pan.visible = false; }
      g.audio?.scene('dining'); g.audio?.sfx('murmur'); g.player.reset(0); mouse.override = null; mouse.setState('air', 0.05);
      this.landed = this.cutB = this.gasp = false; this.y0 = mouse.root.position.y; this.z0 = Math.max(138, mouse.root.position.z); dir.cut();
    },
    onUpdate(g, c, t) {
      const mp = mouse.root.position;
      if (t < 0.3) { const u = t / 0.3; mp.set(62, lerp(this.y0, 0, u * u), lerp(this.z0, LAND.z, u)); g.mparams.u = 0.6 + 0.4 * u; g.mparams.vy = -u; mouse.root.rotation.set(0, 0, 0); g.groundY = 0; }
      else {
        if (!this.landed) { this.landed = true; mouse.land(1.3); mouse.setState('slide', 0.06); g.fx.dust(LAND.x, 0, LAND.z, 8, 4); g.fx.ring(LAND.x, 0, LAND.z, 3); g.audio?.sfx('land', 1.2); g.audio?.sfx('skid'); }
        const u = ease.outCubic(clamp((t - 0.3) / 0.8)); mp.set(62, 0, lerp(LAND.z, STOP.z, u)); g.mparams.u = 0.3;
        if (t < 1.0 && Math.random() < 0.6) g.fx.dust(mp.x, 0, mp.z - 0.5, 1, 2.5, 0.6);
        if (t > 1.0) mouse.setState(t > 2.85 ? 'run' : 'freeze', 0.12);
      }
      if (t < 1.3) { const k = ease.outCubic(clamp(t / 1.0)); dir.free(64.6 - 0.5 * k, 1.15, STOP.z + 6.2, 62, 1.9 - 0.5 * k, lerp(150, STOP.z, k), 42); }      // low, in front of him: the doors still swinging behind
      else {
        // what he sees: a slow glide out from under the cloth into a forest of legs, candle light and tall windows
        if (!this.cutB) { this.cutB = true; dir.cut(); g.audio?.sfx('gulp'); }
        const k = smoother((t - 1.3) / 1.8);
        dir.free(lerp(62.8, 66.8, k), lerp(1.5, 4.8, k), lerp(STOP.z - 3.2, STOP.z + 9.5, k), lerp(70, 93, k), lerp(3.2, 11.5, k), 236, 50 - 4 * k);
        g.focusAt(76, 8, 190);
      }
    },
    onExit(g) { dir.blend(0.75); mouse.setState('run', 0.08); },
  });
  clips.push(reveal);

  // =================================================================== RUN A: under the tables
  const LOW = { dist: 6.2, height: 2.5, ahead: 6, lookY: 2.7 };
  const runA = new RunClip(game, {
    name: 'tables', path: P4, speed: SPEED, s0: 20, s1: SA,
    camKeys: [{ s: 20, ...LOW }, { s: sCART - 14, ...LOW }, { s: sCART - 2, dist: 6.6, height: 2.9, ahead: 6.5, lookY: 3.4, fovH: 43 }, { s: sT2 - 12, ...LOW }, { s: sSTOMP - 10, dist: 6.0, height: 2.3, ahead: 6, lookY: 3.0, side: -0.5, yaw: -0.08 }, { s: sSTOMP + 6, ...LOW }, { s: sBAR + 4, dist: 5.6, height: 2.1, ahead: 6, lookY: 2.0, fovH: 44 }, { s: SA, dist: 5.6, height: 2.1, ahead: 6, lookY: 2.0, fovH: 44 }],
    onEnter(g) { todS.mode = 'sit'; todS.k = 0; todS.joy = 0; todS.look = 0; tod.root.position.copy(TOD0); tod.root.rotation.y = 1.15; tod.ikOff(1); tod.ikOff(-1); },
  });
  const cartA = new CartHazard(game, { sHit: sCART, variant: 'A', vCart: 9, type: 'trolley' });
  const stomp = new StompHazard(game, { sHit: sSTOMP, side: -1 });
  runA.hazards.push(post(sT1, [0]), cartA, post(sT2, [-1, 0]), stomp, new Obstacle(game, { sHit: sBAR, kind: 'high', mesh: barMesh, type: 'bar' }));
  runA.events.push({ s: sT2 - 12, fn: (g, c) => g.setCheckpoint(c, sT2 - 12) });
  runA.events.push({ s: sCART - 24, fn: (g) => { const hp = waiter.headPos(_a); g.say('PERMESSO!', hp.x, hp.y + 2, hp.z, { life: 1.1, size: 0.8 }); g.audio?.voice('waiter', 'PERMESSO!'); } });
  runA.events.push({ s: sSTOMP - 4, fn: (g) => { const hp = her.headPos(_a); g.say('CHE COS\'È?!', hp.x, hp.y + 1, hp.z, { life: 1.0, size: 0.75 }); g.audio?.sfx('gasp'); } });
  line(runA, 26, sT1 - 8, 0); line(runA, sT1 + 4, sCART - 12, 1); line(runA, sCART + 10, sT2 - 9, 0); line(runA, sT2 - 4, sT2 + 4, 1); line(runA, sT2 + 7, sSTOMP - 6, 0); line(runA, sSTOMP + 6, sBAR - 5, -1); line(runA, sBAR - 1.5, sBAR + 2.5, 0, 0.6); line(runA, sBAR + 6, SA - 2, 0);
  pk.add(runA, sT1, 1, 1.4, true);
  clips.push(runA);

  // =================================================================== THE TODDLER (cine): eye to eye under the cloth
  const MSTOP = at(sSTOPB, 0, V(0, 0, 0));
  const eyes = new CineClip(game, {
    name: 'bimbo', dur: 3.15, bars: true,
    onEnter(g) { this.f0 = P4.at(SA, {}); g.player.reset(0); mouse.setState('slide', 0.08); this.c1 = this.c2 = this.c3 = false; dir.blend(0.25); g.audio?.sfx('skid'); g.audio?.duck?.(0.8); todS.mode = 'sit'; todS.k = 0; tod.root.position.copy(TOD0); tod.root.rotation.y = 1.15; },
    onUpdate(g, c, t, dt) {
      const mp = mouse.root.position, f0 = this.f0, hp = babyHead.getWorldPosition(_a);
      if (t < 0.5) {
        const u = ease.outCubic(t / 0.5); mp.set(lerp(f0.x, MSTOP.x, u), 0, lerp(f0.z, MSTOP.z, u)); mouse.root.rotation.y = f0.heading; g.mparams.u = 0.3;
        if (Math.random() < 0.6) g.fx.dust(mp.x, 0, mp.z - 0.5, 1, 2.5, 0.6);
        if (t > 0.38) mouse.setState('freeze', 0.1);
        dir.free(55.3, 1.15, MSTOP.z + 5.6, 54, 1.4, MSTOP.z - 1, 42);
      } else if (t < 1.6) {       // someone is already down here
        if (!this.c1) { this.c1 = true; dir.cut(); }
        const k = (t - 0.5) / 1.1; todS.look = smooth((t - 0.75) / 0.35); todS.joy = smooth((t - 1.05) / 0.4);
        dir.free(55.0 - 0.3 * k, 1.6, MSTOP.z + 1.6, hp.x, hp.y + 0.9, hp.z, 40 - 5 * k); g.focusAt(hp.x, hp.y + 1.1, hp.z);
      } else if (t < 2.2) {       // one very small mouse
        if (!this.c2) { this.c2 = true; dir.cut(); mouse.root.rotation.y = Math.atan2(TOD0.x - MSTOP.x, TOD0.z - MSTOP.z); g.audio?.sfx('gulp'); }
        const k = (t - 1.6) / 0.6; dir.free(MSTOP.x - 2.2 - 0.2 * k, 1.45, MSTOP.z - 3.4, MSTOP.x, 1.25, MSTOP.z, 22 - k);
      } else {                    // TOPOLINO!
        if (!this.c3) { this.c3 = true; dir.cut(); todS.mode = 'lunge'; g.ui.bubble('TOPOLINO!', 0.36, 0.3, { life: 0.9, size: 1.0, kind: 'shout big' }); g.audio?.voice('handB', 'TOPOLINO!', 1.6); mouse.setState('run', 0.08); }
        const u = clamp((t - 2.2) / 0.8); mouse.root.rotation.y = lerp(mouse.root.rotation.y, f0.heading, 0.25); g.mparams.runRate = 26;
        dir.free(56.9 - 0.4 * u, 1.3 + 0.3 * u, MSTOP.z + 6.4, 52.6, 2.5, MSTOP.z - 2.4, 50);
      }
    },
    onExit(g) { dir.blend(0.4); },
  });
  clips.push(eyes);

  // =================================================================== RUN B: the toddler behind him, then plates, an umbrella, the last trolley
  const BACK = { dist: 6.8, height: 1.9, ahead: 5, lookY: 3.0, yaw: PI, fovH: 56, follow: 0.5, vmax: 88 }, FWD = { dist: 6.3, height: 2.7, ahead: 6, lookY: 2.7 };
  const runB = new RunClip(game, {
    name: 'sala2', path: P4, speed: SPEED, s0: sSTOPB, s1: END4,
    camKeys: [{ s: sSTOPB, ...BACK }, { s: sG2 + 3, ...BACK }, { s: sSWING + 11, ...FWD, dist: 7.2, height: 3.4 }, { s: sT5 - 8, ...FWD }, { s: END4 - 20, ...FWD }, { s: END4, dist: 6.6, height: 2.5, ahead: 7, lookY: 4.4, fovH: 44 }],
    onEnter(g) {
      todS.mode = this.s < sG2 + 4 ? 'crawl' : 'stop'; todS.s = this.s - 5.2; todS.lat = 2.2; todS.joy = 1; todS.k = todS.mode === 'crawl' ? 1 : 0; todS.said = false;
      if (todS.mode === 'stop') { at(sG2 - 1, 0, tod.root.position); }
      mouse.override = this.s < sG2 ? (p) => { p.eye = 1.4; p.brow = -0.5; p.mouth = 0.7; p.lookY = 0.3; p.headP -= 0.1; } : null;
      setDoor(0);
    },
  });
  const grabs = [new GrabHazard(game, { sHit: sG1 }), new GrabHazard(game, { sHit: sG2, lockAt: 0.9, tele: 0.9 })];
  const plates = new PlateHazard(game, { sHit: sPL, source: (o) => o.copy(tray.position) });
  const cartB = new CartHazard(game, { sHit: sCART2, variant: 'A', vCart: 10, type: 'trolley', lead: 70 });
  runB.hazards.push(...grabs, post(sT5, [1]), plates, new Obstacle(game, { sHit: sUMB, kind: 'low', mesh: umbMesh, type: 'umbrella', h: 0.95 }), cartB);
  runB.events.push({ s: sG2 + 2, fn: () => { mouse.override = null; } });
  runB.events.push({ s: sSWING + 4, fn: (g, c) => g.setCheckpoint(c, sSWING + 4) });
  runB.events.push({ s: sPL - 16, fn: (g) => { const hp = trayMan.headPos(_a); g.say('MAMMA MIA!', hp.x, hp.y + 2, hp.z, { life: 1.1, size: 0.85 }); g.audio?.voice('waiter', 'MAMMA MIA!', 1.2); } });
  line(runB, sSTOPB + 5, sG1 - 5, 0); line(runB, sG1 + 5, sG2 - 5, -1); line(runB, sG2 + 6, sT5 - 9, 0); line(runB, sT5 + 5, sPL - 7, -1); line(runB, sPL + 6, sUMB - 5, 0); arc(runB, sUMB, 0); line(runB, sUMB + 5, sCART2 - 8, 1); line(runB, sCART2 + 9, END4 - 1, 0);
  pk.add(runB, sT5, -1, 1.4, true);
  clips.push(runB);

  // =================================================================== THE FRONT DOOR (cine): so close...
  const setDoor = (a) => { room.door.rotation.y = a; };
  const MAT = V(DR.doorX, 0, DR.z1 - 10.5);
  const finale = new CineClip(game, {
    name: 'porta', dur: 4.05, bars: true, dof: 0.75,
    onEnter(g) {
      this.f0 = P4.at(END4, {}); g.player.reset(0); mouse.override = null; mouse.setState('slide', 0.08); this.c1 = this.c2 = this.bell = this.out = false; dir.blend(0.3); g.audio?.sfx('skid'); setDoor(0);
      chef.root.visible = true; chef.root.position.set(59, 0, DR.z1 - 78); chef.root.rotation.y = 0.05; this.ph = 0;
    },
    onUpdate(g, c, t, dt) {
      const mp = mouse.root.position, f0 = this.f0;
      // the chef has come all the way through the room after him
      this.ph += dt * 10.5; const cp = chef.pose; HP.stand(cp, t); HP.run(cp, this.ph, 0.95); HP.shout(cp, t, 1); cp.aRp = 2.6; cp.aRe = 0.5; chef.apply(dt);
      chef.root.position.z = Math.min(chef.root.position.z + 15 * dt, DR.z1 - 30);
      if (t < 0.9) {            // the door. Shut.
        const u = ease.outCubic(clamp(t / 0.6)); mp.set(lerp(f0.x, MAT.x, u), 0, lerp(f0.z, MAT.z, u)); mouse.root.rotation.set(0, 0, 0); g.mparams.u = 0.3;
        if (t < 0.6 && Math.random() < 0.6) g.fx.dust(mp.x, 0, mp.z - 0.5, 1, 2.5, 0.6);
        if (t > 0.5) mouse.setState('freeze', 0.1);
        const k = smooth(t / 0.9); dir.free(MAT.x + 3.4, 1.5 + 0.3 * k, MAT.z - 7.5 + 1.2 * k, DR.doorX - 0.6, lerp(6, 13, k), DR.z1, 44); g.focusAt(DR.doorX, 12, DR.z1);
      } else if (t < 2.3) {     // ...and what is coming behind him
        if (!this.c1) { this.c1 = true; dir.cut(); mouse.root.rotation.y = PI - 0.5; const hp = chef.headPos(_a); g.ui.bubble('TOPO!!!', 0.5, 0.2, { life: 1.2, size: 1.15, kind: 'shout big' }); g.audio?.voice('chef', 'TOPO!!!', 1.4); g.audio?.sfx('gasp'); dir.shake(0.4); }
        const k = (t - 0.9) / 1.4; dir.free(MAT.x - 1.6 + 0.3 * k, 1.25, MAT.z + 4.6, MAT.x + 1.2, 3.4 + 2.4 * k, MAT.z - 12, 40 - 4 * k);
        if (k > 0.45) g.focusAt(chef.root.position.x, 18, chef.root.position.z);
      } else {                  // the bell over the door
        if (!this.c2) { this.c2 = true; dir.cut(); g.audio?.sfx('bell'); g.audio?.sfx('door'); mouse.root.rotation.y = 0; mouse.setState('hero', 0.1); g.audio?.scene('finale'); }
        const u = clamp((t - 2.3) / 0.7); setDoor(-ease.outBack(u) * 1.75);
        const v = clamp((t - 2.75) / 1.55);
        if (v > 0) { g.slowTarget = v > 0.5 ? 0.22 : 1; mp.set(MAT.x - 1.0 * v, 0.3 + 2.8 * Math.sin(clamp(v * 1.15) * PI * 0.8), lerp(MAT.z, DR.z1 + 9, v)); if (!this.out) { this.out = true; g.audio?.sfx('jump'); g.flash = 0.5; } }
        dir.free(MAT.x + 2.6 - 0.8 * v, 1.2 + 0.5 * v, MAT.z - 6.0 + 2.2 * v, DR.doorX - 0.4, 4.6 + 1.2 * v, DR.z1 + 4, 44 - 4 * v); g.focusAt(mp.x, mp.y + 1, mp.z);
      }
    },
    onExit(g) { g.slowTarget = 0.2; g.ui.toast?.('CONTINUA…', ''); },
  });
  clips.push(finale);

  // ------------------------------------------------------------------ per frame
  let time = 0, folded = false, shown = false, wph = 0;
  const legIK = (h, d, yAnk) => {
    // two-bone leg in her own sagittal plane: put the left ankle d ahead of the hip, yAnk above the floor
    const sc = h.opt.scale, p = h.pose, a = Math.abs(h.B.kneeL.position.y), b = Math.abs(h.B.ankleL.position.y);
    const dx = d / sc, dy = Math.max(0.6, h.HIP + p.y - 0.6 - yAnk / sc); let D = Math.min(Math.hypot(dx, dy), (a + b) * 0.995);
    const phi = Math.atan2(dx, dy), al = Math.acos(clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1)), K = Math.acos(clamp((a * a + b * b - D * D) / (2 * a * b), -1, 1));
    p.lLp = phi + al; p.lLk = PI - K; p.lLa = p.lLk - p.lLp - 0.15; p.lLs = 0.02;
  };
  const update = (g, dt) => {
    const c = g.clip, ci = g.ci, mz = mouse.root.position.z;
    if (!folded) { room.fold(); folded = true; }
    const on = (g.state !== 'title') && (ci >= FIRST - 1 || mz > 118);
    if (ci < FIRST && !chasers[0].h.root.visible) for (const k of chasers) k.h.root.visible = true;
    if (on !== shown) { shown = on; for (const h of people) h.root.visible = on; tod.root.visible = on; trayMan.root.visible = on; tray.visible = on; if (!on) { waiter.root.visible = false; chef.root.visible = false; } }
    if (!on) return;
    time += dt; const t = time;
    if (c !== finale) chef.root.visible = false;
    // diners: only the ones in frame are animated
    { const cam = g.app.camera, cx = cam.position.x, cz = cam.position.z, fw = cam.getWorldDirection(_c), fx = fw.x, fz = fw.z;
      for (const h of people) {
        const hp = h.root.position, dx = hp.x - cx, dz = hp.z - cz, d = Math.hypot(dx, dz), vis = d < 150 && (d < 26 || dx * fx + dz * fz > d * 0.2);
        h.skin.visible = vis; if (!vis) continue;
        h.setLod(!(h === her && d < 40)); h.setShadows(d < 26);
        if (h === her || d > 80) continue;
        sitPose(h, t); if (h === him) lookAt(h, her.headPos(_a), 0.5); h.apply(dt);
      } }
    // her: the heel
    { sitPose(her, t); const hz = stomp, f = P4.at(sSTOMP, _f);
      const act = c === runA && hz.active, lat = act ? hz.lat : hz.restLat, lift = act ? hz.lift : 0;
      const footX = f.x + f.rx * lat, d0 = herX - footX, scoot = clamp(d0 - 8.6, 0, 3.4);
      her.root.position.x = herX - scoot;
      if (act && (hz.lift > 0.01 || lat !== hz.restLat)) { legIK(her, d0 - scoot, 1.5 + lift * 4.6); her.pose.bend += 0.12 * lift; her.pose.brow = -0.8; her.pose.eye = 1.3; her.pose.mouth = 0.6; lookAt(her, mouse.root.position, 0.7); her.pose.aLp = 1.6; her.pose.aRp = 1.7; her.pose.aLe = 1.9; her.pose.aRe = 1.8; }
      else lookAt(her, him.headPos(_a), 0.4);
      her.apply(dt); }
    // the waiter and his trolley
    { const cart = c === runA ? cartA : (c === runB ? cartB : null), w = waiter;
      if (cart && cart.g.visible) {
        const cg = cart.g; if (g.state === 'play') cg.rotation.y += PI; cg.updateMatrixWorld(true);                 // handle towards the man pushing it
        const ry = cg.rotation.y + PI, fx = Math.sin(ry), fz = Math.cos(ry);
        w.root.visible = true; w.root.position.set(cg.position.x - fx * 9.3, 0, cg.position.z - fz * 9.3); w.root.rotation.y = ry;
        wph += dt * (cart.crashed ? 0 : 5.4); const p = w.pose; HP.stand(p, t); HP.walk(p, wph, 0.95, 0); p.bend = 0.2; p.lean = 0.12; p.gripL = 1; p.gripR = 1;
        const tti = (cart.sHit - c.s) / SPEED; const sc = smooth((1.6 - tti) / 0.6) * (tti > -0.4 ? 1 : 0);
        p.brow = -0.7 * sc; p.eye = 1 + 0.35 * sc; p.mouth = 0.1 + 0.6 * sc; if (sc > 0) lookAt(w, mouse.root.position, sc * 0.8);
        w.apply(dt);
        w.reach(1, cg.localToWorld(_a.set(-1.8, 14.5, 6.0)), null); w.reach(-1, cg.localToWorld(_b.set(1.8, 14.5, 6.0)), null);
      } else if (w.root.visible) { w.root.visible = false; w.ikOff(1); w.ikOff(-1); }
    }
    // the waiter with the tray
    if (trayMan.skin.visible || c === runB) {
      const p = trayMan.pose, tti = c === runB ? (sPL - runB.s) / SPEED : 9, sc = c === runB ? smooth((1.5 - tti) / 0.5) : 0;
      HP.stand(p, t); p.aRp = 0.3 + 1.2 * sc; p.aRe = 1.55 - 0.7 * sc; p.aRa = 0.15; p.aLp = 0.1 + 1.6 * sc; p.aLe = 0.4 + 1.2 * sc; p.lean = -0.1 * sc; p.bend = -0.12 * sc; p.y = 0.5 * sc;
      p.brow = -0.9 * sc; p.eye = 1 + 0.4 * sc; p.mouth = 0.85 * sc; p.lLp = 0.35 * sc; p.lLk = 0.8 * sc;
      lookAt(trayMan, mouse.root.position, 0.3 + 0.6 * sc); trayMan.apply(dt);
      const hp = trayMan.handPos(-1, _a); tray.position.set(hp.x, hp.y + 0.5, hp.z); tray.rotation.set(0.5 * sc * (plates.impacted ? 1 : smooth((1.0 - tti) / 0.4)), 0, 0.2 * sc);
    }
    // the toddler
    { const m = todS;
      if (m.mode === 'lunge') m.k = damp(m.k, 1, 7, dt);
      else if (m.mode === 'crawl' && c === runB) {
        let lunge = 0, grab = null;
        for (const h of grabs) { const tti = (h.sHit - runB.s) / SPEED; if (tti < 0.75 && tti > -0.35) { lunge = tti > 0 ? smooth(1 - tti / 0.75) : 1 - smooth(-tti / 0.35); grab = h; m.tti = tti; } }
        m.k = damp(m.k, 1, 8, dt); m.s = damp(m.s, runB.s - (8.0 - 3.6 * lunge), 6, dt); m.ph += dt * 13;
        const tl = grab && grab.locked ? grab.lanes[0] * L.lane * 0.55 : 0; m.lat = damp(m.lat, tl, 5, dt);
        const f = P4.at(Math.max(0, m.s), _f); tod.root.position.set(f.x + f.rx * m.lat, 0, f.z + f.rz * m.lat); tod.root.rotation.y = f.heading;
        m.grab = grab; m.lunge = lunge;
        if (runB.s > sG2 + 4.5) { m.mode = 'stop'; }
      } else if (m.mode === 'stop') {
        m.k = damp(m.k, 0, 4, dt); m.look = 1; m.joy = damp(m.joy, 0.2, 2, dt);
        if (!m.said && c === runB) { m.said = true; const hp = tod.headPos(_a); g.say('TOPOLINO…', hp.x, hp.y + 1.5, hp.z, { life: 1.2, size: 0.7, kind: '' }); }
      }
      tod.setLod(c !== eyes); tod.setShadows(c === eyes || c === runB);
      {
        todPose(t, dt);
        tod.apply(dt); babyHead.rotation.copy(tod.B.head.rotation);
        if (m.mode === 'crawl' && m.grab && m.grab.locked && m.tti < 0.6 && m.tti > -0.3) {
          const side = m.grab.lanes[0] >= 0 ? -1 : 1, u = m.tti > 0 ? ease.inCubic(1 - m.tti / 0.6) : 1;
          const sh = tod.headPos(_b); _c.set(lerp(sh.x, m.grab.to.x, u), lerp(sh.y + 1.2, m.grab.to.y + 0.2, u * u), lerp(sh.z, m.grab.to.z, u));
          tod.reach(side, _c, null); tod.ikOff(-side);
        } else { tod.ikOff(1); tod.ikOff(-1); }
      }
    }
  };
  return { update, routes: { P4 } };
}
