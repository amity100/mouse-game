// IL GIRO - the lap of the kitchen (v62, the pilot of the new core mechanic).
// The bowl has thrown him onto the floor east of the prep table, and the chef is right there with a copper pan. Instead of three
// seconds straight to the door he runs ONE LAP round the long table with the chef on his tail: west down the south aisle (past
// the chef's own feet), a long sweep round the table's west end, east along the stoves, round the table's north-east corner - and
// back onto the first frame of the traffic's path, where the waiter's kick and the trolley are waiting as they always were.
// What is new here is the PLAY (the owner: "the core mechanic first"):
//   1. THE ROUTE IS THE OBSTACLE COURSE: things stand and lie in the lanes all the way round, seen from far off - he picks a line.
//   2. THE CHEESE IS ON THE TIGHT LINE: it runs right up to a thing, over it, under it. The easy way round is bare.
//   3. MOVES CHAIN: a late swerve into a slide, a jump that comes down straight into a slide.
//   4. A LATE DODGE IS A BURST OF SPEED: leave a lane, jump or go flat at the last moment and he shoots ahead.
//   5. THE CHEF IS HIS LIFE: a hit is a stumble (he runs on, slower for a moment) and the chef is on him - his pan coming down
//      on the tiles behind his tail, his shadow over the lanes. A second hit while the chef is that close and the pan lands on
//      HIM (back to the last check-point of the lap, the chef far again). Run clean and the chef drops back. No hearts here.
// The chef is never in the way of the lens: he is seen whole once, ahead, as the lap starts (the pan up over his head as the rat
// comes at his feet); from then on he is BEHIND the lens - what is seen of him is what a rat would see: the pan, and his shadow.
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
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, damp, ease, dampAngle } from '../engine/util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _f = {}, _g = {}, _h = {}, _v = V();
const H2 = Math.PI / 2, TAU = Math.PI * 2, C = PR.C;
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
// (local frame of each: x across the run, to his LEFT; z along it, ahead; y up. Dressed the way the tutorial's things are:
// every board and vegetable its own tone, darker towards the floor, worn edges.)
const WOOD_D = { color: 0x6b4426, color2: 0x8a5a30, rough: 0.8, tone: 0.18, jit: 0.03 };
const PROPS = {
  // a big lidded copper stock pot set down on a low crate, a cloth under its foot: taller than he is - round it
  stockpot: (b) => {
    PR.crate(b, 0, 0, 0, { w: 2.9, h: 0.75, d: 2.9, slats: false, open: false });
    b.push([0, 0.75, 0], [0, H2, 0]); PR.pot(b, 0, 0, 0, { r: 1.3, h: 2.9, color: C.copper, lid: true, seg: 11 }); b.pop();      // (its ears fore and aft: it stays inside its lane)
    b.fadd(F.box(1.5, 0.05, 1.1), { pos: [0.55, 0.79, -1.05], rot: [0, 0.3, 0], color: 0xd9d0c0, color2: 0xf2ece0, rough: 0.95, tone: 0.08, jit: 0.03 });
    b.fadd(F.box(1.52, 0.055, 0.2), { pos: [0.55, 0.795, -1.05], rot: [0, 0.3, 0], color: 0xb02a20, rough: 0.9, tone: 0.06 });
  },
  // a low produce tray right across two lanes (5.7 across x 2.3 along), heaped: over it
  trayA: (b) => {
    PR.crate(b, 0, 0, 0, { w: 5.7, h: 0.85, d: 2.3 });
    b.fadd(F.box(5.2, 0.14, 1.8), { pos: [0, 0.58, 0], color: 0x2e1a10, rough: 0.9, tone: 0.1 });
    PR.eggplant(b, -2.0, 0.62, -0.32, 0.72, 0.25); PR.eggplant(b, -1.0, 0.62, 0.42, 0.7, -0.3); PR.eggplant(b, -1.5, 1.05, 0.05, 0.66, 0.1);
    PR.pepper(b, 0.0, 0.62, -0.38, 0.62, C.pepperR, 0.4); PR.pepper(b, 0.72, 0.62, 0.4, 0.6, C.pepperY, 1.3); PR.pepper(b, 1.45, 0.62, -0.3, 0.6, C.pepperG, 2.2); PR.pepper(b, -0.1, 0.62, 0.5, 0.56, C.pepperY, 2.9);
    PR.lemon(b, 2.2, 0.62, 0.38, 0.8, 0.6); PR.lemon(b, 2.35, 0.62, -0.45, 0.78, 1.9); PR.lemon(b, 1.75, 0.62, 0.55, 0.74, 2.6); PR.lemon(b, 2.25, 1.02, -0.02, 0.72, 0.2);
  },
  trayB: (b) => {
    PR.crate(b, 0, 0, 0, { w: 5.7, h: 0.85, d: 2.3 });
    b.fadd(F.box(5.2, 0.14, 1.8), { pos: [0, 0.58, 0], color: 0x2e1a10, rough: 0.9, tone: 0.1 });
    [[-2.2, -0.4], [-1.45, 0.35], [-0.7, -0.38], [-2.15, 0.45], [-1.4, -0.45], [-0.75, 0.42]].forEach(([x, z], i) => PR.tomato(b, x, 0.62, z, 0.78 + 0.05 * (i % 3), true));
    PR.tomato(b, -1.8, 1.2, 0.02, 0.76, true); PR.tomato(b, -1.05, 1.2, 0.0, 0.74, true);
    [[0.25, -0.4], [1.0, 0.38], [1.7, -0.36], [2.3, 0.4], [0.3, 0.45], [2.35, -0.42]].forEach(([x, z], i) => PR.onion(b, x, 0.62, z, 0.82 + 0.06 * (i % 2)));
    PR.onion(b, 1.3, 1.08, 0.0, 0.8); PR.garlic(b, 0.72, 1.1, -0.12, 1.1);
  },
  // a trestle bench right across two lanes, his head's height under its plank (2.4): flat under it. Plates and bread on it.
  bench: (b) => {
    const LX = 3.05, TOP = 2.4;
    b.fadd(F.tbox(LX * 2, 0.36, 2.0, 0.008, 0.03), { pos: [0, TOP + 0.18, 0], color: 0x8a5a30, color2: 0xb07c48, rough: 0.7, tone: 0.18, jit: 0.035 });
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) PR.beam(b, [sx * (LX - 0.4), TOP, sz * 0.5], [sx * (LX - 0.18), 0, sz * 0.95], 0.34, WOOD_D);      // splayed legs
      PR.beam(b, [sx * (LX - 0.26), 0.95, -0.78], [sx * (LX - 0.26), 0.95, 0.78], 0.24, WOOD_D);      // the stretcher
    }
    PR.plateStack(b, -2.05, TOP + 0.36, 0.05, 5, 0.82); PR.plateStack(b, -0.95, TOP + 0.36, -0.2, 3, 0.7);
    PR.loaf(b, 0.45, TOP + 0.36, 0.05, { ry: 1.45, s: 0.5 }); PR.loaf(b, 1.3, TOP + 0.36, -0.1, { ry: 1.75, s: 0.46 });
    PR.saucepan(b, 2.3, TOP + 0.36, 0.1, { r: 0.6, h: 0.7, color: C.copper, ry: 0.7 });
  },
  // two delivery crates, one on the other, lemons in the top one: round them
  crates: (b) => {
    PR.crate(b, 0, 0, 0, { w: 2.9, h: 2.3, d: 2.6, open: false });
    b.push([0.08, 2.3, 0.05], [0, 0.24, 0]); PR.crate(b, 0, 0, 0, { w: 2.5, h: 1.7, d: 2.2 });
    b.fadd(F.box(2.1, 0.16, 1.8), { pos: [0, 1.0, 0], color: 0x2e1a10, rough: 0.9, tone: 0.1 });
    [[-0.6, -0.45], [0.1, -0.5], [0.72, -0.4], [-0.65, 0.2], [0.05, 0.15], [0.7, 0.25], [-0.3, 0.6], [0.4, 0.62]].forEach(([x, z], i) => PR.lemon(b, x, 1.06, z, 0.78, i * 1.3));
    PR.lemon(b, -0.2, 1.5, -0.1, 0.76, 0.5); PR.lemon(b, 0.4, 1.5, 0.2, 0.74, 2.1);
    b.pop();
  },
  // a sack of flour (the mill's own, as in the tutorial - half its size) dropped right across two lanes, its flour spilt: over it.
  // (built in buildLap: it borrows the tutorial's model)
};
// (what each really covers: half-extents across / along the run)
const FOOT = { tomatoes: [1.5, 1.2], onions: [1.5, 1.5], stockpot: [1.45, 1.45], trayA: [2.85, 1.15], trayB: [2.85, 1.15], bench: [3.05, 1.0], crates: [1.45, 1.3], sacks: [2.6, 1.15], trolley: [6.5, 2.7], legs: [1.5, 1.3], broom: [8.6, 0.75] };

