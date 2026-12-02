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
import { Hazard, Smash, TS } from './hazards.js';
import { lookAt } from './actors.js';
import { speak } from './storypart2.js';
import { FacetBuilder } from '../engine/pbr.js';
import { F, makeFacetDyn } from '../world/facetprops.js';
import { HP, HQ } from '../world/human.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, TAU } from '../engine/util.js';
import { buildStoreroomSet, ST } from '../look/storeroom.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _f = {}, _g = {}, _v = V(), _a = V(), _b = V(), _c = V(), _sh = V(), _fw = V(), _lb = V(), _U = V(0, 1, 0), _Hh = V(), _pd = V(), _H = V(), _E = V(), _fa = V(), _x = V(), _y = V(), _z = V();
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _m4 = new THREE.Matrix4();
const X1 = V(1, 0, 0), DOWN = V(0, -1, 0);
const bump = (u, a, b, ea, eb = ea) => smooth((u - a) / ea) * (1 - smooth((u - b) / eb));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ------------------------------------------------------------------------------------------------ the plan (z of the rat)
// The storeroom part of the route runs straight down x = ST.cx: lat > 0 is the rat's right (= west, x < 62).
export const SR = {
  E0: 48, E1: 90,                            // the two of them come out from behind the door wall, rowing, and square up
  N0: 132,                                   // they see him (he is nearly at the door): the row stops dead
  B: [166, 195, 224, 253],                   // where each beat lands (1.7 s apart at 17/s)
  hB: { hide: [21, 146], home: [7, 182], b3: [9.5, 224.5], end1: [16, 250], end: [25, 266] },   // the bearded one (the pin): lat, z
  cA: { hide: [18, 145], home: [-7.5, 174], b2: [-9, 203.5], b4: [-8.5, 277.5] },        // the young one (bare hands)
  B4shoulder: [-6, 258.5],                   // where his left shoulder comes down when he is flat on the floor
};
const T_UP = 1.4;                            // the wind-up begins this long before the blow (the owner: ~1.4 s from visible cause to impact)
const W = (lat, z, o = V()) => o.set(ST.cx - lat, 0, z);

