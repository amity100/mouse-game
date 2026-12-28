// THE MEN ROUND THE LONG TABLE: the people of the scene in which he runs along it (game/chef.js has its rules: what flies, when it leaves a hand, where it comes down, who
// throws in this run). Here is how they move: recorded people, all of it a function of one number - u, the seconds since the rat landed on the table - so that a rewind agrees with it.
//   THE CHEF is at his pot, stirring. He sees something, goes back to his pot - and looks again. Up fly his arms, and the ladle in his right hand with them, at the rat. He backs off
//   along the table with his hands before him, talking himself into a rage: he throws, he shoves, he runs into a cook with a pot, he shouts at the others to catch it. And where the
//   table ends, and there is nowhere left to go, both his hands go up over his head and come down - on the rim of the bowl.
//   ACROSS THE TABLE stands, in some runs, one of the brigade: a woman with a tomato in her hand, or a big lad with his rolling pin. In some a cook with a pot comes up the aisle.
// Where the chef is, is planned (track: smooth, and always as far ahead of the rat as the lens needs him); his feet keep step with it (Mover.ledBy). The hands that throw go the way a thrown
// thing needs (away): at the moment it leaves, the hand is where it leaves from and as fast as it flies. The rest of him is his own.
import * as THREE from 'three';
import { Mover } from '../world/motion.js';
import { L } from '../world/layout.js';
import { clamp, lerp, smooth, ease, noise1 } from '../engine/util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), PI = Math.PI, UP = V(0, 1, 0);
const _a = V(), _b = V(), _c = V(), _d = V(), _x = V(), _y = V(), _z = V(), _m = new THREE.Matrix4(), _q = Q(), _f = {};
const bump = (u, a, b, ea, eb = ea) => smooth((u - a) / ea) * (1 - smooth((u - b) / eb)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** the turn of a hand in the world: its fingers point along F, its palm looks as near to P as that allows */
const handTurn = (F, P, q) => { _y.copy(F).normalize().negate(); _z.copy(P).addScaledVector(_y, -P.dot(_y)).normalize(); _x.crossVectors(_y, _z); return q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); };

