// THE TWO MEN OF THE STOREROOM, with the bodies of real people (recorded movements: world/motion.js).
// When a blow comes, where it lands and what it hits is the scene's own business (game/storeroom.js: SR, its four hazards, the contact). This is how two men do it:
//   the row        one burnt pan, two loud men, face to face - recorded as the quarrel it is
//   the notice     one of them sees it and jumps out of his skin, the other a moment later; then they stare, and then they are angry
//   the pan        the cook: with everything he has, down on it - it bounces out of his hand, he goes after it with both hands - too late
//   the pin        the other one: staggers back from it into the onions, the pin up over his head in both fists, and down
//   the low swing  he has run ahead of it: round comes the pin, a hand above the floor
//   the dive       the cook has run ahead, to cut off its way: he spreads himself like a goalkeeper and throws himself at it, one arm flat across the floor - and the other one goes over him
// Everything hangs on the scene's own clock (tau: seconds of the rat's run since they saw him). A jump in it - a scene begun again - and they are taken through their parts up to now.
import * as THREE from 'three';
import { Actor, HOLD } from './actor.js';
import { KINDS } from '../game/debris.js';
import { clamp, lerp, smooth } from '../engine/util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, H2 = Math.PI / 2, _a = V(), _b = V(), _q = new THREE.Quaternion(), _s = V();
const RAGE = { rage: 0.9 }, SHOUT = { rage: 0.45, talk: 1 }, SULK = { anger: 0.8 }, OH = { surprise: 1 }, CRY = { scream: 0.95 };
/** a hand flat on the floor: the fingers that way (x, z), the palm down */
const _mx = new THREE.Matrix4(), _ax = V(), _ay = V(), _az = V(0, -1, 0), flat = (q, x, z) => { const l = Math.hypot(x, z) || 1; x /= l; z /= l; return q.setFromRotationMatrix(_mx.makeBasis(_ax.set(-z, 0, x), _ay.set(-x, 0, -z), _az)); };
/** the quarrel (two recordings of the same two people, one after the other): seconds of it, and where in it they are when one of them sees the rat */
const Q = { len: 12.6, len2: 11.6, see: 10.4 };

