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
import { blind } from '../engine/flat.js';
import * as THREE from 'three';
import { RunClip, CineClip } from './game.js';
import { Path, hopProfile } from './path.js';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET, F } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { HP } from '../world/human.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, damp, dampAngle } from '../engine/util.js';
import { POSES, POSE_KEYS, makePose } from '../world/mouse.js';
import { ThrowHazard, TS, Hazard, Lying } from './hazards.js';
import * as K from './lapkit.js';
import { Chef, lookAt } from './actors.js';
import { buildCrowd, fist } from '../world/crowd.js';
import { Trolley, BoardThrow, CounterFall, CounterCrate, PinRoll, ChairFall, PanicCook, speak } from './storypart2.js';
import { Human } from '../world/human.js';
import { buildChaos, inView, sideRng } from './chaos.js';
import { Actor } from '../film/actor.js';
const { C } = PR;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mesh = (fn) => { const b = new FacetBuilder(); fn(b); const m = b.mesh(VFACET); m.castShadow = true; m.receiveShadow = true; return m; };
// ONE HIT = BACK TO THE START (the owner): where a hit (and AGAIN on the end card) sends him back to - round 3: the first stride
// of the kitchen run, just after the tutorial's lessons (the opening and the lessons are not played again: he has the cheese and
// knows the moves). From here he runs ~2 s at full speed round the counter's end and up the west floor before the broom goes.
// With &rewind=1 (a test flag) a hit goes back a second or two instead, as before.
export const RETRY = { clip: 'kitchen', s: 0 };
const _v = V(0, 0, 0), _w = V(0, 0, 0), _f = {}, _g = {};
const bump = (u, a, b, ea, eb = ea) => smooth((u - a) / ea) * (1 - smooth((u - b) / eb));

// ------------------------------------------------------------------------------------------------ K1: the broom (the play pass)
// A broom stands at the aisle's edge (propped, leaning back towards the north wall). A wobble ... it slips, falls across the aisle with a clatter and
// lies flat right across all three lanes, low: the one answer is a jump. Nobody's doing - it simply goes (the cause in the
// picture: it is seen standing, wobbling, falling). Everything is a function of tti, so the opening, a rewind and slow motion agree.
const T_WOB = 1.75, T_TIP = 1.3, T_FLAT = 0.9;      // (tti: it starts to rock / goes / is down. Round 3: back to the pre-round-1 timing - no early rocking)
class Topple extends Hazard {
  constructor(game, path, sHit, o) {
    super({ type: 'broom', kind: 'low', lanes: [-1, 0, 1], aim: 'fixed', tele: T_TIP, cause: T_WOB, coilAt: 0.3, zone: [0.7, 0.9], fail: 'trip', marker: false, slow: false, slowScale: 1, lead: 80, linger: 40, sHit, ...o });
    this.game = game; this.path = path;
    const f = path.at(sHit, {}), lat = o.foot;
    this.root = new THREE.Group(); this.root.position.set(f.x + f.rx * lat + f.fx * o.along, 0, f.z + f.rz * lat + f.fz * o.along); this.root.rotation.y = f.heading;
    // (local: +y up the handle, +z along the run, -x towards his right - the way it falls)
    // (chunky and bright: from the chase lens it has to read at a glance as a bar lying right across the way)
    this.stick = mesh((b) => {
      b.put('broom', { seed: 5 });      // (tools/kit/things.py: a pale stick on the dark red floor, 17 long)
    });
    this.stick.rotation.order = 'ZXY'; this.stick.castShadow = false; this.root.add(this.stick); game.scene.add(this.root);      // (the phone budget: one draw, no shadow draw)
    this.lean = o.lean; this.pose(this.lean);
  }
  pose(th, lift = 0, slip = 0) { this.stick.rotation.set(0, 0, th); this.stick.position.set(-slip, lift, 0); }      // (slip: the foot skidding out towards the aisle)
  onReset() { this.slapped = false; this.pose(this.lean); }
  anim(tti, dt, game) {
    const P = Math.PI / 2;
    // (propped against the crates: its foot skids out a little - the handle slides down the crate's edge, rocking - and over it goes)
    const slip = 0.9 * smooth((T_WOB - tti) / (T_WOB - T_TIP));
    if (tti > T_TIP) { const w = bump(tti, T_TIP, T_WOB, 0.06, 0.12); this.pose(this.lean * (1 - 0.35 * slip) + 0.05 * w * Math.sin((T_WOB - tti) * 21), 0, slip); }
    else if (tti > T_FLAT) { const u = (T_TIP - tti) / (T_TIP - T_FLAT), th0 = this.lean * 0.65; this.pose(th0 + (P - th0) * u * u, 0, slip); }      // (slow to go, then fast: it falls)
    else {
      const k = T_FLAT - tti; this.pose(P - 0.1 * Math.abs(Math.sin(k * 16)) * Math.exp(-k * 8), 0.04, slip);      // (a bounce or two on the tiles)
      if (!this.slapped && k < 0.3) {
        this.slapped = true; const f = this.path.at(this.sHit, _g);
        game.audio?.sfx('clatter', 0.9); game.audio?.sfx('thud', 0.6); game.fx.dust(f.x, f.y, f.z, 7, 4, 0.6); game.director.shake(0.12);
      }
    }
    if (tti > T_FLAT + 0.05) this.slapped = false;
  }
}

