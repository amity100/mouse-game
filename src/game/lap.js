// IL GIRO - the lap of the kitchen (v63).
// The bowl has thrown him onto the floor east of the prep table, and the chef is right there with a copper pan. Instead of three
// seconds straight to the door he runs ONE LAP round the long table with the chef on his tail: west down the south aisle (past
// the chef's own feet), a long sweep round the table's west end, east along the stoves, round the table's north-east corner - and
// back onto the first frame of the traffic's path, where the waiter's kick and the trolley are waiting as they always were.
// THE PLAY (the owner: "the core mechanic first"):
//   1. THE ROUTE IS THE OBSTACLE COURSE - and it must not look like one (v64, the owner: "as if thrown or put down at random,
//      like a real restaurant - not as if a waiter had built the rat an obstacle course"): the morning's delivery dumped along
//      the south aisle, the day's wine stood down on the bend, the hot line's oven door, cooks, sacks and firewood. lapkit.js
//      builds the single things; "the things, and the crumbs" below heaps them, and "what lies about" fills in the rest.
//   2. THREE WORDS, the tutorial's own: what stands taller than his jump -> round it; what lies low right across -> over it;
//      the oven door -> under it.
//   3. THE CRUMBS ARE THE LINE: one line of them shows the way through, a stride ahead of every thing.
//   4. A LATE DODGE IS A BURST OF SPEED: leave a lane, jump or go flat at the last moment and he shoots ahead.
//   5. THE CHEF IS HIS LIFE: a hit is a stumble (he runs on, slower for a moment) and the chef is on him - his pan coming down
//      on the tiles behind his tail, his shadow over the lanes. A second hit while the chef is that close and the pan lands on
//      HIM (back to a check-point of the lap, the chef far again). Run clean and the chef drops back. No hearts here.
// The chef is never in the way of the lens: he is seen whole once, ahead, as the lap starts (the pan up over his head as the rat
// comes at his feet); from then on he is BEHIND the lens - what is seen of him is what a rat would see: the pan, and his shadow.
// The lap ends when the chef, his eyes on the rat, meets the sack of flour the rat has just gone over: flour, his hat and his pan come by.
import * as THREE from 'three';
import { RunClip } from './game.js';
import { Hazard } from './hazards.js';
import { Path } from './path.js';
import { HP } from '../world/human.js';
import { POSES, POSE_KEYS, makePose } from '../world/mouse.js';
import { lookAt } from './actors.js';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET, F } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import * as K from './lapkit.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, damp, ease, dampAngle } from '../engine/util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _f = {}, _g = {}, _h = {}, _v = V();
const H2 = Math.PI / 2, TAU = Math.PI * 2, C = PR.C, CRATE = K.CRATE;
const win = (t, a, b, up = 0.1, down = 0.1) => smooth((t - a) / up) * (1 - smooth((t - (b - down)) / down));
const mesh = (fn, shadow = true) => { const b = new FacetBuilder(); fn(b); const m = b.mesh(VFACET); m.castShadow = shadow; m.receiveShadow = true; return m; };

// ------------------------------------------------------------------------------------------------ the rules
const DANGER = 3.6;      // s the chef stays on his tail after a stumble: another hit in that time and he is caught
const GRACE = 0.9;       // ... but not in the first moment of it (he is still staggering: the same row never counts twice)
const LATE = { lane: 0.3, low: 0.22, high: 0.22 };      // a move made this late (s before the thing would have had him) is a burst
const BOOST = { k: 1.2, t: 1.15 }, SHAKE_OFF = 1.2;      // the burst: this much faster for this long; and it takes this much off the chef's time
const TAIL = 7.0;        // how far behind him the pan comes down (just clear of the tip of his tail)
const TUMBLE = 0.46;     // s head over heels across something low
const BONK = { cam: 2.2, own: 2.0, t: 0.3 };      // the blow that has him caught, off a thing at head height: thrown back off it - the run recoils this far with him, he himself this much more; the pan starts down after t

// ------------------------------------------------------------------------------------------------ the things in the way
// (lapkit.js builds them: the delivery's crates, the mill's sacks, the cooks' stock pots, the range's oven door. Here: what each
// really covers - half-extents across / along the run - for the hit, for the pan that must not come down through one, and for
// where he is put back beside it.)
const FOOT = { drop: [2.95, 2.3], flour: [1.45, 2.7], cheese: [2.95, 3.0], leeks: [5.9, 2.0], lemons: [1.45, 2.8], wine: [2.95, 3.6], door: [2.95, 3.2], cook: [1.45, 3.4], spuds: [1.45, 2.6], crate2: [2.95, 2.95], sack: [5.8, 2.6], logs: [5.9, 2.5] };
const DROP = { hop: 1.95, fall: 0.94, land: 0.3 };      // the crate off the table, in s before he is at it: the chef's blow makes it jump - it tips - it is down (and he still has this long to see it lie there)

/** a thing standing or lying in his way. Never a fail of its own: a hit is a STUMBLE (the lap's rule decides what that costs) */
class Thing extends Hazard {
  constructor(game, path, o, rule) {
    const al = FOOT[o.prop][1];
    super({
      type: o.prop, aim: 'fixed', marker: false, slow: false, slowScale: 1, noReact: true, noTrail: true, noClose: true, lead: 170, linger: 45, fail: 'trip', h: 1.0,
      tele: o.kind === 'lane' ? 0.75 : o.kind === 'low' ? 0.9 : 1.0, zone: o.kind === 'lane' ? [al + 1.1, al + 1.1] : o.kind === 'low' ? [al + 0.35, al + 0.35] : [al + 0.3, al + 0.3],
      coilAt: o.kind === 'low' ? 0.3 : 0, sHit: o.s, ...o,
    });
    this.game = game; this.path = path; this.rule = rule; this.knockT = -1; this.skid = o.skid ?? (o.kind === 'lane' ? (o.solid ? 0.35 : 2.4) : o.kind === 'low' ? 0.9 : 0.5);      // (how far along the run a hit shoves it: anim() below)
    this.lat = o.lat ?? (o.lanes.reduce((a, b) => a + b, 0) / o.lanes.length) * L.lane;
    if (o.mesh) {
      const f = path.at(o.s, _f); this.root = new THREE.Group(); this.root.position.set(f.x + f.rx * this.lat, 0, f.z + f.rz * this.lat); this.root.rotation.y = f.heading + (o.yaw || 0);
      this.root.add(this.mesh); this.root.visible = !!o.always; game.scene.add(this.root);      // (always: it stands there from the film's first picture - the first run meets it too)
    }
  }
  show(on) { if (this.root) this.root.visible = on || !!this.always; }
  onReset() { this.knockT = -1; this.stumbled = false; this.late = null; if (this.root) { this.mesh.position.set(0, 0, 0); this.mesh.rotation.set(0, 0, 0); } this.onRestore?.(); }
  soft(game, clip) { this.knockT = 0; this.late = null; this.rule.stumble(this, game, clip); }
  onPass(game, clip) {
    if (this.late && !this.stumbled) this.rule.burst(this, game, clip);
    else if (!this.stumbled && this.kind === 'lane' && game.state === 'play' && this.lanes.some((l) => Math.abs(l - game.player.lane) === 1)) game.audio?.sfx('whoosh', 0.28);      // (right past his whiskers: it is heard going by)
    this.late = null;
  }
  anim(tti, dt, game, clip) {
    this.live?.(tti, dt, game, clip);      // (a thing that does something before he is at it: the crate off the table)
    if (this.knockT < 0) return;
    const t = (this.knockT += dt), m = this.root ? this.mesh : null; if (this.onKnock) { this.onKnock(t, dt, game); return; } if (!m) return;
    if (this.kind === 'lane' && !this.solid) { const u = ease.outCubic(clamp(t / 0.32)); m.rotation.set(-1.25 * u, 0.5 * u, 0); m.position.set(0.5 * u, 0.55 * Math.sin(Math.PI * clamp(t / 0.32)), 2.4 * u); }      // (knocked over, skidding on)
    else if (this.kind === 'lane') { const k = Math.exp(-4 * t); m.rotation.set(0.07 * k * Math.sin(t * 19), 0, 0.06 * k * Math.sin(t * 15 + 1)); m.position.set(0, 0.12 * k * Math.abs(Math.sin(t * 19)), 0.35 * (1 - k)); }      // (too heavy: it rocks on its foot and rings)
    else if (this.kind === 'low') { const k = Math.exp(-6 * t); m.position.set(0, 0.3 * k * Math.abs(Math.sin(t * 22)), 0.9 * (1 - k)); m.rotation.set(0, 0.12 * (1 - k), 0.04 * k * Math.sin(t * 17)); }      // (shoved along, askew)
    else { const k = Math.exp(-3.5 * t); m.rotation.set(0.05 * k * Math.sin(t * 14), 0, 0.03 * k * Math.sin(t * 11)); m.position.set(0, 0, 0.5 * (1 - k)); }      // (it rocks, and rolls a hand)
  }
}

/** the chef's shadow, thrown ahead of him over the lanes: the toque, the shoulders, the pan up in his fist (drawn once, soft) */
function shadowTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 3;
  const blob = (fn) => { x.beginPath(); fn(); x.closePath(); x.fill(); };
  // (top of the picture = ahead of him: the hat first. Thrown long by the lamps behind him: the hat alone is a third of it.)
  blob(() => { x.moveTo(44, 92); x.bezierCurveTo(26, 88, 20, 56, 34, 44); x.bezierCurveTo(28, 16, 54, 4, 64, 22); x.bezierCurveTo(76, 2, 102, 14, 96, 42); x.bezierCurveTo(110, 54, 104, 88, 84, 92); });      // the toque's crown, three puffs
  blob(() => { x.rect(45, 88, 38, 14); });      // its band
  blob(() => { x.ellipse(64, 116, 21, 20, 0, 0, TAU); });      // the head
  blob(() => { x.moveTo(42, 134); x.bezierCurveTo(18, 138, 6, 152, 4, 176); x.lineTo(0, 256); x.lineTo(128, 256); x.lineTo(124, 176); x.bezierCurveTo(122, 152, 110, 138, 86, 134); });      // the shoulders and the bulk of him
  blob(() => { x.moveTo(100, 150); x.lineTo(114, 112); x.lineTo(122, 78); x.lineTo(112, 74); x.lineTo(98, 112); x.lineTo(84, 144); });      // the arm, up
  blob(() => { x.ellipse(113, 50, 14, 27, 0.1, 0, TAU); });      // the pan in his fist
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}

/**
 * game: the Game; X: { PX (the traffic's path: the lap starts and ends on its first frame), SP, CAM, traffic, FIRST (the traffic's
 * threats that are already on their way as he arrives), chef, crowd, CH (the chef's state in chaos.js), VEG, LESSON_PROPS (the
 * tutorial's things: the tomato crate, the onion basket, the trolley), broom (the kitchen run's - it lies where it fell), climbCrate }
 */
