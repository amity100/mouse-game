// HOW HE PLAYS HIS SCENES. States for the film's moments: written like a performance, pose to pose, with the body leading and the face a beat ahead of it.
// The same signature as in acts.js: STATES.name(p, m, t, dt, o). A scene that is over runs on as something he can stay in for as long as the shot lasts.
import { clamp, lerp, smooth, ss, noise1, ease, TAU } from '../../engine/util.js';
import { stand, carry, clutch, trunk, tuck, track, paws, hinds, tall, makePose, mixPose, copyPose } from './pose.js';
import { wear } from './face.js';
import { ACTS, feet, bump, win } from './acts.js';

const TP = makePose(), sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, PI = Math.PI;
/** a paw on a point of his own head (head space: nose at z 0.39, eyes at 0.106, 0.06, 0.16, ears at 0.12, 0.13, -0.02) */
const onFace = (p, l, k, x, y, z) => { if (l) { p.mL = k; p.gLx = x; p.gLy = y; p.gLz = z; } else { p.mR = k; p.gRx = -x; p.gRy = y; p.gRz = z; } };
const sit = (p, k = 1, h = 0.1) => tall(p, k, h);

// ------------------------------------------------------------------------------------------------ keys: [seconds, value, ...]
const FIND_UP = [0, 0, 0.95, 0, 1.25, 1, 2.35, 1, 2.6, 0], FIND_FWD = [0, 0, 0.35, -0.02, 0.95, 0.11, 1.25, 0, 2.3, 0, 2.5, -0.09, 2.64, 0.24, 2.85, 0.2, 3.15, 0], FIND_HEAD = [0, -0.05, 0.12, -0.32, 0.4, -0.05, 0.95, 0.12, 1.3, -0.12, 2.3, -0.05, 2.5, 0.2, 2.64, 0.02, 2.95, 0.12, 3.2, -0.32, 3.6, -0.2];
const GULP_HEAD = [0, 0.05, 0.55, -0.62, 1.05, -0.7, 1.16, -0.42, 1.34, -0.62, 1.9, -0.55, 2.3, -0.1, 2.7, -0.3], GULP_EAR = [0, 0, 0.4, -0.25, 0.9, 0.35, 1.2, 0.75, 1.9, 0.6, 2.4, 0.3];
const WIPE = [0, 0, 0.2, 1, 0.75, 1, 0.95, 0];

