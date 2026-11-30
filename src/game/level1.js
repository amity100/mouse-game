// LEVEL 1 - "La Cucina": the opening of the film, from the stolen cheese to the dining-room doors.
import * as THREE from 'three';
import { RunClip, CineClip } from './game.js';
import { buildRoutes } from './path.js';
import { Builder, G, VPBR } from '../engine/pbr.js';
import * as PR from '../world/props.js';
import { HP } from '../world/human.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, damp, noise1 } from '../engine/util.js';
import { KnifeHazard, Obstacle } from './hazards.js';
import { CartHazard, FallHazard, RollHazard, ChairHazard, PanHazard } from './hazards2.js';
import { Chef, LineCook, Shover, Jumper, Chaser, lookAt } from './actors.js';
import { buildCrowd } from '../world/crowd.js';
import { extendLevel } from './level2.js';
const { C } = PR;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mesh = (fn) => { const b = new Builder(); fn(b); const m = b.mesh(VPBR); m.castShadow = true; return m; };

export function buildLevel(game) {
  const { P1, P2, P3 } = buildRoutes();
  const scene = game.scene, pk = game.pickups, SPEED = 13.5;
  const clips = [], hazards = [];
  const T = L.A.top;

  // ------------------------------------------------------------------ cast
  const chef = new Chef(game);
  const cooks = [new LineCook(game, 'cookA', -32, -64.5, 'stir'), new LineCook(game, 'cookB', 4, -64.5, 'toss'), new LineCook(game, 'cookC', 41, -64.5, 'stir')];
  const crowd = buildCrowd(game);                 // the rest of the brigade: background workers going about their jobs (src/world/crowd.js)
  const spotter = game.cast.cookC(); spotter.root.position.set(-108.5, 0, -57.2); spotter.root.rotation.y = 2.1; scene.add(spotter.root);
  const shover = new Shover(game, -60, -18, Math.PI / 2);
  const jumper = new Jumper(game, 'cookB');
  const handA = new Chaser(game, 'handA', 1), handB = new Chaser(game, 'handB', -1);
  const pin = mesh((b) => PR.rollingPin(b, { len: 5, r: 0.5 })); handA.h.hold(1, pin, [-3.0, -1.5, 0.55], [0, 0, 0]);      // gripped by one handle, like a club (left hand: the far side of the two-shot)

  // ------------------------------------------------------------------ set pieces that belong to the route
  { // the crate and stool he hops up
    const b = new Builder(), f = {}; const c = P1.plats[1], st = P1.plats[2];
    P1.at((c.s0 + c.s1) / 2, f); PR.crate(b, f.x, 0, f.z, { w: 6.5, h: 4.4, d: 7.5, ry: f.heading + 0.2, open: false });
    P1.at((st.s0 + st.s1) / 2, f); PR.stool(b, f.x, 0, f.z, { h: 8.5, r: 2.5, ry: 0.4 });
    // the cheese delivery where it all starts
    PR.crate(b, -101.2, 0, -63.4, { w: 7, h: 4.5, d: 7, ry: 0.25, open: false });
    PR.cheeseWheel(b, -103.2, 4.5, -65.2, { r: 1.7, h: 1.2 }); PR.cheeseWheel(b, -103.1, 5.7, -65.1, { r: 1.45, h: 1.0, cut: true });
    scene.add(b.mesh(VPBR));
  }
  const CRATE_TOP = V(-100.0, 4.5, -62.2), WEDGE_AT = V(-100.9, 4.5, -63.1);
  const wedge = mesh((b) => { b.push([0, 0, 0], [0, 0.6, 0], 0.5); PR.cheeseWedge(b, { len: 1.5, w: 1.25, h: 0.9 }); b.pop(); });
  wedge.position.copy(WEDGE_AT); scene.add(wedge);
  // the chef's salad bowl
  const bowl = new THREE.Group(); const BOWL_H = 2.5, BOWL_R = 3.1;
  { const m = mesh((b) => PR.bowl(b, 0, 0, 0, { r: BOWL_R, h: BOWL_H, seg: 26 })); m.rotation.x = Math.PI; m.position.y = BOWL_H; bowl.add(m); }
  bowl.rotation.order = 'YXZ'; scene.add(bowl);
  const BOWL_REST = V(60.2, T + BOWL_H, -38.6);
  // swing doors to the dining room
  const K = L.corr, doors = [];
  for (const s of [1, -1]) {
    const piv = new THREE.Group(); piv.position.set(s > 0 ? K.x0 + 3 : K.x1 - 3, 0, K.z1);
    const m = mesh((b) => {
      b.add(G.rbox(9.9, 29.4, 0.7, 0.2, 1), { pos: [s * 4.95, 14.8, 0], color: 0x2f6b46, color2: 0x3b8257, rough: 0.45 });
      b.add(G.box(9.9, 4.5, 0.82), { pos: [s * 4.95, 2.5, 0], color: 0xb9bdc1, rough: 0.3, metal: 1 });
      b.add(G.box(1.6, 5, 0.86), { pos: [s * 8.6, 14, 0], color: 0xc9a14a, rough: 0.3, metal: 1 });
      b.add(G.torus(2.5, 0.35, 8, 24), { pos: [s * 4.95, 21, 0], color: 0xc9a14a, rough: 0.3, metal: 1 });
      b.add(G.cyl(2.4, 2.4, 0.84, 24), { pos: [s * 4.95, 21, 0], rot: [Math.PI / 2, 0, 0], color: 0xffcf8a, rough: 0.2, emit: 3.2 });
    });
    piv.add(m); scene.add(piv); doors.push({ piv, s });
  }
  const setDoors = (a) => { for (const d of doors) d.piv.rotation.y = -d.s * a; };

  // ------------------------------------------------------------------ helpers
  const line = (clip, s0, s1, lane, step = 2.3) => { for (let s = s0; s <= s1; s += step) pk.add(clip, s, lane); };
  const arc = (clip, sc, lane, span = 6, h = 2.5, n = 5) => { for (let i = 0; i < n; i++) { const u = i / (n - 1); pk.add(clip, sc - span / 2 + span * u, lane, 0.95 + h * 4 * u * (1 - u)); } };
  const sayAt = (g, text, x, y, z, o) => g.say(text, x, y, z, o);
  const mouse = game.mouse, dir = game.director;
  // ---- what changes from one run to the next (set in reroll): the operator's habits, which gag plays, when
  const R = { side: 1, seed: 0, dutch: 1, v: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5], glance2: true };
  /** the operator never repeats himself: a slow wander in offset, height, distance and horizon, different every run */
  const pick = (arr, i) => arr[Math.min(arr.length - 1, Math.floor(R.v[i] * arr.length))];
  const camLife = (g, c, cam, amt = 1) => {
    const n = c.s * 0.04 + R.seed, sl = 1 - g.timeScale;
    cam.side += (R.side * 0.3 + noise1(n) * 0.6) * amt; cam.height += noise1(n * 1.3 + 7) * 0.3 * amt; cam.dist += noise1(n * 0.8 + 13) * 0.45 * amt;
    cam.roll += (noise1(n * 0.6 + 19) * 0.014 + R.dutch * 0.006) * amt;
    cam.dist -= 1.0 * sl; cam.fovH -= 3.5 * sl; cam.height -= 0.35 * sl;                     // slow motion: push in, drop down
  };

  // =================================================================== INTRO (cine)
  const START = P1.at(0, {}), _hp = V(0, 0, 0);
  const intro = new CineClip(game, {
    name: 'intro', dur: 4.6, bars: true, skippable: true,
    onEnter(g) {
      mouse.cheeseVisible = false; wedge.visible = true; mouse.root.visible = true; g.player.reset(0);
      mouse.root.position.copy(CRATE_TOP); mouse.root.rotation.set(0, Math.atan2(WEDGE_AT.x - CRATE_TOP.x, WEDGE_AT.z - CRATE_TOP.z), 0);
      mouse.root.position.x -= Math.sin(mouse.root.rotation.y) * 0.3; mouse.root.position.z -= Math.cos(mouse.root.rotation.y) * 0.3;      // (a rat's head is far ahead of his hips: stand him back so his nose, not his chest, meets the wedge)
      mouse.override = null; mouse.setState('reach', 0.01); g.groundY = CRATE_TOP.y; dir.cut(); this.cutB = this.cutC = this.cutD = this.said = this.grab = false; this.closeup = true;
      g.audio?.scene('intro');
    },
    onUpdate(g, c, t, dt) {
      const sp = spotter.pose, hp = spotter.headPos(_hp);
      if (t < 1.55) {                       // A: a small paw, a big cheese ... and somebody behind him, slowly coming into focus
        g.mparams.k = ease.inOutCubic(clamp((t - 0.15) / 0.75));
        if (t > 0.98 && !this.grab) { this.grab = true; wedge.visible = false; mouse.cheeseVisible = true; mouse.setState('grab', 0.22); g.fx.sparkle(WEDGE_AT.x, 5.2, WEDGE_AT.z, 8); g.audio?.sfx('cheese', 3); }
        // (once it is in his teeth the 'grab' pose takes over: he sits back on his haunches with it, nose up - mine!)
        const k = ease.outQuad(t / 1.55), drift = (R.v[0] - 0.5) * 0.5;
        dir.held(0.45);
        const re = smooth((t - 0.95) / 0.42);                                               // he lifts the prize: the frame comes up with it, onto his face
        dir.free(-98.75 - 0.2 * k + drift * (1 - k), 5.75 + 0.15 * re, -64.35 + 0.25 * k, lerp(-100.45, -100.12, re), lerp(5.5, 5.82, re), lerp(-62.7, -62.3, re), 30 - 3.5 * k, R.dutch * 0.015);
        if (!this.grab) g.focusAt(WEDGE_AT.x, 5.0, WEDGE_AT.z);
      } else if (t < 2.75) {                // B: caught - low angle, crash-zoom on the shout
        if (!this.cutB) { this.cutB = true; dir.held(1.3); dir.cut(); g.audio?.sfx('sting'); g.audio?.sfx('gasp'); }
        const k = clamp((t - 1.55) / 0.3), sh = t > 1.95 ? ease.outCubic(clamp((t - 1.95) / 0.16)) : 0;
        dir.free(-101.2 + (R.v[0] - 0.5) * 0.8, 5.4, -61.6, hp.x + 0.5, hp.y - 1.2, hp.z, lerp(54, 46, ease.outCubic(k)) - 7 * sh, R.dutch * (0.05 + 0.03 * sh)); g.focusAt(hp.x, hp.y, hp.z);
        if (t > 1.95 && !this.said) { this.said = true; g.ui.bubble('UN TOPO!!!', 0.5, 0.2, { life: 0.72, size: 1.15, kind: 'shout big' }); dir.impact(0.55, R.dutch); g.audio?.voice('cook', 'UN TOPO!!!', 1.4); }
      } else if (t < 3.45) {                // C: saucer eyes - the room stretches away behind him
        if (!this.cutC) { this.cutC = true; dir.held(0.5); dir.cut(); dir.vertigo(15, 0.75); mouse.override = null; mouse.setState('freeze', 0.01); mouse.root.position.copy(CRATE_TOP); mouse.root.rotation.y = Math.atan2(hp.x - CRATE_TOP.x, hp.z - CRATE_TOP.z) + 0.25; g.audio?.sfx('squeak'); }
        const k = (t - 2.75) / 0.7;
        dir.free(-102.6 + 0.2 * k, 5.95, -60.35, CRATE_TOP.x, 5.72, CRATE_TOP.z, 24 - 2 * k);
      } else {                              // D: run for it - the camera drops off the crate with him
        if (!this.cutD) { this.cutD = true; this.closeup = false; dir.held(1.2); dir.cut(); mouse.setState('air', 0.08); g.audio?.sfx('jump'); }
        const u = clamp((t - 3.45) / 0.62), e = u;
        mouse.root.position.set(lerp(CRATE_TOP.x, START.x, e), lerp(CRATE_TOP.y, 0, u * u) + Math.sin(u * Math.PI) * 1.4, lerp(CRATE_TOP.z, START.z, e));
        mouse.root.rotation.y = lerp(mouse.root.rotation.y, START.heading, 0.2);
        g.mparams.u = u; g.mparams.vy = 1 - 2 * u; g.groundY = u > 0.7 ? 0 : CRATE_TOP.y;
        if (u >= 1 && !this.landed) { this.landed = true; mouse.setState('run', 0.06); mouse.land(1); g.fx.dust(START.x, 0, START.z, 6, 3); g.audio?.sfx('land', 1); dir.impact(0.22, R.dutch, 0.5); }
        const k = ease.inOutCubic(clamp((t - 3.45) / 1.1));
        dir.free(lerp(-98.5, START.x - 6.2, k), lerp(8.6, 2.9, k) + Math.sin(k * Math.PI) * 1.2, lerp(-68.5, START.z, k), lerp(CRATE_TOP.x, START.x + 6, k), lerp(5, 2.2, k), lerp(CRATE_TOP.z, START.z, k), lerp(34, 40, k), R.dutch * 0.05 * Math.sin(k * Math.PI));
      }
      // the cook who spots him
      HP.stand(sp, t);
      const seen = smooth((t - 1.3) / 0.35);
      sp.headP = 0.75 * seen; sp.bend = 0.3 * seen; sp.eye = 1 + 0.45 * seen; sp.brow = -0.7 * seen; sp.mouth = t > 1.9 ? 1.1 : 0.2 * seen; sp.aLp = lerp(sp.aLp, 1.4, seen); sp.aRp = lerp(sp.aRp, 1.4, seen); sp.aLt = 1.05 * seen; sp.aRt = -1.05 * seen; sp.aLa = 0.1; sp.aRa = 0.1; sp.aLe = lerp(sp.aLe, 1.85, seen); sp.aRe = lerp(sp.aRe, 1.85, seen);      // hands flung up and out: the face stays in view
      sp.headR = t > 1.9 ? Math.sin(t * 40) * 0.05 : 0; sp.y = t > 1.9 ? Math.abs(Math.sin(t * 14)) * 0.6 : 0;
      spotter.apply();
    },
    onExit(g) { this.landed = false; mouse.override = null; mouse.cheeseVisible = true; wedge.visible = false; dir.blend(0.45); g.audio?.scene('chase'); },
  });
  clips.push(intro);

  // =================================================================== RUN 1: north aisle -> up onto the prep table -> knives
  const T0 = P1.plats[3].s0, END1 = P1.length;
  const K1 = T0 + 29, HURDLE = T0 + 43, K2 = T0 + 57, DUCK = T0 + 71, K3 = T0 + 86;
  const run1 = new RunClip(game, {
    name: 'table', path: P1, speed: SPEED,
    camKeys: [
      { s: 0, dist: 5.2, height: 2.0, ahead: 6, lookY: 2.3, fovH: 42 },                      // low and tight between the stoves and the table
      { s: 14, dist: 6.2, height: 2.9, ahead: 6, lookY: 2.2 },
      { s: P1.lockFrom, dist: 6.8, height: 3.6, ahead: 6, lookY: 2.4 },
      { s: T0 - 4, dist: 8.4, height: 5.6, ahead: 6.5, lookY: 2.4, fovH: 43 },                // crane up as he climbs: the whole table opens out ahead
      { s: T0 + 9, dist: 6.3, height: 3.1, ahead: 7, lookY: 1.8 },
      { s: K1 + 6, dist: 6.0, height: 2.7, ahead: 7, lookY: 1.9 },
      { s: HURDLE + 4, dist: 6.6, height: 3.5, ahead: 7, lookY: 1.9 },
      { s: K2 + 4, dist: 6.0, height: 2.8, ahead: 7, lookY: 2.0 },
      { s: DUCK, dist: 6.4, height: 2.6, ahead: 7, lookY: 1.7 },
      { s: K3, dist: 6.5, height: 3.3, ahead: 7, lookY: 2.2 },
      { s: END1, dist: 6.0, height: 2.4, ahead: 7, lookY: 3.9, fovH: 44 },                    // drop low: the chef towers at the end of the table
    ],
    onCam(g, c, cam) {
      camLife(g, c, cam);
      // the first knife: a quick look up the table at the chef winding up, focus thrown onto him, then back to the hero
      for (let i = 0; i < chef.knives.length; i++) {
        const k = chef.knives[i]; if (k.off || k.glanced) continue;
        const tti = (k.sHit - c.s) / c.speed;
        if (tti < 1.36 && tti > 1.0) { k.glanced = true; if (i === 0 || R.glance2) { const h = chef.hand; dir.glance(h.x - 2, h.y - 2, h.z, i === 0 ? 0.6 : 0.44, i === 0 ? 0.4 : 0.3, i === 0 ? 9 : 5); g.audio?.sfx('whoosh'); } }
      }
      if (dir.glanceK > 0.05) { g.dofWant = 0.4 * dir.glanceK; const h = chef.hand; g.focusAt(lerp(mouse.root.position.x, h.x, dir.glanceK), h.y, h.z); }
    },
    onEnter(g) { for (const k of chef.knives) k.glanced = false; mouse.lookBack = 0; bowlT.on = false; placeBowl(-9); chef.script = null; chef.ik = null; chef.mode = 'rage'; mouse.cheeseVisible = true; wedge.visible = false; handA.script = null; handB.script = null; },
  });
  { const b = new Builder(), f = P1.at(HURDLE, {}); PR.baguette(b, f.x, f.y, f.z, { len: 7.2, ry: f.heading + 0.08 });
    run1.hazards.push(new Obstacle(game, { sHit: HURDLE, kind: 'low', h: 0.85, mesh: b.mesh(VPBR) })); }
  { const b = new Builder(), f = P1.at(DUCK, {});
    b.push([f.x, f.y, f.z], [0, f.heading, 0]);
    b.add(G.cyl(0.14, 0.14, 9.6, 8), { pos: [0, 4.4, 0], rot: [0, 0, Math.PI / 2], color: 0x2b2b2e, rough: 0.5, metal: 0.8 });
    for (const sx of [-4.6, 4.6]) { b.add(G.cyl(0.2, 0.2, 4.4, 8), { pos: [sx, 2.2, 0], color: 0x2b2b2e, rough: 0.5, metal: 0.8 }); b.add(G.cyl(0.7, 0.8, 0.25, 12), { pos: [sx, 0.12, 0], color: 0x2b2b2e, rough: 0.5, metal: 0.8 }); }
    for (let i = 0; i < 8; i++) {
      const x = -3.5 + i * 1.0, len = 2.3 + (i % 3) * 0.3;
      b.add(G.cyl(0.03, 0.03, 0.5, 4), { pos: [x, 4.15, 0], color: 0xd9cdb5, rough: 0.8 });
      if (i % 3 === 1) { for (let k = 0; k < 4; k++) PR.garlic(b, x + (k % 2 ? 0.15 : -0.15), 3.3 - k * 0.55, (k % 2 ? 0.12 : -0.12), 0.9); }
      else b.add(G.capsule(0.42, len - 0.84, 10, 5), { pos: [x, 3.9 - len / 2, 0], color: i % 2 ? 0x8c2a22 : 0x7a231d, rough: 0.5, paint: (px, py, pz, nx, ny, nz, c) => { if (Math.sin(py * 15 + px * 9) * Math.sin(pz * 13 + py * 4) > 0.5) c.setRGB(0.82, 0.68, 0.62); } });
    }
    b.pop();
    run1.hazards.push(new Obstacle(game, { sHit: DUCK, kind: 'high', mesh: b.mesh(VPBR) })); }
  for (const [sHit, count] of [[K1, 1], [K2, 1], [K3, 2]]) {
    const k = new KnifeHazard(game, { sHit, count: 2, source: () => chef.source() });      // every throw CAN be a double: which one is, changes per run
    k.count = count; if (count === 2) k.type = 'knife2';
    run1.hazards.push(k); chef.knives.push(k);
  }
  run1.events.push({ s: T0 + 2, fn: (g) => { const hp = chef.headPos(V(0, 0, 0)); g.say('TOPO!!!', hp.x - 6, hp.y + 2, hp.z, { life: 1.4, size: 1.1, kind: 'shout big' }); g.audio?.voice('chef', 'TOPO!!!', 1.3); dir.shake(0.25); } });
  run1.events.push({ s: T0 + 3, fn: (g, c) => g.setCheckpoint(c, T0 + 3) });
  run1.events.push({ s: K2 + 6, fn: (g, c) => g.setCheckpoint(c, K2 + 6) });
  line(run1, 6, 15, 0); line(run1, 18, 24, 1); line(run1, 27, P1.lockFrom - 1, -1);
  line(run1, T0 + 6, T0 + 20, 0); arc(run1, HURDLE, 0, 6.5, 2.4); line(run1, HURDLE + 5, K2 - 7, -1); line(run1, K2 + 5, DUCK - 4, 1); line(run1, DUCK - 1.5, DUCK + 2.5, 0, 2); line(run1, DUCK + 6, K3 - 6, 0);
  clips.push(run1);

  // =================================================================== THE BOWL (cine)
  // One clock (tb) drives the chef + bowl from a second before the run ends until the bowl is trapped over the hero.
  const bowlT = { on: false, tb: -9 };
  const BOWL_HIGH = V(L.chef.x - 3.2, 28.5, L.tableZ), M_STOP = V(P1.at(END1, {}).x + 3.6, T, L.tableZ);
  const EDGE = V(M_STOP.x + 2.6, T, L.A.z1 - 0.2), LAND = P2.at(0, {}), BOWL_FLOOR = V(LAND.x + 4.5, 0, LAND.z - 3.2);
  const bowlPos = V(0, 0, 0);
  function placeBowl(tb) {
    // returns the bowl's position; orientation: 0 = right way up, PI = upside down
    let flip = 0;
    if (tb < -1.0) { bowlPos.copy(BOWL_REST); flip = Math.PI; bowl.rotation.set(flip, 0, 0); bowl.position.copy(bowlPos).setY(T + BOWL_H); return; }
    if (tb < -0.3) { const u = ease.inOutCubic((tb + 1.0) / 0.7); bowlPos.lerpVectors(BOWL_REST, BOWL_HIGH, u); flip = Math.PI * (1 - u); }
    else if (tb < 0.06) { bowlPos.copy(BOWL_HIGH); bowlPos.y += 1.2 * ease.outCubic((tb + 0.3) / 0.36); flip = 0; }
    else if (tb < 0.32) { const u = ease.inCubic((tb - 0.06) / 0.26); bowlPos.lerpVectors(V(BOWL_HIGH.x, BOWL_HIGH.y + 1.2, BOWL_HIGH.z), M_STOP, u); flip = 0; }
    else { bowlPos.copy(M_STOP); flip = 0; }
    bowl.position.copy(bowlPos); bowl.rotation.set(flip, 0, 0);
  }
  function chefBowl(p, tb) {
    // pose while he grabs the bowl, hoists it and brings it down
    const up = smooth((tb + 1.0) / 0.6), slam = tb > 0.06 ? ease.inCubic(clamp((tb - 0.06) / 0.26)) : 0, hold = clamp((tb - 0.32) / 0.2);
    p.bend = 0.2 * (1 - up) + 0.5 * slam + 0.05; p.lean = -0.12 * up * (1 - slam) + 0.3 * slam; p.y -= 2.6 * slam; p.twist = 0.15 * up * (1 - slam);
    p.brow = 1; p.mouth = tb > 0.32 ? 0.9 : 0.5 + 0.3 * Math.sin(tb * 30); p.eye = 1.15; p.headP = 0.1 + 0.15 * slam;
    p.aRp = 0.9; p.aRe = 1.2; p.aRa = 0.3;
  }
  const bowlCine = new CineClip(game, {
    name: 'bowl', dur: 3.25, bars: true,
    onEnter(g) {
      bowlT.on = true; g.player.reset(0); this.f = {}; this.clang = this.said1 = this.said2 = this.cutA = this.cutB = this.cutC = this.landed = this.off = false;
      mouse.setState('run', 0.05); dir.held(1.1); dir.blend(0.22); chef.mode = 'bowl'; g.audio?.duck(0.6); this.vx = (R.v[1] - 0.5) * 2;
    },
    onUpdate(g, c, t, dt) {
      bowlT.tb = t;
      const mp = mouse.root.position, f0 = P1.at(END1, this.f);
      if (t < 0.32) {
        const u = ease.outQuad(t / 0.32);
        mp.set(lerp(f0.x, M_STOP.x, u), T, L.tableZ); mouse.root.rotation.y = f0.heading; g.groundY = T;
        if (t > 0.12) mouse.setState('freeze', 0.08);
        g.mparams.runRate = 20 * (1 - u);
      } else if (t < 1.05) {
        if (!this.clang) { this.clang = true; dir.impact(0.7, 1, 0.8); g.stop(0.07); g.audio?.sfx('pot'); g.fx.ring(M_STOP.x, T, M_STOP.z, 8); g.fx.dust(M_STOP.x, T, M_STOP.z, 10, 6); g.fx.chunks(M_STOP.x, T + 1, M_STOP.z, 14, [0.25, 0.6, 0.15], 8, 0.4); g.fx.chunks(M_STOP.x, T + 1, M_STOP.z, 6, [0.8, 0.1, 0.05], 8, 0.4); g.audio?.sfx('clang', 1.2); navigator.vibrate?.(40); mouse.setState('run', 0.05); }
        mp.copy(M_STOP); g.mparams.runRate = 0;
        if (t > 0.5 && !this.said1) { this.said1 = true; const hp = chef.headPos(V(0, 0, 0)); const ln = pick(['PRESO!', 'TI HO!', 'ECCOTI!'], 4); g.ui.bubble(ln, 0.62, 0.2, { life: 0.5, size: 1.05 }); g.audio?.voice('chef', ln + ' HA HA!', 1.1); }
      } else if (t < 2.2) {
        // the bowl grows legs
        const u = clamp((t - 1.18) / 0.95), e = ease.inQuad(u), lift = 0.55 * smooth((t - 1.05) / 0.12);
        const zig = Math.sin(u * Math.PI * 3) * 1.3 * (1 - u);
        const x = lerp(M_STOP.x, EDGE.x, e) + zig * 0.6, z = lerp(M_STOP.z, EDGE.z, e) + zig * 0.25;
        mp.set(x, T, z); g.mparams.runRate = t > 1.18 ? 30 : 0;
        if (t > 1.18) mouse.root.rotation.y = Math.atan2(EDGE.x - M_STOP.x + Math.cos(u * Math.PI * 3) * 3 * (1 - u), EDGE.z - M_STOP.z);
        bowl.position.set(x, T + lift + Math.abs(Math.sin(t * 30)) * 0.12, z); bowl.rotation.set(Math.sin(t * 26) * 0.07, 0, Math.cos(t * 22) * 0.07);
        if (t > 1.18 && Math.random() < 0.5) g.fx.dust(x, T, z, 1, 2, 0.5);
        if (t > 1.3 && !this.said2) { this.said2 = true; const hp = chef.headPos(V(0, 0, 0)); g.ui.bubble('EH?!', 0.3, 0.22, { life: 0.7, size: 1.1, kind: '' }); g.audio?.voice('chef', 'EH?!', 1.5); g.audio?.sfx('scurry'); }
      } else {
        // over the edge
        if (!this.off) { this.off = true; mouse.setState('tumble', 0.06); g.audio?.sfx('fall'); }
        const u = clamp((t - 2.2) / 0.78);
        mp.set(lerp(EDGE.x, LAND.x, u), T * (1 - u * u) + Math.sin(u * Math.PI) * 1.2, lerp(EDGE.z, LAND.z, u));
        mouse.root.rotation.set(u < 1 ? u * 9 : 0, lerp(mouse.root.rotation.y, LAND.heading, 0.12), 0); g.groundY = 0;
        const ub = clamp((t - 2.2) / 0.72);
        bowl.position.set(lerp(EDGE.x, BOWL_FLOOR.x, ub), (T + 0.5) * (1 - ub * ub) + Math.sin(ub * Math.PI) * 1.6, lerp(EDGE.z, BOWL_FLOOR.z, ub)); bowl.rotation.set(ub * 7, 0, ub * 3);
        if (ub >= 1 && !this.bowlHit) { this.bowlHit = true; bowlT.spin = 0; g.audio?.sfx('clang', 0.8); dir.impact(0.35, -1, 0.3); g.fx.sparks(BOWL_FLOOR.x, 0.2, BOWL_FLOOR.z, 8); }
        if (u >= 1 && !this.landed) { this.landed = true; mouse.root.rotation.set(0, LAND.heading, 0); mouse.setState('run', 0.08); mouse.land(1.5); g.fx.dust(LAND.x, 0, LAND.z, 8, 4); g.fx.ring(LAND.x, 0, LAND.z, 3); g.audio?.sfx('land', 1.4); dir.impact(0.25, 1, 0.5); }
      }
      // cameras
      const vx = this.vx;
      if (t < 0.34) {
        // 1: over the hero's shoulder, low on the steel: the chef and the bowl hang over him like a falling moon
        const k = ease.outCubic(t / 0.34);
        dir.free(M_STOP.x - 8.6 + 1.0 * k, T + 1.7 - 0.5 * k, L.tableZ + 2.3 + vx * 0.6, M_STOP.x + 4.5, T + 9.5 + 3.0 * (1 - k), L.tableZ, 50 - 3 * k, 0.05 * R.dutch);
        g.focusAt(bowl.position.x, bowl.position.y, bowl.position.z);
      } else if (t < 1.12) {
        // 2: CLANG - cut wide to the side: the whole gag in one frame (chef bent over the bowl, the bowl dead centre)
        if (!this.cutA) { this.cutA = true; dir.held(0.8); dir.cut(); }
        const k = ease.outCubic(clamp((t - 0.34) / 0.78));
        dir.free(M_STOP.x - 3.5 + vx * 2.5 + 0.8 * k, T + 6.2 - 0.6 * k, L.tableZ + 18.5 - 1.5 * k, M_STOP.x + 1.2, T + 4.4, L.tableZ, 41 - 2.5 * k, -0.02 * R.dutch);
        g.focusAt(M_STOP.x + 1, T + 3, L.tableZ);
      } else if (t < 2.25) {
        // 3: the bowl grows legs - from the corner of the table, high three-quarter, panning with it as it scuttles out from under his nose
        if (!this.cutB) { this.cutB = true; dir.held(1.2); dir.cut(); }
        const k = clamp((t - 1.12) / 1.13);
        dir.free(EDGE.x + 4.6 - vx * 0.8 - 0.8 * k, T + 5.6 - 0.6 * k, EDGE.z + 7.6, mp.x + 0.4, T + 1.5, mp.z - 0.6, 36 - 2 * k, 0.03 * R.dutch);
        g.focusAt(mp.x, T + 1.2, mp.z);
      } else {
        // 4: off the edge - floor level, he drops into frame and the bowl rings down beside him
        if (!this.cutC) { this.cutC = true; dir.held(1.3); dir.cut(); }
        dir.free(LAND.x - 5.5, 1.0, LAND.z + 4.5, mp.x, Math.max(1.2, mp.y * 0.75), mp.z, 48, -0.04 * R.dutch);
      }
    },
    onExit(g) { this.bowlHit = false; bowlT.on = false; bowlT.rest = true; chef.mode = 'rage'; chef.script = null; chef.ik = null; dir.blend(0.6); },
  });
  clips.push(bowlCine);

  // =================================================================== RUN 2: carts, things off the counter, the stool
  const D = P2.nearest(-58, L.aisleP), END2 = P2.length - 1.5;
  const C1 = 30, C2 = 53, C3 = 76, F1 = D + 16, F2 = D + 30, ROLL = D + 49, CRATE = D + 71, CHAIR = D + 94;
  const run2 = new RunClip(game, {
    name: 'floor', path: P2, speed: SPEED, s1: END2,
    camKeys: [
      { s: 0, dist: 5.4, height: 1.9, ahead: 6, lookY: 2.5, fovH: 43 },                      // down on the tiles with him
      { s: 12, dist: 6.3, height: 2.7, ahead: 6.5, lookY: 2.7 },
      { s: C2 - 6, dist: 6.6, height: 3.1, ahead: 6.5, lookY: 2.5 },
      { s: C3 - 4, dist: 5.8, height: 2.2, ahead: 6, lookY: 2.3 },                           // low for the slide under the banquet trolley
      { s: C3 + 10, dist: 6.2, height: 2.5, ahead: 6, lookY: 2.6 },
      { s: D - 30, dist: 8.2, height: 5.2, ahead: 5.5, lookY: 1.8, fovH: 43 },                // crane up over the corner: the pasta aisle opens out
      { s: D + 6, dist: 6.4, height: 2.8, ahead: 6, lookY: 2.9, side: 0.9, yaw: 0.12 },
      { s: ROLL - 4, dist: 6.1, height: 2.4, ahead: 6, lookY: 2.5, side: 0.7, yaw: 0.1 },
      { s: CRATE - 6, dist: 6.9, height: 3.3, ahead: 6, lookY: 3.1, side: 1.0, yaw: 0.13 },
      { s: CHAIR - 12, dist: 6.4, height: 2.8, ahead: 6, lookY: 2.9, side: 0.9, yaw: 0.12 },
      { s: CHAIR + 6, dist: 6.3, height: 2.9, ahead: 6, lookY: 2.2 },
      { s: END2, dist: 6.2, height: 2.1, ahead: 7, lookY: 4.6, fovH: 45 },                    // sinking as two giants loom up ahead
    ],
    onCam(g, c, cam) { camLife(g, c, cam, c.s > D - 4 && c.s < CHAIR ? 0.45 : 1); },
    onEnter(g) { mouse.lookBack = 0; handA.mode = 'idle'; handB.mode = 'idle'; handA.pan.visible = false; handB.pan.visible = false; this.arg = 0; setDoors(0); },
  });
  const carts = [new CartHazard(game, { sHit: C1, variant: 'A' }), new CartHazard(game, { sHit: C2, variant: 'truck', vCart: 11 }), new CartHazard(game, { sHit: C3, variant: 'low', vCart: 12, stopAt: C3 - 34 })];
  carts[2].onCrash = (g) => { dir.impact(0.6, R.dutch, 0.4); g.audio?.sfx('crash'); g.audio?.sfx('plates'); g.ui.toast('CRASH!', ''); };
  run2.hazards.push(...carts);
  const fallAlt = [
    [new FallHazard(game, { sHit: F1, item: 'tomato', aim: 'random' }), new FallHazard(game, { sHit: F1, item: 'garlic', aim: 'player', lockAt: 1.0 })],
    [new FallHazard(game, { sHit: F2, item: 'onion', aim: 'player', lockAt: 1.0 }), new FallHazard(game, { sHit: F2, item: 'tomato', aim: 'random' })],
  ];
  for (const pair of fallAlt) { pair[1].off = true; run2.hazards.push(...pair); }
  run2.hazards.push(new RollHazard(game, { sHit: ROLL }));
  run2.hazards.push(new FallHazard(game, { sHit: CRATE, item: 'crate', aim: 'player', lockAt: 1.05, fallT: 0.7, tele: 0.9 }));
  const chair = new ChairHazard(game, { sHit: CHAIR }); run2.hazards.push(chair);
  run2.events.push({ s: D - 8, fn: (g, c) => g.setCheckpoint(c, D - 8) });
  run2.events.push({ s: CRATE + 7, fn: (g, c) => g.setCheckpoint(c, CRATE + 7) });
  run2.events.push({ s: C1 - 22, fn: (g) => { const hp = shover.h.headPos(V(0, 0, 0)); const ln = pick(['ATTENZIONE!', 'LARGO!', 'PISTA!!', 'OCCHIO!'], 5); g.say(ln, hp.x, hp.y + 3, hp.z, { life: 1.2, size: 0.8 }); g.audio?.voice('waiter', ln); } });
  run2.events.push({ s: END2 - 32, fn: (g) => { g.say('È COLPA TUA!', L.corrX - 5, 20, 40, { life: 1.1, size: 0.8 }); g.audio?.voice('handA', 'E COLPA TUA!'); } });
  run2.events.push({ s: END2 - 15, fn: (g) => { g.say('NO! TUA!', L.corrX - 9, 17, 44, { life: 0.9, size: 0.75 }); g.audio?.voice('handB', 'NO! TUA!', 1.2); } });
  line(run2, 6, C1 - 9, 0); line(run2, C1 + 9, C2 - 8, 1); line(run2, C2 + 9, C3 - 8, -1); line(run2, C3 + 12, C3 + 26, 0);
  for (let s = D - 40; s < D - 2; s += 2.4) pk.add(run2, s, 0);
  line(run2, F1 + 5, F2 - 6, 0); arc(run2, ROLL, 0, 6.5, 2.5); line(run2, ROLL + 6, CRATE - 9, 1); line(run2, CRATE + 8, CHAIR - 9, 0); line(run2, CHAIR + 8, END2 - 14, 0);
  pk.add(run2, D - 22, 0, 1.4, true);
  clips.push(run2);

  // =================================================================== THE SILENCE (cine)
  const STOP = P3.at(4, {}), ARG = { ax: 59.0, az: 50.5, bx: 51.4, bz: 50.5 };
  // A has B backed against the wall: one fist in his collar, the rolling pin raised in the other. B has his hands up.
  // `argue.calm` goes 0 -> 1 as they notice the mouse and both slowly turn their heads.
  const argue = { calm: 0 };
  function arguePose(t, calm) { argue.calm = calm; }
  const poseA = (p, t) => {
    const calm = argue.calm, k = 1 - calm;
    p.bend = 0.12; p.lean = 0.1; p.y = -0.5; p.lLp = 0.35; p.lLk = 0.5; p.lRp = -0.3; p.lRk = 0.1;                      // weight on the front foot
    p.aLp = 2.35 + 0.12 * Math.sin(t * 13) * k; p.aLt = 0.35; p.aLa = 0.25; p.aLe = 0.75 + 0.2 * Math.sin(t * 13 + 1) * k; p.gripL = 1;      // the pin, raised high on the far side
    p.aRp = 1.4; p.aRe = 0.4; p.aRa = 0.05; p.gripR = 1;                                                              // (the near hand is put on the collar by IK)
    p.brow = 1; p.mouth = k * (0.6 + 0.4 * Math.sin(t * 17)); p.eye = 1.1; p.headP = 0.08;
    if (calm > 0) { lookAt(handA.h, mouse.root.position, calm); p.brow = lerp(1, -0.2, calm); p.eye = 1 + 0.25 * calm; }
  };
  const postA = (h) => { h.reach(-1, V(ARG.bx + 2.2, 19.4, ARG.bz - 0.4), V(ARG.ax - 2, 12, ARG.az - 9)); };
  const poseB = (p, t) => {
    const calm = argue.calm, k = 1 - calm, sh = Math.sin(t * 21) * 0.02 * k;
    p.lean = -0.1; p.bend = -0.06; p.y = 0.35; p.tilt = sh; p.lLa = -0.35; p.lRa = -0.35;                              // up on his toes, flat against the wall
    p.aRp = 1.4; p.aRt = -1.05; p.aRa = 0.1; p.aRe = 1.9;                                                             // far hand in the air
    p.aLp = 1.0; p.aLe = 1.2; p.aLa = 0.1; p.gripL = 0.8;                                                             // (the near hand clutches the fist at his collar, by IK)
    p.brow = -0.8; p.eye = 1.35; p.mouth = k * (0.35 + 0.4 * Math.abs(Math.sin(t * 11))); p.headP = -0.18; p.headR = 0.1 * k;
    if (calm > 0) { lookAt(handB.h, mouse.root.position, calm); p.brow = -0.3; }
  };
  const postB = (h) => { h.reach(1, V(ARG.bx + 3.3, 18.0, ARG.bz - 1.0), V(ARG.bx + 1.5, 11, ARG.bz - 8)); };
  const placeArgue = () => {
    handA.h.root.position.set(ARG.ax, 0, ARG.az); handA.h.root.rotation.y = -Math.PI / 2; handB.h.root.position.set(ARG.bx, 0, ARG.bz); handB.h.root.rotation.y = Math.PI / 2;
    handA.mode = 'idle'; handB.mode = 'idle'; handA.pan.visible = false; handB.pan.visible = false; pin.visible = true;
    handA.h.ikOff(1); handA.h.ikOff(-1); handB.h.ikOff(1); handB.h.ikOff(-1);
    handA.script = poseA; handB.script = poseB; handA.post = postA; handB.post = postB;
  };
  const silence = new CineClip(game, {
    name: 'silence', dur: 3.0, bars: true,
    onEnter(g) { this.f0 = P2.at(END2, {}); g.player.reset(0); mouse.setState('slide', 0.08); this.cut1 = this.cut2 = this.cut3 = this.go = this.gulp = false; placeArgue(); dir.held(1.1); dir.blend(0.3); g.audio?.scene('silence'); g.audio?.sfx('skid'); },
    onUpdate(g, c, t, dt) {
      const mp = mouse.root.position, f0 = this.f0, vx = (R.v[2] - 0.5) * 2;
      if (t < 0.5) {            // 1: skid to a halt, low behind him, under two giants
        const u = ease.outCubic(t / 0.5);
        mp.set(lerp(f0.x, STOP.x, u), 0, lerp(f0.z, STOP.z, u)); mouse.root.rotation.y = STOP.heading; g.mparams.u = 0.3;
        if (Math.random() < 0.6) g.fx.dust(mp.x, 0, mp.z + 0.5, 1, 2.5, 0.6);
        if (t > 0.38) mouse.setState('freeze', 0.1);
        arguePose(t, 0);
        dir.free(64.6 - 0.5 * u, 1.8 - 0.3 * u, 35.4 + 0.8 * u, 56, 11 + 1.5 * u, ARG.az, 50 - 2 * u, 0.04 * R.dutch); g.focusAt(54.4, 14, ARG.az);
      } else if (t < 1.5) {     // 2: dead side-on - the grip on the collar, the raised pin, the hand in the air. A slow push ... and both heads turn
        if (!this.cut1) { this.cut1 = true; dir.held(0.35); dir.cut(); }
        arguePose(t, smooth((t - 0.82) / 0.42)); g.focusAt(54.4, 20, ARG.az);
        const k = ease.inOutQuad((t - 0.5) / 1.0);
        dir.free(54.3 + vx * 1.2, lerp(9, 12.5, k), lerp(26.4, 30.5, k), 54.4, lerp(13.5, 16.5, k), ARG.az, 44 - 3 * k);
      } else if (t < 2.3) {     // 3: one very small mouse. The corridor stretches away behind him; he swallows
        if (!this.cut2) {
          this.cut2 = true; dir.held(0.4); dir.cut(); dir.vertigo(13, 0.8); mouse.root.rotation.y = Math.atan2(ARG.ax - STOP.x, ARG.az - STOP.z);
          mouse.override = (p) => { const u = clamp((c.t - 1.5) / 0.8), gu = Math.sin(clamp((u - 0.45) / 0.3) * Math.PI); p.lookY = 0.55; p.headP += -0.22 + 0.2 * gu; p.eye = 1.5 + 0.1 * u; p.brow = -0.6; p.mouth = 0.5 * (1 - smooth(u / 0.35)) + 0.12 * gu; p.earB = lerp(-0.25, 0.75, smooth((u - 0.3) / 0.5)); p.earS = 0.3 * u; p.squash = 1 - 0.07 * smooth((u - 0.3) / 0.5); };
        }
        if (t > 1.86 && !this.gulp) { this.gulp = true; g.audio?.sfx('gulp'); }
        arguePose(t, 1);
        const k = (t - 1.5) / 0.8;
        dir.free(STOP.x - 3.1 + 0.2 * k, 1.5, STOP.z + 3.6, STOP.x, 1.25, STOP.z, 22 - k);
      } else {                  // 4: GET HIM - low, wide and suddenly very hand-held
        if (!this.cut3) {
          this.cut3 = true; dir.held(1.8); dir.cut(); pin.visible = false; handA.script = null; handB.script = null; handA.post = null; handB.post = null; handA.h.ikOff(1); handA.h.ikOff(-1); handB.h.ikOff(1); handB.h.ikOff(-1);
          handA.startChase(P3, 10, 6.8); handB.startChase(P3, 10.5, 10.4);
          { const ln = pick(['PRENDILO!!!', 'ACCHIAPPALO!!', 'ADDOSSO!!!'], 1); g.ui.bubble(ln, 0.5, 0.2, { life: 0.9, size: 1.05, kind: 'shout big' }); g.audio?.voice('handA', ln, 1.3); } g.audio?.scene('chase2'); dir.impact(0.45, R.dutch); g.audio?.sfx('stomp');
          mouse.override = null; mouse.setState('run', 0.08);
        }
        const u = clamp((t - 2.3) / 0.7);
        mouse.root.rotation.y = lerp(mouse.root.rotation.y, STOP.heading, 0.3); g.mparams.runRate = 26;
        dir.free(63.2 - 0.4 * u, 2.0 + 0.4 * u, 61 + 1.5 * u, 59.5, 7.5 - 0.8 * u, 46, 52 + 3 * u, -0.05 * R.dutch);
      }
    },
    onExit(g) { mouse.override = null; dir.blend(0.35); },
  });
  clips.push(silence);

  // =================================================================== RUN 3: the corridor, frying pans (camera looks back at him)
  const PAN = [22, 39, 55, 70], END3 = 87;
  const run3 = new RunClip(game, {
    name: 'corridor', path: P3, speed: SPEED, s0: 4, s1: END3,
    camKeys: [
      { s: 0, dist: 6.8, height: 1.9, ahead: 5, lookY: 5.6, yaw: Math.PI, fovH: 56, follow: 0.5, vmax: 88 },
      { s: PAN[0] - 4, dist: 7.4, height: 2.2, ahead: 5, lookY: 6.2, yaw: Math.PI, fovH: 58, follow: 0.5, vmax: 88 },
      { s: PAN[1] + 8, dist: 7.9, height: 2.3, ahead: 5, lookY: 5.8, yaw: Math.PI, fovH: 59, follow: 0.5, vmax: 88 },
      { s: PAN[2] + 6, dist: 7.2, height: 2.0, ahead: 5, lookY: 6.2, yaw: Math.PI, fovH: 60, follow: 0.5, vmax: 88 },
      { s: END3, dist: 7.6, height: 2.2, ahead: 5, lookY: 6.2, yaw: Math.PI, fovH: 58, follow: 0.5, vmax: 88 },
    ],
    onCam(g, c, cam) { const d0 = cam.dist, h0 = cam.height; camLife(g, c, cam, 0.5); cam.dist = Math.max(cam.dist, d0 - 0.5); cam.height = Math.min(cam.height, h0 + 0.15); },
    onEnter(g) {
      setDoors(0); pin.visible = false; handA.script = null; handB.script = null; handA.post = null; handB.post = null;
      if (handA.mode !== 'chase') { handA.startChase(P3, this.s - 2, 4.5); handB.startChase(P3, this.s - 2.5, -4.5); }
      handA.side = -1; handB.side = 1; handA.swing = null; handB.swing = null;
      mouse.override = (p) => { p.eye = 1.4; p.brow = -0.5; p.mouth = 0.15; p.lookY = 0.35; p.headP -= 0.12; };      // (his jaws are full of cheese: they cannot gape)
    },
  });
  const pans = [new PanHazard(game, { sHit: PAN[0], who: handA }), new PanHazard(game, { sHit: PAN[1], who: handB }), new PanHazard(game, { sHit: PAN[2], who: handA, lockAt: 0.52, tele: 0.52 })];
  run3.hazards.push(...pans);
  { const a = new PanHazard(game, { sHit: PAN[3], who: handA, lockAt: 0.55, tele: 0.55 }), b = new PanHazard(game, { sHit: PAN[3], who: handB, lockAt: 0.55, tele: 0.55, type: 'pan2' });
    // the finale: both at once - A takes his lane, B takes the one next to it
    b.pickLanes = (lane, rng) => [lane === 0 ? (rng() < 0.5 ? -1 : 1) : -lane];
    a.pickLanes = (lane) => [lane];
    run3.hazards.push(a, b); pans.push(a, b); }
  run3.events.push({ s: PAN[0] + 9, fn: (g) => { if (R.v[4] < 0.6) { const hp = handB.h.headPos(_hp); const ln = pick(['FERMO!', 'TOPACCIO!', 'VIENI QUA!'], 0); g.say(ln, hp.x, hp.y + 3, hp.z, { life: 0.9, size: 0.8 }); g.audio?.voice('handB', ln, 1.1); } } });
  run3.events.push({ s: PAN[2] + 7, fn: (g) => { if (R.v[5] < 0.6) { const hp = handA.h.headPos(_hp); const ln = pick(['ADESSO!', 'INSIEME!', 'ORA!!'], 2); g.say(ln, hp.x, hp.y + 3, hp.z, { life: 0.8, size: 0.85 }); g.audio?.voice('handA', ln, 1.2); } } });
  run3.events.push({ s: PAN[1] + 6, fn: (g, c) => g.setCheckpoint(c, PAN[1] + 6) });
  line(run3, 8, PAN[0] - 6, 0); line(run3, PAN[0] + 6, PAN[1] - 6, 1); line(run3, PAN[1] + 6, PAN[2] - 6, -1); line(run3, PAN[2] + 6, PAN[3] - 6, 0); line(run3, PAN[3] + 6, END3 - 2, 0);
  clips.push(run3);

  const diveScript = (p) => { p.bend = 1.15; p.lean = 0.55; p.y = -4.2; p.aLp = 2.9; p.aRp = 2.9; p.aLe = 0.1; p.aRe = 0.1; p.lLp = -0.7; p.lRp = -0.9; p.lLk = 0.5; p.lRk = 0.7; p.mouth = 1.1; p.brow = 1; p.eye = 1.3; p.headP = -0.7; };
  // =================================================================== THE DOORS (cine)
  const doorsCine = new CineClip(game, {
    name: 'doors', dur: 1.0, bars: true, dof: 0.6,
    onEnter(g) { this.f0 = P3.at(END3, {}); mouse.override = null; mouse.lookBack = 0; mouse.setState('hero', 0.08); g.player.reset(0); dir.held(1.5); dir.cut(); this.bam = this.cutB = this.cutC = false; g.audio?.sfx('jump'); g.audio?.scene('finale'); },
    onUpdate(g, c, t, dt) {
      const f0 = this.f0, mp = mouse.root.position, sd = R.v[3] < 0.5 ? -1 : 1;
      // the leap through the doors: real speed for the take-off, then the world slows right down
      g.slowTarget = t < 0.07 ? 1 : 0.26;
      const u = clamp(t / 1.0), z = lerp(f0.z, K.z1 + 6.5, u);
      mp.set(f0.x, 2.6 * Math.sin(u * Math.PI * 0.85) + 0.3, z); mouse.root.rotation.set(0, f0.heading, 0); g.groundY = 0;
      const open = clamp((z - (K.z1 - 6)) / 4);
      setDoors(ease.outBack(open) * 1.5);
      if (open > 0 && !this.bam) { this.bam = true; dir.impact(0.6, sd, 0.3); g.stop(0.05); g.flash = 0.9; g.audio?.sfx('doors'); g.audio?.sfx('door'); g.fx.dust(f0.x, 0, K.z1, 12, 8, 1.2); }
      // the two hands dive after him
      for (const h of [handA, handB]) {
        h.script = diveScript;
        h.h.ikOff(1); h.h.ikOff(-1);
        const r = h.h.root; r.position.z = Math.min(r.position.z + 11 * dt, K.z1 - 10);
        h.pan.position.y += 7 * dt; h.pan.position.z += 9 * dt; h.pan.rotation.x += 10 * dt;
      }
      const zOpen = K.z1 - 6, uOpen = clamp((zOpen - f0.z) / (K.z1 + 6.5 - f0.z));
      if (u < uOpen * 0.92) {
        // 1: on the floor beside him as he takes off - the doors rushing up ahead, the cooks lunging in behind
        const k = u / Math.max(0.01, uOpen * 0.92);
        dir.free(f0.x + sd * (4.6 - 0.5 * k), 0.9 + 0.3 * k, z - 2.6 + 0.6 * k, f0.x - sd * 0.2, 2.1 + 0.5 * k, z + 1.5, 54, sd * 0.06);
        g.focusAt(mp.x, mp.y + 1, mp.z);
      } else if (u < uOpen + (1 - uOpen) * 0.55) {
        // 2: from the dining-room side, down on the floor - the doors burst open straight at the lens and he comes through at us
        if (!this.cutB) { this.cutB = true; dir.held(0.9); dir.cut(); }
        const k = clamp((u - uOpen * 0.92) / (uOpen * 0.08 + (1 - uOpen) * 0.55));
        dir.free(f0.x - sd * (1.1 - 0.5 * k), 0.8 + 0.5 * k, K.z1 + 6.8 - 1.2 * k, lerp(f0.x, mp.x, 0.75), lerp(3.2, mp.y + 0.45, 0.8), lerp(K.z1 - 2, mp.z, 0.75), lerp(32, 19, ease.outCubic(k / 0.6)), -sd * 0.03);
        g.focusAt(mp.x, mp.y + 1, mp.z);
      } else {
        // 3: with him in the air - close, drifting round as he sails through; the kitchen falls away behind
        if (!this.cutC) { this.cutC = true; dir.held(0.6); dir.cut(); }
        const k = clamp((u - (uOpen + (1 - uOpen) * 0.55)) / ((1 - uOpen) * 0.45));
        dir.free(mp.x + sd * (2.6 - 1.6 * k), mp.y + 0.5 + 0.3 * k, mp.z + 4.4 - 0.6 * k, mp.x, mp.y + 0.75, mp.z, 30 - 2 * k, sd * 0.05 * (1 - k));
      }
    },
    // act 2 picks the film up from here: hand the clock back unless this really is the last shot (then the freeze-frame holds)
    onExit(g) { const last = g.ci >= g.clips.length - 1; g.slowTarget = last ? 0.2 : 1; if (!last) dir.blend(0.5); },
  });
  clips.push(doorsCine);
  // ACT 2 (the dining room and beyond) appends its own clips here: src/game/level2.js
  // the dining room is built but not yet up to the look of act 1: it only plays when asked for (?act2=1)
  const act2 = (game.app.params?.has('act2') ? extendLevel(game, { clips, P3, END3, V, chasers: [handA, handB], doorsCine }) : null) || {};

  // =================================================================== surprise background business
  const nerves = { t: 2 };
  const mx = () => mouse.root.position.x;
  const boil = (cook, x) => ({ clip: run1, on: true, done: false, live: 0, x: cook.h.root.position.x, when: (g) => mx() > cook.h.root.position.x - 30 + x,
    fn(g, gg) { gg.live = 1.5; g.audio?.sfx('sizzle'); g.audio?.sfx('pot'); const hp = cook.h.headPos(_hp); const ln = pick(['LA PASTA!', 'IL SUGO!', 'BRUCIA!'], 3); g.say(ln, hp.x, hp.y + 3, hp.z, { life: 1.0, size: 0.7 }); g.audio?.voice('cook', ln); },
    tick(g, gg) { if (Math.random() < 0.55) g.fx.steam(gg.x + 5.5, L.hot.top + 2.2, L.hot.z1 - 5, 2, 1.2); } });
  const gags = [
    boil(cooks[0], 0), boil(cooks[2], -4),
    // a flambe goes up off the saute pan
    { clip: run1, on: true, done: false, live: 0, when: () => mx() > cooks[1].h.root.position.x - 36,
      fn(g, gg) { gg.live = 0.5; const r = cooks[1].h.root.position; g.fx.flare(r.x, L.hot.top + 3, L.hot.z1 - 4.5, 16, 1.5); g.audio?.sfx('sizzle'); g.audio?.sfx('whoosh'); },
      tick(g) { const r = cooks[1].h.root.position; if (Math.random() < 0.7) g.fx.flare(r.x + (Math.random() - 0.5) * 2, L.hot.top + 4, L.hot.z1 - 4.5, 4, 1.2); } },
    // somebody drops a tray: crockery skitters out across the aisle ahead
    { clip: run2, on: true, done: false, live: 0, s: 0, when: (g, c) => c.s > gags[3].s,
      fn(g, gg) { const f = P2.at(gg.s + 24, {}), sd = R.side; const x = f.x + f.rx * sd * 7, z = f.z + f.rz * sd * 7; g.fx.shards(x, 2.5, z, 18, 9); g.fx.dust(x, 0, z, 6, 4); g.audio?.sfx('plates'); g.audio?.sfx('glass'); dir.shake(0.12); const ln = pick(['I PIATTI!!', 'NOOO!', 'MADONNA!'], 0); g.say(ln, x, 16, z, { life: 1.0, size: 0.75 }); g.audio?.voice('waiter', ln, 1.1); } },
    // the pass: an order is up
    { clip: run2, on: true, done: false, live: 0, s: 0, when: (g, c) => c.s > gags[4].s, fn(g) { g.audio?.sfx('bell'); const ln = pick(['SERVIZIO!', 'TAVOLO SEI!', 'VIA! VIA!'], 2); g.say(ln, mx() + 14, 22, L.pass.z0, { life: 1.0, size: 0.7 }); g.audio?.voice('cook', ln); } },
    // a pan of oil catches further down the line as he drops off the table
    { clip: run2, on: true, done: false, live: 0, s: 0, when: (g, c) => c.s > gags[5].s, fn(g, gg) { gg.live = 0.4; g.audio?.sfx('chop'); }, tick() {} },
  ];

  // =================================================================== shared per-frame work
  // title: the hero himself, up on the crate with the kitchen at work behind him, eyeing the camera
  const titleShot = (g, t) => {
    const a = t * 0.25;
    dir.held(0.5);
    dir.free(-103.5 + Math.sin(a) * 0.25, 6.15 + Math.sin(t * 0.4) * 0.06, -58.2, -100.2, 6.05, -62.0, 22);
    mouse.root.position.copy(CRATE_TOP); mouse.root.rotation.y = -0.5; mouse.setState('idle'); mouse.cheeseVisible = false; wedge.visible = true; g.groundY = CRATE_TOP.y;
    g.focusPoint?.set(CRATE_TOP.x, CRATE_TOP.y + 1.3, CRATE_TOP.z);
  };
  const update = (g, dt) => {
    const c = g.clip, play = g.state === 'play';
    // bowl + chef share one clock just before / during the bowl scene
    if (c === run1 && play) { bowlT.tb = (run1.s - END1) / SPEED; bowlT.on = bowlT.tb > -1.2; }
    if (bowlT.on && (c === run1 || c === bowlCine)) {
      const tb = bowlT.tb;
      if (c === run1 || tb < 0.32) placeBowl(tb);
      if (tb > -1.0 && !bowlT.salad && c === run1) { bowlT.salad = true; }
      chef.script = (p) => { lookAt(chef.h, mouse.root.position, 0.45); chefBowl(p, tb); };
      chef.ik = tb < 0.55 ? V(bowl.position.x + 1.6, bowl.position.y + (tb < -0.3 ? -BOWL_H * 0.5 * (1 - smooth((tb + 1) / 0.7)) : BOWL_H * 0.55), bowl.position.z + 1.2) : null;
      if (tb > -0.75 && tb < -0.4 && Math.random() < 0.6 && play) g.fx.chunks(bowl.position.x, bowl.position.y, bowl.position.z, 2, Math.random() < 0.7 ? [0.25, 0.6, 0.15] : [0.8, 0.1, 0.05], 3, 0.38);
    } else if (c !== bowlCine) { if (chef.script) { chef.script = null; chef.ik = null; } }
    if (c !== run1) bowlT.salad = false;
    // the bowl spinning down like a coin after the fall
    if (bowlT.spin !== undefined && bowlT.spin < 3) {
      bowlT.spin += dt; const k = Math.exp(-bowlT.spin * 1.6);
      bowl.position.set(BOWL_FLOOR.x, 0.1 + 0.9 * k * Math.abs(Math.sin(bowlT.spin * 9)), BOWL_FLOOR.z); bowl.rotation.set(Math.PI + 0.5 * k * Math.sin(bowlT.spin * 14), bowlT.spin * 3, 0.5 * k * Math.cos(bowlT.spin * 14));
    }
    chef.update(dt, SPEED, c === run1 ? run1.s : -999);
    for (const k of cooks) k.update(dt);
    shover.update(dt);
    if (c === run2) {
      const tti = (CHAIR - run2.s) / SPEED, vis = run2.s > CHAIR - 45 && run2.s < CHAIR + 30;
      if (vis && !jumper.placed) { const f = P2.at(CHAIR - 1.5, {}); jumper.place(f.x + f.rx * chair.side * 8.6, f.z + f.rz * chair.side * 8.6, f.heading - chair.side * Math.PI / 2); jumper.placed = true; }
      if (!vis) jumper.placed = false;
      jumper.update(dt, tti, vis);
      // the two kitchen hands arguing in the corridor ahead
      if (run2.s > END2 - 60) { if (handA.mode !== 'idle' || !handA.script) placeArgue(); arguePose(g.playTime, 0); }
    } else jumper.h.root.visible = false;
    const heroS = c === run3 ? run3.s : (c === doorsCine ? END3 + 2 : 4);
    handA.update(dt, heroS); handB.update(dt, heroS);
    spotter.root.visible = mouse.root.position.x < -60;
    if (play && c.type === 'run') {
      // surprise business in the background: a different handful every run
      for (const gg of gags) {
        if (gg.on && !gg.done && gg.clip === c && gg.when(g, c)) { gg.done = true; gg.fn(g, gg); }
        if (gg.live > 0) { gg.live -= dt; gg.tick?.(g, gg); }
      }
      // the hero's nerves: he keeps glancing over his shoulder at whoever is after him - never while he has a decision to make
      nerves.t -= dt;
      const busy = (c.lastHint && c.lastHint.length) || g.player.air || g.player.sliding || g.timeScale < 0.8;
      if (busy) { mouse.lookBack = 0; if (nerves.t < 0.45) nerves.t = 0.45; }
      else if (nerves.t < 0) {
        if (mouse.lookBack) { mouse.lookBack = 0; nerves.t = (c === run3 ? 1.2 : 3.2) + Math.random() * 2.4; }
        else if (c === run3 || (c === run2 && c.s > 12) || (c === run1 && c.s < T0 - 12 && c.s > 6)) { mouse.lookBack = Math.random() < 0.5 ? -1 : 1; nerves.t = 0.36 + Math.random() * 0.26; }
        else nerves.t = 1;
      }
    } else if (mouse.lookBack) mouse.lookBack = 0;
    crowd.update?.(dt, g); act2.update?.(g, dt);
  };

  return {
    clips, firstRun: 1, titleShot, update, hazards: clips.flatMap((c) => c.hazards || []), routes: { P1, P2, P3, ...(act2.routes || {}) },
    reroll(g) {
      const rng = g.rng;
      // the operator and the script both change their minds every run
      R.side = rng() < 0.5 ? -1 : 1; R.dutch = rng() < 0.5 ? -1 : 1; R.seed = rng() * 100; R.glance2 = rng() < 0.6; for (let i = 0; i < R.v.length; i++) R.v[i] = rng();
      // knives: which throw is the double, and when each one comes
      const dbl = rng() < 0.45 ? 1 : 2;
      chef.knives.forEach((k, i) => { k.count = i === dbl ? 2 : 1; k.type = i === dbl ? 'knife2' : 'knife'; k.sHit = k.sBase + (i === 2 ? rng.range(-2.5, 0.8) : rng.range(-2.4, 2.4)); });
      // carts: the trolley and the sack barrow swap places some nights
      { const sw = rng() < 0.5; carts[0].sBase = sw ? C2 : C1; carts[1].sBase = sw ? C1 : C2; carts[0].jitter(rng, 2.4); carts[1].jitter(rng, 2.4); }
      // the pasta counter: each spot plays one of two gags
      for (const pair of fallAlt) { const a = rng() < 0.5 ? 0 : 1; pair[a].off = false; pair[1 - a].off = true; pair[a].jitter(rng, 2.2); }
      // pans: who swings first, and on which count
      { const f = rng() < 0.5; pans[0].who = f ? handA : handB; pans[1].who = f ? handB : handA; pans[2].who = rng() < 0.5 ? handA : handB;
        for (let i = 0; i < 3; i++) { pans[i].pan = pans[i].who.pan; pans[i].jitter(rng, 2.2); }
        const j = rng.range(-2, 1.4); pans[3].sHit = pans[3].sBase + j; pans[4].sHit = pans[4].sBase + j; }
      // background business: a different handful, at different moments
      for (const gg of gags) { gg.on = rng() < 0.62; gg.done = false; gg.live = 0; }
      gags[3].s = rng.range(C3 + 12, D - 26); gags[4].s = rng.range(6, 22); gags[5].s = rng.range(C1 + 8, C2 - 8);
      if (!gags[0].on && !gags[1].on && !gags[2].on) gags[(rng() * 3) | 0].on = true;
      nerves.t = 2;
      for (const c of clips) for (const h of (c.hazards || [])) { h.failCount = 0; h.roll(g.rng); }
      bowlT.spin = undefined; bowlT.rest = false;
    },
    failAnim(g, kind) {
      const flat = kind === 'flat';
      mouse.override = null; mouse.setState(flat ? 'idle' : 'dazed', 0.05); mouse.squashExtra = flat ? 0.1 : 1;
      if (kind === 'splat') g.fx.chunks(mouse.root.position.x, 1, mouse.root.position.z, 12, [0.75, 0.06, 0.03], 6, 0.4);
    },
    failUpdate(g, kind, t) { if (kind === 'flat') mouse.squashExtra = t < 0.7 ? 0.1 : lerp(0.1, 1.15, ease.outElastic(clamp((t - 0.7) / 0.5))); },
    failReset(g) { mouse.root.rotation.set(0, mouse.root.rotation.y, 0); },
    resultsShot(g, dt) {},
  };
}
