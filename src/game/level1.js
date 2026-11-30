// LEVEL 1 - "La Cucina": the opening of the film, from the stolen cheese to the dining-room doors.
import * as THREE from 'three';
import { RunClip, CineClip } from './game.js';
import { buildRoutes, Path } from './path.js';
import { Builder, G, VPBR } from '../engine/pbr.js';
import * as PR from '../world/props.js';
import { HP } from '../world/human.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, damp, noise1 } from '../engine/util.js';
import { ThrowHazard } from './hazards.js';
import { CartHazard, FallHazard, RollHazard, ChairHazard, PanHazard } from './hazards2.js';
import { Chef, LineCook, Shover, Jumper, Chaser } from './actors.js';
import { buildCrowd } from '../world/crowd.js';
import { extendLevel } from './level2.js';
import { buildOpening, RUN1_KEY0 } from './opening.js';
import { buildStandoff } from './standoff.js';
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
  const cooks = [new LineCook(game, 'cookA', -32, -64.5, 'stir'), new LineCook(game, 'cookB', 4, -64.5, 'toss'), new LineCook(game, 'cookC', 41, -64.5, 'stir'), new LineCook(game, 'cookC', -56, -64.5, 'stir')];
  const crowd = buildCrowd(game);                 // the rest of the brigade: background workers going about their jobs (src/world/crowd.js)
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

  // =================================================================== INTRO (cine) + the title poster: staged and shot in opening.js
  const _hp = V(0, 0, 0);
  const opening = buildOpening(game, { P1, R, chef, crowd, cooks, wedge, setDoors });
  clips.push(opening.intro);

  // =================================================================== RUN 1: the chef after him - down the aisle, up onto the prep table, kitchen things flying
  // Shot the way the corridor is (run 3): the lens runs AHEAD of him and looks back, so his face is in the picture and so is
  // the man who is after him. On the table the camera rides above its north side and looks back across it: the chef pounds
  // along the south aisle, upper left of the frame, the hero comes at us lower right, and whatever the chef throws sails
  // over the hero's head and comes down in the bottom of the frame - in front of him, where the player reads it.
  const T0 = P1.plats[3].s0, END1 = P1.length;
  const TH = [T0 + 21, T0 + 39, T0 + 57, T0 + 74, T0 + 90];
  // what he may throw at each beat (the run picks, never the same thing twice): first a thing to step round, then a thing to
  // hop or step round, then the ones that take a jump or a slide, and last the one there is no way round
  const SLOT = [['ladle', 'mill', 'colander'], ['lid', 'tin', 'colander', 'mill'], ['pin', 'pan', 'tin'], ['pan', 'pin', 'lid'], ['salami', 'pin']];
  // ---- the chef's own road: from the delivery crate after him, round the west end of the table, down the south aisle beside it
  const CHEF0 = V(-92.6, 0, -64.4), CHEF_Z = -29.6;      // (CHEF0 = where the opening leaves him: MARK in opening.js)
  const CP = new Path([{ x: CHEF0.x, z: CHEF0.z }, { x: -84, z: -59.5, r: 5 }, { x: -67, z: -41, r: 8 }, { x: -57.5, z: CHEF_Z, r: 7 }, { x: 70, z: CHEF_Z }]);
  const CS_REF = CP.nearest(-50, CHEF_Z) + 50, ratX = (s) => P1.at(s, _rf).x, _rf = {};      // on the aisle: cs = CS_REF + x
  // (hero's s, chef's distance along his road): a standing start at the crate, 17 behind as the hero takes the table, closing to 11
  const CS_KEYS = [[0, 0], [4, 0.3], [8, 1.2], [12, 2.4], [18, 5.0], [P1.lockFrom, 8.5], [T0 + 14, CS_REF + ratX(T0 + 14) - 21], [END1 - 16, CS_REF + ratX(END1 - 16) - 14.5],
    [END1, CS_REF + ratX(END1) - 14], [END1 + 3, CS_REF + ratX(END1) - 12], [END1 + 7, CS_REF + ratX(END1) - 11], [END1 + 999, CS_REF + ratX(END1) - 11]];
  const csOf = (s) => { for (let i = 0; i < CS_KEYS.length - 1; i++) { const a = CS_KEYS[i], b = CS_KEYS[i + 1]; if (s <= b[0]) return lerp(a[1], b[1], clamp((s - a[0]) / (b[0] - a[0]))); } return CS_KEYS[CS_KEYS.length - 1][1]; };
  const chefSay = (g, ln, size = 0.9) => { const hp = chef.headPos(_hp); g.say(ln, hp.x, hp.y + 4.5, hp.z, { life: 1.0, size, kind: 'shout', lead: true }); g.audio?.voice('chef', ln, 1.2); };
  const LB = { yaw: Math.PI, follow: 0.5, fovH: 56, vmax: 84 };
  const run1 = new RunClip(game, {
    name: 'table', path: P1, speed: SPEED,
    camKeys: [
      RUN1_KEY0,                                                                                    // wide, well ahead of him: the chef, the smashed crate, and a small grey thing coming at us flat out
      { s: 13, dist: 27, height: 4.0, ahead: 3, lookY: 10, side: 1.6, ...LB, fovH: 44, vmax: 74 },      // the lens hardly moves for the first second: he comes at it from between the chef's feet
      { s: P1.lockFrom, dist: 16, height: 6.5, ahead: 5, lookY: 5.0, side: 2.6, ...LB },
      // one move for the whole climb: the lens swings out to the stove side and rises with him - crate, stool, table in profile, the chef
      // coming round the end of the table behind him - then swings back in ahead of him as he lands
      { s: P1.lockFrom + 8, dist: 13, height: 7, ahead: 3, lookY: 2.5, side: 0, ...LB, yaw: Math.PI + 0.9 },
      { s: T0 - 6, dist: 13, height: 11.5, ahead: 3, lookY: 1.5, side: 0, ...LB, yaw: Math.PI + 0.8 },
      { s: T0 + 10, dist: 11.8, height: 7.8, ahead: 6, lookY: 1.5, side: 2.5, ...LB },                // ... and it settles over the table, looking back across it at the man in the aisle
      { s: TH[2], dist: 11.5, height: 7.5, ahead: 6, lookY: 1.6, side: 2.4, ...LB },
      { s: TH[4] + 4, dist: 12, height: 7.9, ahead: 6, lookY: 1.9, side: 2.6, ...LB },
      { s: END1, dist: 11.5, height: 7.0, ahead: 6, lookY: 3.0, side: 2.4, ...LB },                   // sinking for the bowl: the chef rears up over the table
    ],
    onCam(g, c, cam) {
      if (c.cutNext) { c.cutNext = false; dir.cut(); }      // (the smash at the end of the opening IS the cut: the chase starts on the other side of him)
      camLife(g, c, cam, 0.35);
      const sl = 1 - g.timeScale; cam.dist += 1.6 * sl; cam.fovH += 3 * sl; cam.height += 1.2 * sl;      // slow motion here pulls BACK and up: the lane the thing lands in must be in the picture
    },
    // keep the villain in the frame: the aim leans towards wherever he is
    onUpdate(g, c) { const r = chef.h.root.position, k = 0.3 + 0.16 * smooth((c.s - T0) / 12); dir.wantTgt.x += (r.x - dir.wantTgt.x) * k; dir.wantTgt.z += (r.z - dir.wantTgt.z) * k; },
    onEnter(g, c) {
      c.cutNext = true; g.quiet = true; mouse.lookBack = 0; bowlT.on = false; bowl.visible = false; chef.script = null; chef.ik = null; mouse.cheeseVisible = true; wedge.visible = false; handA.script = null; handB.script = null;
      chef.startPursue(CP, csOf, c.s, c.s < 3 ? opening.CHEF_YAW : undefined);
      for (const w of crowd.workers) { w.alarm1 ??= w.alarm; if (w.alarm1 > 0) w.alarm = 46; }      // the whole brigade is in on it: heads turn as he comes down the table (run 2 gives them their own radius back)
    },
  });
  const throws = TH.map((sHit, i) => new ThrowHazard(game, { sHit, items: SLOT[i], source: () => chef.source() }));
  run1.hazards.push(...throws); chef.throws = throws;
  // he says ONE thing at a time, and only as he winds up (he is in the picture then)
  run1.events.push({ s: 9, fn: (g) => chefSay(g, 'FERMATI!', 0.8) });
  run1.events.push({ s: TH[0] - 21, fn: (g) => chefSay(g, pick(['PRENDI QUESTO!', 'VIENI QUI!', 'TOPACCIO!'], 0)) });
  run1.events.push({ s: TH[2] - 20, fn: (g) => chefSay(g, pick(['IL MIO FORMAGGIO!', 'MALEDETTO!', 'LADRO!'], 1)) });
  run1.events.push({ s: TH[4] - 20, fn: (g) => chefSay(g, pick(['TI PRENDO!', 'ADESSO BASTA!', 'E QUESTO?!'], 2)) });
  run1.events.push({ s: T0 + 3, fn: (g, c) => g.setCheckpoint(c, T0 + 3) });
  run1.events.push({ s: TH[2] + 6, fn: (g, c) => g.setCheckpoint(c, TH[2] + 6) });
  run1.events.sort((a, b) => a.s - b.s);                 // (RunClip plays its events in order)
  line(run1, 6, 15, 0); line(run1, 18, 24, 1); line(run1, 27, P1.lockFrom - 1, -1);
  line(run1, T0 + 5, TH[0] - 7, 0); line(run1, TH[0] + 5, TH[1] - 7, -1); line(run1, TH[1] + 5, TH[2] - 7, 1); line(run1, TH[2] + 5, TH[3] - 7, 0); line(run1, TH[3] + 5, TH[4] - 7, -1);
  clips.push(run1);

  // =================================================================== THE BOWL (cine)
  // One clock (tb) drives the chef + bowl from a second before the run ends until the bowl is trapped over the hero.
  const bowlT = { on: false, tb: -9 };
  // The last thing he throws is the big salad bowl: he scoops it off the table as he runs (tb -1.0), swings it up over his head
  // with both hands - the salad goes everywhere - and hurls it (tb -0.2). It comes down over the hero like a lid (tb 0.32).
  const M_STOP = V(P1.at(END1, {}).x + 3.6, T, L.tableZ);
  const EDGE = V(M_STOP.x + 2.6, T, L.A.z1 - 0.2), LAND = P2.at(0, {}), BOWL_FLOOR = V(LAND.x - 1.5, 0, LAND.z - 4.2);      // (beyond him as seen from the chase camera: it must not hide his fall)
  const bowlPos = V(0, 0, 0), _cf = {}, _b0 = V(0, 0, 0), _b1 = V(0, 0, 0), _ik = V(0, 0, 0);
  const B_GRAB = -1.0, B_UP = -0.42, B_REL = -0.2, B_HIT = 0.32;
  /** where the chef is tb seconds from the end of the run (his road is a function of the hero's s, and carries on into the bowl scene) */
  const chefAt = (tb, out) => CP.at(csOf(END1 + SPEED * tb), out);
  function placeBowl(tb) {
    // orientation: 0 = upside down (a lid), PI = right way up (as it stood on the table)
    bowl.visible = tb >= B_GRAB; if (!bowl.visible) return;
    const f = chefAt(Math.min(tb, B_REL), _cf);
    const grab = _b0.set(f.x + 4.5, T + BOWL_H, L.A.z1 - 3.3), high = _b1.set(f.x + 0.5, 31, f.z - 2.6);      // on the table edge beside him / over his head
    let flip = 0, roll = 0;
    if (tb < B_UP) { const u = ease.inOutCubic((tb - B_GRAB) / (B_UP - B_GRAB)); bowlPos.lerpVectors(grab, high, u); bowlPos.y += 2.5 * Math.sin(u * Math.PI); flip = Math.PI * (1 - u); }
    else if (tb < B_REL) { const u = ease.outCubic((tb - B_UP) / (B_REL - B_UP)); bowlPos.copy(high); bowlPos.x -= 1.6 * u; bowlPos.y += 0.6 * u; roll = -0.35 * u; }      // back behind his head: the wind-up
    else if (tb < B_HIT) { const u = (tb - B_REL) / (B_HIT - B_REL); high.x -= 1.6; high.y += 0.6; bowlPos.lerpVectors(high, M_STOP, u); bowlPos.y += 5 * u * (1 - u); roll = -0.35 * (1 - u) + Math.sin(u * Math.PI) * 0.5; }
    else bowlPos.copy(M_STOP);
    bowl.position.copy(bowlPos); bowl.rotation.set(flip, 0, roll);
  }
  function chefBowl(p, tb) {
    // laid over his run: the scoop, both arms up and back, the throw with his whole weight behind it ... and then: got him!
    const up = smooth((tb - B_GRAB) / 0.5), wind = smooth((tb - B_UP) / 0.2), thr = tb > B_REL ? ease.outQuad(clamp((tb - B_REL) / 0.16)) : 0, rec = smooth((tb - 0.05) / 0.45);
    const joy = smooth((tb - 0.5) / 0.25);
    p.aRp = lerp(lerp(p.aRp, 2.95, up), 0.75, thr); p.aRe = lerp(lerp(p.aRe, 0.95, up), 0.15, thr); p.aRa = lerp(p.aRa, 0.3, up);
    p.aLp = lerp(lerp(p.aLp, 2.95, up), 0.85, thr); p.aLe = lerp(lerp(p.aLe, 0.95, up), 0.15, thr); p.aLa = lerp(p.aLa, 0.3, up);
    p.lean += -0.16 * wind * (1 - thr) + 0.22 * thr * (1 - rec); p.bend += 0.4 * thr * (1 - rec) - 0.1 * wind * (1 - thr); p.y -= 1.1 * thr * (1 - rec); p.twist += 0.35 * up * (1 - thr) - 0.3 * thr * (1 - rec);
    p.brow = 1; p.mouth = tb > B_HIT ? 0.9 : 0.5 + 0.3 * Math.sin(tb * 30); p.eye = 1.15;
    if (joy > 0) { p.aRp = lerp(p.aRp, 2.75, joy); p.aRe = lerp(p.aRe, 1.25, joy); p.aRa = lerp(p.aRa, 0.5, joy); p.aLp = lerp(p.aLp, 2.6, joy); p.aLe = lerp(p.aLe, 1.35, joy); p.aLa = lerp(p.aLa, 0.45, joy); p.y += 0.6 * joy * Math.abs(Math.sin(tb * 11)); p.lean -= 0.08 * joy; }
  }
  const bowlScript = (p) => chefBowl(p, bowlT.tb);
  const bowlCine = new CineClip(game, {
    name: 'bowl', dur: 3.0, bars: true,
    onEnter(g) {
      this.short = !!g.bowlSeen; g.bowlSeen = true; this.dur = this.short ? 2.5 : 3.0; this.dof = 1;      // later viewings: the beat under the bowl is cut
      bowlT.on = true; g.player.reset(0); this.f = {}; this.clang = this.said1 = this.said2 = this.cutA = this.cutB = this.cutC = this.landed = this.off = false;
      mouse.setState('run', 0.05); dir.held(1.1); dir.blend(0.22); g.quiet = true; bowl.visible = true; if (chef.mode !== 'pursue') chef.startPursue(CP, csOf, END1); g.audio?.duck(0.6); this.vx = (R.v[1] - 0.5) * 2;
    },
    onUpdate(g, c, t, dt) {
      if (this.short && t > 0.62) t += 0.5;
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
        // 1: what HE sees, flat on the table: the chef's face, and the mouth of the bowl coming down over the lens like a lid
        const k = ease.outCubic(t / 0.34), hp = chef.headPos(_hp);
        dir.free(M_STOP.x + 0.8, T + 0.45, L.tableZ + 1.6 + vx * 0.3, lerp(bowl.position.x, hp.x, 0.4), lerp(bowl.position.y, hp.y, 0.4) - 1.5 * k, L.tableZ, 54 - 3 * k, 0.05 * R.dutch, 90);
        g.focusAt(bowl.position.x, bowl.position.y, bowl.position.z);
      } else if (t < 1.12) {
        // 2: CLANG - cut wide to the side: the whole gag in one frame (chef bent over the bowl, the bowl dead centre)
        if (!this.cutA) { this.cutA = true; dir.held(0.8); dir.cut(); }
        const k = ease.outCubic(clamp((t - 0.34) / 0.78));
        dir.free(M_STOP.x + 5.5 + vx * 1.5 - 0.8 * k, T + 5.6 - 0.5 * k, L.tableZ - 14.5 + 1.2 * k, M_STOP.x - 4.5, T + 6.2, L.tableZ + 5, 44 - 2.5 * k, -0.02 * R.dutch);      // (from the stove side, looking back across the table: the bowl dead centre, the chef beyond it with both fists in the air)
        g.focusAt(M_STOP.x + 1, T + 3, L.tableZ);
      } else if (t < 2.25) {
        // 3: the bowl grows legs - from the corner of the table, high three-quarter, panning with it as it scuttles out from under his nose
        if (!this.cutB) { this.cutB = true; dir.held(1.2); dir.cut(); }
        const k = clamp((t - 1.12) / 1.13);
        dir.free(EDGE.x + 4.6 - vx * 0.8 - 0.8 * k, T + 5.6 - 0.6 * k, EDGE.z + 7.6, mp.x + 0.4, T + 1.5, mp.z - 0.6, 36 - 2 * k, 0.03 * R.dutch);
        g.focusAt(mp.x, T + 1.2, mp.z);
      } else {
        // 4: off the edge - the camera is already down on the tiles where the chase picks up: he drops into the frame from the
        //    table above, the bowl rings down beside him, the pan that follows him down IS the first frame of run 2 (no cut)
        if (!this.cutC) { this.cutC = true; this.dof = 0.3; dir.held(1.2); dir.cut(); }
        const k0 = run2.camKeys[0], u = clamp((t - 2.25) / 0.73), e = smooth((u - 0.45) / 0.55);
        dir.free(LAND.x + k0.dist * 0.8 + 1.4 * (1 - e), k0.height * 0.64 + 0.25 * (1 - e), LAND.z + 0.8 * (1 - e), lerp(mp.x, LAND.x - k0.ahead, e), lerp(mp.y + 0.8, k0.lookY + 0.38, e), lerp(mp.z, LAND.z, e), lerp(52, k0.fovH, e), -0.04 * R.dutch * (1 - e), lerp(90, 72, e));
      }
    },
    onExit(g) { this.bowlHit = false; bowlT.on = false; bowlT.rest = true; chef.mode = 'rage'; chef.script = null; chef.ik = null; dir.blend(0.25); },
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
      // round the last corner: the two men having it out just inside the corridor door come into view ahead, and the camera favours them
      { s: END2 - 30, dist: 6.3, height: 2.6, ahead: 6.5, lookY: 3.2, vmax: 72 },
      { s: END2 - 24, dist: 7.2, height: 2.0, ahead: 9, lookY: 8.5, side: -3.8, yaw: -0.3, fovH: 54, vmax: 103 },      // (a wider lens, set off to the left of him: both men and the rat in one frame)
      { s: END2 - 12, dist: 6.8, height: 2.0, ahead: 9, lookY: 8, side: -3.4, yaw: -0.28, fovH: 54, vmax: 103 },
      { s: END2, dist: 6.2, height: 2.0, ahead: 7, lookY: 5.2, side: -1, yaw: -0.1, fovH: 46, vmax: 90 },               // sinking as he runs in past two giants
    ],
    onCam(g, c, cam) { camLife(g, c, cam, c.s > D - 4 && c.s < CHAIR ? 0.45 : 1); },
    onEnter(g) { g.quiet = false; for (const w of crowd.workers) if (w.alarm1 !== undefined) w.alarm = w.alarm1; if (chef.mode === 'pursue') chef.mode = 'rage'; else { const f = chefAt(2, _cf); chef.h.root.position.set(f.x, 0, f.z); chef.h.root.rotation.y = f.heading; chef.mode = 'rage'; } mouse.lookBack = 0; handA.mode = 'idle'; handB.mode = 'idle'; handA.pan.visible = false; handB.pan.visible = false; this.arg = 0; setDoors(0); },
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
  // the approach: the row in the corridor is heard (and seen, through the door) well before he gets there - standoff.js speaks the lines;
  // as he runs in past the two of them the camera steals a look
  run2.events.push({ s: END2 - 13, fn: () => standoff.glance() });
  line(run2, 6, C1 - 9, 0); line(run2, C1 + 9, C2 - 8, 1); line(run2, C2 + 9, C3 - 8, -1); line(run2, C3 + 12, C3 + 26, 0);
  for (let s = D - 40; s < D - 2; s += 2.4) pk.add(run2, s, 0);
  line(run2, F1 + 5, F2 - 6, 0); arc(run2, ROLL, 0, 6.5, 2.5); line(run2, ROLL + 6, CRATE - 9, 1); line(run2, CRATE + 8, CHAIR - 9, 0); line(run2, CHAIR + 8, END2 - 14, 0);
  pk.add(run2, D - 22, 0, 1.4, true);
  clips.push(run2);

  // =================================================================== THE SILENCE (cine)
  // The stand-off lives in src/game/standoff.js: the staging, the performances, the cameras and the hand-over to the chase.
  // (placeArgue / arguePose are what the shared update below calls while he is still running in: the row is already going on)
  const standoff = buildStandoff(game, { handA, handB, pin, P2, P3, END2, R });
  const placeArgue = standoff.place, arguePose = standoff.row, silence = standoff.clip;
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
      // (coming out of the stand-off the two are already in the chase, from wherever that scene left them: see standoff.release)
      setDoors(0); if (handA.mode !== 'chase') { standoff.release(false); handA.startChase(P3, this.s - 2, 4.5); handB.startChase(P3, this.s - 2.5, -4.5); }
      handA.side = 1; handB.side = -1; handA.arm = 1; handB.arm = -1; handA.swing = null; handB.swing = null;       // A on the left of the look-back frame, as he was in the scene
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
  // title: the poster (opening.js)
  const titleShot = opening.titleShot;
  const update = (g, dt) => {
    const c = g.clip, play = g.state === 'play';
    // bowl + chef share one clock just before / during the bowl scene
    if (c === run1 && play) { bowlT.tb = (run1.s - END1) / SPEED; bowlT.on = bowlT.tb > -1.2; }
    if (bowlT.on && (c === run1 || c === bowlCine)) {
      const tb = bowlT.tb;
      if (c === run1 || tb < 0.32) placeBowl(tb);
      if (tb > -1.0 && !bowlT.salad && c === run1) { bowlT.salad = true; }
      chef.script = bowlScript;
      chef.ik = tb > B_GRAB && tb < B_REL ? _ik.set(bowl.position.x - 0.6, bowl.position.y + (tb < B_UP ? 0.4 : -1.2), bowl.position.z + 2.3) : null;      // his left hand on its rim until he lets go
      if (tb > -0.75 && tb < -0.4 && Math.random() < 0.6 && play) g.fx.chunks(bowl.position.x, bowl.position.y, bowl.position.z, 2, Math.random() < 0.7 ? [0.25, 0.6, 0.15] : [0.8, 0.1, 0.05], 3, 0.38);
    } else if (c !== bowlCine) { if (chef.script) { chef.script = null; chef.ik = null; } }
    if (c !== run1) bowlT.salad = false;
    // the bowl spinning down like a coin after the fall
    if (bowlT.spin !== undefined && bowlT.spin < 3) {
      bowlT.spin += dt; const k = Math.exp(-bowlT.spin * 1.6);
      bowl.position.set(BOWL_FLOOR.x, 0.1 + 0.9 * k * Math.abs(Math.sin(bowlT.spin * 9)), BOWL_FLOOR.z); bowl.rotation.set(Math.PI + 0.5 * k * Math.sin(bowlT.spin * 14), bowlT.spin * 3, 0.5 * k * Math.cos(bowlT.spin * 14));
    }
    chef.update(dt, SPEED, c === run1 ? run1.s : c === bowlCine ? END1 + SPEED * Math.min(bowlT.tb, 2) : null);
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
      // what he throws at each beat (never the same thing twice in a run), and when each one comes
      { const used = new Set();
        throws.forEach((th, i) => { const opts = SLOT[i].filter((n) => !used.has(n)), n = opts[Math.floor(rng() * opts.length)] ?? SLOT[i][0]; used.add(n); th.setItem(n); th.sHit = th.sBase + rng.range(-1.2, 1.2); }); }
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
