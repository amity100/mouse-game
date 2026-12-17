// THE STOREROOM (the owner's next section, after the trolleys on the kitchen floor):
//   1. THE ESCAPE: he really runs - out through the arched door in the kitchen's south wall and down the back corridor, the
//      kitchen shouting after him (voices only, from behind).
//   2. THE ROW: through the open end of the corridor, the storeroom. Two hot-tempered men come out from behind the door wall
//      in the middle of a shouting match and square up in the middle of the room: the bearded one (who was rolling dough: the
//      pin is just in his hand) and the young one, who gives as good as he gets. On the edge of a fight, never quite. The lens
//      pushes in on them through the doorway while the rat runs (about 2 s, big), the bubbles going back and forth.
//   3. THE ATTACK: they see the rat - the lens goes up and out to a room shot - and two startled men try to swat a rat on the
//      floor. Four moves, one every 1.7 s, each from a man planted AHEAD of the rat, whole in the picture from his wind-up
//      (1.4 s before) to the blow; only his arm and what is in his hand reach the rat:
//        B1 STEP  the bearded one: planted wide, the pin up over his head in both fists; he steps in, drops at the knees, bends at
//                 the hips and brings it down two-handed on the rat's lane, the body going on down after it
//        B2 STEP  the young one: down in a crouch, both hands slapped flat on the rat's lane (on his own side of the way)
//        B3 SLIDE the bearded one, down on his right knee beside the way, the left foot planted: the pin in both fists swung flat
//                 round from behind his right hip, across the way a hand above the floor, his shoulders turning with it
//        B4 JUMP  the young one springs from a crouch head first, lands on his hands and then his knees, goes flat on his chest
//                 along the way's side and sweeps one arm flat along the floor across it
//      The bodies are grounded (two-bone legs: planted feet flat on the floor, knees that only fold one way) and the arms are
//      anatomical (the elbow a hinge, the forearm's roll carrying the hand's turn, the wrist bending only so far); both fists
//      close round the pin the same way, the thumb up it towards the barrel.
//      Between his beats each man runs on ahead down his side of the room (much faster than a rat) to cut him off again.
//   4. THE GAP: no door, no lit hole: low down in the far wall, off to one side and half behind a sack, a broken board. The
//      rat darts behind the sack and through it; the lens finds it as he turns. A breath of light from inside, then dark. The card.
// Everything the men do is a function of where the rat is (rz: his z on the one path), so slow motion, rewinds and
// check-points all agree; only the small life in them (breath, gestures) runs on the clock.
import * as THREE from 'three';
import { RunClip, CineClip } from './game.js';
import { Path } from './path.js';
import { Hazard, Lying, Smash, TS, FORGIVE } from './hazards.js';
import * as KIT from './lapkit.js';
import { VFACET } from '../world/facetprops.js';
import { lookAt } from './actors.js';
import { FacetBuilder } from '../engine/pbr.js';
import { F, makeFacetDyn } from '../world/facetprops.js';
import { HP, HQ } from '../world/human.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, TAU, mulberry32 } from '../engine/util.js';
import { eyeGeometry } from '../engine/eyes.js';
import { buildStoreroomSet, ST } from '../look/storeroom.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _f = {}, _g = {}, _v = V(), _a = V(), _b = V(), _c = V(), _sh = V(), _fw = V(), _lb = V(), _U = V(0, 1, 0), _Hh = V(), _pd = V(), _H = V(), _E = V(), _fa = V(), _x = V(), _y = V(), _z = V();
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _m4 = new THREE.Matrix4();
const X1 = V(1, 0, 0), DOWN = V(0, -1, 0);
const bump = (u, a, b, ea, eb = ea) => smooth((u - a) / ea) * (1 - smooth((u - b) / eb));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ------------------------------------------------------------------------------------------------ the plan (z of the rat)
// The storeroom part of the route runs straight down x = ST.cx: lat > 0 is the rat's right (= west, x < 62). Times here are
// tau: seconds of the rat's run after N0 (its z = N0 + 17 tau) - so the whole scene is still a function of where the rat is.
export const SR = {
  N0: 125,                                   // they see him (rolled per run)
  T: [2.5, 3.6, 6.2, 7.7],                   // when each beat lands (tau): the pan, the pin, the flat swing, the dive (rolled per run)
  B: [], who: 0,                             // B: where they land (z); who sees him first (0 the young one, 1 the bearded one)
  rt: [0, 0.5],                              // when each of them sees it (the young one's, the bearded one's): the other picks it up later
  sty: [0, 1], amp: [1, 1],                  // each one's start (0 thrown back on his toes, 1 recoiling, arms flung up, 2 shrinking into himself)
  hB: {}, cA: {}, kHB: [], kCA: [], fl: { hb: [], ca: [] }, tK: 2, tT: 7.3, tS: 4,      // marks, ways (keys), misses, the basket, the trip, the stumble
};
const SPD = 17, rzAt = (t) => SR.N0 + SPD * t;
const W = (lat, z, o = V()) => o.set(ST.cx - lat, 0, z);
/** a man's way through the scene: keys [tau, lat, z, held?, vlat?, vz?] -> a smooth curve through them in time (cubic Hermite:
 *  no jerk at a key; a held key is a stop - he is standing there; a key may carry its own speed) */
const track = (K, tau, o = V(), vel = null) => {
  if (tau <= K[0][0]) { if (vel) vel.set(0, 0, 0); return W(K[0][1], K[0][2], o); }
  let i = 0; while (i + 2 < K.length && K[i + 1][0] <= tau) i++;
  const a = K[i], b = K[i + 1]; if (tau >= b[0]) { if (vel) vel.set(0, 0, 0); return W(b[1], b[2], o); }
  const tan = (k, j) => { const q = K[k]; if (q[3]) return 0; if (q[3 + j] !== undefined && q.length > 4) return q[3 + j]; const p0 = K[Math.max(0, k - 1)], p1 = K[Math.min(K.length - 1, k + 1)]; return (p1[j] - p0[j]) / Math.max(1e-3, p1[0] - p0[0]); };
  const d = b[0] - a[0], u = (tau - a[0]) / d, u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  const lat = h00 * a[1] + h10 * d * tan(i, 1) + h01 * b[1] + h11 * d * tan(i + 1, 1), z = h00 * a[2] + h10 * d * tan(i, 2) + h01 * b[2] + h11 * d * tan(i + 1, 2);
  if (vel) { const e00 = (6 * u2 - 6 * u) / d, e10 = 3 * u2 - 4 * u + 1, e01 = (-6 * u2 + 6 * u) / d, e11 = 3 * u2 - 2 * u; vel.set(-(e00 * a[1] + e10 * tan(i, 1) + e01 * b[1] + e11 * tan(i + 1, 1)), 0, e00 * a[2] + e10 * tan(i, 2) + e01 * b[2] + e11 * tan(i + 1, 2)); }
  return W(lat, z, o);
};
const B1_SHUFFLE = 2.0, B1_REACH = 12.8;       // (B1: the shuffle into his stance; the pelvis to the spot at the blow, bent double)
const SWEEP = { a0: 0.2, a1: 1.75, t0: 0.22, len: 0.34, back: -0.62 }, DIVE_L = 11.8;      // (B4: the arm's sweep across the way - from ahead to square across and a little back; pulled in after. DIVE_L: the dive's pelvis travel + the body)
/** the men's marks and ways for this run's plan (R: the run's own dice). They are THERE from the start, face to face in the middle
 *  of the room, in the middle of a row. Then: one sees it and grabs the other's arm, the other looks at him - then at it; a beat of
 *  shock; the young one goes at it first with the burnt pan (clumsy: he overbalances), the bearded one backs off in front of it, into
 *  the onion basket, and brings the pin down; and from then on they are AFTER it - just behind, alongside - flailing at where it was,
 *  and the two last blows come out of the chase: the bearded one throws himself down on one knee beside it and swings the pin flat
 *  across its way; the young one dives full length beside it and sweeps his arm across - and the bearded one falls over that arm. */
function layout(R = () => 0.5) {
  const N = SR.N0, [tA, tB, tC, tD] = SR.T, Z = SR.B = SR.T.map(rzAt), [z1, z2, z3, z4] = Z, [rc, rh] = SR.rt, F = SR.who;
  const rel = SR.rel;         // (the one who grabbed lets go: once the other has jerked round to it)
  const cA = SR.cA = { home: [-6.2, N + 43], back: [-8.3 - 1.3 * R(), N + 44.4 + 1.8 * R()], s1: [-8.3 - 0.9 * R(), z1 + 7.6 + 1.8 * R()] };
  const hB = SR.hB = { home: [6.2, N + 47.5], back: [8.0 + 1.2 * R(), N + 49 + 1.8 * R()], s2: [6.9 + 0.9 * R(), z2 + 5.5 + 1.5 * R()], b3: [9.6 + 0.6 * R(), z3 + 0.5] };
  // ---- the young one's way
  const KC = SR.kCA = [], KH = SR.kHB = [], at = (t, lat, dz, hold) => [t, lat, rzAt(t) + dz, hold ? 1 : 0];
  KC.push([rc, ...cA.home, 1]);
  if (F === 0) KC.push([rc + 0.3, -5.3, N + 44.0], [rel, -5.5, N + 44.3, 1], [rel + 0.4, ...cA.back, 1]);      // (towards the other one: his hand on his arm)
  else KC.push([rc + 0.34, ...cA.back, 1]);
  const kc0 = KC[KC.length - 1][0], st1 = [cA.back[0] - 0.5 - 0.6 * R(), cA.back[1] + 0.7 + 0.8 * R()];
  if (tA - 1.02 > kc0 + 0.55) KC.push([kc0 + 0.32 + 0.2 * R(), ...st1, 1]); else st1.splice(0, 2, ...cA.back);      // (the stare: another half step off it)
  KC.push([tA - 1.0, ...st1, 1], [tA - 0.58, ...cA.s1, 1], [tA + 0.22, ...cA.s1, 1]);
  const dl = -cA.s1[0], dzs = z1 - cA.s1[1], dn = Math.hypot(dl, dzs), ul = dl / dn, uz = dzs / dn;
  cA.lurch = [cA.s1[0] + ul * 1.9, cA.s1[1] + uz * 1.9];
  KC.push([tA + 0.46, ...cA.lurch, 1]);                                                       // (overbalanced after it: a lurch on, a hand on the floor)
  // (and at once, from down there, a slap at the floor where it was - it has gone past: too late; up, round, and after it)
  const m1 = tA + 0.6 + 0.12 * R();
  KC.push([m1, cA.lurch[0] + 0.5, cA.lurch[1] + 0.6, 1], [m1 + 0.42, -11.4, cA.lurch[1] + 2.4]);      // (up and out of its way - and the lens's)
  SR.fl.ca = [{ t: m1, side: -1, lat: -2.6 - 0.8 * R(), dz: 5.2 + 0.8 * R() }];      // (the right hand: on the way's side. Round 18: a stride further behind him - it misses him by a hand, never brushes his tail)
  // (after it, wide on its left - out of the lens's way - gaining on it; alongside; his own feet: a stumble; the dive from beside it)
  const dy = -(0.07 + 0.06 * R()), fx = Math.sin(dy), fz = Math.cos(dy); cA.dy = dy;      // (round 18: in at a shallower angle - the run-up close beside the runway, in the picture)
  cA.sh = [-7.1 - 0.4 * R(), z4 + 0.3];      // (the line of his body, flat on the floor: his right shoulder, 2.6 to the side of it, on the runway's edge - only the arm crosses it. Round 18: a stride further in than before, so his run-up to it is in the picture)
  const S = W(cA.sh[0], cA.sh[1]), P0 = V(S.x - fx * DIVE_L, 0, S.z - fz * DIVE_L); cA.p0 = [ST.cx - P0.x, P0.z];
  const g0 = [cA.p0[0] + fx * 2.7, cA.p0[1] - fz * 2.7];      // (where he gathers himself, a stride before it, still running)
  KC.push(at(m1 + 0.9, -11.8, -6.2), at(m1 + 1.45, -10.8, -2.6));
  const room = tD - 2.5 - (m1 + 1.95); SR.tS = room > 0 ? m1 + 1.95 + room * R() : -99;      // (his own feet: over before he comes up alongside for the dive)
  if (SR.tS > 0) KC.push(at(SR.tS - 0.12, -10.2 - 0.4 * R(), -1.2 - 0.8 * R()), at(SR.tS + 0.3, -11.0, -4.4), at(SR.tS + 0.78, -10.6, -3.0));
  // (round 18, the owner: the cause in the picture from the warning on - he comes up alongside a stride AHEAD of the rat and in
  // close to the runway, where the lens has him, then lets it draw level as he gathers himself and goes)
  if (tD - 1.45 > KC[KC.length - 1][0] + 0.35) KC.push(at(tD - 1.45, -8.6, 0.4 + 0.4 * R()));
  KC.push(at(tD - 1.2, -8.1, 0.9 + 0.5 * R()));
  KC.push([tD - 0.8, g0[0], g0[1], 0, -fx * 16.5, fz * 16.5]);
  // ---- the bearded one's way
  KH.push([rh, ...hB.home, 1]);
  if (F === 1) KH.push([rh + 0.3, 5.3, N + 46.8], [rel, 5.5, N + 47.0, 1], [rel + 0.4, ...hB.back, 1]);
  else KH.push([rh + 0.34, ...hB.back, 1]);
  const kh0 = KH[KH.length - 1][0], roomB = tB - 0.95 - kh0, hb1 = roomB > 1.5 ? kh0 + Math.min(0.3 + 0.35 * R(), roomB - 1.2) : kh0;
  if (hb1 > kh0) KH.push([hb1, hB.back[0] + 0.3, hB.back[1] + 0.6, 1]);                       // (the stare)
  SR.tK = hb1 + (tB - 0.95 - hb1) * (0.42 + 0.2 * R());                                         // (backing off: into the onion basket)
  KH.push([tB - 0.95, ...hB.s2, 1]);
  // (B1's own ground, as b1geo will find it for the middle lane: where the blow leaves him)
  const R0 = W(...hB.s2), Tm = W(0, z2), fS = V(Tm.x - R0.x, 0, Tm.z - R0.z).normalize(), RS = R0.clone().addScaledVector(fS, B1_SHUFFLE), fT = V(Tm.x - RS.x, 0, Tm.z - RS.z), dT = fT.length(); fT.divideScalar(dT || 1);
  const Rb = RS.clone().addScaledVector(fT, clamp(dT - B1_REACH, 1.0, 5.5) * 1.1); hB.rb = [ST.cx - Rb.x, Rb.z];
  // (after it at once, wide down its right side - a wild swing at it as he draws level, in the air, too late - past it, and down on
  // one knee, skidding, beside its way: B3)
  const tS0 = tC - 0.78, tp = tB + 0.85, zp = rzAt(tp) - 2.5, Dd = tS0 - tp, zS = (hB.b3[1] * Dd + 0.21 * zp) / (Dd + 0.21);
  KH.push([tB + 0.3, ...hB.rb, 1], [tB + 0.52, hB.rb[0] + 3.2, hB.rb[1] + 0.6], [tp, Math.max(hB.rb[0] + 4.5, 10.8), zp], [tS0, hB.b3[0], zS]); hB.skid = zS;      // (it runs past under his nose: he springs back out of its way - and after it)
  SR.fl.hb = [{ t: tp + (0.18 + 0.14 * R()) * Dd, pin: true, swipe: true, lat: 2.4 + 0.8 * R(), dz: 2.4 + 0.6 * R() }];
  KH.push([tC + 0.34, ...hB.b3, 1]);
  // (up and after it again, wide on its right, gaining - a last swing at it in the air - and in alongside it, over the young one's arm:
  // the trip. The arm is where perfCA's sweep has it then: its own numbers)
  SR.tT = tD + 0.02 + 0.05 * R();
  const u4 = clamp((SWEEP.t0 + (SR.tT - tD)) / SWEEP.len), thT = lerp(SWEEP.a0, SWEEP.a1, ease.inOutQuad(u4)), rch = 10.2, lb = [-fz, fx];
  const jx = S.x + lb[0] * 3.3, jz = S.z + lb[1] * 3.3, hx = jx + (fx * Math.cos(thT) + lb[0] * Math.sin(thT)) * rch, hz = jz + (fz * Math.cos(thT) + lb[1] * Math.sin(thT)) * rch;      // (from his right shoulder)
  cA.hand = [ST.cx - hx, hz]; const tripLat = cA.hand[0] + 1.25;                               // (his left foot onto the hand)
  const c2 = tC + 0.8 + Math.max(0, Math.min(0.3, SR.tT - 0.55 - tC - 0.8)) * R();
  SR.fl.hb.push({ t: c2, pin: true, swipe: true, lat: 3.6 + 0.8 * R(), dz: 3.6 + 0.6 * R() });      // (v77: wider and further behind him - plainly a miss off to the side, not a second thing on his lane half a second before the dive)
  KH.push(at(tC + 0.78, 10.6, -4.6), at(Math.max(tC + 1.1, SR.tT - 0.45), 8.8, -1.4), [SR.tT, tripLat, hz]);
}
layout();
const T_UP = 1.4;                            // the wind-up begins this long before the blow (the owner: ~1.4 s from visible cause to impact)

// the row: two hot-tempered men, both giving as good as they get (all recorded in lines.js: the bearded one speaks with the
// 'handA' voice - handA.row - the young one with 'handB' - handB.fight)
const A_ROW = ['MA COSA HAI FATTO?!', 'È TUTTO BRUCIATO!', 'IL SUGO! IL MIO SUGO!', 'SEI UN DISASTRO!', 'TI HO DETTO MILLE VOLTE!'];      // (the burnt pan: what have you done?! / it's all burnt! / the sauce! my sauce! / you're a disaster!)      // I told you a thousand times! / look at me when I talk to you! / you're a disaster! / what have you done?!
const B_ROW = ['NON È COLPA MIA!', 'E TU ALLORA?!', "MA CHE C'ENTRO IO?!", 'STAI ZITTO!'];      // (it's not my fault! ...)                          // shut up! / and what about you?! / how dare you?! / what's it got to do with me?!
const BEAT = 0.2, LEAD = 0.12, TURN = 1.65;       // seconds per shouted syllable; the breath before; one man's turn
const syll = (s) => clamp((s.match(/[AEIOUÈÉÙÀÒÌ]+/g) || []).length, 3, 6);

/**
 * game: the Game; X: { path, s, speed, cam, traffic, offAfter, seen } - the clip this section follows (its path, the s it ends
 * at, its speed, its play lens), the traffic clip whose people are still on their way when he leaves it, any of its threats
 * that would cross his way after it ends (switched off every run), and the clips during which the corridor's far end can be
 * in view (the storeroom's middle is on then, so it never pops in).
 * Returns { clips, update(g, dt), reset(), reroll(g), hazards, route, owns }.
 */
