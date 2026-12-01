// THE NEW FILM, act 1 (vertical slice): UNNOTICED -> THE SHOCK -> FIRST HUNT AND THROW-OFF.
// Built from zero on the engine (game.js clips, player, director, hazards). The old level stays behind ?oldgame=1.
//   1. UNNOTICED: the rat slips out behind the sacks in the north-west corner and runs the north aisle at the peak of service.
//      Nobody sees him. What threatens him is people working: a waiter pushing a trolley, a cook stepping back from the stove,
//      a crate left overhanging the table edge. Then crate -> stool -> table in one move, round the east end, to the cheese.
//   2. THE SHOCK: he grabs the wedge, the chef (back turned, barking orders) turns round. Face to face. Silence. "TOPO!!!"
//   3. THE HUNT: down the table with the cheese in his teeth; the chef overtakes him along the south aisle, stops, turns and
//      throws whatever is to hand; then the salad bowl sends him flying off the table, off a sack, onto the tiles.
import * as THREE from 'three';
import { RunClip, CineClip } from './game.js';
import { Path, hopProfile } from './path.js';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { HP } from '../world/human.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, damp, dampAngle, noise1 } from '../engine/util.js';
import { ThrowHazard } from './hazards.js';
import { Chef, lookAt } from './actors.js';
import { buildCrowd } from '../world/crowd.js';
import { StoveCook, HeelHazard, PushedCart, Porter, ShovedCrate } from './storycast.js';
const { C } = PR;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mesh = (fn) => { const b = new FacetBuilder(); fn(b); const m = b.mesh(VFACET); m.castShadow = true; m.receiveShadow = true; return m; };
const _v = V(0, 0, 0), _w = V(0, 0, 0), _f = {}, _g = {};