export const FILM = {
  // ================================================================================================ the cheese
  /**
   * He finds the cheese (it lies just before his nose): stops, sniffs his way to it, sits up in awe, and bites. o.take: true = the wedge is in his teeth from the bite on (2.62 s).
   * 0 notices - 0.4 sniffs - 1.2 awe - 2.4 winds up - 2.62 bites - 3 holds it high
   */
  find(p, m, t, dt, o) {
    const T = m.time, up = track(FIND_UP, t), fw = track(FIND_FWD, t), sn = win(t, 0.3, 1.2, 0.15), aw = win(t, 1.05, 2.45, 0.2), bite = bump(t, 2.46, 2.72), won = smooth((t - 2.8) / 0.3); if (o.take && m.at(2.62)) { m.cheeseVisible = true; m.sq.kick(-1.2); m.chSp.kick(0.6); }
    stand(p); p.hs = 1; feet(p, m, dt); trunk(p, -0.01 - 0.35 * max(0, -fw), 0.02 - 0.08 * sn, 0.08 + max(0, -fw) * 2.2, -0.03, 0.4); p.hipZ += fw; p.nk = 0.55; p.nz = 0.05 * sn + 0.06 * bite; p.pLz += 0.12 * sn; p.pLp += 0.0; if (up > 0.001) sit(p, up, 0.25);
    p.headP = track(FIND_HEAD, t) + 0.05 * sin(T * 13) * sn; p.headR = 0.16 * sin(T * 2.1) * aw; p.headY = 0.1 * sin(T * 5) * sn; p.nose = sn; p.whis = 0.7 * sn; carry(p);
    if (up > 0.01) { const j = 0.012 * sin(T * 21) * aw; onFace(p, true, up, 0.115, -0.1 + j, 0.12); onFace(p, false, up, 0.115, -0.1 - j, 0.12); p.gripL = p.gripR = 0.3; p.sway = 0.05 * sin(T * 8) * aw; }
    wear(p, 'awe', max(aw, 0.6 * smooth(t / 0.1) * (1 - won))); if (bite > 0) { p.mouth = max(p.mouth, 1.2 * bite); p.eye = lerp(p.eye, 0.5, bite); } if (won > 0) { wear(p, 'cheeky', 0.8 * won); p.mouth = 0; p.nk += 0.25 * won; p.tailUp += 0.35 * won; } p.tailS = 0.5 * sin(T * 9) * aw; p.earB = lerp(-0.3, 0, won); m.brk = 0;
  },
  /** sniffing at something: o.up 0..1 (low on the floor ... high in the air) */
  sniff(p, m, t, dt, o) { const u = o.up ?? 0.3, T = m.time, k = smooth(t / 0.18), q = 0.5 + 0.5 * sin(T * 1.9); stand(p); p.hs = 1; feet(p, m, dt); trunk(p, 0.02, lerp(-0.1, 0.06, u) * k, 0.1, -0.03, 0.3); p.nk = lerp(0.1, 0.85, u); p.nz = 0.05 * k; p.headP = lerp(0.35, -0.5, u) * k + 0.05 * sin(T * 13); p.headY = 0.25 * sin(T * 1.3) * q; p.headR = 0.08 * sin(T * 0.9); carry(p); wear(p, 'calm', 0.6); p.nose = 1; p.whis = 0.7; p.earB = -0.2; p.squint = 0.25; p.tailS = 0.25 * sin(T * 1.7); p.breath = 1.4; },
  /** stretching out for something he should leave alone; k (input) or o.k: 0..1 how far */
  reach(p, m, t, dt, o) {
    const k = o.k ?? m.I.reach, T = m.time, q = 0.5 + 0.5 * sin(T * 2.3); stand(p); p.hs = 1; feet(p, m, dt, true); trunk(p, -0.05 * k, -0.04 * k, -0.08 * k, 0.02, 0); p.hipZ += 0.1 * k; p.nz = 0.07 * k; p.nk = lerp(0.6, 0.15, k); p.headP = 0.08 * k + 0.025 * sin(T * 13); p.headY = 0.08 * sin(T * 2.3) * (1 - k); p.pLz += 0.14 * k; p.pLy += 0.1 * k * (1 - k) * 4 * 0.3; p.pRz += 0.03 * k; p.fLp = 0.35 * k; p.fRp = 0.2 * k;
    carry(p); wear(p, 'awe', 0.55 + 0.35 * k); p.mouth = 0.75 * smooth((k - 0.55) / 0.45); p.nose = 1; p.whis = 0.8; p.tongue = 0.3 * k * q; p.lookY = -0.1; p.tailUp = 0.2; p.tailC = 0.1; p.tailS = 0.4 * sin(T * 5) * k;
  },
  /** he has it: up on his hind legs, the wedge in his teeth, very pleased. o.T seconds until he is up (0.3) */
  grab(p, m, t, dt, o) { const T = m.time, k = ease.outBack ? ease.outBack(clamp(t / (o.T ?? 0.3))) : smooth(t / 0.3); stand(p); p.hs = 1; sit(p, clamp(k, 0, 1.08), 0.3); p.headP = -0.2 * k; p.headR = 0.1 * sin(T * 8) * k; p.sway = 0.08 * sin(T * 8) * k; p.aLp = 0.5; p.aRp = 0.5; p.aLe = 2; p.aRe = 2; carry(p); wear(p, 'cheeky', 0.8); p.lidR = 0; p.mouth = 0; p.eye = 1.15; p.earB = -0.15; p.tailUp = 0.12; p.tailS = 0.5 * sin(T * 8); },
  /** caught red-handed: bolt upright, both paws round the wedge, trembling */
  freeze: Object.assign((p, m, t) => {
    const T = m.time, sh = noise1(T * 31) * 0.012 * smooth(t / 0.3), jolt = Math.exp(-9 * t) * cos(t * 26); stand(p); p.hs = 0.9; tall(p, 1, 0.42 + 0.5 * jolt); p.roll = sh; p.squash = 1.02 + 0.08 * jolt; if (m.cheeseVisible) clutch(p); else { p.aLp = 0.55; p.aRp = 0.55; p.aLe = 2.15; p.aRe = 2.15; p.aLa = -0.12; p.aRa = -0.12; p.gripL = p.gripR = 0.7; }
    p.headP = -0.04; wear(p, 'scared', 0.95); p.earB = -0.35; p.earS = 0.12; p.eye = 1.5; p.lookY = 0.12; p.mouth = 0.22; p.tailUp = 0.04; p.breath = 0.2; p.pupil = -0.6; p.tailK = 1.6;
  }, { enter(m) { m.sq.kick(2.2); m.whisk.kick(9); for (let i = 0; i < 2; i++) m.earP[i].kick(5); } }),

  // ================================================================================================ how he feels about it
  /** looks up at something enormous (o.at: a point to look at) and gulps: 0 up goes the head - 0.9 the ears sink - 1.1 gulp - 1.9 a thin little smile */
  gulp(p, m, t, dt, o) {
    const T = m.time, g = bump(t, 1.02, 1.36), sm = win(t, 1.85, 99, 0.35); stand(p); p.hs = 1; feet(p, m, dt); trunk(p, -0.03 - 0.02 * smooth((t - 0.6) / 0.5), 0.05 - 0.04 * smooth((t - 0.7) / 0.5), 0.1, -0.05, 0.4); p.ch = -0.18; p.headP = track(GULP_HEAD, t); p.nk = 0.85 - 0.5 * g - 0.15 * smooth((t - 0.8) / 0.4); p.nz = -0.03 * g; p.headR = 0.1 * sm;
    carry(p); wear(p, 'scared', smooth(t / 0.4) * (1 - 0.45 * sm)); p.eye = lerp(1.15, 1.5, smooth(t / 0.6)) - 1.3 * bump(t, 1.06, 1.24); p.pupil = -0.5 * smooth(t / 0.7); p.mouth = 0.28 * win(t, 0.35, 1.05, 0.2); p.cheek = 0.9 * bump(t, 0.98, 1.22); p.smile = 0.9 * sm; p.pad = 0.35 * sm; p.earB = track(GULP_EAR, t); p.earS = 0.35 * smooth((t - 0.8) / 0.4); p.lookY = 0.35 * (1 - sm); p.lookX = 0.5 * sm * sin(T * 1.4); p.tailUp = 0.02; p.breath = 1 - g;
    if (o.at && m.at(dt)) m.lookAt(o.at);
  },
  /** sits up and listens: the ears turn by themselves, the head follows in small jerks, one paw waits in the air */
  listen(p, m, t, dt) {
    const T = m.time * 1.35 + m.seed, i = Math.floor(T), f = smooth((T - i) / 0.16), at = (q, n) => noise1(q * 5.77 + n), jy = lerp(at(i - 1, 0), at(i, 0), f), jr = lerp(at(i - 1, 30), at(i, 30), f), e1 = lerp(at(i - 1, 60), at(i, 60), smooth((T - i + 0.12) / 0.14)), e2 = lerp(at(i - 1, 90), at(i, 90), smooth((T - i + 0.05) / 0.14)), k = smooth(t / 0.2); stand(p); p.hs = 1; feet(p, m, dt, true); trunk(p, 0.0, 0.1 * k, 0.05, -0.05, 0.4); p.ch = -0.2 * k; p.nk = 0.95;
    p.pLy = 0.13 * k; p.pLz += 0.05 * k; p.pLp = 1.5 * k; p.headY = 0.75 * jy * k; p.headR = 0.3 * jr * k; p.headP = -0.12 * k; p.lookX = 0.7 * jy; carry(p); wear(p, 'calm', 0.6); p.eye = 1.28; p.earY = 0.0; p.earL = -0.35 + 0.55 * e1; p.earR = -0.35 + 0.55 * e2; p.earS = 0.15 * e1; p.whis = 0.3; p.breath = 0.3; p.tailUp = 0.05; p.tailS = 0.12 * sin(T * 1.2);
  },
  /** the poster: sitting up, forepaws folded on his chest, the ears after every sound, the nose never still; he keeps coming back to look at us */
  poster(p, m, t, dt) {
    FILM.listen(p, m, 9, dt); const T = m.time, us = smooth(sin(T * 0.7) * 2 + 0.9), q = smooth(sin(T * 0.9 + 1) * 3 - 1.8); p.pLy = p.pLp = 0; p.ch = 0; p.nk = 0; sit(p, 1, 0.3);
    p.aLp = 0.18 + 0.03 * sin(T * 1.1); p.aRp = 0.08 + 0.03 * sin(T * 1.1 + 1); p.aLe = 1.82; p.aRe = 1.94; p.aLa = -0.05; p.aRa = -0.05; p.gripL = p.gripR = 0.25;          /* (the paws hang before his chest: folded higher they went into his cheeks) */ p.headY = lerp(p.headY * 0.6, 0, us); p.headR = p.headR * 0.8 + 0.08 * sin(T * 0.55); p.headP = -0.02 - 0.2 * q; p.nose = 0.35 + 0.65 * q; p.whis = 0.3 + 0.5 * q; p.lookY = 0.06; p.lookX *= 1 - us; wear(p, 'calm', 0.35); p.eye = 1.3; p.mouth = 0; p.breath = 0.8; p.tailUp = 0.06; p.tailC = 0.5;
  },
  /** thumbs in his ears, tongue out, his rump wiggling */
  taunt(p, m, t, dt) {
    const T = m.time, w = t * TAU * 2.7, k = smooth(t / 0.16), s = sin(w); stand(p); p.hs = 0.8; tall(p, k, 0.5 + 0.12 * abs(s)); p.hipX = 0.055 * s * k; p.twist = -0.3 * s * k; p.sway = 0.3 * s * k; p.headR = -0.26 * s * k; p.headP = -0.08 + 0.08 * cos(2 * w) * k; p.headY = 0.15 * sin(w * 0.5); const j = 0.03 * sin(w * 2); onFace(p, true, k, 0.2, 0.12 + j, -0.02); onFace(p, false, k, 0.2, 0.12 - j, -0.02); p.gripL = -0.35 + 0.35 * sin(T * 23); p.gripR = -0.35 + 0.35 * cos(T * 23); p.wristL = p.wristR = -0.6;
    carry(p); onFace(p, true, k, 0.2, 0.12 + j, -0.02); onFace(p, false, k, 0.2, 0.12 - j, -0.02); wear(p, 'cheeky', 0.9); p.mouth = 0.42; p.tongue = 1.25 + 0.12 * s; p.earL = 0.35 * s; p.earR = -0.35 * s; p.earB = -0.1; p.tailUp = 0.35; p.tailS = 0.95 * s; p.tailC = 0.2; p.fLx = 0.03; p.fRx = -0.03;
  },
  /** the turn-away version: he shows them his back and wiggles it (what the lens behind him sees best) */
  wiggle(p, m, t, dt) { const w = t * TAU * 3.1, s = sin(w), k = smooth(t / 0.1); stand(p); p.hs = 1; feet(p, m, dt, true); trunk(p, 0.075 * k, -0.075 * k, 0.05, 0.06, 0.4); p.hipX = 0.075 * s * k; p.twist = -0.38 * s * k; p.sway = 0.3 * s * k; p.rz = 0.08 * s * k; p.headY = 1.35 * k; p.headP = -0.1; p.headR = 0.14 * s; carry(p); wear(p, 'cheeky', 0.9); p.tongue = m.cheeseVisible ? 0 : 1.1; p.mouth = m.cheeseVisible ? 0 : 0.4; p.tailUp = 0.75 * k; p.tailS = 0.95 * sin(w - 0.8) * k; p.tailC = 0.25; p.earL = 0.25 * s; p.earR = -0.25 * s; },
  /** safe. He drops on his rump, all out of breath, wipes his brow with one paw (from 1.0 s, then again and again) */
  pant(p, m, t, dt) {
    const T = m.time, b = sin(m.breathe), k = smooth(t / 0.28), c = t < 1 ? 0 : (t - 1) % 3.6, wp = track(WIPE, c), sw = smooth((c - 0.2) / 0.5); stand(p); p.hs = 1; sit(p, k * 0.94, -0.15); p.lean += 0.12 * k + 0.05 * b; p.up = -0.0; p.squash = 1 - 0.1 * bump(t, 0.05, 0.3); p.headP = -0.16 + 0.07 * b + 0.12 * wp; p.headR = 0.1 * sin(T * 0.8) - 0.14 * wp; p.headY = 0.12 * sin(T * 0.6); p.aLp = 0.2; p.aRp = 0.2; p.aLa = 0.1; p.aRa = 0.1; p.aLe = 1.0; p.aRe = 1.0; hinds(p, 0.05 * k, 0, 0.12 * k, -0.4 * k, 0.35 * k);
    carry(p); if (wp > 0.001) onFace(p, true, wp, lerp(0.12, -0.05, sw), 0.17 - 0.05 * sw, 0.17); p.gripL = 0.3; wear(p, 'relief', 0.95 * k); p.eye = 0.62 + 0.15 * b - 0.4 * wp; p.tongue = m.cheeseVisible ? 0 : 0.95; p.mouth = m.cheeseVisible ? 0 : 0.42 + 0.12 * b; p.pant = 0.95; p.breath = 1.5; p.tailUp = -0.02; p.tailS = 0.5; p.earS = 0.55;
  },
  /** flat with fear: down, ears back, everything trembles, one eye open */
  cower(p, m, t, dt) { const T = m.time, k = smooth(t / 0.07), q = noise1(T * 27) * 0.008; stand(p); p.hs = 1; trunk(p, -0.09 * k, -0.1 * k, 0.25 * k, -0.1 * k, 0.4); p.squash = 1 - 0.16 * k; p.hipX = q; p.up = q; p.sway = 0.1; p.headP = 0.14 * k; p.nk = 0.05; p.nz = -0.05 * k; paws(p, 0.0, 0, 0.02, 0); onFace(p, true, k, 0.1, 0.13, 0.12); onFace(p, false, k, 0.1, 0.13, 0.12); carry(p); p.gLx = 0.1; p.gLy = 0.13; p.gLz = 0.12; p.gRx = -0.1; p.gRy = 0.13; p.gRz = 0.12; wear(p, 'scared', 0.9); p.earB = 0.9 * k; p.eye = 0.9 + 0.4 * ss(0, 0.4, noise1(T * 1.1)); p.lidL = 0.7; p.pant = 0.6; p.tailUp = -0.1; p.tailS = 0.9; p.tailC = 0.1; },

  // ================================================================================================ he did it
  /** up in the air with both fists, down again, and he goes on dancing. o.H: how high (units, 0.5) */
  victory: Object.assign((p, m, t, dt, o) => {
    const T = 0.62, u = clamp((t - 0.09) / T), fly = u > 0 && u < 1, h = 4 * (o.H ?? 0.5) * u * (1 - u), dip = bump(t, 0, 0.13) + 0.8 * bump(t, T + 0.09, T + 0.3); if (m.at(T + 0.09)) { m.land(0.9); m.cut(0.05, 0.8); } if (t > T + 0.2) { FILM.dance(p, m, t - T - 0.2, dt, o); p.hipY -= 0.12 * dip; return; }
    stand(p); p.hs = 0.85; tall(p, 1, 0.85 - 1.1 * dip); p.up = h; p.fs = 0; const a = sin(t * 34), k = fly ? smooth(u / 0.15) * (1 - smooth((u - 0.8) / 0.2)) : 0; p.aLp = lerp(0.6, 2.0, k); p.aRp = lerp(0.6, 2.0, k); p.aLa = 0.25 * k; p.aRa = 0.25 * k; p.aLe = lerp(2.0, 0.35, k); p.aRe = lerp(2.0, 0.35, k); p.gripL = p.gripR = 1; p.fLy = h + 0.1 * k * (1 + 0.5 * a); p.fRy = h + 0.1 * k * (1 - 0.5 * a); p.fLz = 0.12 * k * a; p.fRz = -0.12 * k * a; p.fLp = p.fRp = 0.9 * k; p.long = 1 + 0.05 * k; p.lean -= 0.3 * k;
    p.headP = -0.3 * k; carry(p); wear(p, 'cheeky', 0.6); p.lidR = 0; p.eye = lerp(1.1, 0.25, k); p.smile = 1; p.mouth = m.cheeseVisible ? 0 : 0.7 * k + 0.1; p.earB = -0.2 + 0.4 * k; p.tailUp = 0.5 * k; p.tailC = 0.2;
  }, { enter(m) { m.sq.kick(-1.2); } }),
  /** a little dance, two steps to the beat (o.bpm, 128): hips one way, paws the other, a turn of the head on every fourth */
  dance(p, m, t, dt, o) {
    const w = t * TAU * (o.bpm ?? 128) / 120, s = sin(w), c = cos(w), hop = abs(s), b4 = ss(0.86, 1, sin(w * 0.25 - 0.6)), al = 0.5 + 0.5 * s; stand(p); p.hs = 0.8; tall(p, 1, 0.42 + 0.35 * hop); p.hipX = 0.06 * s; p.twist = -0.34 * s; p.sway = 0.26 * s; p.squash = 1 + 0.045 * cos(2 * w + PI); p.fLy = 0.1 * max(0, -s); p.fRy = 0.1 * max(0, s); p.fLz = 0.07 * max(0, -s); p.fRz = 0.07 * max(0, s); p.fLp = 0.5 * max(0, -s); p.fRp = 0.5 * max(0, s); p.fLw = p.fRw = 0.25;
    p.aLp = lerp(0.5, 1.75, al); p.aRp = lerp(1.75, 0.5, al); p.aLe = lerp(1.9, 1.0, al); p.aRe = lerp(1.0, 1.9, al); p.aLa = 0.22; p.aRa = 0.22; p.gripL = p.gripR = 0.9; p.headR = -0.24 * s; p.headP = -0.1 - 0.1 * cos(2 * w); p.headY = 0.35 * c * 0.4 + 0.8 * b4; carry(p); wear(p, 'cheeky', 0.75); p.lidR = 0.5 * b4; p.eye = 0.95; p.mouth = m.cheeseVisible ? 0 : 0.35 + 0.15 * cos(2 * w); p.earL = 0.28 * s; p.earR = -0.28 * s; p.earB = -0.05; p.tailUp = 0.3; p.tailS = 0.9 * sin(w - 0.9); p.tailC = 0.15;
  },

  // ================================================================================================ up a pipe, along a rope, over an edge
  /** up (or down) a pipe: the root climbs along it, his belly to the pipe, which stands in front of him (his +z). Paws and feet grip by turns; the speed is how fast the root rises. o.r: radius of the pipe (units, 0.1) */
  climb(p, m, t, dt, o) {
    const T = m.time, vy = m.I.vyw, r = o.r ?? 0.1; m.b = (m.b + dt * (abs(vy) > 0.05 ? 0.55 + 1.55 * abs(vy) : 0) * (vy < 0 ? -1 : 1)) % 1; const q = m.b, still = 1 - ss(0.05, 0.4, abs(vy)), step = (u) => { u -= Math.floor(u); return u < 0.6 ? lerp(1, -1, u / 0.6) : lerp(-1, 1, smooth((u - 0.6) / 0.4)); }, lift = (u) => { u -= Math.floor(u); return u < 0.6 ? 0 : sin(PI * (u - 0.6) / 0.4); }, A = 0.12 * (1 - 0.55 * still), s = sin(TAU * q);
    // lying on the pipe: "forwards" is up. The floor of his own space is the pipe's near side
    stand(p); p.hs = 0.7; p.pitch = -PI / 2; trunk(p, -0.06, -0.05, 0.12 + 0.12 * cos(2 * TAU * q), -0.05, 0.3); const X = -0.134 + r * 0.95, XH = -0.104 + r * 1.0; p.pLx = X; p.pRx = -X; p.fLx = XH; p.fRx = -XH; p.pLz = 0.1 + A * step(q); p.pRz = 0.1 + A * step(q + 0.5); p.pLy = 0.05 * lift(q); p.pRy = 0.05 * lift(q + 0.5); p.fLz = A * step(q + 0.5); p.fRz = A * step(q); p.fLy = 0.04 * lift(q + 0.5); p.fRy = 0.04 * lift(q); p.pLw = -0.7; p.pRw = -0.7; p.fLw = -0.3; p.fRw = -0.3; p.gripL = 0.85 - 0.7 * lift(q); p.gripR = 0.85 - 0.7 * lift(q + 0.5);
    p.sway = 0.16 * s; p.twist = 0.08 * cos(TAU * q); p.hipX = 0.02 * s; p.headP = -0.25 + 0.1 * noise1(T * 0.7); p.nk = 0.5; p.headY = 0.3 * noise1(T * 0.5 + 9) * still; p.headR = -0.1 * s; carry(p); wear(p, 'brave', 0.5); p.squint = 0.2; p.tailUp = -0.1; p.tailC = 0.12; p.tailS = 0.5 * sin(TAU * q + 1) + 0.3 * noise1(T * 0.6); p.tailK = 0.7; p.earB = 0.1;
  },
  /** hangs by his forepaws from an edge: the root = the edge. He kicks, slips with one paw (every 2.4 s, or o.slip = false), catches hold again. o.up 0..1: pulls himself up to his chin */
  hang(p, m, t, dt, o) {
    const T = m.time, c = (t + 0.9) % 2.4, sl = o.slip === false ? 0 : win(c, 1.5, 2.25, 0.12), w = T * 9, a = sin(w) * (0.45 + 0.55 * sl), b = cos(w) * (0.45 + 0.55 * sl), u = o.up ?? 0, sw = 0.12 * sin(T * 2.6) + 0.25 * sl * sin(T * 6); stand(p); p.fs = 0; p.hs = 0.6; trunk(p, 0, 0, 0.18 + 0.12 * a, -0.12, 0.5); p.rx = -1.32; p.up = -0.86 + 0.24 * u; p.rz = sw; p.sway = -0.3 * sw; p.hipZ = 0; const y = 0.0;
    p.pLx = -0.02; p.pLy = y; p.pLz = -0.26; p.pLp = 0.15; p.pRx = 0.02 - 0.06 * sl; p.pRy = y - 0.2 * sl + 0.1 * sl * sin(T * 17); p.pRz = -0.26 - 0.02 * sl; p.pRp = 0.15 + 0.9 * sl; p.gripL = 1; p.gripR = 1 - 1.2 * sl;
    p.fLx = 0; p.fRx = 0; p.fLy = -0.86 + 0.24 * u + 0.09 * a; p.fRy = -0.86 + 0.24 * u - 0.09 * a; p.fLz = -0.02 + 0.16 * b; p.fRz = -0.02 - 0.16 * b; p.fLp = 0.5 + 0.5 * a; p.fRp = 0.5 - 0.5 * a; p.headP = lerp(-0.1, 0.55, sl) + 0.1 * sin(T * 1.3); p.headY = 0.4 * sin(T * 0.9) * (1 - sl) - 0.5 * sl; p.nk = 0.2; carry(p); wear(p, sl > 0.5 ? 'scared' : 'strain', 0.85); p.eye = lerp(1.05, 1.5, sl); p.tailUp = -0.7; p.tailC = 0.25 * sin(T * 3); p.tailS = 0.5 * sin(T * 2.2); p.earS = 0.3 + 0.4 * sl;
  },
  /** along a rope or a rim one foot wide: feet in one line, the tail is his balancing pole; now and then it nearly goes wrong. Speed as in run; o.wobble 0..1 (0.6) */
  rope(p, m, t, dt, o) {
    const T = m.time, K = o.wobble ?? 0.6, q = noise1(T * 1.15), big = ss(0.35, 0.75, abs(noise1(T * 0.43 + 4))) * K, w = K * (0.32 * q + 0.4 * big * sin(T * 7.5)); feet(p, m, dt); const a0 = p.pLz, a1 = p.pRz, a2 = p.fLz, a3 = p.fRz, y0 = p.pLy, y1 = p.pRy, y2 = p.fLy, y3 = p.fRy, h0 = p.fLp, h1 = p.fRp; stand(p); p.hs = 1; trunk(p, -0.05, -0.03, 0.22, -0.12, 0.4);
    p.pLx = -0.115; p.pRx = 0.115; p.fLx = -0.085; p.fRx = 0.085; p.pLz = a0 + 0.02; p.pRz = a1 + 0.02; p.fLz = a2; p.fRz = a3; p.pLy = y0; p.pRy = y1; p.fLy = y2; p.fRy = y3; p.fLp = h0; p.fRp = h1; p.pLz += 0.05 * (m.I.v < 0.3 ? 1 : 0); p.gripL = p.gripR = 0.8; p.fLw = p.fRw = -0.08; p.pLw = p.pRw = -0.1;
    p.rz = w; p.hipX = -0.11 * w; p.sway = -0.55 * w; p.twist = 0.25 * w; p.headR = -0.35 * w; p.headP = 0.1; p.headY = 0.12 * sin(T * 0.9); p.nk = 0.5; if (big > 0.3) { p.pRy += 0.12 * big * abs(sin(T * 9)); p.pRx -= 0.14 * big; } carry(p); wear(p, big > 0.35 ? 'scared' : 'strain', 0.55 + 0.3 * big); p.eye = 1.15 + 0.3 * big; p.mouth *= 0.5; p.tailUp = 0.5; p.tailS = -2.1 * w; p.tailC = 0.1; p.tailK = 1.5; p.earS = 0.15 + 0.5 * big; p.earB = 0; p.lookY = -0.25;
  },
  /** looks over an edge and ducks again. The root = the floor he stands on behind it; o.h: how high the edge is (world units, 1.7), o.T seconds (1.6; 0 = stays up). Ears first, then the eyes, then the nose */
  peek(p, m, t, dt, o) {
    const T = o.T ?? 1.6, H = (o.h ?? 1.7) / m.size, u = T ? clamp(t / T) : 0.5, tt = m.time, up = smooth(t / 0.24) * (T ? 1 - smooth((t - T + 0.13) / 0.12) : 1), nose = smooth((t - 0.32) / 0.2) * (T ? 1 - smooth((t - T + 0.16) / 0.1) : 1), lk = sin(clamp((u - 0.25) / 0.6) * TAU) * nose; stand(p); p.hs = 1; const tl = clamp((H - 0.28) / 0.5); tall(p, 0.35 + 0.65 * tl, clamp(0.2 + (H - 0.55) * 1.6, -0.2, 1)); const low = (1 - up) * 0.42; p.hipY -= low * 0.55; p.lean += low * 0.8; p.headP = 0.18 - 0.3 * nose + 0.1 * (1 - up); p.headY = 0.62 * lk; p.headR = 0.1 * lk; p.nk = 0.3 + 0.35 * nose; p.nz = 0.03 * nose;
    p.ika = 1; paws(p, -0.01, H + 0.012, 0.06, 0.3); p.pLy -= 0.3 * (1 - up); p.pRy -= 0.3 * (1 - up); p.gripL = p.gripR = 0.9; carry(p); wear(p, 'calm', 1); p.eye = 1.35; p.earB = -0.1 + 0.55 * (1 - nose) * up; p.earY = -0.1; p.lookX = 0.6 * lk; p.whis = 0.4; p.nose = 0.8; p.tailUp = 0.02; p.browA = 0.4; void tt;
  },
  /** ready to leap: flat in front, the rump up and wiggling, eyes on the place he wants */
  crouch(p, m, t, dt) { const T = m.time, k = smooth(t / 0.12), w = sin(t * TAU * 3.4) * k; stand(p); p.hs = 1; feet(p, m, dt, true); trunk(p, 0.01 * k, -0.12 * k, 0.32 * k, -0.02, 0.2); p.hipZ -= 0.05 * k; p.hipX = 0.03 * w; p.twist = -0.12 * w; p.squash = 1 - 0.07 * k; p.headP = -0.05; p.nk = 0.3; p.nz = 0.02; carry(p); wear(p, 'brave', 0.7); p.tailUp = 0.2; p.tailS = 0.7 * sin(T * 9) * k; p.earB = -0.05; },
  /** washes his face, as every rat does when he does not know what else to do: licks his paws, over the ears, down to the nose */
  groom(p, m, t, dt) {
    const w = t * 1.05, i = Math.floor(w), f = w - i, big = i % 3 === 2 ? 1 : 0, a = f * TAU * 2, r = 0.5 - 0.5 * cos(a), k = smooth(t / 0.22), T = m.time; stand(p); p.hs = 1; sit(p, k * 0.95, -0.05); p.lean += 0.12; p.headP = 0.32 - 0.16 * r + 0.08 * big; p.headR = 0.12 * sin(a * 0.5) * (1 + big); p.nk = 0.1; const y = lerp(-0.07, big ? 0.17 : 0.08, r), z = lerp(0.31, big ? 0.0 : 0.17, r), x = lerp(0.035, big ? 0.135 : 0.1, r); carry(p); onFace(p, true, k, x, y, z); onFace(p, false, k, x, y - 0.015 * sin(a), z); p.gripL = p.gripR = 0.6; p.wristL = p.wristR = 0.6;
    wear(p, 'calm', 0.7); p.eye = lerp(0.55, 0.0, r); p.squint = 0.4; p.cheek = 0.3 * r; p.earB = 0.1 + 0.55 * r * big; p.tongue = 0.55 * (1 - r) * (m.cheeseVisible ? 0 : 1); p.mouth = 0.14 * (1 - r) * (m.cheeseVisible ? 0 : 1); p.nose = 0.4; p.tailUp = -0.02; p.tailS = 0.6; hinds(p, 0.02, 0, 0.08 * k, -0.15 * k, 0.2); void T;
  },
};
void abs; void min; void copyPose; void tuck; void mixPose; void TP; void ACTS;