export function storeMen(game, K) {
  const { SR, ST, path, pan, pin, target, B1, B2, lift, sAt } = K, rat = game.mouse.root.position, D = game.debris, fx = game.fx, au = () => game.audio;
  const A = new Actor(game, K.ca, { voice: 'handB', seed: 21, power: 1.1 }), B = new Actor(game, K.hb, { voice: 'handA', seed: 34, power: 1.2 }), men = [A, B];
  const W = (lat, z, o = V()) => o.set(ST.cx - lat, 0, z), Z = (t) => SR.N0 + 17 * t;
  // ---- what they have in their hands: the burnt pan by its handle, the pin by one of its ends (the barrel on the thumb's side, as one holds a club)
  const kp = pan.scale.x, kn = pin.scale.x, ph = HOLD.pan(3.0 * kp, 1.05 * kp, 0.1), PANH = { pos: ph.pos, rot: [0, PI, 0.1] }, PINH = { pos: [-2.08 * kn, -1.6, 0.5], rot: [0, 0, 0] };
  KINDS.storepan ||= { build: K.panBuild, round: 'disc', r: 1.5 * kp, h: 1.3 * kp, e: 0.34, mu: 0.35, m: 2, snd: 'clang' };
  KINDS.storepin ||= { build: K.pinBuild, round: 'disc', r: 0.5 * kn, h: 3.4 * kn, e: 0.3, mu: 0.3, m: 1.4, snd: 'clatter' };
  D?.warm?.(['storepan', 'storepin']);
  A.m.sink = B.m.sink = 0.35;
  const armed = () => { A.hold('R', pan, PANH); B.hold('R', pin, PINH); };
  const S = { on: false, tau: 0, turn: -1, ia: 0, ib: 0, a: [], b: [], mute: false, plan: null, ba: null, bd: null, b1: null, b3: null, far: false }, T = { a: V(), d: V(), b: V(), c: V(), h: V(), hq: new THREE.Quaternion(), r: V(), rq: flat(new THREE.Quaternion(), 0, -1) };
  const mood = (m, what, t = 0.14) => m.h.feel?.(what, 1, t), to = (m, p) => Math.atan2(p.x - m.pos.x, p.z - m.pos.z), loud = () => !S.mute && game.state === 'play';

  /** off he goes through these places (lat, z), to be at the last one at the moment t - facing that way, or running on (face: null) */
  const go = (m, pts, t, face = null) => m.m.walkAlong(pts.map(([lat, z]) => [ST.cx - lat, z]), { style: 'run_a', time: Math.max(0.3, t - S.tau), max: 50, stop: face !== null, round: 8, face, fade: 0.2 });
  /** a movement he is in the middle of, brought to exactly this place and heading by the time its mark falls (he is in the air, or between two steps: nobody sees it) */
  const RA = new Float64Array(3), RB = new Float64Array(3), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const steer = (m, t, left, x, z, yaw, dt) => {
    const c = t.clip, k = m.fit[c.rig].k * m.s * t.travel, w = Math.min(1, 1.6 * dt / Math.max(dt, left)); c.rootAt(t.t, RA); c.rootAt(t.tm, RB); const a = m.yaw - RA[2], dx = (RB[0] - RA[0]) * k, dz = (RB[1] - RA[1]) * k, cy = Math.cos(a), sy = Math.sin(a);
    m.x += (x - m.x - dx * cy - dz * sy) * w; m.z += (z - m.z + dx * sy - dz * cy) * w; m.yaw += wrap(yaw - m.yaw - RB[2] + RA[2]) * w;
  };
  /** the dive: he lands ahead of it, slides on towards it on the polished floor (slid: how far, t seconds before it is there) ... */
  const DV = -11.4, DY = -2.82, SLIDE = 6, SHZ = 1.6, slid = (t) => SLIDE * (1 - Math.pow(clamp((t + 0.16) / 0.62), 2));
  /** ... one arm out flat on the floor across all three lanes, and round with it, a hand above the tiles, when it is there */
  const sweep = (tau) => {
    const t = SR.T[3] - tau, sh = SHZ + SLIDE - slid(t), k = smooth((0.17 - t) / 0.3), a = smooth((1.25 - t) / 0.6);
    W(lerp(-5, lerp(1.4, 3.2, Math.sin(Math.min(1, k * 1.1) * H2)) - 1.2 * smooth((k - 0.6) / 0.4), a), SR.B[3] + sh + lerp(5.2, -5.4, k) + 4 * (1 - a), T.h); T.h.y = lerp(9, 0.95, smooth((1.0 - t) / 0.5));
    flat(T.hq, T.h.x - (ST.cx - DV - 6), T.h.z - (SR.B[3] + sh)); return T.h;
  };
  // (where they come down. The pan: on the middle of its lane; once he has left that lane, a little to the side away from him - it never reaches over into the lane he fled to.
  // The pin: a little on its man's own side of the middle)
  const aimA = () => { target(B2, 0, T.a); T.a.x -= 0.74 * Math.max(-1, Math.min(1, (rat.x - T.a.x) / 2.2)); T.a.y = 0.8; }, aimB = () => { target(B1, 1, T.b); T.b.x -= 0.55; T.b.y = 0.85; };
  // ---------------------------------------------------------------------------------------------------------------- their parts: [[tau, what he does then], ...]
  const parts = () => {
    const [tA, tB, tC, tD] = SR.T, [rc, rh] = SR.rt, back = Math.max(rh + 0.46, tB - 2.3), L = Math.max(0.5, tB - 1.14 - back);
    S.a = [
      [rc, () => { mood(A, OH, 0.05); A.look(rat); A.play('startle_back_a', { fade: 0.12, travel: 0.34 }); }],
      [rc + 0.1, () => A.m.turnTo(to(A, rat), { speed: 7 })],
      [rc + 0.72, () => { mood(A, RAGE, 0.3); A.m.turnTo(to(A, rat), { speed: 5 }); }],
      [tA - 1.12, () => { aimA(); S.ba = A.m.hit('smash_a', { target: T.a, time: 1.12, tool: { tip: A.tip('R', [0, 0.4, 0]) }, side: 'R', step: 12, fade: 0.24, dip: 1.15 }); }],
      [tA + 0.1, () => { if (!S.mute) { const f = path.at(sAt(Z(tA)), {}); A.letGo('R', 'storepan', { v: V(f.rx * -13 + f.fx * 5, 17, f.rz * -13 + f.fz * 5), scale: 1 }); } else A.empty('R'); }],
      [tA + 0.34, () => { S.ba = null; mood(A, CRY, 0.1); A.play('grab_floor_a', { at: 0.12, fade: 0.2, travel: 0.6 }); }],
      // (past it, wide on its left, to cut off its way: there he turns round and spreads himself like a goalkeeper)
      [tA + 0.68, () => { mood(A, RAGE, 0.2); go(A, [[-13.5, Z(tA) + 18], [-13, Z(tD) - 8], [DV, Z(tD) + 26.3]], tD - 1.85, PI); }],
      [tD - 1.5, () => { S.bd = A.m.play('dive', { marker: 'grab', by: 1.0, travel: 0.42, fade: 0.2, hold: true }); A.m.shape('L', 'open'); A.m.handTo('L', sweep(tD - 1.5), { rate: 3.2, elbow: [3.6, -4.2, 1.2], q: T.hq }); mood(A, { scream: 0.6, rage: 0.4 }, 0.15); }],
      [tD - 0.56, () => { S.lean = 1; A.m.shape('R', 'flat'); A.m.handTo('R', T.r, { rate: 7, q: T.rq }); }],
      [tD - 0.46, () => { S.slide = 1; if (loud()) { au()?.sfx('thud', 1.1); fx.dust(A.pos.x, 0, A.pos.z - 6, 8, 5, 0.5); game.director.shake(0.12); } }],
    ];
    S.b = [
      [rh, () => { mood(B, OH, 0.05); B.look(rat); B.play('startle_back_b', { fade: 0.12, travel: 0.16 }); }],
      [rh + 0.1, () => B.m.turnTo(to(B, rat), { speed: 7 })],
      // (backwards, away from it - into the onions)
      [back, () => { mood(B, { fear: 0.7 }, 0.2); B.play('startle_back_c', { fade: 0.22, speed: clamp(1.2 / L, 0.9, 1.6), travel: 0.74 }); }],
      [tB - 1.14, () => { mood(B, RAGE, 0.2); aimB(); S.b1 = B.m.hit('smash_a', { target: T.b, time: 1.14, tool: { tip: B.tip('R', [-1.2, 0, 0]) }, side: 'R', step: 14, fade: 0.26, dip: 0.95 }); B.m.bothHands('R', [-2.7, -1.5, 0.6], { rate: 6 }); }],
      [tB + 0.24, () => { S.b1 = null; B.m.bothHands(null); go(B, [[13.5, Z(tB) + 14], [10.6, Z(tC) - 14], [10.4, Z(tC) - 5], [10.4, Z(tC) + 12]], tC - 0.95); B.m.way.len -= 17; }],
      [tC - 0.95, () => { W(-3.7, Z(tC) + 0.3, T.c); S.b3 = B.m.hit('pin_low', { target: T.c, time: 0.99, tool: { tip: B.tip('R', [-2.4, 0, 0]) }, side: 'R', step: 8, fade: 0.24, dip: 0.06 }); }],
      [tC + 0.75, () => { S.b3 = null; S.runB = 2; }],
      // (over the other one, who lies across the floor in front of him: off his feet, and the pin goes on without him)
      [tD + 0.32, () => { S.runB = 0; mood(B, CRY, 0.05); B.play('dive', { at: 0.24, fade: 0.16, travel: 0.72 }); if (!S.mute) B.letGo('R', 'storepin', { v: V(Math.sin(B.m.yaw) * 20 - 5, 15, Math.cos(B.m.yaw) * 20), scale: 1 }); else B.empty('R'); }],
      [tD + 1.0, () => { if (loud()) { au()?.sfx('thud', 1.1); fx.dust(B.pos.x, 0, B.pos.z + 6, 9, 6, 0.5); game.director.shake(0.15); } }],
    ];
    S.ia = S.ib = 0; S.ba = S.bd = S.b1 = S.b3 = null; S.runB = 0; S.slide = S.lean = 0; S.back = back; S.L = L; A.m.handTo('L', null); A.m.handTo('R', null);
  };
  /** face to face in the middle of the room, in the middle of it (p: how far they are in their quarrel) */
  const quarrel = (p) => {
    const a = W(...SR.cA.home, _a), b = W(...SR.hB.home, _b), ya = Math.atan2(b.x - a.x, b.z - a.z), second = p >= Q.len, at = second ? p - Q.len : p, on = second ? ['1', '2', '1', '2'] : ['2', '1', '2', '1'], n = second ? '2' : '1';
    A.enter(a.x, a.z, ya, 'argue_b' + n, { at, then: on.map((k) => 'argue_b' + k) }); B.enter(b.x, b.z, ya + PI, 'argue_a' + n, { at, then: on.map((k) => 'argue_a' + k) }); armed(); S.turn = -1;
    for (const m of men) { if (m.h.moods) m.h.moods.length = 0; m.m.lookAt(null); m.m.bothHands(null); } A.look(B.h.headAt ? _head(B, 0) : B.pos); B.look(_head(A, 1));
  };
  const HP = [V(), V()], _head = (m, i) => m.m.headPos(HP[i]);
  /** whose turn it is: his mouth and his face */
  const turns = (RW) => { if (RW.n === S.turn || !RW.said) return; S.turn = RW.n; const [who, other] = RW.A ? [B, A] : [A, B]; mood(who, SHOUT, 0.1); mood(other, SULK, 0.25); };

  /** one step of theirs. tau: seconds since they saw him; s: where the rat is on his way */
  const step = (tau, s, dt) => {
    S.tau = tau; while (S.ia < S.a.length && S.a[S.ia][0] <= tau) S.a[S.ia++][1](); while (S.ib < S.b.length && S.b[S.ib][0] <= tau) S.b[S.ib++][1]();
    const [tA, tB, tC, tD] = SR.T;
    if (S.ba && !S.ba.hit) { aimA(); S.ba.time = Math.max(0.001, tA - tau); }
    if (S.b1 && !S.b1.hit) { aimB(); S.b1.time = Math.max(0.001, tB - tau); }
    if (S.b3 && !S.b3.hit) {
      T.c.y = 0.95 + 1.7 * smooth(lift.k); S.b3.time = Math.max(0.001, tC + 0.03 - tau);
      const left = tC - 0.3 - tau, x = ST.cx - 11.2 - B.m.x, z = Z(tC) + 1.5 - B.m.z, l = Math.hypot(x, z), v = Math.min(l * 3, 16) * smooth(left / 0.2) * dt; if (l > 0.1) { B.m.x += x / l * v; B.m.z += z / l * v; }      // (his last two steps take him to where he can reach it)
    }
    if (S.b3 && S.b3.hit) B.m.x += (ST.cx - 14.5 - B.m.x) * (1 - Math.exp(-3.2 * dt)) * smooth((tau - tC - 0.06) / 0.2);      // (the swing carries him round and back, out of its way)
    if (S.bd) { sweep(tau); if (!S.bd.met) { const left = Math.max(0.001, tD - 0.5 - tau); S.bd.by = left; steer(A.m, S.bd, left, ST.cx - DV, Z(tD) + 17.3, DY, dt); } if (S.slide) A.m.z -= slid(tD - tau) - slid(tD - tau + dt); if (S.lean) T.r.set(A.m.x - 1.8, 0.85, A.m.z - 12.6); }
    // (the other one at the end: after it, behind the lens while the cook dives - then past it, on its right, straight into his legs)
    if (S.runB === 2) B.pursue(path, s, lerp(17.5, 1, smooth((tau - tD + 0.3) / 0.6)), dt, { lat: 9.4, base: 17, style: 'run_a', max: 40, rest: 0 });
    A.update(dt); B.update(dt);
  };
  /** once a frame (or in smaller steps while a blow falls). far: only seen from the kitchen, down the corridor */
  const play = (g, tau, s, dt, gt, RW, far) => {
    const jump = !S.on || S.plan !== SR.T || far !== S.far || (!far && (tau < S.tau - 0.02 || tau > S.tau + 0.5));
    if (jump) {
      const was = S.on && far !== S.far && S.plan === SR.T; S.on = true; S.plan = SR.T; S.far = far; parts();
      const first = Math.min(...SR.rt), p = far ? gt % (Q.len + Q.len2) : (Q.see + Math.min(tau, first) + 4 * (Q.len + Q.len2)) % (Q.len + Q.len2);
      if (was && tau < first) { const second = p >= Q.len, n = second ? '2' : '1', at = second ? p - Q.len : p; A.play('argue_b' + n, { at, fade: 0.7, then: ['argue_b1', 'argue_b2'] }); B.play('argue_a' + n, { at, fade: 0.7, then: ['argue_a1', 'argue_a2'] }); } else quarrel(p);
      if (!far && tau > first) { S.mute = true; for (let t = first; t < tau; t += 0.1) step(t, s - (tau - t) * 17, 0.1); S.mute = false; }
      S.tau = tau;
    }
    if (far) { _head(A, 1); _head(B, 0); A.update(dt); B.update(dt); return; }
    if (tau < Math.min(...SR.rt)) { turns(RW); _head(A, 1); _head(B, 0); }
    step(tau, s, dt);
  };
  return {
    A, B, S, T, play, on: () => S.on,
    /** where the onions stand: where he backs into them, and when */
    basket(out) { const back = Math.max(SR.rt[1] + 0.46, SR.T[1] - 2.3), L = Math.max(0.5, SR.T[1] - 1.14 - back), sp = clamp(1.2 / L, 0.9, 1.6), t = 0.62; W(SR.hB.home[0] + 5.6, SR.hB.home[1] + 8.2, out); return back + t / sp; },
    leave() { if (!S.on) return; S.on = false; for (const m of men) m.leave(); },
  };
}
