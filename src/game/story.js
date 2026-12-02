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
import { VFACET, F } from '../world/facetprops.js';
import * as PR from '../world/props.js';
import { HP } from '../world/human.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease } from '../engine/util.js';
import { ThrowHazard, TS, Hazard } from './hazards.js';
import { Chef, lookAt } from './actors.js';
import { buildCrowd } from '../world/crowd.js';
import { Trolley, BoardThrow, CounterFall, CounterCrate, PinRoll, ChairFall, PanicCook, speak } from './storypart2.js';
import { Human } from '../world/human.js';
import { buildChaos, CrossCart, inView } from './chaos.js';
const { C } = PR;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mesh = (fn) => { const b = new FacetBuilder(); fn(b); const m = b.mesh(VFACET); m.castShadow = true; m.receiveShadow = true; return m; };
// ONE HIT = BACK TO THE START (the owner): where a hit (and AGAIN on the end card) sends him back to - round 2: the last, empty
// stretch of the tutorial, after he has broken into the run (the opening and the lessons are not played again: he has the cheese
// and knows the moves). From here he runs ~2.2 s at full speed before the broom starts to go. With &rewind=1 (a test flag) a hit
// goes back a second or two instead, as before.
export const RETRY = { clip: 'sneak', s: 72.5 };
const _v = V(0, 0, 0), _w = V(0, 0, 0), _f = {}, _g = {};
const bump = (u, a, b, ea, eb = ea) => smooth((u - a) / ea) * (1 - smooth((u - b) / eb));