// the row: two hot-tempered men, both giving as good as they get (all recorded in lines.js: the bearded one speaks with the
// 'handA' voice - handA.row - the young one with 'handB' - handB.fight)
const A_ROW = ['TI HO DETTO MILLE VOLTE!', 'GUARDAMI QUANDO TI PARLO!', 'SEI UN DISASTRO!', 'MA COSA HAI FATTO?!'];      // I told you a thousand times! / look at me when I talk to you! / you're a disaster! / what have you done?!
const B_ROW = ['STAI ZITTO!', 'E TU ALLORA?!', 'COME TI PERMETTI?!', "MA CHE C'ENTRO IO?!"];                          // shut up! / and what about you?! / how dare you?! / what's it got to do with me?!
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
  const fistOn = (h, side, pdWant, maxDev = 1.0, place = true, stiff = 0.3) => {
    const fa = forearm(h, side), a = h.j.arms[side > 0 ? 0 : 1], ts = side > 0 ? -1 : 1;     // (the thumb: local -x on the left hand, +x on the right)
    _x.copy(pdWant).multiplyScalar(ts); _x.addScaledVector(fa, -_x.dot(fa) * stiff).normalize();
    _y.copy(fa).addScaledVector(_x, -fa.dot(_x)).normalize().negate();
    _z.crossVectors(_x, _y); _m4.makeBasis(_x, _y, _z); _rq2.setFromRotationMatrix(_m4);
    const q = turnHand(h, side, _rq2, maxDev), pd = _pd.set(ts, 0, 0).applyQuaternion(q);
    if (place) { a.hand.localToWorld(_H.set(0, -1.7, 0.45)); pin.position.copy(_H).addScaledVector(pd, PIN_GRIP); pin.quaternion.setFromUnitVectors(X1, pd); }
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
  const turnTo = (h, yaw, dt, k = 10) => { const r = h.root; r.rotation.y += wrap(yaw - r.rotation.y) * (1 - Math.exp(-k * dt)); };
  const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
  /** where a man is on a run from P to Q (lat, z pairs) via the flank line `flank` (lat), for u 0..1 (eased in and out) */
  // (quick: off at once - away after a blow, before the lens draws level with him)
  const along = (P, Q, flank, u, o, quick = false) => {
    u = clamp(u); const e = quick ? (u < 0.12 ? u * u / 0.24 : u - 0.06) / 0.94 : ease.inOutQuad(u);
    const m = [flank ?? (P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2], a = (1 - e) * (1 - e), b = 2 * e * (1 - e), c = e * e;
    return W(a * P[0] + b * m[0] + c * Q[0], a * P[1] + b * m[1] + c * Q[1], o);
  };
  const M = { hb: { ph: 0, prev: V(), had: false, v: 0 }, ca: { ph: 0, prev: V(), had: false, v: 0 } };
  /** the legs of a man moving from where he was last frame to p: a walk, or a run once he is going (by the ground covered) */
  const locomote = (h, st, p, dt, face = true) => {
    const r = h.root, dx = st.had ? p.x - st.prev.x : 0, dz = st.had ? p.z - st.prev.z : 0, d = Math.hypot(dx, dz), v = dt > 1e-4 ? d / dt : 0;
    st.v += (v - st.v) * (1 - Math.exp(-10 * dt)); st.prev.copy(p); st.had = true; r.position.copy(p);
    const run = smooth((st.v - 18) / 8), go = smooth((st.v - 1.5) / 4);
    if (go > 0.01) {
      if (run > 0.5) { st.ph += d * TAU / 30; HP.run(h.pose, st.ph, 0.45 + 0.55 * clamp(st.v / 45)); h.pose.y -= 0.35 * run; }
      else { st.ph += d * TAU / 17; HP.walk(h.pose, st.ph, 0.5 + 0.5 * clamp(st.v / 16), 1); }
      if (face && d > 1e-3) turnTo(h, Math.atan2(dx, dz), dt, 8);
    }
    return go;
  };

  // ---- THE ROW, a function of the rat's z: turn and turn about, each man a breath, then a sentence, one blow per syllable
  const roll = { a: A_ROW.slice(), b: B_ROW.slice() };
  const rowAt = (rz, r = {}) => {
    const tr = Math.max(0, (rz - 64) / SP), n = Math.floor(tr / TURN), u = tr - n * TURN, A = n % 2 === 0, text = A ? roll.a[(n / 2) % roll.a.length] : roll.b[((n - 1) / 2) % roll.b.length], ns = syll(text), D = ns * BEAT;
    r.n = n; r.u = u; r.A = A; r.text = text;
    if (u >= LEAD && u < LEAD + D) { const v = (u - LEAD) / BEAT, i = Math.floor(v), f = v - i; r.acc = i === 0 || i === ns - 1 ? 1 : 0.6; r.beat = Math.sin(Math.min(1, f * 4.5) * Math.PI * 0.5) * (1 - smooth((f - 0.22) / 0.7)) * r.acc; r.jaw = 0.3 + 0.95 * Math.pow(Math.sin(Math.PI * Math.min(1, f * 1.15)), 0.7) * (0.7 + 0.3 * r.acc); }
    else { r.beat = 0; r.acc = 1; r.jaw = 0.1; }
    r.talkA = A ? smooth(u / 0.15) * (1 - smooth((u - LEAD - D - 0.25) / 0.2)) : 0; r.talkB = A ? 0 : smooth(u / 0.15) * (1 - smooth((u - LEAD - D - 0.25) / 0.2));
    r.w = (n % 2 ? 1 : -1) * (2 * smooth(u / 0.45) - 1);
    return r;
  };
  const RW = {}, RA = { talk: 0, beat: 0, w: 0, t: 0, jaw: 0, fist: true }, RB = { talk: 0, beat: 0, w: 0, t: 0, jaw: 0, fist: false };

  // ================================================================== the beats: their rules (the performances below play them)
  const sB = SR.B.map(sAtZ);
  // B1: the pin overhead, on the lane he is in (set 1.0 s before; the pin went up 1.4 s before) - one lane, step aside
  const B1 = new Smash(game, { sHit: sB[0], reach: [-1, 1], covers: (l) => [l], type: 'pin', lead: 90, linger: 20 });
  // B2: both hands slapped flat on his lane - one lane, step aside (from the young one's side he reaches his own lane and the middle)
  const B2 = new Smash(game, { sHit: sB[1], reach: [-1, 0], covers: (l) => [l], type: 'slap', markerSize: [2.8, 3.2], lead: 90, linger: 20 });
  B2.onImpact = (g) => { const p = B2.target; g.audio?.sfx('stomp', 1.1); g.audio?.sfx('thud', 0.7); g.director.shake(0.25); g.fx.dust(p.x, 0, p.z, 6, 3.5, 0.6); g.nearMiss?.(p.x, p.z, 0.6); };
  // B3: the pin swung flat at his head height right across the way - under it (the banquet trolley's numbers; flat until it is over)
  const B3 = new Hazard({ type: 'bat', kind: 'high', lanes: [-1, 0, 1], aim: 'fixed', tele: 1.0, zone: [1.8, 1.2], fail: 'bonk', marker: false, slowScale: 1, lead: 90, linger: 30, sHit: sB[2] });
  B3.anim = (tti, dt, g) => { if (g.player.sliding && tti > 0 && tti < 1.5) g.player.hold = true; };
  B3.onImpact = (g) => { g.audio?.sfx('whoosh', 1.3); g.director.shake(0.12); };
  // B4: an arm swept flat along the floor right across the way - over it (the broom's numbers: a crouch springs in time)
  const B4 = new Hazard({ type: 'grab', kind: 'low', lanes: [-1, 0, 1], aim: 'fixed', tele: 1.3, coilAt: 0.3, zone: [2.6, 1.4], fail: 'trip', marker: false, slowScale: 1, lead: 90, linger: 30, sHit: sB[3] });
  B4.onImpact = (g) => { const p = W(0, SR.B[3]); g.audio?.sfx('swish', 1.2); g.fx.dust(p.x, 0, p.z, 6, 4, 0.5); };
  const hazards = [B1, B2, B3, B4];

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
  const aimOnly = (s) => { const rz = PR_.at(s, _g).z; SR.B.forEach((zb, i) => { if (zb < rz) { const f = PR_.at(sB[i], _f), l = (i % 2 ? -1 : 1) * L.lane; TG[i].set(f.x + f.rx * l, 0, f.z + f.rz * l); TGset[i] = true; } else TGset[i] = false; }); };
  const _t1 = V(), _t2 = V(), _p = V(), _q = V(), _r = V(), _s2 = V();
  const LN = { said: new Set() };
  const say = (g, key, h, role, text, size = 0.8) => { if (LN.said.has(key) || g.state !== 'play') return; LN.said.add(key); speak(g, h, role, text, size); };
  const RUN = { go: 'PRENDILO!!!', b2: 'ADDOSSO!', b3: 'PRENDI QUESTO!' };

  // ---- B1's ground: where he plants himself and the way he strikes; B3's: where he goes down on one knee and the way he faces
  const B1_SHUFFLE = 2.0, B1_REACH = 12.8;       // (the shuffle into his stance; the pelvis to the spot at the blow, bent double)
  const G1 = { R0: V(), RS: V(), T: V(), fT: V(), lT: V(), fS: V(), lS: V(), yaw: 0, go: 0, Rb: V() }, G3 = { R: V(), f: V(), l: V(), yaw: 0, RK: V() };
  const b1geo = () => {
    const q = G1; W(SR.hB.home[0], SR.hB.home[1], q.R0); target(B1, 0, q.T);
    W(0, SR.B[0], _q); q.fS.set(_q.x - q.R0.x, 0, _q.z - q.R0.z).normalize(); q.lS.set(q.fS.z, 0, -q.fS.x);
    q.RS.copy(q.R0).addScaledVector(q.fS, B1_SHUFFLE);
    q.fT.set(q.T.x - q.RS.x, 0, q.T.z - q.RS.z); const dT = q.fT.length(); q.fT.divideScalar(dT || 1); q.lT.set(q.fT.z, 0, -q.fT.x);
    q.yaw = Math.atan2(q.fT.x, q.fT.z); q.go = clamp(dT - B1_REACH, 1.0, 5.5); q.Rb.copy(q.RS).addScaledVector(q.fT, q.go * 1.1);
  };
  const b3geo = () => { const q = G3; W(SR.hB.b3[0], SR.hB.b3[1], q.R); W(0, SR.hB.b3[1], _q); q.f.set(_q.x - q.R.x, 0, _q.z - q.R.z).normalize(); q.l.set(q.f.z, 0, -q.f.x); q.yaw = Math.atan2(q.f.x, q.f.z); };
  // B1 keyed on the time since the blow (x = -tti): the drop (knees), the pitch forward at the hips and down the back, the pelvis's way in
  const B1K = {
    y: [[-1.45, -0.2], [-1.05, -1.0], [-0.36, -1.1], [-0.12, -2.2], [0, -2.9], [0.13, -3.3], [0.32, -2.6]],
    lean: [[-1.45, 0.02], [-1.05, -0.1], [-0.36, -0.08], [-0.12, 0.36], [0, 0.72], [0.13, 0.78], [0.32, 0.55]],
    bend: [[-1.45, 0.05], [-1.05, -0.14], [-0.36, -0.12], [-0.12, 0.26], [0, 0.5], [0.13, 0.55], [0.32, 0.4]],
    twist: [[-1.45, 0], [-1.05, -0.1], [-0.2, -0.12], [0, 0.08], [0.3, 0.04]],
    go: [[-0.36, 0], [-0.1, 0.72], [0, 1.0], [0.15, 1.1]],
  };
  // B4's dive, keyed on the time since he sprang: the pelvis's way on from where he crouched, its height, the body's pitch about it
  const DV = 0.64, D4 = {
    fwd: [[0, 0], [0.1, 1.4], [0.26, 7.0], [0.36, 9.0], [0.5, 10.0]],
    hy: [[0, 8.3], [0.1, 9.1], [0.18, 9.0], [0.27, 7.6], [0.36, 6.5], [0.5, 3.2]],
    pit: [[0, 0.42], [0.1, 0.92], [0.24, 1.25], [0.36, 1.45], [0.5, 1.5]],
  };
  const _poL = V(), _poR = V(), _hpL = V(), _hpR = V(), _pdw = V(), _pdc = V(), _C = V(), _Hl = V(), _pl = V(), _pr = V(), _f1 = V(), _f2 = V(), _sv = V();
  const shoulders = (h, out) => { const a = h.j.arms; a[0].sh.updateWorldMatrix(true, false); a[1].sh.updateWorldMatrix(true, false); out.setFromMatrixPosition(a[0].sh.matrixWorld); return out.add(_sv.setFromMatrixPosition(a[1].sh.matrixWorld)).multiplyScalar(0.5); };
  const carryDir = (h, out, runK = 0) => { const ry = h.root.rotation.y; return out.set(Math.sin(ry) * 0.6, lerp(-0.85, 0.55, runK), Math.cos(ry) * 0.6).normalize(); };
  /** standing his ground (his legs not walking): moved only by the scene (the shuffle, the lunge), his speed dying away */
  const plant = (h, st, p, dt) => { h.root.position.copy(p); st.prev.copy(p); st.had = true; st.v *= Math.exp(-10 * dt); return 0; };

  /** the bearded one: in from behind the door wall, the row, the notice, B1 (the overhead smash), on, B3 (on one knee, the flat sweep), on to the end */
  const perfHB = (g, rz, dt, t, gt) => {
    const h = hb, p = h.pose, r = h.root, st = M.hb, mp = mouse.root.position, P = SR.hB, s = h.opt.scale;
    const notice = smooth((rz - SR.N0) / 3), jolt = rz > SR.N0 ? Math.exp(-(rz - SR.N0) / SP * 7) * Math.sin((rz - SR.N0) / SP * 24) : 0;
    const t1 = tti(0, rz), t3 = tti(2, rz), caP = ca.root.position, x1 = -t1;
    r.rotation.x = 0; r.position.y = 0;
    b1geo(); b3geo();
    const w1 = notice > 0 && t1 < 1.62 && t1 > -0.48 ? smooth((1.62 - t1) / 0.2) * (1 - smooth((-0.3 - t1) / 0.16)) : 0;
    const ck = t3 < 1.62 && t3 > -0.5 ? smooth((T_UP + 0.1 - t3) / 0.4) * (1 - smooth((-0.18 - t3) / 0.26)) : 0;
    const sw = ease.inOutQuad(clamp((0.195 - t3) / 0.36));          // B3's swing (0 wound back, 1 through), the pin over the way at the blow
    // ---- where he is
    let yaw, planted = false;
    if (rz < SR.E0) { W(P.hide[0], P.hide[1], _p); yaw = yawTo(_p, W(SR.cA.home[0], SR.cA.home[1], _q)); }
    else if (rz < SR.E1) { along(P.hide, P.home, null, (rz - SR.E0) / (SR.E1 - SR.E0), _p); }
    else if (t1 > -0.3) {
      _p.copy(G1.R0); yaw = notice > 0.25 ? G1.yaw : yawTo(_p, caP);
      if (notice > 0) { planted = true; _p.lerp(G1.RS, smooth((1.45 - t1) / 0.4)).addScaledVector(G1.fT, G1.go * kf(x1, B1K.go)); }
    }
    else if (t3 > 1.55) along([ST.cx - G1.Rb.x, G1.Rb.z], P.b3, 12, (rz - (SR.B[0] + 0.3 * SP)) / ((SR.B[2] - 1.55 * SP) - (SR.B[0] + 0.3 * SP)), _p, true);
    else if (t3 > -0.3) { _p.copy(G3.R); yaw = G3.yaw; }
    else if (rz < SR.B[3] + 0.2 * SP) along(P.b3, P.end1, 11, (rz - (SR.B[2] + 0.3 * SP)) / (SR.B[3] + 0.2 * SP - SR.B[2] - 0.3 * SP), _p, true);
    else { along(P.end1, P.end, null, (rz - SR.B[3] - 0.2 * SP) / (Z_RUN_END - SR.B[3] - 0.2 * SP), _p); if (rz > Z_RUN_END - 4) yaw = yawTo(_p, mp); }
    HP.stand(p, gt * 1.1 + 2);
    const go = planted ? plant(h, st, _p, dt) : locomote(h, st, _p, dt);
    if (yaw !== undefined && go < 0.5) turnTo(h, yaw, dt, notice > 0.2 && notice < 0.99 ? 12 : 7);
    // ---- the row (until they see the rat): he argues, the pin only in his hand
    const row = rz >= SR.E0 && notice < 1 ? 1 - notice : 0;
    RA.talk = RW.talkA; RA.beat = RW.A ? RW.beat : 0; RA.jaw = RW.jaw; RA.w = RW.w; RA.t = gt;
    if (row > 0 && go < 0.6) HQ.argue(p, RA, row * (1 - go));
    if (row > 0 && go >= 0.6) { p.aRp = 0.7 + 0.2 * Math.sin(gt * 8); p.aRe = 1.6; p.gripR = 0.6; p.mouth = Math.max(p.mouth, RW.A ? RW.jaw : 0.1); p.brow = 1; }      // (walking out, still at it)
    if (notice > 0 && t1 > 1.4) { HQ.freeze(p, notice * (1 - smooth((1.6 - t1) / 0.15)), jolt); lookAt(h, mp, 0.8 * notice); }
    // ---- B1 (the body): planted wide, the pin goes up over his head (T_UP before) and waits on the rat; then he steps in, drops at
    // the knees, pitches forward at the hips and brings it down with both hands - and the body goes on down after it
    if (w1 > 0) {
      const Lw = (k, v) => { p[k] = lerp(p[k], v, w1); };
      Lw('y', kf(x1, B1K.y)); Lw('lean', kf(x1, B1K.lean)); Lw('bend', kf(x1, B1K.bend)); Lw('twist', kf(x1, B1K.twist)); Lw('turn', 0); Lw('tilt', 0); Lw('side', 0);
      lookAt(h, mp, 0.7 * w1); p.headP -= 0.55 * (p.lean + p.bend) * w1;          // (bent double, his eyes still on the rat)
      p.brow = 1; p.eye = lerp(p.eye, 1.25, w1); p.mouth = Math.max(p.mouth, 0.35 + 0.6 * bump(x1, -0.25, 0.1, 0.08));
    }
    // ---- B3 (the body): down on his right knee, the left foot planted ahead, the trunk a little forward; the shoulders wound
    // round to the right, then round through the swing to the left (the hips go a little way with them)
    let kneelY = 0;
    if (ck > 0) {
      const Lk = (k, v) => { p[k] = lerp(p[k], v, ck); };
      Lk('lean', 0.24 + 0.06 * bump(sw, 0.3, 0.8, 0.2)); Lk('bend', 0.14); Lk('twist', kf(sw, [[0, -0.62], [0.62, 0.08], [1, 0.72]])); Lk('turn', kf(sw, [[0, -0.2], [0.62, 0.04], [1, 0.22]]));
      Lk('side', kf(sw, [[0, -0.08], [0.6, 0], [1, 0.1]])); Lk('tilt', 0);
      lookAt(h, mp, 0.6 * ck); p.headP -= 0.4 * (p.lean + p.bend) * ck; p.brow = 1; p.mouth = Math.max(p.mouth, 0.4 + 0.5 * bump(sw, 0.2, 0.9, 0.1));
      // (the hips seated a thigh's length over the knee on the floor)
      const y0 = p.y; p.y = 0; preHips(h, false); h.j.legs[1].hip.updateWorldMatrix(false, false);
      G3.RK.copy(G3.R).addScaledVector(G3.l, -1.9 * s).addScaledVector(G3.f, 0.4 * s); G3.RK.y = 1.05 * s;
      _sv.setFromMatrixPosition(h.j.legs[1].hip.matrixWorld); const hz = Math.hypot(_sv.x - G3.RK.x, _sv.z - G3.RK.z), want = G3.RK.y + Math.sqrt(Math.max(1, (LEG_A * s) ** 2 - hz * hz));
      kneelY = (want - _sv.y) / s; p.y = lerp(y0, kneelY, ck);
    }
    if (go > 0.3) { p.mouth = Math.max(p.mouth, 0.6); p.brow = 1; }
    p.gripL = 1;
    // ---- the legs (before apply): flat on the floor whenever he stands; planted for the blows
    preHips(h, true);
    ground(h, 1 - go); floorClamp(h, go);
    if (w1 > 0) {
      // the stance: planted wide as the pin goes up (a shuffle into it, each foot lifted on its way); the front foot's step in along
      // the strike; the back heel comes up as the weight goes forward
      const ay = ANK * s, e0 = smooth((1.5 - t1) / 0.3), e1 = smooth((1.32 - t1) / 0.3), es = clamp((0.36 - t1) / 0.26), ee = ease.inOutQuad(es), toe = 0.6 * smooth((0.16 - t1) / 0.3);
      _pl.copy(G1.RS).addScaledVector(G1.fS, 1.6 * s).addScaledVector(G1.lS, 2.9 * s).addScaledVector(G1.fT, (G1.go + 1.3) * ee);
      _pr.copy(G1.RS).addScaledVector(G1.fS, -2.0 * s).addScaledVector(G1.lS, -2.8 * s);
      ankleAt(h, 1, _f1).setY(ay); _f1.lerp(_pl, e0); _f1.y = ay + (1.2 * Math.sin(Math.PI * e0) + 1.4 * Math.sin(Math.PI * es)) * s;
      ankleAt(h, -1, _f2).setY(ay); _f2.lerp(_pr, e1); _f2.y = ankH(h, toe, 2.8) + 1.0 * Math.sin(Math.PI * e1) * s;
      legTo(h, 1, _f1, { w: w1, yaw: G1.yaw + 0.1, out: 0.15 }); legTo(h, -1, _f2, { w: w1, yaw: G1.yaw - 0.55, toe, out: 0.3 });
    } else if (ck > 0) {
      // the kneel: the left foot steps out ahead and is planted; the right knee goes down on the floor, its foot behind on its toes
      const f = G3.f, l = G3.l, ay = ANK * s;
      _pl.copy(G3.R).addScaledVector(f, lerp(0.6, 2.4, ck) * s).addScaledVector(l, lerp(1.9, 3.2, ck) * s); _pl.y = ay + 1.1 * Math.sin(Math.PI * ck) * s * (t3 > 0 ? 1 : 0.3);
      _pr.copy(G3.RK).addScaledVector(f, -Math.sqrt(LEG_B * LEG_B - 2.15 * 2.15) * s); _pr.y = G3.RK.y + 2.15 * s;
      _f2.copy(G3.R).addScaledVector(f, -0.6 * s).addScaledVector(l, -1.9 * s); _f2.y = ay; _pr.lerpVectors(_f2, _pr, ck);
      legTo(h, 1, _pl, { w: ck, yaw: G3.yaw + 0.5, out: 0.35 }); legTo(h, -1, _pr, { w: ck, yaw: G3.yaw - 0.05, toe: 1.15 * ck, out: 0.05 });
    }
    preHips(h, true); floorClamp(h, 1);      // (whatever the blends did: no foot through the floor)
    h.ikOff(1); h.ikOff(-1); h.apply(dt); feet(h);
    // ---- the arms and the pin (from where the arms hang: the IK comes in from there and goes back to it)
    h.handPos(1, _hpL); h.handPos(-1, _hpR);
    if (w1 > 0.001) {
      // the left fist's path in the plane of the strike, round the middle of his shoulders: over and a little behind his head, the
      // pin hanging back (wound up) ... over in a big arc, the pin lagging and then whipping through, its barrel onto the spot on the
      // floor (the blow) ... and bouncing up off it as the fists come back in (follow-through)
      shoulders(h, _C); const fT = G1.fT, lT = G1.lT, psiHit = 2.05, cH = PIN_GRIP + 0.8 * PIN_HALF;          // (the far half of the barrel meets the floor)
      _Hh.copy(G1.T).addScaledVector(fT, -PIN_GRIP * Math.sin(psiHit)); _Hh.y = PIN_R * 1.15 - cH * Math.cos(psiHit);
      _sv.copy(_Hh).sub(_C); const aH = Math.atan2(_sv.dot(fT), _sv.y), rH = Math.hypot(_sv.dot(fT), _sv.y), latH = _sv.dot(lT);
      const rise = smooth((T_UP + 0.05 - t1) / 0.4), dn = ease.inQuad(clamp((0.22 - t1) / 0.22)), fol = smooth(clamp(-t1 / 0.28)), off = smooth((-0.3 - t1) / 0.14);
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
      // floor); round to his left. The pin trails the fists, then catches them up.
      shoulders(h, _C); const f = G3.f, l = G3.l, th = lerp(-1.65, 1.35, sw) + 0.05 * Math.sin(gt * 6) * (1 - sw);
      const rh = kf(sw, [[0, 3.3], [0.62, 4.3], [1, 3.4]]) * s, yh = kf(sw, [[0, 7.0], [0.62, 4.3], [1, 5.6]]) * s, slope = kf(sw, [[0, 0.1], [0.62, 0.26], [1, 0.2]]), lag = kf(sw, [[0, 0.45], [0.62, 0], [1, -0.3]]);
      const dX = (a) => f.x * Math.cos(a) + l.x * Math.sin(a), dZ = (a) => f.z * Math.cos(a) + l.z * Math.sin(a);
      _Hl.set(_C.x + dX(th) * rh, yh, _C.z + dZ(th) * rh);
      _pdw.set(dX(th - lag) * Math.cos(slope), -Math.sin(slope), dZ(th - lag) * Math.cos(slope));
      const k = smooth((ck - 0.15) / 0.6); carryDir(h, _pdc); _Hl.lerpVectors(_hpL, _Hl, k); _pdw.lerp(_pdc, 1 - k).normalize();
      _poL.copy(_C).addScaledVector(l, 6 * s).addScaledVector(f, -1 * s); _poL.y -= 6 * s; _poR.copy(_C).addScaledVector(l, -6 * s).addScaledVector(f, -1.5 * s); _poR.y -= 6 * s;      // (the elbows down and out)
      clubGrip(h, _Hl, _pdw, _poL, _poR, k, _hpR);
    } else {
      // carried: hanging from his fist at his side while he argues, swinging up as he runs - never raised at anyone
      carryDir(h, _pdc, notice > 0.5 ? smooth((st.v - 18) / 8) : 0); fistOn(h, 1, _pdc, 0.9, true, 0.55); resetHand(h, -1);
    }
    // ---- lines
    if (notice > 0.5) say(g, 'topo', h, 'handA', 'MALEDETTO TOPO!', 0.8);      // (damn rat!)
    else if (RW.A && RW.u >= LEAD && rz > 64 && rz < SR.N0) say(g, 'row' + RW.n, h, 'handA', RW.text, 0.8);
    if (LN.said.has('topo') && LN.topoT === undefined) LN.topoT = gt;
    if (t1 < T_UP + 0.15 && t1 > 0.6 && !(gt - LN.topoT < 1.4)) say(g, 'go', h, 'handA', RUN.go, 0.95);      // (not over his own "MALEDETTO TOPO!": it comes ~0.4 s before)
    if (t3 < 0.9 && t3 > 0.2) say(g, 'x3', h, 'handA', RUN.b3, 0.85);
  };

  /** the young one: in, shouting back, the notice, on ahead, B2 (down in a crouch, both hands), on, B4 (the belly-dive and the sweep) */
  const perfCA = (g, rz, dt, t, gt) => {
    const h = ca, p = h.pose, r = h.root, st = M.ca, mp = mouse.root.position, P = SR.cA;
    const n0 = SR.N0 + 0.12 * SP, notice = smooth((rz - n0) / 3), jolt = rz > n0 ? Math.exp(-(rz - n0) / SP * 7) * Math.sin((rz - n0) / SP * 21) : 0;
    const t2 = tti(1, rz), t4 = tti(3, rz), hbP = hb.root.position;
    let yaw, dive = 0;
    r.rotation.x = 0; r.position.y = 0;
    const s2 = SR.B[1] - (T_UP + 0.15) * SP, s4 = SR.B[3] - (T_UP + 0.15) * SP;      // (planted by then)
    if (rz < SR.E0) { W(P.hide[0], P.hide[1], _p); }
    else if (rz < SR.E1) along(P.hide, P.home, null, (rz - SR.E0 + 6) / (SR.E1 - SR.E0), _p);
    else if (rz < SR.N0 + 0.5 * SP) { W(P.home[0], P.home[1], _p); yaw = notice > 0.25 ? yawTo(_p, mp) : yawTo(_p, hbP); }
    else if (rz < s2) along(P.home, P.b2, -14, (rz - SR.N0 - 0.5 * SP) / (s2 - SR.N0 - 0.5 * SP), _p);
    else if (t2 > -0.25) { W(P.b2[0], P.b2[1], _p); yaw = yawTo(_p, target(B2, 1, _t1)); }
    else if (rz < s4) along(P.b2, P.b4, -11, (rz - (SR.B[1] + 0.25 * SP)) / (s4 - SR.B[1] - 0.25 * SP), _p, true);
    else { W(P.b4[0], P.b4[1], _p); yaw = yawTo(_p, W(SR.B4shoulder[0] - 1.5, SR.B4shoulder[1], _q)); dive = 1; }
    HP.stand(p, gt * 0.9 + 5);
    let go = 0;
    if (dive && t4 < DV) {
      // THE DIVE (x: the time since he sprang): off both feet from his crouch, head first, the arms reaching out ahead; down onto
      // both hands (they take him, the elbows giving), the knees come down under him; then flat onto his chest and belly along
      // the way's side, his face to the rat. The whole man is pitched about his pelvis (the root turned, the pelvis carried).
      const x = DV - t4, P0 = W(P.b4[0], P.b4[1], _q), S1 = W(SR.B4shoulder[0] - 1.5, SR.B4shoulder[1], _r), s = h.opt.scale;
      const ry = yawTo(P0, S1), fx = Math.sin(ry), fz = Math.cos(ry), fwd = kf(x, D4.fwd) * s, hy = kf(x, D4.hy) * s, pit = kf(x, D4.pit);
      r.rotation.set(pit, ry, 0); _Hh.set(0, h.HIP * s, 0).applyEuler(r.rotation);
      r.position.set(P0.x + fx * fwd - _Hh.x, hy - _Hh.y, P0.z + fz * fwd - _Hh.z);
      st.had = false; HQ.dive(p, smooth(x / 0.12), smooth((x - 0.36) / 0.14));
      p.y = 0; p.lean = 0; p.turn = 0; p.tilt = 0; p.twist = 0.12 * smooth((x - 0.4) / 0.1); p.side = 0;      // (as he goes flat his shoulders roll a little to the way)
      if (x > 0.47 && !LN.said.has('crash')) { LN.said.add('crash'); g.audio?.sfx('thud', 1.3); g.fx.dust(P0.x + fx * 20 * s, 0, P0.z + fz * 20 * s, 10, 6, 0.6); g.director.shake(0.25); }
    } else {
      go = locomote(h, st, _p, dt);
      if (yaw !== undefined && go < 0.5) turnTo(h, yaw, dt, notice > 0.2 && notice < 0.99 ? 12 : 7);
    }
    // the row: he squares up and gives it back
    const row = rz >= SR.E0 && notice < 1 ? 1 - notice : 0;
    RB.talk = RW.talkB; RB.beat = RW.A ? 0 : RW.beat; RB.jaw = RW.jaw; RB.w = -RW.w; RB.t = gt + 1.7;
    if (row > 0 && go < 0.6) HQ.argue(p, RB, row * (1 - go));
    if (row > 0 && go >= 0.6) { p.aLp = 0.8; p.aLe = 1.5; p.aRp = 0.6 + 0.25 * Math.sin(gt * 7); p.aRe = 1.4; p.mouth = Math.max(p.mouth, RW.A ? 0.1 : RW.jaw); p.brow = 1; }
    if (notice > 0 && rz < SR.N0 + 0.7 * SP) { HQ.freeze(p, notice, jolt); lookAt(h, mp, 0.8 * notice); }
    if (go > 0.3) { p.mouth = Math.max(p.mouth, 0.6); p.brow = 0.6; p.eye = 1.3; }
    // B2: crouched, both hands up and open, eyes on the rat (T_UP before) ... down into a deep crouch, both hands slapped flat on his lane
    const up2 = smooth((T_UP - t2) / 0.3) * (1 - smooth((-0.22 - t2) / 0.2)), dn2 = ease.inQuad(clamp((0.26 - t2) / 0.26)) * (1 - smooth((-0.08 - t2) / 0.2));
    if (up2 > 0 && !dive) { HQ.squat(p, (0.35 + 0.65 * dn2) * up2, (0.15 + 0.85 * dn2) * up2, -1); lookAt(h, mp, 0.85 * up2 * (1 - 0.4 * dn2)); p.brow = 1; p.mouth = Math.max(p.mouth, 0.45 + 0.5 * dn2); }
    // B4: crouched at the side of the way, coiled, eyes on the rat (T_UP before) ... the dive (above) and the sweep
    const ck4 = dive ? smooth((T_UP - t4) / 0.3) : 0;
    if (ck4 > 0 && t4 >= DV) { HQ.squat(p, 0.7 * ck4, 0.45 * ck4, 1); lookAt(h, mp, 0.9 * ck4); p.aLp = lerp(p.aLp, 0.9, ck4); p.aLe = lerp(p.aLe, 1.1, ck4); p.aLa = lerp(p.aLa, 0.4, ck4); p.aRp = lerp(p.aRp, 0.8, ck4); p.aRe = lerp(p.aRe, 1.0, ck4); p.aRa = lerp(p.aRa, 0.35, ck4); p.brow = 1; p.mouth = 0.4; }
    // ---- the legs (before apply): flat on the floor whenever he stands; planted for B2's crouch and B4's coil
    if (!(dive && t4 < DV)) {
      preHips(h, true); ground(h, 1 - go); floorClamp(h, go);
      const s = h.opt.scale, ay = ANK * s;
      if (up2 > 0 && !dive) {          // (B2: the right foot ahead, the left back - up on the ball of it as he goes down deep)
        const R2 = W(P.b2[0], P.b2[1], _f1); W(0, SR.B[1], _q); _pdc.set(_q.x - R2.x, 0, _q.z - R2.z).normalize(); _sv.set(_pdc.z, 0, -_pdc.x);
        const toe = 0.7 * dn2, y2 = Math.atan2(_pdc.x, _pdc.z);
        _pl.copy(R2).addScaledVector(_pdc, -1.6 * s).addScaledVector(_sv, 2.4 * s); _pl.y = ankH(h, toe);
        _pr.copy(R2).addScaledVector(_pdc, 2.0 * s).addScaledVector(_sv, -2.3 * s); _pr.y = ay;
        legTo(h, 1, _pl, { w: up2, toe, out: 0.25, yaw: y2 + 0.35 }); legTo(h, -1, _pr, { w: up2, out: 0.2, yaw: y2 - 0.1 });
      }
      if (ck4 > 0 && t4 >= DV) {     // (B4's coil: crouched square, both feet planted under him, ready to spring)
        const R4 = W(P.b4[0], P.b4[1], _f1); W(SR.B4shoulder[0] - 1.5, SR.B4shoulder[1], _q); _pdc.set(_q.x - R4.x, 0, _q.z - R4.z).normalize(); _sv.set(_pdc.z, 0, -_pdc.x);
        const toe = 0.35 * ck4, y4 = Math.atan2(_pdc.x, _pdc.z);
        _pl.copy(R4).addScaledVector(_pdc, 0.8 * s).addScaledVector(_sv, 2.5 * s); _pl.y = ankH(h, toe, 2.6);
        _pr.copy(R4).addScaledVector(_pdc, -0.9 * s).addScaledVector(_sv, -2.5 * s); _pr.y = ankH(h, toe, 2.6);
        legTo(h, 1, _pl, { w: ck4, toe, out: 0.3, yaw: y4 + 0.3 }); legTo(h, -1, _pr, { w: ck4, toe, out: 0.3, yaw: y4 - 0.3 });
      }
    } else {
      // the dive's legs: pushing off the floor (where they were planted, up onto the toes) ... trailing in the air ... the knees down
      // under him, the shins along the floor behind, the feet on their tops ... and out straight behind him as he goes flat
      preHips(h, true);
      const x = DV - t4, s = h.opt.scale, R4 = W(P.b4[0], P.b4[1], _f1); W(SR.B4shoulder[0] - 1.5, SR.B4shoulder[1], _q); _pdc.set(_q.x - R4.x, 0, _q.z - R4.z).normalize(); _sv.set(_pdc.z, 0, -_pdc.x);
      const y4 = Math.atan2(_pdc.x, _pdc.z), wPush = 1 - smooth((x - 0.05) / 0.06), wKnee = smooth((x - 0.27) / 0.08);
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
    if (!(dive && t4 < DV)) { preHips(h, true); floorClamp(h, 1); }
    h.ikOff(1); h.ikOff(-1); h.apply(dt); feet(h);
    if (dive && t4 < DV) { const k = smooth((DV - t4 - 0.3) / 0.15); for (const S of ['L', 'R']) h.B['apron' + S].rotation.x = lerp(h.B['apron' + S].rotation.x, 0.35, k); }      // (lying on it: the apron pressed in against his legs)
    resetHand(h, 1); resetHand(h, -1);
    if (up2 > 0.01 && !dive) {
      // the hands: up and open above his head, then down onto the spot from the shoulders (one each side of it), palms flat
      target(B2, 1, _t1); const k = smooth(dn2 / 0.9);
      for (const side of [1, -1]) {
        armFrame(h, side); _b.copy(_sh).addScaledVector(_lb, 2.2).addScaledVector(_fw, 3.2); _b.y += 3.2;      // (ready: hands up by his head, palms down, elbows out)
        _a.copy(_t1).addScaledVector(_lb, 1.15); _a.y = 0.7; _c.lerpVectors(_b, _a, k); _c.y += 2.0 * Math.sin(Math.PI * k);
        _q.copy(_sh).addScaledVector(_lb, 7); _q.y -= 2 + 3 * k; reachArm(h, side, _c, _q);
        _r.copy(_a).sub(_sh).setY(0).normalize(); if (k > 0.3) flatHand(h, side, _r); h.pose['grip' + (side > 0 ? 'L' : 'R')] = 0;
      }
    }
    if (dive && t4 < DV) {
      // the hands: reaching out ahead of him in the air, down onto two spots a shoulder's width apart (they take him: the elbows
      // give as he comes down on them); then the left (on the way's side) goes out flat along the floor and sweeps round across
      // the way, palm down, while the right stays pushing on the floor - and after it he pulls the arm back in under his shoulder
      const x = DV - t4, s = h.opt.scale, A = armLen(h), R4 = W(P.b4[0], P.b4[1], _f1), ry = r.rotation.y, fx = Math.sin(ry), fz = Math.cos(ry);
      const kA = smooth((x - 0.01) / 0.08), land = smooth((x - 0.08) / 0.18);
      for (const side of [1, -1]) {
        armFrame(h, side);
        const hx = R4.x + (fx * 17 + _lb.x * 2.9) * s, hz = R4.z + (fz * 17 + _lb.z * 2.9) * s;      // (_lb: outward, this arm's side)
        _a.set(hx - fx * 4 * s * (1 - land), (0.45 + 6 * (1 - land)) * s, hz - fz * 4 * s * (1 - land));
        h.handPos(side, _b); _a.lerpVectors(_b, _a, kA);
        if (side > 0 && x > 0.42) {
          // the sweep: from the floor under his shoulder, out ahead along it (u0) and round across the way (th from ahead to square across)
          const u0 = smooth((x - 0.42) / 0.08), u = clamp((0.14 - t4) / 0.34), sw = ease.inOutQuad(u), back = smooth((-0.3 - t4) / 0.35);
          const th = lerp(0.2, 1.75, sw), dx = fx * Math.cos(th) + _lb.x * Math.sin(th), dz = fz * Math.cos(th) + _lb.z * Math.sin(th), rch = lerp(0.95, 0.45, back) * A;
          _q.set(_sh.x + dx * rch, 0.7 * s, _sh.z + dz * rch); _a.lerp(_q, u0); _a.y += 1.5 * s * Math.sin(Math.PI * u0);
          _c.set(_sh.x - fx * 3 * s + _lb.x * 2 * s, 4.5 * s, _sh.z - fz * 3 * s + _lb.z * 2 * s);
          reachArm(h, 1, _a, _c); if (u0 > 0.3) flatHand(h, 1, _r.set(dx, 0, dz)); else if (land > 0.6) flatHand(h, 1, _r.set(fx, 0, fz));
          continue;
        }
        _c.copy(_sh).addScaledVector(_lb, 5 * s).addScaledVector(_fw, -2 * s); _c.y += 4 * s;      // (the elbows out, back and up)
        reachArm(h, side, _a, _c); if (land > 0.6) flatHand(h, side, _r.set(fx, 0, fz));
      }
      h.pose.gripL = h.pose.gripR = 0;
    }
    // ---- lines
    if (!RW.A && RW.u >= LEAD && rz > 64 && rz < SR.N0) say(g, 'b' + RW.n, h, 'handB', RW.text, 0.75);
    if (t2 < 0.75 && t2 > 0.2) say(g, 'x2', h, 'handB', RUN.b2, 0.85);
    if (t4 < 0.95 && t4 > 0.5) say(g, 'x4', h, 'handB', 'TOPOLINO!', 0.9);
  };

  /** the lens leans to whoever is about to act (in place before his cause, until his blow has landed) */
  const lean = (c) => {
    if (c !== store) return;
    const rz = PR_.at(c.s, _g).z; let k = 0, side = 0;
    SR.B.forEach((zb, i) => { const t = (zb - rz) / SP, w = smooth((1.9 - t) / 0.35) * (1 - smooth((-0.15 - t) / 0.35)); if (w > k) { k = w; side = i % 2 ? -1 : 1; } });
    const f = c.frame; dir.wantTgt.x += f.rx * side * 3.0 * k; dir.wantTgt.z += f.rz * side * 3.0 * k;
    // the last stretch: the lens drifts over to his right (where the gap is) - the young one on the floor goes out on the left
    const ke = smooth((rz - SR.B[3] - 1) / 9); if (ke > 0) { dir.wantTgt.x += f.rx * 6 * ke; dir.wantTgt.z += f.rz * 6 * ke; dir.wantPos.x += f.rx * 5 * ke; dir.wantPos.z += f.rz * 5 * ke; }
  };

  // ================================================================== 1. THE ESCAPE
  const shouts = [{ s: 4, who: 'chef', text: 'PRENDETELO!' }, { s: 26, who: 'chef', text: 'FERMATI!' }, { s: 52, who: 'chef', text: 'LADRO!' }];
  const escape = new RunClip(game, {
    name: 'escape', path: PR_, speed: SP, s0: 0, s1: S_STORE,
    camKeys: [{ s: 0, ...CAM }, { s: S_STORE, ...CAM }],
    onEnter(g, c) {
      g.quiet = true; mouse.cheeseVisible = true; mouse.override = null; mine = true;
      if (c.s < 1) { dir.blend(0.01); dir.heading = PR_.at(0, _g).heading; dir.headingInit = true; }      // (straight on from the traffic: no move of the lens)
      this.said = shouts.map((e) => c.s > e.s); this.bed = false; resetLines(c.s); M.hb.had = M.ca.had = false;
    },
    onUpdate(g, c, dt) {
      // the kitchen is still in full cry behind him: the traffic's people carry on (they were stopped with their clip)
      if (X.traffic) { const sv = X.s + c.s; for (const h of X.traffic.hazards) if (h.active && !h.off) { if (sv > h.sHit + 60) { h.active = false; h.onHide?.(g); } else h.anim((h.sHit - sv) / X.traffic.speed, dt, g, X.traffic); } }
      shouts.forEach((e, i) => { if (!this.said[i] && c.s >= e.s) { this.said[i] = true; g.audio?.voice(e.who, e.text, 1.3 - 0.25 * i); } });
      if (!this.bed && c.s > sAtZ(30)) { this.bed = true; g.audio?.scene('chase2'); }
    },
  });

  // ================================================================== 2 + 3. THE ROW AND THE ATTACK
  const store = new RunClip(game, {
    name: 'storeroom', path: PR_, speed: SP, s0: S_STORE, s1: S_END,
    camKeys: [{ s: S_STORE, ...CAM }, { s: sAtZ(104), ...APPROACH }, { s: sAtZ(SR.N0 - 1), ...APPROACH }, { s: sAtZ(SR.N0 + 9), ...ROOM }, { s: S_END, ...ROOM }],
    onEnter(g, c) { g.quiet = true; mouse.cheeseVisible = true; mouse.override = null; mine = true; if (c.s <= S_STORE + 0.5) dir.blend(0.01); resetLines(c.s); aimOnly(c.s); M.hb.had = M.ca.had = false; },
    onUpdate(g, c) { lean(c); },
  });
  store.hazards.push(...hazards);
  // (a turn of the row already under way where the clip picks up - escape -> storeroom, a retry - is not started over: its line
  // was said, or would now come in late)
  const resetLines = (s) => { const rz = PR_.at(s, _g).z, tr = Math.max(0, (rz - 64) / SP); LN.said.clear(); LN.topoT = undefined; if (rz > SR.N0) { LN.said.add('topo'); LN.topoT = -99; for (let n = 0; n < 12; n++) { LN.said.add('row' + n); LN.said.add('b' + n); } } else for (let n = 0; n * TURN + LEAD <= tr; n++) { LN.said.add('row' + n); LN.said.add('b' + n); } };
  // a line of crumbs down the corridor (optional: the escape is a breather)
  for (let s = sAtZ(36); s < sAtZ(66); s += 2.6) game.pickups.add(escape, s, -1);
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
  const update = (g, dt) => {
    const c = g.clip, play = g.state === 'play' || g.state === 'fail' || g.state === 'results', on = clips.includes(c) && play;
    seen = !on && early.includes(c) && play;
    if (!on) {
      if (mine) { mine = false; restoreVis(); hb.root.visible = ca.root.visible = pin.visible = false; }
      SET.root.visible = seen; SET.walls.visible = false; SET.rays.mat.uniforms.time.value = g.playTime; return;
    }
    mine = true; setVis(camP.z); SET.rays.mat.uniforms.time.value = g.playTime;
    const rz = c === gap ? Z_RUN_END + SP * Math.min(c.t, 0.4) : PR_.at(c.s, _g).z, gt = g.playTime;
    RZ = rz; rowAt(rz, RW);
    const show = SET.walls.visible;
    hb.root.visible = ca.root.visible = pin.visible = show;
    if (!show) return;
    perfHB(g, rz, dt, 0, gt); perfCA(g, rz, dt, 0, gt);
    // nobody swells in front of the lens: a man the lens comes right up to is taken out
    for (const h of [hb, ca]) { const d = Math.hypot(h.root.position.x - camP.x, h.root.position.z - camP.z); if (d < 6 && c !== gap) h.root.visible = false; }
    pin.visible = hb.root.visible;
  };

  return {
    clips, hazards, route: { path: PR_, S_STORE, S_END, sAtZ, sB },
    owns: (c) => clips.includes(c),
    update,
    reset() { const au = game.audio; if (au && au.sceneName && au.sceneName !== 'intro') au.scene('intro'); au?.music?.(false, 0.3); LN.said.clear(); LN.topoT = undefined;  for (const s of [M.hb, M.ca]) s.had = false; SET.draught.mat.uniforms.gain.value = 0; for (const h of [hb, ca]) for (const l of h.j.legs) l.ankle.rotation.set(0, 0, 0); },
    reroll(g) {
      const rng = g.rng;
      for (const a of [roll.a, roll.b]) for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)), q = a[i]; a[i] = a[j]; a[j] = q; }
      RUN.go = rng.pick(['PRENDILO!!!', 'ACCHIAPPALO!']); RUN.b2 = rng.pick(['ADDOSSO!', 'ECCO!']);
      for (const h of hazards) { h.sHit = h.sBase; h.failCount = 0; }
      // (the traffic's passers-by beyond its end, which would now roll across his way at the door: not this film)
      for (const h of X.offAfter || []) h.off = true;
    },
  };
}