export function buildStory(game) {
  const scene = game.scene, pk = game.pickups, mouse = game.mouse, dir = game.director, SPEED = 13.5, T = L.A.top;
  const look = game.app.gfx.look, EXPO = look.exposure;
  const clips = [];

  // ================================================================== the route of act 1
  // out of the north-west corner, across the open floor into the SOUTH aisle (between the prep table and the pasta counter),
  // east along it; crate -> stool -> up onto the table behind the chef's back; along the top to the cheese
  const AS = L.aisleS, TZ = L.tableZ, X0 = -84;      // (the table top is dressed along its edges: the runway is its middle strip)
  const PA = new Path([{ x: X0, z: AS }, { x: 27, z: AS, r: 4 }, { x: 40, z: TZ, r: 4 }, { x: 56, z: TZ }]);
  const sC0 = PA.nearest(27, AS), sCrate = sC0 + 4, sStool = sC0 + 10, sTable = sC0 + 15.5;
  const plats = [
    { s0: 0, s1: sC0 + 1.2, y: 0 },
    { s0: sCrate - 1.2, s1: sCrate + 1.0, y: 4.4 },           // the crate
    { s0: sStool - 0.8, s1: sStool + 0.6, y: 8.5 },           // the stool
    { s0: sTable, s1: PA.length + 10, y: T },                 // the table
  ];
  PA.yFn = hopProfile(plats, 1.5); PA.lockFrom = plats[0].s1 - 3; PA.lockTo = plats[3].s0 + 2;
  const CHEESE = V(48.6, T, TZ), S_GRAB = PA.nearest(CHEESE.x - 1.6, TZ);
  // the hunt: west along the table from the cheese
  const PB = new Path([{ x: CHEESE.x - 3.57, z: TZ }, { x: -50, z: TZ }], () => T);      // (from where the shock leaves him; on the table top)
  const END_B = 92;

  // ================================================================== set pieces belonging to the route
  {
    const b = new FacetBuilder(), f = {};
    PA.at(sCrate, f); PR.crate(b, f.x, 0, f.z, { w: 6.2, h: 4.4, d: 6.6, ry: 0.15, open: false });
    PA.at(sStool, f); PR.stool(b, f.x, 0, f.z, { h: 8.5, r: 2.5, ry: 0.4 });
    // the delivery in the north-west corner (the poster), and the sacks he slips out from behind
    PR.crate(b, -101.2, 0, -63.4, { w: 7, h: 4.5, d: 7, ry: 0.25, open: false });
    PR.cheeseWheel(b, -103.2, 4.5, -65.2, { r: 1.7, h: 1.2 }); PR.cheeseWheel(b, -103.1, 5.7, -65.1, { r: 1.45, h: 1.0, cut: true });
    PR.sack(b, -87.5, 0, -28.6, { s: 1.0, ry: 0.4 }); PR.sack(b, -88.2, 0, -21.4, { s: 0.85, ry: 1.9 }); PR.sack(b, -90.5, 0, -25.2, { s: 0.9, ry: 1.2 });
    // the sacks on the floor beside the table where the bowl will send him (north side, the far end)
    PR.sack(b, -47.6, 0, -55.4, { s: 1.05, ry: 0.6 }); PR.sack(b, -44.0, 0, -56.8, { s: 0.8, ry: 2.2 });
    scene.add(b.mesh(VFACET));
  }
  const wedge = mesh((b) => { b.push([0, 0, 0], [0, 0.4, 0], 0.62); PR.cheeseWedge(b, { len: 1.5, w: 1.25, h: 0.9 }); b.pop(); });
  wedge.position.copy(CHEESE); scene.add(wedge);
  // the chef's salad bowl, on the table near the far end
  const BOWL_R = 3.1, BOWL_H = 2.5, BOWL0 = V(-38.8, T, -36.6);
  const bowl = new THREE.Group(); { const m = mesh((b) => { PR.bowl(b, 0, 0, 0, { r: BOWL_R, h: BOWL_H, seg: 22, color: C.copper }); for (let i = 0; i < 9; i++) PR.tomato(b, Math.cos(i * 2.3) * 1.5, BOWL_H - 0.9, Math.sin(i * 2.3) * 1.5, 0.8); }); bowl.add(m); }
  bowl.rotation.order = 'YXZ'; bowl.position.copy(BOWL0); scene.add(bowl);

  // ================================================================== cast
  const chef = new Chef(game); chef.mode = 'cine';
  const CHEF0 = V(40.5, 0, -29.6), CHEF_YAW = 0;      // his station: back to the table, barking at the pasta counter across the aisle
  const crowd = buildCrowd(game);
  const cookH = new StoveCook(game, 'cookA');
  const porter = new Porter(game, 'cookE', null);

  // ================================================================== act 1 threats (positions along PA; x = X0 + s on the aisle)
  const sAt = (x) => PA.nearest(x, AS);
  const cart = new PushedCart(game, { sHit: sAt(-46) });
  const heel = new HeelHazard(game, { sHit: sAt(-24), cook: cookH, lanes: [0, 1] });
  const crate = new ShovedCrate(game, { sHit: sAt(-5), edgeLat: -8.6 }); porter.haz = crate;
  const actA = [cart, heel, crate];

  const quietCrowd = (on) => { for (const w of crowd.workers) { w.alarm0 ??= w.alarm; w.alarm = on ? 0 : 400; } };
  // the operator: behind him and well above, the aisle ahead open to the lens; leaning a little towards whoever is about to cause trouble
  const CAM = { dist: 15, height: 17, ahead: 14, lookY: 2, fovH: 30, follow: 0.55, followY: 0.2, lag: 7, vmax: 66 };
  const lean = (c, sHit, w = 26) => Math.exp(-(((c.s - sHit + 6) / w) ** 2));
  const runA = new RunClip(game, {
    name: 'unnoticed', path: PA, speed: SPEED, s1: S_GRAB,
    camKeys: [
      { s: 0, ...CAM, dist: 12.5, height: 13, ahead: 10, lookY: 2.2 },                  // nearer him as he slips out ...
      { s: 16, ...CAM },                                                                  // ... rising and drawing back as he gets going
      { s: sAt(48), ...CAM },
      { s: plats[0].s1 - 6, ...CAM, dist: 15, height: 15.5, ahead: 7 },                  // the climb: up and over with him
      { s: sTable + 4, ...CAM, dist: 13, height: 12.5, ahead: 10, lookY: 2.5 },
      { s: S_GRAB, ...CAM, dist: 12, height: 11, ahead: 9, lookY: 3.5 },               // settling down onto the table top: the chef's back ahead-left
    ],
    onCam(g, c, cam) {
      // the body of the camera slides a little away from the side the trouble is on (so it never brushes past the person)
      cam.side += -cart.sideK * 1.2 * lean(c, cart.sHit) - cookH.side * 1.0 * lean(c, heel.sHit - 6, 20) + 2.0 * lean(c, crate.sHit - 14, 22);
      // the crate is shoved across the table top: crane up so the lens sees over the table edge while it happens
      const cr = lean(c, crate.sHit - 20, 24); cam.height += 9 * cr; cam.dist += 3 * cr; cam.lookY -= 1.5 * cr;
      const sl = 1 - g.timeScale; cam.dist -= 1.2 * sl; cam.fovH -= 2.5 * sl;      // slow motion: a slow push in
    },
    // ... and the aim pans towards whoever is about to cause it, so the cause is in the picture before the thing moves
    onUpdate(g, c) {
      const aim = (p, y, k) => { if (k < 0.01) return; dir.wantTgt.x += (p.x - dir.wantTgt.x) * k; dir.wantTgt.y += (y - dir.wantTgt.y) * k * 0.15; dir.wantTgt.z += (p.z - dir.wantTgt.z) * k; };
      aim(cart.w.root.position, 12, 0.22 * lean(c, cart.sHit - 16, 30)); aim(cookH.h.root.position, 12, 0.4 * lean(c, heel.sHit - 12, 20)); aim(crate.from, T + 1, 0.36 * lean(c, crate.sHit - 20, 22));
    },
    onEnter(g, c) {
      g.quiet = true; g.dofScale = 1; mouse.cheeseVisible = false; mouse.lookBack = 0; wedge.visible = true; quietCrowd(true);
      chef.mode = 'cine'; chef.script = null; chef.ik = null; chef.show(null); chef.h.root.position.copy(CHEF0); chef.h.root.rotation.set(0, CHEF_YAW, 0);
      bowl.position.copy(BOWL0); bowl.rotation.set(0, 0, 0); bowl.visible = true; thrown.t = -1; this.cpSet = false;
    },
  });
  runA.hazards.push(...actA);
  runA.events.push({ s: sAt(6), fn: (g, c) => g.setCheckpoint(c, sAt(6)) });      // (after the crate, before the climb: a rewind never lands him under something)
  runA.events.push({ s: sAt(18), fn: (g) => { const hp = chef.headPos(_v); const ln = R.order; g.say(ln, hp.x, hp.y + 4, hp.z, { life: 1.1, size: 0.75, kind: 'shout', lead: true }); g.audio?.voice('chef', ln, 0.9); } });
  // a few crumbs fallen along the aisle (the lane they lie in is where the room is)
  const line = (clip, s0, s1, lane, step = 2.4) => { for (let s = s0; s <= s1; s += step) pk.add(clip, s, lane); };
  clips.push(runA);

  // ================================================================== THE SHOCK
  const CS = { t: 0 };
  const chefTurnYaw = Math.atan2(CHEESE.x - 1.45 - CHEF0.x, CHEESE.z - CHEF0.z);
  const CHEF_TURN = Math.atan2(Math.sin(chefTurnYaw - CHEF_YAW), Math.cos(chefTurnYaw - CHEF_YAW));      // (over his left shoulder)
  const RAT_FACE = Math.atan2(CHEF0.x - CHEESE.x + 1.45, CHEF0.z - CHEESE.z);
  const shock = new CineClip(game, {
    name: 'shock', dur: 2.5, bars: false, dof: 0.5,
    onEnter(g) {
      this.said = false; this.f0 = PA.at(S_GRAB, {}); g.player.reset(0); mouse.setState('reach', 0.12); dir.held(0.5); dir.cut();
      g.audio?.duck(1.6); g.slowTarget = 1; this.got = false; this.turned = false;
    },
    onUpdate(g, c, t, dt) {
      const mp = mouse.root.position, f0 = this.f0;
      // the rat: nose to the wedge, takes it in his teeth, rears up ... and sees him
      const stop = ease.outCubic(clamp(t / 0.3));
      mp.set(lerp(f0.x, CHEESE.x - 1.45, stop), T, TZ); g.groundY = T;
      g.mparams.runRate = 20 * (1 - stop);
      if (t > 0.3 && !this.got) { this.got = true; mouse.cheeseVisible = true; wedge.visible = false; mouse.setState('grab', 0.12); g.audio?.sfx('gulp'); }
      if (t > 0.78 && t < 1.95) mouse.setState('freeze', 0.08);
      const faceK = smooth((t - 0.72) / 0.25) * (1 - smooth((t - 1.95) / 0.2));
      const bolt = smooth((t - 1.9) / 0.22);
      mouse.root.rotation.set(0, lerp(lerp(f0.heading, RAT_FACE, smooth((t - 0.72) / 0.25)), -Math.PI / 2, bolt), 0);
      if (t > 1.95) mouse.setState('run', 0.06), g.mparams.runRate = 26 * smooth((t - 1.95) / 0.3);
      if (t > 1.95) { const k = (t - 1.95); mp.x = CHEESE.x - 1.45 - 7 * k * k; }
      // the chef: barking at the pasta counter ... a look over his shoulder ... he turns round. Freeze. Then: TOPO!!!
      const turn = ease.inOutCubic(clamp((t - 0.55) / 0.45)), r = chef.h.root;
      r.position.copy(CHEF0); r.rotation.y = CHEF_YAW + CHEF_TURN * turn;
      CS.t = t; chef.script = shockPose;
      if (t > 1.18 && !this.said) {
        this.said = true; const hp = chef.headPos(_v); g.ui.clearBubbles(); g.ui.bubble('TOPO!!!', 0.5, 0.17, { life: 1.1, size: 1.25, kind: 'shout' }); g.audio?.voice('chef', 'TOPO!!!', 1.6);
        dir.impact(0.35, 1, 0.2); quietCrowd(false); g.audio?.sfx('sting');
      }
      // camera: over his shoulder on the table top, the chef filling the frame beyond; a slow push while nobody breathes
      const push = smooth((t - 0.6) / 1.3), hp = chef.headPos(_w);
      if (t < 1.95) {
        // (behind the rat, on the far side from the chef: the rat low in the frame, the chef towering beyond him, hat and all)
        const rx = CHEESE.x - 1.45, bx = Math.sin(RAT_FACE), bz = Math.cos(RAT_FACE), d = 12.5 - 2.5 * push;
        dir.free(rx - bx * d + bz * 1.5, T + 7.5 - 1.2 * push, TZ - bz * d - bx * 1.5, lerp(rx, hp.x, 0.5), lerp(T + 1, hp.y, 0.5), lerp(TZ, hp.z, 0.5), 36 - 4 * push, 0.02, 80);
        g.focusAt(lerp(mp.x, hp.x, 0.6 * smooth((t - 0.5) / 0.4) * (1 - push * 0.4)), lerp(mp.y + 1, hp.y, 0.5), lerp(mp.z, hp.z, 0.5));
      } else if (!this.turned) { this.turned = true; }
    },
    onExit(g) { chef.script = null; },
  });
  function shockPose(p) {
    const t = CS.t, look0 = smooth((t - 0.3) / 0.25), see = smooth((t - 0.75) / 0.2), yell = smooth((t - 1.12) / 0.12) * (1 - smooth((t - 2.2) / 0.3));
    HP.stand(p, t);
    // barking orders: right hand chopping the air
    const bark = 1 - look0; p.aRp = 1.3 + 0.25 * Math.sin(t * 13) * bark; p.aRe = 0.6; p.aRa = 0.2; HP.shout(p, t, 0.8 * bark);
    p.headY += 0.9 * look0 * (1 - see);                         // the glance over his shoulder
    p.bend += 0.1 * see; p.headP += 0.12 * see; p.eye = lerp(p.eye, 1.5, see); p.brow = lerp(p.brow, -0.7, see); p.mouth = lerp(p.mouth, 0.15, see);
    p.aRp = lerp(p.aRp, 0.35, see); p.aLp = lerp(p.aLp, 0.3, see); p.y -= 0.4 * see;
    if (yell > 0) { p.mouth = 1.2 * yell; p.brow = lerp(p.brow, 1, yell); p.aRp = lerp(p.aRp, 1.25, yell); p.aRe = lerp(p.aRe, 0.25, yell); p.aRa = 0.15 * yell; p.aLp = lerp(p.aLp, 0.5, yell); p.aLe = lerp(p.aLe, 1.7, yell); p.aLa = 0.6 * yell; p.bend += 0.08 * yell; p.headP -= 0.3 * yell; p.y -= 0.5 * yell; p.headR += 0.08 * yell; }      // (a finger stabbing down at the rat, the other fist on his hip: his face stays clear)
  }
  clips.push(shock);

  // ================================================================== THE HUNT
  // The chef overtakes him along the south aisle (left of frame, ahead), plants, turns, throws, runs on. His road is a function
  // of the rat's s, so slow motion, rewinds and check-points agree.
  const CR = new Path([{ x: 60, z: -29.4 }, { x: -70, z: -29.4 }]), CS0 = 60 - CHEF0.x;
  const TH = [40, 60, 79];
  const REL = 1.3;
  const SLOT = [['ladle', 'mill', 'colander', 'tin'], ['lid', 'tin', 'ladle', 'pin'], ['pin', 'mill', 'colander', 'lid']];
  // his speed relative to the rat's, sampled: quick off the mark to get ahead, nearly stopped while he throws, a sprint after
  const csTab = new Float32Array(Math.ceil((END_B + 40) / 0.5) + 1);
  const buildCs = () => {
    let cs = CS0;
    for (let i = 0; i < csTab.length; i++) {
      const s = i * 0.5; csTab[i] = cs;
      const gap = (PB.at(s, _f).x - CR.at(cs, _g).x);              // how far ahead of the rat he is
      let m = s < 2 ? 0.5 + s * 0.25 : gap < 24 ? 2.0 : 1.0;        // (he has to turn round first; then he sprints to get ahead)
      for (const sh of TH) { const rel = sh - REL * SPEED; if (s > rel - 4 && s < rel + 2.5) m = 0.08; }
      cs += m * 0.5;
    }
  };
  const csOf = (s) => { const f = clamp(s, 0, (csTab.length - 1) * 0.5) / 0.5, i = Math.floor(f), k = f - i; return lerp(csTab[i], csTab[Math.min(csTab.length - 1, i + 1)], k); };
  buildCs();
  const throws = TH.map((sHit, i) => new ThrowHazard(game, { sHit, items: SLOT[i], lockAt: REL, slowScale: 0.38, source: () => chef.source() }));
  const runB = new RunClip(game, {
    name: 'hunt', path: PB, speed: SPEED, s1: END_B,
    camKeys: [
      { s: 0, ...CAM, dist: 12, height: 11, ahead: 10, lookY: 2.5, yaw: -0.06 },
      { s: 12, ...CAM, dist: 14, height: 13, ahead: 12, lookY: 1.8, yaw: -0.1 },
      { s: END_B - 10, ...CAM, dist: 14, height: 13, ahead: 12, lookY: 1.8, yaw: -0.1 },
      { s: END_B, ...CAM, dist: 12.5, height: 11.5, ahead: 9, lookY: 2.5, yaw: -0.06 },
    ],
    onCam(g, c, cam) { const sl = 1 - g.timeScale; cam.dist -= 1.4 * sl; cam.fovH -= 2.5 * sl; cam.height -= 0.6 * sl; },
    // keep the man throwing in the picture: the aim leans towards him a little
    onUpdate(g, c) { const r = chef.h.root.position, k = 0.1 + 0.22 * chefWt.k; dir.wantTgt.x += (r.x - dir.wantTgt.x) * k; dir.wantTgt.z += (r.z - dir.wantTgt.z) * k; dir.wantTgt.y += (16 - dir.wantTgt.y) * k * 0.5; },
    onEnter(g, c) {
      g.quiet = true; mouse.cheeseVisible = true; wedge.visible = false; quietCrowd(false); dir.blend(0.7);
      chef.script = null; chef.ik = null; chef.startPursue(CR, csOf, c.s, c.s < 1 ? chefTurnYaw : undefined); chef.throws = throws;
      mouse.override = (p) => { p.eye = 1.4; p.brow = -0.5; p.mouth = 0.15; p.lookY = 0.35; p.headP -= 0.12; };
      bowl.position.copy(BOWL0); bowl.rotation.set(0, 0, 0); bowl.visible = true; thrown.t = -1;
    },
  });
  runB.hazards.push(...throws);
  runB.events.push({ s: 6, fn: (g) => { const hp = chef.headPos(_v); const ln = R.yell; g.say(ln, hp.x, hp.y + 4, hp.z, { life: 1.0, size: 0.9, kind: 'shout', lead: true }); g.audio?.voice('chef', ln, 1.3); } });
  // (no check-point inside the hunt: something is always in the air there; a fall restarts it from the top, 7 s)
  clips.push(runB);

  // ================================================================== THE THROW-OFF
  // He snatches up the salad bowl as the rat comes level and swings it flat across the table top: the rat is swept off the
  // north edge, drops, bounces off a sack and rolls out onto the tiles. Hold. (The scene is one clock: tb.)
  const thrown = { t: -1 }, chefWt = { k: 0 };
  const HIT = V(0, T, TZ), SACK = V(-47.4, 0, -55.3), REST = V(-51.8, 0, -59.4);
  const fling = new CineClip(game, {
    name: 'fling', dur: 3.6, bars: true, dof: 0.6,
    onEnter(g) {
      const f = PB.at(END_B, {}); HIT.set(f.x, T, f.z); this.f = f; this.cutA = this.cutB = false; this.hit = this.bounce = this.down = false;
      g.slowTarget = 0.35; mouse.override = null; g.player.reset(0); dir.held(1.0); dir.blend(0.25);
    },
    onUpdate(g, c, t, dt) {
      const mp = mouse.root.position, f = this.f, side = R.flingSide;
      thrown.t = t;
      // 0 .. 0.28: the bowl comes across the table at him (still running)
      if (t < 0.28) { mp.set(f.x - 13.5 * t * 0.6, T, f.z); mouse.setState('run', 0.05); g.mparams.runRate = 26; g.groundY = T; }
      else {
        if (!this.hit) { this.hit = true; g.stop(0.08); dir.impact(0.6, side, 0.4); g.audio?.sfx('clang', 1.2); g.fx.ring(mp.x, T, mp.z, 4); g.fx.chunks(mp.x, T + 1, mp.z, 12, [0.8, 0.1, 0.05], 8, 0.4); mouse.setState('tumble', 0.05); g.slowTarget = 0.45; this.p0 = mp.clone(); }
        // flung: up and over the north edge, down onto the sack (0.28 .. 1.0), off it and rolling to a stop (1.0 .. 1.7)
        const p0 = this.p0;
        if (t < 1.0) {
          const u = (t - 0.28) / 0.72;
          mp.set(lerp(p0.x, SACK.x, u), lerp(T, 5.2, u) + 7.5 * Math.sin(u * Math.PI) * (1 - u * 0.3), lerp(p0.z, SACK.z, u)); g.groundY = 0;
          mouse.root.rotation.set(u * 7.5, -Math.PI / 2 + u * 2.4, u * 2.2);
        } else if (t < 1.75) {
          if (!this.bounce) { this.bounce = true; g.audio?.sfx('thud', 1.2); g.fx.flour(SACK.x, 4, SACK.z, 14, 3); dir.impact(0.35, -side, 0.3); g.slowTarget = 0.6; }
          const u = (t - 1.0) / 0.75, e = ease.outCubic(u);
          mp.set(lerp(SACK.x, REST.x, e), 5.2 * (1 - u) * (1 - u) + 2.2 * Math.sin(u * Math.PI) * (1 - u), lerp(SACK.z, REST.z, e));
          mouse.root.rotation.set(7.5 + u * 6 * (1 - u * 0.5), -Math.PI / 2 + 2.4 + u * 1.2, 2.2 * (1 - e));
        } else {
          if (!this.down) { this.down = true; mouse.setState('dazed', 0.15); mouse.root.rotation.set(0, 0.7, 0); g.fx.dust(REST.x, 0, REST.z, 8, 4); g.audio?.sfx('land', 1.4); g.slowTarget = 1; g.fx.stars(REST.x, 1.6, REST.z, 6); }
          mp.copy(REST); mouse.root.rotation.set(0, 0.7, 0);
        }
      }
      // cameras: in on the swing behind him (no cut), then CUT to the floor of the north aisle for the fall, then hold
      if (t < 0.3) {
        const k = smooth(t / 0.3);
        dir.free(f.x + 10 - 2 * k, T + 9 - 1.5 * k, f.z - 2 - 1.5 * k, f.x - 5, T + 2.5, f.z + 3, 34 - 3 * k, 0, 72);
      } else {
        if (!this.cutA) { this.cutA = true; dir.held(0.9); dir.cut(); }
        const k = smooth((t - 0.3) / 3.0), hp = chef.headPos(_w);
        dir.free(HIT.x - 3 - 3.5 * k, 8.5 - 2.5 * k, -64.5 - 0.8 * k, lerp(lerp(mp.x, HIT.x, 0.35), REST.x + 1.0, k), lerp(lerp(mp.y, T - 2, 0.35), 2.6, k), lerp(lerp(mp.z, -50, 0.35), -55.5, k), 46 - 2 * k, -0.03, 84);
        g.focusAt(mp.x, mp.y + 1, mp.z);
      }
    },
    onExit(g) { g.slowTarget = 0.6; },
  });
  clips.push(fling);

  // ---- the bowl and the chef share the throw-off clock; run B's last second is its wind-up
  const B_GRAB = -0.75, B_HIT = 0.28;
  const bowlAt = (tb) => {
    const r = chef.h.root.position;
    if (tb < B_GRAB) { bowl.position.copy(BOWL0); bowl.rotation.set(0, 0, 0); return; }
    const hp = HIT;
    if (tb < 0) {          // scooped up, swung back behind him: the salad flies
      const u = ease.inOutCubic((tb - B_GRAB) / -B_GRAB);
      bowl.position.set(lerp(BOWL0.x, r.x + 5, u), lerp(T, T + 7, Math.sin(u * Math.PI * 0.6)), lerp(BOWL0.z, r.z - 1, u)); bowl.rotation.set(-1.2 * u, u * 2, 0.4 * u);
    } else if (tb < B_HIT) { // the swing: flat across the table top
      const u = tb / B_HIT;
      bowl.position.set(lerp(r.x + 5, hp.x + 1.2, u), lerp(T + 7, T + 2.2, u), lerp(r.z - 1, hp.z + 0.5, ease.inQuad(u))); bowl.rotation.set(-1.4, 2 + u * 2, 0.4);
    } else {               // it carries on, spinning, and clangs down in the aisle
      const u = clamp((tb - B_HIT) / 0.9);
      bowl.position.set(lerp(hp.x + 1.2, hp.x + 7, u), (T + 2.2) * (1 - u * u) + 3 * Math.sin(u * Math.PI) + 0.1, lerp(hp.z + 0.5, -56, u)); bowl.rotation.set(-1.4 + u * 6, 4 + u * 5, 0.4 + u * 3);
      if (u >= 1 && !thrown.clang) { thrown.clang = true; game.audio?.sfx('clang', 0.8); game.fx.sparks(bowl.position.x, 0.2, bowl.position.z, 6); }
    }
  };
  const bowlPose = (p) => {
    const tb = thrown.tb, up = smooth((tb - B_GRAB) / 0.45), sw = tb > 0 ? ease.outQuad(clamp(tb / 0.3)) : 0, rec = smooth((tb - 0.6) / 0.6);
    p.aRp = lerp(lerp(p.aRp, 2.6, up), 0.9, sw); p.aRe = lerp(lerp(p.aRe, 0.9, up), 0.2, sw); p.aRa = lerp(p.aRa, 0.6, up);
    p.aLp = lerp(lerp(p.aLp, 2.4, up), 0.7, sw); p.aLe = lerp(lerp(p.aLe, 1.0, up), 0.2, sw);
    p.twist += 0.5 * up * (1 - sw) - 0.6 * sw * (1 - rec); p.bend += 0.35 * sw * (1 - rec); p.y -= 1.0 * sw * (1 - rec); p.lean += 0.15 * sw * (1 - rec);
    p.brow = 1; p.mouth = 0.9; p.eye = 1.2;
  };

  // ================================================================== what changes from run to run
  const R = { order: 'VELOCE!', yell: 'FERMO!', flingSide: 1 };
  const ORDERS = ['DUE CARBONARA! VELOCE!', 'IL RISOTTO, ADESSO!', 'TAVOLO SETTE! FORZA!', 'PIÙ SALE! PIÙ SALE!'];
  const YELLS = ['FERMATI!', 'LADRO!', 'IL MIO FORMAGGIO!', 'TI PRENDO!'];
  const placeAct1 = (rng) => {
    // which way the trolley comes past, and when; how far down the line the cook steps back; which side the crate covers
    cart.jitter(rng, 3); heel.jitter(rng, 4); crate.jitter(rng, 4);
    cart.go = rng.range(2.5, 2.9);
    // the cook: at the stove, his heel landing across the stove-side lane and the middle one
    // the cook who steps back: at the pasta counter (right of the aisle) or at the prep table (left), his heel across that side's lanes
    const f = PA.at(heel.sHit, {}), hs = rng.sign(); heel.lanes = hs > 0 ? [0, 1] : [-1, 0];
    const lat = hs * 0.95 * L.lane; cookH.side = hs; cookH.place(V(f.x + f.rx * lat, 0, f.z + f.rz * lat), hs > 0 ? 0 : Math.PI);
    // the crate: which pair of lanes it falls across
    crate.lanes = rng() < 0.5 ? [-1, 0] : [0, 1];
    const fc = PA.at(crate.sHit, {}); porter.place(V(fc.x, T, L.A.z0 + 2.7));
  };

  // ================================================================== title: the poster (the delivery corner, the approved frame)
  const POSTER = V(-100.3, 4.5, -60.6);
  const titlePose = (p) => { const t = R.tt || 0; p.eye = 1.16; p.brow = -0.05; p.mouth = 0; p.headY = 0.28 * Math.sin(t * 0.45); p.headP -= 0.12; p.lookY = 0.1; p.tailUp = 0.08; };
  const titleShot = (g, t) => {
    R.tt = t; chefIdle(g, 0, t);
    mouse.root.position.copy(POSTER); mouse.root.rotation.set(0, -1.05, 0); mouse.setState('freeze', 0.01); mouse.override = titlePose; mouse.cheeseVisible = true; wedge.visible = true; g.groundY = POSTER.y;
    dir.held(0.35); const a = Math.sin(t * 0.22);
    dir.free(-105.3 + 0.25 * a, 6.0 + 0.05 * Math.sin(t * 0.4), -60.25 + 0.1 * a, -80, 9.55, -59.3, 31, 0, 72);
    g.dofScale = 6; g.focusPoint?.set(POSTER.x, POSTER.y + 1.4, POSTER.z); g.focusSet = true;
  };
  // the chef at his station before he knows: barking at the pasta counter, back to the table
  const chefIdle = (g, dt, t) => {
    const h = chef.h, p = h.pose, r = h.root; r.position.copy(CHEF0); r.rotation.set(0, CHEF_YAW, 0);
    HP.stand(p, t); const bark = smooth(Math.sin(t * 0.9) * 3 - 0.5);
    p.aRp = 0.5 + 0.9 * bark + 0.2 * Math.sin(t * 11) * bark; p.aRe = 0.5 + 0.4 * bark; p.aRa = 0.25; p.aLp = 0.25; p.aLe = 1.6; p.aLa = 0.55;      // left fist on his hip
    HP.shout(p, t, 0.9 * bark); p.headY += 0.35 * Math.sin(t * 0.37); p.lean -= 0.04;
    h.apply(dt); h.ikOff(1); h.handPos(1, chef.hand);
  };

  // ================================================================== per frame
  const update = (g, dt) => {
    const c = g.clip, play = g.state === 'play' || g.state === 'fail';
    const tA = (h) => (c === runA ? (h.sHit - runA.s) / SPEED : c === shock || c === runB || c === fling ? -9 : 9);
    // (once the hunt is on, a cook who stepped back from the prep table has gone across the aisle to the counter to gape:
    //  out of the chef's road and away from the lens riding along the table top)
    cookH.h.root.position.z = cookH.baseZ + (cookH.side < 0 && c !== runA ? 9 : 0);
    cookH.update(dt, tA(heel)); porter.update(dt, tA(crate));
    // the chef
    if (c === runA || g.state === 'title' || (!play && c !== runB && c !== shock && c !== fling)) chefIdle(g, dt, g.playTime + (R.tt || 0));
    else if (c === shock) { chef.mode = 'cine'; const h = chef.h; HP.stand(h.pose, CS.t); shockPose(h.pose); lookAt(h, mouse.root.position, smooth((CS.t - 0.7) / 0.3)); h.apply(dt); h.handPos(1, chef.hand); }
    else if (c === runB || c === fling) {
      const sNow = c === runB ? runB.s : END_B + SPEED * thrown.t;
      thrown.tb = c === runB ? (runB.s - END_B) / SPEED : thrown.t;
      const bowling = thrown.tb > B_GRAB;
      chef.script = bowling ? bowlPose : null;
      chef.update(dt, SPEED, Math.min(sNow, END_B + 6));
      // to throw he plants and turns to face the rat; then runs on
      const r = chef.h.root;
      let wt = 0; for (const th of throws) { const tau = th.rel - (th.sHit - (c === runB ? runB.s : 999)) / SPEED; wt = Math.max(wt, smooth((tau + 1.0) / 0.35) * (1 - smooth((tau - 0.35) / 0.35))); }
      if (bowling) wt = Math.max(wt, smooth((thrown.tb - B_GRAB) / 0.3));
      chefWt.k = wt;
      if (wt > 0) { const m = mouse.root.position, want = Math.atan2(m.x - r.position.x, m.z - r.position.z); r.rotation.y = lerp(r.rotation.y, want, wt); chef.h.root.updateMatrixWorld(true); chef.h.handPos(1, chef.hand); }
      bowlAt(thrown.tb); if (thrown.tb < 0.5) thrown.clang = false;
    }
    crowd.update?.(dt, g);
  };

  return {
    clips, firstRun: 0, titleShot, update, hazards: [...actA, ...throws], routes: { PA, PB },
    titleMouse: () => true,
    end: { title: 'TOPO!', cont: 'continua…' },
    reroll(g) {
      const rng = g.rng;
      R.order = rng.pick(ORDERS); R.yell = rng.pick(YELLS); R.flingSide = 1;
      for (const h of actA) h.roll(rng);
      placeAct1(rng);
      // what the chef grabs for each throw (never the same thing twice), and when
      const used = new Set();
      throws.forEach((th, i) => { const opts = SLOT[i].filter((n) => !used.has(n)), n = opts[Math.floor(rng() * opts.length)] ?? SLOT[i][0]; used.add(n); th.setItem(n); th.sHit = th.sBase + rng.range(-1.5, 1.5); th.failCount = 0; });
      buildCs();
    },
    failAnim(g, kind) {
      const flat = kind === 'flat';
      mouse.override = null; mouse.setState(flat ? 'idle' : 'dazed', 0.05); mouse.squashExtra = flat ? 0.1 : 1;
      if (kind === 'splat') g.fx.chunks(mouse.root.position.x, 1, mouse.root.position.z, 12, [0.75, 0.06, 0.03], 6, 0.4);
    },
    failUpdate(g, kind, t) { if (kind === 'flat') mouse.squashExtra = t < 0.7 ? 0.1 : lerp(0.1, 1.15, ease.outElastic(clamp((t - 0.7) / 0.5))); },
    failReset(g) { mouse.root.rotation.set(0, mouse.root.rotation.y, 0); },
    resultsShot(g, dt) {
      // the held frame behind the card: the rat flat out on the tiles, the bowl rocking, the chef looming over the table edge
      mouse.root.position.copy(REST); mouse.setState('dazed', 0.2);
    },
  };
}