// ------------------------------------------------------------------------------------------------ K1: the broom (the play pass)
// A broom stands at the aisle's edge (propped, leaning back towards the north wall). A wobble ... it slips, falls across the aisle with a clatter and
// lies flat right across all three lanes, low: the one answer is a jump. Nobody's doing - it simply goes (the cause in the
// picture: it is seen standing, wobbling, falling). Everything is a function of tti, so the opening, a rewind and slow motion agree.
const T_WOB = 1.85, T_TIP = 1.4, T_FLAT = 1.0;      // (tti: it starts to rock / goes / is down - the opening's tail shows the rocking. Round 1: it goes 1.4 s ahead, falling as fast as ever)
class Topple extends Hazard {
  constructor(game, path, sHit, o) {
    super({ type: 'broom', kind: 'low', lanes: [-1, 0, 1], aim: 'fixed', tele: T_TIP, cause: T_WOB, coilAt: 0.3, zone: [0.7, 0.9], fail: 'trip', marker: false, slow: false, slowScale: 1, lead: 80, linger: 40, sHit, ...o });
    this.game = game; this.path = path;
    const f = path.at(sHit, {}), lat = o.foot;
    this.root = new THREE.Group(); this.root.position.set(f.x + f.rx * lat + f.fx * o.along, 0, f.z + f.rz * lat + f.fz * o.along); this.root.rotation.y = f.heading;
    // (local: +y up the handle, +z along the run, -x towards his right - the way it falls)
    // (chunky and bright: from the chase lens it has to read at a glance as a bar lying right across the way)
    this.stick = mesh((b) => {
      b.add(F.tbox(1.5, 1.1, 5.2, 0.1, 0.12), { pos: [0, 1.75, 0], color: 0x7a4a26, rough: 0.7, tone: 0.2 });                                  // the stock
      b.add(F.tbox(1.4, 1.5, 5.0, -0.2, -0.14), { pos: [0, 0.78, 0], color: 0xe0bc62, rough: 0.95, tone: 0.2, jit: 0.06 });                 // the bristles, splayed
      b.add(F.cyl(0.55, 0.6, 14.4, 7), { pos: [0, 9.5, 0], color: 0xc2261c, rough: 0.45, tone: 0.24 });                                    // the handle, painted red
      b.add(F.cyl(0.62, 0.62, 0.7, 7), { pos: [0, 16.9, 0], color: 0xf0e2c0, rough: 0.5, tone: 0.2 });                                     // a cream cap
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
// Things that simply lie about the west floor (nobody has noticed the rat yet): a mop bucket standing in his lane (step aside), a
// hose lying right across (jump), a wooden drying rack with its cloths hanging low across the way (slide). A miss is no fail: he
// knocks into it - the bucket tips and skids off, the hose jerks, the cloths swing - staggers, and runs on.
const WOODR = { color: 0x9a6a3c, rough: 0.75, tone: 0.2, jit: 0.04 };
function buildBucket() {
  return mesh((b) => { b.push([0, 0, 0], null, 0.82); PR.mopBucket(b, 0, 0, 0, 0.4); b.pop(); b.add(F.cyl(1.85, 1.85, 0.12, 9), { pos: [0, 3.2, 0], color: 0x6a7a78, rough: 0.2, tone: 0.3 }); });      // (with dirty water in it)
}
function buildHose() {      // a green garden hose snaking right across the aisle, a brass nozzle at one end
  return mesh((b) => {
    const pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14, x = -8.5 + 17 * u; pts.push([x, 0.42, 0.9 * Math.sin(u * 7.5) + 0.4 * Math.sin(u * 17)]); }
    for (let i = 0; i < pts.length - 1; i++) PR.beam(b, pts[i], pts[i + 1], 0.84, { color: 0x3f8a2b, rough: 0.55, tone: 0.24 });
    PR.beam(b, pts[pts.length - 1], [9.6, 0.45, pts[pts.length - 1][2] + 0.3], 0.62, { color: C.brass, metal: 1, rough: 0.35, tone: 0.26 });
  });
}
function buildRack() {      // a clothes horse standing across the aisle: tea towels hanging from its top rail to a hand above the tiles
  const HB = 2.05, TOP = 6.4;
  return mesh((b) => {
    for (const x of [-6.9, 6.9]) { PR.beam(b, [x, 0, -1.3], [x, TOP + 0.3, 0], 0.42, WOODR); PR.beam(b, [x, 0, 1.3], [x, TOP + 0.3, 0], 0.42, WOODR); PR.beam(b, [x, 1.0, -1.05], [x, 1.0, 1.05], 0.3, WOODR); }
    PR.beam(b, [-7.2, TOP, 0], [7.2, TOP, 0], 0.4, WOODR); PR.beam(b, [-7.2, TOP - 1.2, 0.25], [7.2, TOP - 1.2, 0.25], 0.3, WOODR);
    const cols = [0xf2ede2, 0xb8433a, 0xece3cf, 0x7a8f5a, 0xf2ede2, 0xc9a24a];      // (kitchen tea towels: cream, brick, linen, sage, cream, mustard)
    for (let i = 0; i < 6; i++) {
      const x0 = -6.3 + i * 2.1, w = 1.95, hang = TOP - HB;
      b.add(F.tbox(w, hang, 0.1, 0.02, 0), { pos: [x0 + w / 2, HB + hang / 2, 0.05 + (i % 2) * 0.12], rot: [0.03 * (i % 3 - 1), 0, 0.02 * (i % 2 ? 1 : -1)], color: cols[i], rough: 0.9, tone: 0.12 });
      b.add(F.tbox(w, 0.28, 0.13, 0, 0), { pos: [x0 + w / 2, HB + 0.5, 0.06 + (i % 2) * 0.12], color: cols[i] === 0xf2ede2 ? 0xc8231f : 0xf2ede2, rough: 0.9, tone: 0.1 });      // (a stripe near the hem)
    }
  });
}
class Lesson extends Hazard {
  constructor(game, path, sHit) {
    super({ type: 'lesson', kind: 'lane', lanes: [0], aim: 'fixed', tele: 1.8, zone: [1.8, 1.8], marker: false, slow: false, slowScale: 1, lead: 60, linger: 24, sHit, fail: 'trip' });
    this.game = game; this.path = path; this.what = null; this.lane = 0; this.knockT = -1; this.off = true;
    this.root = new THREE.Group(); this.root.visible = false; game.scene.add(this.root);
    this.m = { step: buildBucket(), jump: buildHose(), slide: buildRack() };
    for (const k in this.m) { this.m[k].visible = false; this.m[k].castShadow = k === 'step'; this.root.add(this.m[k]); }      // (the phone budget: only the bucket casts a shadow draw; the hose lies flat, the rack's cloths are thin)
  }
  /** what this slot teaches this run (null: nothing here); lane: the bucket's lane */
  set(what, lane = 0) {
    this.what = what; this.off = !what; this.knockT = -1; this.stumbled = false;
    for (const k in this.m) { this.m[k].visible = k === what; this.m[k].position.set(0, 0, 0); this.m[k].rotation.set(0, 0, 0); }
    this.root.visible = !!what; if (!what) return;
    this.kind = what === 'step' ? 'lane' : what === 'jump' ? 'low' : 'high'; this.lanes = what === 'step' ? [lane] : [-1, 0, 1];
    this.zone = what === 'step' ? [1.8, 1.8] : what === 'jump' ? [1.1, 1.1] : [1.2, 1.2]; this.h = 1.0; this.coilAt = what === 'jump' ? 0.3 : 0;
    const f = this.path.at(this.sHit, _f), lat = what === 'step' ? lane * L.lane : 0;
    this.root.position.set(f.x + f.rx * lat, 0, f.z + f.rz * lat); this.root.rotation.set(0, f.heading, 0);
  }
  onReset() { this.knockT = -1; this.stumbled = false; if (this.what) for (const k in this.m) { this.m[k].position.set(0, 0, 0); this.m[k].rotation.set(0, 0, 0); } }
  onShow() { this.root.visible = !!this.what; }
  /** a miss: no fail - he knocks into it and staggers on */
  soft(game) {
    this.knockT = 0; const p = this.root.position;
    game.mouse.bump(1.4); game.mouse.flinch?.(0.9, 0); game.director.shake(0.12); game.director.punch(2); navigator.vibrate?.(25);
    game.audio?.sfx('bump', 1); game.audio?.sfx(this.what === 'step' ? 'clatter' : this.what === 'jump' ? 'thud' : 'swish', 0.7);
    game.fx.dust(p.x, 0, p.z, 5, 2.5, 0.5);
  }
  anim(tti, dt, game) {
    // (gone flat on the hand's word, well before the rack - at a creep a slide alone would be over before he gets there: he stays down until he is under it)
    if (this.what === 'slide' && game?.player.sliding && tti > 0 && tti < this.tele + 0.2) game.player.hold = true;
    if (this.knockT < 0 || !this.what) return;
    const t = (this.knockT += dt), m = this.m[this.what];
    if (this.what === 'step') { const u = ease.outCubic(clamp(t / 0.3)); m.rotation.set(-1.45 * u, 0.4 * u, 0); m.position.set(0.8 * u, 0.6 * Math.sin(Math.PI * clamp(t / 0.3)), 2.6 * u); }      // (tipped over, skidding on)
    else if (this.what === 'jump') { const k = Math.exp(-6 * t); m.position.set(0, 0.35 * k * Math.abs(Math.sin(t * 22)), 0.8 * (1 - k)); }      // (the hose jerks and drags a little)
    else { const k = Math.exp(-3 * t); m.rotation.set(0.32 * k * Math.sin(t * 9), 0, 0); }      // (the rack rocks, the cloths swing)
  }
}

export function buildStory(game) {
  const scene = game.scene, pk = game.pickups, mouse = game.mouse, dir = game.director, SPEED = 16, T = L.A.top;      // (faster: the owner's verdict)
  const clips = [];
  // the approved low lens wants a rat 1.7x bigger, lanes wide enough that three of him never overlap, and kitchen things to match
  L.lane = 3.0; mouse.size = 2.64; mouse.root.scale.setScalar(mouse.size); TS.k = 1.6;

  // ================================================================== the main camera (the approved frame, L1)
  // camera = rat - 10 * heading + 3 up; aim = rat + 30 * heading + 12 up; vertical fov ~80. (the rig scales dist by 0.8 and
  // height by 0.64 and adds 0.38 to lookY: these keys reproduce it exactly)
  // PLAY camera (the owner chose "B"): a little higher, looking ahead and down at the path so the three lanes and what is coming
  // read, the rat centred and big, the kitchen still towering above: camera = rat - 15 * heading + 9 up; aim = rat + 26 * heading
  // + 2 up; vertical fov ~70. The low dramatic frame (LOW, the old L1) is kept for the story moments.
  const CAM = { dist: 18.75, height: 14.06, ahead: 26, lookY: 1.62, fovH: 35, follow: 0.85, followY: 0.2, lag: 7, vmax: 80 };      // (vmax: room above the ~70 deg frame for the speed kicks)
  const CAM0 = { ...CAM, dist: 13, height: 16.5, follow: 0.6 };
  const CAMC = { ...CAM0, height: 22, lookY: 0 };      // (round the poster's corner, off the sneak into the north aisle: high over the delivery crates)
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
  // A: out of the north-west corner (the crate of the title), east along the NORTH aisle, then crate -> stool -> table top,
  //    and east along the middle of the table (its edges are dressed: the runway is the middle strip)
  const AN = L.aisleN, TZ = L.tableZ, X0 = -95;      // (the play pass: the run starts where he lands off the crate - every unit of floor is a beat)
  const X_SHOCK = -30, SH_DUR = 1.0, X_HUNT = X_SHOCK + SPEED * SH_DUR;
  const K1S = 16.6, K2S = 33.8, BROOM = { foot: -5.6, along: 0, lean: -0.21, h: 0.95 };      // (the kitchen's two beats: K2 a narrow serving cart, behind him and clear of the climb's crate before the first hop)
  const PA = new Path([{ x: X0, z: AN }, { x: -58, z: AN, r: 5 }, { x: -40, z: TZ, r: 5 }, { x: X_SHOCK, z: TZ }]);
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
  {
    const b = new FacetBuilder(), f = {};
    PA.at(sCrate, f); PR.crate(b, f.x, 0, f.z, { w: 6.2, h: 4.4, d: 6.6, ry: 0.15, open: false });
    PA.at(sStool, f); PR.stool(b, f.x, 0, f.z, { h: 8.5, r: 2.5, ry: 0.4 });
    // the delivery in the north-west corner (the poster): the crate he sits on
    PR.crate(b, -101.2, 0, -63.4, { w: 7, h: 4.5, d: 7, ry: 0.25, open: false });
    PR.cheeseWheel(b, -103.2, 4.5, -65.2, { r: 1.7, h: 1.2 }); PR.cheeseWheel(b, -103.1, 5.7, -65.1, { r: 1.45, h: 1.0, cut: true });
    // K1: the two crates at the aisle's north edge the broom stands propped against (its handle rests on the top crate's edge)
    // (their near faces at -7.4 across the run: the handle, leaning back at 0.21 rad, rests on the top crate's edge, 8.4 up)
    PA.at(K1S, f); { const at = (lat, al, y, o) => PR.crate(b, f.x + f.rx * lat + f.fx * al, y, f.z + f.rz * lat + f.fz * al, o); at(-10.6, 0, 0, { w: 6.4, h: 4.4, d: 6.0, ry: f.heading + 0.04, open: false }); at(-10.3, 0.3, 4.4, { w: 5.8, h: 4.0, d: 5.6, ry: f.heading - 0.05 }); }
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
  const porter = crowd.workers.find((w) => w.role === 'porter'); if (porter) porter.h._owner = { get active() { return !porter.hold; } };
  const mopW = nearestWorker(-92, -19); if (mopW) { mopW.away = false; mopW.h._owner = { get active() { return !mopW.away; } }; }
  const pastryW = answer[0]; pastryW.off = false; pastryW.h._owner = { get active() { return !pastryW.off; } };      // (the pastry cook: off in the runs where a cook at the table needs her spot)

  const quietCrowd = (on) => { for (const w of crowd.workers) { w.alarm0 ??= w.alarm; w.alarm = on ? 0 : 34; } };
  const chefSay = (g, ln, life = 1.1, size = 0.8) => { const hp = chef.headPos(_v); g.say(ln, hp.x, hp.y + 4, hp.z, { life, size, kind: 'shout', lead: true }); g.audio?.voice('chef', ln, 0.9); };

  // ================================================================== 1. THE OPENING (from high over the corner, down to the floor behind him)
  const POSTER = V(-100.3, 4.5, -60.6);
  const OP_DUR = 2.6, HOP = [0.25, 0.6], DOWN = V(-95, 0, AN);      // (quicker: the overview, then straight down behind him)
  const opA = { px: -46, py: 30, pz: -20, tx: 14, ty: 9, tz: -38 }, opB = {}, opF = {}, opD = {};
  const opening = new CineClip(game, {
    name: 'opening', dur: OP_DUR, bars: false, dof: 0.3, skippable: true,
    onEnter(g) {
      g.quiet = true; quietCrowd(true); mouse.cheeseVisible = true; mouse.override = null; this.said = 0; dir.held(0.4);
      chef.mode = 'cine'; chef.script = null; chef.show(null); bowl.position.copy(BOWL0); bowl.rotation.set(0, 0, 0);
      PA.at(0, opF); playFrame(opF, opB, CAM0); chaos.reset();
      for (const h of KH) h.reset(-999, g);
      lessons[0].set('step', 0); lessons[1].set('jump'); lessons[2].set('slide'); lessons[3].set(null);      // (the sneak's things lie about from the first picture of the kitchen: never switched on in front of him)
    },
    onUpdate(g, c, t, dt) {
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
      if (t > 1.1 && this.said === 1) { this.said = 2; for (const w of answer) { if (!w.h.root.visible) continue; const hp = w.h.headPos(_v); if (g.screen(hp.x, hp.y + 3, hp.z, _g).off) continue; g.say('SÌ, CHEF!', hp.x, hp.y + 3, hp.z, { life: 0.9, size: 0.65, kind: 'shout', lead: true }); g.audio?.voice('cook', 'SI CHEF', 0.8); break; } }      // (whoever of the brigade is in the picture answers)
      // the camera: high over the south aisle, the whole kitchen in service, the chef barking at the far end ... then one swoop down behind him
      const drift = t / OP_DUR, drop = ease.inOutCubic(clamp((t - 1.0) / (OP_DUR - 1.0)));
      opD.px = opA.px + 6 * drift; opD.py = opA.py - 4 * drift; opD.pz = opA.pz; opD.tx = opA.tx; opD.ty = opA.ty; opD.tz = opA.tz;
      freeLerp(opD, opB, drop, lerp(50, CAM.fovH, drop), lerp(80, CAM.vmax, drop));
      g.focusAt(lerp(-30, mp.x, drop), lerp(8, mp.y + 1, drop), lerp(-45, mp.z, drop));
    },
    onExit(g) { mouse.root.rotation.set(0, opF.heading, 0); },
  });
  clips.push(opening);

  // ================================================================== 1b. THE SNEAK (round 2: the tutorial, as approved)
  // Off the crate with the cheese and nobody has noticed him yet: he sneaks a loop round the open west floor at a creep (TUT.V),
  // and the kitchen teaches him its three moves with things that simply lie about - one at a time, far apart, nothing thrown:
  //   a mop bucket standing in his lane: step aside / a hose lying right across: jump / a drying rack, its cloths hanging low: slide
  // A small hand on the screen (ui.js finger) draws the swipe before each, only until he has done that move once. A miss is no
  // fail: a soft stumble, and the first missed lesson comes once more in the spare slot. Then he breaks into the run (TUT.V -> SPEED)
  // for the last, empty stretch round into the north aisle, where the kitchen's own run takes over (the broom). RETRY is on that
  // stretch: a hit never replays a lesson, and the retry runs ~2.2 s at full speed before the broom starts to go.
  const TUT = { V: 9, SLOT: [21.5, 41.5, 59, 75], RAMP: 10, DEMO: 1.8, SPARE_AT: 44 };      // (each slot on a straight: the bucket just before the first corner, the hose half-way south, the rack as he turns west, the spare further west)
  const PTU = new Path([{ x: -95, z: AN }, { x: -64, z: AN, r: 7 }, { x: -64, z: -33, r: 6 }, { x: -98, z: -33, r: 6 }, { x: -98, z: AN, r: 3 }, { x: -94.9, z: AN }]);      // (the west leg at z -33: the mop's head sweeps to -27)
  const TL = PTU.length;
  const MOVE = { step: 'lane', jump: 'up', slide: 'down' };
  const lessons = TUT.SLOT.map((s) => new Lesson(game, PTU, s));
  const LS = { missed: null, spare: false, rampAt: TUT.SLOT[2] + 3.5, retry: false, shown: null };
  game.movesDone = game.movesDone || { lane: false, up: false, down: false };      // (for this visit: once he has done a move, its hand is never shown again)
  game.player.on((type) => { if (type === 'lane') game.movesDone.lane = true; else if (type === 'jump') game.movesDone.up = true; else if (type === 'slide') game.movesDone.down = true; });
  game.taught = true;      // (no "swipe to dodge" caption in this film: the hand teaches)
  const sneakSpeed = (s) => (s < LS.rampAt ? TUT.V : lerp(TUT.V, SPEED, smooth((s - LS.rampAt) / TUT.RAMP)));
  const sneak = new RunClip(game, {
    name: 'sneak', path: PTU, speed: TUT.V,
    camKeys: [{ s: 0, ...CAM0 }, { s: TL - 14, ...CAM0 }, { s: TL - 5, ...CAMC }, { s: TL, ...CAMC }],      // (the opening's last frame all the way: a little closer and higher than the play frame - round the tight corners of the west floor it stays clear of the crates and barrels, and it hands over to the kitchen run in the poster's corner as before)
    onEnter(g, c) {
      g.quiet = true; g.dofScale = 1; mouse.cheeseVisible = true; mouse.lookBack = 0; quietCrowd(true);
      LS.retry = c.s > 1; LS.missed = null; LS.spare = false; LS.shown = null; g.ui.fingerOff?.();
      dir.blend(LS.retry ? 0.01 : opening.t < OP_DUR - 0.05 ? 0.01 : 0.35);      // (the opening tapped away: a cut straight to the play frame)
      // (the bucket, the hose and the rack lie where they lie; a retry starts past them - nothing left to teach - and he runs)
      lessons[0].set(LS.retry ? null : 'step', 0); lessons[1].set('jump'); lessons[2].set('slide'); lessons[3].set(null);      // (the bucket stands in the north aisle - the kitchen run's own floor: on a retry it is not there)
      LS.rampAt = LS.retry ? -1e9 : TUT.SLOT[2] + 3.5;
      c.speed = sneakSpeed(c.s);
      chef.mode = 'cine'; chef.script = null; chef.ik = null; chef.show(null); bowl.position.copy(BOWL0); bowl.rotation.set(0, 0, 0); bowl.visible = true; thrown.t = -1;
    },
    onUpdate(g, c, dt) {
      c.speed = sneakSpeed(c.s);
      g.mparams.runRate = 31 * (0.42 + 0.58 * c.speed / SPEED);      // (a creep: shorter, slower steps)
      // (the bucket stands in the north aisle, which the kitchen run comes back along: once he is round the corner and it is out of the
      // picture, it has been taken away)
      { const B = lessons[0]; if (B.root.visible && B.passed && c.s > B.sHit + 8 && !inView(g, B.root.position.x, B.root.position.z, 4, 2)) B.root.visible = false; }
      if (!LS.retry) {
        // the first missed lesson comes again in the spare slot - switched on while it is out of the picture (decided after the second)
        if (!LS.missed) for (const L of lessons.slice(0, 2)) if (L.stumbled) { LS.missed = L.what; break; }
        if (!LS.spare && c.s > TUT.SPARE_AT) {
          const L = lessons[3], f = PTU.at(L.sHit, _f);
          if (!LS.missed) LS.spare = true;
          else if (!inView(g, f.x, f.z, 5, 2) || c.s > TUT.SPARE_AT + 9) { LS.spare = true; if (!inView(g, f.x, f.z, 5, 2)) { L.set(LS.missed, g.player.lane); LS.rampAt = TUT.SLOT[3] + 3.5; } }
        }
        // the hand: before the next lesson ahead, only if he has not done that move yet
        let next = null; for (const L of lessons) if (!L.off && !L.passed && L.sHit - c.s < TUT.DEMO * TUT.V && L.sHit - c.s > -1) { next = L; break; }
        const mv = next && MOVE[next.what], want = next && !g.movesDone[mv] ? (next.what === 'step' ? (g.player.lane > -1 && !next.lanes.includes(g.player.lane - 1) ? 'left' : 'right') : mv) : null;
        if (want !== LS.shown) { LS.shown = want; if (want) g.ui.finger?.(want); else g.ui.fingerOff?.(); }
      }
      // the kitchen's first things are already on their way as he comes round into the north aisle (on the run's own clock)
      const sv = c.s - TL;
      for (const h of KH) { if (h.off || sv < h.sHit - h.lead) continue; if (!h.active) { h.active = true; h.onShow?.(g, runA); } h.anim((h.sHit - sv) / SPEED, dt, g, runA); }
    },
    onExit(g) { g.ui.fingerOff?.(); LS.shown = null; },
  });
  sneak.hazards.push(...lessons);
  if (RETRY.s < TUT.SLOT[2] + 3.5 + TUT.RAMP || RETRY.s > TL - 5.8 - SPEED * 2) console.warn('RETRY is not on the empty full-speed stretch');      // (the retry must not replay a lesson, and must leave ~2 s before the broom)
  clips.push(sneak);

  // ================================================================== 2. THE RUN AND THE CLIMB
  const runA = new RunClip(game, {
    name: 'kitchen', path: PA, speed: SPEED,
    camKeys: [
      { s: 0, ...CAMC },      // (the run starts in the poster's corner: the lens comes round it high - over the crate and its cheeses, not behind them - and eases back to the play frame)
      { s: 13, ...CAM },
      { s: sC0 - 6, ...CAM },
      { s: sC0 + 2, ...CAM, height: 13, lookY: 9 },           // the climb: up with him and above, so crate, stool and table top read as steps (and the crate never fills the lens)
      { s: sTable + 2, ...WIDE, side: 2 },      // (eased to the south side while he turns along the table: the pots on its north edge stay out of the lens)
      { s: sTable + 12, ...WIDE },
    ],
    onEnter(g, c) {
      g.quiet = true; g.dofScale = 1; mouse.cheeseVisible = true; mouse.lookBack = 0; quietCrowd(true); dir.blend(0.01);      // (straight on from the sneak)
      chef.mode = 'cine'; chef.script = null; chef.ik = null; chef.show(null); chef.h.root.position.copy(CHEF0); chef.h.root.rotation.set(0, CHEF_YAW, 0);
      bowl.position.copy(BOWL0); bowl.rotation.set(0, 0, 0); bowl.visible = true; thrown.t = -1; chaos.reset();
    },
  });
  const line = (clip, s0, s1, lane, step = 2.6) => { for (let s = s0; s <= s1; s += step) pk.add(clip, s, lane); };
  clips.push(runA);
  // ---- THE KITCHEN TEACHES (the play pass). Before the scream nobody is against him: innocent kitchen traffic, each with its
  // cause in the picture a good second ahead, each asking for ONE move, alone - and the crumbs lay the answer:
  //   K1 JUMP   a broom leaning by a mop bucket slips and slaps down flat right across the aisle: over it
  //   K2 SLIDE  a waiter wheels a banquet trolley across the aisle and hauls up, its cloth a hand above the tiles: under it, flat
  //   (and, for the keen, a swipe up as he bounds from the stool to the table takes the crumbs hanging over the hop)
  // The first is already under way as the lens comes down behind him (the opening's tail plays it on the run's clock).
  const broom = new Topple(game, PA, K1S, BROOM);      // (propped against the crates behind it)
  // (a long serving trolley - 19.5 across - so that, halted across the aisle, the waiter at its far end stands just outside the
  // frame's right edge for the whole beat: never a giant cut by the edge. What the player reads is the trolley sliding in from
  // the side, a second and more ahead.)
  const kCart = new CrossCart(game, { sHit: K2S, side: 1, variant: 'banquet', depth: 2.4, long: 9.75, kind: 'high', lanes: [-1, 0, 1], stop: -5.6, tele: 1.4, halt: 1.05, yank: true, lead: 60, linger: 16, who: 'waiterA' });
  const KH = [broom, kCart];
  kCart.offHide = true;      // (his far end is just outside the frame: while he is out of the picture he costs no draws)
  { const w = kCart.w, base = w.setLod.bind(w), sh = w.setShadows.bind(w); w.setLod = () => base(true); w.setShadows = () => sh(false); kCart.g.traverse((o) => { o.castShadow = false; }); }      // (the phone budget: a background figure in its light meshes; the trolley casts no shadow draw)
  runA.hazards.push(...KH);
  // THE CLIMB AND THE SCREAM, for the keen (optional, no fail, the timing of the climb untouched): crumbs hanging high where only a
  // swipe up - a bound on top of the hop - reaches them. One go each, about every half second to second:
  //   over the crate and the hop up to the stool (a jump as he comes off the floor), over the stool -> table hop, and on the table while the
  //   chef does his double-take and screams (the story moment plays exactly as before; the crumbs only hang there)
  for (const [s, y] of [[sCrate - 0.1, 3.8], [sCrate + 2.4, 3.8], [sCrate + 4.2, 4.0]]) pk.add(runA, s, 0, y);      // (over the crate's middle and the hop up to the stool: where a bound off the floor carries him; never within reach of the hops' own arcs)
  for (let i = 0; i < 4; i++) { const s = sStool + 2.6 + i * 1.0, u = (i + 0.5) / 4; pk.add(runA, s, 0, 4.0 + 1.0 * Math.sin(Math.PI * u)); }      // (the top of the stool -> table hop)
  for (let i = 0; i < 4; i++) { const s = sTable + 11 + i * 1.5, u = (i + 0.5) / 4; pk.add(runA, s, 0, 3.0 + 1.3 * Math.sin(Math.PI * u)); }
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
  const sAt = (x, z) => PC.nearest(x, z), AP = L.aisleP, AS = L.aisleS;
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
  const titlePose = (p) => { const t = R.tt || 0; p.eye = 1.16; p.brow = -0.05; p.mouth = 0; p.headY = 0.28 * Math.sin(t * 0.45); p.headP -= 0.12; p.lookY = 0.1; p.tailUp = 0.08; };
  const titleShot = (g, t) => {
    R.tt = t;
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
    broom.root.visible = g.state !== 'title';      // (the poster stays as it was: the broom is not in it. The opening starts with it behind the lens)
    // (the store porter is held at the cooler door - in the walk-in, out of the way - while the rat sneaks the west floor: a man a few
    // strides from the lens would be a giant in the picture. He goes in and comes out only while out of the picture)
    if (porter) { porter.hold = g.state === 'title' || c === opening || c === sneak; const pp = porter.h.root.position; if (porter.h.root.visible === porter.hold && !porter.h._lensHid && !inView(g, pp.x, pp.z)) porter.h.root.visible = !porter.hold; }
    // (... and the mop man has gone for clean water: his station is on the sneak's south-west corner, and as the lens swings round
    // it he would be a giant a few strides away. Away and back only while out of the picture)
    // (the sneak's things are behind him for the rest of the run: put away as soon as they are out of the picture - the phone budget)
    if (c !== sneak && c !== opening) for (const L of lessons) if (L.root.visible && !inView(g, L.root.position.x, L.root.position.z, 9, 3)) L.root.visible = false;
    if (mopW) { mopW.away = c === sneak; const mp2 = mopW.h.root.position; if (mopW.h.root.visible === mopW.away && !mopW.h._lensHid && !inView(g, mp2.x, mp2.z)) mopW.h.root.visible = !mopW.away; }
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
    const run = play && c.type === 'run'; game.app.camera.getWorldDirection(camF); camF.y = 0; camF.normalize();
    for (const h of lensPeople) {
      // (near the lens and off to the side: a figure cut by the frame edge, towering over the rat)
      const p = h.root.position, vx = p.x - camP.x, vz = p.z - camP.z, al = vx * camF.x + vz * camF.z, lat = Math.abs(vx * camF.z - vz * camF.x);
      const hide = run && ((al > -6 && al < 22 && lat < 11.5 && !(h === chef.h && (c === runB || c === runA || chaos.owns(c)))) || (c === runC && runC.s < S2.t1 + 12 && (h === chef.h || h === dishW.h)));      // (the run to the door passes between them: they stay out of it)
      if (hide && h.root.visible) { h.root.visible = false; h._lensHid = true; } else if (!hide && h._lensHid) { h.root.visible = !h._owner || h._owner.active; h._lensHid = false; }      // (a waiter whose trolley has gone stays gone)
    }
  };
  chaos = buildChaos(game, { chef, bowl, VEG, CAM, WIDE, lowCam, X_SHOCK, X_LAND: PA.at(sTable, {}).x, crowd, quietCrowd, dishW, runA });
  clips.splice(3); clips.push(...chaos.clips);      // (opening, the sneak, the kitchen, then the chaos)
  const lensPeople = [chef.h, cook.h, cookP.h, T1.w, T1b.w, T2.w, T3.w, ...crowd.workers.map((w) => w.h)], camF = V(0, 0, 1);

  return {
    clips, firstRun: 1, titleShot, update, hazards: chaos.hazards, routes: { PA, PB, PC },
    retry: RETRY,
    /** while the iris opens on the restart (tLeft s still to go): the kitchen's first threat is already on its way, on the run's clock */
    retryPreroll() {},      // (round 2: the retry point is on an empty stretch - nothing needs to be on its way yet)
    /** a restart: every clip's threats and people back to the start, nothing of the attempt left about */
    restart(g) {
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
    },
    failUpdate(g, kind, t) { if (kind === 'flat') mouse.squashExtra = t < 0.36 ? 0.1 : lerp(0.1, 1.15, ease.outElastic(clamp((t - 0.36) / 0.42))); },      // (flat as a pancake ... and boing, back up, before the iris closes)
    failReset(g) { mouse.root.rotation.set(0, mouse.root.rotation.y, 0); },
    resultsShot(g, dt) { mouse.setState('idle', 0.3); },
  };
}