export function buildLap(game, X) {
  const { PX, SP, CAM, chef, crowd, CH } = X, mouse = game.mouse, dir = game.director, pk = game.pickups, pl = game.player, scene = game.scene;
  const sim = !!game.app.params?.has('sim'), LOG = (...a) => { if (sim) console.log('LAP ' + a.join(' ')); };
  // ================================================================== the route
  // (first and last legs on the traffic path's own line, so the bowl lands him on it and the traffic takes it up without a move.
  //  Round the table's west end in one long sweep. The north aisle a little towards the stoves: the two cooks at them stand IN its
  //  left lane - their legs are part of the course. The path runs on 30 past its end, so the last corner can be a wide one: the
  //  oven's hearth is right there.)
  const P0 = PX.at(0, {}), AS = L.aisleS + 0.5, AN = -61.5, XW = -79, sl = P0.fx / P0.fz, XNE = P0.x + sl * (AN - P0.z);
  const PL = new Path([{ x: P0.x, z: P0.z }, { x: P0.x + sl * (AS - P0.z), z: AS, r: 8 }, { x: XW, z: AS, r: 19 }, { x: XW, z: AN, r: 19 }, { x: XNE, z: AN, r: 11 }, { x: P0.x + P0.fx * 30, z: P0.z + P0.fz * 30 }]);
  const END = PL.length - 30;
  const sS = (x) => PL.nearest(x, AS), sN = (x) => PL.nearest(x, AN), sApex = PL.nearest(XW, (AS + AN) / 2), sU0 = sS(XW + 18.2), sU1 = sN(XW + 18.2), sNE = sN(XNE - 17.8);
  const ovenTurn = (s) => win(s, sNE - 14.5, END, 13, 11);
  const LP = X.LESSON_PROPS || {};

  // ================================================================== the rule: the chef is his life
  const R = { D: 0, wasD: false, grace: 0, stumT: -1, stumKind: 'lane', stumSolid: false, spin: 1, boostT: 0, catchT: -1, catchS: 0, catchGo: false, bonkT: -1, k: 1, near: 0, gone: false, n: { stumble: 0, burst: 0, caught: 0 } };
  const TP = makePose();
  /** the stumble, laid over whatever he is doing: over a low thing he goes head over heels; a heavy thing sends him spinning into
   *  the next lane; a light one he ploughs through, staggering; a plank at head height knocks his head back and he goes under flat */
  const stumblePose = (p, dt, time) => {
    const t = R.stumT; if (t < 0) return;
    if (R.stumKind === 'low') {
      const u = clamp(t / TUMBLE), k = win(u, 0, 1, 0.14, 0.2); POSES.tumble(TP, time); for (const key of POSE_KEYS) p[key] = lerp(p[key], TP[key], k);
      p.pitch = u < 1 ? TAU * ease.inOutQuad(u) : 0; p.squash = lerp(p.squash, 0.92, k);
    } else if (R.stumKind === 'lane' && R.stumSolid) {
      const u = clamp(t / 0.42), k = 1 - smooth(u); if (u < 1) p.yaw += R.spin * TAU * ease.outCubic(u); p.roll += -R.spin * 0.35 * k; p.squash *= 1 - 0.12 * k; p.earS += 0.4 * k; p.eye = lerp(p.eye, 1.45, k); p.brow -= 0.5 * k;
    } else if (R.stumKind === 'lane') {
      const k = Math.exp(-5.5 * t); p.roll += 0.5 * k * Math.sin(t * 19); p.pitch += 0.32 * Math.exp(-8 * t); p.headP += 0.3 * k; p.sway += 0.5 * k * Math.sin(t * 19 + 1); p.eye = lerp(p.eye, 1.45, k); p.brow -= 0.5 * k; p.earS += 0.4 * k;
    } else if (R.stumKind === 'bonk') {      // stopped dead: his head knocked back, off his feet, down on the tiles in a heap - seeing stars
      const k = smooth(t / 0.24), kb = Math.exp(-8 * t); POSES.dazed(TP, time); for (const key of POSE_KEYS) p[key] = lerp(p[key], TP[key], k);
      p.pitch -= 0.7 * kb; p.headP -= 0.8 * kb; p.earB += 0.5 * kb;
    } else { const k = Math.exp(-6 * t); p.pitch -= 0.5 * k; p.headP -= 0.75 * k; p.eye = lerp(p.eye, 0.6, k); p.earB += 0.6 * k; }
  };
  const rule = {
    /** he ran into a thing */
    stumble(h, g, c) {
      const p = mouse.root.position; R.n.stumble++; let bonk = false;
      if (R.D > 0 && R.grace <= 0 && !R.gone && R.catchT < 0) {      // the second one while he is that close: this pan is for him
        // (it comes down as he comes CLEAR of what tripped him - on bare tiles, the whole of the pan: never through a crate or a trolley.
        //  A thing at head height - a bench, the trolley - would hide all of it from the lens: off THAT he is thrown back, and the
        //  pan has him on the tiles in front of it.)
        bonk = h.kind === 'high' || !!h.bonk; R.catchT = 0; R.catchGo = false; R.catchS = bonk ? -1e9 : h.sHit + FOOT[h.prop][1] + h.skid + 3.1; R.bonkT = bonk ? 0 : -1; LOG('caught-by', h.id, 's=' + c.s.toFixed(1));
      }
      else if (R.catchT >= 0 && !R.catchGo && h.kind === 'high') { bonk = true; R.catchT = 0; R.catchS = -1e9; R.bonkT = 0; LOG('caught-at', h.id, 's=' + c.s.toFixed(1)); }      // (the pan was already owed him as he ran into it: it has him here, in front of it)
      else LOG('stumble', h.id, 's=' + c.s.toFixed(1));
      if (R.grace <= 0) R.grace = GRACE;
      R.D = DANGER; R.stumT = 0; R.stumKind = bonk ? 'bonk' : h.kind; R.stumSolid = !!h.solid; R.boostT = 0;
      mouse.bump(1.5); mouse.flinch?.(1, 0); dir.shake(0.2); dir.punch(3); dir.impact(0.32, 0, 0.22); navigator.vibrate?.(35); g.flash = Math.max(g.flash, 0.22);
      g.audio?.sfx('bump', 1.2); g.audio?.sfx(h.snd || (h.kind === 'low' ? 'thud' : h.kind === 'high' ? 'thunk' : 'clatter'), 0.8); g.audio?.sfx('squeak', 0.8);
      g.fx.stars(p.x, p.y + 1.6, p.z, 5); if (h.prop === 'sack' || h.prop === 'flour') g.fx.flour(p.x, 0.8, p.z, 14, 2.6); else g.fx.dust(p.x, 0, p.z, 6, 3, 0.6);
      if (h.kind === 'lane' && h.solid && !bonk) {      // too heavy to plough through: he bounces off it into the nearest lane it leaves free
        const free = [-1, 0, 1].filter((l) => !h.lanes.includes(l)), to = free.length ? free.reduce((a, l) => (Math.abs(l - pl.lane) < Math.abs(a - pl.lane) ? l : a), free[0]) : pl.lane;
        R.spin = to >= pl.lane ? 1 : -1; pl.lane = to; pl.fromX = pl.x; pl.laneT = 0;
      } else if (bonk) { pl.y = 0; pl.vy = 0; pl.air = false; pl.slideT = -1; }
      else if (h.kind === 'high') { pl.y = 0; pl.vy = 0; pl.air = false; if (!pl.sliding) pl._slide(); }      // knocked flat: under it he goes anyway
      else if (h.kind === 'low') { pl.y = 0; pl.vy = 0; pl.air = false; pl.slideT = -1; }      // (his own somersault carries him over it)
      mouse.override = stumblePose;
      hunt.onStumble(g, c);
    },
    /** he got out of its way at the last moment: the burst */
    burst(h, g, c) {
      R.n.burst++; R.boostT = BOOST.t; R.D = Math.max(0, R.D - SHAKE_OFF); LOG('burst', h.id, h.late, 's=' + c.s.toFixed(1));
      const f = c.frame, side = h.kind === 'lane' ? Math.sign(h.lat - pl.x) : 0, facing = dir.right.x * f.rx + dir.right.z * f.rz < 0 ? -1 : 1, lk = g.app.gfx.look, sd = side * facing;
      g.close++; g.burst = 1; dir.punch(4.5); g.ui.nearMiss?.(g.close, sd); g.audio?.sfx('whoosh', 0.9); navigator.vibrate?.(14);
      if (sd <= 0) lk.edgeL = 1; if (sd >= 0) lk.edgeR = 1;
    },
  };

  // ================================================================== the things, and the crumbs
  // THE COURSE, IN THREE MOVEMENTS:
  //   I.   THE DELIVERY (the south aisle): the morning's delivery is still where the porter dumped it - a crate of tomatoes on the
  //        prep table's edge (the chef's blow brings it down), the mill's flour at the foot of the pasta counter, the cheese,
  //        the leeks gone over right across (the first jump), the lemons gone over. A quick one-two, a breath, a one-two, a breath.
  //   II.  THE BEND (round the table's west end): a long breath. The day's wine stands on the INSIDE of the bend (the lens swings
  //        wide there: a thing on the outside would be right in front of it); the crumbs run round the outside.
  //   III. THE HOT LINE (the north aisle): the range's oven door let down (the first slide - the lane beside it is free and
  //        bare), the two cooks at their pans with what each has taken off the fire at his heel, potatoes and a crate across the
  //        way - closer together, all three moves - and by the bread oven a sack of flour and then the oven's firewood, a bound
  //        apart: over, and over again.
  //   Then the chef, who is on the rat's tail and looking at the rat, meets that sack.
  // (edges in a thing's own frame - x to his LEFT - for the lanes it takes: xi the edge of its last lane, xo the table's foot)
  const SA = { R: 9.5, L: 8.5 }, NA = { R: 10.5, L: 6.5 };      // the feet of what stands either side of the way: the south aisle (prep table right, pasta counter left), the north (prep table right, the range left)
  const span = (lanes, side, A) => { const lat = lanes.reduce((a, b) => a + b, 0) / lanes.length * L.lane, inner = side > 0 ? Math.min(...lanes) * L.lane - L.lane / 2 : Math.max(...lanes) * L.lane + L.lane / 2; return { xi: -(inner - lat), xo: -(side * (side > 0 ? A.R : A.L) - lat) }; };
  const things = [], add = (o) => { const h = new Thing(game, PL, o, rule); things.push(h); return h; };
  const SB = LP.sackBody;
  const gate = (id, s, kind, lanes, prop, build, o = {}) => add({ id, s, kind, lanes, prop, mesh: build ? mesh(build, o.shadow !== false) : undefined, ...o });
  // NOTHING IS SET OUT (v64 - the owner: "as if thrown or put down at random, like a real restaurant - not as if a waiter had come and
  // built the rat an obstacle course"). What that takes, and what each thing below is held to:
  //   - nothing square to the way, nothing flush on a lane's line: each has its own turn, and its far side runs on into the mess
  //     at the table's foot. Only its NEAR edge is the game's: the lane beside it is free, its tiles bare.
  //   - no two alike, and no thing alone: each is a heap of several things with one that leads, and a reason it is there
  //     (it fell, it slid, it was dropped, it was put down in a hurry) that can be seen on the tiles round it.
  //   - no beat: a quick one-two, a breath, a quick one-two, a long breath ...
  // (a tied sack standing - leaning - and one gone over flat, its neck along its own +z)
  const sk = (b, x, z, s, ry, lean, color) => { b.push([x, 0, z], [0, ry, 0]); b.push([0, 0, 0], [lean, 0, 0]); PR.sack(b, 0, 0, 0, { s, color }); b.pop(); b.pop(); };
  const skFlat = (b, x, z, s, ry, color) => { b.push([x, 1.42 * s, z], [0, ry, 0]); b.push([0, 0, 0], [H2 * 0.97, 0, 0]); PR.sack(b, 0, -2.1 * s, 0, { s, color }); b.pop(); b.pop(); };
  // ---- I. the delivery
  // (A1: a crate of tomatoes left on the very edge of the prep table. The chef's first blow on the tiles makes it jump - it tips,
  //  turns over and comes down across the middle and the right lane, bottom up, the tomatoes out from under it)
  const DC = { g: new THREE.Group(), spill: null, e: span([0, 1], 1, SA), land: false };
  { const m = mesh((b) => { b.push([0, -CRATE.h / 2, 0]); K.crate(b, 0, 0, 0, { kind: 'tomato', seed: 4 }); b.pop(); }); DC.g.add(m);
    DC.spill = mesh((b) => { [[-2.2, -3.1, 1.1], [1.4, -3.4, 1.0], [3.4, -1.2, 1.15], [-3.3, 2.6, 1.0], [0.6, 3.2, 1.1], [2.9, 3.0, 0.95], [-0.8, -2.8, 0.9]].forEach(([x, z, k]) => PR.tomato(b, x, 0, z, 1.12 * k, true)); for (const [x, z, ry] of [[4.3, -1.9, 0.4], [-0.6, 4.2, 2.1]]) { b.push([x, 0, z], [0, ry, 0]); PR.tomatoSplat(b); b.pop(); } }, false); DC.spill.visible = false; }
  const A1 = gate('A1', sS(18), 'lane', [0, 1], 'drop', null, { mesh: DC.g, solid: true, snd: 'thunk', noPre: false });
  A1.root.add(DC.spill);
  // (A2: the mill's flour, dumped at the foot of the pasta counter: one sack standing out in the left lane, another slumped against
  //  it, one lying along the counter's foot with its neck come open, its flour out over the tiles)
  const A2 = gate('A2', A1.sHit + 14, 'lane', [-1], 'flour', (b) => {
    b.push([3.75, 0, -1.9], [0, H2 + 0.07, 0], [1, 1, 0.86]); SB(b, true); b.pop();
    sk(b, 0.36, 0.1, 1.0, H2 + 0.16, 0.07, 0xd6caa8); sk(b, 3.5, 3.3, 0.8, 0.55, -0.24, 0xcbbd9a); skFlat(b, 3.3, 0.5, 0.62, 2.5, 0xc4b48e);
    K.dusting(b, 1.2, -3.9, 2.0, 1.4, 0.4, 3); PR.flourPile(b, 2.0, 0.03, -4.4, 0.9);
  }, { solid: true, snd: 'thud', yaw: 0.03 });
  // (A3: the cheese - two wheels of parmigiano one on the other where the porter let them down, a third stood on its rim against
  //  them, the oil beside)
  const A3 = gate('A3', A1.sHit + 36, 'lane', [-1, 0], 'cheese', (b) => {
    K.wheel(b, -0.25, 0, -0.25, { ry: 0.4, seed: 2 }); K.wheel(b, 0.2, 2.9, 0.25, { ry: 1.9, seed: 5 });
    K.wheel(b, 3.5, 0, 0.5, { r: 2.3, h: 2.4, ry: Math.PI + 0.12, lean: 1.3, seed: 8 });
    K.tin(b, 5.7, 0, -3.3, 0.3); K.tin(b, 4.4, 0, -4.2, 1.1, 0x8a2a20);
  }, { solid: true, snd: 'thunk', yaw: -0.05 });
  // (A4: the leeks - their crate has gone over at the counter's foot and they lie right across the way)
  const A4 = gate('A4', A3.sHit + 13, 'low', [-1, 0, 1], 'leeks', (b) => LP.leeks(b), { h: 1.4, snd: 'thud', yaw: -0.06 });
  // (A5: the lemons - a crate over on its side in the right lane, what was in it gone on over the tiles; the peppers it stood on, the oil)
  const A5 = gate('A5', A4.sHit + 18, 'lane', [1], 'lemons', (b) => {
    K.crateTipped(b, -1.5, 0.1, { ry: -0.35, kind: 'lemon', seed: 3 });
    K.spill(b, 'lemon', [[0.5, 3.3, 1], [-0.8, 4.2, 0.95], [-2.4, 3.2, 1], [0.9, 2.2, 0.9], [-3.3, 5.2, 1.05], [-4.7, 3.6, 0.95], [-5.2, 6.6, 1], [-3.9, 7.8, 0.9]]);
    K.crate(b, -4.1, 0, -3.4, { ry: H2 + 0.22, kind: 'pepper', seed: 6, w: 5.4 }); K.tin(b, -5.5, 0, 0.9, 0.5);
  }, { solid: true, snd: 'thunk' });
  // ---- II. the bend
  // (W1: the day's wine, brought up from the cellar and stood down on the inside of the bend - three demijohns in their straw. The
  //  way round is the OUTSIDE - where the lens, which swings wide, sees all of it and is never in among them)
  const W1 = gate('W1', sApex, 'lane', [0, 1], 'wine', (b) => {
    K.demijohn(b, 0.85, 0, -1.2, { r: 2.1, h: 6.3, ry: 0.4 }); K.demijohn(b, -1.3, 0, 2.0, { r: 1.7, h: 5.2, ry: 2.1, straw: 0xa07a3c }); K.demijohn(b, 1.65, 0, 2.6, { r: 1.3, h: 4.2, ry: 1.1, glass: 0x4f6f34, straw: 0xc09a58 });
    K.scraps(b, [[-2.3, -0.9], [0.1, 0.9], [2.5, 0.5], [-0.5, 4.0], [-3.2, 3.1], [1.2, -3.6]], 0xc9a85e, 1.3);
  }, { solid: true, snd: 'thunk', always: true });      // (always: the cellar's wine was there before any of this - the kitchen run goes past it too. story.js)
  // ---- III. the hot line
  // (the two cooks at their pans stand IN the left lane, their backs to the way - and by each one's heel what he has taken off the
  //  fire: the one his tall stock pot, the other the wide copper one. The lens takes out whoever it is about to run into; the pot stays.)
  const cookAt = (x) => crowd?.workers?.find((w) => Math.abs(w.h.root.position.x - x) < 2.5 && Math.abs(w.h.root.position.z - (AN - L.lane)) < 2.2) || null;
  const HOT = { x0: -34, x1: 36, lo: 0.9, hi: 1.8 };      // (where the lens keeps to the gap between the cooks' backs: their x run, and its sides - the range's men stand at -3, the prep table's at +6.2. v72: hi 1.8 - with him in the right lane it stays off the prep men's heels and looks past them at him)
  const cooks = [cookAt(-19.4), cookAt(17.2)], beside = (crowd?.workers || []).filter((w) => { const p = w.h.root.position; return p.x > -62 && p.x < 72 && Math.abs(p.z - AN) < 9; });
  const POT = (z, copper) => (b) => { const e = span([-1], -1, NA); K.stockpots(b, e.xi, e.xo, z, copper); };
  const cookGate = (id, w, x0, z, copper) => gate(id, sN(w?.h.root.position.x ?? x0) - 1.6, 'lane', [-1], 'cook', POT(z, copper), { solid: true, who: w, snd: 'clang' });
  const DOOR = (b) => { const e = span([-1, 0], -1, NA); K.ovenDoor(b, e.xo, e.xi + 0.2); };
  const N1 = gate('N1', sN(-41.5), 'high', [-1, 0], 'door', DOOR, { snd: 'clang' });
  N1.live = (tti, dt, g) => {
    if (pl.sliding && tti > 0 && tti < 1.25 && N1.lanes.includes(pl.lane)) pl.hold = true;      // (gone flat early for it: he stays flat till he is through - the arrow is up a full second before)
    if (g.state !== 'play' || tti > 3.4 || tti < 0.75) return; N1.st = (N1.st || 0) - dt; if (N1.st > 0) return; N1.st = 0.22; const p = N1.root.position, f = PL.at(N1.sHit, _f), x = 1.0; g.fx.steam(p.x - f.rx * x, 4.2, p.z - f.rz * x, 1, 1.4);
  };      // (the loaves on it are just out: they steam)
  const N2 = cookGate('N2', cooks[0], -19.4, -1.5, false);
  // (N2C: the potatoes - a sack of them stood in the right lane, one slumped on it, one gone over and its potatoes out; the onions behind)
  const N2C = gate('N2C', N2.sHit + 4.8, 'lane', [1], 'spuds', (b) => {
    sk(b, -0.3, -0.1, 0.96, H2 - 0.14, 0.05, 0x9a7a4c); sk(b, -3.6, 1.5, 0.82, 0.5, -0.22, 0x8c6c40); skFlat(b, -3.6, -2.7, 0.8, -2.2, 0xa5844f);
    [[-1.0, -3.1], [0.4, -3.5], [-2.3, -4.9], [-0.4, -2.6], [-4.9, -5.3], [-2.9, -6.2]].forEach(([x, z], i) => K.potato(b, x, 0, z, 0.9 + 0.2 * ((i * 7) % 3) / 2, i));
    K.crate(b, -5.9, 0, 3.6, { ry: 0.14, kind: 'onion', seed: 7, w: 4.6, d: 4.0 });
  }, { solid: true, snd: 'thud', lat: L.lane + 0.36 });
  // (N3: a crate put down askew across the left and the middle lane, on the range side between the two cooks - and the aubergines'
  //  crate gone over at the range's foot)
  const N3 = gate('N3', sN(1.0), 'lane', [-1, 0], 'crate2', (b) => {      // (v72: on the RANGE side - left and middle - so the way past it is to the right, out in the open: never in behind the first cook's back)
    K.crate(b, 0.7, 0, 0.1, { ry: -0.2, kind: null, mark: 'lemon', seed: 9 });
    K.crateTipped(b, 4.4, 2.6, { ry: -2.6, kind: 'eggplant', seed: 4, w: 4.2 }); K.spill(b, 'eggplant', [[3.4, -1.6, 1], [4.6, -2.9, 0.95]]);
    K.tin(b, 4.9, 0, 5.4, 0.3);
  }, { solid: true, snd: 'thunk' });
  const N4 = cookGate('N4', cooks[1], 17.2, 0.5, true);
  // (N5: by the bread oven, where the flour is kept: a sack slid off its pile, right across - not square: as it fell)
  const SACK_N = (b) => { b.push([0, 0, 0], [0, Math.PI, 0]); LP.sack(b); b.pop(); };      // (in the north aisle the pile it fell off stands at the prep table's foot, his right: the range is on his left)
  const N5 = gate('N5', sN(33.55), 'low', [-1, 0, 1], 'sack', SACK_N, { h: 1.6, snd: 'thud', yaw: 0.13 });
  // (N6: the oven's firewood - the stack at the table's foot has let go and the billets lie over the way, every one its own way.
  //  A bound and a stride on from the sack: even off the latest of jumps over that he is down in time to go again)
  const N6 = gate('N6', N5.sHit + 14.65, 'low', [-1, 0, 1], 'logs', (b) => {
    [[-3.7, -0.5, 0.12, 5.6, 0.82, 0, 0, 1], [1.7, 0.6, -0.2, 6.0, 0.78, 0, 0, 2], [4.7, -0.8, 0.42, 4.2, 0.7, 0, 0, 3], [-0.9, -1.4, -0.06, 4.6, 0.66, 0, 0, 4], [-2.3, 1.0, 0.36, 4.4, 0.6, 0.3, 0.13, 5], [-6.9, 0.7, -0.5, 4.8, 0.75, 0, 0, 6]]
      .forEach(([x, z, ry, len, r, y, rz, sd]) => K.billet(b, x, y, z, { len, r, ry, rz, seed: sd }));
    for (const [x, y, z, r, sd] of [[-9.9, 0, 1.2, 0.8, 7], [-8.4, 0, 1.0, 0.75, 8], [-9.2, 1.36, 1.1, 0.72, 9], [-9.8, 0, -3.9, 0.7, 10]]) K.billet(b, x, y, z, { len: 5.4, r, ry: H2 + 0.05 * (sd - 8), seed: sd });      // what is left of the stack
    K.scraps(b, [[-5.2, 1.9], [-1.6, 2.4], [0.9, -2.2], [3.3, 1.9], [-3.9, -2.3], [5.6, 1.2], [-7.6, -1.4], [2.2, 3.3]], 0x5a3c22, 1.2);
  }, { h: 1.5, snd: 'thud' });
  const LAST = N6;
  // WHAT LIES ABOUT (it is no part of the game: nothing here can be run into). At the feet of the tables, either side of the way: what
  // a kitchen in the middle of service has standing there - so that the things above are not things set out on a bare floor but
  // where that mess comes out into the way. On the tiles of the way itself only what is flat and dull: skins and scraps, a cloth,
  // a spoon. (x to his LEFT, z ahead - at s along the lap, lat to his right)
  const MESS = { tall: null, flat: null };
  { const at = (b, s, lat, ry, fn) => { const f = PL.at(s, _f); b.push([f.x + f.rx * lat, 0, f.z + f.rz * lat], [0, f.heading + ry, 0]); fn(); b.pop(); };
    const s0 = A1.sHit, n0 = N1.sHit;
    MESS.tall = mesh((b) => {
      // the south aisle: the pasta counter's foot (his left, lat -8.5) and the prep table's (his right, +9.5)
      at(b, s0 + 6.5, -6.9, 0.3, () => { K.tin(b, 0, 0, 0, 0.2); K.tin(b, 1.5, 0, 1.3, 1.2, 0x8a2a20); PR.jar(b, -0.7, 0, 2.6, { r: 0.8, h: 2.1, s: 1.2 }); });
      at(b, s0 + 8, 7.4, -0.4, () => { PR.saucepan(b, 0, 0, 0, { r: 1.5, h: 1.6, color: C.copper, ry: 0.7 }); b.push([-0.7, 0.06, 3.1], [0.06, 0, 0]); PR.potLid(b, { r: 1.5 }); b.pop(); });
      at(b, s0 + 24, 7.3, 0.25, () => { K.crate(b, 0, 0, 0, { w: 4.4, h: 2.7, d: 4.2, kind: null, open: true, mark: 'tomato', seed: 12 }); for (let i = 0; i < 6; i++) PR.bottle(b, -1.2 + (i % 3) * 1.2, 0.35, -0.7 + ((i / 3) | 0) * 1.4, { h: 3.9, r: 0.5, color: i % 2 ? C.glassG : 0x3a2a1a }); });
      at(b, s0 + 27.5, -6.8, 0, () => { K.crate(b, 0, 0, 0, { w: 3.8, d: 3.6, ry: 0.15, kind: 'eggplant', seed: 13 }); K.spill(b, 'eggplant', [[-0.9, 3.1, 0.95]]); });
      at(b, s0 + 44, 7.6, 0, () => { PR.saucepan(b, 0, 0, 0, { r: 1.7, h: 1.9, color: C.steel, ry: 2.2 }); PR.saucepan(b, 0.1, 1.95, 0.1, { r: 1.35, h: 1.5, color: C.copper, ry: 0.5 }); b.push([-0.3, 0, -3.6], [0, 0.6, 0]); PR.colander(b, { r: 1.5 }); b.pop(); });
      at(b, s0 + 57, -7.0, H2 + 0.14, () => { b.push([0, 2.25, 0], [0, 0, H2]); PR.stool(b, 0, -3.5, 0, { h: 7, r: 2.2 }); b.pop(); });      // (a stool, knocked over)
      at(b, s0 + 60.5, 7.5, 0.15, () => { PR.cardboardBox(b, 0, 0, 0, { w: 4.4, h: 3.2, d: 4.0, ry: 0.2 }); PR.cardboardBox(b, 0.4, 3.2, -0.2, { w: 3.2, h: 2.2, d: 3.0, ry: -0.3 }); });
      at(b, s0 + 76, 6.6, 0, () => K.spill(b, 'lemon', [[0, 0, 1], [-1.2, 3.1, 0.95], [0.8, 6.4, 1]]));      // (the lemons that rolled furthest)
      // the north aisle: the prep table's foot (his right, +10.5). The range is hard by his left: nothing stands there but the cooks
      at(b, n0 - 9, 8.4, 0.2, () => { K.crate(b, 0, 0, 0, { w: 4.6, h: 3.0, d: 4.2, kind: 'pepper', seed: 15 }); K.tin(b, 2.3, 0, 2.9, 0.8); });
      at(b, n0 + 11, 8.3, -0.3, () => { sk(b, 0, 0, 0.72, 0.4, 0.06, 0xa5844f); for (const [x, z, k] of [[2.3, 1.0, 1], [2.9, -0.6, 0.9], [1.6, 2.6, 0.95]]) PR.onion(b, x, 0, z, 1.15 * k); });
      at(b, n0 + 31, 8.2, 0, () => { PR.cardboardBox(b, 0, 0, 0, { w: 4.8, h: 3.4, d: 4.2, ry: -0.25 }); for (let i = 0; i < 3; i++) PR.jar(b, 2.3 - i * 0.2, 0, 2.6 + i * 1.6, { r: 0.8, h: 2.0, s: 1.15, content: i % 2 ? C.sauce : 0x6a7a2a }); });
      at(b, n0 + 46, 6.4, 0.6, () => { b.push([0, 0, 0], [0, 0, 0]); PR.colander(b, { r: 1.6 }); b.pop(); PR.ladle(b, -1.9, 0.12, 1.6, { ry: 0.9, rz: H2, s: 1.5 }); });      // (dropped when the shouting began)
      at(b, n0 + 68, 8.4, 0.1, () => { K.crate(b, 0, 0, 0, { w: 5.0, d: 4.2, ry: -0.2, kind: 'tomato', seed: 17 }); K.spill(b, 'tomato', [[3.0, 1.2, 1], [3.5, -1.5, 0.95]]); });
    });
    MESS.flat = mesh((b) => {
      at(b, s0 + 22, 0.6, 0, () => K.scraps(b, [[0, 0], [1.6, 1.2], [-2.3, 2.9], [0.6, 4.4], [3.1, 5.1], [-1.2, 7.2]], 0xb08a52));      // onion skins
      at(b, s0 + 31, 2.4, 0.7, () => K.spoon(b, 0, 0));
      at(b, s0 + 40.5, -2.2, 0, () => K.scraps(b, [[0, 0], [-1.4, 1.5], [1.1, 2.4], [0.2, -1.8]], 0x5c7a36, 1.3));      // leek tops
      at(b, s0 + 56.5, -1.9, 0.5, () => K.cloth(b, 0, 0));
      at(b, s0 + 60, 2.8, 0, () => K.scraps(b, [[0, 0], [1.2, 2.1], [-0.9, 3.8], [2.2, -1.4]], 0xb08a52));
      at(b, n0 - 12, -0.4, 0, () => K.scraps(b, [[0, 0], [2.3, 1.7], [-1.8, 3.4], [0.9, 5.6], [-0.6, -2.5]], 0x4f7a34, 1.2));      // basil off the pass
      at(b, n0 + 13, 2.9, -0.9, () => K.spoon(b, 0, 0));
      at(b, n0 + 30, -2.7, 0, () => K.scraps(b, [[0, 0], [1.5, 1.1], [-0.4, 2.8], [2.6, 3.6]], 0xb08a52));
      at(b, n0 + 49, -1.4, -0.4, () => K.cloth(b, 0, 0));
    }, false);
    for (const m of [MESS.tall, MESS.flat]) { m.visible = false; scene.add(m); } }
  // (run into: the pot rings and rocks on its foot - and the man whose heels it stands at hops)
  for (const h of [N2, N4]) {
    h.onKnock = (t) => { const k = Math.exp(-4 * t), m = h.mesh, w = h.who; m.rotation.set(0.07 * k * Math.sin(t * 19), 0, 0.06 * k * Math.sin(t * 15 + 1)); m.position.set(0, 0.12 * k * Math.abs(Math.sin(t * 19)), 0.3 * (1 - k)); if (w) w.h.root.position.y = t < 0.34 ? 1.5 * Math.sin(Math.PI * t / 0.34) : 0; };
    h.onRestore = () => { if (h.who) h.who.h.root.position.y = 0; };
  }
  // THE CRATE OFF THE TABLE (A1), all of it a function of the time left: on the table's edge - the blow: it jumps, slides out over
  // the edge and rocks there - it goes: over the edge, turning as it falls, bottom up by the time it is down - a bounce, and it lies.
  { const _shp = new THREE.Vector3(); const { g, spill, e } = DC, xe = e.xo, TOP = 13.0, hh = CRATE.h / 2, x0 = xe - 2.3, x1 = xe + 0.2, f = PL.at(A1.sHit, {});
    const pose = (tti) => {
      if (tti > DROP.hop) { g.position.set(x0, TOP + hh, 0); g.rotation.set(0, 0.05, 0); return; }
      if (tti > DROP.fall) {      // the blow has made it jump: out over the edge, rocking further each time
        const u = (DROP.hop - tti) / (DROP.hop - DROP.fall), out = ease.outCubic(clamp(u / 0.3)), rock = 0.05 + 0.3 * u * u + 0.09 * u * Math.sin(u * 17);
        g.position.set(lerp(x0, x1, out) + hh * Math.sin(rock) * 0.6, TOP + hh + 0.6 * Math.sin(Math.PI * clamp(u / 0.16)) - hh * (1 - Math.cos(rock)) * 0.5, 0); g.rotation.set(0, 0.05, -rock); return;
      }
      if (tti > DROP.land) {      // gone: it turns over as it falls
        const u = 1 - (tti - DROP.land) / (DROP.fall - DROP.land), a = lerp(0.44, Math.PI, ease.inOutQuad(u));
        g.position.set(lerp(x1 + 0.8, 0, ease.outQuad(u)), lerp(TOP + hh, hh, u * u) + 1.2 * Math.sin(Math.PI * u) * (1 - u), 0); g.rotation.set(0.25 * Math.sin(Math.PI * u), lerp(0.05, 0.2, u), -a); return;
      }
      const t = DROP.land - tti, k = Math.exp(-7 * t);      // down: one short bounce, it rocks and lies askew on what came out of it
      g.position.set(0, hh + 0.75 * k * Math.abs(Math.sin(t * 15)), 0); g.rotation.set(0.06 * k * Math.sin(t * 19), 0.2, -Math.PI + 0.07 * (1 - k) + 0.09 * k * Math.sin(t * 15));
    };
    A1.live = (tti, dt, g2) => {
      if (A1.knockT >= 0) return; pose(tti); spill.visible = tti <= DROP.land;
      if (tti > DROP.land && tti < DROP.fall + 0.1) { g.getWorldPosition(_shp); g2.markers.shade(_shp.x, _shp.y - hh, _shp.z, CRATE.w * 0.42, 0, 14); }      // (v76: its own shadow under it as it falls)
      const rk = g2.readK || 1, span0 = 1.3 * rk;
      if (tti > DROP.land - 0.02 && tti < DROP.land + span0) g2.markers.show(f.x + f.rx * A1.lat, 0, f.z + f.rz * A1.lat, clamp(1 - (tti - DROP.land) / span0), CRATE.w + 0.5, CRATE.d + 0.6, -f.heading, 0.5);
      if (g2.state !== 'play') return;
      if (!DC.hop && tti <= DROP.hop && tti > DROP.hop - 0.3) { DC.hop = true; g2.audio?.sfx('cratecreak', 0.9); }
      if (!DC.land && tti <= DROP.land && tti > DROP.land - 0.3) {
        DC.land = true; const x = f.x + f.rx * A1.lat, z = f.z + f.rz * A1.lat;
        g2.audio?.sfx('crash', 1.0); g2.audio?.sfx('thud', 0.8); dir.shake(0.34); dir.impact(0.2, 0, 0.3); navigator.vibrate?.(24);
        g2.fx.chunks(x, 0.6, z, 16, [0.8, 0.1, 0.05], 7, 0.36); g2.fx.dust(x, 0, z, 8, 5, 0.8); g2.fx.ring(x, 0, z, 6, [1, 0.9, 0.75], 0.5);
      }
    };
    A1.onKnock = (t) => { const k = Math.exp(-5 * t); g.position.set(0, hh + 0.3 * k * Math.abs(Math.sin(t * 20)), 0.4 * (1 - k)); g.rotation.set(0.05 * k * Math.sin(t * 17), 0.2 + 0.1 * (1 - k), -Math.PI + 0.07 + 0.05 * k * Math.sin(t * 15)); };
    A1.onRestore = () => { DC.hop = false; DC.land = false; spill.visible = false; pose(9); };
    pose(9);
  }

  // ================================================================== the chef on his tail
  // What is seen of him. (1) AS THE LAP STARTS he stands ahead, at the table's edge of the south aisle, the copper pan up over his
  // head; the rat goes past his feet, he swings round after it - and the pan comes down on the tiles behind its tail. (2) From then
  // on he is behind the lens: when he is CLOSE his shadow lies over the lanes and the pan comes down behind the tail again and
  // again; when the rat runs clean he drops back and there is only his voice. (3) The catch: the pan comes down on the rat.
  // (4) The end of it: the rat goes under the service trolley, the chef goes INTO it.
  // HIS MARK: dead ahead of the rat as it comes off the fling - just outside the first corner, between it and the door it was
  // making for. So the rat runs AT him for a second (the pan up, "ECCOTI!"), the way bends away at his feet, and the pan comes
  // down on the tiles where its tail just was.
  const VX = { x: P0.x + sl * (AS - P0.z), z: AS }, CHEF0 = { x: VX.x + P0.fx * 9.5, z: VX.z + P0.fz * 9.5 };
  const sA1 = PL.nearest(VX.x - 5, AS), sSlam0 = sA1 + 2.4;      // (the first blow: as he straightens out of the corner)
  const PK = 1.25, HL = 6.3 * PK, HH = 0.83 * PK;      // (his own pan: a quarter bigger than the ones he throws - HL from its middle to his fist on the handle, HH the handle above its bottom)
  const pan = mesh((b) => PR.fryingPan(b, 0, 0, 0, { r: 1.5, color: C.copper, metal: 1, rough: 0.3, food: 0x2b1f1a })); pan.scale.setScalar(1.6 * PK); pan.visible = false; scene.add(pan);      // (its cooking face black with years of use: a pan, not a gold dish)
       // (one pan: in his fists, through the swing, on the tiles)
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex(), color: 0x07050c, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  shadow.rotation.x = -H2; shadow.renderOrder = 2; shadow.visible = false; scene.add(shadow);
  // (stage 0: on his mark, the pan up in his fist - 1: the swing and the blow - 2: after him, one more wild blow - 3: behind the lens)
  const VIG0 = game.app.gfx.look.vig;
  const HN = { t: 0, stage: 3, slamT: -1, slamDur: 0.15, back: TAIL, side: -1, own: false, kill: false, haul: 0, next: 9, n: 0, hit: V(), off: V(), from: V(), q0: new THREE.Quaternion(), q1: new THREE.Quaternion(), yaw: 0, ring: -1, sk: 0, steps: 0, said: 0, sayT: 0, saidIntro: false, preRan: false, preHud: false, wild: false, crash: false, lurch: 0, look: 0 };
  const LINES_NEAR = ['TI PRENDO!', 'VIENI QUA!', 'ECCOTI!'], LINES_FAR = ['FERMATI!', 'TORNA QUI!', 'MALEDETTO!'];
  const voice = (g, ln, power, back = 20) => { const f = clip.frame; g.audio?.voice('chef', ln, power, V(f.x - f.fx * back, 12, f.z - f.fz * back)); };
  const _el = V(), _hd = V(), _dx = V(), _dy = V(), _dz = V(), _m4 = new THREE.Matrix4(), _eu = new THREE.Euler(), _w = V();
  /** the point on the tiles `back` behind him, in his lane */
  const behind = (c, back, out) => { const f = PL.at(Math.max(0, c.s - back), _g); return out.set(f.x + f.rx * pl.x, 0, f.z + f.rz * pl.x); };
  /** the pan lying flat, its handle towards (dx, dz) */
  const flatQ = (dx, dz, out) => out.setFromEuler(_eu.set(0, Math.atan2(-dz, dx), 0, 'YZX'));
  // THE MAN ON HIS MARK: a two-handed swing. All of it in HIS frame (x to his left, y up, z ahead of him - world units).
  const chefW = (x, y, z, out) => { const r = chef.h.root, c = Math.cos(r.rotation.y), s = Math.sin(r.rotation.y); return out.set(r.position.x + x * c + z * s, y, r.position.z - x * s + z * c); };
  // The swing in keys: where his left fist is (the end of the handle) and which way the handle runs on from it to the pan.
  // 0: wound up at his left shoulder, the pan beside his head (seen from far off) - up over his head - out and down - he lets it go
  const SW = [
    { t: 0.0, f: [4.4, 21.6, 3.8], u: [0.55, 0.78, -0.3] },
    { t: 0.34, f: [3.2, 25.2, 3.4], u: [0.26, 0.95, -0.14] },
    { t: 0.66, f: [1.0, 21.5, 6.4], u: [0.04, 0.55, 0.83] },
    { t: 0.84, f: [0.4, 13.5, 5.6], u: [0, -0.8, 0.6] },
    { t: 1.0, f: [0.2, 11.0, 5.4], u: [0, -0.86, 0.5] },
  ], REL = 0.84;
  const _F = V(), _U = V(), _N = V(), _Zv = V(), _pp = V(), _pq = new THREE.Quaternion(), _w2 = V();
  /** the swing at sw (0..1): _F his left fist, _U the handle's way on from it, _pp / _pq the pan's own place and turn (zk: how far out it lands) */
  const swingAt = (sw, zk = 1) => {
    let i = 0; while (i < SW.length - 2 && sw > SW[i + 1].t) i++;
    const a = SW[i], b = SW[i + 1], k = smooth((sw - a.t) / (b.t - a.t)), zz = lerp(1, zk, smooth((sw - 0.45) / 0.3));
    chefW(lerp(a.f[0], b.f[0], k), lerp(a.f[1], b.f[1], k), lerp(a.f[2], b.f[2], k) * zz, _F);
    const r = chef.h.root, c = Math.cos(r.rotation.y), sn = Math.sin(r.rotation.y), ux = lerp(a.u[0], b.u[0], k), uy = lerp(a.u[1], b.u[1], k), uz = lerp(a.u[2], b.u[2], k);
    _U.set(ux * c + uz * sn, uy, -ux * sn + uz * c).normalize();
    _N.set(c, 0, -sn); _N.crossVectors(_U, _N).normalize();      // its open side: back at him while it is up, up as it comes down (it lands on its bottom)
    _dx.copy(_U).negate(); _Zv.crossVectors(_dx, _N);
    _pq.setFromRotationMatrix(_m4.makeBasis(_dx, _N, _Zv)); _pp.copy(_F).addScaledVector(_U, HL).addScaledVector(_N, -HH);
  };
  const ZK = () => clamp(Math.hypot(HN.hit.x - CHEF0.x, HN.hit.z - CHEF0.z) / 10.5, 0.75, 1.05);
  const _fr = V(), _pl = V(), _pr = V(), _rc = V();
  /** both his fists on the handle (after the pose is applied); while it is still his (sw <= REL) the pan goes with them.
   *  rec: after the blow - his arms come back in to him as he straightens up to go after the rat */
  const holdPan = (sw, zk = 1, rec = 0, own = true) => {
    const h = chef.h; swingAt(sw, zk); _fr.copy(_F).addScaledVector(_U, 1.9 * PK);
    if (rec > 0) { _F.lerp(chefW(3.0, 16.5, 3.6, _rc), rec); _fr.lerp(chefW(-3.0, 16.0, 4.0, _rc), rec); }
    h.reach(1, _F, chefW(10, 13, -1, _pl)); h.reach(-1, _fr, chefW(-9, 12, 5, _pr));
    if (own && sw <= REL) { pan.position.copy(_pp); pan.quaternion.copy(_pq); pan.visible = h.root.visible; }
  };
  /** his body (up: wound up; sw: the swing, 0..1) - turned to the rat, or to where the pan is going */
  const chefPose = (dt, up, sw, aim, rec = 0) => {
    const h = chef.h, p = h.pose, r = h.root, t = HN.t, mp = mouse.root.position, down = smooth((sw - 0.3) / 0.6) * (1 - 0.85 * rec), w = up * (1 - down) * (1 - rec);
    HP.stand(p, t); HP.smash(p, w, down, -1); lookAt(h, mp, 0.9); HP.shout(p, t, 0.5 + 0.5 * up);
    p.twist += 0.32 * w - 0.22 * down; p.bend += 0.3 * down - 0.05 * w; p.y -= 1.5 * down; p.lLk += 0.45 * down; p.lRk += 0.45 * down; p.lLs += 0.1; p.lRs += 0.1;
    p.y += 0.3 * w * Math.abs(Math.sin(t * 8.5)); p.lean += 0.12 * rec;      // (on his toes: he cannot wait. After the blow: off after it)
    p.gripL = 1; p.gripR = 1;
    const to = aim || mp; r.position.set(CHEF0.x, 0, CHEF0.z); r.rotation.set(0, dampAngle(r.rotation.y, Math.atan2(to.x - CHEF0.x, to.z - CHEF0.z), 10, dt), 0);
    h.apply(dt); h._lensHid = false; chef.show(null);
  };
  /** is any of him in the picture? (he is taken out only when he is out of it) */
  const seen = (g, m = 1.14) => {
    const cam = g.app.camera, h = chef.h; h.handPos(1, _hd); h.handPos(-1, _el);
    for (const q of [chefW(0, 25, 1, _w), chefW(5, 21, 2, _w2), chefW(-5, 21, 2, _dy), chefW(0, 12, 1, _dz), chefW(3, 1, 0, _Zv), chefW(-3, 1, 0, _N), _hd, _el]) { q.project(cam); if (Math.abs(q.x) < m && Math.abs(q.y) < m && q.z < 1) return true; }
    return false;
  };
  /** the pan starts down onto the point `back` behind him (0 = onto HIM), landing in dur s. own: out of the chef's fist, on his mark
   *  (it starts where it is). Otherwise he is behind the lens: it comes in out of the `side` of the picture his arm is on. */
  /** bare tiles at (s, x)? room for the whole pan to lie, clear of everything set out along the way (a light thing knocked on lies further along) */
  const bare = (s, x) => !things.some((h) => !h.off && Math.abs(s - h.sHit - (h.knockT >= 0 ? h.skid : 0)) < FOOT[h.prop][1] + 3.3 && Math.abs(x - h.lat) < FOOT[h.prop][0] + 3.1);
  const PAN_ON = 0.46;      // (how high the pan lies when it has him under it: on his back, flat as he is)
  const slam = (g, c, back, dur = 0.15, side = -1, own = false, kill = false) => {
    const f = c.frame; HN.slamT = 0; HN.slamDur = dur; HN.back = back; HN.side = side; HN.own = own; HN.kill = kill; HN.haul = 0; HN.ring = -1; HN.sk = 0; behind(c, back, HN.hit);
    if (!own) { HN.off.set(f.rx * 7.5 * side - f.fx * 3.2, 5.2, f.rz * 7.5 * side - f.fz * 3.2); HN.yaw = Math.atan2(f.fz * 0.75 - f.rz * 0.66 * side, -f.fx * 0.75 + f.rx * 0.66 * side); pan.position.copy(HN.hit).add(HN.off); }
    pan.visible = true; g.audio?.sfx('whoosh', 0.5);
  };
  const hunt = {
    onStumble(g, c) { if (R.gone) return; HN.next = Math.min(HN.next, 0.32); if (HN.sayT <= 0) { voice(g, LINES_NEAR[HN.said++ % LINES_NEAR.length], 1.25, 16); HN.sayT = 2.2; } },
    reset(c) {
      HN.slamT = -1; HN.ring = -1; HN.next = 9; HN.steps = 0; HN.sayT = 0; HN.lurch = 0; HN.look = 0; HN.n = 0; pan.visible = false; shadow.visible = false; shadow.material.opacity = 0;
      HN.stage = c.s < sSlam0 - 1 ? 0 : 3; HN.crash = c.s > LAST.sHit + 10.5; R.gone = HN.crash; HN.wild = false; fly.hide();
      if (HN.preRan) HN.preRan = false; else HN.saidIntro = HN.stage !== 0;      // (straight off the fling he has just said it)
    },
    /** the last moments of the fling (chaos.js): he is already on his mark as the lens comes round behind the rat - the pan going up */
    pre(g, dt, tt) {
      const r = chef.h.root; HN.t += dt; if (!HN.preRan) { r.rotation.y = Math.atan2(P0.x - CHEF0.x, P0.z - CHEF0.z); HN.saidIntro = false; HN.preRan = true; }
      r.visible = true; chefPose(dt, 0.4 + 0.6 * smooth(tt / 0.3), 0); holdPan(0.02); hunt.hail(g, tt > 0.3);
      if (!HN.preHud) { HN.preHud = true; g.ui.noLives?.(true); }      // (the hearts go as he comes: from here HE is what the rat has to lose)
    },
    hail(g, now) {
      if (HN.saidIntro || !now) return; HN.saidIntro = true;
      g.ui.bubble?.('ECCOTI!', 0.235, 0.165, { life: 1.0, size: 1.0, kind: 'shout', tilt: -5 }); g.audio?.voice('chef', 'ECCOTI!', 1.25);
    },
    /** every frame of the lap (and of the catch) */
    update(g, c, dt) {
      const f = c.frame, play = g.state === 'play', r = chef.h.root, h = chef.h;
      HN.sayT -= dt; HN.t += dt;
      // (1) the opening: the man himself, on his mark
      if (HN.stage < 2) {
        const tti = (sSlam0 - c.s) / SP;      // s until the pan is down
        if (HN.stage === 0) {
          r.visible = true; chefPose(dt, 1, 0); holdPan(0.02 + 0.02 * Math.sin(HN.t * 7)); hunt.hail(g, play);
          if (play && tti <= 0.3) { HN.stage = 1; slam(g, c, TAIL, Math.max(0.14, tti), -1, true); }
        } else {
          // the swing: up over his head and down with all of him - the pan leaves his fists on the way down and has the tiles
          const sw = HN.ring >= 0 ? 1 : Math.pow(clamp((HN.slamT + (play ? dt : 0)) / HN.slamDur), 1.5);
          const rec = HN.ring >= 0 ? smooth(HN.ring / 0.24) : 0;
          if (r.visible) { chefPose(dt, 1, sw, HN.ring > 0.06 ? null : HN.hit, rec); holdPan(sw, ZK(), rec, false); }
          if (r.visible && HN.ring >= 0 && (HN.ring > 0.6 || !seen(g))) r.visible = false;      // (he goes out of the side of the picture as the lens runs on - and only then is he behind it)
          if ((HN.ring > 0.5 && !r.visible) || (g.state !== 'play' && g.state !== 'fail')) { HN.stage = 2; r.visible = false; pan.visible = false; HN.slamT = -1; }
        }
      } else {
        if (r.visible) { r.visible = false; chef.show(null); }
        const tti = (sSlam0 - c.s) / SP;
        if (HN.stage === 2 && play && tti < -0.85 && HN.slamT < 0 && !HN.wild) { HN.wild = true; slam(g, c, TAIL + 0.6, 0.15, -1); }
        if (HN.stage === 2 && tti < -1.75 && HN.slamT < 0) { HN.stage = 3; HN.next = R.D > 0 ? 0.3 : 9; if (play && R.D <= 0) { voice(g, 'FERMATI!', 0.85, 34); HN.sayT = 2; } }
      }
      // (2) how close he is
      const nearWant = R.gone ? 0 : HN.stage < 3 ? ((sSlam0 - c.s) / SP < 0.5 ? 1 : 0) : R.D > 0 || R.catchT >= 0 ? 1 : 0;
      R.near = damp(R.near, nearWant, nearWant > R.near ? 9 : 2.2, dt);
      // his shadow, thrown ahead of him over the lanes (the toque, the shoulders, the pan up): it comes up from behind and lies over
      // the rat and the tiles ahead, sways with his stride, lurches with every blow - and slides back off the picture when he drops back
      { const k = HN.stage >= 2 ? smooth(R.near) : 0, sh = shadow; sh.visible = k > 0.02; if (sh.visible) {
        const st = Math.sin(HN.t * 11), ahead = lerp(-30, 3, k) + 0.5 * st + 2.4 * HN.lurch, fa = PL.at(clamp(c.s + ahead, 0, PL.length), _h), lx = pl.x * 0.55 + 0.55 * Math.sin(HN.t * 5.5);
        sh.position.set(fa.x + fa.rx * lx, 0.045, fa.z + fa.rz * lx); sh.rotation.z = fa.heading + Math.PI; sh.scale.set(11.5 + 0.3 * st, 44, 1); sh.material.opacity = 0.66 * k;      // (his head just ahead of the rat, the hat long over the lanes beyond; the bulk of him is what the rat runs in)
      } }
      HN.lurch = damp(HN.lurch, 0, 6, dt); g.app.gfx.look.vig = VIG0 + 0.3 * smooth(R.near) * (R.gone ? 0 : 1);      // (... and the edges of the picture close in)
      // his footfalls, when he is that close
      if (play && R.near > 0.5 && HN.stage >= 2) { HN.steps -= dt; if (HN.steps <= 0) { HN.steps = 0.29; g.audio?.sfx('land', 0.55); dir.shake(0.035); } }
      // the pan, again and again, on the tiles behind his tail
      // (never where a thing stands: a pan does not come down through a trolley - he waits for bare tiles behind the rat)
      if (play && HN.stage === 3 && !R.gone && R.catchT < 0) { HN.next -= dt; if (HN.next <= 0 && HN.slamT < 0) { if (R.near > 0.6 && bare(c.s - TAIL, pl.x) && bare(c.s - TAIL + 2.8, pl.x)) { slam(g, c, TAIL, 0.15, HN.n++ % 3 === 2 ? 1 : -1); HN.next = 0.78; } else HN.next = 0.06; } }
      // (3) the catch: this one is for him
      if (R.catchT >= 0 && play) { R.catchT += dt; if (!R.catchGo && R.catchT >= BONK.t && HN.slamT < 0 && c.s + SP * R.k * 0.17 >= R.catchS) {      // (... when his hands are free: the pan that was on the tiles is back in them)
        R.catchGo = true; slam(g, c, R.bonkT >= 0 ? BONK.own : 0, 0.17, -1, false, true); } }
      // the pan itself
      if (HN.slamT >= 0) {
        HN.slamT += g.state === 'fail' ? Math.max(dt, 1 / 240) : dt; const u = HN.slamT / HN.slamDur;
        if (u < 1) {      // coming down: it follows him to the last
          if (play) behind(c, HN.back, HN.hit); const e = u * u, q = HN.hit;
          if (HN.own) {      // in his fists over his head and down - let go on the way: it lands flat, its handle back towards him
            const sw = Math.pow(u, 1.5), zk = ZK();
            if (sw <= REL) { swingAt(sw, zk); pan.position.copy(_pp); pan.quaternion.copy(_pq); }
            else { swingAt(REL, zk); const k = (sw - REL) / (1 - REL); pan.position.lerpVectors(_pp, q, k); pan.position.y = Math.max(0.02, pan.position.y); pan.quaternion.slerpQuaternions(_pq, flatQ(CHEF0.x - q.x, CHEF0.z - q.z, HN.q1), smooth(k)); }
          } else {      // from behind the lens: on edge on its way, level as it lands (the one that is for him: he goes down under it as it comes)
            if (HN.kill && play) mouse.squashExtra = lerp(1, 0.32, smooth((u - 0.45) / 0.55));
            const o = HN.off; pan.position.set(q.x + o.x * (1 - e), (HN.kill ? PAN_ON : 0.02) + o.y * (1 - e * e) * (1 - u) + 2.0 * Math.sin(Math.PI * u) * (1 - u), q.z + o.z * (1 - e));
            pan.quaternion.setFromEuler(_eu.set(1.1 * (1 - e) * HN.side, HN.yaw, 0.5 * (1 - e), 'YZX'));
          }
        } else {
          const q = HN.hit;
          if (HN.ring < 0) {      // down
            HN.ring = 0; pan.position.set(q.x, HN.kill ? PAN_ON : 0.02, q.z); HN.lurch = 1; if (HN.own) flatQ(CHEF0.x - q.x, CHEF0.z - q.z, HN.q1); else HN.q1.setFromEuler(_eu.set(0, HN.yaw, 0, 'YZX')); pan.quaternion.copy(HN.q1);
            g.fx.sparks(q.x, 0.3, q.z, 12, f.fx * 4, f.fz * 4); g.fx.ring(q.x, 0, q.z, 5.0, [1, 0.82, 0.55], 0.4); g.fx.dust(q.x, 0, q.z, 9, 5, 0.8);
            g.audio?.sfx('clang', 1.25); g.audio?.sfx('thud', 0.7); navigator.vibrate?.(22);
            if (!HN.kill) { dir.shake(0.26); dir.impact(0.24, 0, 0.3); mouse.flinch?.(0.8, 0); HN.look = 0.45; }
            else if (play) {      // on him
              R.n.caught++; LOG('catch', 's=' + c.s.toFixed(1)); R.catchT = -1; R.catchGo = false; voice(g, 'PRESO!', 1.4, 10);
              mouse.root.position.y = g.groundY; pl.y = 0; pl.vy = 0; pl.air = false;      // (swatted flat on the tiles, whatever he was up to)
              const cs = c.s - 24, back = CPS.reduce((a, k) => (k.s <= cs ? k : a), CPS[0]); g.setCheckpoint(c, back.s);      // (back far enough to see the thing that got him coming)
              g.fail('flat', { noLife: true, toCp: true, hold: 0.52 });
            }
          }
          HN.ring += Math.max(dt, g.state === 'fail' ? 1 / 240 : 0); const t = HN.ring, k = Math.exp(-9 * t);
          if (!HN.kill && R.catchT >= 0 && !HN.own) {      // the next blow is for the rat himself: he hauls the pan back up off the tiles, the way it came (there is one pan)
            HN.haul += dt; const bk = ease.inQuad(clamp(HN.haul / 0.2)), o = HN.off, x = q.x + f.fx * HN.sk, z = q.z + f.fz * HN.sk;
            pan.position.set(x + o.x * 1.25 * bk, 0.02 + 7 * bk, z + o.z * 1.25 * bk); pan.quaternion.setFromEuler(_eu.set(1.1 * bk * HN.side, HN.yaw, 0.5 * bk, 'YZX'));
            if (bk >= 1) { HN.slamT = -1; pan.visible = false; }
          } else if (!HN.kill) {      // it rings on the tiles (from behind the lens it scrapes on after him a moment) and is left behind
            if (!HN.own && t < 0.2 && play) { HN.sk += SP * 0.55 * dt * (1 - t / 0.2); if (Math.random() < 0.5) g.fx.sparks(pan.position.x, 0.2, pan.position.z, 2, f.fx * 3, f.fz * 3); }
            pan.position.set(q.x + f.fx * HN.sk, 0.02 + 0.3 * k * Math.abs(Math.sin(t * 24)), q.z + f.fz * HN.sk);
            pan.quaternion.copy(HN.q1).multiply(HN.q0.setFromEuler(_eu.set(0.1 * k * Math.sin(t * 40), 0, 0.06 * k * Math.sin(t * 33))));
            if (t > 0.75 && !HN.own) { HN.slamT = -1; pan.visible = false; }
          } else {      // on him: it lies ON him a beat (his tail out from under it), then the chef hauls it back the way it came - and there is the rat, flat
            const tr = g.state === 'fail' ? g.failT : t, bk = ease.inQuad(clamp((tr - 0.17) / 0.19)), o = HN.off;      // (the gag's own clock: real time)
            pan.position.set(q.x + o.x * 1.25 * bk, PAN_ON + 7 * bk, q.z + o.z * 1.25 * bk); pan.quaternion.setFromEuler(_eu.set(1.1 * bk * HN.side, HN.yaw, 0.5 * bk, 'YZX'));
            if (tr > 0.38) { HN.slamT = -1; pan.visible = false; }
          }
        }
      }
      fly.update(g, dt);
      if (HN.look > 0 && play) { HN.look -= dt; mouse.lookBack = HN.look > 0.12 ? (HN.side > 0 ? 0.8 : -0.8) : 0; }
      // (4) the sack and the firewood: the rat went over them. The chef - on his tail, his eyes on the rat - does not
      if (play && !HN.crash && c.s > LAST.sHit + 11 + 2.4 * smooth(R.near)) {      // (he is a lens's length behind: at the first of the two by now)
        HN.crash = true; R.gone = true; R.D = 0; HN.slamT = -1;
        g.audio?.sfx('thud', 1.3); g.audio?.sfx('crash', 1.0); g.audio?.sfx('clatter', 0.9); dir.shake(0.34); dir.impact(0.27, 0, 0.36); navigator.vibrate?.(40); g.flash = Math.max(g.flash, 0.13);
        voice(g, 'NOOO!', 1.35, 22); HN.side = 1; HN.look = 0.55; fly.go(g, c); LOG('chef-crash', 's=' + c.s.toFixed(1));
      }
    },
  };
  // WHAT COMES OVER THE RAT'S HEAD when the chef meets the sack (he is behind the lens: this is how it is SEEN): a burst of flour
  // from behind that rolls on past the lens down both sides of the way, his hat, and his pan - over the lens, down on the tiles
  // ahead. The pan rings, skids on along the way, spins and lies still; the hat bounces twice and lies on its side.
  const toque = mesh((b) => {
    b.fadd(F.cyl(1.0, 1.0, 0.8, 10), { pos: [0, 0.4, 0], color: 0xe6dfd2, color2: 0xfdfbf6, rough: 0.9, tone: 0.1 });
    b.fadd(F.lathe([[1.0, 0.75], [1.3, 1.4], [1.38, 2.5], [1.12, 3.1], [0, 3.22]], 10), { color: 0xefe9de, color2: 0xffffff, rough: 0.9, tone: 0.12, jit: 0.02 });
  });
  toque.scale.setScalar(1.38); toque.visible = false; scene.add(toque);
  const FLY = { t: -1, puff: 0, s0: 0, items: [{ m: toque, hat: true }, { m: pan }] };
  for (const it of FLY.items) { it.a = V(); it.b = V(); it.d = V(); }
  const fly = {
    hide() { FLY.t = -1; toque.visible = false; },
    go(g, c) {
      // The pan keeps its forward momentum outside the turn. Skidding on
      // the inside used to carry it straight back into the mouse's lane.
      FLY.t = 0; FLY.puff = 0; FLY.s0 = c.s;
      // (the hat from over the lens; the pan from BESIDE it - 9 behind him and wide, so it comes into the picture at its edge
      //  and is a pan from its first frame. Thrown from where the lens is it was a dark dome over half the picture)
      [[23, 9.8, 15, 0.8, 6, 15, 0.45], [13, -6.65, 9.5, 0.62, 4, 9, 0.86]].forEach(([ahead, lat, y0, dur, arc, back, k0], i) => {
        const it = FLY.items[i], fb = PL.at(Math.min(PL.length, c.s + ahead), _h), f0 = PL.at(Math.max(0, c.s - back), _g);
        it.a.set(f0.x + f0.rx * lat * k0, y0, f0.z + f0.rz * lat * k0); it.b.set(fb.x + fb.rx * lat, 0, fb.z + fb.rz * lat); it.d.set(fb.fx, 0, fb.fz);
        it.dur = dur; it.arc = arc; it.spin = (i % 2 ? -1 : 1) * (7 + 2 * i); it.down = false; it.m.visible = true; it.m.position.copy(it.a);
      });
    },
    update(g, dt) {
      if (FLY.t < 0) return; const t = (FLY.t += dt);
      // the flour: it bursts where he went down and rolls on after the rat - past the lens, either side of the way, thinning
      if (t < 0.62 && g.state === 'play') { FLY.puff -= dt; if (FLY.puff <= 0) { FLY.puff = 0.045; const u = t / 0.62, f = PL.at(clamp(FLY.s0 - 17 + 40 * u, 0, PL.length), _f);
        for (const sd of [-1, 1]) { const lat = sd * (5.4 + 4 * u) + (Math.random() - 0.5) * 1.8; g.fx.flour(f.x + f.rx * lat, 0.65 + 2.5 * Math.random(), f.z + f.rz * lat, 4, 3.6 - 1.6 * u); } } }
      for (const it of FLY.items) {
        const m = it.m, u = t / it.dur; if (!m.visible) continue;
        if (u < 1) { m.position.lerpVectors(it.a, it.b, u); m.position.y = lerp(it.a.y, it.hat ? 0.2 : 0.05, u * u) + it.arc * 4 * u * (1 - u) * (1 - 0.5 * u); m.rotation.set(it.spin * t, 0.8 * t, 0.6 * it.spin * t); continue; }
        const q = it.b, t2 = t - it.dur;
        if (!it.down) {
          it.down = true;
          if (it.hat) { g.audio?.sfx('bump', 0.5); g.fx.dust(q.x, 0, q.z, 5, 3, 0.5); }
          else { g.audio?.sfx('clang', 1.1); g.fx.sparks(q.x, 0.3, q.z, 10, it.d.x * 5, it.d.z * 5); g.fx.ring(q.x, 0, q.z, 4.2, [1, 0.82, 0.55], 0.4); dir.shake(0.16); }
        }
        if (it.hat) {      // the hat: two soft bounces on along the way, over onto its side, and it lies there
          const k = 1 - Math.exp(-4.5 * t2), on = 5.5 * k;
          m.position.set(q.x + it.d.x * on, 0.2 + 2.2 * Math.abs(Math.sin(Math.PI * Math.min(t2, 0.56) / 0.28)) * Math.exp(-5 * t2) + 1.3 * k, q.z + it.d.z * on);
          m.rotation.set(lerp(it.spin * it.dur, Math.round(it.spin * it.dur / TAU) * TAU, k), 0.8 * it.dur + 1.5 * k, lerp(0.6 * it.spin * it.dur, Math.round(0.6 * it.spin * it.dur / TAU) * TAU + 1.5, k));
        } else {      // the pan: flat on the tiles, skidding on along the way, turning as it goes - it rings, slower and slower
          const k = 1 - Math.exp(-3.2 * t2), on = 6 * k, e = Math.exp(-5 * t2);
          m.position.set(q.x + it.d.x * on, 0.02 + 0.5 * e * Math.abs(Math.sin(t2 * 21)), q.z + it.d.z * on);
          // The handle spins back along the tiles instead of sweeping the open lane.
          m.quaternion.setFromEuler(_eu.set(0.16 * e * Math.sin(t2 * 30), 0.54 + 1.85 * k, 0.12 * e * Math.sin(t2 * 26), 'YZX'));
        }
      }
    },
  };
  if (game.app.params?.has('shot')) window.__lap = { THREE, chef, HN, R, pan, CHEF0, PL, hunt, things, MESS };      // (the film's own stills: a handle for them)
  // ================================================================== the clip
  const INTRO = { ...CAM, lookY: 7.0, fovH: 40 };      // (as the lap starts the lens is tipped up: the chef, dead ahead, is a whole man - his face, the pan up over it)
  // (v72: down the hot line the lens rides higher - over the cooks' hips, looking down past them: he is seen on the tiles between their
  //  shoes, not through a wall of trouser legs)
  const HOTCAM = { ...CAM, height: CAM.height + 7.5, lookY: CAM.lookY + 0.3 };
  const S = { preT: 1.6, on: false, hud: false };
  // check-points. A catch comes back to the last one that is a good second behind him (hunt.update): so they stand close - and each
  // with the lane he is put back in: one that stays free for a second or so, BESIDE the thing he has just passed, never behind it
  // (the iris opens on all of him).
  const CPS = [[sSlam0 + 12, 0], [A1.sHit - 8, -1], [A1.sHit + 9, 0], [A3.sHit - 8, 1], [A5.sHit + 7.5, 0], [W1.sHit - 20, 0], [W1.sHit + 8, -1], [N1.sHit - 22, -1], [N1.sHit + 3, 1],
    [N2C.sHit + 4.7, 0], [N4.sHit + 2.6, 0], [LAST.sHit + 6, 0]].map(([s, lane]) => ({ s, lane }));
  const clip = new RunClip(game, {
    name: 'lap', path: PL, speed: SP, s1: END,
    camKeys: [{ s: 0, ...INTRO }, { s: 11, ...INTRO }, { s: sSlam0 + 3, ...CAM }, { s: N1.sHit - 16, ...CAM }, { s: N1.sHit - 3, ...HOTCAM }, { s: Math.min(N5.sHit - 8, sNE - 16), ...HOTCAM }, { s: Math.min(N5.sHit + 3, sNE - 8), ...CAM }, { s: sNE - 4, ...CAM }, { s: sNE + 7, ...CAM, side: 3.2 }, { s: END - 9, ...CAM, side: 3.2 }, { s: END - 1.5, ...CAM }, { s: END, ...CAM }],
    events: CPS.map(({ s }) => ({ s, fn: (g, c) => { g.setCheckpoint(c, s); LOG('cp', s.toFixed(1)); } })),
    onEnter(g, c) {
      g.quiet = true; mouse.cheeseVisible = true; mouse.override = null; mouse.lookBack = 0; dir.blend(c.s < 1 ? 0.12 : 0.01); CH.mode = 'hunt';
      if (c.s < 1) { dir.heading = PL.at(c.s, _g).heading; dir.headingInit = true; dir.latX = 0; dir.latV = 0; }      // (the fling already put the lens behind him: no swing round)
      // the course is set out (it is not standing there while he climbs to the table, an age ago)
      S.on = true; for (const h of things) h.show(true); MESS.tall.visible = MESS.flat.visible = true; if (X.climbCrate) X.climbCrate.visible = false; if (X.k1Crates) X.k1Crates.visible = false; if (X.broom) X.broom.lapHide = true;      // (... and the two crates the broom stood against: the lens swings wide over that corner)
      for (const w of beside) w.h._lensAl = 2.5;      // (the people of the hot line: the lens runs between them (HOT) - each goes out of the side of the picture by himself, and only once he is beside the lens is he put away)
      for (const v of X.VEG || []) v.m.visible = false;
      // a fresh start: the chef far, nothing owed
      R.D = 0; R.wasD = false; R.grace = 0; R.stumT = -1; R.boostT = 0; R.catchT = -1; R.catchGo = false; R.bonkT = -1; R.k = 1; R.near = 0;
      { const k = CPS.find((k) => Math.abs(k.s - c.s) < 0.05); if (k && k.lane) pl.reset(k.lane); }      // (back at a check-point: in its lane)
      { const pre = HN.preRan; R.D = 0; hunt.reset(c); const r = chef.h.root; r.visible = HN.stage === 0; chef.h._lensHid = false; chef.show(null);
        if (HN.stage === 0) { if (!pre) r.rotation.set(0, Math.atan2(P0.x - CHEF0.x, P0.z - CHEF0.z), 0); chefPose(1 / 600, 1, 0); holdPan(0.02); } HN.preHud = false; }
      LOG('enter', 's=' + c.s.toFixed(1), 'end=' + END.toFixed(1));
    },
    onCam(g, c, cam) {
      // the chef on his tail: the frame opens up behind him - the pan on the tiles is in it. (Round the west sweep, where the lens
      // already swings wide of the aisle, it opens up less.)
      cam.dist += 4.2 * smooth(R.near) * (1 - 0.6 * win(c.s, sU0 + 8, sU1 - 6, 10, 10));
      // Sample the road across each bend instead of magnifying a short
      // heading change. Frame the exit before the actor crosses the aisle.
      const west = win(c.s, sU0 - 13, sU1 + 6, 13, 14);
      const east = win(c.s, sNE - 17, END, 14, 10);
      const bend = Math.max(west, east);
      if (bend > 0) {
        const next = PL.at(c.s + 15, _g);
        const delta = next.heading - c.frame.heading;
        cam.turn = lerp(cam.turn, Math.atan2(Math.sin(delta), Math.cos(delta)) * 1.4, bend);
        cam.height += 2.6 * west + 4.4 * east;
        cam.fovH += 4.4 * west + 6.5 * east;
        cam.follow -= 0.26 * bend;
        cam.lookY += 0.6 * east;
        cam.ahead -= 4.5 * bend;
        // Bring the camera in for the narrowest part of the oven corner.
        const arc = ovenTurn(c.s);
        cam.dist -= 4.1 * arc;
        cam.height -= 0.6 * arc;
        cam.fovH += 4 * arc;
        cam.side *= 1 - 0.47 * arc;
        cam.turn *= 1 - 0.08 * arc;
      }
    },
    onUpdate(g, c, dt) {
      // (the hot line: the cooks at the range and at the prep table stand back to back with forty centimetres between them. The lens
      //  keeps to that gap whatever lane the rat is in - it pans to him - so it runs past the men, never into one, and nobody has to
      //  be taken out of the picture)
      { const wp = dir.wantPos, k = smooth((wp.x - HOT.x0) / 6) * (1 - smooth((wp.x - HOT.x1) / 6)) * (Math.abs(wp.z - AN) < 8 ? 1 : 0);
        if (k > 0) { const lat = wp.z - AN; wp.z += (clamp(lat, HOT.lo, HOT.hi) - lat) * k; } }
      // Stay in front of the stove cabinets even when the chef is close
      // and the lens pulls back. Re-aim through the runner as the rig pivots.
      const arc = ovenTurn(c.s);
      if (arc > 0) {
        const p = dir.wantPos, t = dir.wantTgt, f = c.frame;
        p.z = Math.max(p.z, L.hot.z1 + 2.4);
        const x = f.x + f.rx * dir.latX * 0.59, z = f.z + f.rz * dir.latX * 0.59;
        const scale = c.cam.ahead / Math.hypot(x - p.x, z - p.z);
        t.x = lerp(t.x, x + (x - p.x) * scale, arc * 0.82);
        t.z = lerp(t.z, z + (z - p.z) * scale, arc * 0.82);
      }
      // his own stumble, on top of where the run has put him: over a low thing he rolls about his middle (not his feet), up and over
      if (R.stumT >= 0 && R.stumKind === 'low' && R.stumT < TUMBLE) {
        const u = R.stumT / TUMBLE, th = TAU * ease.inOutQuad(u), rc = 1.3, r = mouse.root, f = c.frame;
        r.position.y += rc * (1 - Math.cos(th)) + 2.1 * Math.sin(Math.PI * u); r.position.x -= f.fx * rc * Math.sin(th); r.position.z -= f.fz * rc * Math.sin(th);
      }
      // ... off a thing at head height, the blow that has him caught: thrown back off it in a low arc, down on the tiles in front of it
      if (R.bonkT >= 0) { const u = clamp(R.bonkT / 0.28), b = BONK.own * ease.outCubic(u), r = mouse.root, f = c.frame; r.position.x -= f.fx * b; r.position.z -= f.fz * b; r.position.y += 1.15 * Math.sin(Math.PI * u); }
      // the traffic's first beat is already on its way as he comes round the last corner: the waiter and the trolley roll in on its clock
      const left = (END - c.s) / SP;
      if (left < S.preT) for (const x of X.FIRST) if (!x.off) { if (!x.active) { x.active = true; x.onShow(g); } x.anim(x.sHit / SP + left, dt, g, X.traffic); x.preSaid = x.said; }
    },
  });
  clip.hazards.push(...things);

  // THE CRUMBS (laid once; a rewind puts back what he took): ONE LINE, the way through - it is in the free lane a good stride
  // before each thing, so it shows the line to take and never runs him into anything. It arcs over what lies across. And where there
  // is a choice it takes the tight one: at the oven door the line goes UNDER it; the lane round it is bare.
  const front = (h) => h.sHit - h.zone[0] * 0.66;      // (where it would have him)
  { const STEP = 2.6, line = (a, b, lane, y = 0.95) => { for (let s = a; s <= b + 0.01; s += STEP) pk.add(clip, s, lane, y); };
    const arc = (h, lane) => { const a = h.sHit - 0.3 * SP, b = h.sHit + 0.3 * SP; for (let s = a; s <= b + 0.01; s += 2.4) { const u = clamp((s - a) / (b - a)); pk.add(clip, s, lane, 0.95 + 2.8 * 4 * u * (1 - u)); } };
    // I. the delivery: left of the crate - right, past the flour - right again, past the cheese - over the leeks - left of the lemons
    line(sSlam0 + 9, A1.sHit - 15.4, 0); line(A1.sHit - 10.2, A1.sHit + 2.8, -1);
    line(A2.sHit - 9.6, A3.sHit - 12.6, 0); line(A3.sHit - 7.6, A3.sHit + 5.4, 1);
    arc(A4, 1); line(A4.sHit + 6.6, A4.sHit + 9.3, 1); line(A5.sHit - 6.4, W1.sHit - 24, 0);
    // II. the washed floor: round the outside of the bend
    pk.add(clip, W1.sHit - 21.3, -0.5);
    line(W1.sHit - 18.7, N1.sHit - 6.5, -1);
    // III. the hot line: under the oven door - between the cook and the crates - right of the crate - back past the second cook - over, and over
    line(N1.sHit - 3.9, N1.sHit + 3.9, -1, 0.7); line(N1.sHit + 6.5, N1.sHit + 6.6, -1); line(N2.sHit - 7.4, N2C.sHit + 3.4, 0);
    line(N3.sHit - 9.0, N3.sHit + 5, 1); line(N4.sHit - 6.6, N5.sHit - 6.2, 0);
    arc(N5, 0); pk.add(clip, (N5.sHit + N6.sHit) / 2, 0); arc(N6, 0);
    line(N6.sHit + 6.5, END - 9, 0);
  }
  // (his crumbs lie in aisles the kitchen run and the table look down on: only while he runs the lap. And the crumbs of the run that
  //  follows lie on the lap's own first strides: not until he comes round to them.)
  pk.hide = (i, cl) => (i.clip === clip ? cl !== clip : cl === clip && clip.s < END - 34);

  // THE SPEED: a stumble costs it for a moment, a late dodge adds to it. (clip.speed itself stays: every clock in the run is s / speed)
  { const base = clip.update.bind(clip);
    clip.update = (dt, dtReal) => {
      if (R.stumT >= 0) { R.stumT += dt; if (R.stumT > 0.9) { R.stumT = -1; if (mouse.override === stumblePose) mouse.override = null; } }
      if (R.boostT > 0) R.boostT -= dt; if (R.grace > 0) R.grace -= dt; if (R.D > 0 && R.catchT < 0) R.D = Math.max(0, R.D - dt);
      if (R.D <= 0 && R.wasD && !R.gone && HN.stage === 3) { if (HN.sayT <= 0) { voice(game, LINES_FAR[HN.said++ % LINES_FAR.length], 0.8, 38); HN.sayT = 2.5; } LOG('chef-far', 's=' + clip.s.toFixed(1)); }
      R.wasD = R.D > 0;
      const st = R.stumT < 0 ? 1 : R.stumT < 0.2 ? 0.42 : lerp(0.42, 1, smooth((R.stumT - 0.2) / 0.55)), bo = R.boostT > 0 ? 1 + (BOOST.k - 1) * smooth(R.boostT / 0.35) : 1;
      if (R.bonkT >= 0) {      // stopped dead (the run recoils a little with him; base() below would step it on: taken off again)
        const a = smooth(R.bonkT / 0.35); R.bonkT += dt; R.k = 0; clip.s -= BONK.cam * (smooth(R.bonkT / 0.35) - a) + clip.speed * dt;
        pl.y = 0; pl.vy = 0; pl.air = false; pl.slideT = -1;
      } else { R.k = st * bo; clip.s += clip.speed * dt * (R.k - 1); }
      if (R.boostT > 0) game.burst = Math.max(game.burst, 0.75 * smooth(R.boostT / 0.35));
      base(dt, dtReal);
    };
  }
  // A LATE MOVE: he is in a thing's way, and the swipe that gets him out of it comes this close to it - marked now, paid as he clears it
  pl.on((type, a) => {
    if (game.clip !== clip || game.state !== 'play') return;
    // no way through: the pan is already coming down for him (he is past steering) - or the heavy thing he has just bounced off is
    // still beside him (he does not go back THROUGH a stock pot). The swipe is a bump, as against a wall.
    if (type === 'lane' && (R.catchT >= 0 || things.some((h) => h.solid && h.knockT >= 0 && !h.off && h.lanes.includes(pl.lane) && Math.abs(clip.s - h.sHit) < FOOT[h.prop][1] + 1.6))) {
      pl.lane -= a; pl.fromX = pl.x; pl.laneT = 0; pl.emit('bump', a); return;
    }
    if (type === 'slide' && R.catchT >= 0 && R.stumT > 0) { pl.slideT = -1; return; }      // (... nor does he go flat under the next thing: the pan has him in the open)
    for (const h of things) {
      if (h.off || h.passed || h.late) continue; const tf = (front(h) - clip.s) / (SP * Math.max(0.05, R.k)); if (tf < -0.02 || tf > 0.4) continue;
      const mine = h.lanes.length === 3 || h.lanes.includes(type === 'lane' ? pl.lane - a : pl.lane);
      if (type === 'lane' && h.kind === 'lane' && mine && !h.lanes.includes(pl.lane) && tf < LATE.lane) h.late = 'swerve';
      else if (type === 'jump' && h.kind === 'low' && mine && tf < LATE.low) h.late = 'jump';
      else if ((type === 'slide' || type === 'dive') && h.kind === 'high' && mine && tf < LATE.high) h.late = 'slide';
    }
  });

  return {
    clip, path: PL, hazards: things, handed: () => true, state: R, cam0: INTRO,
    /** the wine by the west wall, for the kitchen run that passes it before the lap (story.js): where it stands, what it covers */
    wine: { x: W1.root.position.x, z: W1.root.position.z, across: FOOT.wine[0], along: FOOT.wine[1] },
    /** the tail of the fling (chaos.js): tt s since he hit the tiles */
    pre: (g, dt, tt) => hunt.pre(g, dt, tt),
    /** every frame (chaos.js, right after its own pass over the chef) */
    update(g, dt) {
      const mine = g.clip === clip;
      if (mine !== S.hud) { S.hud = mine; g.ui.noLives?.(mine); if (!mine) { shadow.visible = false; g.app.gfx.look.vig = VIG0; if (g.state === 'play') { if (FLY.t < 0) pan.visible = false; HN.slamT = -1; } for (const w of cooks) if (w) w.h.root.position.y = 0; for (const w of beside) w.h._lensAl = 0; } }
      // (he is never lost behind a crate or under the oven door: there he shows through it, pale. Not under the pan that has him)
      mouse.ghost = mine && g.state === 'play' && R.catchT < 0 && !(HN.kill && HN.slamT >= 0) ? 1 : 0;
      if (mine && (g.state === 'play' || g.state === 'fail')) hunt.update(g, clip, dt); else if (FLY.t >= 0) { fly.update(g, dt); if (FLY.t > 2.6) { FLY.t = -1; pan.visible = false; toque.visible = false; } }      // (what flew over him lies on behind the lens as the traffic takes the run up)
    },
    reset() {},
    /** a new run / back to the start: the kitchen as it was before the lap */
    restart(g) {
      S.on = false; for (const h of things) { h.show(false); h.reset(-999, g); } MESS.tall.visible = MESS.flat.visible = false; if (X.climbCrate) X.climbCrate.visible = true; if (X.k1Crates) X.k1Crates.visible = true; if (X.broom) X.broom.lapHide = false; mouse.ghost = 0;
      pan.visible = false; shadow.visible = false; fly.hide(); g.app.gfx.look.vig = VIG0; HN.slamT = -1; HN.preRan = false; if (HN.preHud) { HN.preHud = false; g.ui.noLives?.(false); } R.D = 0; R.near = 0; R.stumT = -1; R.catchT = -1; R.catchGo = false; R.bonkT = -1; R.gone = false; R.n.stumble = R.n.burst = R.n.caught = 0;
      for (const w of cooks) if (w) w.h.root.position.y = 0; for (const w of beside) w.h._lensAl = 0;
    },
    reroll(g) {},
  };
}