export function buildTableMen(game, K) {
  const { chef, SP, T, XC, ZC, POT, EDGE, NZ, U_END, X_LAND, XSTOP, SL, SM, RUN, CK, CO, PT, bowl, ck, cT, cS, potM, pinM, chefX, launch, carry, TIME } = K, { REL, T_REACH, T_GRIP, T_LIFT, T_COCK, T_FCOCK, T_FOLLOW, T_BACK } = TIME;
  const h = chef.h, rat = game.mouse.root.position, STIR = REL + 0.42, n1 = (t, k) => noise1(t + RUN.seed * (k + 1) * 7.3);      // (STIR: when his hand comes up from the pot, before the rat is at the ladle's mark)

  /** one of them: his Mover, and one hand that has something to do. reach(dt) is asked in every frame, when his body stands, where that hand has to be (H.at, H.q) and how far it has his arm (returns 0..1) */
  const man = (who, seed, rest, side) => {
    const H = { side, at: V(), q: Q(), el: [0, 0, 0], v: V(), sh: V(), fresh: true, shape: null }, P = { h: who, H, m: null, list: [], i: 0, u: -99, led: { x: 0, z: 0, yaw: 0 }, reach: null };
    P.mover = () => {
      if (P.m) return P.m; const m = P.m = new Mover(who, game.app.motion, { seed, rest }), g = m.goal[side > 0 ? 0 : 1], s = side > 0 ? 'L' : 'R'; m.handTo(s, H.at, { w: 0, q: H.q, elbow: H.el });
      m.reaching = (dt) => { if (P.before) P.before(dt); g.w = g.want = P.reach ? clamp(P.reach(dt)) : 0; if (g.w > 0.01) { m.shape(s, H.shape); H.held = true; } else if (H.held) { m.shape(s, null); H.held = false; } }; return m;
    };
    /** everything that hung on the scene as it was is gone: a cut */
    P.clear = () => { const m = P.mover(); who.moods.length = 0; who.ikOff(1); who.ikOff(-1); m.lookAt(null); m.lean(0, 0); m.sway(0); m.hush(null, 0); m.over.length = 0; m.bothHands(null); m.shape('L', null); m.shape('R', null); H.fresh = true; P.i = 0; return m; };
    P.parts = (t) => { while (P.i < P.list.length && P.list[P.i][0] <= t) P.list[P.i++][1](); };
    return P;
  };
  const feel = (P, what, time = 0.12) => P.h.feel(what, 1, time);

  // ================================================================================================ a throw
  /**
   * The way of a hand that throws, tti seconds before the rat is at the mark: up to the shoulder - in front of it, the elbow down and out -, the forearm snaps forward along the line the thing will fly, and
   * on after it. from: where the hand holds the thing till then (null: it lies at S.rest and is snatched up first). Made relative to the shoulder's own way, so the thing leaves with the hand's real speed
   */
  const _sh = V(), _Fw = V(), _Lb = V(), _to = V(), _Vl = V(), _Vr = V(), _Vu = V(), _dh = V(), _R = V(), _C = V(), _F = V(), _ln = [0], CLIP = { path: PT };
  const throwing = (P, S, tti, dt, from) => {
    const { H } = P, m = P.m, hz = S.hz, side = S.side, grab = !from, A = (m.upper + m.fore + 1.6 * m.handS) * m.s, cy = Math.cos(m.yaw), sy = Math.sin(m.yaw), t0 = grab ? T_REACH : STIR; if (tti > t0 || tti < T_BACK) { H.fresh = true; return 0; }
    m.shoulder(side, _sh); if (!H.fresh && dt > 1e-4) H.v.lerp(_b.copy(_sh).sub(H.sh).divideScalar(dt).clampLength(0, 40), 0.5); else H.v.set(0, 0, 0); H.sh.copy(_sh); H.fresh = false; _Fw.set(sy, 0, cy); _Lb.set(cy, 0, -sy).multiplyScalar(side);
    // where it leaves (in front of the shoulder, at about his chin, towards where it will come down) and how fast
    if (hz.locked) launch(hz, hz.from, null, _to, _Vl); else { _ln[0] = game.player.lane; hz.aimAt(CLIP, _ln, _sh, _to); }
    _dh.set(_to.x - _sh.x, 0, _to.z - _sh.z).normalize(); _R.copy(_sh).addScaledVector(_Lb, 0.08 * A).addScaledVector(_dh, 0.5 * A); _R.y += 0.14 * A; if (!hz.locked) launch(hz, _R, _ln, _to, _Vl, CLIP); _Vr.copy(_Vl).sub(H.v);
    // the cock: back along that line, never behind the shoulder, nor so near to it that the elbow must go there
    const Tfl = T_COCK - REL, Tft = REL - T_FOLLOW; _Vu.copy(_Vl).normalize(); _C.copy(_R).addScaledVector(_Vu, -Math.min(_Vl.length() * Tfl * 0.5, 0.32 * A)); const fw = (_C.x - _sh.x) * _Fw.x + (_C.z - _sh.z) * _Fw.z; if (fw < 0.18 * A) _C.addScaledVector(_Fw, 0.18 * A - fw);
    _b.copy(_C).sub(_sh); const dC = _b.length(); if (dC < 0.55 * A) _C.copy(_sh).addScaledVector(_b, 0.55 * A / Math.max(dC, 1e-3));
    _F.copy(_R).addScaledVector(_Vu, 2.2).addScaledVector(_dh, 1.8).addScaledVector(_Lb, -1.0); _F.y -= 2.6;
    // turn: how far the hand has come over, from the fingers straight up (0) to forwards and down
    let w = 1, turn = -0.15; const at = H.at; H.shape = 'grip'; H.el[0] = side * 5; H.el[1] = -2; H.el[2] = 5.5;
    if (tti > T_COCK) {
      if (grab) { _b.copy(S.rest); _b.y += 0.9; if (tti > T_GRIP) { w = (T_REACH - tti) / (T_REACH - T_GRIP); at.copy(_b); at.y += 2 * (1 - w); turn = 2.0; H.shape = 'open'; } else { const k = ease.inOutCubic(clamp((T_LIFT - tti) / (T_LIFT - T_COCK))); at.lerpVectors(_b, _C, k); at.y += Math.sin(PI * k); turn = lerp(2.0, -0.15, k); } }
      else { const k = smooth((STIR - tti) / (STIR - T_COCK)); from(_b, _q); at.lerpVectors(_b, _C, k); at.y += 0.6 * Math.sin(PI * k); handTurn(_c.copy(UP).multiplyScalar(0.99).addScaledVector(_dh, -0.15), _dh, H.q); H.q.slerp(_q, 1 - k); for (let c = 0; c < 3; c++) H.el[c] = lerp(H.el0[c], H.el[c], k); return 1; }
    } else if (tti > REL) { const u = (T_COCK - tti) / Tfl; at.copy(_C).lerp(_R, u * u * (3 - 2 * u)).addScaledVector(_Vr, Tfl * u * u * (u - 1)); turn = lerp(-0.15, 0.8, u * u); }                          // the fling: from rest to the thing's own speed
    else if (tti > T_FOLLOW) { const u = (REL - tti) / Tft; at.copy(_R).lerp(_F, u * u * (3 - 2 * u)).addScaledVector(_Vr, Tft * u * (1 - u) * (1 - u)); turn = lerp(0.8, 1.9, u); H.shape = 'open'; }          // on through, slowing
    else { at.copy(_F); w = 1 - (T_FOLLOW - tti) / (T_FOLLOW - T_BACK); turn = 1.9; H.shape = 'relax'; }                                                                                                         // ... and it is his own again
    const c = Math.cos(turn), n = Math.sin(turn); if (grab && tti > T_LIFT) _dh.set(S.rest.x - _sh.x, 0, S.rest.z - _sh.z).normalize(); handTurn(_c.copy(UP).multiplyScalar(c).addScaledVector(_dh, n), _d.copy(_dh).multiplyScalar(c).addScaledVector(UP, -n), H.q); return w;
  };

  // ================================================================================================ the chef
  const C = man(h, 3, 'idle_a', -1), RIM = V(), PNT = V(), BEHIND = V(); let S1 = null, Us = 0.33, slam = null, clock = 0, chefKind = ''; C.H.el0 = [-5.5, -10.5, 1];
  /** where the ladle goes round in the pot (the pepper mill: held over it, shaken), and the hand on it: the thumb up, the thing hanging down out of his fist. DOWN: how far up its handle he holds it then */
  const DOWN = { ladle: 2.2, mill: 1.25 }, POTL = V(POT.x - 2.1, T + 3.1, POT.z + 0.9), potQ = handTurn(_c.set(0.5, -0.45, -1), _d.set(0.55, -0.8, 0.1), Q()).clone();
  const stirring = (at, q) => {
    if (SL[0].hz.item === 'mill') { const a = clock * 11; at.set(POT.x + 0.5 + 0.5 * Math.sin(clock * 1.7), T + 5.7 + 0.16 * Math.sin(a), POT.z + 1.0 + 0.3 * Math.cos(clock * 1.3)); return handTurn(_c.set(0.1, -0.1, -1), _d.set(-1, 0, -0.1 + 0.16 * Math.sin(a + 1)), q); }
    const a = clock * 4.2; at.set(POT.x + 0.1 + Math.cos(a) * 0.55, T + 4.5 + 0.12 * Math.sin(a * 2), POT.z + 1.2 + Math.sin(a) * 0.5); return handTurn(_c.set(0.12 - 0.1 * Math.cos(a), -0.12 - 0.08 * Math.sin(a), -1), _d.set(-1, 0.1 * Math.cos(a), -0.1), q);
  };
  const ttiAt = (S, u) => K.TAU0 + S.hz.sHit / SP - u, second = () => SL.find((S) => S.i > 0);
  /** where he is, u seconds after the rat has landed: at his pot, then ahead of it along the table */
  const track = (u, out) => {
    const go = smooth((u - Us) / 0.34), S = S1, tti = ttiAt(S, u), end = smooth((u - U_END + 1.05) / 0.6); let z = 0.9 * go + 1.7 * smooth((u - 0.86) / 0.45) * (1 - smooth((u - 1.6) / 0.9)), yaw = lerp(-PI, -1.86, smooth((u - Us) / 0.46));
    if (S.kind === 'grab') { z -= 1.5 * bump(tti, T_GRIP - 0.3, T_REACH + 0.1, 0.25, 0.3); yaw = lerp(yaw, -2.25, bump(tti, 0.75, 1.62, 0.25, 0.25)); }
    else if (S.kind === 'bump') { z -= 1.4 * bump(tti, REL - 0.25, REL + 0.3, 0.25, 0.3); yaw = lerp(yaw, -2.2, bump(tti, REL - 0.3, REL + 0.35, 0.25, 0.25)); }
    else if (S.kind === 'crash') z += 1.5 * bump(tti, REL + 0.1, REL + 1.0, 0.3, 0.2) - 1.0 * bump(tti, REL - 0.14, REL + 0.08, 0.12, 0.12) + 4.6 * bump(tti, REL - 0.95, REL - 0.02, 0.3, 0.26);
    out.x = lerp(XC, chefX(X_LAND + SP * u), go); out.z = ZC + Math.max(-0.35, lerp(z, 1.9, end)); out.yaw = lerp(yaw + 0.07 * n1(u * 0.8, 2) * go, -2.88, end) - 1.16 * smooth((u - U_END - 0.3) / 0.55); return out;      // (and round after the bowl as it flies)
  };
  /** the table's edge is where the thing lies that he shoves at it: down beside it, and through */
  const shoving = (S, tti) => {
    const k = bump(tti, REL - 0.36, REL + 0.42, 0.16, 0.24); if (k <= 0) return 0; const push = ease.outCubic(clamp((REL + 0.03 - tti) / 0.13)), over = 1 - smooth((REL + 0.32 - tti) / 0.24), H = C.H; H.at.set(S.rest.x - 0.4, T + 1.3 + 2.8 * over, S.rest.z + 1.8 - 3.4 * push);
    H.shape = 'flat'; H.el[0] = -6; H.el[1] = -1; H.el[2] = 3.5; handTurn(_c.set(-0.25, 0.75 - 0.5 * push, -1), _d.set(0, -0.5, -1), H.q); return k;
  };
  /** at it! - his arm stretched out at the rat (how far: 0..1) */
  const pointing = (k) => { if (k <= 0) return 0; const m = C.m, H = C.H; m.shoulder(-1, _sh); _dh.copy(rat).sub(_sh); _dh.y += 3; _dh.normalize(); H.at.copy(_sh).addScaledVector(_dh, 0.9 * (m.upper + m.fore + 1.6 * m.handS) * m.s * (0.9 + 0.1 * k)); H.at.y += 0.35 * Math.sin(clock * 19); H.shape = 'point'; H.el[0] = -3; H.el[1] = -5; H.el[2] = 1; handTurn(_dh, _c.set(Math.cos(m.yaw) * 0.6, -0.8, -Math.sin(m.yaw) * 0.6), H.q); return k; };
  /** his hand out before his belly, the palm at the rat: stay away! (k: how far) */
  const warding = (k) => { if (k <= 0) return 0; const m = C.m, H = C.H, s = Math.sin(m.yaw), c = Math.cos(m.yaw); m.toWorld(-3.9 + 0.4 * n1(clock, 5), 17.0 + 0.5 * Math.sin(clock * 9), 7.0 + 0.5 * Math.sin(clock * 6.3), H.at); H.shape = 'open'; H.el[0] = -5; H.el[1] = -5; H.el[2] = 2; handTurn(_c.set(-0.35 * c, 1, 0.35 * s), _d.set(s, 0.1, c), H.q); return k; };
  C.reach = (dt) => {
    const u = C.u, S0 = SL[0], S = S1, t0 = ttiAt(S0, u), t1 = ttiAt(S, u); if (t0 > STIR || u < -0.25) { stirring(C.H.at, C.H.q); C.H.shape = 'grip'; for (let c = 0; c < 3; c++) C.H.el[c] = C.H.el0[c]; C.H.fresh = true; return 1; }
    if (t0 > T_BACK) return throwing(C, S0, t0, dt, stirring); if (S.kind === 'grab') return throwing(C, S, t1, dt, null); if (S.kind === 'bump') return shoving(S, t1);
    return S.kind === 'smash' || S.kind === 'throw' ? pointing(bump(t1, 0.35, REL + 0.72, 0.2, 0.22)) : warding(bump(t1, REL + 0.08, REL + 1.25, 0.12, 0.3));
  };
  /** what he does, and when */
  const chefParts = () => {
    const m = C.mover(), S = S1, M2 = ttiAt(S, 0), g = (name, at, o = {}) => m.play(name, { mask: 'upper', key: 'g', at, fade: 0.2, ...o }), own = S.kind === 'grab' || S.kind === 'bump' || S.kind === 'crash';
    const rage = [['argue_a2', 2.02], ['argue_b1', 5.62], ['argue_b1', 11.95]][Math.floor(RUN.seed * 3) % 3], mad = own ? M2 - 0.34 : M2 - 0.05, P = [
      [0.02, () => { m.lookAt(rat, 0.85); feel(C, 'curious', 0.1); }], [Us - 0.09, () => { m.lookAt(null); feel(C, 'calm', 0.08); }],
      [Us, () => { m.handTo('L', null, { rate: 13 }); m.shape('L', null); m.lookAt(rat, 1, { body: 0.5 }); m.play('startle_back_b', { fade: 0.1 }); feel(C, 'surprise', 0.05); }], [0.58, () => feel(C, 'scream', 0.06)],
      [Us + 0.58, () => m.play('back_off', { fade: 0.24, at: 'match' })], [1.04, () => feel(C, { fear: 0.9, talk: 0.7 }, 0.2)],
      // hands up, palms out: whoa, whoa
      [Us + 0.74, () => g('argue_b2', 0.42, { mask: MASK_L, key: 'l' })], 
      [mad, () => { m.hush('l', 0.22); m.hush('r', 0.22); g(rage[0], rage[1], { fade: 0.2 }); feel(C, { rage: 0.95 }, 0.12); }], [Math.min(mad + 0.85, U_END - 1.0), () => { m.hush('g', 0.3); g('argue_a1', 10.05, { key: 'l', fade: 0.25 }); }],
      [U_END - 0.98, () => { for (const k of ['g', 'l', 'r']) m.hush(k, 0.2); rim(); slam = m.hit('slam_a', { target: RIM, time: U_END + 0.06 - C.u, side: 'R', aim: false, step: 0, fade: 0.22, look: false }); feel(C, { rage: 1, scream: 0.2 }, 0.15); }],
      // gone: his hands fly to his head
      [U_END + 0.4, () => { m.lookAt(rat, 1, { body: 0.4 }); g('argue_b1', 0.42, { fade: 0.2 }); feel(C, { surprise: 1, scream: 0.7 }, 0.1); }], [U_END + 1.35, () => { m.hush('g', 0.3); feel(C, 'rage', 0.2); }],
    ];
    if (S.kind === 'grab') P.push([M2 - T_REACH - 0.12, () => { m.hush('r', 0.22); m.lookAt(S.rest, 0.9, { body: 0.6 }); g('argue_b2', 0.52, { mask: MASK_L, key: 'l', speed: 0.3 }); }], [M2 - T_LIFT, () => { m.lookAt(rat, 1, { body: 0.5 }); feel(C, { rage: 0.7, fear: 0.3 }, 0.15); }], [M2 - T_COCK - 0.02, () => m.lean(0, 0.7)], [M2 - T_FOLLOW, () => m.lean(0, 0)]);
    else if (S.kind === 'bump') P.push([M2 - REL - 0.62, () => { m.hush('r', 0.2); m.lookAt(S.rest, 0.8, { body: 0.5 }); g('argue_b2', 0.52, { mask: MASK_L, key: 'l', speed: 0.3 }); }], [M2 - REL - 0.2, () => m.lean(-0.7, 0.3)], [M2 - REL + 0.08, () => { m.lookAt(rat, 1, { body: 0.5 }); feel(C, { rage: 0.7, fear: 0.3 }, 0.12); }], [M2 - REL + 0.3, () => m.lean(0, 0)]);
    else if (S.kind === 'crash') P.push([M2 - REL - 0.06, () => { m.flinch(BEHIND, 0.9); feel(C, 'surprise', 0.05); m.hush('l', 0.12); m.hush('r', 0.12); g('argue_b1', 5.66, { fade: 0.12 }); }], [M2 - REL + 0.1, () => m.lookAt(BEHIND, 1, { body: 0.8 })], [M2 - REL + 0.5, () => { m.lookAt(rat, 1, { body: 0.5 }); }]);
    else P.push([M2 - REL - 0.78, () => { m.hush('r', 0.2); feel(C, { rage: 0.55, talk: 1 }, 0.15); g('argue_b2', 0.52, { mask: MASK_L, key: 'l', speed: 0.4 }); }], [M2 - 0.4, () => m.hush('l', 0.3)]);
    C.list = P.sort((a, b) => a[0] - b[0]);
  };
  const rim = () => { const c = bowl.position, r = C.led; _dh.set(r.x - c.x, 0, r.z - c.z).normalize(); RIM.set(c.x + _dh.x * 3 - Math.cos(r.yaw) * 2.6, T + 2.9, c.z + _dh.z * 3 + Math.sin(r.yaw) * 2.6); };
  const chefStep = (u, dt) => { C.u = u; track(u, C.led); BEHIND.set(C.led.x + 6, 19, ZC + 1); C.parts(u); if (slam && !slam.hit) { rim(); slam.time = Math.max(0.001, U_END + 0.06 - u); } C.m.update(dt); };
  const onPot = (rate) => { const m = C.m; m.handTo('L', POTL, { rate: rate || 9, q: potQ, elbow: [5, -8, 1.5] }); m.shape('L', 'grip'); if (!rate) m.goal[0].w = m.goal[0].want = 1; };
  const chefPlay = (u, dt) => {
    const m = C.mover(), work = u < -0.25, was = C.work; S1 = second(); Us = ttiAt(SL[0], 0) - STIR;
    if (work) {
      // at his pot. (Coming back to it is a cut: nobody sees him there while the film begins again)
      if (!was || C.u < -90) { C.clear(); slam = null; m.ledBy(null); m.place(XC, ZC, -PI, 0); m.play('stir_a', { fade: 0 }); C.work = true; C.next = 2; onPot(0); }
      C.u = u; C.next -= dt; if (C.next < 0) { C.next = 5 + 4 * Math.abs(noise1(clock)); m.handTo('L', null, { rate: 5 }); m.shape('L', null); m.play('argue_b2', { mask: MASK_L, key: 'l', at: 3.0, fade: 0.3, out: 0.4 }); feel(C, { talk: 1, anger: 0.4 }, 0.2); C.bark = 1.0; } if (C.bark > 0 && (C.bark -= dt) <= 0) { m.hush('l', 0.4); feel(C, 'calm', 0.4); onPot(5); }
      const p = game.app.camera.position; m.distance(Math.hypot(p.x - XC, p.z - ZC)); m.update(dt); return;
    }
    m.crowd = false; const jump = !was && (u < C.u - 0.02 || u > C.u + 0.5);
    if (was || jump) {
      if (jump) { C.clear(); m.place(XC, ZC, -PI, 0); m.play('stir_a', { fade: 0 }); onPot(0); } C.work = false; slam = null; C.i = 0; m.hush('l', 0.2); chefParts(); track(-0.25, C.led); m.ledBy(C.led); if (jump || u > 0.1) { for (let t = -0.25; t < u - 0.05; t += 0.1) chefStep(t, 0.1); }
    }
    chefStep(u, dt);
  };

  // ================================================================================================ across the table
  /** she: at the table's edge with a tomato in her hand, sorting them ... sees it coming, starts - and throws */
  const W = man(cT, 21, 'idle_lady', 1); W.H.el0 = [3, -9, 1]; const CHEEK = V(), CHQ = Q(); const mine = (at, q) => { W.m.toWorld(1.9, 14.6 + 0.25 * Math.sin(clock * 2.3), 4.9, at); return handTurn(_c.set(Math.sin(W.m.yaw), 0.1, Math.cos(W.m.yaw)), _d.set(-0.4, 1, 0), q); };
  W.reach = (dt) => { const t = W.tti; if (t > STIR) { mine(W.H.at, W.H.q); W.H.shape = 'cup'; for (let c = 0; c < 3; c++) W.H.el[c] = W.H.el0[c]; W.H.fresh = true; return 1; } return throwing(W, W.S, t, dt, mine); };
  /** he: rolling out dough with the pin ... sees it, and up goes the pin over his head, and down on the line it runs along */
  const B = man(cS, 34, 'idle_a', 1), HIT = V(), PIN = { k: 0, p: V(), q: Q(), hl: V(), hr: V(), hq: Q() }, GRIP = 2.08 * pinM.scale.x, END = 4.74 * pinM.scale.x, SLANT = -0.145, X1 = V(1, 0, 0); let blow = null;
  const actParts = {
    throw: (S, m) => [[-2.0, () => { m.lookAt(rat, 1, { body: 0.4 }); m.flinch(rat, 1); m.turnTo(0.22, { speed: 4 }); m.lean(0, -0.7); m.handTo('R', CHEEK, { rate: 9, q: CHQ, elbow: [-3, -6, 2.5] }); m.shape('R', 'open'); feel(W, 'surprise', 0.06); }], [-1.78, () => feel(W, { scream: 0.95 }, 0.08)],
      [-1.34, () => { m.turnTo(-0.72, { speed: 3.4 }); m.lean(0.2, 0.9); m.handTo('R', null, { rate: 7 }); m.shape('R', null); }], [-0.84, () => { m.lean(0, 0.2); feel(W, { fear: 0.5, disgust: 0.6 }, 0.2); }], [-0.55, () => { m.lean(0, 0); m.play('argue_b1', { mask: 'upper', at: 0.55, key: 'g', fade: 0.25 }); feel(W, { scream: 0.8 }, 0.1); }]],
    smash: (S, m) => [[-2.0, () => { m.lookAt(rat, 1, { body: 0.3 }); m.flinch(rat, 0.55); feel(B, 'surprise', 0.06); }], [-1.55, () => { aimPin(); m.lean(0, 0); blow = m.hit('slam_b', { target: HIT, time: 1.55, quick: 1, look: false, tool: { tip: [Math.cos(SLANT) * 6.6 / m.handS, -1.46 + Math.sin(SLANT) * 6.6 / m.handS, 0.675] }, side: 'L', step: 1.6, fade: 0.2, dip: 0.05 }); m.bothHands('L', [2.5, -1.5, 0.6], { rate: 7 }); feel(B, { rage: 1 }, 0.2); }], [0.4, () => { blow = null; m.bothHands(null); m.play('idle_hips', { fade: 0.5 }); feel(B, { anger: 1 }, 0.3); }]],
  };
  const aimPin = () => { if (SM.locked) HIT.copy(SM.target); else { const f = PT.at(SM.sHit, _f), l = SM.pickLanes(game.player.lane)[0] * L.lane; HIT.set(f.x + f.rx * l, f.y, f.z + f.rz * l); } HIT.y = T + 0.5 * pinM.scale.x; };
  /** the pin: under his two palms on the table, or by its handle in his fist */
  const pinTo = (tti) => {
    const roll = 1.5 * Math.sin(clock * 3.1), m = B.m, k = smooth((1.62 - tti) / 0.24); PIN.p.set(CO.sx, T + 0.5 * pinM.scale.x, NZ + 6.3 + roll); PIN.q.setFromAxisAngle(X1, roll / 0.8);
    if (k < 1) { for (const [p, s] of [[PIN.hl, 1], [PIN.hr, -1]]) p.set(CO.sx + s * GRIP, T + 1.55, PIN.p.z); handTurn(_c.set(0, -0.12, 1), _d.set(0, -1, 0), PIN.hq); }
    m.handTo('R', k < 0.02 && tti > 1.62 ? PIN.hr : null, { rate: 9, q: PIN.hq });
    if (k > 0) { const a = B.h.j.arms[0].hand; a.updateWorldMatrix(true, false); _q.setFromAxisAngle(_c.set(0, 0, 1), SLANT); _b.set(GRIP, 0, 0).applyQuaternion(_q); const s = 1 / m.handS; _b.set(_b.x * s, -1.46 + _b.y * s, 0.675).applyMatrix4(a.matrixWorld); PIN.p.lerp(_b, k); PIN.q.slerp(a.getWorldQuaternion(_z4).multiply(_q), k); }
    pinM.position.copy(PIN.p); pinM.quaternion.copy(PIN.q);
  };
  const _z4 = Q(), FACE = V(); B.reach = () => { if (B.tti <= 1.62) return 0; B.H.at.copy(PIN.hl); B.H.q.copy(PIN.hq); B.H.shape = 'grip'; B.H.el[0] = 5; B.H.el[1] = -6; B.H.el[2] = -2; return 1; };
  /** one of the two, tti seconds before the rat is at his mark (work: it is not even on the table yet) */
  const actStep = (P, tti, dt) => { P.tti = tti; P.parts(-tti); if (P === W && tti < 2.05 && tti > 1.2) { const m = W.m, h4 = m.P, y = m.yaw; m.toWorld(h4[12] - 2.3, h4[13] + 0.9, h4[14] + 2.5, CHEEK); handTurn(_c.set(-0.1 * Math.cos(y), 1, 0.1 * Math.sin(y)), _d.set(Math.cos(y) * 0.9 - Math.sin(y) * 0.45, 0, -Math.sin(y) * 0.9 - Math.cos(y) * 0.45), CHQ); } if (P === B) { if (blow && !blow.hit) { aimPin(); blow.time = Math.max(0.001, tti); } if (tti > 1.62) P.m.lean(0, 0.25 + 0.3 * Math.sin(clock * 3.1)); pinTo(tti); } P.m.update(dt); };
  const act = (P, S, x, dt, work) => {
    const m = P.mover(), tti = work ? 9 : S.tti, jump = P.key !== x || (P.tti < 8 && tti > P.tti + 0.02) || tti < (P.tti < 8 ? P.tti - 0.5 : 2.05); P.S = S;      // (still at work as the rat lands: no cut)
    if (work ? P.key !== x || P.tti < 8 : jump) { P.key = x; P.clear(); if (P === B) blow = null; m.place(x, NZ, 0, 0); m.play(P === W ? 'idle_lady' : 'idle_a', { fade: 0 }); m.lookAt(P === W ? null : PIN.p, 0.8); P.list = actParts[S.kind](S, m); P.tti = 9; if (!work) for (let t = Math.min(3, tti + 6); t > tti + 0.05; t -= 0.1) actStep(P, t, 0.1); }
    const c = game.app.camera.position; m.distance(Math.hypot(c.x - x, c.z - NZ)); actStep(P, tti, dt);
  };

  // ================================================================================================ the cook with the pot
  const G = man(ck, 12, 'idle_a', -1), pl = V(), pr = V(), plq = Q(), prq = Q(); G.reach = null; G.jolt = 0; potM.scale.setScalar(1.2); if (potM.parent !== game.scene) game.scene.add(potM);
  const potStep = (tti, dt) => {
    const hit = clamp((REL + 0.04 - tti) / 0.4), e = ease.outCubic(hit), m = G.m; G.tti = tti; G.led.x = CK.cx + 9.5 * clamp(tti - REL - 0.04, 0, 6) + 2.8 * e; G.led.z = EDGE + 3.0 + 0.5 * e; G.led.yaw = -PI / 2 + 0.25 * e; G.parts(-tti);
    G.jolt = Math.sin(PI * hit); FACE.set(h.root.position.x, 24, h.root.position.z); m.update(dt);
  };
  /** the pot before his belly, a hand on each side of it: it goes where his chest turns */
  G.before = () => {
    const m = G.m, p = m.P; m.shoulder('L', _a); m.shoulder('R', _b); const y = m.yaw + 0.7 * wrap(Math.atan2(_a.z - _b.z, _b.x - _a.x) + PI - m.yaw), c = Math.cos(y), n = Math.sin(y); m.toWorld(p[0], p[1] + 0.1, p[2], potM.position); potM.position.x += n * 4.7; potM.position.z += c * 4.7;
    potM.rotation.set(0.05 * Math.sin(clock * 5.2) + 0.14 * G.jolt, y, 0.04 * Math.sin(clock * 4.1)); potM.updateMatrixWorld(true); pl.set(2.45, 1.55, 0.3).applyMatrix4(potM.matrixWorld); pr.set(-2.45, 1.55, 0.3).applyMatrix4(potM.matrixWorld); _c.set(n, -0.45, c); handTurn(_c, _d.set(-c, -0.1, n), plq); handTurn(_c, _d.set(c, -0.1, -n), prq);
  };
  const potCook = (S, dt, u) => {
    const m = G.mover(), tti = S.tti, r = ck.root, hz = S.hz; r.visible = u > -0.9 && rat.x < CK.cx - 1.5; potM.visible = r.visible;
    if (!r.visible) { if (!hz.locked) hz.mesh.visible = false; G.tti = -9; return; }
    if (G.key !== CK.cx || tti > G.tti + 0.02 || tti < G.tti - 0.5) {
      G.key = CK.cx; G.clear(); G.tti = tti; m.place(CK.cx + 9.5 * clamp(tti - REL, 0, 6), EDGE + 3, -PI / 2, 0); m.play('carry_pot', { fade: 0 }); m.ledBy(G.led); m.handTo('L', pl, { rate: 60, q: plq, elbow: [3.5, -7, 0.5] }); m.handTo('R', pr, { rate: 60, q: prq, elbow: [-3.5, -7, 0.5] }); m.shape('L', 'cup'); m.shape('R', 'cup'); m.lookAt(potM.position, 0.75, { body: 0.1 });
      G.list = [[-REL - 0.36, () => { m.lookAt(FACE, 0.8, { body: 0.2 }); feel(G, 'surprise', 0.06); }], [-REL - 0.05, () => { m.play('idle_a', { fade: 0.25 }); m.flinch(h.root.position, 1); feel(G, { fear: 0.6, scream: 0.6 }, 0.06); }], [-REL + 0.5, () => { m.lookAt(rat, 0.9, { body: 0.25 }); feel(G, { fear: 0.8, talk: 0.5 }, 0.3); }]]; if (tti < REL + 0.4) for (let t = REL + 0.8; t > tti + 0.05; t -= 0.1) potStep(t, 0.1);
    }
    const c = game.app.camera.position; m.distance(Math.hypot(r.position.x - c.x, r.position.z - c.z)); potStep(tti, dt); if (!hz.locked) { hz.mesh.visible = true; hz.mesh.position.set(potM.position.x, potM.position.y + 3.25, potM.position.z); hz.mesh.rotation.set(0, 0, 0); }
  };

  // ================================================================================================ once a frame
  const E = new THREE.Euler();
  return {
    C, W, B, G,
    /** the chef and what is, or will be, in his hands. t: the film's clock */
    chef(g, dt, t, u) {
      clock = t; chefPlay(u, dt);
      for (const S of SL) {
        const hz = S.hz, m = hz.mesh; if (hz.locked || hz.off || S.kind === 'throw' || S.kind === 'smash' || S.kind === 'crash') continue; m.visible = true; const held = S.kind === 'fright' ? S.tti > REL : S.kind === 'grab' && S.tti <= T_GRIP;
        if (held) { const k = S.kind === 'fright' ? smooth((STIR - S.tti) / (STIR - T_COCK)) : 1; carry(m, h, S.side, hz.item, 1 - k, k < 1 ? lerp(DOWN[hz.item], K.FIST[hz.item].at, k) : undefined); if (S.kind === 'grab' && S.tti > T_LIFT - 0.1) { const k = 1 - smooth((T_LIFT - S.tti) / 0.1); m.position.lerp(S.rest, k); m.quaternion.slerp(_q.setFromEuler(E.set(0, S.restYaw, 0)), k); } }      // (the fingers close on it where it lies: it comes up INTO the palm over the first frames of the lift)
        else { m.position.copy(S.rest); m.rotation.set(0, S.restYaw, 0); }
      }
    },
    /** whoever has the second thing in this run. work: the rat is not on the table yet */
    others(S, dt, u, work) {
      if (S.kind === 'throw') { const r = cT.root; r.visible = work || S.tti > -0.9; if (!r.visible) { if (!S.hz.locked) S.hz.mesh.visible = false; return; } act(W, S, CO.tx, dt, work); if (!S.hz.locked && !S.hz.off) { S.hz.mesh.visible = true; carry(S.hz.mesh, cT, S.side, S.hz.item); } }
      else if (S.kind === 'smash') { const r = cS.root; r.visible = work || S.tti > -0.9; pinM.visible = r.visible; if (r.visible) act(B, S, CO.sx, dt, work); }
      else if (S.kind === 'crash') potCook(S, dt, u);
    },
    /** how far he is out from the table's edge (the lens leans a little further to him then) */
    aisle: () => (C.work ? 0 : C.led.z - ZC) - 0.8,
    reset() { for (const P of [C, W, B, G]) { P.u = -99; P.tti = -99; P.key = null; P.work = false; } slam = blow = null; },
  };
}
/** an arm that gestures takes the shoulders with it a little, so that it does not hang on a body that knows nothing of it. (bones: hips, spine, chest, neck, head, then collar, shoulder, elbow, hand: left, right) */
const mask = (left) => { const w = new Float32Array(19); w[1] = 0.25; w[2] = 0.4; for (let b = 0; b < 4; b++) w[(left ? 5 : 9) + b] = 1; return w; }, MASK_L = mask(true), MASK_R = mask(false);