/** a thing standing or lying in his way. Never a fail of its own: a hit is a STUMBLE (the lap's rule decides what that costs) */
class Thing extends Hazard {
  constructor(game, path, o, rule) {
    const al = FOOT[o.prop][1];
    super({
      type: o.prop, aim: 'fixed', marker: false, slow: false, slowScale: 1, noReact: true, noTrail: true, noClose: true, lead: 170, linger: 45, fail: 'trip', h: 1.0,
      tele: o.kind === 'lane' ? 0.75 : o.kind === 'low' ? 0.42 : 0.52, zone: o.kind === 'lane' ? [al + 1.1, al + 1.1] : o.kind === 'low' ? [al + 0.35, al + 0.35] : [al + 0.3, al + 0.3],
      coilAt: o.kind === 'low' ? 0.3 : 0, sHit: o.s, ...o,
    });
    this.game = game; this.path = path; this.rule = rule; this.knockT = -1; this.skid = o.skid ?? (o.kind === 'lane' ? (o.solid ? 0.35 : 2.4) : o.kind === 'low' ? 0.9 : 0.5);      // (how far along the run a hit shoves it: anim() below)
    this.lat = o.lat ?? (o.lanes.reduce((a, b) => a + b, 0) / o.lanes.length) * L.lane;
    if (o.mesh) {
      const f = path.at(o.s, _f); this.root = new THREE.Group(); this.root.position.set(f.x + f.rx * this.lat, 0, f.z + f.rz * this.lat); this.root.rotation.y = f.heading + (o.yaw || 0);
      this.root.add(this.mesh); this.root.visible = false; game.scene.add(this.root);
    }
  }
  show(on) { if (this.root) this.root.visible = on; }
  onReset() { this.knockT = -1; this.stumbled = false; this.late = null; if (this.root) { this.mesh.position.set(0, 0, 0); this.mesh.rotation.set(0, 0, 0); } this.onRestore?.(); }
  soft(game, clip) { this.knockT = 0; this.late = null; this.rule.stumble(this, game, clip); }
  onPass(game, clip) { if (this.late && !this.stumbled) this.rule.burst(this, game, clip); this.late = null; }
  anim(tti, dt, game) {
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
      g.fx.stars(p.x, p.y + 1.6, p.z, 5); if (h.prop === 'sacks') g.fx.flour(p.x, 0.8, p.z, 14, 2.6); else g.fx.dust(p.x, 0, p.z, 6, 3, 0.6);
      if (h.kind === 'lane' && h.solid && !bonk) {      // too heavy to plough through: he bounces off it into the lane beside
        let to = pl.lane + (pl.lane < 0 ? 1 : pl.lane > 0 ? -1 : (pl.x >= 0 ? 1 : -1)); if (h.lanes.includes(to)) to = pl.lane - (to - pl.lane); to = clamp(to, -1, 1);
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
  const things = [], add = (o) => { const h = new Thing(game, PL, o, rule); things.push(h); return h; };
  // (the sack of flour: the mill's own, as in the tutorial - half as long and plumper; turned so its open neck, its spilt flour and the pile
  //  it fell off are at the stoves' end of it. Lanes -1 and 0 are under it; the right lane is bare tiles.)
  const SACK = (b) => { b.push([0.25, 0, 0], null, [0.52, 0.72, 0.6]); LP.sack(b); b.pop(); };      // (a thing's own +x is to his LEFT: in the north aisle, the stoves)
  const prop = (k, shadow = true) => mesh(k === 'trolley' ? (b) => LP.trolley(b, 1) : k === 'sacks' ? SACK : PROPS[k] || LP[k], shadow);
  // the south aisle, running west (his right = the table)
  const S1 = add({ id: 'S1', s: sS(16), kind: 'lane', lanes: [0], prop: 'tomatoes', mesh: prop('tomatoes'), yaw: 0.22 });
  const S2 = add({ id: 'S2', s: sS(-1), kind: 'low', lanes: [-1, 0], prop: 'trayA', mesh: prop('trayA'), yaw: -0.05 });
  const S3 = add({ id: 'S3', s: sS(-18), kind: 'high', lanes: [0, 1], prop: 'bench', mesh: prop('bench'), yaw: 0.04, snd: 'thunk' });
  const S4 = add({ id: 'S4', s: sS(-35), kind: 'lane', lanes: [-1], prop: 'stockpot', mesh: prop('stockpot'), solid: true, snd: 'clang' });
  const S5 = add({ id: 'S5', s: sS(-51), kind: 'lane', lanes: [0], prop: 'onions', mesh: prop('onions'), yaw: 0.5 });
  // the sweep round the table's west end: the broom that fell in his way before lies right across it (story.js Topple)
  const BR = add({ id: 'U', s: sApex, kind: 'low', lanes: [-1, 0, 1], prop: 'broom', snd: 'clatter', skid: 1.6 });
  // the north aisle, running east (his left = the stoves, where two cooks stand at their pans: their legs are in his left lane)
  const N1 = add({ id: 'N1', s: sN(-38), kind: 'low', lanes: [0, 1], prop: 'trayB', mesh: prop('trayB'), yaw: 0.06 });
  const cookAt = (x) => crowd?.workers?.find((w) => Math.abs(w.h.root.position.x - x) < 2.5 && Math.abs(w.h.root.position.z - (AN - L.lane)) < 2.2) || null;
  const cooks = [cookAt(-19.4), cookAt(17.2)];
  const N2 = add({ id: 'N2', s: sN(cooks[0]?.h.root.position.x ?? -19.4), kind: 'lane', lanes: [-1], prop: 'legs', solid: true, who: cooks[0], snd: 'thud' });
  const N3 = add({ id: 'N3', s: sN(-1), kind: 'lane', lanes: [0], prop: 'crates', mesh: prop('crates'), solid: true, yaw: 0.1, snd: 'thunk' });
  const N4L = add({ id: 'N4L', s: sN(cooks[1]?.h.root.position.x ?? 17.2), kind: 'lane', lanes: [-1], prop: 'legs', solid: true, who: cooks[1], snd: 'thud', bonk: true });      // (bonk: the bench is right beside them - the blow that has him caught throws him back off them, as off the bench)
  const N4 = add({ id: 'N4', s: N4L.sHit, kind: 'high', lanes: [0, 1], prop: 'bench', mesh: prop('bench'), yaw: -0.04, snd: 'thunk' });
  const N5 = add({ id: 'N5', s: sN(34), kind: 'low', lanes: [-1, 0], prop: 'sacks', mesh: prop('sacks') });
  const N6 = add({ id: 'N6', s: sN(46.5), kind: 'high', lanes: [-1, 0, 1], prop: 'trolley', mesh: prop('trolley', false), lat: 1.0, yaw: 0.04, snd: 'clang' });
  // (a cook's legs: he is a person - hit, he hops; if he is not at his stove this run, his lane is simply free)
  for (const h of [N2, N4L]) {
    h.onKnock = (t) => { const w = h.who; if (w) w.h.root.position.y = t < 0.34 ? 1.5 * Math.sin(Math.PI * t / 0.34) : 0; };
    h.onRestore = () => { if (h.who) h.who.h.root.position.y = 0; };
  }
  // (the broom: its own mesh, laid flat across the top of the sweep - its head in the left lane, as it lay before; a trip sends it skidding)
  const broom = X.broom || null, BRP = PL.at(sApex, {}), BRX = { x: 0, z: 0, ry: 0 };
  if (broom) { BRX.x = broom.root.position.x; BRX.z = broom.root.position.z; BRX.ry = broom.root.rotation.y; }
  const layBroom = (on) => {
    if (!broom) return;
    if (on) { broom.root.position.set(BRP.x - BRP.rx * 5.6, 0, BRP.z - BRP.rz * 5.6); broom.root.rotation.y = Math.atan2(BRP.rz, -BRP.rx); broom.pose(H2, 0.04, 0.9); }
    else { broom.root.position.set(BRX.x, 0, BRX.z); broom.root.rotation.y = BRX.ry; }
  };
  BR.onKnock = (t) => { if (!broom) return; const k = Math.exp(-5 * t); broom.pose(H2 - 0.12 * k * Math.abs(Math.sin(t * 20)), 0.04 + 0.5 * k * Math.abs(Math.sin(t * 20)), 0.9); broom.stick.position.z = 1.6 * (1 - k); };
  BR.onRestore = () => { if (broom && S.on) broom.pose(H2, 0.04, 0.9); };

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
      HN.stage = c.s < sSlam0 - 1 ? 0 : 3; HN.crash = c.s > N6.sHit + 15; R.gone = HN.crash; HN.wild = false; fly.hide();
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
      // (4) the trolley: the rat went under it - the chef does not
      if (play && !HN.crash && c.s > N6.sHit + 15.8 + 3.4 * smooth(R.near)) {      // (the trolley is just behind the lens by now)
        HN.crash = true; R.gone = true; R.D = 0; N6.knockT = 0; N6.rammed = true; const q = N6.root.position;
        g.audio?.sfx('crash', 1.2); g.audio?.sfx('plates', 1); g.audio?.sfx('clatter', 1); dir.shake(0.55); dir.impact(0.45, 0, 0.5); navigator.vibrate?.(60);
        g.fx.shards(q.x, 4.5, q.z, 18, 11); g.fx.dust(q.x, 0, q.z, 12, 6, 1); g.fx.sparks(q.x, 2, q.z, 10, f.fx * 6, f.fz * 6);
        voice(g, 'NOOO!', 1.35, 22); HN.side = 1; HN.look = 0.55; fly.go(g, c); LOG('chef-crash', 's=' + c.s.toFixed(1));
      }
    },
  };
  // WHAT COMES OVER THE RAT'S HEAD when the chef meets the trolley (he is behind the lens: this is how it is SEEN): his hat, and two
  // of the trolley's plates - over the lens from behind, down onto the tiles beside the way ahead. The plates smash; the hat bounces.
  const toque = mesh((b) => {
    b.fadd(F.cyl(1.0, 1.0, 0.8, 10), { pos: [0, 0.4, 0], color: 0xe6dfd2, color2: 0xfdfbf6, rough: 0.9, tone: 0.1 });
    b.fadd(F.lathe([[1.0, 0.75], [1.3, 1.4], [1.38, 2.5], [1.12, 3.1], [0, 3.22]], 10), { color: 0xefe9de, color2: 0xffffff, rough: 0.9, tone: 0.12, jit: 0.02 });
  });
  toque.scale.setScalar(2.5); toque.visible = false; scene.add(toque);
  const FLY = { t: -1, items: [{ m: toque, hat: true }, ...[0, 1].map(() => { const m = mesh((b) => PR.plate(b, 0, 0, 0, { r: 1.5 })); m.visible = false; scene.add(m); return { m }; })] };
  for (const it of FLY.items) { it.a = V(); it.b = V(); it.d = V(); }
  const fly = {
    hide() { FLY.t = -1; for (const it of FLY.items) it.m.visible = false; },
    go(g, c) {
      const side = pl.lane > 0 ? -1 : 1, f0 = PL.at(Math.max(0, c.s - 15), _g); FLY.t = 0;
      [[19, 5.2, 15, 0.78, 6], [27, -4.8, 13, 0.9, 7], [13, 6.4, 12.5, 0.66, 5]].forEach(([ahead, lat, y0, dur, arc], i) => {
        const it = FLY.items[i], fb = PL.at(Math.min(PL.length, c.s + ahead), _h);
        it.a.set(f0.x + f0.rx * lat * side * 0.4, y0, f0.z + f0.rz * lat * side * 0.4); it.b.set(fb.x + fb.rx * lat * side, 0, fb.z + fb.rz * lat * side); it.d.set(fb.fx, 0, fb.fz);
        it.dur = dur; it.arc = arc; it.spin = (i % 2 ? -1 : 1) * (7 + 2 * i); it.down = false; it.m.visible = true; it.m.position.copy(it.a);
      });
    },
    update(g, dt) {
      if (FLY.t < 0) return; const t = (FLY.t += dt);
      for (const it of FLY.items) {
        const m = it.m, u = t / it.dur; if (!m.visible) continue;
        if (u < 1) { m.position.lerpVectors(it.a, it.b, u); m.position.y = lerp(it.a.y, it.hat ? 0.2 : 0.3, u * u) + it.arc * 4 * u * (1 - u) * (1 - 0.5 * u); m.rotation.set(it.spin * t, 0.8 * t, 0.6 * it.spin * t); continue; }
        if (!it.down) {
          it.down = true; const q = it.b;
          if (it.hat) { g.audio?.sfx('bump', 0.5); g.fx.dust(q.x, 0, q.z, 5, 3, 0.5); }
          else { m.visible = false; g.fx.shards(q.x, 0.4, q.z, 12, 8); g.audio?.sfx('plates', 0.7); continue; }
        }
        // the hat: two soft bounces on along the way, over onto its side, and it lies there
        const t2 = t - it.dur, k = 1 - Math.exp(-4.5 * t2), on = 5.5 * k;
        m.position.set(it.b.x + it.d.x * on, 0.2 + 2.2 * Math.abs(Math.sin(Math.PI * Math.min(t2, 0.56) / 0.28)) * Math.exp(-5 * t2) + 1.3 * k, it.b.z + it.d.z * on);
        m.rotation.set(lerp(it.spin * it.dur, Math.round(it.spin * it.dur / TAU) * TAU, k), 0.8 * it.dur + 1.5 * k, lerp(0.6 * it.spin * it.dur, Math.round(0.6 * it.spin * it.dur / TAU) * TAU + 1.5, k));
      }
    },
  };
  if (game.app.params?.has('shot')) window.__lap = { THREE, chef, HN, R, pan, CHEF0, PL, hunt, things };      // (the film's own stills: a handle for them)
  // (the trolley: a rat that did not go flat rocks it; rammed from behind by the chef it jumps ahead)
  N6.onKnock = (t) => { const m = N6.mesh, k = Math.exp(-3 * t), big = N6.rammed; m.position.set(0, 0, big ? 5.5 * (1 - Math.exp(-5 * t)) : 0.5 * (1 - k)); m.rotation.set((big ? 0.1 : 0.05) * k * Math.sin(t * 14), big ? 0.16 * (1 - k) : 0, 0.04 * k * Math.sin(t * 11)); };
  N6.onRestore = () => { N6.rammed = false; };

