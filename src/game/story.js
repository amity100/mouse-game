// THE NEW FILM, part 1 (the owner's script, beats 1-4), shot with the approved LOW lens: at the rat's own height, close behind
// him, a wide lens tilted up, so he is big at the bottom of the frame and the whole kitchen fills the rest.
//   1. BUSY KITCHEN: from high over the north-west corner, full service, the chef barking orders; the camera drops to the floor
//      behind the rat (cheese in his teeth) as he hops off the crate - one move - and the run begins. Nobody notices him.
//   2. HE RUNS AND JUMPS ONTO A TABLE: east along the north aisle (the range on his left, the prep table on his right),
//      crate -> stool -> up onto the west end of the long prep table.
//   3. THE CHEF SCREAMS AND THROWS: the chef (south aisle, back to the table) turns, sees him: the whole kitchen freezes (one
//      short high shot), "TOPO!!!"; he runs ahead down the aisle, plants, turns and throws kitchen things down the table at him.
//   4. THE BOWL: at the east end he heaves a bowl of vegetables over him; the rat is flung off the north edge onto the tiles,
//      shakes his head and runs on round the end of the table towards the service door, where a trolley is coming in.
// Built on the engine (game.js clips, player, director, hazards). The old level stays behind ?oldgame=1.
import * as THREE from 'three';
import { RunClip, CineClip } from './game.js';
import { Path, hopProfile } from './path.js';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { HP } from '../world/human.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease } from '../engine/util.js';
import { ThrowHazard, TS } from './hazards.js';
import { Chef, lookAt } from './actors.js';
import { buildCrowd } from '../world/crowd.js';
import { PushedCart } from './storycast.js';
const { C } = PR;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mesh = (fn) => { const b = new FacetBuilder(); fn(b); const m = b.mesh(VFACET); m.castShadow = true; m.receiveShadow = true; return m; };
const _v = V(0, 0, 0), _w = V(0, 0, 0), _f = {}, _g = {};
const bump = (u, a, b, ea, eb = ea) => smooth((u - a) / ea) * (1 - smooth((u - b) / eb));