export function buildStoreroom(game, X) {
  const scene = game.scene, mouse = game.mouse, dir = game.director, SP = X.speed, CAM = X.cam;
  globalThis.__SR = SR;      // (for the probes in tools/)
  // THE LENSES: the approach pushes in through the doorway on the row (longer, a little lower, the rat at the bottom of the
  // frame); at the notice it goes up and out to the ROOM lens - higher, wider, looking down the room - so that a man planted
  // beside the way ahead of the rat is a whole figure from his wind-up to his blow
  const APPROACH = { ...CAM, dist: 23.75, height: 15.6, ahead: 60, lookY: 1.3, fovH: 27, vmax: 64, follow: 0.6 };
  const ROOM = { ...CAM, dist: 25, height: 29.7, ahead: 20, lookY: -0.9, fovH: 50, vmax: 88, follow: 0.7 };

  // ================================================================== the route: on exactly from where the traffic leaves him
  const f0 = X.path.at(X.s, {});
  const Z_RUN_END = 270;                               // the run ends here; the gap cine takes him the last few bounds
  const PR_ = new Path([{ x: f0.x, z: f0.z }, { x: f0.x + f0.fx * 9.5, z: f0.z + f0.fz * 9.5, r: 30 }, { x: ST.cx, z: 46, r: 30 }, { x: ST.cx, z: Z_RUN_END + 30 }]);
  const sAtZ = (z) => { for (let s = 0; s < PR_.length; s += 0.1) if (PR_.at(s, _f).z >= z) return s; return PR_.length; };
  const S_END = sAtZ(Z_RUN_END), S_STORE = sAtZ(90);
  { const a = PR_.at(0, _f); console.assert(Math.abs(a.x - f0.x) < 0.05 && Math.abs(a.z - f0.z) < 0.05 && Math.abs(a.heading - f0.heading) < 0.01, 'storeroom: the route must start at the traffic end pose'); }

  // ================================================================== the set
  const SET = buildStoreroomSet(); scene.add(SET.root); SET.root.visible = false;
  for (const p of SET.practicals) game.app.lights?.practicals.push({ ...p, color: new THREE.Color(p.color), base: p.intensity, seed: Math.random() * 100, next: 99 });
  // (THE FACES: the pendant lamps are straight overhead - under them a brow shades the whole face. The warm floor throws light
  // back up: a soft bounce from well under the floor (far from every hand and face: nothing near it burns out; the floor
  // itself faces away from it) down the middle of the room, where the two of them face the rat, so their faces read like the chef's)
  for (const z of [166, 198, 230, 258]) game.app.lights?.practicals.push({ x: ST.cx, y: -26, z, color: new THREE.Color(0xffb070), base: 2400, intensity: 2400, flicker: 0, seed: 1, next: 99, keep: true, group: 'store' });
  game.app.kitchen?.fx?.wet?.push(...SET.wet);
  // the kitchen's merged meshes (never frustum-culled): off while the lens is through the door (the kitchen is all behind it);
  // the corridor's off once the lens is in the storeroom. The storeroom's middle (shell, floor, lamps: all a view down the
  // corridor can show of it) is on whenever the corridor's end can be in the picture; its walls' dressing and the two men
  // (outside that view from the kitchen) come on when the lens passes the kitchen door.
  const K = game.app.kitchen?.root, named = (n) => K?.getObjectByName(n);
  const kitchenOnly = K ? [named('shell'), named('big'), named('small'), named('foliage'), named('cloth'), ...K.children.filter((o) => !o.name && o !== game.app.kitchen.fx?.rays?.mesh)].filter(Boolean) : [];
  const corridorOnly = [named('corridor'), named('corridorBig')].filter(Boolean);
  let mine = false, seen = false;
  const setVis = (camZ) => {
    const inK = camZ < 24.5, inS = camZ > 150;
    for (const o of kitchenOnly) o.visible = inK;
    for (const o of corridorOnly) o.visible = !inS;
    SET.root.visible = true; SET.walls.visible = !inK;
  };
  const restoreVis = () => { for (const o of kitchenOnly) o.visible = true; for (const o of corridorOnly) o.visible = true; };

  // ================================================================== the two men
  const hb = game.cast.handB(), ca = game.cast.cookA();      // the bearded one (the pin) / the young round one (bare hands)
  for (const h of [hb, ca]) { scene.add(h.root); h.root.visible = false; h.root.rotation.order = 'YXZ'; }
  hb.tag = 'screamer'; ca.tag = 'shoutsBack';
  // THE PIN: plain matte wood (his own, not the kitchen's: a mid beech, no sheen, a dull rim - under a lamp it never glows)
  const PIN_MAT = (() => {
    const m = makeFacetDyn({ envMapIntensity: 0.45 }), ob = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      ob(sh, r); sh.uniforms.uFPop = { value: 0.9 }; sh.uniforms.uFRim = { value: 0.18 }; sh.uniforms.uFLift = { value: 0.02 }; sh.uniforms.uFSat = { value: 1.0 };
      // (and whatever a lamp does to it, never into the bloom: the bloom takes what is over its threshold less its knee, 1.8 - 0.6 here)
      sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = min(gl_FragColor.rgb, vec3(1.1));');
    };
    m.customProgramCacheKey = () => 'facetdyn-matte' + m.side; return m;
  })();
  const pin = (() => {
    const b = new FacetBuilder(), Lb = 1.5, rb = 0.5, H = Math.PI / 2;
    b.fadd(F.lathe([[0, -Lb], [rb * 0.86, -Lb], [rb, -Lb + 0.22], [rb * 1.04, 0], [rb, Lb - 0.22], [rb * 0.86, Lb], [0, Lb]], 7), { rot: [0, 0, -H], color: 0x8a6644, rough: 1, tone: 0.08 });
    for (const sx of [-1, 1]) b.fadd(F.lathe([[0.1, 0], [0.13, 0.12], [0.22, 0.4], [0.15, 0.75], [0.23, 0.98], [0.12, 1.14], [0, 1.16]], 5), { pos: [sx * Lb, 0, 0], rot: [0, 0, -sx * H], color: 0x5f4129, rough: 1, tone: 0.08 });
    const m = b.mesh(PIN_MAT); m.castShadow = true; m.scale.setScalar(TS.k); m.visible = false; m.name = 'storePin'; scene.add(m); return m;
  })();
  // THE PAN (what the row is about: the bearded one's sauce, burnt black in it): a small iron saucepan, its long handle in the
  // young one's left fist. Its own frame: +x from the handle to the bowl, +y its open top.
  const PAN_S = 0.66;      // (a small saucepan: on the floor it covers his lane, not the next one)
  const pan = (() => {
    const b = new FacetBuilder(), H = Math.PI / 2;
    b.fadd(F.lathe([[0, 0], [1.3, 0], [1.5, 0.18], [1.56, 1.3], [1.42, 1.3], [1.36, 0.3], [0, 0.26]], 8), { color: 0x3b3531, rough: 0.9, tone: 0.1 });
    b.fadd(F.lathe([[0, 0.34], [0.9, 0.36], [1.34, 0.3]], 7), { color: 0x1c0d08, rough: 1, tone: 0.2 });          // (the sauce: a black crust)
    b.fadd(F.cyl(0.15, 0.2, 2.9, 5, true), { pos: [-2.85, 1.05, 0], rot: [0, 0, H], color: 0x2a2624, rough: 0.9, tone: 0.08 });
    const m = b.mesh(PIN_MAT); m.castShadow = true; m.scale.setScalar(TS.k * PAN_S); m.visible = false; m.name = 'storePan'; scene.add(m); return m;
  })();
  // THE ONION BASKET on its stool by the bearded one's side of the room: he backs into it, it goes over, the onions roll away to the wall
  const BK = (() => {
    const mk = (f) => { const b = new FacetBuilder(); f(b); const m = b.mesh(PIN_MAT); m.castShadow = false; m.scale.setScalar(TS.k); return m; };
    const g = new THREE.Group(); g.visible = false; g.name = 'storeBasket'; scene.add(g);
    const stool = mk((b) => b.fadd(F.cyl(1.25, 1.45, 2.0, 4, true), { pos: [0, 1.0, 0], rot: [0, Math.PI / 4, 0], color: 0x6b4526, rough: 1, tone: 0.15 })); g.add(stool);
    const bas = mk((b) => b.fadd(F.lathe([[0, 0], [1.2, 0], [1.7, 1.2], [1.56, 1.2], [1.1, 0.14], [0, 0.12]], 7), { color: 0xa87a40, rough: 1, tone: 0.2 })); g.add(bas);
    const on = []; for (let i = 0; i < 6; i++) { const m = mk((b) => b.fadd(F.ico(0.5, 1), { scale: [1, 0.86, 1], color: i % 2 ? 0xc98a3c : 0xb06a2a, rough: 0.7, tone: 0.2 })); g.add(m); on.push(m); }
    return { g, stool, bas, on, p: V() };
  })();
  /** the basket's little scene, x seconds after he hits it (x < 0: it stands there, full) */
  const basket = (x) => {
    const k = TS.k, top = 2.0 * k, tip = 1.45 * smooth(x / 0.28), fall = smooth((x - 0.1) / 0.3);
    BK.bas.position.set(1.4 * k * fall, lerp(top, 1.5 * k, fall) * (1 - 0.0 * fall) - (top - 0.0) * 0 - lerp(0, 1.5 * k - 0.9 * k, smooth((x - 0.25) / 0.2)), 0); BK.bas.rotation.set(0, 0, -tip - 0.25 * smooth((x - 0.25) / 0.2));
    BK.on.forEach((m, i) => {
      const a = -0.5 + i * 0.42, v = (9 + 3.1 * ((i * 7) % 5)) * k * 0.5, t = Math.max(0, x - 0.08 - 0.03 * i), run = v * (1 - Math.exp(-1.5 * t)) / 1.5;
      const hx = (i % 3 - 1) * 0.55 * k, hz = (i < 3 ? -0.4 : 0.4) * k, r = 0.5 * k * 0.86, drop = smooth(t / 0.3);
      m.position.set(hx + Math.cos(a) * run, lerp(top + 0.5 * k + (i % 2) * 0.5, r + 0.9 * Math.abs(Math.sin(t * 9)) * Math.exp(-2.4 * t), drop), hz + Math.sin(a) * run + 0.5 * run);
      m.rotation.set(run * 0.7, i, -run * 0.9);
    });
  };
  const PAN_GRIP = 3.0 * TS.k * PAN_S, PAN_Y = 1.05 * TS.k * PAN_S, PAN_H = 1.3 * TS.k * PAN_S, _pu = V(), _pq = new THREE.Quaternion();
  const PIN_GRIP = 2.08 * TS.k, PIN_GAP = 1.45, PIN_R = 0.5 * TS.k, PIN_HALF = 1.5 * TS.k;      // (the fist round the handle to the barrel's middle; the other fist a fist's width nearer it, round the barrel's end; the barrel)
  const armLen = (h) => (h.UP + h.FORE + 1.6 * (h.opt.handScale || 0.78)) * h.opt.scale;
  const armFrame = (h, side) => { const a = h.j.arms[side > 0 ? 0 : 1]; a.sh.updateWorldMatrix(true, false); _sh.setFromMatrixPosition(a.sh.matrixWorld); const ry = h.root.rotation.y; _fw.set(Math.sin(ry), 0, Math.cos(ry)); _lb.set(_fw.z, 0, -_fw.x).multiplyScalar(side); };
  const forearm = (h, side) => { const a = h.j.arms[side > 0 ? 0 : 1]; a.el.updateWorldMatrix(true, false); a.hand.updateWorldMatrix(true, false); _E.setFromMatrixPosition(a.el.matrixWorld); _H.setFromMatrixPosition(a.hand.matrixWorld); return _fa.copy(_H).sub(_E).normalize(); };
  /** an arm onto a spot, as an arm works: the rig's two-bone solve (the collar bone, the elbow out towards `pole`), then the upper
   *  arm turned in its socket so that the elbow is a hinge folding the forearm FORWARD - towards the upper arm's front, the only
   *  way an elbow folds - whatever the solve's own roll was (the hand ends where it was) */
  const _ra = V(), _rb = V(), _rc = V(), _rd = V(), _rx = V(), _rq = new THREE.Quaternion(), _rq2 = new THREE.Quaternion();
  const reachArm = (h, side, target, pole) => {
    h.reach(side, target, pole);
    const a = h.j.arms[side > 0 ? 0 : 1], S = side > 0 ? 'L' : 'R';
    _ra.copy(DOWN).applyQuaternion(a.sh.quaternion);                                   // the upper arm (in the collar's frame)
    _rb.copy(DOWN).applyQuaternion(a.el.quaternion).applyQuaternion(a.sh.quaternion);  // the forearm
    // (the upper arm's front: the side the forearm folds to; nearly straight, away from where the elbow points - the pole's side -
    // so a straight arm never flips its roll)
    _rc.copy(_rb).addScaledVector(_ra, -_ra.dot(_rb));
    if (_rc.length() < 0.12) { _rx.copy(pole).applyMatrix4(_m4.copy(a.sh.parent.matrixWorld).invert()).sub(a.sh.position); _rx.addScaledVector(_ra, -_ra.dot(_rx)).negate(); if (_rx.lengthSq() > 1e-6) { if (_rx.dot(_rc) < 0 && _rc.length() > 0.03) _rx.negate(); _rc.copy(_rx); } }
    if (_rc.lengthSq() < 1e-8) return; _rc.normalize();
    const flex = Math.acos(clamp(_ra.dot(_rb), -1, 1)), fs = Math.sign(_rb.dot(_rc)) || 1;      // (the forearm folds to the front: fs = 1)
    _rd.copy(_ra).negate(); _rx.crossVectors(_rd, _rc); _m4.makeBasis(_rx, _rd, _rc); a.sh.quaternion.setFromRotationMatrix(_m4);
    a.el.quaternion.setFromAxisAngle(X1, fs > 0 ? -flex : -Math.min(flex, 0.05));      // (never back past straight)
    const B = h.B; for (const [hh, jj] of [[B['shH' + S], a.sh], [B['elH' + S], a.el]]) hh.quaternion.copy(hh.userData.rest).slerp(jj.quaternion, 0.5);
    a.el.updateWorldMatrix(true, true);
  };
  /** a hand turned to a world orientation q as a forearm and a wrist can: the turn about the forearm's own length goes into the
   *  forearm (the elbow bone's roll, within maxRoll of where the arm left it), what is left is the wrist's bend (within maxDev) */
  const _hq = new THREE.Quaternion(), _hw = new THREE.Quaternion(), _hd = new THREE.Quaternion(), _ht = new THREE.Quaternion(), _hp = new THREE.Quaternion();
  const turnHand = (h, side, qWant, maxDev = 1.0, maxRoll = 1.7) => {
    const a = h.j.arms[side > 0 ? 0 : 1], hand = a.hand, fa = forearm(h, side);
    hand.quaternion.copy(hand.userData.rest); hand.updateWorldMatrix(true, false); hand.getWorldQuaternion(_hq);
    _hd.copy(_hq).invert().premultiply(qWant);                                          // the turn wanted (world): qWant * rest^-1
    const d = _hd.x * fa.x + _hd.y * fa.y + _hd.z * fa.z, tw = wrap(2 * Math.atan2(d, _hd.w));   // (its twist about the forearm, signed)
    _ht.setFromAxisAngle(fa, clamp(tw, -maxRoll, maxRoll));
    a.el.getWorldQuaternion(_hw); a.el.parent.getWorldQuaternion(_hp);
    a.el.quaternion.copy(_hp.invert().multiply(_ht.multiply(_hw))); a.el.updateWorldMatrix(false, true);
    hand.getWorldQuaternion(_hq);
    const ang = _hq.angleTo(qWant); _hw.copy(qWant); if (ang > maxDev) _hw.copy(_hq).slerp(qWant, maxDev / ang);
    hand.parent.getWorldQuaternion(_hp); hand.quaternion.copy(_hp.invert().multiply(_hw)); hand.updateWorldMatrix(false, true);
    return _hw;
  };
  /** a fist closed round the pin, the thumb up it towards the barrel (the same way in either hand, always: it never turns round
   *  in the fist): the handle across the palm, the fingers on from the forearm; the handle kept off the forearm's line by `stiff`.
   *  place: the pin goes where this fist has it. Returns the pin's real way. */
  const fistOn = (h, side, pdWant, maxDev = 1.0, place = true, stiff = 0.3, obj = pin, grip = PIN_GRIP, up = null) => {
    const fa = forearm(h, side), a = h.j.arms[side > 0 ? 0 : 1], ts = side > 0 ? -1 : 1;     // (the thumb: local -x on the left hand, +x on the right)
    _x.copy(pdWant).multiplyScalar(ts); _x.addScaledVector(fa, -_x.dot(fa) * stiff).normalize();
    _y.copy(fa).addScaledVector(_x, -fa.dot(_x)).normalize().negate();
    _z.crossVectors(_x, _y); _m4.makeBasis(_x, _y, _z); _rq2.setFromRotationMatrix(_m4);
    const q = turnHand(h, side, _rq2, maxDev), pd = _pd.set(ts, 0, 0).applyQuaternion(q);
    if (place) {
      a.hand.localToWorld(_H.set(0, -1.7, 0.45)); obj.position.copy(_H).addScaledVector(pd, grip);
      if (up) { _x.copy(pd); _y.copy(up).addScaledVector(_x, -up.dot(_x)).normalize(); _z.crossVectors(_x, _y); obj.quaternion.setFromRotationMatrix(_m4.makeBasis(_x, _y, _z)); }      // (its own up kept: a pan is carried level)
      else obj.quaternion.setFromUnitVectors(X1, pd);
    }
    return pd;
  };
  /** both fists on the pin like a club: the left round the handle at its end (at Hl), the right round the barrel's end just
   *  above it (join: how far the right hand has come to it from `from`, where it hung) */
  const _pa = V(), _jr = V(), _je = V();
  const clubGrip = (h, Hl, pd, poleL, poleR, join = 1, from = null, maxDev = 1.3, stiff = 0.22) => {
    reachArm(h, 1, Hl, poleL); _pa.copy(fistOn(h, 1, pd, maxDev, true, stiff));
    if (join <= 0.001) { resetHand(h, -1); return; }
    _b.copy(pin.position).addScaledVector(_pa, -(PIN_GRIP - PIN_GAP));
    _jr.copy(from && join < 1 ? _je.lerpVectors(from, _b, join) : _b);
    reachArm(h, -1, _jr, poleR);
    fistOn(h, -1, _pa, 1.2, false, 0.1);
    if (join > 0.5) {      // (once more: the middle of the fist itself onto the pin)
      h.j.arms[1].hand.localToWorld(_je.set(0, -1.7, 0.45)).sub(_b); if (_je.length() > 1.5) _je.setLength(1.5);
      _jr.addScaledVector(_je, -1); reachArm(h, -1, _jr, poleR); fistOn(h, -1, _pa, 1.2, false, 0.1);
    }
    h.pose.gripR = Math.max(h.pose.gripR, join);
  };
  // ---- THE LEGS. Solved BEFORE apply() into the pose's own angles (the apron follows the thigh): a foot put on a spot - two
  // bones, the knee a hinge that only ever folds one way - then after apply() (feet()) the thigh's turn-out and the foot itself,
  // flat on the floor (or pitched toe-down: the heel up / the toes tucked under). The men's own units: thigh 5.4, shin 5.2, the
  // ankle 0.7 over a flat sole (x his scale in the world).
  const LEG_A = 5.4, LEG_B = 5.2, ANK = 0.7;
  const _lt = V(), _qk = new THREE.Quaternion(), _qf = new THREE.Quaternion(), _ef = new THREE.Euler(), _fk2 = V();
  const FEET = new Map();
  const feetOf = (h) => { let r = FEET.get(h); if (!r) FEET.set(h, r = [null, null]); return r; };
  /** where apply() will put the hips (and with fk the legs, as the pose has them): call once the pose is final, before legTo */
  const preHips = (h, fk = true) => {
    const p = h.pose, j = h.j; j.hips.position.y = h.HIP + p.y; j.hips.rotation.set(p.lean, p.turn, p.tilt, 'YXZ');
    const rec = feetOf(h);
    if (fk) for (const l of j.legs) { const Lf = l.s > 0; l.hip.rotation.set(-(Lf ? p.lLp : p.lRp), rec[Lf ? 0 : 1]?.yo || 0, l.s * (Lf ? p.lLs : p.lRs)); l.knee.rotation.set(Lf ? p.lLk : p.lRk, 0, 0); l.ankle.rotation.set(-(Lf ? p.lLa : p.lRa), 0, 0); }
    j.hips.updateWorldMatrix(true, true);
  };
  const ankleAt = (h, side, out) => { const l = h.j.legs[side > 0 ? 0 : 1]; l.ankle.updateWorldMatrix(true, false); return out.setFromMatrixPosition(l.ankle.matrixWorld); };
  /** the ankle's height over the floor with the foot pitched toe-down by `toe` (on the ball of the foot: reach 2.3; on the toes' tips: 3.1) */
  const ankH = (h, toe, reach = 2.3) => (ANK * Math.cos(toe) + reach * Math.sin(toe)) * h.opt.scale;
  /** o: { w (0..1, from the pose's own leg), out (the thigh turned out), toe, yaw (the foot's way: default his own, a little out) } */
  const legTo = (h, side, T, o = {}) => {
    const w = o.w ?? 1, i = side > 0 ? 0 : 1, rec = feetOf(h);
    if (w <= 0.001) { rec[i] = null; return; }
    const l = h.j.legs[i], K = i ? 'lR' : 'lL', P = h.pose;
    _lt.copy(T).applyMatrix4(_m4.copy(h.j.hips.matrixWorld).invert()).sub(l.hip.position);
    const yo = side * (o.out ?? 0.1), c = Math.cos(yo), s = Math.sin(yo);
    const tx = _lt.x * c - _lt.z * s, tz = _lt.x * s + _lt.z * c, ty = _lt.y;           // (in the frame of the turned-out thigh)
    const d = clamp(Math.hypot(tx, ty, tz), 1.5, LEG_A + LEG_B - 0.04);
    const th = Math.acos(clamp((d * d - LEG_A * LEG_A - LEG_B * LEG_B) / (2 * LEG_A * LEG_B), -1, 1));
    const vy = -LEG_A - LEG_B * Math.cos(th), vz = -LEG_B * Math.sin(th);
    const phi = Math.atan2(tx, -ty), pitch = -wrap(Math.atan2(tz, -Math.hypot(tx, ty)) - Math.atan2(vz, vy));
    P[K + 'p'] = lerp(P[K + 'p'], pitch, w); P[K + 's'] = lerp(P[K + 's'], side * phi, w); P[K + 'k'] = lerp(P[K + 'k'], th, w);
    const pr = rec[i];
    rec[i] = o.foot === false ? (pr ? { ...pr } : { yo: yo * w, toe: null, yaw: null, w: 0 }) : { yo: lerp(pr ? pr.yo : 0, yo, w), toe: lerp(pr && pr.toe !== null ? pr.toe : 0, o.toe ?? 0, w), yaw: o.yaw ?? (pr ? pr.yaw : null), w: Math.max(pr ? pr.w : 0, w) };
  };
  /** standing: both feet put down flat on the floor under where the pose has them (after preHips) */
  const ground = (h, w) => { if (w <= 0.001) return; const ay = h.root.position.y + ANK * h.opt.scale; for (const side of [1, -1]) { ankleAt(h, side, _fk2); _fk2.y = ay; legTo(h, side, _fk2, { w }); } };
  /** moving (a walk, a run): no foot ever through the floor - the knee takes it (after preHips) */
  const _fv = V(), _fq = new THREE.Quaternion();
  const floorClamp = (h, w = 1) => {
    if (w <= 0.001) return; const s = h.opt.scale, y0 = h.root.position.y;
    for (const side of [1, -1]) {
      const l = h.j.legs[side > 0 ? 0 : 1], f = feetOf(h)[side > 0 ? 0 : 1]; ankleAt(h, side, _fk2); l.ankle.getWorldQuaternion(_fq); _fv.set(0, 0, 1).applyQuaternion(_fq);
      const bf = Math.asin(clamp(-_fv.y, -1, 1)), b = f && f.toe !== null ? lerp(bf, f.toe, f.w) : bf, need = y0 + s * (b >= 0 ? 0.7 * Math.cos(b) + 3.1 * Math.sin(b) : 0.7 * Math.cos(b) - 1.45 * Math.sin(b));
      if (_fk2.y < need - 0.03) { _fk2.y = need; legTo(h, side, _fk2, { w, out: f ? f.yo * side : 0, foot: false }); }
    }
  };
  /** after apply(): the thighs' turn-out and the feet */
  const feet = (h) => {
    const rec = feetOf(h);
    for (let i = 0; i < 2; i++) {
      const f = rec[i]; if (!f) continue; rec[i] = null;
      const l = h.j.legs[i], S = i ? 'R' : 'L', side = i ? -1 : 1;
      if (f.yo) { l.hip.rotation.y = f.yo; const hH = h.B['hipH' + S]; hH.quaternion.copy(hH.userData.rest).slerp(l.hip.quaternion, 0.5); }
      if (f.toe === null) continue;
      l.knee.getWorldQuaternion(_qk);
      _qf.setFromEuler(_ef.set(f.toe, f.yaw ?? h.root.rotation.y + side * 0.14, 0, 'YXZ'));
      _qa.copy(l.ankle.quaternion); l.ankle.quaternion.copy(_qk.invert().multiply(_qf)); if (f.w < 1) l.ankle.quaternion.copy(_qa.slerp(l.ankle.quaternion, f.w));
    }
  };
  /** a value along keys [[x, v], ...] (x rising), eased between them, held beyond the ends */
  const kf = (x, K) => { if (x <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (x <= K[i][0]) { const u = (x - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return lerp(K[i - 1][1], K[i][1], u * u * (3 - 2 * u)); } return K[K.length - 1][1]; };
  /** an open hand slapped flat: the fingers along `fingers`, the palm down */
  const flatHand = (h, side, fingers) => { _y.copy(fingers).setY(0).normalize().negate(); _x.crossVectors(_y, DOWN).normalize(); _z.crossVectors(_x, _y); _m4.makeBasis(_x, _y, _z); return turnHand(h, side, _rq2.setFromRotationMatrix(_m4), 1.2); };
  const resetHand = (h, side) => { const a = h.j.arms[side > 0 ? 0 : 1]; a.hand.quaternion.copy(a.hand.userData.rest); };
  const turnTo = (h, yaw, dt, k = 10, max = 7.5) => { const r = h.root, d = wrap(yaw - r.rotation.y) * (1 - Math.exp(-k * dt)), m = max * dt; r.rotation.y += clamp(d, -m, m); };      // (never faster than a quick pivot)
  const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
  /** where a man is on a run from P to Q (lat, z pairs) via the flank line `flank` (lat), for u 0..1 (eased in and out) */
  // (quick: off at once - away after a blow, before the lens draws level with him)
  const along = (P, Q, flank, u, o, quick = false) => {
    u = clamp(u); const e = quick ? (u < 0.12 ? u * u / 0.24 : u - 0.06) / 0.94 : ease.inOutQuad(u);
    const m = [flank ?? (P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2], a = (1 - e) * (1 - e), b = 2 * e * (1 - e), c = e * e;
    return W(a * P[0] + b * m[0] + c * Q[0], a * P[1] + b * m[1] + c * Q[1], o);
  };
  const M = { hb: { ph: 0, prev: V(), had: false, v: 0 }, ca: { ph: 0, prev: V(), had: false, v: 0 }, rz: -1e9 };
  /** the legs of a man moving from where he was last frame to p: a walk, or a run once he is going (by the ground covered) */
  const locomote = (h, st, p, dt, face = true) => {
    const r = h.root, dx = st.had ? p.x - st.prev.x : 0, dz = st.had ? p.z - st.prev.z : 0, d = Math.hypot(dx, dz), v = dt > 1e-4 ? d / dt : 0;
    st.v += (v - st.v) * (1 - Math.exp(-10 * dt)); st.prev.copy(p); st.had = true; r.position.copy(p);
    const run = smooth((st.v - 18) / 8), go = smooth((st.v - 1.5) / 4); st.run = run;
    if (go > 0.01) {
      if (run > 0.5) { st.ph += d * TAU / 30; HP.run(h.pose, st.ph, 0.45 + 0.55 * clamp(st.v / 45)); h.pose.y -= 0.35 * run; }
      else { const bk = dx * Math.sin(r.rotation.y) + dz * Math.cos(r.rotation.y) < 0 ? -1 : 1; st.ph += bk * d * TAU / 17; HP.walk(h.pose, st.ph, 0.5 + 0.5 * clamp(st.v / 16), bk > 0 ? 1 : 0.3); }      // (backing off: the steps go backwards)
      if (face && d > 1e-3) turnTo(h, Math.atan2(dx, dz), dt, 8);
    }
    return go;
  };

  /** PLANTED FEET: a foot that is down stays where it came down - whatever the cycle or the body over it does - until the
   *  pose lifts it; if the body gets too far from it (a turn, a shift of weight, a shove) it is picked up and put down under him:
   *  a step. Over a stand or a walk (a run's feet are matched to the ground it covers). Call when the pose's legs are final. */
  const _lk = V();
  const stick = (h, st, dt, hold = false) => {      // (hold: a stance is about to place the feet itself - what the pose's raw legs do meanwhile lifts nothing)
    const s = h.opt.scale, fy = h.root.position.y + ANK * s, K = st.lk || (st.lk = [0, 1].map(() => ({ on: false, p: V(), f: V(), rp: V(), c: V(), d: V(), u: 1, r: 1, yaw: 0 })));
    preHips(h, true); const far = (st.run || 0) > 0.5 ? 1e9 : (2.4 + 0.13 * st.v) * s;      // (at a run the stride itself picks the feet up)
    for (const side of [1, -1]) {
      const i = side > 0 ? 0 : 1, Lk = K[i]; ankleAt(h, side, _fk2);
      if (hold && !Lk.on) { Lk.on = true; Lk.r = 1; Lk.f.copy(Lk.c); Lk.d.set(Lk.c.x, fy, Lk.c.z); Lk.p.copy(Lk.d); Lk.u = Math.min(Lk.u, 0.5); }      // (a foot in the air comes down where it is)
      if (hold && Lk.on) { if (Lk.u < 1) { Lk.u = Math.min(1, Lk.u + dt / 0.17); const e = smooth(Lk.u); _lk.lerpVectors(Lk.f, Lk.d, e); _lk.y = fy + 1.8 * s * Math.sin(Math.PI * Lk.u); if (Lk.u >= 1) Lk.p.copy(Lk.d); } else _lk.copy(Lk.p); Lk.c.copy(_lk); legTo(h, side, _lk, { w: 1, yaw: Lk.yaw, out: 0.1 }); continue; }
      if (_fk2.y - fy > (Lk.on ? 0.8 : 0.3) * s) {
        // (the pose lifts it: it comes up from where it stood and goes to where the pose has it - over a tenth of a second, not at once)
        if (Lk.on) { Lk.on = false; Lk.r = 0; Lk.rp.copy(Lk.c); Lk.u = 1; }
        if (Lk.r < 1) { Lk.r = Math.min(1, Lk.r + dt / 0.1); const e = smooth(Lk.r); _lk.lerpVectors(Lk.rp, _fk2, e * e); _lk.y = lerp(Lk.rp.y, _fk2.y, smooth(Math.min(1, 2.5 * Lk.r))); Lk.c.copy(_lk); legTo(h, side, _lk, { w: 1 - e * e, yaw: Lk.yaw, out: 0.1 }); }
        continue;
      }
      _fk2.y = fy; const yw = h.root.rotation.y + side * 0.14, d = Math.hypot(_fk2.x - Lk.p.x, _fk2.z - Lk.p.z);
      if (!Lk.on) {      // (coming down: from where the foot really is - a step, if the pose has it somewhere else - never a jump)
        Lk.on = true; Lk.p.copy(_fk2); Lk.yaw = yw;
        if (Lk.r < 1 || Math.hypot(Lk.c.x - _fk2.x, Lk.c.z - _fk2.z) > 0.4 * s) { Lk.f.copy(Lk.c); Lk.f.y = fy; Lk.d.copy(_fk2); Lk.u = 0; } else Lk.u = 1;
        Lk.r = 1;
      } else if (d > 24 * s) { Lk.p.copy(_fk2); Lk.u = 1; Lk.yaw = yw; }      // (only a cut puts it down somewhere else at once)
      else if (Lk.u >= 1 && d > far && K[1 - i].u >= 1) { Lk.f.copy(Lk.p); Lk.d.copy(_fk2); Lk.u = 0; }
      if (Lk.u >= 1) { const l = h.j.legs[i]; l.hip.updateWorldMatrix(true, false); _lk.setFromMatrixPosition(l.hip.matrixWorld); if (_lk.distanceTo(Lk.p) > (LEG_A + LEG_B) * s * 1.01) { Lk.f.copy(Lk.p); Lk.d.copy(_fk2); Lk.u = 0; } }      // (left behind: it comes up and after him)
      if (Lk.u < 1) {
        // (a step: from where it stood to where the pose would have it - that place followed smoothly, so a change of pose under
        // him never jerks the foot in the air)
        Lk.d.lerp(_fk2, 1 - Math.exp(-14 * dt)); Lk.u = Math.min(1, Lk.u + dt / 0.17); const e = smooth(Lk.u); _lk.lerpVectors(Lk.f, Lk.d, e); _lk.y = fy + 1.8 * s * Math.sin(Math.PI * Lk.u);
        Lk.yaw += wrap(yw - Lk.yaw) * e; if (Lk.u >= 1) Lk.p.copy(Lk.d);
      } else _lk.copy(Lk.p);
      Lk.c.copy(_lk); legTo(h, side, _lk, { w: 1, yaw: Lk.yaw, out: 0.1 });
    }
    preHips(h, true);
  };
  /** a blow's own stance has his feet: they are down where it put them (so they stay there as it lets go of them) */
  const stuck = (h, st) => { if (!st.lk) return; const fy = h.root.position.y + ANK * h.opt.scale; preHips(h, true); for (const side of [1, -1]) { const Lk = st.lk[side > 0 ? 0 : 1]; ankleAt(h, side, Lk.p); Lk.p.y = fy; Lk.c.copy(Lk.p); Lk.on = true; Lk.u = 1; Lk.yaw = feetOf(h)[side > 0 ? 0 : 1]?.yaw ?? h.root.rotation.y + side * 0.14; } };
  /** NO SKATING, whatever the blends above did: a foot that was down last frame and is still down (its ankle within a hair of the
   *  floor) may not slip more than a little (MAXS) along the floor in a frame - a stance switching under it, a cycle running ahead of
   *  it: it is held, and lets go only when the pose lifts it. (Not in a dive or a fall or a skid: those slide on purpose.) */
  const MAXS = 0.3, _ak = V();
  const antiSkate = (h, st, on = true) => {
    const s = h.opt.scale, fy = h.root.position.y + ANK * s, A = st.ak || (st.ak = [{ on: false, p: V() }, { on: false, p: V() }]);
    preHips(h, true);
    for (const side of [1, -1]) {
      const a = A[side > 0 ? 0 : 1]; ankleAt(h, side, _ak); const down = on && _ak.y - fy < 0.3 * s;
      if (down && a.on) { const dx = _ak.x - a.p.x, dz = _ak.z - a.p.z, d = Math.hypot(dx, dz); if (d > MAXS) { _ak.x = a.p.x + dx * MAXS / d; _ak.z = a.p.z + dz * MAXS / d; legTo(h, side, _ak, { w: 1, foot: false }); preHips(h, true); ankleAt(h, side, _ak); } }
      a.on = down; a.p.copy(_ak);
    }
  };
  /** a foot stepped into a stance: from where it stands (its lock) to the spot, lifted on its way (e: 0..1 its own progress; w: how
   *  much the stance has him) - so a stance never drags a foot along the floor */
  const _stp = V(); let FRAME = 0;
  const stepTo = (h, st, side, spot, e, w, o) => { const i = side > 0 ? 0 : 1, L = st.lk && st.lk[i], s = h.opt.scale; if (!L) { legTo(h, side, spot, { ...o, w }); return; } const F = st.sf || (st.sf = [V(), V()]), N = st.sfN || (st.sfN = [-9, -9]); if (e <= 1e-4 || N[i] < FRAME - 1) F[i].copy(L.c); N[i] = FRAME; _stp.lerpVectors(F[i], spot, e); _stp.y = lerp(F[i].y, spot.y, e) + 1.3 * s * Math.sin(Math.PI * e); legTo(h, side, _stp, { ...o, w }); };      // (from where the foot was when it set off)
  /** the fright: his free hand shoots out and takes hold of the other one's arm (k: there and back) */
  const _ge = V(), _gp = V();
  const grab = (h, o, k) => {
    if (k <= 0.01) return; h.handPos(-1, _hpR); let best = 1e9;
    for (const a of o.j.arms) { a.el.updateWorldMatrix(true, false); _gp.setFromMatrixPosition(a.el.matrixWorld); const d = _gp.distanceTo(_hpR); if (d < best) { best = d; _ge.copy(_gp); } }
    _ge.y += 1.2; _gp.lerpVectors(_hpR, _ge, k); armFrame(h, -1); _q.copy(_sh).addScaledVector(_lb, 6); _q.y -= 5;
    reachArm(h, -1, _gp, _q); h.pose.gripR = Math.max(h.pose.gripR, k);
  };
  // ---- THE ROW, on the play clock (it never stops or skips: from the kitchen, down the corridor, to the notice). Not a loop: a
  // table drawn per run - who speaks when (now one cuts in on the other, now a breath, now a silence, now the same man goes on),
  // and each man's own gestures from a pool (never the same twice running), their timing, size and order his own: never in step
  const roll = { a: A_ROW.slice(), b: B_ROW.slice() };
  const ROW = { turns: [], g: [[], []], ph: [0, 1, 2, 3, 4, 5, 6, 7] };      // g[0]: the bearded one's gestures, g[1]: the young one's
  const POOL = [
    { talk: ['point', 'up', 'forehead', 'lean', 'stepIn', 'chop', 'bunch'], hear: ['headShake', 'turnAway', 'scoff', 'chop', 'flingOut', 'stepBack', 'lean'] },
    { talk: ['point', 'up', 'panShake', 'lean', 'stepIn', 'forehead', 'shrug', 'bunch'], hear: ['shrug', 'headShake', 'turnAway', 'flingOut', 'scoff', 'stepBack', 'panShake'] },
  ];
  const buildRow = (R) => {
    const T = []; let t = 0.2 + 0.8 * R(), A = R() < 0.5, ia = 0, ib = 0;
    for (let n = 0; t < 90; n++) {
      const text = A ? roll.a[ia++ % roll.a.length] : roll.b[ib++ % roll.b.length], ns = syll(text), lead = 0.06 + 0.14 * R(), beat = 0.16 + 0.07 * R();
      const u = { n, t0: t, A, text, ns, lead, beat, D: ns * beat }; u.end = t + lead + u.D; T.push(u);
      const q = R(); t = u.end + (q < 0.25 ? -0.15 - 0.25 * R() : q < 0.85 ? 0.12 + 0.45 * R() : 0.7 + 0.7 * R());      // (cuts in on him / a breath / a silence)
      A = R() < 0.8 ? !A : A;                                                                                              // (now and then the same man goes on)
    }
    for (let k = 0; k < T.length; k++) { const u = T[k]; u.cut = 1e9; for (let j = k + 1; j < T.length; j++) if (T[j].A !== u.A) { u.cut = T[j].t0; break; } }
    ROW.turns = T;
    for (let m = 0; m < 2; m++) {
      const G = []; let t = 0.4 * R(), last = '';
      while (t < 90) {
        const talking = T.some((u) => u.A === (m === 0) && t >= u.t0 - 0.15 && t < Math.min(u.end, u.cut) + 0.1);
        const pool = (talking ? POOL[m].talk : POOL[m].hear).filter((k) => k !== last), type = pool[Math.floor(R() * pool.length)], d = 0.65 + 0.95 * R();
        const step = type === 'stepIn' || type === 'stepBack' || type === 'turnAway';      // (a step: never a lunge)
        G.push({ t0: t, d: step ? Math.max(d, 1.1) : d, type, amp: 0.65 + 0.45 * R(), up: step ? 0.38 + 0.15 * R() : 0.12 + 0.16 * R(), dn: step ? 0.4 + 0.2 * R() : 0.16 + 0.22 * R(), ph: 6 * R() });
        last = type; t += d * (0.55 + 0.55 * R()) + (R() < 0.3 ? 0.25 + 0.8 * R() : 0);
      }
      ROW.g[m] = G;
    }
    for (let k = 0; k < ROW.ph.length; k++) ROW.ph[k] = TAU * R();
  };
  /** the row at play time t: whose turn (n, text), and for each man (A the bearded one, B the young one) how much he has the floor, the
   *  stressed syllable, his jaw, his gestures, his weight and his head (small, slow, never the two in step) */
  const rowAt = (t, r = {}) => {
    const T = ROW.turns; let i = 0; while (i + 1 < T.length && T[i + 1].t0 <= t) i++;
    const u0 = T[i]; r.n = i; r.u = t - u0.t0; r.A = u0.A; r.text = u0.text; r.said = r.u >= u0.lead;
    for (let m = 0; m < 2; m++) {
      const o = r[m] || (r[m] = { G: {} }), A = m === 0; let u = null;
      for (let k = i; k >= 0 && k >= i - 4; k--) if (T[k].A === A) { u = T[k]; break; }
      o.talk = 0; o.beat = 0; o.jaw = 0.1;
      if (u) {
        const x = t - u.t0, stop = Math.min(u.end + 0.22, u.cut + 0.05);
        o.talk = smooth(x / 0.15) * (1 - smooth((t - stop) / 0.2));
        if (x >= u.lead && x < u.lead + u.D) { const v = (x - u.lead) / u.beat, j = Math.floor(v), f = v - j, acc = j === 0 || j === u.ns - 1 ? 1 : 0.6; o.beat = Math.sin(Math.min(1, f * 4.5) * Math.PI * 0.5) * (1 - smooth((f - 0.22) / 0.7)) * acc; o.jaw = 0.3 + 0.95 * Math.pow(Math.sin(Math.PI * Math.min(1, f * 1.15)), 0.7) * (0.7 + 0.3 * acc); }
        const cutK = 1 - smooth((t - u.cut) / 0.15); o.beat *= cutK; o.jaw = lerp(0.1, o.jaw, cutK);
      }
      for (const k in o.G) o.G[k] = 0;
      for (const e of ROW.g[m]) { if (e.t0 > t) break; if (t > e.t0 + e.d + 0.05) continue; o.G[e.type] = Math.min(1, (o.G[e.type] || 0) + e.amp * smooth((t - e.t0) / e.up) * (1 - smooth((t - (e.t0 + e.d - e.dn)) / e.dn))); o.G[e.type + 'Ph'] = e.ph; }
      const ph = ROW.ph, q = m * 4;
      o.w = 0.75 * Math.sin(0.83 * t + ph[q]) + 0.3 * Math.sin(2.1 * t + ph[q + 1]);                       // (from foot to foot)
      o.hn = [0.09 * Math.sin(1.27 * t + ph[q + 2]) + 0.04 * Math.sin(3.3 * t + ph[q + 3]), 0.05 * Math.sin(1.9 * t + ph[q + 1] * 1.7)];
      o.t = t + 1.7 * m;
    }
    return r;
  };
  /** where he stands in the row: his place, the steps of his gestures (in at the other one, back off, away), a slow drift; and the way
   *  he faces (at the other one, or turned away). m: 0 the bearded one, 1 the young one */
  const _rp = V(), _ro = V(), _rw = V();
  const rowRaw = (m, o, out) => {
    const P = m === 0 ? SR.hB.home : SR.cA.home, Q = m === 0 ? SR.cA.home : SR.hB.home, G = o.G, t = o.t, ph = ROW.ph;
    W(P[0], P[1], out); W(Q[0], Q[1], _ro); _rp.copy(_ro).sub(out).setY(0).normalize();
    const k = 2.1 * (G.stepIn || 0) - 2.3 * (G.stepBack || 0) - 0.7 * (G.turnAway || 0) + 0.4 * Math.sin(0.37 * t + ph[m * 3]);
    out.addScaledVector(_rp, k); out.x += 0.5 * Math.sin(0.29 * t + ph[m + 5]); out.z += 0.6 * Math.sin(0.23 * t + ph[m + 2]);
    return out;
  };
  /** where he stands in the row: his place, the steps of his gestures (in at the other one, back off, away), a slow drift - never closer
   *  to the other than an arm's length and a bit; and the way he faces (at the other one, or turned away). m: 0 the bearded one, 1 the young one */
  const rowPos = (m, o, out) => {
    rowRaw(1 - m, RW[1 - m] || o, _rw); rowRaw(m, o, out);
    const dx = out.x - _rw.x, dz = out.z - _rw.z, d = Math.hypot(dx, dz), MIN = 12.5;
    if (d < MIN && d > 1e-3) { out.x += dx / d * (MIN - d) * 0.5; out.z += dz / d * (MIN - d) * 0.5; }
    _rp.set(_rw.x - out.x, 0, _rw.z - out.z).normalize();
    return Math.atan2(_rp.x, _rp.z) - 1.0 * (o.G.turnAway || 0) * (m === 0 ? 1 : -1) + 0.12 * o.w;
  };
  const RW = {}, RA = { fist: true }, RB = { fist: true, pan: true };

  // ================================================================== the beats: their rules (the performances below play them)
  const sB = SR.B.map(sAtZ);
  // (in the order they land: the pan, the pin, the flat swing, the dive)
  // B1: the pin overhead, on the lane he is in (set 1.0 s before; the pin went up 1.4 s before) - one lane, step aside
  const B1 = new Smash(game, { sHit: sB[1], reach: [-1, 1], covers: (l) => [l], type: 'pin', lead: 90, linger: 20 });
  // B2: both hands slapped flat on his lane - one lane, step aside (from the young one's side he reaches his own lane and the middle)
  const B2 = new Smash(game, { sHit: sB[0], reach: [-1, 0], covers: (l) => [l], type: 'swat', markerSize: [2.8, 3.2], lead: 90, linger: 20 });
  B2.onImpact = (g) => { const p = B2.target; g.audio?.sfx('clang', 1.1); g.audio?.sfx('thud', 0.7); g.fx.sparks?.(p.x, 0.3, p.z, 6); g.director.shake(0.25); g.fx.dust(p.x, 0, p.z, 6, 3.5, 0.6); g.nearMiss?.(p.x, p.z, 0.6); };
  // UNDER IT (v51, the owner: "when he ducks during one of the attacks he must really get out of it - now they hit him sometimes even
  // when he ducks"). Down flat on his belly in the lane it is coming at, he shoots on under the man's arm and the blow comes down just
  // behind his tail: the slide is held through the blow, and the blow - once he is down in its lane - is carried back off him, along
  // his way (the man struck at where he would have been). The step aside is still the clean way; down is now one too.
  const DUCK_BACK = 7.5, B3D = { k: 0 };
  const underIt = (hz) => {
    const T0 = V(), F0 = {}, lock0 = hz.onLock.bind(hz);
    hz.duck = false; hz.dk = 0;
    hz.onLock = (g, c) => { lock0(g, c); T0.copy(hz.target); hz.duck = false; hz.dk = 0; };
    hz.anim = (tti, dt, g, c) => {
      const pl = g.player;
      if (pl.sliding && tti > -0.3 && tti < 1.5) pl.hold = true;
      if (!hz.locked) return;
      if (!hz.duck && pl.sliding && tti > -0.02 && tti < 1.3 && hz.lanes.includes(pl.lane)) hz.duck = true;
      if (!hz.duck) return;
      hz.dk = Math.min(1, hz.dk + dt * (tti < 0.4 ? 9 : 4));      // (late: the swing is already on its way down - it veers fast)
      const f = c.path.at(hz.sHit, F0), b = DUCK_BACK * smooth(hz.dk);
      hz.target.set(T0.x - f.fx * b, T0.y, T0.z - f.fz * b);
    };
    hz.rule = function (pl, fg) { return !pl.sliding && Hazard.prototype.hits.call(this, pl, fg); };
    hz.inDanger = (pl) => !pl.sliding && hz.lanes.includes(pl.lane);
  };
  underIt(B1); underIt(B2);
  // B3: the pin swung flat at his head height right across the way - under it (the banquet trolley's numbers; flat until it is over)
  // (v51, the owner: 20-30 % more time everywhere. These two already have the world's ease below (0.77), so not the game's REACT on
  // top: their arrow and the hand come 25 % earlier instead - tele 1.15 -> 1.45, and 1.3 -> 1.6 for the grab)
  const B3 = new Hazard({ type: 'bat', kind: 'high', lanes: [-1, 0, 1], aim: 'fixed', tele: 1.45, arrowT: 1.6, noReact: true, zone: [1.8, 1.2], fail: 'bonk', marker: false, slowScale: 1, lead: 90, linger: 30, sHit: sB[2] });
  // (v51: over the middle of the way the arc came down onto a rat flat on the floor - the owner's "they hit him even when he ducks":
  // a hit there put him back in the middle, and again, and again. A man who sees it go flat swings a little higher: B3D lifts the low
  // of the arc clear of his back, in the picture - not in the rule)
  B3.anim = (tti, dt, g) => {
    const pl = g.player; if (pl.sliding && tti > -0.3 && tti < 1.5) pl.hold = true;
    B3D.k = clamp(B3D.k + dt * (pl.sliding && tti > -0.3 && tti < 1.5 ? 6 : tti > 0.4 || tti < -0.4 ? -3 : 0), 0, 1);
    // (v43: up early - on the wind-up - is a longer bound that comes down past it, or a crouch that springs when a bound can carry
    // him over: as for the low things - player.js)
    if (tti > 0.3 && tti < B3.tele + 0.05 && (!pl.coilBy || pl.coilBy === B3)) { pl.coilOk = true; pl.coilBy = B3; pl.coilTti = tti; if (pl.coil && tti <= 0.7) pl.release(tti); }
    else if (pl.coil && pl.coilBy === B3 && tti <= 0.3 && tti > -0.2) pl.release(tti);
  };
  // (v43, the owner: the hand that swings it is low - a jump over it gets past as well as the slide under it. The arrow still says
  // down, the surer way; up, he has to be clearly off the floor as it goes under him)
  B3.rule = (pl, fg) => !pl.sliding && pl.y < 1.1 * (fg ? FORGIVE.low : 1);      // (landed() reads it: the hazards' own hits() are off in here)
  B3.inDanger = (pl) => !pl.sliding && !pl.air;
  B3.onImpact = (g) => { g.audio?.sfx('whoosh', 1.3); g.director.shake(0.12); };
  // B4: an arm swept flat along the floor right across the way - over it (the broom's numbers: a crouch springs in time)
  const B4 = new Hazard({ type: 'grab', kind: 'low', lanes: [-1, 0, 1], aim: 'fixed', tele: 1.6, arrowT: 1.6, noReact: true, coilAt: 0.3, zone: [2.6, 1.4], fail: 'trip', marker: false, slowScale: 1, lead: 90, linger: 30, sHit: sB[3] });
  B4.onImpact = (g) => { const p = W(0, SR.B[3]); g.audio?.sfx('swish', 1.2); g.fx.dust(p.x, 0, p.z, 6, 4, 0.5); };
  const hazards = [B2, B1, B3, B4];
  // THE CONTACT (the owner: "at about the third blow it always hits ... and they don't really touch it"). The rule's own test (its
  // lanes, high or low) still says who CAN be hit - so a move it calls safe is never killed by a graze - but the moment is the
  // weapon's: he is hit in the frame the weapon (the pin, the pan, the fists and forearms) really meets his body, while the blow is
  // being struck; and the scene stops there, on the contact. A weapon that never reaches him never kills him.
  for (const h of hazards) h.hits = () => false;      // (the rule's own moment is off: update() below decides, after the men are posed)
  const CT = { win: [[0.2, -0.25], [0.2, -0.25], [0.2, -0.2], [0.3, -0.3]], done: [false, false, false, false], prz: null, px: 0, py: 0, deep: 0.2, ws: [], bs: [0, 1, 2, 3, 4, 5].map(() => V()), wn: 0 };
  // (and a blow is not "past him" - the near-miss whoosh, the lane free again - until its contact window has closed)
  hazards.forEach((h, i) => { h.zone = [h.zone[0], Math.max(h.zone[1], -CT.win[i][1] * SP + 0.3)]; });
  const _cw = V(), _ce = V(), _ch = V();
  for (let i = 0; i < 24; i++) CT.ws.push([V(), 0]);
  const wput = (p, r) => { const w = CT.ws[CT.wn++]; w[0].copy(p); w[1] = r; };
  /** the striking weapon of blow i, as spheres in the world (as the men are posed now) */
  const weapon = (i, onFloor = false) => {
    CT.wn = 0;
    const arms = (h) => { const s = h.opt.scale; for (const side of [1, -1]) { const a = h.j.arms[side > 0 ? 0 : 1]; a.el.updateWorldMatrix(true, false); _ce.setFromMatrixPosition(a.el.matrixWorld); h.handPos(side, _ch); for (let j = 0; j <= 4; j++) wput(_cw.lerpVectors(_ce, _ch, j / 4), (j === 4 ? 0.95 : 0.7) * s); } };
    if (i === 1 || i === 2) {
      const k = pin.scale.x; _c.set(1, 0, 0).applyQuaternion(pin.quaternion);
      for (let j = -2; j <= 2; j++) wput(_cw.copy(pin.position).addScaledVector(_c, j * 0.6 * k), 0.52 * k);
      for (const sx of [-1, 1]) for (const d of [1.75, 2.3]) wput(_cw.copy(pin.position).addScaledVector(_c, sx * d * k), 0.2 * k);
      if (i === 1 || onFloor) arms(hb);      // (v77, B3: a rat clear of the floor - over the pin - is not caught by the fists that swing it: only the pin can still clip him)
    } else if (i === 0) {
      const k = pan.scale.x; _a.set(0, 1, 0).applyQuaternion(pan.quaternion); _b.set(1, 0, 0).applyQuaternion(pan.quaternion); _c.crossVectors(_b, _a);
      _ch.copy(pan.position).addScaledVector(_a, 0.65 * k); wput(_ch, 0.75 * k);
      for (let j = 0; j < 8; j++) { const t = j * Math.PI / 4; wput(_cw.copy(_ch).addScaledVector(_b, Math.cos(t) * 1.05 * k).addScaledVector(_c, Math.sin(t) * 1.05 * k), 0.55 * k); }
      arms(ca);
    } else { arms(ca); if (!onFloor) return;      // (v77: the dive is his whole arm along the floor - shoulder to elbow too: on the lane nearest him it is the upper arm he runs into)
      const s2 = ca.opt.scale; for (const side of [1, -1]) { const a = ca.j.arms[side > 0 ? 0 : 1]; if (!a.sh) continue; a.sh.updateWorldMatrix(true, false); _ch.setFromMatrixPosition(a.sh.matrixWorld); a.el.updateWorldMatrix(true, false); _ce.setFromMatrixPosition(a.el.matrixWorld); for (let j = 0; j < 4; j++) wput(_cw.lerpVectors(_ch, _ce, j / 4), 1.5 * s2); } }      // (only for a rat on the floor, where the rule says the dive can take him: one in the air over the forearm is not caught by the shoulder)
  };
  /** his body (the rat: hips to nose - a chain of spheres along his way), where he is at s, lateral x, height y */
  // (inside his mesh: the rat is 0.1 .. 2.2 high running, -0.2 .. 1.16 sliding, 4.7 long, 1.64 wide - so a contact here is a contact on the picture)
  const BODY = SR.BODY = { stand: [1.2, 0.75], low: [0.5, 0.62], a0: -1.9, da: 0.78 };
  const body = (c, s, x, y, low) => {
    const f = c.path.at(s, _g), k = mouse.size / 2.64, B = low ? BODY.low : BODY.stand, r = B[1] * k, yc = f.y + y + B[0] * k;
    for (let j = 0; j < 6; j++) { const a = (BODY.a0 + j * BODY.da) * k; CT.bs[j].set(f.x + f.rx * x + f.fx * a, yc, f.z + f.rz * x + f.fz * a); }
    return r;
  };
  /** does a blow land on him now (the rat at s, x, y)? -> the blow's index, or -1 */
  const landed = (g, c, rz, s, x, y) => {
    const pl = g.player;
    for (let i = 0; i < 4; i++) {
      const hz = hazards[i], t = (SR.B[i] - rz) / SP, w = CT.win[i];
      if (CT.done[i] || hz.off || !hz.locked || t > w[0] || t < w[1]) continue;
      // (the rule: is he where this blow can hit him at all? Where it says no, only a blow that goes well INTO him still lands - a
      // jump left too late, the forearm through his flank - so nothing is seen to pass through him and leave him running)
      const ok = (hz.rule || Hazard.prototype.hits).call(hz, pl, g.forgive), m = ok ? 0 : hz.rule && y > 1.2 ? 0.35 : CT.deep;      // (B3 has its own rule: over it too, v43 - and a jump over it may brush it with his feet)
      const rb = body(c, s, x, y, pl.sliding || pl.coil); weapon(i, ok);
      for (let a = 0; a < CT.wn; a++) { const [p, r] = CT.ws[a]; for (const q of CT.bs) if (p.distanceTo(q) < r + rb - m) return i; }
    }
    return -1;
  };
  /** any blow being struck now? (its window, with a frame's grace either side) */
  if (typeof window !== 'undefined') window.__sr = { PR_, S_STORE, S_END, SR, CT, hazards, landedDbg: (g, c, i = 2) => { const pl = g.player, rb = body(c, c.s, pl.x, pl.y, pl.sliding || pl.coil); let md = 99, wy = 0; weapon(i); for (let a = 0; a < CT.wn; a++) { const [p, r] = CT.ws[a]; for (const q of CT.bs) { const d = p.distanceTo(q) - r - rb; if (d < md) { md = d; wy = p.y; } } } return { md, wy, by: CT.bs[0].y, rb, t: (SR.B[i] - RZ) / SP, done: CT.done[i], locked: hazards[i].locked, off: hazards[i].off, win: CT.win[i], ok: (hazards[i].rule || Hazard.prototype.hits).call(hazards[i], pl, g.forgive) }; } };      // (the tests' window on the blows)
  const striking = (rz) => SR.B.some((zb, i) => { const t = (zb - rz) / SP; return !CT.done[i] && !hazards[i].off && t < CT.win[i][0] + 0.06 && t > CT.win[i][1] - 0.06; });
  const ctReset = (s) => { const rz = PR_.at(s, _g).z; SR.B.forEach((zb, i) => { CT.done[i] = zb < rz; }); CT.prz = null; };

  // ================================================================== THE PERFORMANCES
  const tti = (i, rz) => (SR.B[i] - rz) / SP;
  // where a blow comes down: his lane until it is set, then where it was set; once it has landed it stays where it landed (a
  // retry that opens just after a blow must not find it sitting on him: aimOnly() puts a passed blow on the striker's side)
  const TG = SR.B.map(() => V()), TGset = SR.B.map(() => false); let RZ = 0;
  const target = (hz, i, out) => {
    if (TGset[i] && SR.B[i] < RZ) return out.copy(TG[i]);
    if (hz.locked && hz.target) out.copy(hz.target); else { const f = PR_.at(sB[i], _f), l = hz.pickLanes(game.player.lane)[0] * L.lane; out.set(f.x + f.rx * l, 0, f.z + f.rz * l); }
    TG[i].copy(out); TGset[i] = true; return out;
  };
  const aimOnly = (s) => { const rz = PR_.at(s, _g).z; SR.B.forEach((zb, i) => { if (zb < rz) { const f = PR_.at(sB[i], _f), l = (i === 0 || i === 3 ? -1 : 1) * L.lane; TG[i].set(f.x + f.rx * l, 0, f.z + f.rz * l); TGset[i] = true; } else TGset[i] = false; }); };
  const _t1 = V(), _t2 = V(), _p = V(), _q = V(), _r = V(), _s2 = V();
  const LN = { said: new Set() };
  // (a line over the speaker's head - and heard from where he is: the rat runs at them from far off, so the voice follows his head
  // while it plays: far = quieter, duller, less of a duck. audio.js voice(..., at))
  const say = (g, key, h, role, text, size = 0.8) => {
    if (LN.said.has(key) || g.state !== 'play') return; LN.said.add(key);
    const hp = h.headPos(_a), b = g.say(text, hp.x, hp.y + 3, hp.z, { life: 1.0, size, kind: 'shout', lead: true });
    if (b) { const at = V(); g.audio?.voice(role, text, 1, () => h.headPos(at)); }
    return b;
  };
  const RUN = { go: 'PRENDILO!!!', b2: 'ADDOSSO!', b3: 'PRENDI QUESTO!' };

  // ---- B1's ground: where he plants himself and the way he strikes; B3's: where he goes down on one knee and the way he faces
  const B1_SHUFFLE = 2.0, B1_REACH = 12.8;       // (the shuffle into his stance; the pelvis to the spot at the blow, bent double)
  const G1 = { R0: V(), RS: V(), T: V(), fT: V(), lT: V(), fS: V(), lS: V(), yaw: 0, go: 0, Rb: V() }, G3 = { R: V(), f: V(), l: V(), yaw: 0, RK: V() };
  const b1geo = () => {
    const q = G1; W(SR.hB.s2[0], SR.hB.s2[1], q.R0); target(B1, 1, q.T);
    W(0, SR.B[1], _q); q.fS.set(_q.x - q.R0.x, 0, _q.z - q.R0.z).normalize(); q.lS.set(q.fS.z, 0, -q.fS.x);
    q.RS.copy(q.R0).addScaledVector(q.fS, B1_SHUFFLE);
    q.fT.set(q.T.x - q.RS.x, 0, q.T.z - q.RS.z); const dT = q.fT.length(); q.fT.divideScalar(dT || 1); q.lT.set(q.fT.z, 0, -q.fT.x);
    q.yaw = Math.atan2(q.fT.x, q.fT.z); q.go = clamp(dT - B1_REACH, 1.0, 5.5); q.Rb.copy(q.RS).addScaledVector(q.fT, q.go * 1.1);
  };
  const b3geo = () => { const q = G3; W(SR.hB.b3[0], SR.hB.b3[1], q.R); W(0, SR.hB.b3[1], _q); q.f.set(_q.x - q.R.x, 0, _q.z - q.R.z).normalize(); q.l.set(q.f.z, 0, -q.f.x); q.yaw = Math.atan2(q.f.x, q.f.z); };
  // B1 keyed on the time since the blow (x = -tti): the drop (knees), the pitch forward at the hips and down the back, the pelvis's way in
  const B1K = {
    y: [[-0.9, -0.2], [-0.6, -1.0], [-0.36, -1.1], [-0.12, -2.2], [0, -2.9], [0.13, -3.3], [0.32, -2.6]],
    lean: [[-0.9, 0.02], [-0.6, -0.1], [-0.36, -0.08], [-0.12, 0.36], [0, 0.72], [0.13, 0.78], [0.32, 0.55]],
    bend: [[-0.9, 0.05], [-0.6, -0.14], [-0.36, -0.12], [-0.12, 0.26], [0, 0.5], [0.13, 0.55], [0.32, 0.4]],
    twist: [[-0.9, 0], [-0.6, -0.1], [-0.2, -0.12], [0, 0.08], [0.3, 0.04]],
    go: [[-0.36, 0], [-0.1, 0.72], [0, 1.0], [0.15, 1.1]],
  };
  // B4's dive, keyed on the time since he sprang: the pelvis's way on from where he crouched, its height, the body's pitch about it
  // the bearded one's fall over the arm, keyed on the time since his foot came down on it: the pelvis's way on, its height, the pitch
  const FALL = { ry: 0, fwd: [[0, 0], [0.12, 2.4], [0.3, 5.6], [0.45, 7.6], [0.6, 8.8], [0.9, 9.4]], hy: [[0, 11.2], [0.12, 10.8], [0.3, 8.2], [0.45, 4.9], [0.58, 3.1]], pit: [[0, 0.05], [0.12, 0.3], [0.3, 0.9], [0.45, 1.32], [0.58, 1.5]] };
  const DV = 0.64, D4 = {
    fwd: [[0, 0], [0.1, 0.9], [0.26, 2.9], [0.36, 3.5], [0.5, 3.8]],      // (from beside it, level with it: a throw down and forward, not a flight - nothing of him between the lens and the rat)
    hy: [[0, 8.3], [0.1, 9.1], [0.18, 9.0], [0.27, 7.6], [0.36, 6.5], [0.5, 3.2]],
    pit: [[0, 0.42], [0.1, 0.92], [0.24, 1.25], [0.36, 1.45], [0.5, 1.5]],
  };
  const _poL = V(), _poR = V(), _hpL = V(), _hpR = V(), _pdw = V(), _pdc = V(), _C = V(), _Hl = V(), _pl = V(), _pr = V(), _f1 = V(), _f2 = V(), _sv = V();
  const shoulders = (h, out) => { const a = h.j.arms; a[0].sh.updateWorldMatrix(true, false); a[1].sh.updateWorldMatrix(true, false); out.setFromMatrixPosition(a[0].sh.matrixWorld); return out.add(_sv.setFromMatrixPosition(a[1].sh.matrixWorld)).multiplyScalar(0.5); };
  const carryDir = (h, out, runK = 0) => { const ry = h.root.rotation.y; return out.set(Math.sin(ry) * 0.6, lerp(-0.85, 0.55, runK), Math.cos(ry) * 0.6).normalize(); };
  /** standing his ground (his legs not walking): moved only by the scene (the shuffle, the lunge), his speed dying away */
  const plant = (h, st, p, dt) => { h.root.position.copy(p); st.prev.copy(p); st.had = true; st.v *= Math.exp(-10 * dt); return 0; };
  /** a miss, in the panic (ev: { t: tau of the blow, lat, dz: how far behind the rat it lands }): where it lands, and its phases -
   *  wind (from 0.32 s before), down (the last 0.13 s), on the floor a moment, back (0.12 .. 0.42 after) */
  const missSpot = (ev, o) => W(ev.lat, rzAt(ev.t) - ev.dz, o);
  const missK = (ev, tau, o = {}) => { const x = tau - ev.t; o.x = x; o.kw = smooth((x + 0.32) / 0.17); o.kd = ease.inQuad(clamp((x + 0.13) / 0.13)); o.kb = smooth((x - 0.12) / 0.3); o.k = o.kw * (1 - o.kb); return o; };
  const missOn = (L, tau) => L.find((e) => tau > e.t - 0.34 && tau < e.t + 0.45);
  const MK = {}, _ms = V(), _md = V();
  /** hips lead a turn: his shoulders lag behind the way his hips are turning (while he runs) */
  const hipsLead = (h, st, dt, k) => { const ry = h.root.rotation.y, yv = st.ry === undefined || dt < 1e-4 ? 0 : wrap(ry - st.ry) / dt; st.ry = ry; st.yv = lerp(st.yv || 0, yv, 1 - Math.exp(-12 * dt)); if (k > 0) { h.pose.twist -= clamp(0.07 * st.yv, -0.35, 0.35) * k; h.pose.headY -= clamp(0.03 * st.yv, -0.2, 0.2) * k; } };

  /** THE BEARDED ONE (the pin): the row; the notice (he grabs the other's arm if he saw it first; else the other's grab and jolt turn
   *  him round to it - his head first, then his body); the stare; backing off in front of it (into the onion basket); B1; at it again
   *  as it goes past - too late; after it down its right side, past it, down on one knee, skidding: B3; up, after it again at its
   *  heels - and over the young one's arm */
  const perfHB = (g, rz, dt, gt) => {
    const h = hb, p = h.pose, r = h.root, st = M.hb, mp = mouse.root.position, P = SR.hB, s = h.opt.scale, [, tB, tC] = SR.T, o = RW[0];
    const tau = (rz - SR.N0) / SP, rt = SR.rt[1], nt = tau - rt, first = SR.who === 1, other = SR.rt[0], ntO = tau - other;
    const notice = smooth(nt / 0.1), jolt = nt > 0 ? Math.exp(-nt * 7) * Math.sin(nt * 24) : 0, sty = SR.sty[1];
    const t1 = tti(1, rz), t3 = tti(2, rz), x1 = -t1, caP = ca.root.position, xt = tau - SR.tT;
    r.rotation.x = 0; r.position.y = 0;
    b1geo(); b3geo();
    // (no held wind-ups: he is on his way - backing off, running - until ~0.9 s before; then the blow is one motion)
    const w1 = nt > 0 && t1 < 0.95 && t1 > -0.8 ? smooth((0.95 - t1) / 0.22) * (1 - smooth((-0.45 - t1) / 0.3)) : 0;      // (he stays down after it a moment - it goes past under him - and comes up as he moves off)
    const ck = t3 < 0.8 && t3 > -0.5 ? smooth((0.78 - t3) / 0.42) * (1 - smooth((-0.18 - t3) / 0.26)) : 0;
    const sw = ease.inOutQuad(clamp((0.195 - t3) / 0.36));          // B3's swing (0 wound back, 1 through), the pin over the way at the blow
    const stag = bump(tau, SR.tK, SR.tK + 0.22, 0.06, 0.3), ev = missOn(SR.fl.hb, tau), mk = ev ? missK(ev, tau, MK) : null;
    const grabK = first ? bump(nt, 0.1, SR.rel - rt, 0.14, 0.12) : 0;
    // ---- where he is, and the way he faces
    let yaw, planted = false, backing = false, look = 0, falling = false;
    const ryRow = rowPos(0, o, _q);
    if (nt <= 0) { _p.copy(_q); yaw = ryRow; }
    else if (t1 > 0.95) {
      track(SR.kHB, tau, _p); W(...P.home, _r); _p.addScaledVector(_q.sub(_r), 1 - smooth(nt / 0.6)); backing = true;
      // (his head goes to it at once; the body follows, a beat later - half round, while he has hold of the other)
      yaw = nt < 0.14 ? ryRow : first && nt < SR.rel - rt ? ryRow + 0.5 * wrap(yawTo(_p, mp) - ryRow) : yawTo(_p, mp);
      // (backing off into the basket: knocked sideways off it)
      if (stag > 0) { _r.set(1, 0, 0.25).normalize(); _p.addScaledVector(_r, 1.3 * smooth((tau - SR.tK) / 0.25) * (1 - smooth((tau - SR.tK - 0.35) / 0.6))); }
    }
    else if (t1 > -0.3) { planted = true; yaw = G1.yaw; _p.copy(G1.R0).lerp(G1.RS, smooth((0.9 - t1) / 0.3)).addScaledVector(G1.fT, G1.go * kf(x1, B1K.go)); }
    else if (tau < tC - 0.78) {
      track(SR.kHB, tau, _p);
      _r.copy(G1.R0).lerp(G1.RS, 1).addScaledVector(G1.fT, G1.go * kf(0.3, B1K.go)); W(...P.rb, _s2); _p.addScaledVector(_r.sub(_s2), 1 - smooth((tau - tB - 0.3) / 0.7));      // (from where the blow really left him)
      if (mk && mk.k > 0.05) { missSpot(ev, _ms); yaw = yawTo(_p, _ms); }
    }
    else if (tau < tC - 0.36) {       // (down on the knee at a run: he skids into it, turning to the way)
      const u = clamp((tau - (tC - 0.78)) / 0.42); W(P.b3[0], P.b3[1] - (P.b3[1] - P.skid) * (1 - u) * (1 - u), _p); planted = true; yaw = G3.yaw; G3.R.copy(_p);
    }
    else if (t3 > -0.3) { _p.copy(G3.R); yaw = G3.yaw; planted = true; }
    else if (xt < 0) { track(SR.kHB, tau, _p); if (mk && mk.k > 0.05) { missSpot(ev, _ms); yaw = yawTo(_p, _ms); } }
    else falling = true;      // (over the young one's arm: he goes down full length - below)
    HP.stand(p, gt * 1.1 + 2);
    let go = 0;
    if (falling) {
      // OVER THE ARM (x: since his foot came down on the hand): pitched forward off his feet at a run - the arms thrown out ahead -
      // down onto his hands, his chest, sliding on along the floor (the root turned, the pelvis carried, as the young one's dive)
      const K = SR.kHB[SR.kHB.length - 1], x = xt, ry = FALL.ry, fx = Math.sin(ry), fz = Math.cos(ry), fwd = kf(x, FALL.fwd) * s, hy = kf(x, FALL.hy) * s, pit = kf(x, FALL.pit);
      W(K[1] + 1.2 * smooth(x / 0.5), K[2], _q); r.rotation.set(pit, ry, 0); _Hh.set(0, h.HIP * s, 0).applyEuler(r.rotation);
      r.position.set(_q.x + fx * fwd - _Hh.x, hy - _Hh.y, _q.z + fz * fwd - _Hh.z);
      st.had = false; HQ.dive(p, smooth(x / 0.22), smooth((x - 0.45) / 0.15)); p.lLk += 0.5 * (1 - smooth(x / 0.3)); p.lLp += 0.6 * (1 - smooth(x / 0.3));      // (the caught foot left behind, the other still running)
      p.y = 0; p.lean = 0; p.turn = 0; p.tilt = 0; p.twist = 0.1 * smooth((x - 0.4) / 0.1); p.side = 0;
      if (x > 0.44 && !LN.said.has('fall')) { LN.said.add('fall'); if (g.state === 'play') { g.audio?.sfx('thud', 1.1); g.fx.dust(_q.x + fx * 14 * s, 0, _q.z + fz * 14 * s, 8, 5, 0.5); g.director.shake(0.15); } }
    } else {
      FALL.ry = r.rotation.y;
      go = planted ? plant(h, st, _p, dt) : locomote(h, st, _p, dt, !backing);
      if (yaw !== undefined && (go < 0.5 || backing || planted)) turnTo(h, yaw, dt, planted ? 9 : nt < 0.6 ? 4.5 : 7);
    }
    hipsLead(h, st, dt, falling ? 0 : go);
    // ---- the row (until he sees it): he argues, the pin only in his hand
    const row = 1 - notice;
    Object.assign(RA, o); RA.fist = true;
    if (row > 0) HQ.argue(p, RA, row * (1 - 0.6 * go));      // (a step in the row is still the row: the walk only under it)
    // ---- THE NOTICE: (the other one's start, first: his head jerks round to him) - then his own: a start in his own way, the head to
    // it at once, the body after; a beat of shock - staring, breathing hard - while he backs off; the pin comes up
    if (!first && ntO > 0.08 && nt < 0.05) { const k = smooth((ntO - 0.08) / 0.12); lookAt(h, caP, 0.8 * k); p.brow = lerp(p.brow, -0.3, k); p.mouth = lerp(p.mouth, 0.2, k); }
    if (notice > 0 && t1 > 0.9) {
      const fr = notice * (1 - smooth((nt - 0.7) / 0.5)) * (1 - smooth((0.95 - t1) / 0.1));
      HQ.startle(p, fr, jolt, -1, sty, SR.amp[1]); HQ.freeze(p, fr * 0.6, jolt);
      look = Math.min(0.9, smooth(nt / 0.08) * 0.95); p.brow = lerp(p.brow, 1, smooth((nt - 0.7) / 0.4)); p.mouth = Math.max(p.mouth, 0.5 * notice);
      const br = smooth((nt - 0.2) / 0.3) * (1 - smooth((0.95 - t1) / 0.1)); p.y += 0.12 * br * Math.sin(gt * 9); p.bend -= 0.03 * br * Math.sin(gt * 9);      // (breathing hard)
    }
    // ---- B1 (the body): planted wide, the pin up; he steps in, drops at the knees, pitches forward at the hips and brings it down
    // with both hands - and the body goes on down after it
    if (w1 > 0) {
      const Lw = (k, v) => { p[k] = lerp(p[k], v, w1); };
      Lw('y', kf(x1, B1K.y)); Lw('lean', kf(x1, B1K.lean)); Lw('bend', kf(x1, B1K.bend)); Lw('twist', kf(x1, B1K.twist)); Lw('turn', 0); Lw('tilt', 0); Lw('side', 0);
      look = 0.7 * w1; p.headP -= 0.55 * (p.lean + p.bend) * w1;
      p.brow = 1; p.eye = lerp(p.eye, 1.25, w1); p.mouth = Math.max(p.mouth, 0.35 + 0.6 * bump(x1, -0.25, 0.1, 0.08));
    }
    // ---- the miss as it goes past (one-handed, the pin: too late - behind it)
    if (mk && mk.k > 0) {
      missSpot(ev, _ms); const k = mk.k, kd = mk.kd * k * (ev.swipe ? 0.35 : 1);      // (a swipe on the run: in the air, barely bent; a chop: down at the floor)
      p.lean += 0.12 * k + 0.32 * kd; p.bend += 0.08 * k + 0.26 * kd; p.y -= 0.5 * k + 1.6 * kd; p.twist += 0.15 * k - 0.3 * kd; p.lLk += 0.3 * kd; p.lRk += 0.35 * kd;
      p.brow = 1; p.mouth = Math.max(p.mouth, 0.5 + 0.4 * kd); p.eye = lerp(p.eye, 1.3, k); lookAt(h, _ms, 0.6 * k);
      if (mk.x > 0 && !LN.said.has('m' + ev.t)) { LN.said.add('m' + ev.t); if (g.state === 'play') { if (ev.swipe) g.audio?.sfx('whoosh', 0.9); else { g.audio?.sfx('thud', 0.8); g.fx.dust(_ms.x, 0, _ms.z, 4, 2.6, 0.45); } } }
    }
    // ---- B3 (the body): down on his right knee, the left foot planted ahead, the trunk a little forward; the shoulders wound round to
    // the right, then round through the swing to the left (the hips go a little way with them)
    if (ck > 0) {
      const Lk = (k, v) => { p[k] = lerp(p[k], v, ck); };
      Lk('lean', 0.24 + 0.55 * bump(sw, 0.2, 0.8, 0.25)); Lk('bend', 0.14 + 0.3 * bump(sw, 0.2, 0.8, 0.25));      // (v43: further down into it)      // (down into it: the pin goes across low, at the rat's own height)
      Lk('twist', kf(sw, [[0, -0.62], [0.62, 0.08], [1, 0.72]])); Lk('turn', kf(sw, [[0, -0.2], [0.62, 0.04], [1, 0.22]]));
      Lk('side', kf(sw, [[0, -0.08], [0.6, 0], [1, 0.1]])); Lk('tilt', 0);
      look = Math.max(look, 0.6 * ck); p.headP -= 0.4 * (p.lean + p.bend) * ck; p.brow = 1; p.mouth = Math.max(p.mouth, 0.4 + 0.5 * bump(sw, 0.2, 0.9, 0.1));
      const y0 = p.y; p.y = 0; preHips(h, false); h.j.legs[1].hip.updateWorldMatrix(false, false);
      G3.RK.copy(G3.R).addScaledVector(G3.l, -1.9 * s).addScaledVector(G3.f, 0.4 * s); G3.RK.y = 1.05 * s;
      _sv.setFromMatrixPosition(h.j.legs[1].hip.matrixWorld); const hz = Math.hypot(_sv.x - G3.RK.x, _sv.z - G3.RK.z), want = G3.RK.y + Math.sqrt(Math.max(1, (LEG_A * s) ** 2 - hz * hz));
      p.y = lerp(y0, (want - _sv.y) / s, ck);
    }
    if (go > 0.3 && nt > 0) { p.mouth = Math.max(p.mouth, 0.6); p.brow = 1; }
    if (nt > 0 && go > 0.3 && !(w1 > 0 || ck > 0)) look = Math.max(look, 0.55);
    // backing off he backs into the onion basket: knocked sideways off it, the free arm flung out, a look round - and on
    if (stag > 0) { p.side += 0.22 * stag; p.tilt += 0.1 * stag; p.y -= 0.6 * stag; p.aRp = lerp(p.aRp, 0.5, stag); p.aRa = lerp(p.aRa, 1.15, stag); p.aRe = lerp(p.aRe, 0.5, stag); p.gripR = 0; p.headY += 0.5 * stag; p.eye = 1.5; look *= 1 - stag; }
    // over the arm: pitched forward off his feet, the free arm out to save himself - a hand on the floor - and on
    const trip = !falling && xt > -0.12 ? smooth((xt + 0.12) / 0.1) : 0;
    if (trip > 0) { p.lean += 0.3 * trip; p.bend += 0.15 * trip; p.aRp = lerp(p.aRp, 1.3, trip); p.aRe = lerp(p.aRe, 0.4, trip); p.aRa = lerp(p.aRa, 0.45, trip); p.aLp = lerp(p.aLp, 1.0, trip); p.aLa = lerp(p.aLa, 0.6, trip); p.gripR = 0; p.headP -= 0.3 * trip; p.eye = 1.6; p.mouth = Math.max(p.mouth, 0.95 * trip); p.brow = lerp(p.brow, -0.7, trip); look = 0; }      // (the foot caught: pitching)
    if (look > 0) lookAt(h, mp, look);
    p.gripL = 1;
    // ---- the legs (before apply): flat on the floor whenever he stands; planted for the blows
    preHips(h, true);
    const wl1 = t1 > -0.3 ? w1 : 0, wlk = t3 > -0.3 && t3 < 0.8 ? smooth((0.78 - t3) / 0.42) : 0;
    if (!falling) { ground(h, 1 - go); floorClamp(h, go); stick(h, st, dt, wl1 > 0); }      // (as he leaves a stance his feet are his own again: they step off from where they stood)
    if (wl1 > 0) {
      // the stance: planted wide as the pin goes up (a shuffle into it, each foot lifted on its way); the front foot's step in along
      // the strike; the back heel comes up as the weight goes forward
      const ay = ANK * s, e0 = smooth((0.92 - t1) / 0.25), e1 = smooth((0.78 - t1) / 0.25), es = clamp((0.36 - t1) / 0.26), ee = ease.inOutQuad(es), toe = 0.6 * smooth((0.16 - t1) / 0.3);
      _pl.copy(G1.RS).addScaledVector(G1.fS, 1.6 * s).addScaledVector(G1.lS, 2.9 * s).addScaledVector(G1.fT, (G1.go + 1.3) * ee);
      _pr.copy(G1.RS).addScaledVector(G1.fS, -2.0 * s).addScaledVector(G1.lS, -2.8 * s);
      ankleAt(h, 1, _f1).setY(ay); _f1.lerp(_pl, e0); _f1.y = ay + (1.2 * Math.sin(Math.PI * e0) + 1.4 * Math.sin(Math.PI * es)) * s;
      ankleAt(h, -1, _f2).setY(ay); _f2.lerp(_pr, e1); _f2.y = ankH(h, toe, 2.8) + 1.0 * Math.sin(Math.PI * e1) * s;
      legTo(h, 1, _f1, { w: wl1, yaw: G1.yaw + 0.1, out: 0.15 }); legTo(h, -1, _f2, { w: wl1, yaw: G1.yaw - 0.55, toe, out: 0.3 });
    } else if (wlk > 0) {
      // the kneel: the left foot steps out ahead and is planted; the right knee goes down on the floor, its foot behind on its toes
      const f = G3.f, l = G3.l, ay = ANK * s;
      _pl.copy(G3.R).addScaledVector(f, lerp(0.6, 2.4, ck) * s).addScaledVector(l, lerp(1.9, 3.2, ck) * s); _pl.y = ay + 1.1 * Math.sin(Math.PI * ck) * s * (t3 > 0 ? 1 : 0.3);
      _pr.copy(G3.RK).addScaledVector(f, -Math.sqrt(LEG_B * LEG_B - 2.15 * 2.15) * s); _pr.y = G3.RK.y + 2.15 * s;
      _f2.copy(G3.R).addScaledVector(f, -0.6 * s).addScaledVector(l, -1.9 * s); _f2.y = ay; _pr.lerpVectors(_f2, _pr, ck);
      legTo(h, 1, _pl, { w: wlk, yaw: G3.yaw + 0.5, out: 0.35 }); legTo(h, -1, _pr, { w: wlk, yaw: G3.yaw - 0.05, toe: 1.15 * ck, out: 0.05 });
    }
    if (wl1 > 0.999 || wlk > 0.999) stuck(h, st);
    // (the trip: his left foot comes down on the young one's hand)
    const onHand = bump(xt, -0.16, 0.03, 0.09, 0.05);
    if (onHand > 0.001) { ca.handPos(-1, _md); _md.y = ANK * s + 1.3 + 2.6 * s * (1 - smooth(Math.min(1, onHand * 1.3))); legTo(h, 1, _md, { w: onHand, toe: 0.35, out: 0.1 }); }      // (lifted on its way: it comes down on the hand)
    // The first pan misses. Follow its arc, recoil on the weight-bearing leg,
    // then turn back to the mouse. The feet and wrist are solved afterwards.
    if(!falling){
      const miss=-tti(0,rz), side=Math.sign((TG[0].x||mp.x)-r.position.x)||1;
      const glance=bump(miss,.07,.24,.075,.22), recoil=bump(miss,.14,.28,.1,.19);
      p.headY+=.31*side*glance; p.headP+=.12*glance;
      p.twist-=side*.12*recoil; p.y-=.45*recoil; p.lLk+=.16*recoil;
      p.mouth=Math.max(p.mouth,glance*.84);
    }
    antiSkate(h, st, !falling && !(tau > tC - 0.8 && tau < tC - 0.34));
    if (!falling) { preHips(h, true); floorClamp(h, 1); }      // (whatever the blends did: no foot through the floor)
    h.ikOff(1); h.ikOff(-1); h.apply(dt); feet(h);
    // ---- the arms and the pin (from where the arms hang: the IK comes in from there and goes back to it)
    h.handPos(1, _hpL); h.handPos(-1, _hpR);
    if (w1 > 0.001) {
      // the left fist's path in the plane of the strike, round the middle of his shoulders: over and a little behind his head, the
      // pin hanging back (wound up) ... over in a big arc, the pin lagging and then whipping through, its barrel onto the spot on the
      // floor (the blow) ... and bouncing up off it as the fists come back in (follow-through)
      shoulders(h, _C); const fT = G1.fT, lT = G1.lT, psiHit = 2.25, cH = PIN_GRIP + 0.95 * PIN_HALF;          // (the barrel's end meets the floor, on his lane: steep - over the next lane it is well up off the floor)
      _Hh.copy(G1.T).addScaledVector(fT, -PIN_GRIP * Math.sin(psiHit)); _Hh.y = PIN_R * 1.15 - cH * Math.cos(psiHit);
      _sv.copy(_Hh).sub(_C); const aH = Math.atan2(_sv.dot(fT), _sv.y), rH = Math.hypot(_sv.dot(fT), _sv.y), latH = _sv.dot(lT);
      const rise = smooth((0.88 - t1) / 0.5), dn = ease.inQuad(clamp((0.22 - t1) / 0.22)), fol = smooth(clamp(-t1 / 0.28)), off = smooth((-0.3 - t1) / 0.14);
      const ang = lerp(0.08, aH, dn) - 0.32 * fol + 0.04 * Math.sin(gt * 7) * (1 - dn), rad = lerp(7.2 * s, rH, dn) + 0.3 * s * Math.sin(Math.PI * dn) - 1.1 * s * fol;
      const lat = lerp(0.4 * s, latH, dn), psi = lerp(lerp(-0.85, psiHit, Math.pow(dn, 1.3)), 1.7, fol);      // (wound up: the pin back over his head, up and behind him)
      _Hl.copy(_C).addScaledVector(_U, Math.cos(ang) * rad).addScaledVector(fT, Math.sin(ang) * rad).addScaledVector(lT, lat);
      _pdw.copy(_U).multiplyScalar(Math.cos(psi)).addScaledVector(fT, Math.sin(psi));
      const k = rise * (1 - off); carryDir(h, _pdc); _Hl.lerpVectors(_hpL, _Hl, k); _pdw.lerp(_pdc, 1 - k).normalize();
      _poL.copy(_C).addScaledVector(fT, lerp(3, -1, dn) * s).addScaledVector(lT, 6 * s).addScaledVector(_U, lerp(3, -3, dn) * s);
      _poR.copy(_C).addScaledVector(fT, lerp(3, -1, dn) * s).addScaledVector(lT, -6 * s).addScaledVector(_U, lerp(3, -3, dn) * s);
      clubGrip(h, _Hl, _pdw, _poL, _poR, smooth((rise - 0.35) / 0.45) * (1 - off), _hpR, lerp(1.3, 1.5, dn), lerp(0.22, 0, dn));
    } else if (ck > 0.001) {
      // the sweep: both fists round the shoulders on a flat arc, low (th: where they are, from straight ahead round to his left);
      // wound back behind his right hip, the pin trailing flat; through in front of him (the pin over the way, a hand above the
      // floor); round to his left. The pin trails the fists, then catches them up. (v43: lower - right across his head, with room
      // over it for a jump and room under it for a slide: the owner wants the jump to get past as well)
      shoulders(h, _C); const f = G3.f, l = G3.l, th = lerp(-1.65, 1.35, sw) + 0.05 * Math.sin(gt * 6) * (1 - sw);
      const rh = kf(sw, [[0, 4.6], [0.12, 3.05], [0.62, 2.0], [1, 3.2]]) * s, yh = (kf(sw, [[0, 2.9], [0.2, 2.9], [0.36, 2.8], [0.44, 2.1], [0.78, 2.1], [1, 4.6]]) + 0.8 * smooth(B3D.k) * kf(sw, [[0.2, 0], [0.4, 1], [0.8, 1], [1, 0]])) * s, slope = kf(sw, [[0, 0.1], [0.45, -0.03], [0.76, -0.03], [1, 0.16]]), lag = kf(sw, [[0, -0.3], [0.14, 0.35], [0.62, 0], [1, -0.3]]);      // (v77: wound back LOW and out to his side, the pin flat a hand above the tiles and pointing away from him - in plain sight from the wind-up on, not up behind his shoulder)
      const dX = (a) => f.x * Math.cos(a) + l.x * Math.sin(a), dZ = (a) => f.z * Math.cos(a) + l.z * Math.sin(a);
      _Hl.set(_C.x + dX(th) * rh, yh, _C.z + dZ(th) * rh);
      _pdw.set(dX(th - lag) * Math.cos(slope), -Math.sin(slope), dZ(th - lag) * Math.cos(slope));
      const k = smooth((ck - 0.15) / 0.6); carryDir(h, _pdc, 0.6); _Hl.lerpVectors(_hpL, _Hl, k); _pdw.lerp(_pdc, 1 - k).normalize();
      _poL.copy(_C).addScaledVector(l, 6 * s).addScaledVector(f, -1 * s); _poL.y -= 6 * s; _poR.copy(_C).addScaledVector(l, -6 * s).addScaledVector(f, -1.5 * s); _poR.y -= 6 * s;      // (the elbows down and out)
      clubGrip(h, _Hl, _pdw, _poL, _poR, k, _hpR);
    } else if (mk && mk.k > 0.001) {
      // the miss: the left fist up over his shoulder, the pin back ... and down, the pin's barrel onto the floor behind it
      const k = mk.k, kd = mk.kd; missSpot(ev, _ms); if (ev.swipe) _ms.y = 5.5 * s; armFrame(h, 1);
      _b.copy(_sh).addScaledVector(_U, 4.2 * s).addScaledVector(_fw, -0.8 * s).addScaledVector(_lb, 0.6 * s);
      _md.copy(_ms).sub(_sh).setY(0).normalize(); const L0 = PIN_GRIP + 0.75 * PIN_HALF, el = 0.8;
      _c.copy(_ms).addScaledVector(_md, -L0 * Math.cos(el)); _c.y = L0 * Math.sin(el) + PIN_R;
      _Hl.lerpVectors(_b, _c, kd); _Hl.y += 1.5 * s * Math.sin(Math.PI * kd); _Hl.lerpVectors(_hpL, _Hl, smooth(k * 1.4));
      _pdw.copy(_U).multiplyScalar(0.75).addScaledVector(_fw, -0.65); _pdc.copy(_ms).sub(_c).normalize(); _pdw.lerp(_pdc, kd).normalize();
      carryDir(h, _pdc, 0.5); _pdw.lerp(_pdc, 1 - smooth(k * 1.4)).normalize();
      _q.copy(_sh).addScaledVector(_lb, 5 * s).addScaledVector(_fw, -1 * s); _q.y -= 4 * s;
      reachArm(h, 1, _Hl, _q); fistOn(h, 1, _pdw, 1.2, true, 0.25); resetHand(h, -1);
    } else if (xt > 0.1 && PINF.on) {
      // (the pin out of his hand as he goes over: it flies on ahead of him, tumbling, lands, skids and lies there)
      const x = xt - 0.1, tl = PINF.tl, fl = Math.min(x, tl), sl = Math.max(0, x - tl), sk = 3.5 * (1 - Math.exp(-2.5 * sl));
      pin.position.set(PINF.p.x + PINF.v.x * fl + Math.sin(PINF.yaw) * sk, x < tl ? PINF.p.y + PINF.v.y * x - 22 * x * x : PIN_R, PINF.p.z + PINF.v.z * fl + Math.cos(PINF.yaw) * sk);
      pin.quaternion.setFromEuler(_ef.set(0, PINF.yaw + Math.PI / 2 + 1.2 * fl + 0.7 * (1 - Math.exp(-3 * sl)), -TAU * fl / tl, 'YXZ'));
      if (x > tl && !LN.said.has('pinfall')) { LN.said.add('pinfall'); if (g.state === 'play') { g.audio?.sfx('clatter', 0.7); g.fx.dust(pin.position.x, 0, pin.position.z, 3, 2, 0.4); } }
      resetHand(h, 1); resetHand(h, -1);
    } else {
      // carried: hanging from his fist at his side while he argues, swinging up as he runs, coming up as he backs off in front of it
      carryDir(h, _pdc, nt > 0 ? Math.max(smooth((st.v - 18) / 8), 0.75 * smooth((nt - 0.45) / 0.7) * smooth((t1 - 0.2) / 0.5)) : 0);
      fistOn(h, 1, _pdc, 0.9, true, 0.55); resetHand(h, -1);
      if (xt > 0.1 && !PINF.on) { PINF.on = true; PINF.p.copy(pin.position); PINF.yaw = r.rotation.y; PINF.v.set(Math.sin(r.rotation.y) * 22, 8, Math.cos(r.rotation.y) * 22); PINF.tl = (8 + Math.sqrt(64 + 88 * Math.max(0, PINF.p.y - PIN_R))) / 44; }
    }
    if (grabK > 0) grab(h, ca, grabK);
    // ---- the trip: his right hand goes down onto the floor to save himself
    if (falling) {      // (his hands out ahead to take him: down onto the floor, the elbows giving; then flat, pushing up)
      const x = xt, kA = smooth(x / 0.12), land = smooth((x - 0.22) / 0.2), fx = Math.sin(FALL.ry), fz = Math.cos(FALL.ry);
      for (const side of [1, -1]) {
        armFrame(h, side); h.handPos(side, _b);
        _a.copy(_sh).addScaledVector(_lb, 2.2 * s); _a.x += fx * 8 * s; _a.z += fz * 8 * s; _a.y = lerp(_sh.y - 2 * s, 0.5 * s, land);
        if (ST.cx - _a.x < 7) _a.x = ST.cx - 7;      // (round 18: never flat on the floor of the runway, where the rat goes on past: on his own side of it)
        _a.lerpVectors(_b, _a, kA); _c.copy(_sh).addScaledVector(_lb, 5 * s); _c.y += 3 * s; reachArm(h, side, _a, _c); if (land > 0.5) flatHand(h, side, _r.set(fx, 0, fz));
      }
      h.pose.gripR = 0;
    }
    // ---- lines
    if (first && nt > 0.08) say(g, 'topo', h, 'handA', 'MALEDETTO TOPO!', 0.8);      // (damn rat!)
    else if (!first && nt > 0.3) say(g, 'topo', h, 'handA', '...TOPO.', 0.6);
    else if (nt <= 0 && o.talk > 0.5 && RW.said && RW.A && rz > 30 && rz < SR.N0) say(g, 'row' + RW.n, h, 'handA', RW.text, 0.8);      // (no new line once one of them has seen it)
    if (LN.said.has('topo') && LN.topoT === undefined) LN.topoT = gt;
    if (t1 < 1.0 && t1 > 0.3 && !(gt - LN.topoT < 1.2)) say(g, 'go', h, 'handA', RUN.go, 0.95);
    if (ev && mk.x > -0.25 && mk.x < 0.2 && ev === SR.fl.hb[1]) say(g, 'again', h, 'handA', 'ANCORA!', 0.8);
    if (t3 < 0.9 && t3 > 0.2) say(g, 'x3', h, 'handA', RUN.b3, 0.85);
  };

  /** THE YOUNG ONE (the burnt pan): the row; the notice (he grabs the other's arm if he saw it first; else the other's grab and jolt
   *  turn him round to it); the stare; at it first, with the pan (B2) - clumsy: overbalanced, a lurch on, a hand on the floor; up, round
   *  after it; a slap at the floor where it was - too late; after it, alongside; a stumble; and the dive from beside it (B4) */
  const perfCA = (g, rz, dt, gt) => {
    const h = ca, p = h.pose, r = h.root, st = M.ca, mp = mouse.root.position, P = SR.cA, s = h.opt.scale, [tA, , , tD] = SR.T, o = RW[1];
    const tau = (rz - SR.N0) / SP, rt = SR.rt[0], nt = tau - rt, first = SR.who === 0, ntO = tau - SR.rt[1];
    const notice = smooth(nt / 0.1), jolt = nt > 0 ? Math.exp(-nt * 7) * Math.sin(nt * 21) : 0, sty = SR.sty[0];
    const t2 = tti(0, rz), t4 = tti(3, rz), hbP = hb.root.position, xa = tau - tA;
    const ev = missOn(SR.fl.ca, tau), mk = ev ? missK(ev, tau, MK) : null, grabK = first ? bump(nt, 0.1, SR.rel - rt, 0.14, 0.12) : 0;
    const lurch = bump(xa, 0.12, 0.45, 0.1, 0.3), stum = bump(tau - SR.tS, -0.06, 0.22, 0.08, 0.3);
    let yaw, dive = 0, backing = false, look = 0;
    r.rotation.x = 0; r.position.y = 0;
    // ---- where he is
    const ryRow = rowPos(1, o, _q);
    if (nt <= 0) { _p.copy(_q); yaw = ryRow; }
    else if (t2 > 0.3) {
      track(SR.kCA, tau, _p); W(...P.home, _r); _p.addScaledVector(_q.sub(_r), 1 - smooth(nt / 0.6)); backing = t2 > 1.0;
      yaw = nt < 0.14 ? ryRow : first && nt < SR.rel - rt ? ryRow + 0.5 * wrap(yawTo(_p, mp) - ryRow) : t2 > 1.0 ? yawTo(_p, mp) : yawTo(_p, target(B2, 0, _t1));
    }
    else if (t2 > -0.22) { track(SR.kCA, tau, _p); yaw = yawTo(_p, target(B2, 0, _t1)); }
    else if (t4 > 0.8) { track(SR.kCA, tau, _p); if (xa < 0.75) yaw = yawTo(_p, target(B2, 0, _t1)); if (mk && mk.k > 0.05) { missSpot(ev, _ms); yaw = yawTo(_p, _ms); } }
    else if (t4 > DV) { const u = (0.8 - t4) / (0.8 - DV), K = SR.kCA[SR.kCA.length - 1]; W(lerp(K[1], P.p0[0], u), lerp(K[2], P.p0[1], u), _p); yaw = P.dy; dive = 1; }      // (the gather: a last stride, down)
    else { W(...P.p0, _p); yaw = P.dy; dive = 1; }
    HP.stand(p, gt * 0.9 + 5);
    let go = 0;
    if (dive && t4 < DV) {
      // THE DIVE (x: the time since he sprang): off both feet, head first down the room and a little in, the arms reaching out ahead;
      // down onto both hands (they take him, the elbows giving), the knees come down under him; then flat onto his chest and belly
      // along the way's side. The whole man is pitched about his pelvis (the root turned, the pelvis carried).
      const x = DV - t4, P0 = W(...P.p0, _q), ry = P.dy, fx = Math.sin(ry), fz = Math.cos(ry), fwd = kf(x, D4.fwd) * s, hy = kf(x, D4.hy) * s, pit = kf(x, D4.pit);
      r.rotation.set(pit, ry, 0); _Hh.set(0, h.HIP * s, 0).applyEuler(r.rotation);
      r.position.set(P0.x + fx * fwd - _Hh.x, hy - _Hh.y, P0.z + fz * fwd - _Hh.z);
      st.had = false; HQ.dive(p, smooth(x / 0.12), smooth((x - 0.36) / 0.14));
      p.y = 0; p.lean = 0; p.turn = 0; p.tilt = 0; p.twist = -0.12 * smooth((x - 0.4) / 0.1); p.side = 0;      // (as he goes flat his shoulders roll a little to the way: on his right)
      if (x > 0.47 && !LN.said.has('crash')) { LN.said.add('crash'); if (g.state === 'play') { g.audio?.sfx('thud', 1.3); g.fx.dust(P0.x + fx * 20 * s, 0, P0.z + fz * 20 * s, 10, 6, 0.6); g.director.shake(0.25); } }
    } else {
      go = locomote(h, st, _p, dt, !backing);
      if (yaw !== undefined && (go < 0.5 || backing || dive)) turnTo(h, yaw, dt, dive ? 12 : nt < 0.6 ? 4.5 : 7);
    }
    hipsLead(h, st, dt, dive ? 0 : go);
    // the row: he squares up and gives it back
    const row = 1 - notice;
    Object.assign(RB, o); RB.fist = true; RB.pan = true;
    if (row > 0) HQ.argue(p, RB, row * (1 - 0.6 * go));      // (a step in the row is still the row: the walk only under it)
    // ---- THE NOTICE (his own start, in his own way; the head to it at once, the body after; the stare)
    if (!first && ntO > 0.08 && nt < 0.05) { const k = smooth((ntO - 0.08) / 0.12); lookAt(h, hbP, 0.8 * k); p.brow = lerp(p.brow, -0.3, k); p.mouth = lerp(p.mouth, 0.2, k); }
    if (notice > 0 && t2 > 0.3) {
      const fr = notice * (1 - smooth((0.95 - t2) / 0.3)); HQ.startle(p, fr, jolt, -1, sty, SR.amp[0]); HQ.freeze(p, fr * 0.6, jolt);
      look = Math.min(0.9, smooth(nt / 0.08) * 0.95); p.mouth = Math.max(p.mouth, 0.5 * notice);
      const br = smooth((nt - 0.2) / 0.3) * (1 - smooth((1.0 - t2) / 0.2)); p.y += 0.12 * br * Math.sin(gt * 10 + 1); p.bend -= 0.03 * br * Math.sin(gt * 10 + 1);      // (breathing hard)
    }
    const holdPan = t2 > -0.2;      // (the pan is in his left fist until it is down and he lets go of it)
    if (holdPan && go >= 0.3) { p.aLp = lerp(p.aLp, 0.5, go); p.aLe = lerp(p.aLe, 1.25, go); p.aLa = lerp(p.aLa, 0.12, go); }
    if (go > 0.3 && nt > 0) { p.mouth = Math.max(p.mouth, 0.6); p.brow = 0.6; p.eye = 1.3; if (!dive) look = Math.max(look, 0.55); }
    // B2: in at it (two steps), the pan swung up beside his head ... down into a deep crouch, the pan brought down flat on his lane
    const up2 = smooth((0.62 - t2) / 0.3) * (1 - smooth((-0.22 - t2) / 0.2)), dn2 = ease.inQuad(clamp((0.26 - t2) / 0.26)) * (1 - smooth((-0.08 - t2) / 0.2));
    if (up2 > 0 && !dive) { HQ.squat(p, (0.35 + 0.65 * dn2) * up2, (0.15 + 0.85 * dn2) * up2, -1); look = 0.85 * up2 * (1 - 0.4 * dn2); p.brow = 1; p.mouth = Math.max(p.mouth, 0.45 + 0.5 * dn2); }
    // ... overbalanced by it: a lurch on, the arms out, and up (clumsy); later his own feet: a stumble
    if (lurch > 0 && !dive) { p.lean += 0.22 * lurch; p.bend += 0.12 * lurch; p.aRp = lerp(p.aRp, 0.7, lurch); p.aRa = lerp(p.aRa, 0.95, lurch); p.aRe = lerp(p.aRe, 0.5, lurch); p.aLp = lerp(p.aLp, 0.5, lurch); p.aLa = lerp(p.aLa, 0.9, lurch); p.aLe = lerp(p.aLe, 0.4, lurch); p.headP -= 0.25 * lurch; p.eye = 1.5; p.gripL = p.gripR = 0.1; }
    if (stum > 0 && !dive) { p.lean += 0.38 * stum; p.bend += 0.2 * stum; p.y -= 1.0 * stum; p.aRp = lerp(p.aRp, 1.2, stum); p.aRa = lerp(p.aRa, 0.7, stum); p.aRe = lerp(p.aRe, 0.4, stum); p.aLp = lerp(p.aLp, 1.0, stum); p.aLa = lerp(p.aLa, 0.8, stum); p.headP -= 0.3 * stum; p.eye = 1.55; p.mouth = Math.max(p.mouth, 0.9 * stum); }
    // ... the slap at the floor where it was (a miss): down into a lunge, the right hand slapped flat behind it
    if (mk && mk.k > 0 && !dive) { missSpot(ev, _ms); const k = mk.k, kd = mk.kd * k; HQ.squat(p, 0.25 * k + 0.6 * kd, 0.2 * k + 0.75 * kd, -1); p.twist += 0.25 * kd; p.brow = 1; p.mouth = Math.max(p.mouth, 0.5 + 0.4 * kd); look = 0; lookAt(h, _ms, 0.7 * k); }
    // B4: the gather - a last stride down into a crouch, eyes on it ... the dive (above) and the sweep
    const ck4 = dive ? smooth((0.8 - t4) / 0.14) : 0;
    if (ck4 > 0 && t4 >= DV) { HQ.squat(p, 0.55 * ck4, 0.5 * ck4, 1); look = 0.9 * ck4; p.aLp = lerp(p.aLp, -0.4, ck4); p.aLe = lerp(p.aLe, 0.5, ck4); p.aLa = lerp(p.aLa, 0.3, ck4); p.aRp = lerp(p.aRp, -0.5, ck4); p.aRe = lerp(p.aRe, 0.5, ck4); p.aRa = lerp(p.aRa, 0.3, ck4); p.brow = 1; p.mouth = 0.4; }
    if (look > 0) lookAt(h, mp, look);
    // ---- the legs (before apply): flat on the floor whenever he stands; planted for B2's crouch, the slap and B4's gather
    if (!(dive && t4 < DV)) {
      preHips(h, true); ground(h, 1 - go); floorClamp(h, go);
      stick(h, st, dt, (up2 > 0 && !dive && t2 > -0.3) || (mk && mk.k > 0.001 && !dive) || ck4 > 0);
      const ay = ANK * s;
      if (up2 > 0 && !dive && t2 > -0.3) {          // (B2: the right foot ahead, the left back - up on the ball of it as he goes down deep)
        const R2 = W(...P.s1, _f1); W(0, SR.B[0], _q); _pdc.set(_q.x - R2.x, 0, _q.z - R2.z).normalize(); _sv.set(_pdc.z, 0, -_pdc.x);
        const toe = 0.7 * dn2, y2 = Math.atan2(_pdc.x, _pdc.z);
        _pl.copy(R2).addScaledVector(_pdc, -1.6 * s).addScaledVector(_sv, 2.4 * s); _pl.y = ankH(h, toe);
        _pr.copy(R2).addScaledVector(_pdc, 2.0 * s).addScaledVector(_sv, -2.3 * s); _pr.y = ay;
        const wu = smooth((0.64 - t2) / 0.08), er = smooth((0.62 - t2) / 0.22), el = smooth((0.48 - t2) / 0.22);      // (into it: the front foot, then the back one - each picked up and put down, not dragged)
        if (t2 > 0) { stepTo(h, st, 1, _pl, el, wu, { toe: toe * el, out: 0.25, yaw: y2 + 0.35 }); stepTo(h, st, -1, _pr, er, wu, { out: 0.2, yaw: y2 - 0.1 }); }
        else { legTo(h, 1, _pl, { w: wu, toe, out: 0.25, yaw: y2 + 0.35 }); legTo(h, -1, _pr, { w: wu, out: 0.2, yaw: y2 - 0.1 }); }
      }
      if (mk && mk.k > 0.001 && !dive) {          // (the slap: a lunge - the right foot out ahead towards it, the left knee nearly down behind)
        track(SR.kCA, ev.t, _f1); missSpot(ev, _q); _pdc.set(_q.x - _f1.x, 0, _q.z - _f1.z).normalize(); _sv.set(_pdc.z, 0, -_pdc.x);
        const k = smooth(mk.k * 3), toe = 0.75 * mk.kd, y2 = Math.atan2(_pdc.x, _pdc.z), er = smooth((mk.x + 0.32) / 0.2), el = smooth((mk.x + 0.2) / 0.2);
        _pr.copy(_f1).addScaledVector(_pdc, 2.4 * s).addScaledVector(_sv, -1.9 * s); _pr.y = ay;
        _pl.copy(_f1).addScaledVector(_pdc, -2.0 * s).addScaledVector(_sv, 2.0 * s); _pl.y = ankH(h, toe);
        if (mk.kb > 0) { legTo(h, -1, _pr, { w: k, out: 0.2, yaw: y2 - 0.15 }); legTo(h, 1, _pl, { w: k, toe: toe * (1 - mk.kb), out: 0.25, yaw: y2 + 0.3 }); }
        else { stepTo(h, st, -1, _pr, er, k, { out: 0.2, yaw: y2 - 0.15 }); stepTo(h, st, 1, _pl, el, k, { toe: toe * el, out: 0.25, yaw: y2 + 0.3 }); }
        if (k > 0.999 && el > 0.999) stuck(h, st);
      }
      if (ck4 > 0 && t4 >= DV) {     // (B4's gather: both feet come down together under him, ready to spring)
        const R4 = W(...P.p0, _f1); _pdc.set(Math.sin(P.dy), 0, Math.cos(P.dy)); _sv.set(_pdc.z, 0, -_pdc.x);
        const toe = 0.35 * ck4, y4 = P.dy, hop = 1.0 * s * Math.sin(Math.PI * ck4);
        _pl.copy(R4).addScaledVector(_pdc, 0.8 * s).addScaledVector(_sv, 2.5 * s); _pl.y = ankH(h, toe, 2.6) + hop;
        _pr.copy(R4).addScaledVector(_pdc, -0.9 * s).addScaledVector(_sv, -2.5 * s); _pr.y = ankH(h, toe, 2.6) + hop;
        legTo(h, 1, _pl, { w: ck4, toe, out: 0.3, yaw: y4 + 0.3 }); legTo(h, -1, _pr, { w: ck4, toe, out: 0.3, yaw: y4 - 0.3 });
      }
    } else {
      // the dive's legs: pushing off the floor (where they were planted, up onto the toes) ... trailing in the air ... the knees down
      // under him, the shins along the floor behind, the feet on their tops ... and out straight behind him as he goes flat
      preHips(h, true);
      const x = DV - t4, R4 = W(...P.p0, _f1); _pdc.set(Math.sin(P.dy), 0, Math.cos(P.dy)); _sv.set(_pdc.z, 0, -_pdc.x);
      const y4 = P.dy, wPush = 1 - smooth((x - 0.05) / 0.06), wKnee = smooth((x - 0.27) / 0.08);
      if (wPush > 0) {
        const toe = lerp(0.35, 1.0, smooth(x / 0.08));
        _pl.copy(R4).addScaledVector(_pdc, 0.8 * s).addScaledVector(_sv, 2.5 * s); _pl.y = ankH(h, toe, 3.0);
        _pr.copy(R4).addScaledVector(_pdc, -0.9 * s).addScaledVector(_sv, -2.5 * s); _pr.y = ankH(h, toe, 3.0);
        legTo(h, 1, _pl, { w: wPush, toe, out: 0.3, yaw: y4 + 0.3 }); legTo(h, -1, _pr, { w: wPush, toe, out: 0.3, yaw: y4 - 0.3 });
      }
      if (wKnee > 0) for (const side of [1, -1]) {
        const l = h.j.legs[side > 0 ? 0 : 1]; l.hip.updateWorldMatrix(true, false); _f2.setFromMatrixPosition(l.hip.matrixWorld);
        const back = Math.min(10.3 * s, Math.sqrt(Math.max(0, (LEG_A * s) ** 2 - (_f2.y - 1.45 * s) ** 2)) + 5.1 * s);      // (the knee on the floor, the shin flat behind it)
        _f2.addScaledVector(_sv, side * 0.6 * s).addScaledVector(_pdc, -back); _f2.y = 1.35 * s;
        legTo(h, side, _f2, { w: wKnee, toe: 2.8, yaw: y4, out: 0.15 });      // (the foot on its top, the sole up)
      }
    }
    if (!(dive && t4 < DV)) { if ((up2 > 0 && !dive && t2 > -0.3 && t2 < 0.3) || ck4 > 0.999) stuck(h, st); antiSkate(h, st); preHips(h, true); floorClamp(h, 1); } else antiSkate(h, st, false);
    const flinch=bump(-tti(1,rz),.1,.32,.095,.23);
    p.headY-=flinch*.33; p.headP+=flinch*.13; p.bend-=flinch*.10;
    p.aRa+=flinch*.22; p.eye+=flinch*.16;
    h.ikOff(1); h.ikOff(-1); h.apply(dt); feet(h);
    if (dive && t4 < DV) { const k = smooth((DV - t4 - 0.3) / 0.15); for (const S of ['L', 'R']) h.B['apron' + S].rotation.x = lerp(h.B['apron' + S].rotation.x, 0.35, k); }      // (lying on it: the apron pressed in against his legs)
    resetHand(h, 1); resetHand(h, -1);
    // ---- THE PAN: in his left fist, level, while they row (he holds it out: look at it!); swung up beside his head as he comes
    // in and brought down flat on the lane, turning over as it comes (to trap him under it) - and left where it lands, rocking
    target(B2, 0, _t1);
    if (holdPan) {
      const ry = r.rotation.y + 0.95 * (1 - notice); _pdc.set(Math.sin(ry), 0.12, Math.cos(ry)).normalize(); _pu.set(0, 1, 0);      // (out to his left of the two of them while they row)
      if (up2 > 0.01 && !dive) {
        const k = smooth(dn2 / 0.9), kr = smooth(up2 * 1.2); armFrame(h, 1);
        _r.copy(_t1).sub(_sh).setY(0).normalize();                                                    // (from his shoulder out to the spot)
        _b.copy(_sh).addScaledVector(_lb, 3.0).addScaledVector(_fw, 1.0); _b.y += 5.5;              // (ready: the fist up beside his head, the pan over his shoulder)
        _a.copy(_t1).addScaledVector(_r, -PAN_GRIP); _a.y = PAN_H - PAN_Y + 0.9;                      // (down: the pan upside down on the spot, the handle level)
        h.handPos(1, _hpL); _c.lerpVectors(_b, _a, k); _c.y += 2.2 * Math.sin(Math.PI * k); _c.lerpVectors(_hpL, _c, kr);
        _q.copy(_sh).addScaledVector(_lb, 7); _q.y -= 1 + 3 * k; reachArm(h, 1, _c, _q);
        const tip = lerp(-0.9, 0.0, k), ro = Math.PI * smooth(k * 1.15);                             // (the pan up and back behind the fist ... level; turning over)
        _pdw.copy(_r).multiplyScalar(Math.cos(tip)).addScaledVector(_U, -Math.sin(tip)).lerp(_pdc, 1 - kr).normalize();
        _pu.set(0, Math.cos(ro), 0).addScaledVector(_lb, Math.sin(ro));
        fistOn(h, 1, _pdw, 1.3, true, 0.1, pan, PAN_GRIP, _pu); pan.position.addScaledVector(_y, -PAN_Y);
        if (k > 0.2) { _v.copy(_t1).sub(pan.position).setY(0).multiplyScalar(k); _c.add(_v); reachArm(h, 1, _c, _q); fistOn(h, 1, _pdw, 1.3, true, 0.1, pan, PAN_GRIP, _pu); pan.position.addScaledVector(_y, -PAN_Y); }      // (and onto the spot itself: his lane, not half the next one)
        // the other hand: out and down for his balance, onto the floor beside the spot as he lands on it
        armFrame(h, -1); _b.copy(_sh).addScaledVector(_lb, 3.5).addScaledVector(_fw, 3.5); _b.y -= 3;
        _a.copy(_t1).addScaledVector(_lb, 5.5).addScaledVector(_fw, -3); _a.y = 0.7; _c.lerpVectors(_b, _a, k); h.handPos(-1, _hpR); _c.lerpVectors(_hpR, _c, kr);
        _q.copy(_sh).addScaledVector(_lb, 7); _q.y -= 2 + 3 * k; reachArm(h, -1, _c, _q); if (k > 0.5) flatHand(h, -1, _fw); h.pose.gripR = 0;
      } else { fistOn(h, 1, _pdc, 0.9, true, 0.3, pan, PAN_GRIP, _pu); pan.position.addScaledVector(_y, -PAN_Y); if (grabK > 0) grab(h, hb, grabK); }
      PANQ.copy(pan.quaternion); PANP.copy(pan.position); PANset = true;
    } else {
      // on the floor where it came down, upside down, rocking round on its rim until it is still
      // (where his hand left it; a run that picks up after it finds it lying by the spot)
      if (!PANset) { PANP.set(_t1.x, PAN_H, _t1.z); PANQ.set(1, 0, 0, 0).multiply(_qb.setFromAxisAngle(_U, 0.7 + PANY)); PANset = true; }
      const x = -t2 - 0.2, wob = 0.16 * Math.exp(-3.5 * x); _pq.setFromEuler(_ef.set(wob * Math.sin(x * 17), 0, wob * Math.cos(x * 17)));
      pan.position.copy(PANP); pan.position.y = lerp(PANP.y, PAN_H, smooth(x / 0.08)) + Math.abs(wob) * 1.5; pan.quaternion.copy(_pq).multiply(PANQ);
    }
    // ---- the slap (a miss): the right hand up ... and slapped flat on the floor where it was
    if (mk && mk.k > 0.001 && !dive) {
      const k = mk.k, kd = mk.kd; missSpot(ev, _ms); armFrame(h, -1);
      _b.copy(_sh).addScaledVector(_U, 2.5 * s).addScaledVector(_fw, 1.5 * s).addScaledVector(_lb, 1.2 * s);
      _c.copy(_ms); _c.y = 0.55 * s; _a.lerpVectors(_b, _c, kd); h.handPos(-1, _b); _a.lerpVectors(_b, _a, smooth(k * 1.4));
      _q.copy(_sh).addScaledVector(_lb, 5 * s).addScaledVector(_fw, -1.5 * s); _q.y += 1.5 * s; reachArm(h, -1, _a, _q); if (kd > 0.4) flatHand(h, -1, _md.copy(_ms).sub(_sh).setY(0).normalize());
      if (mk.x > 0 && !LN.said.has('m' + ev.t)) { LN.said.add('m' + ev.t); if (g.state === 'play') { g.audio?.sfx('stomp', 0.6); g.fx.dust(_ms.x, 0, _ms.z, 3, 2.2, 0.4); } }
    }
    if (dive && t4 < DV) {
      // the hands: reaching out ahead of him in the air, down onto two spots a shoulder's width apart (they take him: the elbows
      // give as he comes down on them); then the right (the way's side) goes out flat along the floor and sweeps round across the
      // way, palm down, while the left stays pushing on the floor - and after it he pulls the arm back in under his shoulder
      const x = DV - t4, A = armLen(h), R4 = W(...P.p0, _f1), ry = r.rotation.y, fx = Math.sin(ry), fz = Math.cos(ry);
      const kA = smooth((x - 0.01) / 0.08), land = smooth((x - 0.08) / 0.18);
      for (const side of [1, -1]) {
        armFrame(h, side);
        const hx = R4.x + (fx * 17 + _lb.x * 2.9) * s, hz = R4.z + (fz * 17 + _lb.z * 2.9) * s;      // (_lb: outward, this arm's side)
        _a.set(hx - fx * 4 * s * (1 - land), (0.45 + 6 * (1 - land)) * s, hz - fz * 4 * s * (1 - land));
        h.handPos(side, _b); _a.lerpVectors(_b, _a, kA);
        if (side < 0 && x > DV - SWEEP.t0) {
          // the sweep: from the floor under his shoulder, out ahead along it (u0) and round across the way (th from ahead to square across)
          const u0 = smooth((x - (DV - SWEEP.t0)) / 0.08), u = clamp((SWEEP.t0 - t4) / SWEEP.len), sw = ease.inOutQuad(u), back = smooth((SWEEP.back - t4) / 0.35);
          const th = lerp(SWEEP.a0, SWEEP.a1, sw), dx = fx * Math.cos(th) + _lb.x * Math.sin(th), dz = fz * Math.cos(th) + _lb.z * Math.sin(th), rch = lerp(0.87, 0.45, back) * A;
          _q.set(_sh.x + dx * rch, 0.7 * s, _sh.z + dz * rch); _a.lerp(_q, u0); _a.y += 1.5 * s * Math.sin(Math.PI * u0);
          _c.set(_sh.x - fx * 3 * s + _lb.x * 2 * s, lerp(4.5, -6, u0) * s, _sh.z - fz * 3 * s + _lb.z * 2 * s);      // (the elbow down: the whole forearm flat along the floor, across the way at his height)
          reachArm(h, -1, _a, _c); if (u0 > 0.3) flatHand(h, -1, _r.set(dx, 0, dz)); else if (land > 0.6) flatHand(h, -1, _r.set(fx, 0, fz));
          continue;
        }
        _c.copy(_sh).addScaledVector(_lb, 5 * s).addScaledVector(_fw, -2 * s); _c.y += 4 * s;      // (the elbows out, back and up)
        reachArm(h, side, _a, _c); if (land > 0.6) flatHand(h, side, _r.set(fx, 0, fz));
      }
      h.pose.gripL = h.pose.gripR = 0;
    }
    // ---- lines (the second one: a gasp)
    if (first && nt > 0.08) say(g, 'ecco', h, 'handB', 'ECCO!', 0.8);
    else if (!first && nt > 0.05 && !LN.said.has('gasp')) { LN.said.add('gasp'); if (g.state === 'play') g.audio?.sfx('gasp', 0.8); }
    if (nt <= 0 && o.talk > 0.5 && RW.said && !RW.A && rz > 30 && rz < SR.N0) say(g, 'row' + RW.n, h, 'handB', RW.text, 0.75);
    if (t2 < 0.6 && t2 > 0.1) say(g, 'x2', h, 'handB', first && RUN.b2 === 'ECCO!' ? 'ADDOSSO!' : RUN.b2, 0.85);
    if (t4 < 0.95 && t4 > 0.5) say(g, 'x4', h, 'handB', 'TOPOLINO!', 0.9);
  };

  /** the lens leans to whoever is about to act (in place before his cause, until his blow has landed) */
  const PANQ = new THREE.Quaternion(), PANP = V(); let PANY = 0, PANset = false;
  const PINF = { on: false, p: V(), v: V(), yaw: 0, tl: 0.4 };      // (the pin, once it has flown out of his hand)
  // per blow (in the order of SR.B: the pan, the pin, the flat swing, the dive): [aim, lens] sideways (+ his right), and the tti it
  // comes in from / goes out from (the flat swing lets go at once: the dive's man is coming up on the other side by then)
  const LEAN = [[-3, 0, 1.75, -0.15, 0], [3, 2.5, 1.75, -0.15, 0], [3.5, 1.5, 1.75, -0.04, 2], [-3, 5, 1.8, -0.15, 8]];      // (v77: the bat from behind the rat, not from behind the man - his pin, wound back low and then round across the way, is never behind his own body; the dive from the far side of the way - the arm on the floor, not his back)      // (+ the lens a little wider for the dive: [4])
  const lean = (c) => {
    if (c !== store) return;
    // (each blow's striker well inside the frame from before his wind-up to the blow: the lens leans its aim, and slides over, to
    // the side he strikes from - the young one's dive comes from alongside, a little behind the rat: the lens slides out to him.
    // Blended by weight, so going from one man to the other is a move, never a jump)
    const rz = PR_.at(c.s, _g).z; let wa = 0, wp = 0, wf = 0, ws = 0;
    SR.B.forEach((zb, i) => { const t = (zb - rz) / SP, L = LEAN[i], w = smooth((L[2] - t) / 0.3) * (1 - smooth((L[3] - t) / 0.22)); wa += w * L[0]; wp += w * L[1]; wf += w * L[4]; ws += w; });
    if (ws > 1) { wa /= ws; wp /= ws; wf /= ws; }
    const f = c.frame; dir.wantTgt.x += f.rx * wa; dir.wantTgt.z += f.rz * wa; dir.wantPos.x += f.rx * wp; dir.wantPos.z += f.rz * wp; dir.wantFov += wf;
    // the last stretch: the lens drifts over to his right (where the gap is) - the young one on the floor goes out on the left
    const ke = smooth((rz - SR.B[3] - 1) / 9); if (ke > 0) { dir.wantTgt.x += f.rx * 6 * ke; dir.wantTgt.z += f.rz * 6 * ke; dir.wantPos.x += f.rx * 5 * ke; dir.wantPos.z += f.rz * 5 * ke; }
  };

  // ================================================================== 1. THE ESCAPE
  const SHOUT_AT = (() => { const f = PR_.at(0, {}); return V(f.x - f.fx * 14, 15, f.z - f.fz * 14); })();      // (the chef, inside the kitchen, a few strides back from the door: his head)
  const shouts = [{ s: 4, who: 'chef', text: 'PRENDETELO!' }, { s: 26, who: 'chef', text: 'FERMATI!' }, { s: 52, who: 'chef', text: 'LADRO!' }];
  const escape = new RunClip(game, {
    name: 'escape', path: PR_, speed: SP, s0: 0, s1: S_STORE,
    // Continue the trolley shot through the doorway, then show the floor
    // between the spilled onions and the sack before lowering the camera.
    camKeys: [{ ...X.traffic.camKeys[X.traffic.camKeys.length - 1], s: 0 },
      { s: 21, ...CAM, height: CAM.height + 1.9, fovH: CAM.fovH + 3, follow: 0.62 },
      { s: 46, ...CAM, height: CAM.height + 1.9, fovH: CAM.fovH + 3, follow: 0.62 },
      { s: S_STORE, ...CAM }],
    onEnter(g, c) {
      g.quiet = true; mouse.cheeseVisible = true; mouse.override = null; mine = true;
      if (c.s < 1) { dir.blend(0.01); dir.heading = PR_.at(0, _g).heading; dir.headingInit = true; }      // (straight on from the traffic: no move of the lens)
      this.said = shouts.map((e) => c.s > e.s); this.bed = false; resetLines(c.s); if (c.s > 1) { M.hb.had = M.ca.had = false; M.hb.lk = M.ca.lk = M.hb.ak = M.ca.ak = null; }
    },
    onUpdate(g, c, dt) {
      // the kitchen is still in full cry behind him: the traffic's people carry on (they were stopped with their clip)
      if (X.traffic) { const sv = X.s + c.s; for (const h of X.traffic.hazards) if (h.active && !h.off) { if (sv > h.sHit + 60) { h.active = false; h.onHide?.(g); } else h.anim((h.sHit - sv) / X.traffic.speed, dt, g, X.traffic); } }
      // (from the kitchen behind him: heard from the door he ran out of, further off with every shout)
      shouts.forEach((e, i) => { if (!this.said[i] && c.s >= e.s) { this.said[i] = true; g.audio?.voice(e.who, e.text, 1.3, SHOUT_AT); } });
      if (!this.bed && c.s > sAtZ(30)) { this.bed = true; g.audio?.scene('chase2'); }
    },
  });

  // ================================================================== 2 + 3. THE ROW AND THE ATTACK
  const store = new RunClip(game, {
    name: 'storeroom', path: PR_, speed: SP, s0: S_STORE, s1: S_END,
    camKeys: [{ s: S_STORE, ...CAM }, { s: sAtZ(104), ...APPROACH }, { s: sAtZ(SR.N0 - 1), ...APPROACH }, { s: sAtZ(SR.N0 + 9), ...ROOM }, { s: S_END, ...ROOM }],
    onEnter(g, c) { g.quiet = true; mouse.cheeseVisible = true; mouse.override = null; mine = true; if (c.s <= S_STORE + 0.5) dir.blend(0.01); resetLines(c.s); aimOnly(c.s); ctReset(c.s); const z = PR_.at(c.s, _g).z; if (Math.abs(z - M.rz) > 4) { M.hb.had = M.ca.had = false; M.hb.lk = M.ca.lk = M.hb.ak = M.ca.ak = null; } if (z < rzAt(SR.tT)) PINF.on = false; },
    onUpdate(g, c) {
      lean(c);      // (the slide under the bat and the jump over the grab: THE ARROW, game.js - the hand it had is gone)
      // (the owner: "with these two, a little more time to jump or to go under - 20, 30 % more": the world eases down to 0.77 of
      // its speed from just before each is announced until it has gone past - every second of it 1.3 s for the player)
      if (g.state === 'play') { let k = 0; for (const h of [B3, B4]) { if (h.off) continue; const t = (h.sHit - c.s) / c.speed; k = Math.max(k, smooth((1.95 - t) / 0.5) * (1 - smooth((-0.12 - t) / 0.35))); } if (k > 0) g.slowTarget = Math.min(g.slowTarget, 1 - 0.23 * k); }
    },
  });
  store.hazards.push(...hazards);
  // THE BAT asks for the one move nothing else in here does - down, under it - and a jump looks as likely: the tutorial's hand shows
  // the slide (its stroke ends 0.45 s before the blow, the moment to swipe), on every attempt - a rewind too - until he is down.
  const HAND_SHOW = 1.6, HAND_SWIPE = 0.45, DH = { on: false, slid: false, s: -1 };
  const duckHand = (g, c) => {
    const tti = (B3.sHit - c.s) / c.speed;
    if (c.s < DH.s - 0.5) DH.slid = false; DH.s = c.s;      // (a rewind: back before it, the hand again)
    if ((g.player.sliding || g.player.air) && tti < HAND_SHOW && tti > -0.3) DH.slid = true;      // (v43: over it counts too)
    // (v75: no hand here any more - only the tutorial's teaches; the swing itself, slowed a breath, says "under")
    if (g.arrowsOn && !B3.off && !DH.slid && tti < HAND_SHOW && tti > -0.1) { DH.on = true; g.ui.finger?.('down', (HAND_SHOW - tti) / (HAND_SHOW - HAND_SWIPE), clamp((tti + 0.1) / 0.2)); }
    else if (DH.on) { DH.on = false; g.ui.fingerOff?.(); }
  };
  /** this run's plan: where he is when they see him, who sees it first and how long the other takes, how each of them starts, where
   *  the four blows fall, the misses, the stumbles, the row's turns and gestures - never the same twice. (The run's dice: as many
   *  draws from them as ever - the other sections' dice do not move - and a stream of our own seeded from them; a restart of the
   *  same run plays the same plan.) */
  const replan = (rng) => {
    const d = [0, 0, 0, 0, 0, 0, 0].map(() => (rng ? rng() : 0.5)), R = rng ? mulberry32(Math.floor(d[0] * 4294967295) ^ Math.floor(d[4] * 999983) ^ 0x5bd1) : () => 0.5;
    SR.N0 = 110 + 6 * d[0]; SR.who = d[1] < 0.5 ? 0 : 1;
    const F = SR.who, rF = 0.04 * R(), rS = rF + 0.3 + 0.4 * R();      // (the one who sees it; the other picks it up from him 0.3 - 0.7 s later)
    SR.rt[F] = rF; SR.rt[1 - F] = rS; SR.rel = Math.max(rS + 0.18, rF + 0.62);
    const s0 = Math.floor(R() * 3); SR.sty[0] = s0; SR.sty[1] = (s0 + 1 + Math.floor(R() * 2)) % 3; SR.amp[0] = 0.8 + 0.4 * R(); SR.amp[1] = 0.8 + 0.4 * R();
    const [rc, rh] = SR.rt, kc0 = F === 0 ? SR.rel + 0.4 : rc + 0.34;
    const tA = Math.max(1.85 + 0.3 * d[2], rc + 1.4 + 0.2 * R(), kc0 + 1.12);              // (a beat of shock before the first go at it)
    const tB = Math.max(tA + 1.32 + 0.25 * d[3], rh + 2.15 + 0.2 * R());      // (two steps aside in a row: room for a 0.9 s reaction)
    const tC = tB + 2.45 + 0.3 * d[4], tD = tC + 1.45 + 0.15 * d[5];
    SR.T = [tA, tB, tC, tD]; layout(R);
    SR.B.forEach((z, i) => { sB[i] = sAtZ(z); hazards[i].sHit = hazards[i].sBase = sB[i]; });
    PANY = 3 * d[6]; PANset = false; PINF.on = false;
    buildRow(R);
    // the onion basket stands where the bearded one will back into it: at his left hip, just behind him (it goes over away from him)
    track(SR.kHB, SR.tK, _v); W(0, rzAt(SR.tK), _a); _b.copy(_a).sub(_v).setY(0).normalize(); _c.set(_b.z, 0, -_b.x);
    BK.p.copy(_v).addScaledVector(_c, 2.0 * TS.k).addScaledVector(_b, -1.1 * TS.k); BK.g.position.copy(BK.p);
    _a.copy(_c).multiplyScalar(0.8).addScaledVector(_b, -0.6); BK.g.rotation.y = Math.atan2(-_a.z, _a.x);
    // the lens stays long on them through the fright (the start, the stare), then goes up and out to the room
    const K = store.camKeys; K[1].s = sAtZ(Math.min(104, SR.N0 - 13)); K[2].s = sAtZ(SR.N0 + 6); K[3].s = sAtZ(SR.N0 + 17);
  };
  replan(null);
  // (a turn of the row already under way where the clip picks up - escape -> storeroom, a retry - is not started over: its line
  // was said, or would now come in late)
  const resetLines = (s) => { const rz = PR_.at(s, _g).z, tr = game.playTime || 0; LN.said.clear(); LN.topoT = undefined; if (rz > SR.N0) { for (const k of ['topo', 'ecco', 'gasp']) LN.said.add(k); LN.topoT = -99; for (const u of ROW.turns) LN.said.add('row' + u.n); } else for (const u of ROW.turns) if (u.t0 + u.lead <= tr) LN.said.add('row' + u.n); };
  // THE CORRIDOR'S STORES HAVE COME DOWN INTO THE WAY (v65 - the owner: on with the lap's way of doing things; "as if thrown or put
  // down at random, like a real restaurant"). Two things, both off the stacks that stand along its walls (look/set.js), both light -
  // the escape is still the breather before the storeroom, and the last second and a half before its door is bare, for the row:
  //   THE CRATE off the pile by the east wall (z 52): gone over into the lane at the pile's foot, its onions out along the wall -
  //   the left lane: the middle and the right go by.
  //   THE SACK OF FLOUR off the sacks a little further on (z 60): down right across the flags - over it (the arrow).
  // A hit is a hit (a heart, and back before it). No dice: they lie the same every run.
  const mk = (fn) => { const b = new FacetBuilder(); fn(b); const m = b.mesh(VFACET); m.castShadow = true; m.receiveShadow = true; return m; };
  const E1 = new Lying(game, PR_, { type: 'crate', s: sAtZ(50.2), kind: 'lane', lanes: [-1], al: 3.3, lat: -4.1, yaw: 0, mesh: mk((b) => {
    KIT.crateTipped(b, 0.15, 0.9, { w: 4.2, ry: Math.PI - 0.3, kind: 'onion', seed: 7, color: 0x8a6238 });      // (its far corner against the pile's foot; its near edge on the lane's line)
    KIT.spill(b, 'onion', [[-0.9, -2.3, 1], [0.6, -3.1, 0.92], [2.2, -2.4, 1.05], [1.5, -3.9, 0.9], [3.3, -3.3, 0.96], [3.0, -2.0, 1]], 4);
    KIT.scraps(b, [[-1.2, -3.6], [0.4, -4.3], [2.6, -4.4]], 0xb08a52);
  }) });
  const E2 = new Lying(game, PR_, { type: 'sack', s: sAtZ(63.5), kind: 'low', lanes: [-1, 0, 1], al: 1.5, lat: -2.3, yaw: 0.09, mesh: X.LESSON_PROPS ? mk((b) => X.LESSON_PROPS.sackBody(b, true)) : undefined });
  const lying = [E1, E2];
  // A single continuous route is already laid below, including the jump.
  for (const h of lying) h.noTrail = true;
  escape.hazards.push(...lying);
  // a line of crumbs down the corridor: down the middle past the crate, up over the sack, and on (the escape is a breather)
  for (let s = sAtZ(34); s < E2.sHit - 6.5; s += 2.6) game.pickups.add(escape, s, 0);
  { const sp = SP, a = E2.sHit - 0.3 * sp, b2 = E2.sHit + 0.3 * sp; for (let s = a; s <= b2 + 0.01; s += 2.4) { const u = clamp((s - a) / (b2 - a)); game.pickups.add(escape, s, 0, 0.95 + 2.8 * 4 * u * (1 - u)); } }
  for (let s = E2.sHit + 7.6; s < sAtZ(88); s += 2.6) game.pickups.add(escape, s, smooth((s - E2.sHit - 7.6) / 7));

  // ================================================================== 4. THE GAP
  // the broken board low in the far wall (ST.gap), half behind a sack: he cuts behind the sack and is gone; the lens turns
  // after him and finds it; the bearded one's pin comes down on the sack a moment too late; a breath of light; dark
  const GAP = ST.gap, IN = V(GAP.x, 0, GAP.z + 2.2), VIA = V(GAP.x + 6.5, 0, GAP.z - 5.5), gA = {}, P0 = V(), SACK = V(ST.sack[0], 0, ST.sack[1]);
  const T_IN = 1.05;
  const gap = new CineClip(game, {
    name: 'gap', dur: 2.25, bars: false, dof: 0.3,
    onEnter(g) {
      mine = true; P0.copy(mouse.root.position); this.c0 = { px: dir.pos.x, py: dir.pos.y, pz: dir.pos.z, tx: dir.tgt.x, ty: dir.tgt.y, tz: dir.tgt.z }; this.in = this.whack = false;
      g.audio?.music?.(false, 1.8);      // (the chase music, on since the chef's scream, fades out as he slips through)
      g.player.reset(0); mouse.override = null; dir.held(0.7);
    },
    onUpdate(g, c, t, dt) {
      const mp = mouse.root.position, u = clamp(t / T_IN);
      // a quick curve: on, a cut to the right behind the sack, and in under the broken board (quadratic: P0 -> VIA -> IN)
      const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), cc = u * u;
      mp.set(a * P0.x + b * VIA.x + cc * IN.x, 0, a * P0.z + b * VIA.z + cc * IN.z);
      const tx = 2 * (1 - u) * (VIA.x - P0.x) + 2 * u * (IN.x - VIA.x), tz = 2 * (1 - u) * (VIA.z - P0.z) + 2 * u * (IN.z - VIA.z);
      mouse.root.rotation.set(0, Math.atan2(tx, tz), 0); mouse.setState(u > 0.9 ? 'slide' : 'run', 0.06); g.mparams.runRate = 30; g.mparams.u = 0.3; g.groundY = 0;
      if (t > T_IN * 0.92 && !this.in) { this.in = true; g.audio?.sfx('scurry'); g.fx.dust(GAP.x, 0, GAP.z - 0.8, 4, 2.5, 0.5); }
      mouse.root.visible = t < T_IN + 0.08;
      SET.draught.mat.uniforms.gain.value = smooth((t - T_IN) / 0.4); SET.draught.mat.uniforms.time.value = g.playTime;
      // the lens: from the room shot, down and round after him as he turns - the sack, and behind it the broken board
      const k = ease.inOutCubic(clamp(t / 1.2));
      gA.px = lerp(this.c0.px, GAP.x + 17, k); gA.py = lerp(this.c0.py, 4.6, k); gA.pz = lerp(this.c0.pz, GAP.z - 5.5, k);      // (low by the wall, east of the sack: the boards and the slot past it)
      gA.tx = lerp(this.c0.tx, lerp(mp.x, GAP.x - 1, 0.6), k); gA.ty = lerp(this.c0.ty, 2.6, k); gA.tz = lerp(this.c0.tz, GAP.z - 0.5, k);
      dir.free(gA.px, gA.py, gA.pz, gA.tx, gA.ty, gA.tz, lerp(ROOM.fovH, 40, k), 0, 72);
      g.focusAt(lerp(mp.x, GAP.x, k), 1.5, lerp(mp.z, GAP.z, k));
      // dark: the iris closes on the gap
      const gfx = g.app.gfx, ki = clamp((t - 1.55) / 0.6);
      if (ki > 0) { const sp = _v.set(GAP.x, 1.5, GAP.z).project(g.app.camera); gfx.iris.x = clamp(sp.x * 0.5 + 0.5, 0.1, 0.9); gfx.iris.y = clamp(sp.y * 0.5 + 0.5, 0.1, 0.9); gfx.iris.r = lerp(1.5, 0, ease.inCubic(ki)); }
    },
    onExit(g) { mouse.root.visible = true; g.app.gfx.iris.r = 0; this.whack = false; },
  });
  // ================================================================== per frame
  const clips = [escape, store, gap], early = X.seen || [];
  const camP = game.app.camera.position;
  // (their eyes - two glossy spheres each, 1344 triangles apiece - are off while they are specks down the corridor: the budget)
  const EYES = [hb, ca].map((h) => { const a = []; h.B.head.traverse((m) => { if (m.isMesh && m.geometry === eyeGeometry()) a.push(m); }); return [h, a]; });
  const eyesFar = () => { for (const [h, a] of EYES) { const on = Math.hypot(h.root.position.x - camP.x, h.root.position.z - camP.z) < 110; for (const m of a) m.visible = on; } };
  const update = (g, dt) => {
    FRAME++;
    const c = g.clip, play = g.state === 'play' || g.state === 'fail' || g.state === 'results', on = clips.includes(c) && play;
    seen = !on && early.includes(c) && play;
    if (!on) {
      if (mine) { mine = false; restoreVis(); }
      SET.root.visible = seen; SET.walls.visible = false; SET.rays.mat.uniforms.time.value = g.playTime;
      // (they are THERE, rowing, whenever the room's middle can be seen - from the kitchen, down the corridor: specks, but there)
      const show = seen && sight(); hb.root.visible = ca.root.visible = pin.visible = pan.visible = BK.g.visible = show;
      BK.g.visible = false;      // (the basket: a speck from the kitchen - not worth its draw calls)
      if (show) { RZ = -100; rowAt(g.playTime, RW); perfHB(g, RZ, dt, g.playTime); perfCA(g, RZ, dt, g.playTime); eyesFar(); if (Math.hypot(hb.root.position.x - camP.x, hb.root.position.z - camP.z) > 150) pin.visible = pan.visible = false; } else { M.hb.had = M.ca.had = false; M.hb.lk = M.ca.lk = M.hb.ak = M.ca.ak = null; }
      return;
    }
    mine = true; setVis(camP.z); SET.rays.mat.uniforms.time.value = g.playTime;
    const rz = c === gap ? Z_RUN_END + SP * Math.min(c.t, 0.4) : PR_.at(c.s, _g).z, gt = g.playTime;
    RZ = rz; M.rz = rz; rowAt(gt, RW);
    const show = camP.z > 24.5 || sight(); hb.root.visible = ca.root.visible = show; BK.g.visible = show && camP.z > 24.5; pin.visible = pan.visible = show;
    if (!show) { M.hb.had = M.ca.had = false; M.hb.lk = M.ca.lk = M.hb.ak = M.ca.ak = null; CT.prz = null; return; }
    const live = c === store && g.state === 'play', pl = g.player;
    if (live && CT.prz !== null && rz > CT.prz && rz - CT.prz < 3 && striking(rz)) {
      // a blow is being struck: the men are posed in steps of no more than 1/120 s between this frame and the last (a swing can
      // cross him between two frames), and each step is checked for contact. On a contact the scene stays on that step: the men as
      // they were then, the rat put back where he was then (less than a frame)
      const n = Math.min(4, Math.max(1, Math.ceil(dt * 120 - 0.01)));
      for (let k = 1; k <= n; k++) {
        const u = k / n, rk = lerp(CT.prz, rz, u), sk = c.s - (rz - rk), xk = lerp(CT.px, pl.x, u), yk = lerp(CT.py, pl.y, u);
        RZ = rk; M.rz = rk; basket((rk - SR.N0) / SP - SR.tK); perfHB(g, rk, dt / n, gt - dt * (1 - u)); perfCA(g, rk, dt / n, gt - dt * (1 - u));
        const i = landed(g, c, rk, sk, xk, yk);
        if (i >= 0) {
          CT.done[i] = true; c.s = sk; pl.x = xk; pl.y = yk; c.path.at(c.s, c.frame); g.placeMouse(c.frame);
          hazards[i].failCount++; g.fail(hazards[i].fail, { hazard: hazards[i] }); break;
        }
      }
    } else {
      basket((rz - SR.N0) / SP - SR.tK);
      perfHB(g, rz, dt, gt); perfCA(g, rz, dt, gt);
      if (live) { const i = landed(g, c, rz, c.s, pl.x, pl.y); if (i >= 0) { CT.done[i] = true; hazards[i].failCount++; g.fail(hazards[i].fail, { hazard: hazards[i] }); } }
    }
    CT.prz = live && g.state === 'play' ? RZ : null; CT.px = pl.x; CT.py = pl.y;
    eyesFar();
    // nobody swells in front of the lens: a man the lens comes right up to is taken out
    for (const h of [hb, ca]) { if (Math.abs(h.root.rotation.x) > 0.3) continue; const d = Math.hypot(h.root.position.x - camP.x, h.root.position.z - camP.z); if (d < 6 && c !== gap) h.root.visible = false; }      // (a man flat on the floor never: the lens passes high over him)
    pin.visible = hb.root.visible; pan.visible = ca.root.visible || rz > SR.B[0];
    if (camP.z < 24.5 && Math.hypot(hb.root.position.x - camP.x, hb.root.position.z - camP.z) > 150) pin.visible = pan.visible = false;      // (from the kitchen, specks in their hands: not drawn)
    if (rz > SR.N0 + SR.tK * SP && !LN.said.has('bk') && g.state === 'play') { LN.said.add('bk'); g.audio?.sfx('clatter', 0.9); g.fx.dust(BK.p.x, 0, BK.p.z, 5, 3, 0.5); }
    // (the two of them are principals here: their full meshes - faces, hands - from well before they fill the frame)
  };
  // (the cut-off follows the quality tier, as the cast's own does: 44 / 34 / 24 -> 78 / 60 / 43)
  // (and once the rat is IN the storeroom, always the full meshes, on every tier: the startle and the grab start while they are still
  // far off, and on a phone's lower tier the cut-off would have them play it in the light meshes, with no real hands)
  for (const h of [hb, ca]) { const lod = h.setLod.bind(h); h.setLod = (lo) => lod(lo && game.clip !== store && game.clip !== gap && Math.hypot(h.root.position.x - camP.x, h.root.position.z - camP.z) > 78 * (game.lodDist || 44) / 44); }
  /** from the kitchen: can the lens see them at all? Only down the corridor - its line to them has to pass the arched door (x 55..69
   *  at z 24) and the corridor's open end (x 52..72 at z 138). Otherwise they are not drawn (nor posed). */
  const sight = () => {
    if (camP.z > 24.5) return true; const tx = ST.cx, tz = SR.N0 + 45, dz = tz - camP.z; if (dz < 1) return false;
    const x1 = camP.x + (tx - camP.x) * (24 - camP.z) / dz, x2 = camP.x + (tx - camP.x) * (138 - camP.z) / dz;
    return x1 > 51 && x1 < 73 && x2 > 50 && x2 < 74;
  };

  return {
    clips, hazards: [...lying, ...hazards], route: { path: PR_, S_STORE, S_END, sAtZ, sB },
    owns: (c) => clips.includes(c),
    update,
    reset() { CT.done.fill(false); CT.prz = null; const au = game.audio; if (au && au.sceneName && au.sceneName !== 'intro') au.scene('intro'); au?.music?.(false, 0.3); LN.said.clear(); LN.topoT = undefined;  for (const s of [M.hb, M.ca]) s.had = false;  M.hb.lk = M.ca.lk = M.hb.ak = M.ca.ak = null; PINF.on = false; pan.visible = false; BK.g.visible = false; SET.draught.mat.uniforms.gain.value = 0; for (const h of [hb, ca]) for (const l of h.j.legs) l.ankle.rotation.set(0, 0, 0); },
    reroll(g) {
      const rng = g.rng;
      for (const a of [roll.a, roll.b]) for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)), q = a[i]; a[i] = a[j]; a[j] = q; }
      RUN.go = rng.pick(['PRENDILO!!!', 'ACCHIAPPALO!']); RUN.b2 = rng.pick(['ADDOSSO!', 'ECCO!']);
      replan(rng);
      for (const h of hazards) { h.sHit = h.sBase; h.failCount = 0; }
      // (the traffic's passers-by beyond its end, which would now roll across his way at the door: not this film)
      for (const h of X.offAfter || []) h.off = true;
    },
  };
}