  // ================================================================== the clip
  const INTRO = { ...CAM, lookY: 7.0, fovH: 40 };      // (as the lap starts the lens is tipped up: the chef, dead ahead, is a whole man - his face, the pan up over it)
  const S = { preT: 1.6, on: false, hud: false };
  // check-points: after the chef's first swings, then after each thing with a good second before the next. A catch comes back to the last one.
  // (each with the lane he is put back in: BESIDE the thing he has just passed, never behind it - the iris opens on all of him.
  //  None after the north bench: with the cook's legs beside it there is no such lane. After the north tray he is put down well
  //  past it instead, in the middle: the lane beside it runs straight at the sauce cook's legs.)
  const CPS = [[sSlam0 + 14, 0], [S1.sHit + 2.6, 1], [S2.sHit + 2.6, 1], [S3.sHit + 2.6, -1], [S4.sHit + 2.6, 0], [sU0 + 2, 0], [BR.sHit + 6, 0], [sU1 + 3, 0], [N1.sHit + 4, 0], [N2.sHit + 2.6, 0], [N3.sHit + 2.6, 1], [N6.sHit + 6, 0]].map(([s, lane]) => ({ s, lane }));
  const clip = new RunClip(game, {
    name: 'lap', path: PL, speed: SP, s1: END, noArrow: true,
    camKeys: [{ s: 0, ...INTRO }, { s: 11, ...INTRO }, { s: sSlam0 + 3, ...CAM }, { s: sNE - 4, ...CAM }, { s: sNE + 7, ...CAM, side: 3.2 }, { s: END - 9, ...CAM, side: 3.2 }, { s: END - 1.5, ...CAM }, { s: END, ...CAM }],
    events: CPS.map(({ s }) => ({ s, fn: (g, c) => { g.setCheckpoint(c, s); LOG('cp', s.toFixed(1)); } })),
    onEnter(g, c) {
      g.quiet = true; mouse.cheeseVisible = true; mouse.override = null; mouse.lookBack = 0; dir.blend(c.s < 1 ? 0.12 : 0.01); CH.mode = 'hunt';
      if (c.s < 1) { dir.heading = PL.at(c.s, _g).heading; dir.headingInit = true; dir.latX = 0; dir.latV = 0; }      // (the fling already put the lens behind him: no swing round)
      // the course is set out (it is not standing there while he climbs to the table, an age ago): the things, the broom flat across the sweep
      S.on = true; for (const h of things) h.show(true); layBroom(true); if (X.climbCrate) X.climbCrate.visible = false; if (X.k1Crates) X.k1Crates.visible = false;      // (... and the two crates the broom stood against: the lens swings wide over that corner)
      for (const h of [N2, N4L]) { const w = h.who; h.off = !w || !!w.off; if (w) w.h._lapKeep = c.s <= h.sHit + 1.4; }      // (a cook whose legs are still ahead stays in the picture as the lens comes up to him: see onUpdate)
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
      cam.turn *= 1 + 2.5 * win(c.s, sU0 - 8, sU1 - 4, 10, 14);      // (round the long sweep the lens looks well into it: what lies across it is seen a good second off)
    },
    onUpdate(g, c, dt) {
      // his own stumble, on top of where the run has put him: over a low thing he rolls about his middle (not his feet), up and over
      if (R.stumT >= 0 && R.stumKind === 'low' && R.stumT < TUMBLE) {
        const u = R.stumT / TUMBLE, th = TAU * ease.inOutQuad(u), rc = 1.3, r = mouse.root, f = c.frame;
        r.position.y += rc * (1 - Math.cos(th)) + 2.1 * Math.sin(Math.PI * u); r.position.x -= f.fx * rc * Math.sin(th); r.position.z -= f.fz * rc * Math.sin(th);
      }
      // a cook whose legs he has just passed: from here the man is only in the way of the lens (it is a rat's length behind) - out of the picture, as everybody it passes
      for (const h of [N2, N4L]) { const w = h.who; if (w && w.h._lapKeep && c.s > h.sHit + 1.4) w.h._lapKeep = false; }
      // ... off a thing at head height, the blow that has him caught: thrown back off it in a low arc, down on the tiles in front of it
      if (R.bonkT >= 0) { const u = clamp(R.bonkT / 0.28), b = BONK.own * ease.outCubic(u), r = mouse.root, f = c.frame; r.position.x -= f.fx * b; r.position.z -= f.fz * b; r.position.y += 1.15 * Math.sin(Math.PI * u); }
      // the traffic's first beat is already on its way as he comes round the last corner: the waiter and the trolley roll in on its clock
      const left = (END - c.s) / SP;
      if (left < S.preT) for (const x of X.FIRST) if (!x.off) { if (!x.active) { x.active = true; x.onShow(g); } x.anim(x.sHit / SP + left, dt, g, X.traffic); x.preSaid = x.said; }
    },
  });
  clip.hazards.push(...things);