// ------------------------------------------------------------------------------------------------ the tutorial's lessons
// (round 3, the owner: "there can be static things, but not a person ... the obstacles at the start should be very random ... the
// trolley should really look like it was just left there at random, and really carry some food".) Things a kitchen has lying
// about, set down or dropped as if by accident, one on the floor of the pass aisle for each move - which thing, its exact spot, its
// angle and the side its pile stands on roll per run (its own dice: story.js rollLessons):
//   STEP   a little crate of tomatoes or a basket of onions set down a touch askew in the middle of the aisle: step aside
//   JUMP   a sack of flour slumped off its pile right across the aisle, or a bundle of leeks spilled out of a crate: over it
//   SLIDE  a two-shelf service trolley (13 long) parked at an angle by the counter, loaded with food, its lower shelf at his head: flat under it
// What each covers is what it is: the crate stays inside the middle lane, the sack, the leeks and the trolley reach well past
// the outer lanes. A miss is no fail: he knocks into it (the crate tips, flour puffs, the leeks scatter, the trolley rocks),
// staggers and runs on. (Local frame of a lesson: x across the run, to his right; z along it, ahead; y up.)
// (round 4, the owner: "the things in the tutorial should be more polished, like the rest of the game's beautiful visual style" - so they
// are dressed the way the set dresses its own: every board and every vegetable its own tone, darker towards the floor (ao), worn
// edges (jit), wicker woven, burlap printed, a label on the crate, and what fell out of each lying at its foot)
const WOODR = { color: 0x9a6a3c, rough: 0.75, tone: 0.2, jit: 0.04 }, STEELR = { color: 0xc9ced2, metal: 0.8, rough: 0.3, tone: 0.26, pair: false, dent: 0.14 };
const WICKER = 0x7a4e22, WICKER_L = 0xc49a58, CANE = { color: 0x6e4420, color2: 0xa87a40, rough: 0.85, tone: 0.2, jit: 0.02 };
/** woven: every other strand of a row in shadow, the rows offset (local coords of a lathe: the angle round it and the height) */
const weave = (n, rows) => (x, y, z, nx, ny, nz, c) => { if (Math.sin(Math.atan2(z, x) * n + Math.floor(y * rows) * Math.PI) > 0.15) c.multiplyScalar(0.66); };
const flakes = (b, pts, color) => { for (const [x, z, r] of pts) b.fadd(F.rock(0.15, 0, (r * 10) | 0, 0.3), { pos: [x, 0.07, z], rot: [r, r * 2, 0], scale: [1.2, 0.7, 1], color, rough: 0.9, tone: 0.25, pair: false }); };
/** a leek lying along +x (root at -x): the white shaft greening up, three blades fanning, the root's hairs */
const leek = (b, x, z, ry, len, y = 0.45, s = 1) => {
  b.push([x, y, z], [0, ry, 0], s);
  b.fadd(F.cyl(0.4, 0.45, len * 0.56, 7), { pos: [-len * 0.2, 0, 0], rot: [0, 0, Math.PI / 2], color: 0x9cc76a, color2: 0xf2efe0, rough: 0.55, tone: 0.1, jit: 0.015 });
  for (const [a, dy, dz, k] of [[0, 0.08, 0, 1], [0.5, 0.0, 0.2, 0.9], [-0.45, 0.02, -0.2, 0.86]]) b.fadd(F.cone(0.48, len * 0.5 * k, 4), { pos: [len * 0.31 + len * 0.25 * (k - 1), dy, dz], rot: [a, a * 0.25, -Math.PI / 2], scale: [1, 1, 0.3], color: 0x74ab4c, color2: 0x2f6424, rough: 0.6, tone: 0.18 });
  b.fadd(F.cyl(0.4, 0.33, 0.12, 7), { pos: [-len * 0.49, 0, 0], rot: [0, 0, Math.PI / 2], color: 0xb9ad86, rough: 0.9, tone: 0.1 });
  for (let i = 0; i < 5; i++) b.fadd(F.cone(0.05, 0.4, 3), { pos: [-len * 0.49 - 0.2, Math.sin(i * 2.1) * 0.22, Math.cos(i * 2.1) * 0.22], rot: [Math.sin(i * 1.3) * 0.5, 0, Math.PI / 2 + Math.cos(i * 1.7) * 0.4], color: 0xcabd96, rough: 0.9, tone: 0.1 });
  b.pop();
};
const LESSON_PROPS = {
  // a small produce crate (3.0 across x 2.4 along), heaped with tomatoes, basil on top; the grower's paper label on its faces (nothing on the
  // tiles round a step prop: a stumble tips the whole mesh over)
  tomatoes: (b) => {
    PR.crate(b, 0, 0, 0, { w: 3.0, h: 2.0, d: 2.4 });
    b.fadd(F.box(2.5, 0.2, 1.9), { pos: [0, 1.22, 0], color: 0x3a1a10, rough: 0.9, tone: 0.1 });      // (the bed of the heap, in the boards' shadow)
    [[-0.9, -0.55], [0, -0.62], [0.9, -0.5], [-0.95, 0.1], [0.05, 0.05], [0.95, 0.15], [-0.85, 0.65], [0.1, 0.7], [0.9, 0.62]].forEach(([x, z], i) => PR.tomato(b, x, 1.3, z, 0.8 + 0.06 * ((i * 7) % 3), true));
    for (const [x, z] of [[-0.45, -0.28], [0.5, -0.22], [-0.42, 0.4], [0.5, 0.38]]) PR.tomato(b, x, 1.92, z, 0.8, true);
    PR.tomato(b, 0.05, 2.5, 0.05, 0.76, true);
    for (const f of [-1, 1]) {      // the grower's label on both long faces (a lesson may stand turned round): kraft paper, a red tomato printed on it, its lines of type
      b.push([0, 0, 0], [0, f > 0 ? Math.PI : 0, 0]);
      b.fadd(F.box(1.5, 0.74, 0.04), { pos: [0, 1.0, -1.24], rot: [0, 0, 0.03], color: 0xc4ad84, color2: 0xdccaa2, rough: 0.9, tone: 0.05 });
      b.fadd(F.cyl(0.21, 0.21, 0.03, 8), { pos: [-0.45, 1.0, -1.27], rot: [Math.PI / 2, 0, 0], color: 0xc41c14, rough: 0.6, tone: 0.05 });
      b.fadd(F.cone(0.12, 0.08, 5), { pos: [-0.45, 1.2, -1.27], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.3], color: 0x3f8a2a, rough: 0.6, tone: 0.05 });
      for (let i = 0; i < 3; i++) b.fadd(F.box(0.55 - i * 0.12, 0.07, 0.03), { pos: [0.27, 1.17 - i * 0.16, -1.27], color: 0x5a2a1a, rough: 0.9, tone: 0.05 });
      b.pop();
    }
    PR.leaf(b, -0.6, 2.15, -0.1, 0.9, 0.6, 0.5, C.basil); PR.leaf(b, 0.7, 2.1, 0.35, 0.8, 2.4, 0.4, C.basil);
  },
  // a woven basket of onions (r 1.45): cane rim and side hoops, the onions heaped over the rim
  onions: (b) => {
    b.fadd(F.lathe([[0, 0.05], [1.05, 0], [1.2, 0.2], [1.36, 1.0], [1.45, 1.55]], 13), { color: WICKER, color2: WICKER_L, rough: 0.85, tone: 0.16, jit: 0.02, ao: 0.45, paint: weave(16, 3.6) });
    b.fadd(F.cyl(1.36, 1.36, 0.1, 13), { pos: [0, 1.28, 0], color: 0x3a2412, rough: 0.9, tone: 0.1 });
    b.fadd(F.torus(1.46, 0.13, 4, 13), { pos: [0, 1.58, 0], rot: [Math.PI / 2, 0, 0], ...CANE });
    for (const s of [-1, 1]) b.fadd(F.torus(0.5, 0.09, 4, 8, Math.PI), { pos: [s * 1.42, 1.55, 0], rot: [0, Math.PI / 2, 0], ...CANE });
    [[0, 0], [0.78, 0.2], [-0.7, 0.35], [0.25, -0.75], [-0.4, -0.6], [0.6, 0.75], [-0.3, 0.8], [0.85, -0.45], [-0.85, -0.25]].forEach(([x, z], i) => PR.onion(b, x, 1.3 + (i ? 0 : 0.42), z, 0.86 + 0.07 * ((i * 5) % 3)));
    PR.onion(b, 0.38, 1.82, 0.22, 0.8); PR.onion(b, -0.36, 1.78, -0.16, 0.82);
  },
  // a burlap sack of flour slumped right across (11.6 long, low): printed (the mill's red label, two blue bands), its seam, its open neck
  // tied with twine and spilling a little; its pile stands by the counter (x ~ +9)
  // (sackBody: the sack alone - for a pile of them; spill: its loose twine and the flour it has lost on the tiles)
  sackBody: (b, spill = false) => {
    // its print goes on as thin tiles laid ON the cloth (the body's own facets are too coarse to paint a label crisply):
    // sackAt(ux, a) is the cloth's point at unit-x ux, angle a round its long axis (0 = the top, + towards the far side), and its normal
    const SP = new THREE.Vector3(-1.0, 0.62, 0), SQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.05, 0.03)), SS = new THREE.Vector3(4.9, 0.98, 2.15);
    const shape = (v) => {
      const k = 1 + 0.07 * Math.sin(v.x * 3.3 + 1) * Math.sin(v.z * 4.1) + 0.05 * Math.sin(v.y * 6 + v.x * 3); v.multiplyScalar(k);
      if (v.y < -0.55) v.y = -0.55 - (v.y + 0.55) * 0.12;
      v.y += 0.1 * Math.cos(v.x * 1.4) - 0.06;
      if (v.x > 0.72) { const q = (v.x - 0.72) / 0.3; v.y *= 1 - 0.4 * q; v.z *= 1 - 0.45 * q; }
      return v;
    };
    const at = (ux, a) => { const r = Math.sqrt(1 - ux * ux); return shape(new THREE.Vector3(ux, r * Math.cos(a), r * Math.sin(a))).multiply(SS).applyQuaternion(SQ).add(SP); };
    const decal = (ux0, ux1, a0, a1, nx, na, o, lift = 0.035) => {
      for (let i = 0; i < nx; i++) for (let j = 0; j < na; j++) {
        const ux = ux0 + (ux1 - ux0) * (i + 0.5) / nx, a = a0 + (a1 - a0) * (j + 0.5) / na, p = at(ux, a);
        const tx = at(ux + 0.01, a).sub(at(ux - 0.01, a)), ta = at(ux, a + 0.01).sub(at(ux, a - 0.01));
        const lx = tx.length() * (ux1 - ux0) / nx / 0.02 * 1.04, la = ta.length() * (a1 - a0) / na / 0.02 * 1.06;
        const X = tx.normalize(), N = new THREE.Vector3().crossVectors(ta, X).normalize(), Z = new THREE.Vector3().crossVectors(X, N);
        b.pushMatrix(new THREE.Matrix4().makeBasis(X, N, Z).setPosition(p.addScaledVector(N, lift)));
        b.fadd(F.box(lx, 0.03, la), { rough: 0.9, tone: 0.06, pair: false, ...o }); b.pop();
      }
    };
    b.fadd(F.lump(1, 2, shape), { pos: SP.toArray(), rot: [0, 0.05, 0.03], scale: SS.toArray(), color: 0xbfae86, color2: 0xebe1c6, rough: 0.95, tone: 0.12, jit: 0.015, ao: 0.35, pair: false,
      paint: (x, y, z, nx, ny, nz, c) => c.multiplyScalar(0.95 + 0.05 * Math.sin(x * 61 + z * 47) * Math.sin(z * 43 - x * 29)) });
    for (const ux of [-0.56, -0.46]) decal(ux - 0.028, ux + 0.028, -1.45, 1.45, 1, 16, { color: 0x2f5b9a });      // the mill's two blue bands, round it
    decal(-0.3, 0.22, -0.5, 0.5, 3, 4, { color: 0xb3241c });      // its red label (FARINA) ...
    decal(-0.18, 0.1, 0.1, 0.24, 2, 1, { color: 0xf0e4c8 }, 0.06); decal(-0.12, 0.04, -0.12, -0.03, 1, 1, { color: 0xf0e4c8 }, 0.06);      // ... printed in cream
    decal(-0.27, 0.19, 0.4, 0.46, 3, 1, { color: 0xf0e4c8 }, 0.055); decal(-0.27, 0.19, -0.46, -0.4, 3, 1, { color: 0xf0e4c8 }, 0.055);
    b.fadd(F.lathe([[0.75, 0], [0.55, 0.35], [0.95, 0.9], [0, 0.85]], 7), { pos: [3.9, 0.72, 0.1], rot: [0, 0, -1.45], scale: [1.1, 1, 0.9], color: 0xb39a6c, color2: 0xd8c398, rough: 0.9, tone: 0.16, jit: 0.02 });      // the neck, open
    b.fadd(F.torus(0.58, 0.08, 4, 9), { pos: [3.75, 0.74, 0.1], rot: [0, Math.PI / 2, 0], color: 0x8b5a2b, rough: 0.9, tone: 0.15 });      // the twine round it ...
    if (spill) {
      b.fadd(F.cyl(0.05, 0.05, 1.6, 4), { pos: [4.2, 0.06, -0.75], rot: [Math.PI / 2, 0.5, 0], color: 0x8b5a2b, rough: 0.9, tone: 0.15 });      // ... its loose end on the tiles
      PR.flourPile(b, 4.9, 0.05, 0.9, 1.2); PR.flourPile(b, 4.3, 0.04, -1.3, 0.7);
      PR.flourPile(b, 5.0, 0.02, -0.2, 1, { w: 1.6, d: 1.7, h: 0.09, n: 26 });      // (dusted white round it)
    }
  },
  sack: (b) => {
    LESSON_PROPS.sackBody(b, true);
    PR.sack(b, 6.6, 0, 1.5, { s: 0.82, ry: 0.4, color: 0xc9b083 }); PR.sack(b, 6.8, 0, -1.6, { s: 0.78, ry: -0.3, color: 0xbfa67a }); PR.sack(b, 6.7, 3.3, -0.1, { s: 0.6, ry: 1.2, color: 0xd2bc8e });
  },
  // a bundle of leeks spilled across from a crate tipped on its side by the counter (x ~ +9): three still tied with twine
  leeks: (b) => {
    for (const [x, z, ry, len, y] of [[-0.8, 0.5, -0.1, 6.8, 0.45], [1.4, 0.05, 0.18, 6.2, 0.45], [2.8, 0.5, -0.06, 6.4, 0.45], [-2.4, 1.2, 0.3, 6.0, 0.45], [1.9, 1.4, 0.08, 5.8, 0.95]]) leek(b, x, z, ry, len, y);
    for (const dz of [-0.42, 0, 0.42]) leek(b, -1.4, -1.0 + dz, 0.03, 6.0, dz ? 0.42 : 0.8);      // (the tied three: all of it inside the footprint, +-1.9 along the run - the jump's zone)
    b.fadd(F.torus(0.95, 0.09, 4, 10), { pos: [-2.6, 0.55, -1.0], rot: [0, Math.PI / 2, 0], scale: [1, 0.7, 1.2], color: 0x8b5a2b, rough: 0.9, tone: 0.15 });
    b.push([6.3, 0, 0.3], [0, 0.35, 0]); b.push([0, 1.8, 0], [0, 0, 1.5]); PR.crate(b, 0, -1.8, 0, { w: 3.6, h: 3.4, d: 4.0 }); b.pop(); b.pop();      // (the crate they came out of, gone over on its side - its open top to the spill)
    leek(b, 5.4, 0.1, 2.85, 5.6, 0.75); leek(b, 5.8, 1.1, 3.05, 5.2, 1.35); leek(b, 6.4, -0.6, 2.95, 4.8, 1.0);      // (and the last of them still in it, half out)
    flakes(b, [[-1.5, 0.2, 0.4], [3.6, -0.9, 2.2], [0.9, 1.9, 1.3]], 0x6b4a2a);      // (a little earth off their roots)
  },
  // THE CRATE CART (v69 - the owner: the low wire one read as "some cooking surface standing a little up off the floor"): the
  // ordinary stainless cart the deliveries go round the kitchen on, parked across the passage while somebody restocks. Two solid
  // trays with their edges turned up (the bottom one's underside at 2.2: he goes under it, the top one at 46 cm), four posts on
  // swivel castors with rubber corner bumpers, the push handle up at its +x end with the house cloth over it, and on it what
  // such a cart carries - the crates and the sack low, the crockery, the cheese and the bread on top. 13 across x 5.4 along, as
  // before; low enough for the lens, which rises over it (LIFT), to pass well above it. Under it he shows through (the see-through rat).
  trolley: (b, load) => {
    const LX = 6.5, WZ = 2.7, S1 = 2.2, S2 = 6.6, TOP = S2 + 0.8, P = 0.32;
    const IRONW = { color: 0x2c2628, color2: 0x4c4244, metal: 0.7, rough: 0.42, tone: 0.14, mat: 'iron' }, BRASS = { color: 0x9a6a2c, color2: 0xd8a650, metal: 0.92, rough: 0.28, tone: 0.12, mat: 'plain' }, DARK = { color: 0x2a2426, rough: 0.6, tone: 0.15, mat: 'plain' }, STEEL = BRASS;
    const WOODS = [[0x7a4524, 0x9c6236], [0x8a5230, 0xaa6e40], [0x6e3e20, 0x92582f]], board = (w, h, d, at, k, rot) => b.fadd(F.box(w, h, d), { pos: at, rot, color: WOODS[k % 3][0], color2: WOODS[k % 3][1], rough: 0.55, tone: 0.16, jit: 0.03, mat: 'wood' });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const px = sx * (LX - P), pz = sz * (WZ - P);
      b.fadd(F.box(0.56, TOP - 1.2, 0.56), { pos: [px, 1.2 + (TOP - 1.2) / 2, pz], color: 0x5c3218, color2: 0x86502a, rough: 0.6, tone: 0.18, mat: 'wood' });      // a post of old walnut ...
      b.fadd(F.cyl(0.2, 0.34, 0.3, 8), { pos: [px, TOP + 0.12, pz], ...BRASS }); b.fadd(F.ico(0.3, 1), { pos: [px, TOP + 0.44, pz], ...BRASS });      // ... with a turned brass knob
      for (const y of [S1 + 0.1, S2 + 0.1]) b.fadd(F.box(0.68, 0.5, 0.68), { pos: [px, y, pz], ...BRASS });      // (brass shoes where the shelves sit)
      b.fadd(F.box(0.6, 0.34, 0.6), { pos: [px, 1.1, pz], ...IRONW });      // (the castor's fork)
      b.push([px, 0.62, pz], [0, 0.35 * sx * sz, 0]); PR.wheel(b, 0.62, 0.46); b.pop();
    }
    for (const y of [S1, S2]) {      // each shelf: worn boards in a frame, a brass rail round it so that nothing slides off
      for (let i = 0; i < 4; i++) board(LX * 2 - 0.5, 0.2, WZ / 2 - 0.08, [0, y + 0.1, (i - 1.5) * WZ / 2], i + (y > 4 ? 1 : 0));
      for (const sz of [-1, 1]) { board(LX * 2 - 0.9, 0.44, 0.26, [0, y + 0.12, sz * (WZ - 0.13)], 2); b.fadd(F.cyl(0.1, 0.1, LX * 2 - 1, 6), { pos: [0, y + 0.72, sz * (WZ - 0.16)], rot: [0, 0, Math.PI / 2], ...BRASS }); for (let i = -2; i <= 2; i++) b.fadd(F.cyl(0.07, 0.1, 0.42, 5), { pos: [i * 2.3, y + 0.52, sz * (WZ - 0.16)], ...BRASS }); }
      for (const sx of [-1, 1]) { board(0.26, 0.44, WZ * 2 - 0.9, [sx * (LX - 0.13), y + 0.12, 0], 2); b.fadd(F.cyl(0.1, 0.1, WZ * 2 - 1, 6), { pos: [sx * (LX - 0.16), y + 0.72, 0], rot: [Math.PI / 2, 0, 0], ...BRASS }); }
    }
    // the push handle: two tubes bent up off the top tray's +x corners, the black grip across them
    for (const sz of [-1, 1]) PR.beam(b, [LX - P, S2 + 0.55, sz * (WZ - 0.62)], [LX + 0.7, TOP + 2.6, sz * (WZ - 0.62)], 0.24, STEEL);
    PR.beam(b, [LX + 0.7, TOP + 2.6, -WZ + 0.42], [LX + 0.7, TOP + 2.6, WZ - 0.42], 0.42, DARK);
    b.fadd(F.box(0.08, 2.3, 1.7), { pos: [LX + 0.82, TOP + 1.5, -0.55], rot: [0, 0, 0.05], color: 0xd9d0c0, color2: 0xf2ece0, rough: 0.95, tone: 0.08, jit: 0.03 });      // the cloth over it ...
    b.fadd(F.box(0.09, 0.28, 1.72), { pos: [LX + 0.83, TOP + 0.95, -0.55], rot: [0, 0, 0.05], color: 0xb02a20, rough: 0.9, tone: 0.06 });      // ... the red stripe of the house
    const B = S1 + 0.16, T = S2 + 0.16, CR = { w: 5.0, h: 2.6, d: 4.4 };
    if (load === 0) {
      K.crate(b, -3.05, B, 0.05, { ...CR, ry: 0.03, kind: 'tomato', seed: 3 }); PR.sack(b, 3.2, B, 0, { s: 0.5, ry: 1.45, color: 0xc9b083 });
      PR.pot(b, -3.6, T, 0.1, { r: 1.5, h: 1.8, color: C.copper, seg: 10, lid: true }); PR.plateStack(b, 0.2, T, -0.6, 4, 1.15, { k: 0.32 }); PR.plateStack(b, 0.5, T, 1.3, 2, 0.95, { k: 0.32 });
      PR.cuttingBoard(b, 4.0, T, 0, { w: 2.6, d: 4.6, ry: 0.05 }); PR.loaf(b, 3.9, T + 0.32, -1.0, { ry: 1.5, s: 0.75 }); PR.loaf(b, 4.1, T + 0.32, 1.1, { ry: 1.7, s: 0.7 });
    } else if (load === 1) {
      PR.sack(b, -3.3, B, 0, { s: 0.5, ry: 1.6, color: 0xbfa67a }); K.crate(b, 3.0, B, 0, { ...CR, ry: -0.03, kind: 'onion', seed: 2 });
      b.fadd(F.lathe([[0, 0.05], [0.8, 0], [1.02, 0.9], [1.1, 1.2]], 11), { pos: [3.6, T, 0], scale: [1.5, 1, 1.9], color: WICKER, color2: WICKER_L, rough: 0.85, tone: 0.16, ao: 0.4, paint: weave(12, 3) });      // a bread basket ...
      for (const [dz, r] of [[-0.6, 0.12], [0.05, -0.1], [0.65, 0.2]]) PR.baguette(b, 3.6 + r, T + 0.5, dz, { len: 4.2, ry: Math.PI / 2 + r, s: 0.8 });      // ... of baguettes
      PR.cheeseWheel(b, -3.7, T, 0, { r: 1.25, h: 0.95 }); PR.cheeseWheel(b, -3.6, T + 0.95, 0.1, { r: 1.15, h: 0.9 }); PR.plateStack(b, -0.4, T, 0.2, 5, 1.15, { k: 0.32 });
    } else {
      K.crate(b, -2.9, B, 0, { ...CR, ry: 0.04, kind: 'pepper', seed: 8 }); K.crate(b, 3.1, B, 0.05, { ...CR, w: 4.6, ry: -0.03, kind: 'tomato', seed: 6 });
      PR.cheeseWheel(b, -3.6, T, 0, { r: 1.5, h: 1.1 }); PR.pot(b, 0.4, T, 0, { r: 1.6, h: 2.0, seg: 12 }); PR.plateStack(b, 3.9, T, -0.9, 3, 1.1, { k: 0.32 }); PR.plateStack(b, 4.1, T, 1.2, 4, 1.1, { k: 0.32 });
    }
  },
};
// (v75) THE DELIVERY, PUT DOWN WHERE THE DRIVER STOPPED - the step lesson. The owner: "not as if put there for the game ... obstacles
// that are logical where they are, and really in the way". A small crate alone in the dead centre of a 17-wide aisle was neither.
// This is what a kitchen's passage really has in it at ten in the morning: the order, stood down from the counter's foot outwards -
// against the counter (x ~ +8), across that side's lane and the middle one - and the other side left free to get by. Built with
// the counter at +x (the lesson turns it round for the other counter).
const HEAPS = {
  // the greengrocer's: three crates - one boarded with the tomatoes stood askew on it (the middle lane), the peppers beside it
  // against the counter, a basil pot and the delivery note on them
  heapVeg: (b) => {
    K.crate(b, 1.15, 0, 0.1, { w: 5.2, h: 3.2, d: 4.2, ry: 0.1, open: false });
    K.crate(b, 1.0, 3.2, 0.0, { w: 4.8, h: 2.9, d: 3.9, ry: -0.16, kind: 'tomato', seed: 3 });
    K.crate(b, 5.95, 0, -0.35, { w: 4.3, h: 3.4, d: 4.4, ry: -0.05, kind: 'pepper', seed: 6 });
    K.crate(b, 6.1, 0, 3.6, { w: 3.6, h: 2.6, d: 2.6, ry: 0.22, kind: 'lemon', seed: 2 });      // (a small one of lemons behind, by the counter's foot)
    b.fadd(F.box(1.5, 0.03, 2.0), { pos: [-0.2, 3.22, -1.1], rot: [0, 0.5, 0], color: 0xf0e8d2, rough: 0.9, tone: 0.05 });      // (the delivery note, tucked under the top crate)
  },
  // the dry goods: two sacks stood in the passage, one slumped on the other (the middle lane), the onions in their crate against
  // the counter with the basket they are being sorted into
  heapDry: (b) => {
    PR.sack(b, 0.75, 0, -0.5, { s: 1.12, ry: 0.12, color: 0xc9b083 });
    PR.sack(b, 2.6, 0, 1.3, { s: 0.98, ry: 0.55, color: 0xbfa67a });
    K.crate(b, 6.0, 0, -0.2, { w: 4.2, h: 3.4, d: 4.4, ry: 0.06, kind: 'onion', seed: 2 });
    b.push([6.3, 0, 3.7], [0, 0.4, 0], 1.15); LESSON_PROPS.onions(b); b.pop();
    PR.onion(b, 4.3, 0.1, 3.0, 0.9); PR.onion(b, 5.1, 0.1, -3.2, 0.85);      // (two that rolled - on the counter's side, not in the free lane)
  },
};
// (which props each move may be, and what it is to the rules: kind, the half-extents it really covers (across, along), its height)
const LESSON_KIND = { step: ['heapVeg', 'heapDry'], jump: ['sack', 'leeks'], slide: ['trolley'] };      // (v75: the lone tomato crate and the onion basket of the middle lane are the lap's and the storeroom's now - LESSON_PROPS)
const LESSON_FOOT = { heapVeg: [2.4, 2.3], heapDry: [2.4, 2.2], sack: [5.4, 1.15], leeks: [5.9, 1.9], trolley: [6.5, 2.7] };
class Lesson extends Hazard {
  constructor(game, path) {
    super({ type: 'lesson', kind: 'lane', lanes: [0], aim: 'fixed', tele: 1.3, zone: [2.5, 2.5], marker: false, slow: false, slowScale: 1, lead: 140, linger: 30, sHit: 0, fail: 'trip' });
    this.game = game; this.path = path; this.what = null; this.prop = null; this.knockT = -1; this.off = true;
    this.root = new THREE.Group(); this.root.visible = false; game.scene.add(this.root);
    this.m = {}; const first = game._lessonProps, own = (j, fn) => { this.m[j] = first ? first[j].clone() : mesh(fn); };      // (three lessons, one set of models)
    if (!first) game._lessonProps = this.m;
    for (const k of Object.values(LESSON_KIND).flat()) {      // (only what a lesson may be: not the lap's and the storeroom's pieces)
      if (k === 'trolley') { for (let i = 0; i < 3; i++) own('trolley' + i, (b) => LESSON_PROPS.trolley(b, i)); }
      else own(k, (b) => (HEAPS[k] || LESSON_PROPS[k])(b));
      for (const j in this.m) this.m[j].name ||= 'lesson:' + j;
    }
    for (const k in this.m) { this.m[k].visible = false; this.m[k].castShadow = k in HEAPS; this.root.add(this.m[k]); }      // (the phone budget: the low things and the trolley cast no shadow draw - the baked floor and the lens carry them)
  }
  /** this run's lesson: what (step / jump / slide), which prop (and load), where (s along the path), across offset, yaw, mirrored */
  set(o) {
    this.what = o?.what ?? null; this.off = !this.what; this.knockT = -1; this.stumbled = false; this.o = o;
    for (const k in this.m) this.m[k].visible = false;
    this.root.visible = !!this.what; if (!this.what) return;
    const key = o.prop === 'trolley' ? 'trolley' + (o.load ?? 0) : o.prop; this.prop = this.m[key]; this.prop.visible = true; this.prop.position.set(0, 0, 0); this.prop.rotation.set(0, o.flip ? Math.PI : 0, 0);
    this.sHit = o.s; const f = this.path.at(this.sHit, _f), foot = LESSON_FOOT[o.prop], c = Math.cos(o.yaw), s = Math.abs(Math.sin(o.yaw));
    { const x = foot[0] * Math.abs(c) + foot[1] * s, z = foot[1] * Math.abs(c) + foot[0] * s, X = o.off || 0; this.lensBox = o.prop === 'trolley' ? null : { x0: X - x, x1: X + x, y0: 0, y1: o.what === 'jump' ? 2.6 : 4.6, z0: -z, z1: z }; }          // (what a low lens has to pass over: director.js)
    this.root.position.set(f.x + f.rx * o.off, 0, f.z + f.rz * o.off); this.root.rotation.set(0, f.heading + o.yaw, 0);
    // what it covers along the run (its footprint turned by yaw; across the outer lanes, a long thing's angle moves it along a little)
    const al = foot[1] * c + foot[0] * s * (o.what === 'step' ? 1 : 0) + (o.what === 'step' ? 0 : Math.min(foot[0], 4.5 + Math.abs(o.off)) * s);
    this.kind = o.what === 'step' ? 'lane' : o.what === 'jump' ? 'low' : 'high'; this.lanes = o.what === 'step' ? (o.flip ? [0, 1] : [-1, 0]) : [-1, 0, 1];      // (the delivery: the middle lane and its counter's side - a prop's own +x is his LEFT)
    this.zone = o.what === 'step' ? [al + 1.1, al + 1.1] : o.what === 'jump' ? [al + 0.35, al + 0.35] : [al + 0.3, al + 0.3];
    this.h = 1.0; this.coilAt = o.what === 'jump' ? 0.3 : 0;
  }
  onReset() { this.knockT = -1; this.stumbled = false; if (this.prop) { this.prop.position.set(0, 0, 0); this.prop.rotation.set(0, this.o?.flip ? Math.PI : 0, 0); } }
  onShow() { this.root.visible = !!this.what; }
  /** a miss: no fail - he knocks into it and staggers on */
  soft(game) {
    this.knockT = 0; const p = game.mouse.root.position;
    game.mouse.bump(1.4); game.mouse.flinch?.(0.9, 0); game.director.shake(0.12); game.director.punch(2); navigator.vibrate?.(25);
    game.audio?.sfx('bump', 1); game.audio?.sfx(this.what === 'step' ? 'clatter' : this.what === 'jump' ? 'thud' : 'clang', 0.7);
    if (this.what === 'step') {      // (the delivery does not let him through: he comes off its corner into the free lane - his own doing, not a move learnt)
      const pl = game.player, free = this.o.flip ? -1 : 1, done = game.movesDone.lane;
      while (pl.lane !== free) pl.input(free > 0 ? 'right' : 'left'); game.movesDone.lane = done;
    }
    if (this.o.prop === 'sack') game.fx.dust(p.x, 0.5, p.z, 10, 3.5, 0.9); else game.fx.dust(p.x, 0, p.z, 5, 2.5, 0.5);
  }
  anim(tti, dt, game) {
    // (gone flat for the trolley on the hand's word: he stays down until he is out from under it)
    if (this.what === 'slide' && game?.player.sliding && tti > 0 && tti < this.tele + 0.2) game.player.hold = true;
    if (this.knockT < 0 || !this.what) return;
    const t = (this.knockT += dt), m = this.prop, fl = this.o.flip ? Math.PI : 0;
    if (this.what === 'step') { const k = Math.exp(-5 * t); m.rotation.set(0.04 * k * Math.sin(t * 16), fl, 0.03 * k * Math.sin(t * 12)); m.position.set(0, 0, 0.45 * (1 - k)); }      // (the heap rocks and is shoved on a hand - it does not go over)
    else if (this.what === 'jump') { const k = Math.exp(-6 * t); m.position.set(0, 0.25 * k * Math.abs(Math.sin(t * 22)), 0.6 * (1 - k)); }      // (shoved along a little)
    else { const k = Math.exp(-3.5 * t); m.rotation.set(0.05 * k * Math.sin(t * 14), fl, 0.03 * k * Math.sin(t * 11)); m.position.set(0, 0, 0.5 * (1 - k)); }      // (the trolley rocks and rolls back a hand)
  }
}

