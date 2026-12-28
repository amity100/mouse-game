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
import { FacetBuilder } from '../engine/pbr.js';
import { F, makeFacetDyn } from '../world/facetprops.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, mulberry32 } from '../engine/util.js';
import { eyeGeometry } from '../engine/eyes.js';
import { buildStoreroomSet, ST } from '../look/storeroom.js';
import { storeMen } from '../film/storemen.js';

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
  hB: {}, cA: {}, tK: 2,                     // where they stand in their quarrel; when the onions go over
};
const SPD = 17, rzAt = (t) => SR.N0 + SPD * t;
const W = (lat, z, o = V()) => o.set(ST.cx - lat, 0, z);
/** where the blows of this run's plan land, and where the two of them stand: face to face in the middle of the room, in the middle of a row */
function layout() { const N = SR.N0; SR.B = SR.T.map(rzAt); SR.cA = { home: [-6.2, N + 40.5] }; SR.hB = { home: [6.0, N + 51.5] }; }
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
  // frame); at the notice it goes out to the ROOM lens - wider, close behind him and low enough that the two men are giants (v90: it stood twice as high, and he was a speck on an empty floor), looking down the room - so that a man planted
  // beside the way ahead of the rat is a whole figure from his wind-up to his blow
  const APPROACH = { ...CAM, dist: 23.75, height: 15.6, ahead: 60, lookY: 1.3, fovH: 27, vmax: 64, follow: 0.6 };
  const ROOM = { ...CAM, dist: 17, height: 14, ahead: 34, lookY: 2, fovH: 50, vmax: 88, follow: 0.7 };

  // ================================================================== the route: on exactly from where the traffic leaves him
  const f0 = X.path.at(X.s, {});
  const Z_RUN_END = 270;                               // the run ends here; the gap cine takes him the last few bounds
  const PR_ = new Path([{ x: f0.x, z: f0.z }, { x: f0.x + f0.fx * 9.5, z: f0.z + f0.fz * 9.5, r: 30 }, { x: ST.cx, z: 46, r: 30 }, { x: ST.cx, z: Z_RUN_END + 30 }]);
  const sAtZ = (z) => { for (let s = 0; s < PR_.length; s += 0.1) if (PR_.at(s, _f).z >= z) return s; return PR_.length; };
  const S_END = sAtZ(Z_RUN_END), S_STORE = sAtZ(90);
  { const a = PR_.at(0, _f); console.assert(Math.abs(a.x - f0.x) < 0.05 && Math.abs(a.z - f0.z) < 0.05 && Math.abs(a.heading - f0.heading) < 0.01, 'storeroom: the route must start at the traffic end pose'); }

  // ================================================================== the set
  const SET = game.app.early?.storeroom || buildStoreroomSet(); scene.add(SET.root); SET.root.visible = false;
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
  const pinShape = (b, up) => {
    const Lb = 1.5, rb = 0.5, H = Math.PI / 2; b.push([0, 0, 0], [0, 0, up ? H : 0]);
    b.fadd(F.lathe([[0, -Lb], [rb * 0.86, -Lb], [rb, -Lb + 0.22], [rb * 1.04, 0], [rb, Lb - 0.22], [rb * 0.86, Lb], [0, Lb]], 7), { rot: [0, 0, -H], color: 0x8a6644, rough: 1, tone: 0.08 });
    for (const sx of [-1, 1]) b.fadd(F.lathe([[0.1, 0], [0.13, 0.12], [0.22, 0.4], [0.15, 0.75], [0.23, 0.98], [0.12, 1.14], [0, 1.16]], 5), { pos: [sx * Lb, 0, 0], rot: [0, 0, -sx * H], color: 0x5f4129, rough: 1, tone: 0.08 });
    b.pop();
  };
  const pin = (() => { const b = new FacetBuilder(); pinShape(b); const m = b.mesh(PIN_MAT); m.castShadow = true; m.scale.setScalar(TS.k); m.name = 'storePin'; return m; })();
  const scaled = (k, f) => (b) => { b.push([0, 0, 0], [0, 0, 0], [k, k, k]); f(b); b.pop(); }, pinBuild = scaled(TS.k, (b) => pinShape(b, true));      // (in the air it is a body of its own: its length along y)
  // THE PAN (what the row is about: the bearded one's sauce, burnt black in it): a small iron saucepan, its long handle in the
  // young one's left fist. Its own frame: +x from the handle to the bowl, +y its open top.
  const PAN_S = 0.66;      // (a small saucepan: on the floor it covers his lane, not the next one)
  const panShape = (b) => {
    const H = Math.PI / 2;
    b.fadd(F.lathe([[0, 0], [1.3, 0], [1.5, 0.18], [1.56, 1.3], [1.42, 1.3], [1.36, 0.3], [0, 0.26]], 8), { color: 0x3b3531, rough: 0.9, tone: 0.1 });
    b.fadd(F.lathe([[0, 0.34], [0.9, 0.36], [1.34, 0.3]], 7), { color: 0x1c0d08, rough: 1, tone: 0.2 });          // (the sauce: a black crust)
    b.fadd(F.cyl(0.15, 0.2, 2.9, 5, true), { pos: [-2.85, 1.05, 0], rot: [0, 0, H], color: 0x2a2624, rough: 0.9, tone: 0.08 });
  };
  const pan = (() => { const b = new FacetBuilder(); panShape(b); const m = b.mesh(PIN_MAT); m.castShadow = true; m.scale.setScalar(TS.k * PAN_S); m.name = 'storePan'; return m; })(), panBuild = scaled(TS.k * PAN_S, (b) => { b.push([0, -0.65, 0], [0, 0, 0]); panShape(b); b.pop(); });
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

  // ---- THE ROW, on the play clock (it never stops or skips: from the kitchen, down the corridor, to the notice): a table drawn per run - who
  // speaks when (now one cuts in on the other, now a breath, now a silence, now the same man goes on)
  const roll = { a: A_ROW.slice(), b: B_ROW.slice() };
  const ROW = { turns: [] };
  const buildRow = (R) => {
    const T = []; let t = 0.2 + 0.8 * R(), A = R() < 0.5, ia = 0, ib = 0;
    for (let n = 0; t < 90; n++) {
      const text = A ? roll.a[ia++ % roll.a.length] : roll.b[ib++ % roll.b.length], lead = 0.06 + 0.14 * R(), beat = 0.16 + 0.07 * R(), u = { n, t0: t, A, text, lead, end: t + lead + syll(text) * beat }; T.push(u);
      const q = R(); t = u.end + (q < 0.25 ? -0.15 - 0.25 * R() : q < 0.85 ? 0.12 + 0.45 * R() : 0.7 + 0.7 * R());      // (cuts in on him / a breath / a silence)
      A = R() < 0.8 ? !A : A;                                                                                              // (now and then the same man goes on)
    }
    ROW.turns = T;
  };
  /** the row at play time t: whose turn it is (n, text; A: the bearded one's), and whether he has begun */
  const rowAt = (t, r) => { const T = ROW.turns; let i = 0; while (i + 1 < T.length && T[i + 1].t0 <= t) i++; const u = T[i]; r.n = i; r.A = u.A; r.text = u.text; r.said = t - u.t0 >= u.lead; return r; };
  const RW = {};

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
  const weapon = (i, onFloor = false, past = false) => {
    CT.wn = 0;
    const arms = (h) => { const s = h.opt.scale; for (const side of [1, -1]) { const a = h.j.arms[side > 0 ? 0 : 1]; a.el.updateWorldMatrix(true, false); _ce.setFromMatrixPosition(a.el.matrixWorld); h.handPos(side, _ch); for (let j = 0; j <= 4; j++) wput(_cw.lerpVectors(_ce, _ch, j / 4), (j === 4 ? 0.95 : 0.7) * s); } };
    if (i === 1 || i === 2) {
      const k = pin.scale.x; pin.updateWorldMatrix(true, false); const at = (x, r) => wput(_cw.set(x, 0, 0).applyMatrix4(pin.matrixWorld), r * k);
      for (let j = -2; j <= 2; j++) at(j * 0.6, 0.52);
      for (const sx of [-1, 1]) for (const d of [1.75, 2.3]) at(sx * d, 0.2);
      if (i === 1 || onFloor) arms(hb);      // (v77, B3: a rat clear of the floor - over the pin - is not caught by the fists that swing it: only the pin can still clip him)
    } else if (i === 0) {
      const k = pan.scale.x; pan.updateWorldMatrix(true, false); wput(_cw.set(0, 0.65, 0).applyMatrix4(pan.matrixWorld), 0.75 * k);
      for (let j = 0; j < 8; j++) { const t = j * Math.PI / 4; wput(_cw.set(Math.cos(t) * 1.05, 0.65, Math.sin(t) * 1.05).applyMatrix4(pan.matrixWorld), 0.55 * k); }
      arms(ca);
    } else { arms(ca); if (!onFloor || past) return;      // (v77: the dive is his whole arm along the floor - shoulder to elbow too: on the lane nearest him it is the upper arm he runs into)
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
      const ok = (hz.rule || Hazard.prototype.hits).call(hz, pl, g.forgive), m = ok ? 0 : y > 1.2 ? (i === 3 ? 1.25 : 0.4) : CT.deep;      // (a jump over them may brush them with his feet; over the dive, whose arms bend as they slide, a little more)
      const rb = body(c, s, x, y, pl.sliding); weapon(i, ok, t < -0.1);
      for (let a = 0; a < CT.wn; a++) { const [p, r] = CT.ws[a]; for (const q of CT.bs) if (p.distanceTo(q) < r + rb - m) return i; }
    }
    return -1;
  };
  /** any blow being struck now? (its window, with a frame's grace either side) */
  if (typeof window !== 'undefined') window.__sr = { PR_, S_STORE, S_END, SR, CT, hazards, landedDbg: (g, c, i = 2) => { const pl = g.player, rb = body(c, c.s, pl.x, pl.y, pl.sliding); let md = 99, wy = 0; weapon(i); for (let a = 0; a < CT.wn; a++) { const [p, r] = CT.ws[a]; for (const q of CT.bs) { const d = p.distanceTo(q) - r - rb; if (d < md) { md = d; wy = p.y; } } } return { md, wy, by: CT.bs[0].y, rb, t: (SR.B[i] - RZ) / SP, done: CT.done[i], locked: hazards[i].locked, off: hazards[i].off, win: CT.win[i], ok: (hazards[i].rule || Hazard.prototype.hits).call(hazards[i], pl, g.forgive) }; } };      // (the tests' window on the blows)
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

  // ---- the two of them (film/storemen.js: recorded movements), and what they shout
  const men = storeMen(game, { SR, ST, path: PR_, ca, hb, pan, pin, panBuild, pinBuild, target, B1, B2, lift: B3D, sAt: sAtZ });
  if (typeof window !== 'undefined') window.__sr.men = men;
  const lines = (g, rz) => {
    const tau = (rz - SR.N0) / SP, nc = tau - SR.rt[0], nh = tau - SR.rt[1], first = SR.who, t1 = tti(1, rz), t2 = tti(0, rz), t3 = tti(2, rz), t4 = tti(3, rz);
    if (Math.max(nc, nh) <= 0) { if (RW.said && rz > 30 && rz < SR.N0) say(g, 'row' + RW.n, RW.A ? hb : ca, RW.A ? 'handA' : 'handB', RW.text, RW.A ? 0.8 : 0.75); return; }      // (no new line once one of them has seen it)
    if (first ? nh > 0.08 : nh > 0.3) say(g, 'topo', hb, 'handA', first ? 'MALEDETTO TOPO!' : '...TOPO.', first ? 0.8 : 0.6);      // (damn rat!)
    if (!first && nc > 0.08) say(g, 'ecco', ca, 'handB', 'ECCO!', 0.8); else if (first && nc > 0.05 && !LN.said.has('gasp')) { LN.said.add('gasp'); if (g.state === 'play') g.audio?.sfx('gasp', 0.8); }
    if (LN.said.has('topo') && LN.topoT === undefined) LN.topoT = g.playTime;
    if (t2 < 0.6 && t2 > 0.1) say(g, 'x2', ca, 'handB', !first && RUN.b2 === 'ECCO!' ? 'ADDOSSO!' : RUN.b2, 0.85);
    if (t1 < 1.0 && t1 > 0.3 && !(g.playTime - LN.topoT < 1.2)) say(g, 'go', hb, 'handA', RUN.go, 0.95);
    if (t3 < 0.9 && t3 > 0.2) say(g, 'x3', hb, 'handA', RUN.b3, 0.85);
    if (t3 < -0.75 && t3 > -1.1) say(g, 'again', hb, 'handA', 'ANCORA!', 0.8);
    if (t4 < 0.95 && t4 > 0.5) say(g, 'x4', ca, 'handB', 'TOPOLINO!', 0.9);
  };

  /** the lens leans to whoever is about to act (in place before his cause, until his blow has landed) */
  // per blow (in the order of SR.B: the pan, the pin, the flat swing, the dive): [aim, lens] sideways (+ his right), and the tti it
  // comes in from / goes out from (the flat swing lets go at once: the dive's man is coming up on the other side by then)
  const PAST = [6.6, -3.4, 0, 0];      // (and once his blow has landed the lens swings out round the man it has to pass: sideways, + his right)
  const LEAN = [[-3, 0.8, 1.75, -0.15, 0], [3, 0, 1.75, -0.15, 0], [7, -1.6, 1.75, -0.3, 3], [-2.6, 2.6, 1.15, -0.15, 8]];      // (v77: the bat from behind the rat, not from behind the man - his pin, wound back low and then round across the way, is never behind his own body; the dive from the far side of the way - the arm on the floor, not his back. The swing now from the other side: the man who swings bends right down into the lanes, his head stays out of the lens)      // (+ the lens a little wider for the dive: [4])
  const lean = (c) => {
    if (c !== store) return;
    // (each blow's striker well inside the frame from before his wind-up to the blow: the lens leans its aim, and slides over, to
    // the side he strikes from - the young one's dive comes from alongside, a little behind the rat: the lens slides out to him.
    // Blended by weight, so going from one man to the other is a move, never a jump)
    const rz = PR_.at(c.s, _g).z; let wa = 0, wp = 0, wf = 0, ws = 0;
    SR.B.forEach((zb, i) => { const t = (zb - rz) / SP, L = LEAN[i], w = smooth((L[2] - t) / 0.3) * (1 - smooth((L[3] - t) / 0.22)); wa += w * L[0]; wp += w * L[1]; wf += w * L[4]; ws += w; });
    if (ws > 1) { wa /= ws; wp /= ws; wf /= ws; }
    SR.B.forEach((zb, i) => { const t = (rz - zb) / SP; const k = PAST[i] * smooth((t + 0.12) / 0.3) * (1 - smooth((t - 0.68) / 0.45)); wp += k; wa -= k * 0.3; });
    const f = c.frame; dir.wantTgt.y -= 5.4 * (dir.wideK || 0) * smooth((rz - SR.N0 - 4) / 10);      // (a wide window is low: he must not stand on its edge)
    dir.wantTgt.x += f.rx * wa; dir.wantTgt.z += f.rz * wa; dir.wantPos.x += f.rx * wp; dir.wantPos.z += f.rz * wp; dir.wantFov += wf;
    // the last stretch: the lens drifts over to his right (where the gap is) - the young one on the floor goes out on the left
    const ke = smooth((rz - SR.B[3] - 1) / 9); if (ke > 0) { dir.wantTgt.x += f.rx * 6 * ke; dir.wantTgt.z += f.rz * 6 * ke; const kp = 5 - 6.5 * (dir.wideK || 0); dir.wantPos.x += f.rx * kp * ke; dir.wantPos.z += f.rz * kp * ke; }      // (on a wide screen the lens runs low: it passes beside him, not over him - he would hide the rat)
  };

  // ================================================================== 1. THE ESCAPE
  const SHOUT_AT = (() => { const f = PR_.at(0, {}); return V(f.x - f.fx * 14, 15, f.z - f.fz * 14); })();      // (the chef, inside the kitchen, a few strides back from the door: his head)
  const shouts = [{ s: 4, who: 'chef', text: 'PRENDETELO!' }, { s: 26, who: 'chef', text: 'FERMATI!' }, { s: 52, who: 'chef', text: 'LADRO!' }];
  const escape = new RunClip(game, {
    name: 'escape', path: PR_, speed: SP, s0: 0, s1: S_STORE,
    camKeys: [{ s: 0, ...CAM, dist: 6.3, height: CAM.height * 0.7, follow: 0.95 }, { s: 5, ...CAM, dist: 7.6, height: CAM.height * 0.84, follow: 0.8 }, { s: 15, ...CAM }, { s: S_STORE, ...CAM }],          // (close behind him at first: the giant he runs from lies right there)
    onEnter(g, c) {
      g.quiet = true; mouse.cheeseVisible = true; mouse.override = null; mine = true;
      if (c.s < 1) { dir.blend(0.01); dir.heading = PR_.at(0, _g).heading; dir.headingInit = true; }      // (straight on from the traffic: no move of the lens)
      this.said = shouts.map((e) => c.s > e.s); this.bed = false; resetLines(c.s);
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
    onEnter(g, c) { g.quiet = true; mouse.cheeseVisible = true; mouse.override = null; mine = true; if (c.s <= S_STORE + 0.5) dir.blend(0.01); resetLines(c.s); aimOnly(c.s); ctReset(c.s); },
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
    SR.rt[F] = rF; SR.rt[1 - F] = rS; const rel = Math.max(rS + 0.18, rF + 0.62);
    const [rc, rh] = SR.rt, kc0 = F === 0 ? rel + 0.4 : rc + 0.34;
    const tA = Math.max(1.85 + 0.3 * d[2], rc + 1.4 + 0.2 * R(), kc0 + 1.12);              // (a beat of shock before the first go at it)
    const tB = Math.max(tA + 1.32 + 0.25 * d[3], rh + 2.15 + 0.2 * R());      // (two steps aside in a row: room for a 0.9 s reaction)
    const tC = tB + 2.45 + 0.3 * d[4], tD = tC + 1.45 + 0.15 * d[5];
    SR.T = [tA, tB, tC, tD]; layout();
    SR.B.forEach((z, i) => { sB[i] = sAtZ(z); hazards[i].sHit = hazards[i].sBase = sB[i]; });
    buildRow(R);
    // the onions stand where the bearded one will back into them (they go over the way he goes)
    SR.tK = men.basket(BK.p); BK.g.position.copy(BK.p); BK.g.rotation.y = Math.atan2(-0.55, -0.85);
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
  const E1 = new Lying(game, PR_, { type: 'crate', s: sAtZ(50.2), kind: 'lane', lanes: [-1], al: 3.3, lat: -3.9, yaw: 0, mesh: mk((b) => {
    KIT.crateTipped(b, 0.15, 0.9, { w: 4.2, ry: Math.PI - 0.3, kind: 'onion', seed: 7, color: 0x8a6238 });      // (its far corner against the pile's foot; its near edge on the lane's line)
    KIT.spill(b, 'onion', [[-0.9, -2.3, 1], [0.6, -3.1, 0.92], [2.2, -2.4, 1.05], [1.5, -3.9, 0.9], [3.3, -3.3, 0.96], [3.0, -2.0, 1]], 4);
    KIT.scraps(b, [[-1.2, -3.6], [0.4, -4.3], [2.6, -4.4]], 0xb08a52);
  }) });
  const E2 = new Lying(game, PR_, { type: 'sack', s: sAtZ(61.2), kind: 'low', lanes: [-1, 0, 1], al: 1.5, lat: -2.3, yaw: 0.09, mesh: X.LESSON_PROPS ? mk((b) => X.LESSON_PROPS.sackBody(b, true)) : undefined });
  const lying = [E1, E2];
  escape.hazards.push(...lying);
  // a line of crumbs down the corridor: down the middle past the crate, up over the sack, and on (the escape is a breather)
  for (let s = sAtZ(34); s < E2.sHit - 6.5; s += 2.6) game.pickups.add(escape, s, 0);
  { const sp = SP, a = E2.sHit - 0.3 * sp, b2 = E2.sHit + 0.3 * sp; for (let s = a; s <= b2 + 0.01; s += 2.4) { const u = clamp((s - a) / (b2 - a)); game.pickups.add(escape, s, 0, 0.95 + 2.8 * 4 * u * (1 - u)); } }
  for (let s = sAtZ(78); s < sAtZ(88); s += 2.6) game.pickups.add(escape, s, 1);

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
      // the lens: from the room shot, down and round after him as he turns - the sack, and behind it the broken board (on a wide screen it starts low: it goes up over the man who lies there, never through him)
      const k = ease.inOutCubic(clamp(t / 1.2));
      gA.px = lerp(this.c0.px, GAP.x + 17, k); gA.py = lerp(this.c0.py, 4.6, k) + Math.max(0, 19 - this.c0.py) * Math.sin(Math.PI * Math.min(1, k * 1.25)); gA.pz = lerp(this.c0.pz, GAP.z - 5.5, k);      // (low by the wall, east of the sack: the boards and the slot past it)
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
    const c = g.clip, play = g.state === 'play' || g.state === 'fail' || g.state === 'results', on = clips.includes(c) && play;
    seen = !on && early.includes(c) && play;
    if (!on) {
      if (mine) { mine = false; restoreVis(); }
      SET.root.visible = seen; SET.walls.visible = false; SET.rays.mat.uniforms.time.value = g.playTime;
      // (they are THERE, rowing, whenever the room's middle can be seen - from the kitchen, down the corridor: specks, but there)
      const show = seen && sight(); hb.root.visible = ca.root.visible = pin.visible = pan.visible = BK.g.visible = show;
      BK.g.visible = false;      // (the basket: a speck from the kitchen - not worth its draw calls)
      if (show) { RZ = -100; rowAt(g.playTime, RW); men.play(g, (24 - SR.N0) / SP - 1, 0, dt, g.playTime, RW, true); eyesFar(); } else men.leave();
      return;
    }
    mine = true; setVis(camP.z); SET.rays.mat.uniforms.time.value = g.playTime;
    const rz = c === gap ? Z_RUN_END + SP * Math.min(c.t, 0.4) : PR_.at(c.s, _g).z, gt = g.playTime;
    RZ = rz; rowAt(gt, RW);
    const show = camP.z > 24.5 || sight(); hb.root.visible = ca.root.visible = show; BK.g.visible = show && camP.z > 24.5; pin.visible = pan.visible = show;
    if (!show) { men.leave(); CT.prz = null; return; }
    const live = c === store && g.state === 'play', pl = g.player;
    if (live && CT.prz !== null && rz > CT.prz && rz - CT.prz < 3 && striking(rz)) {
      // a blow is being struck: the men are posed in steps of no more than 1/120 s between this frame and the last (a swing can
      // cross him between two frames), and each step is checked for contact. On a contact the scene stays on that step: the men as
      // they were then, the rat put back where he was then (less than a frame)
      const n = Math.min(4, Math.max(1, Math.ceil(dt * 120 - 0.01)));
      for (let k = 1; k <= n; k++) {
        const u = k / n, rk = lerp(CT.prz, rz, u), sk = c.s - (rz - rk), xk = lerp(CT.px, pl.x, u), yk = lerp(CT.py, pl.y, u);
        RZ = rk; basket((rk - SR.N0) / SP - SR.tK); men.play(g, (rk - SR.N0) / SP, sk, dt / n, gt - dt * (1 - u), RW);
        const i = landed(g, c, rk, sk, xk, yk);
        if (i >= 0) {
          CT.done[i] = true; c.s = sk; pl.x = xk; pl.y = yk; c.path.at(c.s, c.frame); g.placeMouse(c.frame);
          hazards[i].failCount++; g.fail(hazards[i].fail, { hazard: hazards[i] }); break;
        }
      }
    } else {
      basket((rz - SR.N0) / SP - SR.tK);
      men.play(g, (rz - SR.N0) / SP, c === gap ? S_END + SP * Math.min(c.t, 0.4) : c.s, dt, gt, RW);
      if (live) { const i = landed(g, c, rz, c.s, pl.x, pl.y); if (i >= 0) { CT.done[i] = true; hazards[i].failCount++; g.fail(hazards[i].fail, { hazard: hazards[i] }); } }
    }
    lines(g, rz);
    CT.prz = live && g.state === 'play' ? RZ : null; CT.px = pl.x; CT.py = pl.y;
    eyesFar();
    // nobody swells in front of the lens: a man the lens comes right up to is taken out
    for (const h of [hb, ca]) { if (h.B.hips.matrixWorld.elements[13] < 9) continue; const d = Math.hypot(h.root.position.x - camP.x, h.root.position.z - camP.z); if (d < 6 && c !== gap) h.root.visible = false; }      // (a man flat on the floor never: the lens passes high over him)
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
    reset() { CT.done.fill(false); CT.prz = null; const au = game.audio; if (au && au.sceneName && au.sceneName !== 'intro') au.scene('intro'); au?.music?.(false, 0.3); LN.said.clear(); LN.topoT = undefined; men.leave(); BK.g.visible = false; SET.draught.mat.uniforms.gain.value = 0; },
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