  // THE CRUMBS (laid once; a rewind puts back what he took). They run the TIGHT line: up to a thing and round it at the last
  // moment, over the low things, under the high ones. Whoever takes the easy way round finds bare tiles.
  const front = (h) => h.sHit - h.zone[0] * 0.66;      // (where it would have him)
  { const line = (a, b, lane, y = 0.95) => { for (let s = b; s >= a - 0.01; s -= 2.6) pk.add(clip, s, lane, y); };      // (laid back from its end: the last one is exactly where it is meant)
    const arc = (h, lane) => { const a = h.sHit - 0.3 * SP, b = h.sHit + 0.3 * SP; for (let s = a; s <= b + 0.01; s += 2.4) { const u = clamp((s - a) / (b - a)); pk.add(clip, s, lane, 0.95 + 2.8 * 4 * u * (1 - u)); } };
    const upTo = (a, h, lane) => line(a, front(h) - 3.6, lane);      // (a line that runs AT a thing: taking its last crumb means getting out late)
    // south aisle
    upTo(S1.sHit - 14, S1, 0); line(S1.sHit - 0.6, S1.sHit + 4.6, 1);
    line(S2.sHit - 8.4, S2.sHit - 5.8, 0); arc(S2, 0);
    line(S2.sHit + 6.6, S3.sHit - 3.6, 0); line(S3.sHit - 2.5, S3.sHit + 2.7, 0, 0.7);
    line(S3.sHit + 5.2, S3.sHit + 5.3, 0); upTo(S4.sHit - 9.4, S4, -1); line(S4.sHit - 0.6, S4.sHit + 2, 0);
    upTo(S4.sHit + 4.6, S5, 0); line(S5.sHit - 0.6, sU0 + 4.6, 1);
    // the sweep: the inside line, and over the broom
    line(sU0 + 7.2, BR.sHit - 5.8, 1); arc(BR, 1); line(BR.sHit + 6.4, N1.sHit - 5.8, 1);
    // north aisle
    arc(N1, 1); line(N1.sHit + 6.4, N1.sHit + 6.5, 0); upTo(N2.sHit - 9.4, N2, -1); line(N2.sHit - 0.6, N2.sHit + 2, 0);
    upTo(N2.sHit + 4.6, N3, 0); line(N3.sHit - 0.6, N4.sHit - 7.4, -1); line(N4.sHit - 2.5, N4.sHit + 2.7, 0, 0.7);
    line(N4.sHit + 5.3, N5.sHit - 5.8, 0); arc(N5, 0); line(N6.sHit - 3.9, N6.sHit + 3.9, 0, 0.7);
    line(N6.sHit + 6.5, END - 27, 0);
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
    /** the tail of the fling (chaos.js): tt s since he hit the tiles */
    pre: (g, dt, tt) => hunt.pre(g, dt, tt),
    /** every frame (chaos.js, right after its own pass over the chef) */
    update(g, dt) {
      const mine = g.clip === clip;
      if (mine !== S.hud) { S.hud = mine; g.ui.noLives?.(mine); if (!mine) { shadow.visible = false; g.app.gfx.look.vig = VIG0; if (g.state === 'play') { pan.visible = false; HN.slamT = -1; } for (const w of cooks) if (w) { w.h._lapKeep = false; w.h.root.position.y = 0; } } }
      if (mine && (g.state === 'play' || g.state === 'fail')) hunt.update(g, clip, dt);
    },
    reset() {},
    /** a new run / back to the start: the kitchen as it was before the lap (the crate he climbs, the broom standing where it fell) */
    restart(g) {
      S.on = false; for (const h of things) { h.show(false); h.reset(-999, g); } layBroom(false); if (X.climbCrate) X.climbCrate.visible = true; if (X.k1Crates) X.k1Crates.visible = true;
      pan.visible = false; shadow.visible = false; fly.hide(); g.app.gfx.look.vig = VIG0; HN.slamT = -1; HN.preRan = false; if (HN.preHud) { HN.preHud = false; g.ui.noLives?.(false); } R.D = 0; R.near = 0; R.stumT = -1; R.catchT = -1; R.catchGo = false; R.bonkT = -1; R.gone = false; R.n.stumble = R.n.burst = R.n.caught = 0;
      for (const w of cooks) if (w) { w.h._lapKeep = false; w.h.root.position.y = 0; }
    },
    reroll(g) {},
  };
}