export function buildStory(game) {
  const scene = game.scene, pk = game.pickups, mouse = game.mouse, dir = game.director, SPEED = 13.5, T = L.A.top;
  const clips = [];
  // the approved low lens wants a rat 1.7x bigger, lanes wide enough that three of him never overlap, and kitchen things to match
  L.lane = 3.0; mouse.size = 2.64; mouse.root.scale.setScalar(mouse.size); TS.k = 1.6;

  // ================================================================== the main camera (the approved frame, L1)
  // camera = rat - 10 * heading + 3 up; aim = rat + 30 * heading + 12 up; vertical fov ~80. (the rig scales dist by 0.8 and
  // height by 0.64 and adds 0.38 to lookY: these keys reproduce it exactly)
  const CAM = { dist: 12.5, height: 4.7, ahead: 30, lookY: 11.6, fovH: 41.5, follow: 0.5, followY: 0.2, lag: 7, vmax: 84 };
  const WIDE = { ...CAM, fovH: 46, vmax: 90, follow: 0.3 };      // a touch wider on the table (towards L1w): the chef across the aisle stays a whole figure (no further back, and following his lane only a little: the table's edge dressing would come between)
  /** the same frame for a scripted shot, from a path frame f: pos / tgt into o */
  const lowCam = (f, o, back = 10, up = 3, aimUp = 12) => {
    o.px = f.x - f.fx * back; o.py = f.y + up; o.pz = f.z - f.fz * back; o.tx = f.x + f.fx * 30; o.ty = f.y + aimUp; o.tz = f.z + f.fz * 30; return o;
  };
  const freeLerp = (a, b, k, fov, vmax = 90) => dir.free(lerp(a.px, b.px, k), lerp(a.py, b.py, k), lerp(a.pz, b.pz, k), lerp(a.tx, b.tx, k), lerp(a.ty, b.ty, k), lerp(a.tz, b.tz, k), fov, 0, vmax);

  // ================================================================== the route
  // A: out of the north-west corner (the crate of the title), east along the NORTH aisle, then crate -> stool -> table top,
  //    and east along the middle of the table (its edges are dressed: the runway is the middle strip)
  const AN = L.aisleN, TZ = L.tableZ, X0 = -84;
  const X_SHOCK = -30, SH_DUR = 1.0, X_HUNT = X_SHOCK + SPEED * SH_DUR;
  const PA = new Path([{ x: X0, z: AN }, { x: -58, z: AN, r: 5 }, { x: -40, z: TZ, r: 5 }, { x: X_SHOCK, z: TZ }]);
  const sC0 = PA.nearest(-58, AN), sCrate = sC0 + 4, sStool = sC0 + 10, sTable = sC0 + 15.5;
  const plats = [
    { s0: 0, s1: sC0 + 1.2, y: 0 },
    { s0: sCrate - 1.2, s1: sCrate + 1.0, y: 4.4 },           // the crate
    { s0: sStool - 0.8, s1: sStool + 0.6, y: 8.5 },           // the stool
    { s0: sTable, s1: PA.length + 10, y: T },                 // the table
  ];
  PA.yFn = hopProfile(plats, 1.5); PA.lockFrom = plats[0].s1 - 3; PA.lockTo = PA.length + 10;      // (centred from the climb to the shock)
  // B: the hunt, east along the table top to the bowl at the far end
  const PB = new Path([{ x: X_HUNT, z: TZ }, { x: 64, z: TZ }], () => T);
  const X_BOWL = 53, END_B = X_BOWL - X_HUNT;
  // C: flung off the north edge onto the tiles; on round the east end of the table and south, towards the service door
  const LAND = V(56, 0, -58);
  const PC = new Path([{ x: LAND.x + 1, z: LAND.z }, { x: 70, z: -52, r: 6 }, { x: 68, z: -2, r: 8 }, { x: L.corrX, z: 40 }]);      // (he lands already turned away from the table, round its end)
  const END_C = PC.nearest(68, -2);

  // ================================================================== set pieces belonging to the route
  {
    const b = new FacetBuilder(), f = {};
    PA.at(sCrate, f); PR.crate(b, f.x, 0, f.z, { w: 6.2, h: 4.4, d: 6.6, ry: 0.15, open: false });
    PA.at(sStool, f); PR.stool(b, f.x, 0, f.z, { h: 8.5, r: 2.5, ry: 0.4 });
    // the delivery in the north-west corner (the poster): the crate he sits on
    PR.crate(b, -101.2, 0, -63.4, { w: 7, h: 4.5, d: 7, ry: 0.25, open: false });
    PR.cheeseWheel(b, -103.2, 4.5, -65.2, { r: 1.7, h: 1.2 }); PR.cheeseWheel(b, -103.1, 5.7, -65.1, { r: 1.45, h: 1.0, cut: true });
    scene.add(b.mesh(VFACET));
  }
  // the chef's bowl of vegetables, on the table at the east end
  const BOWL_R = 3.4, BOWL_H = 2.7, BOWL0 = V(59.5, T, -37.2);
  const bowl = new THREE.Group(); {
    const m = mesh((b) => {
      PR.bowl(b, 0, 0, 0, { r: BOWL_R, h: BOWL_H, seg: 22, color: C.copper });
      for (let i = 0; i < 10; i++) { const a = i * 2.3, rr = 1.7 * (0.5 + 0.5 * ((i * 7) % 5) / 4); if (i % 3 === 2) PR.pepper(b, Math.cos(a) * rr, BOWL_H - 0.8, Math.sin(a) * rr, 1.0, C.pepperG); else PR.tomato(b, Math.cos(a) * rr, BOWL_H - 0.8, Math.sin(a) * rr, 0.85); }
    });
    bowl.add(m);
  }
  bowl.rotation.order = 'YXZ'; bowl.position.copy(BOWL0); scene.add(bowl);
  // the vegetables that rain out of it (a handful of loose ones, on the same clock)
  const VEG = []; for (let i = 0; i < 9; i++) { const m = mesh((b) => (i % 3 === 1 ? PR.pepper(b, 0, 0, 0, 1.7, i % 2 ? C.pepperG : C.pepperR) : PR.tomato(b, 0, 0, 0, 1.5))); m.visible = false; scene.add(m); VEG.push({ m, a: i * 2.1, r: 0.6 + (i % 4) * 0.5, up: 3 + (i % 3) * 1.6 }); }

  // ================================================================== cast
  const chef = new Chef(game); chef.mode = 'cine';
  const CHEF0 = V(14, 0, -29.6), CHEF_YAW = 0;      // his station: in the south aisle, back to the table, barking at the pasta counter
  const crowd = buildCrowd(game);
  const dist2 = (w, x, z) => (w.h.root.position.x - x) ** 2 + (w.h.root.position.z - z) ** 2;
  const nearestWorker = (x, z) => crowd.workers.reduce((a, w) => (dist2(w, x, z) < dist2(a, x, z) ? w : a));
  const answer = [nearestWorker(27, -55.3), nearestWorker(-12, -55.3), nearestWorker(17.2, -64.5), nearestWorker(-19.4, -64.5)], dishW = nearestWorker(74.2, -24);      // the cooks who may answer him
  // the trolley that comes in through the service door at the very end (the first of part 2's): never reaches him in part 1
  const cart = new PushedCart(game, { sHit: 85, lead: 400, linger: 0, go: 4.6, tele: 0.45 });      // (he sets off from the corridor ~2 s into the run: at the card he is in the doorway, coming in)      // (sHit beyond the end of the clip: at the cut to the card it is just inside the door)
  cart.sideK = -1; cart.vCart = 5.5;

  const quietCrowd = (on) => { for (const w of crowd.workers) { w.alarm0 ??= w.alarm; w.alarm = on ? 0 : 34; } };
  const chefSay = (g, ln, life = 1.1, size = 0.8) => { const hp = chef.headPos(_v); g.say(ln, hp.x, hp.y + 4, hp.z, { life, size, kind: 'shout', lead: true }); g.audio?.voice('chef', ln, 0.9); };

  // ================================================================== 1. THE OPENING (from high over the corner, down to the floor behind him)
  const POSTER = V(-100.3, 4.5, -60.6);
  const OP_DUR = 3.6, HOP = [0.35, 0.8], DOWN = V(-95, 0, AN);
  const opA = { px: -46, py: 30, pz: -20, tx: 14, ty: 9, tz: -38 }, opB = {}, opF = {}, opD = {};
  const opening = new CineClip(game, {
    name: 'opening', dur: OP_DUR, bars: false, dof: 0.3, skippable: true,
    onEnter(g) {
      g.quiet = true; quietCrowd(true); mouse.cheeseVisible = true; mouse.override = null; this.said = 0; dir.held(0.4);
      chef.mode = 'cine'; chef.script = null; chef.show(null); bowl.position.copy(BOWL0); bowl.rotation.set(0, 0, 0);
      PA.at(0, opF); lowCam(opF, opB);
    },
    onUpdate(g, c, t) {
      const mp = mouse.root.position;
      // the rat: on the crate, cheese in his teeth, looking down the aisle ... then down off it and away
      // (down while the lens is still high: he scurries to the mouth of the aisle and waits there, nose out, for the camera)
      const go = OP_DUR - 0.15, rx = DOWN.x + SPEED * (t - HOP[1]);
      if (t < HOP[0]) { mp.copy(POSTER); mouse.root.rotation.set(0, Math.PI / 2 - 0.25, 0); mouse.setState('freeze', 0.1); g.groundY = POSTER.y; }
      else if (t < HOP[1]) {
        const u = (t - HOP[0]) / (HOP[1] - HOP[0]);
        mp.set(lerp(POSTER.x, DOWN.x, u), lerp(POSTER.y, 0, u * u) + 2.2 * Math.sin(Math.PI * u), lerp(POSTER.z, DOWN.z, u)); g.groundY = u > 0.5 ? 0 : POSTER.y;
        mouse.root.rotation.set(0, Math.PI / 2, 0); mouse.setState('air', 0.08); g.mparams.u = u; g.mparams.vy = 1 - 2 * u;
      } else if (rx < opF.x) { mp.set(rx, 0, AN); g.groundY = 0; mouse.setState('run', 0.08); g.mparams.runRate = 26; }
      else { mp.set(opF.x, 0, AN); mouse.setState(t < go ? 'freeze' : 'run', 0.1); g.mparams.runRate = 26; }
      // the chef barks an order; the range answers (one voice at a time, each in the picture)
      if (t > 0.35 && this.said === 0) { this.said = 1; chefSay(g, R.order, 1.0, 0.7); }
      if (t > 1.45 && this.said === 1) { this.said = 2; for (const w of answer) { const hp = w.h.headPos(_v); if (g.screen(hp.x, hp.y + 3, hp.z, _g).off) continue; g.say('SÌ, CHEF!', hp.x, hp.y + 3, hp.z, { life: 0.9, size: 0.65, kind: 'shout', lead: true }); g.audio?.voice('cook', 'SI CHEF', 0.8); break; } }      // (whoever of the brigade is in the picture answers)
      // the camera: high over the south aisle, the whole kitchen in service, the chef barking at the far end ... then one swoop down behind him
      const drift = t / OP_DUR, drop = ease.inOutCubic(clamp((t - 1.6) / (OP_DUR - 1.6)));
      opD.px = opA.px + 6 * drift; opD.py = opA.py - 4 * drift; opD.pz = opA.pz; opD.tx = opA.tx; opD.ty = opA.ty; opD.tz = opA.tz;
      freeLerp(opD, opB, drop, lerp(50, CAM.fovH, drop), lerp(80, CAM.vmax, drop));
      g.focusAt(lerp(-30, mp.x, drop), lerp(8, mp.y + 1, drop), lerp(-45, mp.z, drop));
    },
    onExit(g) { mouse.root.rotation.set(0, opF.heading, 0); },
  });
  clips.push(opening);

  // ================================================================== 2. THE RUN AND THE CLIMB
  const runA = new RunClip(game, {
    name: 'kitchen', path: PA, speed: SPEED,
    camKeys: [
      { s: 0, ...CAM },
      { s: sC0 - 6, ...CAM },
      { s: sC0 + 2, ...CAM, height: 13, lookY: 9 },           // the climb: up with him and above, so crate, stool and table top read as steps (and the crate never fills the lens)
      { s: sTable + 2, ...CAM, height: 10, lookY: 11, side: 3.5 },      // (eased to the south side while he turns along the table: the pots on its north edge stay out of the lens)
      { s: sTable + 12, ...WIDE },
    ],
    onEnter(g, c) {
      g.quiet = true; g.dofScale = 1; mouse.cheeseVisible = true; mouse.lookBack = 0; quietCrowd(true); dir.blend(c.s < 1 ? (opening.t < OP_DUR - 0.05 ? 1.1 : 0.35) : 0.01);      // (skipped: the lens still comes down in one move)
      chef.mode = 'cine'; chef.script = null; chef.ik = null; chef.show(null); chef.h.root.position.copy(CHEF0); chef.h.root.rotation.set(0, CHEF_YAW, 0);
      bowl.position.copy(BOWL0); bowl.rotation.set(0, 0, 0); bowl.visible = true; thrown.t = -1;
    },
  });
  // a few crumbs to the side on the floor: the first swipes are the player's own idea
  const line = (clip, s0, s1, lane, step = 2.6) => { for (let s = s0; s <= s1; s += step) pk.add(clip, s, lane); };
  line(runA, 6, 14, 1); line(runA, 19, 26, -1);
  clips.push(runA);

  // ================================================================== 3a. THE SHOCK (slow motion; he never stops running)
  const CS = { t: 0 };
  const ratAtYell = V(X_SHOCK + SPEED * 0.4, T, TZ);
  const chefTurnYaw = Math.atan2(ratAtYell.x - CHEF0.x, ratAtYell.z - CHEF0.z);
  const CHEF_TURN = Math.atan2(Math.sin(chefTurnYaw - CHEF_YAW), Math.cos(chefTurnYaw - CHEF_YAW));
  // the one high shot: up and back over the table behind him, the whole brigade frozen, every head turning to the rat
  const HIGH = { px: -40, py: 34, pz: TZ, tx: 6, ty: 4, tz: TZ + 2 };      // (a crane straight up behind him, between the two pot racks)
  const shA = {};
  const shock = new CineClip(game, {
    name: 'shock', dur: SH_DUR, bars: false, dof: 0.35,
    onEnter(g) { this.said = this.turned = false; g.player.reset(0); dir.held(0.5); dir.blend(0.2); g.slowTarget = 0.3; mouse.setState('run', 0.06); },
    onUpdate(g, c, t) {
      g.slowTarget = t < 0.86 ? 0.3 : 1;
      const mp = mouse.root.position;
      mp.set(X_SHOCK + SPEED * t, T, TZ); mouse.root.rotation.set(0, Math.PI / 2, 0); g.groundY = T; g.mparams.runRate = 26; g.mparams.lateral = 0;
      // the chef: barking at the pasta counter ... a look over his shoulder ... he turns round. Then: TOPO!!!
      const turn = ease.inOutCubic(clamp((t - 0.17) / 0.17)), r = chef.h.root;
      r.position.copy(CHEF0); r.rotation.y = CHEF_YAW + CHEF_TURN * turn;
      CS.t = t * 3; chef.script = shockPose;
      if (t > 0.38 && !this.said) {
        this.said = true; g.ui.clearBubbles(); const hp = chef.headPos(_v); g.say('TOPO!!!', hp.x, hp.y + 4, hp.z, { life: 1.6, size: 1.2, kind: 'shout', lead: true }); g.audio?.voice('chef', 'TOPO!!!', 1.6);
        dir.impact(0.35, 1, 0.2); g.audio?.sfx('sting');
      }
      if (t > 0.5 && !this.turned) { this.turned = true; quietCrowd(false); for (const w of crowd.workers) { w.said = true; w.seenAt = w.t; w.yell = 0.4; } }      // (all at once and silent: no bubbles over the beat)
      // camera: the low frame on him ... up and back to the high shot (the kitchen freezing) ... and down behind him again
      shA.px = mp.x - 12; shA.py = T + 3.3; shA.pz = TZ; shA.tx = mp.x + 30; shA.ty = T + 14; shA.tz = TZ;
      const up = ease.inOutCubic(clamp((t - 0.42) / 0.14)), down = ease.inOutCubic(clamp((t - 0.72) / 0.2)), k = up * (1 - down);
      freeLerp(shA, HIGH, k, lerp(WIDE.fovH, 52, k), 90);
      g.focusAt(lerp(mp.x, -10, k), lerp(mp.y + 1, 10, k), lerp(mp.z, -42, k));
    },
    onExit(g) { chef.script = null; g.slowTarget = 1; },
  });
  function shockPose(p) {
    const t = CS.t, look0 = smooth((t - 0.3) / 0.25), see = smooth((t - 0.75) / 0.2), yell = smooth((t - 1.12) / 0.12) * (1 - smooth((t - 2.7) / 0.3));
    HP.stand(p, t);
    const bark = 1 - look0; p.aRp = 1.3 + 0.25 * Math.sin(t * 13) * bark; p.aRe = 0.6; p.aRa = 0.2; HP.shout(p, t, 0.8 * bark);
    p.headY += 0.9 * look0 * (1 - see);
    p.bend += 0.1 * see; p.headP += 0.12 * see; p.eye = lerp(p.eye, 1.5, see); p.brow = lerp(p.brow, -0.7, see); p.mouth = lerp(p.mouth, 0.15, see);
    p.aRp = lerp(p.aRp, 0.35, see); p.aLp = lerp(p.aLp, 0.3, see); p.y -= 0.4 * see;
    if (yell > 0) { p.mouth = 1.2 * yell; p.brow = lerp(p.brow, 1, yell); p.aRp = lerp(p.aRp, 1.25, yell); p.aRe = lerp(p.aRe, 0.25, yell); p.aRa = 0.15 * yell; p.aLp = lerp(p.aLp, 0.5, yell); p.aLe = lerp(p.aLe, 1.7, yell); p.aLa = 0.6 * yell; p.bend += 0.08 * yell; p.headP -= 0.3 * yell; p.y -= 0.5 * yell; p.headR += 0.08 * yell; }
  }
  clips.push(shock);

  // ================================================================== 3b. THE HUNT
  // The chef runs ahead of him down the south aisle (right of frame), plants, turns and throws, runs on; at the east end of the
  // table he stops and waits for him with the bowl. His road is a function of the rat's s, so slow motion and rewinds agree.
  const CR = new Path([{ x: CHEF0.x, z: -29.4 }, { x: X_BOWL + 9, z: -29.4 }]);      // (he waits at the end of the table, a whole figure ahead)
  const TH = [30, 45, 59];      // where along PB each throw lands (base; jittered per run)
  const REL = 1.3;
  const SLOT = [['ladle', 'mill', 'colander'], ['lid', 'tin'], ['pin']];      // rising: a step aside -> a lid to jump or a tin bouncing at him -> a rolling pin across two lanes
  const csTab = new Float32Array(Math.ceil((END_B + 40) / 0.5) + 1);
  const throws = TH.map((sHit, i) => new ThrowHazard(game, { sHit, items: SLOT[i], lockAt: REL, lowTele: REL, slowScale: 0.36, markerSize: [3.4, 6.5], source: () => chef.source() }));
  throws.forEach((th, i) => { th.arc = 7; th.slowScale = [0.32, 0.38, 0.44][i]; });      // (and a little less slow motion each time)      // (a higher arc: from the low lens the flight reads against the back wall, not the table top)
  const buildCs = () => {
    let cs = 0;
    for (let i = 0; i < csTab.length; i++) {
      const s = i * 0.5; csTab[i] = cs;
      const gap = CR.at(cs, _g).x - PB.at(s, _f).x;              // how far ahead of the rat he is
      let m = s < 2 ? 0.3 + s * 0.35 : gap < 34 ? 2.6 : 1.0;      // (he has to turn round first; then he sprints to stay well ahead: a whole figure up the aisle)
      for (const th of throws) { const rel = th.sHit - REL * SPEED; if (s > rel - 4 && s < rel + 2.5) m = 0.06; }
      cs += m * 0.5;
    }
  };
  const csOf = (s) => { const f = clamp(s, 0, (csTab.length - 1) * 0.5) / 0.5, i = Math.floor(f), k = f - i; return lerp(csTab[i], csTab[Math.min(csTab.length - 1, i + 1)], k); };
  buildCs();
  const thrown = { t: -1, tb: -9 }, chefWt = { k: 0 };
  const SIDE = { px: 49, py: 24, pz: -64, tx: 55, ty: 16.5, tz: -38 };      // the bowl, seen from across the table (the north aisle): the chef heaving it over his head, the rat flung towards us
  const runB = new RunClip(game, {
    name: 'hunt', path: PB, speed: SPEED, s1: END_B,
    camKeys: [{ s: 0, ...WIDE }, { s: END_B, ...WIDE }],
    onUpdate(g, c) {
      const r = chef.h.root.position, mp = mouse.root.position, gap = r.x - mp.x;
      // keep the man throwing in the picture: the aim leans a little towards him, more as he winds up
      const k = (0.1 + 0.12 * chefWt.k) * smooth((gap - 4) / 10);
      dir.wantTgt.x += (r.x - dir.wantTgt.x) * k * 0.5; dir.wantTgt.z += (r.z - dir.wantTgt.z) * k;
      // the side glimpse on his FIRST wind-up: up and to the left of the rat, looking across the table at the chef as he
      // coils (~1.3 s of real time while time is slowed), then an eased return before the thing leaves his hand
      const rel = throws[0].sHit - REL * SPEED, w = bump(c.s, rel - 10, rel - 3.5, 2.5, 2.5);
      if (w > 0.001) {
        dir.wantPos.lerp(_w.set(mp.x - 12, T + 10, TZ), w); dir.wantTgt.lerp(_v.set(lerp(mp.x, r.x, 0.6), T + 3, lerp(TZ, r.z, 0.5)), w);      // (a crane up behind him, under the pot racks: the rat on the table, the chef coiling beyond)
        g.slowTarget = Math.min(g.slowTarget, lerp(1, 0.45, w));
      }
      // the bowl: in his last second on the table the chef heaves it up; the lens swings out to the side to see it come
      const tb = (c.s - END_B) / SPEED, wb = smooth((tb + 0.55) / 0.3);      // (only once the last throw is behind him)
      if (wb > 0.001) {
        dir.wantPos.lerp(_w.set(SIDE.px, SIDE.py, SIDE.pz), wb); dir.wantPos.y += 32 * wb * (1 - wb); dir.wantTgt.lerp(_v.set(SIDE.tx, SIDE.ty, SIDE.tz), wb);      // (arcing up over the table's dressing on the way)
        g.slowTarget = Math.min(g.slowTarget, lerp(1, 0.4, wb));
      }
    },
    onEnter(g, c) {
      g.quiet = true; mouse.cheeseVisible = true; quietCrowd(false); dir.blend(c.s < 1 ? 0.25 : 0.01);
      chef.script = null; chef.ik = null; chef.startPursue(CR, csOf, c.s, c.s < 1 ? chefTurnYaw : undefined); chef.throws = throws;
      mouse.override = (p) => { p.eye = 1.4; p.brow = -0.5; p.mouth = 0.15; p.lookY = 0.35; p.headP -= 0.12; };
      bowl.position.copy(BOWL0); bowl.rotation.set(0, 0, 0); bowl.visible = true; thrown.t = -1; for (const v of VEG) v.m.visible = false;
    },
  });
  runB.hazards.push(...throws);
  runB.events.push({ s: 6, fn: (g) => chefSay(g, R.yell, 1.0, 0.9) });
  clips.push(runB);

  // ================================================================== 4. THE BOWL: flung off the table, down onto the tiles, and on
  const HIT = V(0, T, TZ), flA = {}, flB = {}, flF = {};
  const FL_HIT = 0.3, FL_LAND = 1.0, FL_DUR = 2.1, SHK = { t: 0, k: 0 };
  const shakePose = (p) => { const t = SHK.t, sh = SHK.k; p.headY += 0.55 * Math.sin(t * 40) * sh; p.headR += 0.2 * Math.sin(t * 40 + 1) * sh; p.eye = 1.3; };      // (the quick shake of the head after the landing)
  const fling = new CineClip(game, {
    name: 'bowl', dur: FL_DUR, bars: false, dof: 0.4,
    onEnter(g) {
      const f = PB.at(END_B, {}); HIT.set(f.x, T, f.z); this.hit = this.down = false;
      g.slowTarget = 0.4; mouse.override = null; g.player.reset(0); dir.held(1.0);
      this.cam0 = { px: dir.pos.x, py: dir.pos.y, pz: dir.pos.z, tx: dir.tgt.x, ty: dir.tgt.y, tz: dir.tgt.z };
      PC.at(0, flF); lowCam(flF, flB);
    },
    onUpdate(g, c, t) {
      const mp = mouse.root.position; thrown.t = t;
      if (t < FL_HIT) { mp.set(HIT.x + SPEED * t * 0.5, T, HIT.z); mouse.setState('run', 0.05); g.mparams.runRate = 26; g.groundY = T; mouse.root.rotation.set(0, Math.PI / 2, 0); }
      else if (t < FL_LAND) {
        if (!this.hit) { this.hit = true; this.p0 = mp.clone(); g.stop(0.06); dir.impact(0.5, -1, 0.3); g.audio?.sfx('clang', 1.2); g.fx.chunks(mp.x, T + 1, mp.z, 12, [0.8, 0.1, 0.05], 8, 0.4); mouse.setState('tumble', 0.05); g.slowTarget = 0.45; }
        // up and over the north edge, end over end, down onto the tiles
        const u = (t - FL_HIT) / (FL_LAND - FL_HIT), p0 = this.p0;
        mp.set(lerp(p0.x, LAND.x, u), lerp(T, 0.4, u * u) + 9 * Math.sin(u * Math.PI) * (1 - 0.3 * u), lerp(p0.z, LAND.z, u)); g.groundY = 0;
        mouse.root.rotation.set(u * 7.5, Math.PI / 2 - u * 1.6, u * 2.2);
      } else {
        if (!this.down) { this.down = true; g.audio?.sfx('thud', 1.2); g.fx.dust(LAND.x, 0, LAND.z, 6, 3); dir.impact(0.4, 1, 0.35); mouse.setState('dazed', 0.1); g.slowTarget = 0.7; g.fx.stars(LAND.x, 1.8, LAND.z, 6); }
        // a roll, a quick shake of the head ... and he is off again, the other way round the table
        const u = clamp((t - FL_LAND) / 0.35), e = ease.outCubic(u), sh = bump(t, FL_LAND + 0.4, FL_DUR - 0.35, 0.08, 0.1);
        mp.set(lerp(LAND.x, flF.x, e), 0.9 * Math.sin(Math.PI * u) * (1 - u), lerp(LAND.z, flF.z, e)); g.groundY = 0;
        mouse.root.rotation.set((1 - e) * 6.28, lerp(Math.PI / 2 - 1.6, flF.heading, smooth((t - FL_LAND - 0.25) / 0.4)), 0);
        SHK.t = t; SHK.k = sh; mouse.override = sh > 0.01 ? shakePose : null;
        if (t > FL_DUR - 0.35) { mouse.setState('run', 0.1); g.mparams.runRate = 26; g.slowTarget = 1; }
      }
      // camera: from wherever the hunt left it, out to the side to see him go over ... then down behind him on the floor
      const out = ease.inOutCubic(clamp(t / 0.3)), back = ease.inOutCubic(clamp((t - 1.05) / (FL_DUR - 1.05)));
      flA.px = lerp(this.cam0.px, SIDE.px, out); flA.py = lerp(this.cam0.py, SIDE.py, out); flA.pz = lerp(this.cam0.pz, SIDE.pz, out);
      flA.tx = lerp(this.cam0.tx, lerp(SIDE.tx, mp.x, 0.4), out); flA.ty = lerp(this.cam0.ty, lerp(SIDE.ty, mp.y + 2, 0.4), out); flA.tz = lerp(this.cam0.tz, lerp(SIDE.tz, mp.z, 0.4), out);
      freeLerp(flA, flB, back, lerp(46, CAM.fovH, back), 90);
      g.focusAt(lerp(mp.x, chef.h.root.position.x, 0.3 * (1 - back)), mp.y + 1, mp.z);
    },
    onExit(g) { g.slowTarget = 1; mouse.override = null; },
  });
  clips.push(fling);

  // ---- the bowl and the chef share one clock (tb: seconds from the moment he reaches it); the hunt's last second is the heave
  const B_GRAB = -0.8;
  const bowlAt = (tb) => {
    const r = chef.h.root.position;
    if (tb < B_GRAB) { bowl.position.copy(BOWL0); bowl.rotation.set(0, 0, 0); for (const v of VEG) v.m.visible = false; return; }
    if (tb < 0) {          // scooped up off the table and heaved up over his head
      const u = ease.inOutCubic((tb - B_GRAB) / -B_GRAB);
      bowl.position.set(lerp(BOWL0.x, r.x - 2, u), lerp(T, 27.5, Math.sin(u * Math.PI * 0.5)), lerp(BOWL0.z, r.z - 4, u)); bowl.rotation.set(-0.5 * u, 0, 0);
    } else if (tb < FL_HIT) { // over it comes, turning upside down, onto him
      const u = tb / FL_HIT;
      bowl.position.set(lerp(r.x - 2, HIT.x + 2, u), lerp(27.5, T + 3.2, ease.inQuad(u)), lerp(r.z - 4, HIT.z, u)); bowl.rotation.set(-0.5 - 2.64 * ease.inQuad(u), 0, 0);
    } else {               // it claps down on the table and rocks
      const u = clamp((tb - FL_HIT) / 0.5);
      bowl.position.set(HIT.x + 2, T + 3.2 - 3.2 * u + 0.5 * Math.abs(Math.sin(u * 9)) * (1 - u), HIT.z); bowl.rotation.set(-Math.PI + 0.25 * Math.sin(tb * 14) * Math.exp(-3 * (tb - FL_HIT)), 0, 0);
    }
    // the vegetables: thrown out of it as it turns over, raining down round him and over the edge
    const vt = tb - (FL_HIT - 0.12);
    for (const v of VEG) {
      v.m.visible = vt > 0 && vt < 1.3;      // (gone before the lens comes down to the floor behind him)
      if (!v.m.visible) continue;
      const x = HIT.x + 2 + Math.cos(v.a) * v.r * (1 + vt * 3), z = HIT.z + Math.sin(v.a) * v.r * (1 + vt * 3) - vt * 6;
      const y = Math.max(z < L.A.z0 ? 0.8 : T + 0.8, T + 4 + v.up * vt - 22 * vt * vt);
      v.m.position.set(x, y, z); v.m.rotation.set(vt * 7 + v.a, vt * 5, 0);
    }
  };
  const bowlPose = (p) => {
    const tb = thrown.tb, up = smooth((tb - B_GRAB) / 0.45), sw = tb > 0 ? ease.outQuad(clamp(tb / 0.3)) : 0, rec = smooth((tb - 0.7) / 0.6);
    p.aRp = lerp(lerp(p.aRp, 3.0, up), 1.3, sw); p.aRe = lerp(lerp(p.aRe, 0.5, up), 0.2, sw); p.aRa = lerp(p.aRa, 0.35, up);
    p.aLp = lerp(lerp(p.aLp, 3.0, up), 1.3, sw); p.aLe = lerp(lerp(p.aLe, 0.5, up), 0.2, sw); p.aLa = lerp(p.aLa, 0.35, up);
    p.lean -= 0.12 * up * (1 - sw); p.bend += 0.15 * sw * (1 - rec); p.y -= 0.6 * sw * (1 - rec); p.lean += 0.08 * sw * (1 - rec);
    p.brow = 1; p.mouth = 0.9; p.eye = 1.2;
  };

  // ================================================================== 4b. ON TOWARDS THE DOOR (and a trolley is coming in)
  const runC = new RunClip(game, {
    name: 'door', path: PC, speed: SPEED, s1: END_C,
    camKeys: [{ s: 0, ...CAM }, { s: END_C, ...CAM }],
    onEnter(g, c) { g.quiet = true; mouse.cheeseVisible = true; mouse.override = null; dir.blend(c.s < 1 ? 0.2 : 0.01); chef.mode = 'rage'; chef.show(null); chef.script = null; },
  });
  runC.hazards.push(cart);
  runC.events.push({ s: 8, fn: (g) => { if (chef.h.skin.visible) chefSay(g, R.yell2, 1.0, 0.85); } });
  clips.push(runC);

  // ================================================================== what changes from run to run
  const R = { order: 'DUE RISOTTI! SUBITO!', yell: 'FERMO!', yell2: 'TORNA QUI!' };
  const ORDERS = ['DUE RISOTTI! SUBITO!', 'TAVOLO SETTE! FORZA!', 'TRE CARBONARA! SUBITO!', 'IL RISOTTO! ADESSO!'];
  const YELLS = ['FERMATI!', 'LADRO!', 'IL MIO FORMAGGIO!', 'TI PRENDO!'];

  // ================================================================== title: the poster (the delivery corner, the approved frame)
  const titlePose = (p) => { const t = R.tt || 0; p.eye = 1.16; p.brow = -0.05; p.mouth = 0; p.headY = 0.28 * Math.sin(t * 0.45); p.headP -= 0.12; p.lookY = 0.1; p.tailUp = 0.08; };
  const titleShot = (g, t) => {
    R.tt = t; chefIdle(g, 0, t);
    mouse.root.position.copy(POSTER); mouse.root.rotation.set(0, -1.05, 0); mouse.setState('freeze', 0.01); mouse.override = titlePose; mouse.cheeseVisible = true; g.groundY = POSTER.y;
    dir.held(0.35); const a = Math.sin(t * 0.22);
    dir.free(-108.3 + 0.25 * a, 7.2 + 0.05 * Math.sin(t * 0.4), -59.8 + 0.1 * a, -80, 10.5, -59.3, 31, 0, 72);
    g.dofScale = 6; g.focusPoint?.set(POSTER.x, POSTER.y + 2, POSTER.z); g.focusSet = true;
  };
  // the chef at his station before he knows: barking at the pasta counter, back to the table
  const chefIdle = (g, dt, t) => {
    const h = chef.h, p = h.pose, r = h.root; r.position.copy(CHEF0); r.rotation.set(0, CHEF_YAW, 0);
    HP.stand(p, t); const bark = smooth(Math.sin(t * 0.9) * 3 - 0.5);
    p.aRp = 0.5 + 0.9 * bark + 0.2 * Math.sin(t * 11) * bark; p.aRe = 0.5 + 0.4 * bark; p.aRa = 0.25; p.aLp = 0.25; p.aLe = 1.6; p.aLa = 0.55;
    HP.shout(p, t, 0.9 * bark); p.headY += 0.35 * Math.sin(t * 0.37); p.lean -= 0.04;
    h.apply(dt); h.ikOff(1); h.handPos(1, chef.hand);
  };

  // ================================================================== per frame
  const camP = game.app.camera.position, near = (o, r) => (o.x - camP.x) ** 2 + (o.z - camP.z) ** 2 < r * r;      // (horizontal distance to the lens)
  const update = (g, dt) => {
    const c = g.clip, play = g.state === 'play' || g.state === 'fail';
    // nothing may swell in front of the lens: a thrown thing he has passed is taken out as soon as it nears the camera
    if (c === runB) for (const th of throws) if (th.mesh.visible && th.landed && th.mesh.position.x < mouse.root.position.x + (th.def.act === 'bounce' || th.def.act === 'roll' ? 1 : -0.5)) th.mesh.visible = false;      // (once he is past it: between him and the lens it would fill the frame)
    if (c === runC && cart.active) { cart.g.visible = !near(cart.g.position, 10); cart.w.root.visible = !near(cart.w.root.position, 11); }
    // the chef
    if (g.state === 'title' || c === opening || c === runA || (!play && c !== runB && c !== shock && c !== fling && c !== runC)) chefIdle(g, dt, g.playTime + (R.tt || 0));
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
      if (wt > 0) { const m = bowling ? HIT : mouse.root.position, want = Math.atan2(m.x - r.position.x, m.z - r.position.z); r.rotation.y = lerp(r.rotation.y, want, wt); chef.h.root.updateMatrixWorld(true); chef.h.handPos(1, chef.hand); }
      bowlAt(thrown.tb);
      // both hands on the bowl's rim while he has it (left hand on his left: he faces the rat across the table)
      if (bowling && thrown.tb < FL_HIT + 0.05) { const b = bowl.position, h = chef.h, rp = r.position; h.reach(1, _w.set(b.x - 3, b.y + 1.5, b.z + 0.5), _v.set(rp.x - 9, 10, rp.z)); h.reach(-1, _w.set(b.x + 3, b.y + 1.5, b.z + 0.5), _v.set(rp.x + 9, 10, rp.z)); }
      else chef.h.ikOff(-1);
    } else if (c === runC) { chef.mode = 'rage'; chef.script = null; chef.update(dt, SPEED); for (const v of VEG) v.m.visible = false; }
    crowd.update?.(dt, g);
    // ... and nobody standing beside the route may fill the side of the frame as the low lens passes: hidden for those frames
    const run = play && c.type === 'run'; game.app.camera.getWorldDirection(camF); camF.y = 0; camF.normalize();
    for (const h of lensPeople) {
      // (near the lens and off to the side: a figure cut by the frame edge, towering over the rat)
      const p = h.root.position, vx = p.x - camP.x, vz = p.z - camP.z, al = vx * camF.x + vz * camF.z, lat = Math.abs(vx * camF.z - vz * camF.x);
      const hide = run && ((al > -6 && al < 22 && lat < 11.5 && !(h === chef.h && c === runB)) || (c === runC && (h === chef.h || h === dishW.h)));      // (the run to the door passes between them: they stay out of it)
      if (hide && h.root.visible) { h.root.visible = false; h._lensHid = true; } else if (!hide && h._lensHid) { h.root.visible = true; h._lensHid = false; }
    }
  };
  const lensPeople = [chef.h, ...crowd.workers.map((w) => w.h)], camF = V(0, 0, 1);

  return {
    clips, firstRun: 1, titleShot, update, hazards: [...throws, cart], routes: { PA, PB, PC },
    titleMouse: () => true,
    end: { title: 'TOPO!', cont: 'continua…', story: true },      // (the card shows the time and how often he was caught: no cheese count, no stars)
    reroll(g) {
      const rng = g.rng;
      R.order = rng.pick(ORDERS); R.yell = rng.pick(YELLS); R.yell2 = rng() < 0.5 ? 'TORNA QUI!' : 'MALEDETTO!';
      // what the chef grabs for each throw (never the same thing twice), and when
      const used = new Set();
      throws.forEach((th, i) => { const opts = SLOT[i].filter((n) => !used.has(n)), n = opts[Math.floor(rng() * opts.length)] ?? SLOT[i][0]; used.add(n); th.setItem(n); th.sHit = th.sBase + rng.range(-1.5, 1.5); th.failCount = 0; });
      buildCs(); cart.sideK = -1; cart.lanes = [0, -1];
    },
    failAnim(g, kind) {
      const flat = kind === 'flat';
      mouse.override = null; mouse.setState(flat ? 'idle' : 'dazed', 0.05); mouse.squashExtra = flat ? 0.1 : 1;
      if (kind === 'splat') g.fx.chunks(mouse.root.position.x, 1, mouse.root.position.z, 12, [0.75, 0.06, 0.03], 6, 0.4);
    },
    failUpdate(g, kind, t) { if (kind === 'flat') mouse.squashExtra = t < 0.7 ? 0.1 : lerp(0.1, 1.15, ease.outElastic(clamp((t - 0.7) / 0.5))); },
    failReset(g) { mouse.root.rotation.set(0, mouse.root.rotation.y, 0); },
    resultsShot(g, dt) { mouse.setState('idle', 0.3); },
  };
}