export function buildStory(game) {
  const scene = game.scene, pk = game.pickups, mouse = game.mouse, dir = game.director, SPEED = 16, T = L.A.top;      // (faster: the owner's verdict)
  const clips = [];
  // the approved low lens wants a rat 1.7x bigger, lanes wide enough that three of him never overlap, and kitchen things to match
  L.lane = 3.0; mouse.size = 2.64; mouse.root.scale.setScalar(mouse.size); TS.k = 1.6;
  if (game.audio) game.audio.ear = mouse.root.position;      // (the listener for lines heard from a distance - audio.js voice(..., at): the rat)

  // ================================================================== the main camera (the approved frame, L1)
  // camera = rat - 10 * heading + 3 up; aim = rat + 30 * heading + 12 up; vertical fov ~80. (the rig scales dist by 0.8 and
  // height by 0.64 and adds 0.38 to lookY: these keys reproduce it exactly)
  // PLAY camera (the owner chose "B"): a little higher, looking ahead and down at the path so the three lanes and what is coming
  // read, the rat centred and big, the kitchen still towering above: camera = rat - 15 * heading + 9 up; aim = rat + 26 * heading
  // + 2 up; vertical fov ~70. The low dramatic frame (LOW, the old L1) is kept for the story moments.
  const CAM = { dist: 18.75, height: 14.06, ahead: 26, lookY: 1.62, fovH: 35, follow: 0.85, followY: 0.2, lag: 7, vmax: 80 };      // (vmax: room above the ~70 deg frame for the speed kicks)
  const CAM0 = { ...CAM, dist: 13, height: 16.5, follow: 0.6 };
  const LOW = { dist: 12.5, height: 4.7, ahead: 30, lookY: 11.6, fovH: 41.5, follow: 0.5, followY: 0.2, lag: 7, vmax: 84 };
  // (on the table: wider, so the people beside it read whole - the chef on the aisle side, the cooks across it - following the
  // rat's lane less, and tipped down a little: less of the hanging copper, more of the runway)
  const WIDE = { ...CAM, height: 13.5, fovH: 42, vmax: 84, follow: 0.65, lookY: -1.4 };      // (on the table: a touch lower, so the lens never rides up among the pot rack's copper)      // on the table: a touch wider so the chef beside the table stays a whole figure      // a touch wider on the table (towards L1w): the chef across the aisle stays a whole figure (no further back, and following his lane only a little: the table's edge dressing would come between)
  /** the play lens (the rig's CAM frame, exactly) at a path frame f: the opening comes down to it, so the run picks up without a move */
  const playFrame = (f, o, K = CAM0) => { const D = K.dist * 0.8, H = K.height * 0.64, sd = K.side ?? 0; o.px = f.x - f.fx * D + f.rx * sd; o.py = f.y + H; o.pz = f.z - f.fz * D + f.rz * sd; o.tx = f.x + f.fx * K.ahead; o.ty = f.y + K.lookY + 0.38; o.tz = f.z + f.fz * K.ahead; return o; };
  /** the same frame for a scripted shot, from a path frame f: pos / tgt into o */
  const lowCam = (f, o, back = 10, up = 3, aimUp = 12) => {
    o.px = f.x - f.fx * back; o.py = f.y + up; o.pz = f.z - f.fz * back; o.tx = f.x + f.fx * 30; o.ty = f.y + aimUp; o.tz = f.z + f.fz * 30; return o;
  };
  const freeLerp = (a, b, k, fov, vmax = 90) => dir.free(lerp(a.px, b.px, k), lerp(a.py, b.py, k), lerp(a.pz, b.pz, k), lerp(a.tx, b.tx, k), lerp(a.ty, b.ty, k), lerp(a.tz, b.tz, k), fov, 0, vmax);

  // ================================================================== the route
  // (round 3: no loop. He starts FARTHER off, in the pass aisle - between the pasta counter and the pass - and runs the kitchen's
  //  own way round to the table, at full speed from the first stride: west down the pass aisle (the tutorial: three things lying
  //  about), round the west end of the counter, north up the open west floor (the broom), east into the north aisle, and the crate,
  //  the stool and the table as before - X_LAND and everything on the table unchanged.)
  // T: the tutorial, the pass aisle west to the retry point (RETRY: the kitchen run's first stride, after the lessons)
  const AN = L.aisleN, TZ = L.tableZ, AP = L.aisleP, X_T0 = 28, X_RET = -60, XN = -79;      // (XN: the west floor leg - east of the wet-floor sign and the mop man's corner, west of the table's end)
  const PTU = new Path([{ x: X_T0, z: AP }, { x: X_RET, z: AP }]);
  // A: from the retry point round the counter's end, up the west floor, into the NORTH aisle, then crate -> stool -> table top,
  //    and east along the middle of the table (its edges are dressed: the runway is the middle strip)
  const X_SHOCK = -30, SH_DUR = 1.0, X_HUNT = X_SHOCK + SPEED * SH_DUR;
  const K1S = 43, BROOM = { foot: -5.6, along: 0, lean: -0.21, h: 0.95 };      // (the broom: on the straight up the west floor, past the cleaner's corner it belongs to - v75: 43, a full 1.3 s before the wine and the only thing before it: over it, THEN round the flasks)
  const PA = new Path([{ x: X_RET, z: AP }, { x: XN, z: AP, r: 14 }, { x: XN, z: AN, r: 9 }, { x: -58, z: AN, r: 5 }, { x: -40, z: TZ, r: 5 }, { x: X_SHOCK, z: TZ }]);
  const sC0 = PA.nearest(-58, AN), sCrate = sC0 + 4, sStool = sC0 + 10, sTable = sC0 + 15.5;
  const plats = [
    { s0: 0, s1: sC0 + 1.2, y: 0 },
    { s0: sCrate - 1.2, s1: sCrate + 1.0, y: 4.4 },           // the crate
    { s0: sStool - 0.8, s1: sStool + 0.6, y: 8.5 },           // the stool
    { s0: sTable, s1: PA.length + 10, y: T },                 // the table
  ];
  PA.yFn = hopProfile(plats, 1.5); PA.lockFrom = plats[0].s1 - 3; PA.lockTo = PA.length + 10;      // (centred from the climb to the shock: the table's west end is dressed right up to the lanes)
  // B: the hunt, east along the table top to the bowl at the far end
  const PB = new Path([{ x: X_HUNT, z: TZ }, { x: 64, z: TZ }], () => T);
  const X_BOWL = 53, END_B = X_BOWL - X_HUNT;
  // C: flung off the north edge onto the tiles; on round the east end of the table and south, towards the service door ...
  //    (PART 2a) where the trolleys come in: turned back west along the pasta counter (the aisle between it and the pass), round
  //    its west end, east down the south aisle, and south out through the door into the back corridor
  const LAND = V(56, 0, -58);
  const PC = new Path([{ x: LAND.x + 1, z: LAND.z }, { x: 70, z: -52, r: 6 }, { x: 67, z: L.aisleP, r: 9 }, { x: -73, z: L.aisleP, r: 12 }, { x: -73, z: L.aisleS, r: 12 }, { x: 60, z: L.aisleS, r: 9 }, { x: L.corrX, z: 90 }]);      // (he lands already turned away from the table, round its end)
  const END_C = PC.nearest(L.corrX, 38);

  // ================================================================== set pieces belonging to the route
  let climbCrate = null, k1Crates = null;
  {
    const b = new FacetBuilder(), f = {};
    // (the crate he climbs is a mesh of its own: the lap of the kitchen comes back down this aisle, and it is not standing in it then - lap.js)
    PA.at(sCrate, f); { const cb = new FacetBuilder(); PR.crate(cb, f.x, 0, f.z, { w: 6.2, h: 4.4, d: 6.6, ry: 0.15, open: false }); climbCrate = cb.mesh(VFACET); scene.add(climbCrate); }
    PA.at(sStool, f); { const sb = new FacetBuilder(); PR.stool(sb, f.x, 0, f.z, { h: 8.5, r: 2.5, ry: 0.4 }); const sm = sb.mesh(VFACET); sm.castShadow = true; sm.receiveShadow = true; climbCrate.add(sm); }      // (... and the stool with it)
    // the delivery in the north-west corner (the poster): the crate he sits on
    PR.crate(b, -101.2, 0, -63.4, { w: 7, h: 4.5, d: 7, ry: 0.25, open: false });
    PR.cheeseWheel(b, -103.2, 4.5, -65.2, { r: 1.7, h: 1.2 }); PR.cheeseWheel(b, -103.1, 5.7, -65.1, { r: 1.45, h: 1.0, cut: true });
    // K1: the two crates at the aisle's north edge the broom stands propped against (its handle rests on the top crate's edge)
    // (their near faces at -7.4 across the run: the handle, leaning back at 0.21 rad, rests on the top crate's edge, 8.4 up)
    // (a mesh of their own: the lap's lens swings wide round this bend, right over where they stand - lap.js takes them out of its way)
    PA.at(K1S, f); { const kb = new FacetBuilder(), at = (lat, al, y, o) => PR.crate(kb, f.x + f.rx * lat + f.fx * al, y, f.z + f.rz * lat + f.fz * al, o); at(-10.6, 0, 0, { w: 6.4, h: 4.4, d: 6.0, ry: f.heading + 0.04, open: false }); at(-10.3, 0.3, 4.4, { w: 5.8, h: 4.0, d: 5.6, ry: f.heading - 0.05 }); k1Crates = kb.mesh(VFACET); scene.add(k1Crates); }
    scene.add(b.mesh(VFACET));
  }
  // THE PASS AISLE IS A WORKING PASSAGE (v75 - the owner: what is there before the table must belong to the place, "not as if put
  // there for the game"). Bare tiles from counter to counter made the three lessons look laid out on a track. What a kitchen keeps
  // at the foot of its counters, between them: the pasta counter's flour, the empties and the oil under the pass, the potatoes.
  // All of it hugs the counters' feet (never nearer the lanes than half a tile) and stands between the lessons' spots, not beside them.
  // (each a mesh of its own: the later runs down this aisle - the traffic - are dressed their own way; these go once out of sight)
  const aisleDress = [];
  {
    const ZN = L.B.z1 + 0.6, ZS = L.pass.z0 - 0.4, add = (x, z, fn) => { const m = mesh(fn); m.castShadow = false; m.userData.at = [x, z]; m.name = 'aisleDress'; scene.add(m); aisleDress.push(m); };
    // (low and tight to the counters - at least a tile's third clear of the lanes: the lens passes right beside them, and nothing here
    // may read as one more thing in the way)
    add(14, ZN, (b) => {      // the pasta counter's flour: two small sacks stood tight against it, the scoop's dusting on the tiles
      PR.sack(b, 15.4, 0, ZN + 1.0, { s: 0.62, ry: 0.1, color: 0xd2c29c }); PR.sack(b, 12.6, 0, ZN + 1.05, { s: 0.56, ry: -0.25, color: 0xc9b083 });
      K.dusting(b, 13.9, ZN + 1.9, 2.2, 0.6, 0.1, 3);
    });
    add(-12, ZS, (b) => {      // under the pass: the empties waiting to go back, the oil
      K.crate(b, -10.4, 0, ZS - 1.1, { w: 5.6, h: 3.0, d: 2.0, ry: 0.02, open: false }); K.crate(b, -10.1, 3.0, ZS - 1.12, { w: 5.3, h: 2.8, d: 1.9, ry: -0.04, open: true });
      K.tin(b, -15.0, 0, ZS - 0.95, 0.1); K.tin(b, -16.9, 0, ZS - 1.0, -0.2, 0x8a2a20);
    });
    add(-38, ZN, (b) => {      // the potatoes: their low crate against the counter
      K.crate(b, -37.0, 0, ZN + 1.05, { w: 4.8, h: 2.2, d: 2.0, ry: -0.02, open: true });
      for (let i = 0; i < 6; i++) K.potato(b, -38.4 + (i % 3) * 1.4, 1.4 + (i > 2 ? 0.5 : 0), ZN + 0.8 + (i % 2) * 0.5, 1.0, i + 4);
      K.potato(b, -40.6, 0, ZN + 0.9, 1.1, 1);
    });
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
  bowl.rotation.order = 'YXZ'; bowl.position.copy(BOWL0); scene.add(blind(bowl, 'cake escape'));
  // the vegetables that rain out of it (a handful of loose ones, on the same clock)
  const VEG = []; for (let i = 0; i < 9; i++) { const m = mesh((b) => (i % 3 === 1 ? PR.pepper(b, 0, 0, 0, 1.7, i % 2 ? C.pepperG : C.pepperR) : PR.tomato(b, 0, 0, 0, 1.5))); m.visible = false; scene.add(m); VEG.push({ m, a: i * 2.1, r: 0.6 + (i % 4) * 0.5, up: 3 + (i % 3) * 1.6 }); }

  // ================================================================== cast
  const chef = new Chef(game); chef.mode = 'cine';
  const CHEF0 = V(14, 0, -29.6), CHEF_YAW = 0;      // his station: in the south aisle, back to the table, barking at the pasta counter
  const crowd = buildCrowd(game);
  const dist2 = (w, x, z) => (w.h.root.position.x - x) ** 2 + (w.h.root.position.z - z) ** 2;
  const nearestWorker = (x, z) => crowd.workers.reduce((a, w) => (dist2(w, x, z) < dist2(a, x, z) ? w : a));
  const answer = [nearestWorker(27, -55.3), nearestWorker(-12, -55.3), nearestWorker(17.2, -64.5), nearestWorker(-19.4, -64.5)], dishW = nearestWorker(74.2, -24);      // the cooks who may answer him
  const porter = crowd.workers.find((w) => w.role === 'porter');      // (the man who stirs the big cauldron)
  const mopW = nearestWorker(-92, -19); if (mopW) { mopW.away = false; mopW.h._owner = { get active() { return !mopW.away; } }; }
  game.climbDbg = { PA, sC0, sCrate, sStool, sTable, plats, mopW };      // (the tools' handle on the climb)
  const pastryW = answer[0]; pastryW.off = false; pastryW.h._owner = { get active() { return !pastryW.off; } };      // (the pastry cook: off in the runs where a cook at the table needs her spot)

  const MOP_LINE = ['AIUTO!'], PORTER_LINE = ['MADONNA!'];      // (the first two to see him: each his own cry - the chef's is the one that names him)
  const quietCrowd = (on) => { for (const w of crowd.workers) { w.alarm0 ??= w.alarm; w.alarm = on ? 0 : 34; } };
  const chefSay = (g, ln, life = 1.1, size = 0.8) => { const hp = chef.headPos(_v); g.say(ln, hp.x, hp.y + 4, hp.z, { life, size, kind: 'shout', lead: true }); g.audio?.voice('chef', ln, 0.9); };

  // ================================================================== 1. THE OPENING: HE FINDS THE CHEESE (round 4, the owner)
  // "Before the demonstration, like a cinematic scene: he runs, finds the cheese lying there as if it really fell somewhere, takes
  // it, looks ahead at the restaurant - he is planning his escape - a moment, and then he runs, and the demonstration starts."
  // Where: the east end of the pass aisle, just short of the tutorial's start. Somebody was cutting cheese on a board at the pass's
  // edge (the wheel cut open, the knife put down, crumbs) and a wedge went over the edge: it lies on the tiles at the pass's foot.
  // He comes in the way he will run (west), so the find, the take, the look and the start all face the same way.
  //   1 THE FIND  portrait-tall, across the aisle: the board at the top of the frame, the tiles at the bottom. He runs in from the
  //               east, brakes, finds it: nose down, sniffing
  //   2 THE TAKE  low and close at his side: the last sniffs, the bite, back on his haunches with it in his teeth
  //   3 THE LOOK  his face: the eyes go up the aisle and narrow, the ears come forward
  //   4 THE WAY   the reverse, low over his shoulder: the long aisle west, the things lying about in it, the sunlit windows
  //   5 GO        down on all fours and away (an S out from the pass's foot into the middle lane, speeding up evenly) while the
  //               lens rises into the play frame behind him: the tutorial picks up on that frame, at full speed
  // Tapped away (after 1 s, game.js): onExit gives him the cheese and the tutorial starts on the play frame. Never on a retry.
  const OPX = { stop: V(36.55, 0, 11.5), yaw: -Math.PI / 2, arrive: 1.45, run: 6.6, wedge: V(34.85, 0, 11.65), wedgeRot: [0.18, 2.5, 1.62], take: 2.3, bite: 2.75, look: 3.55, way: 4.75, go: 5.95 };
  // GO: a cubic from where he sat to the tutorial's first stride (PTU at 0, heading west), speeding up evenly to SPEED
  const GO = (() => {
    const P = [[OPX.stop.x, OPX.stop.z], [33.6, OPX.stop.z], [31.6, AP], [X_T0, AP]], n = 64, pts = [], len = [0];
    const at = (u) => { const v = 1 - u; return [0, 1].map((k) => v * v * v * P[0][k] + 3 * v * v * u * P[1][k] + 3 * v * u * u * P[2][k] + u * u * u * P[3][k]); };
    for (let i = 0; i <= n; i++) { pts.push(at(i / n)); if (i) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); }
    const total = len[n];
    const pos = (d, o) => { d = clamp(d, 0, total); let i = 1; while (i < n && len[i] < d) i++; const u = (d - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]); o.x = lerp(pts[i - 1][0], pts[i][0], u); o.z = lerp(pts[i - 1][1], pts[i][1], u); o.heading = Math.atan2(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return o; };
    return { total, pos, dur: (2 * total) / SPEED };
  })();
  const OP_DUR = OPX.go + GO.dur;      // (~7.2 s)
  // the board at the pass's edge: a wheel cut open, the knife put down beside it, crumbs on the board and on the tiles below
  {
    const bx = 37.3, bz = L.pass.z0 + 0.95, top = L.pass.top;      // (pushed out over the edge: from the floor its lip, the wheel and the knife's handle show)
    const opBoard = mesh((b) => {
      PR.cuttingBoard(b, bx, top, bz, { w: 5.6, d: 3.6, ry: 0.16 });
      b.push([bx + 0.8, top + 0.32, bz + 0.3], [0, 2.2, 0]); PR.cheeseWheel(b, 0, 0, 0, { r: 1.75, h: 1.25, cut: true }); b.pop();
      b.push([bx - 1.5, top + 0.36, bz - 0.55], [0, -1.35, 0]); b.push([0, 0, 0], [-Math.PI / 2, 0, 0]); PR.knife(b, { len: 3.1, handle: 1.5 }); b.pop(); b.pop();
      for (const [x, z, r] of [[bx - 1.9, bz - 1.25, 0.4], [bx + 0.2, bz - 1.35, 2.1]]) { b.push([x, top + 0.32, z], [0, r, 0], 0.8); PR.cheeseCrumb(b); b.pop(); }      // (the bits the knife made)
      for (const [x, z, r] of [[36.2, 13.0, 0.09], [35.6, 12.6, 0.07], [36.8, 12.7, 0.06], [35.3, 12.2, 0.06]]) b.put('cheesebit', { pos: [x, 0, z], rot: [0, x * 7 + z, 0], scale: r * 1.7, k: 0.62 });      // (and what broke off it on the tiles, below the edge)
    }); opBoard.name = 'opBoard'; scene.add(opBoard);
  }
  // the wedge on the tiles: the very cheese he carries (the same model), lying on its side where it came to rest
  const wedge = new THREE.Group(); scene.add(wedge); wedge.visible = false;
  { const src = mouse.cheese.children[0], m = new THREE.Mesh(src.geometry, src.material); m.castShadow = true; src.geometry.computeBoundingBox(); src.geometry.boundingBox.getCenter(m.position).negate(); wedge.add(m); }
  let wedgeSet = false;
  const placeWedge = () => {
    if (!wedgeSet) {      // (its size: the cheese in his teeth, as the rig scales it; then it is set down on the tiles)
      wedgeSet = true; mouse.root.updateMatrixWorld(true); mouse.cheese.children[0].getWorldScale(_w); wedge.scale.setScalar((_w.x + _w.y + _w.z) / 3);
      wedge.position.copy(OPX.wedge); wedge.rotation.set(...OPX.wedgeRot); wedge.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(wedge, true); wedge.position.y -= bb.min.y;
    }
    wedge.visible = true;
  };
  const opB = {}, opF = {}, opG = {}, opW = { px: 0, py: 0, pz: 0, tx: 0, ty: 0, tz: 0 };
  const OPW = { a: [4.6, 3.4, -1.5], b: [4.0, 3.2, -1.3], t: [12, 2.0, 13.0, 13.2], fov: 40 };      // (the WAY shot's lens, behind his head: from (stop + a) to (stop + b), his ears low left, aimed down the aisle)
  game.opDbg = { wedge, OPX, GO, OPW };      // (the tools' handle on the opening)
  // the rat's acting, on top of the state's pose (tt = the clip's clock)
  const OPA = { tt: 0 };
  const opAct = (p) => {
    const tt = OPA.tt, X = OPX;
    if (tt < X.bite) {
      // nose down at it: three bursts of sniffing, the head turning a little between them; the mouth opens just before the bite
      const b = bump(tt, X.arrive + 0.15, X.arrive + 0.45, 0.06) + bump(tt, X.arrive + 0.62, X.arrive + 0.86, 0.06) + bump(tt, X.arrive + 1.0, X.bite - 0.12, 0.06);
      p.headP += 0.045 * Math.sin(tt * 26) * b; p.headY += 0.16 * Math.sin((tt - X.arrive) * 3.4) * smooth((tt - X.arrive) / 0.3) * (1 - b * 0.6);
      p.earB -= 0.15 * b; p.mouth = 0.55 * bump(tt, X.bite - 0.2, X.bite + 0.05, 0.08, 0.04); p.eye = 1.15; p.lookY = -0.25;
    } else if (tt < X.go) {
      // sitting up, the prize in his teeth ... the eyes go up the aisle, then the head; they narrow. A nod: decided. He gathers himself
      const sit = smooth((tt - X.bite) / 0.4), lk = smooth((tt - X.look - 0.05) / 0.35), scan = smooth((tt - X.look - 0.45) / 0.6), nod = bump(tt, X.go - 0.55, X.go - 0.4, 0.08, 0.12), gather = smooth((tt - X.go + 0.28) / 0.28);
      p.headR *= 1 - 0.8 * lk;
      p.lookY = lerp(0.1, 0.22, lk); p.lookX = lerp(0, 0.55, lk) * (1 - scan) - 0.06 * scan; p.headY += (0.32 * (1 - scan) - 0.04 * scan) * lk; p.headP -= 0.08 * lk;
      p.squint = 0.38 * scan; p.brow = lerp(-0.2, -0.45, scan); p.earB = lerp(p.earB, -0.32, lk); p.earS = 0.1 * lk; p.eye = lerp(1.2, 1.05, scan);
      p.headP += 0.14 * nod;
      p.hipY -= 0.07 * gather; p.lean += 0.18 * gather; p.pelvis -= 0.1 * gather; p.squash *= 1 - 0.06 * gather; p.tailUp += 0.2 * gather;
      p.tailUp += 0.06 * sit;
    }
  };
  const opening = new CineClip(game, {
    name: 'opening', dur: OP_DUR, bars: false, dof: 0.4, skippable: true,
    onEnter(g) {
      g.ui.showHud(false); g.quiet = true; quietCrowd(true); mouse.cheeseVisible = false; mouse.override = opAct; mouse.lookBack = 0; OPA.tt = 0; this.shot = 0; this.ev = {}; this.closeup = false; dir.held(0.35);
      chef.mode = 'cine'; chef.script = null; chef.show(null); bowl.position.copy(BOWL0); bowl.rotation.set(0, 0, 0);
      PTU.at(0, opF); playFrame(opF, opB, CAM); chaos.reset();
      for (const h of KH) h.reset(-999, g);
      placeLessons();      // (the things lie about from the first picture of the kitchen: never switched on in front of him)
      placeWedge();
    },
    onUpdate(g, c, t, dt) {
      const X = OPX, mp = mouse.root.position, ev = this.ev, once = (k, at) => (t >= at && !ev[k] ? (ev[k] = true) : false);
      OPA.tt = t; g.groundY = 0; mp.y = 0;
      // ---- the rat
      if (t < X.arrive) {      // running in, braking to a stop with his nose at the wedge
        const u = t / X.arrive, v = (2 * X.run * (1 - u)) / X.arrive;
        mp.set(X.stop.x + X.run * (1 - u) ** 2, 0, X.stop.z); mouse.root.rotation.set(0, X.yaw, 0);
        if (t < X.arrive - 0.12) { mouse.setState('run', 0.1); g.mparams.runRate = 12 + 19 * clamp(v / SPEED); g.mparams.intensity = 0.5 + 0.5 * clamp(v / SPEED); }
        else { mouse.setState('reach', 0.2); g.mparams.k = 0; }
      } else if (t < X.bite) {
        mp.copy(X.stop); mouse.root.rotation.set(0, X.yaw, 0); mouse.setState('reach', 0.2); g.mparams.k = ease.inOutCubic((t - X.arrive + 0.1) / 0.55) * (1 - 0.15 * bump(t, X.arrive + 0.5, X.arrive + 0.9, 0.12));
      } else if (t < X.go) {
        mp.copy(X.stop); mouse.root.rotation.set(0, X.yaw, 0); mouse.setState('grab', 0.22);
      } else {      // away: evenly faster along the S, full speed on the tutorial's first stride
        const tau = t - X.go, d = 0.5 * (SPEED / GO.dur) * tau * tau, v = (SPEED * tau) / GO.dur;
        GO.pos(d, opG); mp.set(opG.x, 0, opG.z); mouse.root.rotation.set(0, opG.heading, 0);
        mouse.setState('run', 0.12); g.mparams.runRate = 16 + 15 * clamp(v / SPEED); g.mparams.intensity = 0.65 + 0.35 * clamp(v / SPEED);
      }
      g.mparams.lateral = 0;
      // ---- what happens
      if (once('feet', 0.02)) g.audio?.sfx('scurry', 0.7);
      if (once('order', 0.45)) { const hp = chef.headPos(_v); g.audio?.voice('chef', R.order, 0.9, hp.clone()); }      // (off, far down the kitchen: the service going on around him)
      if (once('answer', 1.2)) { const w = answer.find((w) => w.h.root.visible); if (w) g.audio?.voice('cook', 'SI CHEF', 0.8, w.h.headPos(_v).clone()); }
      if (once('find', X.arrive - 0.05)) { g.audio?.sfx('squeak', 0.45); mouse.bump(0.5); }
      if (once('bite', X.bite)) { wedge.visible = false; mouse.cheeseVisible = true; g.audio?.sfx('cheese', 3); mouse.bump(0.8); }
      if (once('go', X.go)) { g.audio?.sfx('scurry', 1); g.fx.dust(X.stop.x, 0, X.stop.z, 3, 1.2, 0.35); }
      // ---- the shots
      const shot = t < X.take ? 1 : t < X.look ? 2 : t < X.way ? 3 : t < X.go ? 4 : 5;
      if (shot !== this.shot) { if (this.shot) dir.cut(); this.shot = shot; }
      this.closeup = shot >= 2 && shot <= 4; this.dof = shot === 1 ? 0.45 : shot === 5 ? 0.35 : 1;
      const k = (a, b) => ease.inOutQuad((t - a) / (b - a)), sx = X.stop.x, sz = X.stop.z;
      if (shot === 1) {
        // (a cook's eye, looking down along the pass: the board with the cut wheel on its edge at the top of the frame, the wedge on the tiles
        // below it, and him running in, small, under all of it ... then the lens comes down to the floor with him)
        const u = k(0.45, X.take);
        dir.held(0.35); dir.free(lerp(26.8, sx - 6.3, u), lerp(16.5, 2.6, u), lerp(6.8, sz - 3.4, u), lerp(36.8, sx - 0.5, u), lerp(8.3, 1.6, u), lerp(12.1, sz - 0.2, u), lerp(34, 33, u), 0, 90);
        g.focusAt(mp.x, 1, mp.z);
      } else if (shot === 2) {
        const u = k(X.take, X.look);
        const up = smooth((t - X.bite + 0.12) / 0.5);      // (as he sits back the lens goes with him: he stands in the middle of the upright picture, not on its edge)
        dir.held(0.25); dir.free(lerp(sx - 3.1, sx - 2.8, u) + 1.0 * up, lerp(1.7, 1.6, u), lerp(sz - 5.2, sz - 4.9, u) - 0.3 * up, lerp(sx - 1.3, sx - 0.25, up), lerp(0.85, 1.75, up), sz + 0.1, 34, 0, 90);
        g.focusAt(lerp(sx - 1.2, sx - 0.5, up), 1.2, sz + 0.1);
      } else if (shot === 3) {
        const u = k(X.look, X.way);
        dir.held(0.2); dir.free(lerp(sx - 4.9, sx - 4.4, u), lerp(2.5, 2.4, u), lerp(sz - 2.7, sz - 2.35, u), sx - 1.05, 2.1, sz, 30, 0, 90);
        g.focusAt(sx - 1.05, 2.1, sz);
      } else if (shot === 4) {
        const u = k(X.way, X.go);
        const W = OPW; opW.px = lerp(sx + W.a[0], sx + W.b[0], u); opW.py = lerp(W.a[1], W.b[1], u); opW.pz = lerp(sz + W.a[2], sz + W.b[2], u); opW.tx = W.t[0]; opW.ty = W.t[1]; opW.tz = lerp(W.t[2], W.t[3], u);      // (over his left shoulder, a little above him)
        dir.held(0.3); dir.free(opW.px, opW.py, opW.pz, opW.tx, opW.ty, opW.tz, W.fov, 0, 90);
        g.focusAt(lerp(sx, 20, smooth((t - X.way - 0.3) / 0.6)), 2.5, lerp(sz, 8, smooth((t - X.way - 0.3) / 0.6)));
      } else {
        const u = ease.inOutCubic((t - X.go) / GO.dur);
        dir.held(0.5); freeLerp(opW, opB, u, lerp(OPW.fov, CAM.fovH, u), lerp(90, CAM.vmax, u));
        g.focusAt(mp.x, 1, mp.z);
      }
    },
    onExit(g) {
      wedge.visible = false; mouse.cheeseVisible = true; mouse.override = null; this.closeup = false; g.mparams.intensity = 1;
      mouse.root.position.set(opF.x, 0, opF.z); mouse.root.rotation.set(0, opF.heading, 0);
    },
  });
  clips.push(opening);

  // ================================================================== 1b. THE TUTORIAL (round 3: the pass aisle, at full speed)
  // Nobody has noticed him yet and nobody is in his way. Things lie about the pass aisle the way a kitchen leaves them, one for each
  // move (Lesson above: which thing, its exact spot, its angle and its side roll per run, and the order of the three). A small hand
  // on the screen (ui.js finger) performs each swipe on the game's own clock - its stroke ends at the moment to swipe - the first
  // time that move is needed, and goes as soon as he has done it; never on a retry. A miss is no fail: a soft stumble. Then the
  // kitchen run takes over at RETRY (its first stride): ~2 s of calm floor before the broom.
  const TL = PTU.length, MOVE = { step: 'lane', jump: 'up', slide: 'down' };
  const HAND = { show: 1.3, swipe: 0.45 }, LIFT = { h: 17, look: -0.4, ahead: 0.55, k: (d) => smooth(d / 10) };      // (v72: higher, from further off, and looking DOWN at him - not off over his head: the load passes under the picture, he stays in it)      // (tti: the hand comes down on the glass / its stroke ends - the moment to swipe)
  const lessons = [0, 1, 2].map(() => new Lesson(game, PTU));
  const LS = { pick: null, shown: null, fromTut: false };
  game.movesDone = game.movesDone || { lane: false, up: false, down: false };      // (for this visit: once he has done a move, its hand is never shown again)
  game.player.on((type) => { if (type === 'lane') game.movesDone.lane = true; else if (type === 'jump') game.movesDone.up = true; else if (type === 'slide') game.movesDone.down = true; });
  game.taught = true;      // (no "swipe to dodge" caption in this film: the hand teaches)
  /** the hand for the threat tti s ahead that asks for dir (null: none) */
  const hand = (g, want, tti = 0) => {
    if (!want) { if (LS.shown) { LS.shown = null; g.ui.fingerOff?.(); } return; }
    LS.shown = want; g.ui.finger?.(want, (HAND.show - tti) / (HAND.show - HAND.swipe), clamp((tti + 0.1) / 0.2));
  };
  /** this run's things, where they lie (rolled in reroll, from their own dice) */
  const placeLessons = () => { for (let i = 0; i < 3; i++) lessons[i].set(LS.pick?.[i] || null); };
  const rollLessons = (g) => {
    const r = sideRng(g, 11), order = r() < 0.5 ? ['step', 'jump', 'slide'] : ['jump', 'step', 'slide'];      // (the trolley always last: the lens passes over its load ~1 s after him - no hand may be up then)
    LS.pick = order.map((what, i) => {
      const prop = r.pick(LESSON_KIND[what]), s = 26 * (i + 1) + r.range(-2, 2), flip = r() < 0.5;
      if (what === 'step') return { what, prop, s, off: 0, yaw: r.range(-0.06, 0.06), flip };      // (v75 the delivery: from one counter's foot out over the middle lane - which counter: flip)
      if (what === 'jump') return { what, prop, s, off: r.range(-0.8, 0.8), yaw: r.range(-0.14, 0.14), flip };      // (still past both outer lanes)
      return { what, prop, load: r.int(0, 2), s, off: r.sign() * r.range(0.5, 1.2), yaw: r.sign() * r.range(0.07, 0.22), flip };      // (never square in the middle: pushed to one side and askew; its legs outside the lanes, one end by a counter)
    });
    for (const tk of (g.app.params?.get('tut') || '').split(',').filter(Boolean)) {      // (debug: ?tut=step:heapDry,jump:sack,load:2,flip:1 - this run's things, for the tools)
      const [k, v] = tk.split(':'); for (const o of LS.pick) { if (k === o.what) o.prop = v; else if (k === 'load' && o.what === 'slide') o.load = +v; else if (k === 'flip' && o.what === 'step') o.flip = v === '1'; }
    }
    g.tutPick = LS.pick.map((o) => `${o.what}:${o.prop}${o.load ?? ''}@${o.s.toFixed(1)} off=${o.off.toFixed(2)} yaw=${o.yaw.toFixed(2)}${o.flip ? ' flip' : ''}`).join(' | ');
  };
  const tutorial = new RunClip(game, {
    name: 'tutorial', path: PTU, speed: SPEED,
    camKeys: [{ s: 0, ...CAM }, { s: TL, ...CAM }],
    onEnter(g, c) {
      g.quiet = true; g.dofScale = 1; mouse.cheeseVisible = true; mouse.lookBack = 0; quietCrowd(true); hand(g, null);
      dir.blend(opening.t < OP_DUR - 0.05 ? 0.01 : 0.35);      // (the opening tapped away: a cut straight to the play frame)
      placeLessons();
      chef.mode = 'cine'; chef.script = null; chef.ik = null; chef.show(null); bowl.position.copy(BOWL0); bowl.rotation.set(0, 0, 0); bowl.visible = true; thrown.t = -1;
    },
    onUpdate(g, c) {
      LS.fromTut = true;      // (the kitchen run that follows keeps the lens up over the trolley; a restart clears this. NB: a run clip's onExit is never called)
      mouse.ghost = g.state === 'play' && Math.abs(c.s - lessons[2].sHit) < 6.5 ? 1 : 0;      // (under the cart's solid shelves he shows through them, as in the lap)
      // the hand: before the next thing ahead, only if he has not done that move yet (to step aside: away from the way the thing leans)
      let want = null, tt = 0;
      for (const Ls of lessons) {
        if (Ls.off || Ls.passed) continue; const tti = (Ls.sHit - c.s) / SPEED; if (tti > HAND.show || tti < -0.1) continue;
        if (!g.movesDone[MOVE[Ls.what]] && (Ls.what !== 'step' || Ls.lanes.includes(g.player.lane))) { want = Ls.what === 'step' ? (Ls.o.flip ? 'left' : 'right') : MOVE[Ls.what]; tt = tti; }
        break;
      }
      hand(g, want, tt);
    },
    // (the trolley - always the last thing - is the one tall thing: as the lens comes up to it, behind him, it rises and looks down at
    // him, so its load passes low in the picture and covers him only while he is under it; the kitchen run's first keys bring it down again)
    onCam(g, c, cam) { const k = LIFT.k(c.s - (lessons[2].sHit - 11)), u = (c.s - lessons[1].sHit - 20) / 11; cam.lift = Math.max(k, 0.5 * Math.max(0, 1 - u * u)); cam.height += LIFT.h * k; cam.lookY += LIFT.look * k; cam.ahead *= 1 - LIFT.ahead * k; },
  });
  tutorial.hazards.push(...lessons);
  clips.push(tutorial);

  // ================================================================== 2. THE RUN AND THE CLIMB
  const runA = new RunClip(game, {
    name: 'kitchen', path: PA, speed: SPEED,
    retryFloor: 26,      // (a hit is never picked up before he is round the bend and on the west floor: cut to any earlier, the lens - straight behind him - stands inside the counter)
    camKeys: [
      { s: 0, ...CAM },
      { s: 4, ...CAM, side: 4.5, follow: 0.4 }, { s: 25, ...CAM, side: 4.5, follow: 0.4 },      // (round the counter's end the lens keeps to the inside of the turn: swinging wide it would run into the pass)
      { s: 36, ...CAM },
      { s: sC0 - 6, ...CAM },
      { s: sC0 + 2, ...CAM, height: 13, lookY: 9 },           // the climb: up with him and above, so crate, stool and table top read as steps (and the crate never fills the lens)
      { s: sTable + 2, ...WIDE, side: 2 },      // (eased to the south side while he turns along the table: the pots on its north edge stay out of the lens)
      { s: sTable + 12, ...WIDE },
    ],
    onEnter(g, c) {
      g.quiet = true; g.dofScale = 1; mouse.cheeseVisible = true; mouse.lookBack = 0; quietCrowd(true); dir.blend(0.01); hand(g, null);      // (straight on from the tutorial)
      chef.mode = 'cine'; chef.script = null; chef.ik = null; chef.show(null); chef.h.root.position.copy(CHEF0); chef.h.root.rotation.set(0, CHEF_YAW, 0);
      bowl.position.copy(BOWL0); bowl.rotation.set(0, 0, 0); bowl.visible = true; thrown.t = -1; chaos.reset();
      CL.reset(); mouse.override = climbPose;      // (the climb: nothing given yet; his crouch at the edge is a layer over the run)
    },
    // (straight on from the tutorial, the lens is still up over its trolley: down again by the turn. Not on a retry - nothing there)
    onCam(g, c, cam) {
      if (LS.fromTut) { const k = 1 - smooth((c.s - (g.app.camera.aspect > 1 ? 4.5 : 12)) / 9); cam.lift = k; cam.height += LIFT.h * k; cam.lookY += LIFT.look * k; cam.ahead *= 1 - LIFT.ahead * k; }
      // (the climb: while he waits on a step the lens swings round to his right, low, so the step, the next one and the man coming
      // up behind him are all in the picture; it comes back as he lands on the table)
      const K = smooth(CL.lensK); if (K > 0.001) { const L = CL.LENS; cam.yaw += L.yaw * K; cam.dist = lerp(cam.dist, L.dist, K); cam.height = lerp(cam.height, L.height, K); cam.lookY = lerp(cam.lookY, L.lookY, K); cam.ahead = lerp(cam.ahead, L.ahead, K); cam.follow = lerp(cam.follow, 0, K); }
    },
    onUpdate(g, c, dt) {
      // (the swung lens aims between him and the man behind him: both whole in the picture, the man's raised mop too)
      const K = smooth(CL.lensK); if (K > 0.001) { const k0 = CL.hold >= 0 ? CL.hold : CL.given[0] ? 1 : 0, sp = manSpot(k0, _v), f = c.frame, u = CL.LENS.toMan * K; dir.wantTgt.x += (sp.x - f.x) * u; dir.wantTgt.z += (sp.z - f.z) * u; }
      // THE CLIMB: the hand on every run (a retry too), from just before he lands on the step below until he has swiped - it
      // performs the swipe, and goes on performing it while he waits. (lastHint: the test bots' answer)
      const k = CL.step();
      if (k >= 0 && c.s >= CL.hintAt[k] && CL.isOpen(k, c.s) && c.s < CL.zone[1]) {
        // (v75 - the owner: nothing explains a move outside the tutorial. The hand is here only as a rescue: once the mop has caught
        // him on a step in this visit - a player who did not find the swipe up by himself is shown it, and not left stuck)
        c.lastHint = ['up']; CL.handT += dt; if (CL.HZ.failCount > 0) { LS.shown = 'up'; g.ui.finger?.('up', (CL.handT % CL.HAND.loop) / CL.HAND.stroke, 1); } return;
      }
      CL.handT = 0;
      // (the broom is the first thing that asks for a jump for real: if he never jumped in the tutorial, the hand shows him - the first time only)
      const tti = (broom.sHit - c.s) / SPEED;
      void tti; hand(g, null);      // (v75: no hand outside the tutorial - it had the broom's jump if he never jumped there)
    },
  });
  const line = (clip, s0, s1, lane, step = 2.6) => { for (let s = s0; s <= s1; s += step) pk.add(clip, s, lane); };
  clips.push(runA);
  // ---- THE KITCHEN (after the lessons). Before the table nobody is against him and nobody is in his way: the one thing is a
  // broom, propped against two crates at the west floor's edge, that slips and slaps down flat right across his way (its cause in
  // the picture: it rocks, it goes): over it. (round 3: the waiter who wheeled a banquet trolley across the north aisle and stopped
  // dead in the middle is gone - a person before the table, "fixed in the middle as if for the game". The parked food trolley of
  // the tutorial teaches the slide.)
  // (and, for the keen, a swipe up as he bounds from the stool to the table takes the crumbs hanging over the hop)
  const broom = new Topple(game, PA, K1S, BROOM);      // (propped against the crates behind it)
  // THE WEST FLOOR IS NOT BARE (v65 - the owner: on with the lap's way of doing things, and nothing set out for the rat: "as if
  // thrown or put down at random, like a real restaurant"). What stands here stood here before he came, and each has its reason:
  //   THE CLEANER'S PAIL, left on the patch he was mopping, by his own yellow sign - the left lane: round it. (His linen basket
  //   and two floor cloths lie beside it, clear of the way.)
  //   THE CELLAR'S WINE, past the broom: the lap's own three demijohns (lap.js - there from the film's first picture now, so the
  //   lap finds them where the first run left them): the middle and the right lane - the left one goes by.
  // (v75: the pail is not in the way any more - see below.) From the bend: over the broom, then past the wine on its left - one
  // thing at a time, and the crumbs draw the line (game.trail). A hit is a hit: a heart, and back to before it.
  // (where: by the sign, south of the patch the porter's mop sweeps when he is back at it in the lap - crowd.js: its head goes from
  // (-84, -27) to (-80, -17.5) - and his basket on the sign's far side, not between him and his mop)
  const PAIL = { s: PA.nearest(XN, -12.5) };
  // (v75 - the owner: nothing "placed where it doesn't really get in the way", and never "several together". The pail stood in the
  // left lane only - the rat comes off the bend in the middle, and the wine sends him left anyway - 0.9 s before the broom and 1.9 s
  // before the wine: three things in one picture. It is the cleaner's corner's now, by his sign, off the way: the west floor asks
  // ONE thing before the wine - the broom, a good 1.3 s ahead of it.)
  { // (the pail by his sign, out of the way: the basket for the whites by the wall side of his sign, a cloth wrung out and dropped, another by the basket)
    const f = PA.at(PAIL.s, {}), m = mesh((b) => {
      const at = (al, lat, ry, fn) => { b.push([f.x + f.rx * lat + f.fx * al, 0, f.z + f.rz * lat + f.fz * al], [0, f.heading + ry, 0]); fn(); b.pop(); };
      at(0.4, -7.6, 0.55, () => K.pail(b, 0, 0));
      at(1.0, -11.6, 0.8, () => K.hamper(b, 0, 0));
      at(2.0, -8.4, 0.4, () => K.cloth(b, 0, 0)); at(-2.6, -10.2, -1.1, () => K.cloth(b, 0, 0));
    });
    scene.add(m);
  }
  const KH = [broom];
  runA.hazards.push(...KH);
  // THE SCREAM, for the keen (optional, no fail): crumbs hanging high over the table while the chef does his double-take - a jump
  // reaches them. (The crumbs that hung over the crate and the stool for a jump on top of the old automatic hops are gone: those
  // hops are his own swipes now - a few crumbs ride each hop's arc instead, a trail up to the next step while he waits.)
  for (let i = 0; i < 4; i++) { const s = sTable + 11 + i * 1.5, u = (i + 0.5) / 4; pk.add(runA, s, 0, 3.0 + 1.3 * Math.sin(Math.PI * u)); }
  for (const H of PA.yFn.hops.slice(1)) for (const u of [0.32, 0.58, 0.84]) pk.add(runA, H.a + (H.b - H.a) * u, 0, 1.2);

  // ================================================================== THE CLIMB IS HIS (the owner: the climb onto the stool and the
  // table becomes the player's job). The bound off the floor onto the crate is the run's own (he has the run-up). From the crate up
  // to the stool and from the stool up to the table top it is a swipe up each: he lands, skids to the edge, crouches and looks up at
  // the next step - and waits there for it.
  //   THE WINDOW for a step opens as he takes off for the step below it (the stool's: as he leaves the floor for the crate - a swipe
  //   up a beat early, even in the air, is kept, and he goes straight on without stopping) and closes when the mop lands on him.
  //   One swipe per step: a second one before he has left the step below is not kept. In this stretch a swipe up is the climb's,
  //   never a jump in place.
  //   LATE: the mop man comes up behind him as soon as he stands there (the lens swings round so he is in the picture), winds up and
  //   swats (MW: ~1.4 s after he stopped). A swipe during the wind-up still gets him away - the mop smacks the empty step. Caught: the
  //   mop sends him flying and the run starts again (one hit = back to the start, like every other hit).
  const HOPS = PA.yFn.hops;      // [floor -> crate, crate -> stool, stool -> table]
  const CL = {
    zone: [sC0 - 1.5, HOPS[2].b], at: [HOPS[1].a, HOPS[2].a],
    brake: [Math.min(2.0, HOPS[1].a - HOPS[0].b), Math.min(2.0, HOPS[2].a - HOPS[1].b)],      // (he lands and skids to the edge in this far)
    hintAt: [HOPS[0].b - 1, HOPS[1].b - 1],      // (the bots' hint, and the hand: from just before he lands on the step below)
    HAND: { stroke: 0.55, loop: 0.95 },          // (the hand's stroke ends 0.55 s in - about as he stops - and goes again every 0.95 s)
    LENS: { yaw: 1.45, dist: 52, height: 24, lookY: 10, ahead: 0, toMan: 0.4 },
    HZ: { type: 'mop', item: 'mop', kind: 'climb', lanes: [], failCount: 0 },
    given: [false, false], hold: -1, holdT: 0, lensK: 0, swung: false, handT: 0, crouch: 0,
  };
  CL.reset = () => { CL.given = [false, false]; CL.hold = -1; CL.holdT = 0; CL.lensK = 0; CL.swung = false; CL.handT = 0; CL.crouch = 0; };
  CL.step = () => (!CL.given[0] ? 0 : !CL.given[1] ? 1 : -1);
  CL.isOpen = (k, s) => (k === 0 ? s >= CL.zone[0] : s > CL.at[0]);
  game.climb = CL;
  { // the swipe up, in the climb's stretch, is the climb's
    const plInput = game.player.input.bind(game.player);
    game.player.input = (d) => {
      const c = game.clip;
      if (d === 'up' && c === runA && game.state === 'play' && c.s >= CL.zone[0] && c.s < CL.zone[1]) { const k = CL.step(); if (k >= 0 && CL.isOpen(k, c.s)) { CL.given[k] = true; game.player.emit('climb', k); } return; }
      plInput(d);
    };
  }
  { // the run's clock, held at the edge of a step until its swipe: he brakes (constant deceleration over CL.brake) and stands
    const runUpd = runA.update;
    runA.update = function (dt, dtReal) {
      const g = this.game;
      if (g.state === 'play') {
        let hold = -1, want = 0;
        for (let k = 0; k < 2; k++) {
          const a = CL.at[k], B = CL.brake[k], s = this.s;
          if (CL.given[k] || s < a - B - 1e-6 || s > a + 1e-6) continue;
          const d = a - s, v = SPEED * Math.sqrt(clamp(d / B));
          let sn = s + v * dt; if (sn > a || d < 0.03) sn = a;
          this.s = sn - this.speed * dt;      // (the run adds its own stride below)
          want = 1 - v / SPEED; if (sn >= a) { hold = k; want = 1; }
          break;
        }
        if (hold !== CL.hold) { CL.hold = hold; CL.holdT = 0; } else if (hold >= 0) CL.holdT += dt;
        CL.crouch = damp(CL.crouch, want, want > CL.crouch ? 14 : 30, dt);
        if (hold >= 0 && CL.holdT > 0.12) CL.swung = true;
        const lw = CL.swung && this.s < sTable - 0.2 ? 1 : 0; CL.lensK = damp(CL.lensK, lw, lw ? 3 : 4, dt);
      }
      runUpd.call(this, dt, dtReal);
    };
  }
  // his crouch at the edge: gathered, nose up at the next step, ears pricked (a layer over whatever the run poses: Mouse.override)
  const SWAT = { p0: V(), vx: 0, vz: 0, vy: 20, g: 50, yaw: 0, down: false, tl: 0 };
  const _cp = makePose();
  const climbPose = (t, dt, time) => {
    const w = CL.crouch; if (w < 0.002 || game.clip !== runA) return;
    POSES.idle(_cp, time);
    _cp.lean += 0.2; _cp.hipY -= 0.05; _cp.pelvis -= 0.06; _cp.headP -= 0.3 + 0.03 * Math.sin(time * 13); _cp.headY *= 0.4; _cp.lookY = 0.45; _cp.earB = 0.55; _cp.eye = 1.25; _cp.brow = -0.25; _cp.tailUp = 0.22;
    for (const k of POSE_KEYS) t[k] += (_cp[k] - t[k]) * w;
  };

  // ---- THE MOP MAN at the climb (crowd.js's mopper: his own rounds everywhere else). Out of the picture until the rat stands and
  // waits on a step: then he comes up behind him (from behind the lens, along the way the rat came), stops a mop's length off, winds
  // up over his shoulder and brings the mop down on the step. He swings once per step he waits on; a swing that has started is
  // finished. When the rat is up on the table and the man is out of the picture he goes back to his corner.
  const MW = { walk: 0.75, wind: 0.45, strike: 0.2, follow: 0.55, reach: 2.5 };      // (s after the rat stops: the walk in, the wind-up, the blow; the mop head's reach on him)
  const MM = { on: false, ph: 'off', k: 0, sk: 0, st: 0, walkPh: 0, said: false, home: mopW ? mopW.h.root.position.clone() : V(0, 0, 0), homeYaw: mopW ? mopW.h.root.rotation.y : 0, vel: 0, hit: false, spot: V(), rat: V(), head: V(), dir: V(0, -1, 0), len: 10, led: { x: 0, z: 0, yaw: 0 }, go: '', blow: null, mood: null };
  const _m1 = V(), _m2 = V(), _m3 = V(), _mA = V(), _mB = V(), _mC = V(), _dR = V(), _dU = V(), _dI = V(), _mf = {}, UPV = V(0, 1, 0), _q1 = new THREE.Quaternion(), _q0 = new THREE.Quaternion();
  const slerpDir = (out, a, b, t) => { _q1.setFromUnitVectors(a, b); _q0.identity().slerp(_q1, t); return out.copy(a).applyQuaternion(_q0); };
  const manSpot = (k, out) => { const f = PA.at(CL.at[k], _mf), al = k ? 9.5 : 7.8, lat = k ? -5.5 : -1.8; return out.set(f.x - f.fx * al + f.rx * lat, 0, f.z - f.fz * al + f.rz * lat); };
  if (game.app.params?.has('shot')) window.__st = { PA, PTU, CL, manSpot: (k, o) => manSpot(k, o), sC0, K1S, SPEED };      // (the film's own stills: a handle for them)
  const manLurk = (k, out) => { manSpot(k, out); return out.set(out.x + 3, 0, L.hot.z1 + 1.7); };      // (he comes from the stove fronts, on the far side: never past the lens, out of its picture until it swings)
  const ratOn = (k, out) => { const f = PA.at(CL.at[k], _mf); return out.set(f.x, plats[k + 1].y + 1.0, f.z); };
  const manOff = () => { if (!mopW) return; MM.on = false; MM.ph = 'off'; MM.said = false; const r = mopW.h.root; r.position.copy(MM.home); r.rotation.set(0, MM.homeYaw, 0); r.visible = false; mopW.h._lensHid = false; if (mopW.prop) mopW.prop.visible = false; };
  const manOn = (k) => {      // (put there with a cut, both fists on the mop as one holds an axe: the thumbs towards its wet end)
    const m = mopW.mover(), at = MM.led, h = mopW.h; Object.assign(MM, { on: true, ph: 'stand', said: false, hit: false, k, go: '', mood: null }); manLurk(k, _w); at.x = _w.x; at.z = _w.z; manSpot(k, _w); at.yaw = Math.atan2(_w.x - at.x, _w.z - at.z);
    h.moods.length = 0; m.hush(null, 0); m.ledBy(null); m.place(at.x, at.z, at.yaw, 0); m.ledBy(at); h.root.visible = true; h._lensHid = false; if (mopW.prop) mopW.prop.visible = true; MM.dir.set(0, -1, 0); MM.head.set(at.x, 0, at.z); MM.len = 11;
    mopW.lead = (w) => { const R = w.R, K = w.L; _mA.set(Math.sin(at.yaw), 0.15, Math.cos(at.yaw)); R.w = K.w = 1; R.shape = K.shape = 'grip'; R.el = K.el = null; R.at.copy(MM.head).addScaledVector(MM.dir, -(MM.len + 1.8)); K.at.copy(MM.head).addScaledVector(MM.dir, -(MM.len - 1.6)); R.q = fist(-1, MM.dir, _mA, R.Q); K.q = fist(1, MM.dir, _mA, K.Q); };
  };
  if (mopW) { const base = mopW.update; mopW.update = (dt, g) => { if (!MM.on) base(dt, g); }; }
  /** the man's acting at the climb, every frame (from the level's update: never skipped, the blow is checked here) */
  const manUpdate = (g, dt) => {
    const h = mopW.h, r = h.root, mop = mopW.prop, k = CL.hold, play = g.state === 'play' && g.clip === runA;
    // what he does
    if (MM.ph === 'strike' || MM.ph === 'follow') MM.st += dt;
    else if (k >= 0 && play) {
      if (MM.k !== k || MM.ph === 'stand' || MM.ph === 'off') MM.k = k;
      const T = CL.holdT; manSpot(k, MM.spot);
      if (T < MW.walk) { MM.ph = 'walk'; const dx = MM.spot.x - MM.led.x, dz = MM.spot.z - MM.led.z, d = Math.hypot(dx, dz), v = Math.min(18, d / Math.max(0.12, MW.walk - T)); if (d > 0.05) { const st = Math.min(d, v * dt); MM.led.x += dx / d * st; MM.led.z += dz / d * st; MM.walkPh += dt * (4 + 0.55 * v); } MM.vel = v; }
      else if (T < MW.walk + MW.wind) { MM.ph = 'wind'; const e = 1 - Math.exp(-12 * dt); MM.led.x += (MM.spot.x - MM.led.x) * e; MM.led.z += (MM.spot.z - MM.led.z) * e; }
      else { MM.ph = 'strike'; MM.st = 0; MM.sk = k; g.audio?.sfx('swish', 1.3); }
    } else if (MM.ph === 'wind') { MM.ph = 'strike'; MM.st = 0; MM.sk = MM.k; g.audio?.sfx('swish', 1.3); }      // (he has wound up: he brings it down anyway, on the empty step)
    else if (MM.ph === 'walk') MM.ph = 'stand';
    if (MM.ph === 'strike' && MM.st >= MW.strike) { MM.ph = 'follow'; MM.st -= MW.strike; if (!MM.hit) { g.audio?.sfx('thud', 1.2); g.fx.dust(MM.head.x, MM.head.y - 0.3, MM.head.z, 7, 4, 0.5); g.director.impact?.(0.25, 0, 0.2); } }
    if (MM.ph === 'follow' && MM.st >= MW.follow) { MM.ph = 'stand'; MM.hit = false; }
    // he faces the rat (where he waits, or where he is)
    ratOn(MM.ph === 'strike' || MM.ph === 'follow' ? MM.sk : MM.k, MM.rat);
    const tgt = k >= 0 || MM.ph === 'strike' || MM.ph === 'follow' ? MM.rat : mouse.root.position;
    MM.led.yaw = dampAngle(MM.led.yaw, Math.atan2(tgt.x - MM.led.x, tgt.z - MM.led.z), MM.ph === 'walk' ? 8 : 12, dt);
    // the body: a recorded man (world/motion.js) - where he is and which way he looks is the story's
    const m = mopW.mover(), yaw = MM.led.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -Math.cos(yaw), rz = Math.sin(yaw), M = MM.led, go = MM.ph === 'walk' ? 'walk_hurry' : MM.ph === 'wind' || MM.ph === 'strike' || MM.ph === 'follow' ? 'smash_a' : 'idle_a';
    if (MM.go !== go) { MM.go = go; MM.blow = m.play(go, go === 'smash_a' ? { fade: 0.14, marker: 'hit', by: MW.wind + MW.strike, then: 'idle_a' } : { fade: 0.2 }); }
    if (go === 'smash_a' && !MM.blow.met && MM.ph !== 'follow') MM.blow.by = MM.ph === 'strike' ? Math.max(0.001, MW.strike - MM.st) : Math.max(MW.strike, MW.walk + MW.wind + MW.strike - CL.holdT);
    const wk = MM.ph === 'wind' ? smooth((CL.holdT - MW.walk) / MW.wind) : MM.ph === 'strike' || MM.ph === 'follow' ? 1 : 0;
    const sk = MM.ph === 'strike' ? ease.inCubic(clamp(MM.st / MW.strike)) : MM.ph === 'follow' ? 1 - 0.6 * smooth(MM.st / MW.follow) : 0;
    m.lookAt(MM.rat, 1, { body: 0.35 }); if (MM.mood !== (wk > 0)) { MM.mood = wk > 0; h.feel(wk > 0 ? 'rage' : 'anger', 1, 0.15); }
    // the mop: a handle swung round his hands (the pivot) - ready (the head down on the tiles in front of him, his hands half way
    // up the handle), raised (his hands slide to its end, the head swung up his right side to high behind his right shoulder),
    // brought down over the top onto the step where the rat is (the hands slide back), and dragged off it
    const fk = MM.ph === 'follow' ? smooth(MM.st / MW.follow) : 0, sw = MM.ph === 'strike' ? sk : MM.ph === 'follow' ? 1 : 0;
    const at = (o, a, b, c, y) => o.set(M.x + fx * a + rx * b, y, M.z + fz * a + rz * b);
    const pv = _m1.copy(at(_mA, 4.4, 0.6, 0, 12.5)).lerp(at(_mB, 2.0, 1.6, 0, 20.5), wk * (1 - sw)).lerp(at(_mC, 5.0, 0.8, 0, 13.0), sw * (1 - fk)).lerp(at(_mA, 4.6, 0.6, 0, 12.6), fk);
    _dR.set(fx * 0.34 + rx * 0.1, -0.94 + 0.03 * Math.sin(MM.walkPh), fz * 0.34 + rz * 0.1).normalize();      // ready
    _dU.set(-fx * 0.35 + rx * 0.5, 0.79, -fz * 0.35 + rz * 0.5).normalize();                                // raised
    _dI.set(MM.rat.x - pv.x, MM.rat.y - 0.55 - pv.y, MM.rat.z - pv.z); const lenImp = Math.min(15, _dI.length()); _dI.normalize();      // onto the step
    let len;
    if (MM.ph === 'strike') { slerpDir(MM.dir, _dU, _dI, sk); len = lerp(14, lenImp, sk); }
    else if (MM.ph === 'follow') { slerpDir(MM.dir, _dI, _dR, 0.85 * fk); len = lerp(lenImp, 10, fk); }
    else { slerpDir(MM.dir, _dR, _dU, wk); len = lerp(11.6, 14, wk); }
    MM.head.copy(pv).addScaledVector(MM.dir, len); MM.len = len;
    m.update(dt); if (mop) { mop.position.copy(MM.head); mop.quaternion.setFromUnitVectors(UPV, _m2.copy(MM.dir).negate()); mop.visible = r.visible; }
    // his line, as he winds up (heard from where he is)
    if (MM.ph === 'wind' && !MM.said && play) { MM.said = true; const hp = h.headPos(_m3); g.say('SCIÒ! SCIÒ!', hp.x, hp.y + 3, hp.z, { life: 0.9, size: 0.7, kind: 'shout', lead: true }); const at = V(); g.audio?.voice('waiter', 'SCIÒ! SCIÒ!', 1, () => h.headPos(at)); }
    // THE BLOW: the mop head on him while he still stands on that step
    if (MM.ph === 'strike' && play && CL.hold === MM.sk && !MM.hit && MM.head.distanceTo(_m2.set(mouse.root.position.x, mouse.root.position.y + 1.0, mouse.root.position.z)) < MW.reach) {
      MM.hit = true; const dx = mouse.root.position.x - M.x, dz = mouse.root.position.z - M.z, d = Math.hypot(dx, dz) || 1;
      CL.HZ.failCount++;
      if (g.lives > 1 && !(g.safeT > 0)) { CL.given[CL.hold] = true; g.fail('bonk', { hazard: CL.HZ, how: 'fling' }); }      // (a heart - and the mop itself sends him flying up onto the next step)
      else g.fail('bonk', { hazard: CL.HZ, swat: { x: dx / d, z: dz / d } });
    }
  };
  // THE CHAOS (chaos.js) takes over from the table: it replaces the old shock / hunt / bowl / door / exit, which are still
  // built below but no longer played
  let chaos = null;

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

  // ================================================================== 4b. ON TOWARDS THE DOOR ... and PART 2a: TROLLEY, TROLLEY, TROLLEY,
  //                                   THE PASTA COUNTER, THE CHAIR, OUT THROUGH THE DOOR
  // One long run (the brief: no known running path - the route bends with the action):
  //   south for the door - a waiter pushes a trolley in through it, its wheels on his line (a step to the free side) and a second
  //   jams the doorway: one high moment over the corner, and he turns back WEST along the pasta counter - a banquet trolley as
  //   wide as the aisle comes at him (only under it, flat) - a waiter hauls his trolley aside and the board of bread on it flies
  //   across the aisle (over it) - the cook across the counter recoils and his shove sends a crate of pasta over the edge, a
  //   rolling pin follows - round the counter's west end and back EAST along its other side, where the cook bolts ahead of him,
  //   brushing everything on the edge over behind him (a sack of flour, a copper pot) and at the end a chair - the chef waiting at
  //   the end of the aisle - and he turns south out through the door, now clear, into the back corridor.
  const sAt = (x, z) => PC.nearest(x, z), AS = L.aisleS;
  const S2 = { t1: sAt(68.3, -22), turn: sAt(67, AP), t2: sAt(42, AP), t3: sAt(8, AP), crate: sAt(-30, AP), pin: sAt(-48, AP), uturn: sAt(-73, -10), run0: sAt(-61, AS) - 3, sack: sAt(-10, AS), pot: sAt(12, AS), chair: sAt(42, AS), south: sAt(60, AS) };
  const waiterB = () => { const h = new Human(game.app.models, { body: 'waiter', head: 'cookC', scale: 0.96, skin: 0xa8714c, iris: 0x2e1c10, palette: { jacket: 0xf4f1ea, trim: 0x18181c, apron: 0x16161a, trousers: 0x121214, hair: 0x15100d }, buttons: null }); game.people.push(h); return h; };
  const waiterC = () => { const h = new Human(game.app.models, { body: 'waiter', head: 'waiter', scale: 1.02, skin: 0xf0c9a8, iris: 0x3d6f8f, palette: { jacket: 0xf4f1ea, trim: 0x18181c, apron: 0x16161a, trousers: 0x121214, hair: 0x3a2414 }, buttons: null }); game.people.push(h); return h; };
  // 1. in through the door, at him: a loaded trolley, its wheels on his line; the waiter sees him late and hauls it further over
  const T1 = new Trolley(game, { sHit: S2.t1, v: 11, go: 9, callAt: 3.3, reactAt: 0.85, lanes: [0, 1], lat: 2.625, swerve: 4 });
  // ... and right behind it a second one stops in the doorway: the way out is shut
  const T1b = new Trolley(game, { sHit: S2.turn - 4, v: 9, go: 9, callAt: 1.5, reactAt: -9, lanes: [], lat: 0, stopAlong: 19, who: waiterB, linger: 8 });
  T1b.lines.call = 'LARGO, LARGO!';
  // 2. down the aisle at him: a banquet trolley as wide as the aisle, its cloth to the floor at the sides: under it, flat
  const T2 = new Trolley(game, { sHit: S2.t2, variant: 'banquet', kind: 'high', lanes: [-1, 0, 1], v: 6, go: 14, callAt: 3.2, reactAt: 0.3, tele: 0.75, hop: true, who: waiterC });
  T2.lines.call = 'CALDO CALDO, SCOTTA!'; T2.lines.react = 'NON NEL MIO CARRELLO!';
  // 3. the next waiter hauls his trolley aside when he sees the rat - and the board of bread on its front flies off across the aisle
  const T3 = new Trolley(game, { sHit: S2.t3, v: 7, go: 14, lead: 42, callAt: -99, reactAt: 1.55, lanes: [], lat: 2.6, swerve: 8, who: waiterB });
  T3.lines.react = 'IL MIO VASSOIO!';
  const board = new BoardThrow(game, { sHit: S2.t3, lockAt: 1.3, lowTele: 1.2, slowScale: 0.4, source: () => T3.top }); board.arc = 5;
  // 4. the pasta counter (its south edge is 8.5 to his right going west; its north edge 9 to his right coming back east)
  const cook = new PanicCook(game, 'cookE', V(-30, 0, AS + 5.4));      // (the one who will run: at the counter's north side, his back to the south aisle)
  const cookP = (() => { const f = PC.at(S2.crate - 5, {}); return new PanicCook(game, 'cookF', V(f.x + f.rx * 7, 0, f.z + f.rz * 7), Math.PI); })();      // (the one by the crate: on the rat's side, facing the counter)
  cook.h.root.visible = false; cookP.h.root.visible = false;      // (the old part 2a: not played in the chaos cut)
  const crate = new CounterCrate(game, { sHit: S2.crate, edgeLat: 7.9, lanes: [0, 1] });
  const pin = new PinRoll(game, { sHit: S2.pin, edgeLat: 7.9 });
  const sack = new CounterFall(game, { item: 'flour', sHit: S2.sack, edgeLat: 8.2, lanes: [0], teeter: 1.55 });      // (teetering from the moment the cook brushes past it)
  const pot = new CounterFall(game, { item: 'pot', sHit: S2.pot, edgeLat: 8.2, lanes: [1], teeter: 1.55 });
  // 5. the chair against the counter that the fleeing cook catches with his hip
  const chair = new ChairFall(game, { sHit: S2.chair, side: 1, lanes: [1, 0], edgeLat: 9.4, fallT: 0.65, teeter: 1.5 });
  for (const T of [T1, T1b, T2, T3]) T.w._owner = T;
  // (the two cooks are only in the picture around their beats: draw calls)
  cookP.h._owner = { get active() { return runC.s > S2.t2 && runC.s < S2.uturn; } }; cook.h._owner = { get active() { return runC.s > S2.uturn - 12; } };
  const P2HZ = [T1, T1b, T2, T3, board, crate, pin, sack, pot, chair], lensThings = [board.mesh, crate.mesh, crate.rest, sack.mesh, sack.rest, pot.mesh, pot.rest];
  const COOK_LAT = 7;
  const glimpse = (g, c, sHit, t0, t1, pos, tgt, slow) => {      // a side look between tti t0 and t1 (eased in and out), slowing time
    const w = bump(c.s, sHit - t0 * SPEED, sHit - t1 * SPEED, 0.45 * SPEED, 0.45 * SPEED);
    if (w > 0.001) { dir.wantPos.lerp(pos, w); dir.wantTgt.lerp(tgt, w); g.slowTarget = Math.min(g.slowTarget, lerp(1, slow, w)); }
    return w;
  };
  const runC = new RunClip(game, {
    name: 'door', path: PC, speed: SPEED, s1: END_C,
    camKeys: [{ s: 0, ...CAM }, { s: S2.turn - 16, ...CAM }, { s: S2.turn - 4, ...CAM, height: 15, lookY: 7, dist: 15 }, { s: S2.turn + 8, ...CAM, height: 12, lookY: 8, dist: 14 }, { s: S2.t2 - 30, ...CAM }, { s: S2.t2 - 16, ...CAM, dist: 24, height: 3.4, lookY: 8.5 }, { s: S2.t2 + 10, ...CAM, dist: 24, height: 3.4, lookY: 8.5 }, { s: S2.t2 + 18, ...CAM }, { s: END_C, ...CAM }],
    onEnter(g, c) { g.quiet = true; mouse.cheeseVisible = true; mouse.override = null; dir.blend(c.s < 1 ? 0.2 : 0.01); chef.mode = 'rage'; chef.show(null); chef.script = null; },
    onUpdate(g, c) {
      const mp = mouse.root.position, f = c.frame;
      // the turn (the door jammed behind him) is taken from higher up and further back: the long aisle ahead and the next trolley in it
      const wh = bump(c.s, S2.turn - 10, S2.turn + 6, 4, 6); if (wh > 0.001) g.slowTarget = Math.min(g.slowTarget, lerp(1, 0.6, wh));
      // side glimpses at the named beats (each over before he has to swipe, so left stays left)
      // (each from the free side, up and behind him: he stays in the bottom of the frame, the cause fills the rest)
      const t1p = T1.g.position, fs = -Math.sign(T1.lat || 1);
      glimpse(g, c, T1.sHit, 2.3, 1.15, _w.set(mp.x - f.fx * 9 + f.rx * fs * 4, 8, mp.z - f.fz * 9 + f.rz * fs * 4), _v.set(lerp(mp.x, t1p.x, 0.35), 6, lerp(mp.z, t1p.z, 0.35)), 0.5);
      const cf = PC.at(crate.sHit, _g);
      glimpse(g, c, crate.sHit, 2.6, 1.2, _w.set(mp.x - f.fx * 12 - f.rx * 1.5, 10, mp.z - f.fz * 12 - f.rz * 1.5), _v.set(lerp(mp.x, cf.x + cf.rx * 8, 0.6), 8, lerp(mp.z, cf.z + cf.rz * 8, 0.6)), 0.45);
      const cpv = chair.pivot.position;
      glimpse(g, c, chair.sHit, 2.0, 1.1, _w.set(mp.x - f.fx * 9 - f.rx * 3, 9, mp.z - f.fz * 9 - f.rz * 3), _v.set(lerp(mp.x, cpv.x, 0.4), 4, lerp(mp.z, cpv.z, 0.4)), 0.5);
    },
  });
  runC.hazards.push(...P2HZ);
  runC.events.push({ s: 8, fn: (g) => { if (chef.h.skin.visible) chefSay(g, R.yell2, 1.0, 0.85); } });
  for (const s of [S2.t2 - 34, S2.crate - 50, S2.uturn, S2.chair - 40]) runC.events.push({ s, fn: (g, c) => g.setCheckpoint(c, s) });
  runC.events.push({ s: S2.chair + 2, fn: (g) => speak(g, chef.h, 'chef', 'VIENI QUA!', 0.85) }, { s: S2.south + 6, fn: (g) => speak(g, chef.h, 'chef', 'PRENDETELO!', 0.85) });
  // the cooks speak only from the picture: the one by the crate as he sees the rat, and as it goes over; the other as he bolts
  runC.events.push({ s: S2.crate - 2.8 * SPEED, fn: (g) => speak(g, cookP.h, 'cook', R.cookSee, 0.75) }, { s: S2.crate - 1.6 * SPEED, fn: (g) => speak(g, cookP.h, 'cook', R.cookKnock, 0.8) },
    { s: S2.run0 + 6, fn: (g) => speak(g, cook.h, 'cook', 'AIUTO!', 0.75) });
  runC.events.sort((a, b) => a.s - b.s);
  line(runC, S2.uturn + 22, S2.uturn + 34, -1); line(runC, S2.chair + 14, S2.chair + 26, 1);
  clips.push(runC);
  // the cook: at his board across the counter, then running away down the south aisle ahead of the rat
  const cookRun = { x: 0, z: 0, yaw: Math.PI / 2, v: 1, look: 0.6 };
  const cookUpdate = (dt) => {
    let run = null;
    if (runC.s > S2.run0) {
      const d = runC.s - S2.run0, r = 3, x = cook.home.x + (d - r + r * Math.exp(-d / r));      // (about 30 ahead of the rat: he passes each thing on the edge ~2.2 s before the rat reaches it)
      cookRun.x = Math.min(x, 84); cookRun.z = AS + COOK_LAT; cookRun.v = clamp((84 - x) / 6) * clamp(d / 3); cookRun.look = 0.6; run = cookRun;
    }
    for (const k of [cookP, cook]) if (!k.h._lensHid) k.h.root.visible = k.h._owner.active;
    cookP.update(dt, (crate.sHit - runC.s) / SPEED, null);
    cook.update(dt, runC.s > S2.uturn ? 2.6 + (S2.run0 - runC.s) / SPEED : 9, run && run.v > 0.02 ? run : null);      // (he looks round, starts - and bolts)
    if (run && run.v <= 0.02) { cook.h.root.position.set(84, 0, AS + COOK_LAT); }
  };

  // ================================================================== 5. OUT: into the back corridor, a beat, and the card
  const exF = {}, exP = V(0, 0, 0);
  const exit = new CineClip(game, {
    name: 'exit', dur: 1.7, bars: false, dof: 0.3,
    onEnter(g) { exP.copy(dir.pos); this.said = false; dir.held(0.6); },
    onUpdate(g, c, t) {
      const mp = mouse.root.position; PC.at(END_C + SPEED * t, exF);
      mp.set(exF.x, 0, exF.z); mouse.root.rotation.set(0, exF.heading, 0); mouse.setState('run', 0.1); g.mparams.runRate = 26; g.groundY = 0; g.slowTarget = 1;
      // the lens stops in the doorway and lets him go, small, down the long corridor towards the next room
      const k = ease.outCubic(clamp(t / 0.8));
      dir.free(exP.x, lerp(exP.y, 5.5, k), exP.z + 3 * k, mp.x, lerp(mp.y + 6, mp.y + 3, k), mp.z + 8, lerp(CAM.fovH, 34, k), 0, 80);
    },
  });
  clips.push(exit);

  // ================================================================== what changes from run to run
  const R = { order: 'DUE RISOTTI! SUBITO!', yell: 'FERMO!', yell2: 'TORNA QUI!', cookSee: 'MAMMA MIA!', cookKnock: 'LA PASTA!' };
  const ORDERS = ['DUE RISOTTI! SUBITO!', 'TAVOLO SETTE! FORZA!', 'TRE CARBONARA! SUBITO!', 'IL RISOTTO! ADESSO!'];
  const YELLS = ['FERMATI!', 'LADRO!', 'IL MIO FORMAGGIO!', 'TI PRENDO!'];

  // ================================================================== title: the poster (the delivery corner, the approved frame)
  // (round 4: no cheese yet - the opening is where he finds it. Sitting up in the aisle, nose up, sniffing the air: he has smelt something)
  const TITLE = { cam: [35.0, 3.0, 4.6, -10, 8.6, 8.4], fov: 31, yaw: 2.12, wide: [34.6, 2.6, 3.4, -10, 5.2, 27, 1.0] };      // (wide: on a computer's screen he sits on the right, the name stands on the left)
  const titleShot = (g, t) => {
    R.tt = t;
    // (round 3: in the pass aisle under a lamp, looking back at us; the aisle he
    // will run down stretching away behind him to the sunlit west windows)
    PTU.at(0, opF); mouse.root.position.set(opF.x, 0, opF.z); mouse.root.rotation.set(0, lerp(TITLE.yaw, TITLE.wide[6], smooth((g.app.camera.aspect - 1) / 0.45)), 0); mouse.setState('poster', 0.01); mouse.override = null; mouse.cheeseVisible = false; g.groundY = 0; wedge.visible = false;
    dir.held(0.35); const a = Math.sin(t * 0.22), wk = smooth((g.app.camera.aspect - 1) / 0.45), C0 = TITLE.cam.map((v, i) => lerp(v, TITLE.wide[i], wk));
    dir.free(C0[0] + 0.25 * a, C0[1] + 0.05 * Math.sin(t * 0.4), C0[2] + 0.1 * a, C0[3], C0[4], C0[5], TITLE.fov, 0, 72);
    g.dofScale = 6; g.focusPoint?.set(opF.x, 1.6, opF.z); g.focusSet = true;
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
  // THE APPRENTICE, talking across the cauldron with the man who stirs it: the first face at the end of the aisle that is not in the steam (the owner: "a little more human
  // presence" before the table). He stands before the pass, well off the way round the corner; sees the rat come, starts, points it out - and is gone once nobody looks at him
  const boy = new Actor(game, game.cast.cookF(), { voice: 'cook', seed: 17 }), BOY = { x: -88.5, z: 10.6, t: 0, seen: 0, chat: 0 };
  const boyUpdate = (g, c, dt) => {
    if (!boy.on) { if (c !== opening && (c !== tutorial || c.s > 12)) return; BOY.t = BOY.seen = 0; BOY.chat = 0.4; boy.enter(BOY.x, BOY.z, Math.atan2(-109.4 - BOY.x, 1.5 - BOY.z), 'idle_hips'); }
    if (g.state === 'title' || (c !== tutorial && c !== opening && !inView(g, BOY.x, BOY.z, 9))) { boy.leave(); return; }
    const m = boy.m, r = mouse.root.position, d = Math.hypot(r.x - BOY.x, r.z - BOY.z); BOY.t += dt;
    if (!BOY.seen) { if ((BOY.chat -= dt) < 0) { BOY.chat = 2.6; m.play('argue_a2', { mask: 'upper', key: 'g', at: 2.0, fade: 0.3 }); boy.h.feel('talk', 1, 0.15); } if (d < 66) { BOY.seen = 1; m.hush('g', 0.25); boy.h.moods.length = 0; boy.h.feel('curious', 1, 0.15); boy.look(r, 1, { body: 0.35 }); m.turnTo(Math.atan2(r.x - BOY.x, r.z - BOY.z), { speed: 4.2 }); } }
    else if (BOY.seen === 1 && d < 50) { BOY.seen = 2; BOY.t = 0; boy.h.feel('surprise', 1, 0.06); m.play('startle_back_b', { fade: 0.1, travel: 0.25, then: 'idle_a' }); }
    else if (BOY.seen === 2 && BOY.t > 0.85) { BOY.seen = 3; boy.h.feel({ surprise: 0.6, talk: 1 }, 1, 0.15); m.play('argue_b1', { mask: 'upper', key: 'g', at: 0.45, fade: 0.25 }); }
    boy.update(dt);
  };
  const update = (g, dt) => {
    const c = g.clip, play = g.state === 'play' || g.state === 'fail';
    boyUpdate(g, c, dt);
    if (g.state !== 'play' && LS.shown) hand(g, null);      // (a hit: the hand goes with the picture - it is back on the next run)
    broom.root.visible = g.state !== 'title' && !broom.lapHide;      // (the poster stays as it was: the broom is not in it. The opening starts with it behind the lens)
    if (g.state !== 'title' && c !== opening) { if (wedge.visible) wedge.visible = false; if (!mouse.cheeseVisible && !mouse.noCheese) mouse.cheeseVisible = true; }      // (the cheese he found is his from then on: whatever way the opening was left - a tap, a restart, a tool jumping clips)
    // (round 3: before the table nobody may be on his way, or walking about beside it - "the people start only when he gets onto the
    // table". Until he is up the crate (sC0): the store porter is held at the cooler door, out of the way, and the mop man has gone
    // for clean water, his mop with him - his corner of the west floor is right beside the run. Both go and come back only while
    // out of the picture.)
    const early = g.state === 'title' || c === opening || c === tutorial || (c === runA && runA.s < sC0);
    // (v69 - the owner: "people should start to notice it after ten seconds or so; a little more human presence". The two men of
    //  the west floor are at their work from the start: the one behind the big cauldron, at the end of the aisle, all through the
    //  tutorial - he is the first to see it - and the mop man round the corner. Nobody else stirs before the table)
    if (early) { if (mopW && !MM.on) { mopW.alarm = 30; mopW.lines = MOP_LINE; } if (porter) { porter.alarm = 58; porter.lines = PORTER_LINE; } }
    // (... and the mop man has gone for clean water: his station is on the sneak's south-west corner, and as the lens swings round
    // it he would be a giant a few strides away. Away and back only while out of the picture)
    // (the sneak's things are behind him for the rest of the run: put away as soon as they are out of the picture - the phone budget)
    if (c === tutorial || c === opening || c === runA) { for (const m of aisleDress) m.visible = true; }
    else for (const m of aisleDress) if (m.visible && !inView(g, m.userData.at[0], m.userData.at[1], 9, 3)) m.visible = false;
    if (c !== tutorial && c !== opening) for (const L of lessons) if (L.root.visible && !inView(g, L.root.position.x, L.root.position.z, 9, 3)) L.root.visible = false;
    // (... except at the climb: while the rat waits on a step he comes up behind him - spawned behind the lens, out of the picture)
    if (mopW && !MM.on && c === runA && g.state === 'play' && CL.hold >= 0) { manOn(CL.hold); }
    if (mopW && MM.on) { mopW.away = false; manUpdate(g, dt); if ((c !== runA || runA.s > sTable + 4 || g.state === 'title') && g.state !== 'fail' && !inView(g, mopW.h.root.position.x, mopW.h.root.position.z)) manOff(); }
    else if (mopW) { mopW.away = false; const mp2 = mopW.h.root.position; if (mopW.h.root.visible === mopW.away && !mopW.h._lensHid && !inView(g, mp2.x, mp2.z)) mopW.h.root.visible = !mopW.away; if (mopW.prop) mopW.prop.visible = mopW.h.root.visible; }
    // nothing may swell in front of the lens: a thrown thing he has passed is taken out as soon as it nears the camera
    if (c === runB) for (const th of throws) if (th.mesh.visible && th.landed && th.mesh.position.x < mouse.root.position.x + (th.def.act === 'bounce' || th.def.act === 'roll' ? 1 : -0.5)) th.mesh.visible = false;      // (once he is past it: between him and the lens it would fill the frame)
    if (c === runC) {
      cookUpdate(dt);
      // nothing that has fallen (or rolled, or skidded) may swell in front of the lens once he is past it
      for (const o of lensThings) if (o.visible && near(o.position, 10)) o.visible = false;
      if (pin.mesh.visible && near(pin.mesh.position, 8)) pin.mesh.visible = false;
    }
    // the chef
    if (chaos) chaos.update(g, dt);
    else if (g.state === 'title' || c === opening || c === runA || (!play && c !== runB && c !== shock && c !== fling && c !== runC)) chefIdle(g, dt, g.playTime + (R.tt || 0));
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
    } else if (c === runC) { chef.mode = 'rage'; chef.script = null; if (runC.s > S2.uturn) { chef.h.root.position.set(80, 0, -27.5); } chef.update(dt, SPEED); for (const v of VEG) v.m.visible = false; }      // (once he is round the counter, the chef waits for him at the far end of the south aisle)
    crowd.update?.(dt, g);
    // ... and nobody standing beside the route may fill the side of the frame as the low lens passes: hidden for those frames
    const run = play && c.type === 'run'; game.app.camera.getWorldDirection(camF); camF.y = 0; camF.normalize(); const cut = lensWas.distanceToSquared(camP) > 25; lensWas.copy(camP);
    for (const h of lensPeople) {
      if (h._film) continue;      // (in a scene of the film: he is where he is, the lens keeps clear of him - film/actor.js)
      // (near the lens and off to the side: a figure cut by the frame edge, towering over the rat)
      const p = h.root.position, vx = p.x - camP.x, vz = p.z - camP.z, al = vx * camF.x + vz * camF.z, lat = Math.abs(vx * camF.z - vz * camF.x);
      const hide = run && ((al > -6 && al < (h._lensAl || 22) && lat < 11.5 && !(h === chef.h && (c === runB || c === runA || chaos.owns(c))) && !(mopW && h === mopW.h && MM.on)) || (c === runC && runC.s < S2.t1 + 12 && (h === chef.h || h === dishW.h)));      // (the run to the door passes between them: they stay out of it)
      // (and nobody is switched while we look at him: off only once he has left the picture - or would stand right before the lens; on again the same way, or with a cut)
      if (hide === !!h._lensHid) continue; const seen = !cut && inView(g, p.x, p.z, 9), close = al > -2 && al < 7 && lat < 4;
      if (hide && h.root.visible && (!seen || close)) { h.root.visible = false; h._lensHid = true; } else if (!hide && h._lensHid && !seen) { h.root.visible = !h._owner || h._owner.active; h._lensHid = false; }      // (a waiter whose trolley has gone stays gone)
    }
  };
  chaos = buildChaos(game, { chef, bowl, VEG, CAM, WIDE, lowCam, X_SHOCK, X_LAND: PA.at(sTable, {}).x, crowd, quietCrowd, dishW, runA , LESSON_PROPS, broom, climbCrate, k1Crates });
  // (the wine: the lap's - chaos.js hands over where it stands. The first run's lanes it covers, from where it really is)
  if (chaos.lapWine) {
    const w = chaos.lapWine, sw = PA.nearest(w.x, w.z), f = PA.at(sw, {}), lat = (w.x - f.x) * f.rx + (w.z - f.z) * f.rz, lanes = [-1, 0, 1].filter((l) => Math.abs(l * L.lane - lat) < w.across - 0.7);
    const wine = new Lying(game, PA, { type: 'wine', s: sw, kind: 'lane', lanes, al: w.along });
    KH.push(wine); runA.hazards.push(wine);
  }
  clips.splice(3); clips.push(...chaos.clips);      // (opening, the tutorial, the kitchen, then the chaos)
  const lensPeople = [chef.h, cook.h, cookP.h, T1.w, T1b.w, T2.w, T3.w, ...crowd.workers.map((w) => w.h)], camF = V(0, 0, 1), lensWas = V();

  return {
    clips, firstRun: 1, titleShot, update, hazards: chaos.hazards, routes: { PA, PB, PC },
    retry: RETRY,
    returns: ['uproar', 'climb2'],
    scenes: ['sled', 'chase', 'traffic', 'storeroom', 'feet', 'climb'],      // (v61: where a scene starts - all hearts back, and where the last one sends him)
    /** while the iris opens on the restart (tLeft s still to go): the kitchen's first threat is already on its way, on the run's clock */
    retryPreroll() {},      // (the retry point is on an empty stretch - nothing needs to be on its way yet: the broom goes ~2 s later)
    /** a restart: every clip's threats and people back to the start, nothing of the attempt left about */
    restart(g) {
      // (round 3: while the iris is shut - nothing is switched in front of him: the tutorial's things are put away (a fresh run's
      // opening lays them out again), and the people who must not be about before the table are gone already - the mop man and his
      // mop off for water)
      LS.fromTut = false; for (const Ls of lessons) Ls.root.visible = false;
      if (mopW) { manOff(); mopW.away = true; mopW.h.root.visible = false; mopW.h._lensHid = false; if (mopW.prop) mopW.prop.visible = false; }
      CL.reset();
      crowd.restart(); if (porter) { porter.h.root.visible = true; porter.h._lensHid = false; }
      for (const h of [...KH, ...lessons]) { h.reset(-999, g); h.active = false; } chaos.restart(g); bowl.position.copy(BOWL0); bowl.rotation.set(0, 0, 0); bowl.visible = true; for (const v of VEG) v.m.visible = false;
      chef.h.root.visible = true; chef.h._lensHid = false;      // (the bowl fling hides him from its lens: he is back at his pot)
    },
    titleMouse: () => true,
    end: { title: 'TOPO!', cont: 'continua…', story: true },      // (the card shows the time and how often he was caught: no cheese count, no stars)
    reroll(g) {
      const rng = g.rng;
      R.order = rng.pick(ORDERS); R.yell = rng.pick(YELLS); R.yell2 = rng() < 0.5 ? 'TORNA QUI!' : 'MALEDETTO!';
      // what the chef grabs for each throw (never the same thing twice), and when
      const used = new Set();
      throws.forEach((th, i) => { const opts = SLOT[i].filter((n) => !used.has(n)), n = opts[Math.floor(rng() * opts.length)] ?? SLOT[i][0]; used.add(n); th.setItem(n); th.sHit = th.sBase + rng.range(-1.5, 1.5); th.failCount = 0; });
      buildCs();
      // part 2a: which side each trolley takes, where the crate and the things off the counter land, the exact beats, the calls
      const side1 = rng.sign(); T1.lanes = [0, side1]; T1.lat = side1 * 2.625; T1.swerve = side1 * 4;
      const side3 = rng.sign(); T3.lat = side3 * 2.6; T3.swerve = side3 * 8;
      crate.lanes = rng() < 0.5 ? [-1, 0] : [0, 1];
      const sl = rng.pick([-1, 0, 1]); sack.lanes = [sl]; pot.lanes = [rng.pick([-1, 0, 1].filter((l) => l !== sl))];
      for (const h of [crate, pin, sack, pot, chair]) h.sHit = h.sBase + rng.range(-1.5, 1.5);
      for (const h of P2HZ) h.failCount = 0;
      chaos.reroll(g);
      rollLessons(g); placeLessons();      // (round 3: the tutorial's things, from their own dice - after everything else, so nothing else moves)
      // (round 1: with two things on the table a cook's beat comes further down it, where the pastry cook works - in those runs she
      // is not at her station (switched once, as the run starts: never in the picture), so nobody stands in front of him)
      pastryW.off = chaos.cookInRun(); pastryW.h.root.visible = !pastryW.off; pastryW.h._lensHid = false;
      R.cookSee = rng.pick(['MAMMA MIA!', 'UN TOPO!']); R.cookKnock = rng.pick(['NO NO NO NO!', 'LA PASTA!']);
      T1.lines.call = rng.pick(['PERMESSO!', 'ATTENZIONE!', 'SCUSI, SCUSI!']); T1.lines.react = rng.pick(['ODDIO, UN TOPO!', 'MADONNA SANTA!']);
      T2.lines.call = rng.pick(['CALDO CALDO, SCOTTA!', 'PERMESSO, PERMESSO!', 'OCCHIO! PASSO IO!']);
      T3.lines.call = rng.pick(['IL CONTO AL TAVOLO TRE!', 'TAVOLO SETTE, DUE CARBONARE E UN TIRAMISÙ!']); T3.lines.react = rng.pick(['IL MIO VASSOIO!', 'MAMMA MIA, CHE SCHIFO!']);
    },
    failAnim(g, kind) {
      const flat = kind === 'flat';
      mouse.override = null; mouse.setState(flat ? 'idle' : 'dazed', 0.05); mouse.squashExtra = flat ? 0.1 : 1;
      if (kind === 'splat') g.fx.chunks(mouse.root.position.x, 1, mouse.root.position.z, 12, [0.75, 0.06, 0.03], 6, 0.4);
      // the mop at the climb: swatted off the step, he flies - away from the man, up, tumbling - and comes down on the tiles
      const sw = g.failInfo?.swat; if (sw) { SWAT.down = false; SWAT.tl = 0; mouse.setState('tumble', 0.04); SWAT.p0.copy(mouse.root.position); SWAT.vx = sw.x * 11; SWAT.vz = sw.z * 11; SWAT.yaw = mouse.root.rotation.y; g.groundY = 0; }
    },
    failUpdate(g, kind, t) {
      const hold = g.failInfo?.hold ?? 0.36;      // (the lap's catch: the pan lies on him first - he is seen flat only when it is hauled off)
      if (kind === 'flat') mouse.squashExtra = t < hold ? 0.1 : lerp(0.1, 1.15, ease.outElastic(clamp((t - hold) / 0.42)));      // (flat as a pancake ... and boing, back up, before the iris closes)
      if (g.failInfo?.swat && !g.rewound) {      // (until the iris has shut: then the run is back at its start)
        const y = SWAT.p0.y + SWAT.vy * t - 0.5 * SWAT.g * t * t, p = mouse.root.position; if (y > 0) SWAT.tl = t; const tf = Math.min(t, SWAT.tl);
        p.set(SWAT.p0.x + SWAT.vx * tf, Math.max(0, y), SWAT.p0.z + SWAT.vz * tf);
        if (y > 0) { mouse.root.rotation.set(-t * 11, SWAT.yaw + t * 3, t * 4); } else { mouse.root.rotation.set(0, SWAT.yaw + 1.2, 0); if (!SWAT.down) { SWAT.down = true; g.fx.dust(p.x, 0, p.z, 5, 3, 0.4); g.audio?.sfx('land', 0.8); mouse.setState('dazed', 0.06); } }
      }
    },
    failReset(g) { mouse.root.rotation.set(0, mouse.root.rotation.y, 0); SWAT.down = false; },
    resultsShot(g, dt) { if (g.clip?.name !== 'cheer') mouse.setState('idle', 0.3); },
  };
}
