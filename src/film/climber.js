// THE COOK ON THE HOUSE (src/game/alley.js): his body. Where he is and what his hands and boots hold is decided there, as a function of where the rat is; here is what a man's body does between those
// holds. Recordings lie under it (tools/motion/clips/climb.mjs, worn as in src/world/motion.js wear): the trunk of a man on a ladder, a man hanging from a bar with his legs swinging, one who holds
// himself up on a rail. Over them goes what the climbing does to him, measured on the same recordings: on the pipe he rises on one leg after the other - the hip over the boot that carries goes forward,
// the other one is hitched up with its knee, the shoulder of the arm that reaches goes up ahead of it -; and hanging by his hands he is a weight on a string: left behind when they set off, swinging
// through when they stop, dropping towards the hand that still holds each time the other lets go. His head stays on the rat whatever the rest of him does.
import { clamp, lerp, smooth } from '../engine/util.js';
import { Mover, MASKS, qmul, qimul, rot, irot, pre } from '../world/motion.js';
import { PARENT } from '../world/motionlib.js';

const PI = Math.PI, RAD = PI / 180, UP = MASKS.upper, HIPS = 0, SPINE = 1, CHEST = 2, NECK = 3, HEAD = 4, HIP = [13, 16], KNEE = [14, 17];
/** a spring to a target, stepped finely enough for a slow phone: S[i] = where it is, S[i + 1] = how fast it goes */
const spring = (S, i, to, w, z, dt, push = 0) => { const n = Math.max(1, Math.ceil(dt * 150)), h = dt / n; if (dt > 0) for (let k = 0; k < n; k++) { S[i + 1] += ((to - S[i]) * w * w - 2 * z * w * S[i + 1] + push) * h; S[i] += S[i + 1] * h; } return S[i]; };

export function buildClimber(game, h) {
  const m = new Mover(h, game.app.motion, { seed: 3, rest: 'idle_a' }), v = new Float64Array(12), q = new Float64Array(20), S = new Float64Array(24); let fresh = true;
  m.breath.rate = 0.62; m.breath.depth = 2.2;      // (a heavy man, going up a house)
  /** an extra turn of a bone, about the axes of his own frame (x: forward and down, y: to his left, z: his left side up) */
  const turn = (P, b, x, y, z) => { if (b > 0) { const p = PARENT[b]; m._fk(P, 0, p + 1); irot(v, 0, m.Q, p * 4, x, y, z); x = v[0]; y = v[1]; z = v[2]; } pre(P.q, b * 4, x, y, z); };
  /** hips and chest turned, each by so much in his own frame (degrees; the chest's is not on top of the hips') */
  const trunk = (P, hx, hy, hz, cx, cy, cz) => { turn(P, HIPS, hx * RAD, hy * RAD, hz * RAD); const x = (cx - hx) * RAD, y = (cy - hy) * RAD, z = (cz - hz) * RAD; turn(P, SPINE, x * 0.45, y * 0.45, z * 0.45); turn(P, CHEST, x * 0.55, y * 0.55, z * 0.55); };
  /** the way his face looks, in his own frame (up, to his left, tipped towards his right shoulder), whatever the trunk does under it */
  const face = (P, up, left, tip, dt) => {
    if (fresh || dt <= 0) { S[12] = up; S[14] = left; S[16] = tip; S[13] = S[15] = S[17] = 0; } up = spring(S, 12, up, 17, 0.85, dt); left = spring(S, 14, left, 17, 0.85, dt); tip = spring(S, 16, tip, 14, 0.9, dt); m._fk(P, 0, 3);
    q[0] = 0; q[1] = Math.sin(left / 2); q[2] = 0; q[3] = Math.cos(left / 2); q[4] = -Math.sin(up / 2); q[5] = 0; q[6] = 0; q[7] = Math.cos(up / 2); qmul(q, 0, q, 0, q, 4); q[4] = 0; q[5] = 0; q[6] = Math.sin(tip / 2); q[7] = Math.cos(tip / 2); qmul(q, 0, q, 0, q, 4);
    qimul(q, 4, m.Q, CHEST * 4, q, 0); if (q[7] < 0) for (let c = 4; c < 8; c++) q[c] = -q[c]; const a = Math.acos(clamp(q[7], -1, 1)), s = Math.sin(a), k = s < 1e-4 ? 0.42 : Math.sin(a * 0.42) / s, A = P.q, n = NECK * 4;      // (the neck takes its share of it, the head the rest)
    A[n] = q[4] * k; A[n + 1] = q[5] * k; A[n + 2] = q[6] * k; A[n + 3] = Math.cos(a * 0.42); qimul(A, HEAD * 4, A, n, q, 4);
  };
  const eyes = (x, y) => { const g = m.gaze; g.ex = clamp(x, -0.5, 0.5); g.ey = clamp(y, -0.4, 0.4); };
  const L = [['climb_a', 0, 0], ['hang_b', 0, 0], ['hang_a', 0, 0], ['rail_a', 0, 0], ['startle_back_b', 0, 0]], O = { calm: 0 };
  /**
   * On the pipe, along the gutter and the cable by his hands, over the rail. W: t (his clock), c (how far he is on his way), v (how fast that grows), pipe (1: boots and hands on it .. 0: he hangs),
   * loose (how far his legs swing), ax, az (his root's acceleration, to his left and ahead), hand [[x, y, z, on], ...] (his hands in his own frame, and whether each of them holds),
   * cock, thru (the throw: drawn back, let go), haul, slam (the whip: the cable hauled up, brought down), rail, tuck, land (over the rail: held up on it, knees up, coming down), landT, up, left, tip (the face), ex, ey
   */
  const wall = (dt, W) => {
    if (fresh) S.fill(0); const { c, t } = W, on = W.pipe, by = (1 - on) * (1 - W.rail) * (1 - W.land), loose = W.loose;
    L[0][2] = on; L[1][1] = t; L[1][2] = by * (1 - loose); L[2][1] = t; L[2][2] = by * loose; L[3][1] = 0.4 + (t % 1.4); L[3][2] = (1 - on) * W.rail; L[4][1] = 0.62 + W.landT; L[4][2] = (1 - on) * W.land;
    const P = m.wear(dt, L, O), big = m.big, th = Math.max(W.cock, W.thru);
    if (on > 0.001) {
      const a = PI / 6, k = on * (1 - 0.8 * th), g = k * lerp(0.75, 1, smooth(W.v / 14)), C = (p) => Math.cos(a * (c - p));
      P.p[0] += (0.95 * C(3.5) * g - 0.9 * W.cock * on + 0.3 * W.thru * on) * big; P.p[1] += (0.6 * Math.sin(2 * a * (c - 7.5)) * g - 1.5 * W.cock * on + 1.5 * W.thru * on) * big; P.p[2] += (-1.3 * W.cock + 0.9 * W.thru) * on * big;
      // (the throw: he lets himself out from the wall on his left arm like a door on its hinge, the right side of him right back; then the legs push, the hips come round, the shoulder goes up after the pan)
      trunk(P, (3 * Math.sin(2 * a * (c - 8.5)) * g - 6 * W.cock * on - 4 * W.thru * on), -13 * C(5.5) * g + (-24 * W.cock + 12 * W.thru) * on, -7 * C(4) * g + (4 * W.cock - 5 * W.thru) * on,
        4 * Math.sin(2 * a * (c - 8.5)) * g + (-17 * W.cock - 6 * W.thru) * on, -12 * C(4.75) * g + (-44 * W.cock + 30 * W.thru) * on, 9 * C(4.25) * g + (12 * W.cock - 17 * W.thru) * on);
    }
    // (a hand up after the rat: off the leg that stands, the whole left side of him after it, up along the wall)
    if (W.lunge > 0.001) { const l = W.lunge; P.p[0] += 1.9 * l * big; P.p[1] += 5.2 * l * big; P.p[2] += 1.2 * l * big; trunk(P, -5 * l, -13 * l, 9 * l, -9 * l, -34 * l, 24 * l); }
    // hanging: a pendulum under his hands (all of him), the legs a slower one under his hips
    const G = 140, LB = 17, one = W.one || 0, gx = W.ax * by * 1.3, gz = W.az * by * 1.3, w2 = Math.sqrt(G / LB), H = W.hand, son = H[0][3] + H[1][3] || 1, mx = (H[0][0] * H[0][3] + H[1][0] * H[1][3]) / son, off = (H[1][3] - H[0][3]) * by * (1 - one);      // (off: +1 only the right holds, the left one reaches; -1 the other way)
    const s0 = spring(S, 0, 0, w2, 0.16, dt, -gx / LB), f0 = spring(S, 2, 0, w2, 0.2, dt, gz / LB), s1 = spring(S, 4, s0, 4.1, 0.22, dt, -gx / LB), f1 = spring(S, 6, f0, 4.1, 0.25, dt, gz / LB), tx = spring(S, 8, clamp(mx, -4, 4) * 0.42 * by, 13, 0.55, dt), rl = spring(S, 10, off, 13, 0.6, dt);
    if (by > 0.001) {
      const cx = (H[0][0] + H[1][0]) / 2, cy = Math.max(H[0][1], H[1][1]), cz = (H[0][2] + H[1][2]) / 2, sd = clamp(s0 * by, -(W.roomR ?? 0.42), 0.42), fa = clamp(f0 * by, -W.room, 0.4);
      q[0] = P.p[0] - cx; q[1] = P.p[1] - cy; q[2] = P.p[2] - cz; const l = q[1]; P.p[0] += -Math.sin(sd) * l + tx; P.p[1] += (Math.cos(sd) * Math.cos(fa) - 1) * l - 0.5 * Math.abs(rl) * big + (0.5 * W.haul - 1.3 * W.slam) * big; P.p[2] += Math.sin(fa) * l;
      const R = 1 / RAD; trunk(P, fa * R + 2 * W.slam, 6 * rl, sd * R - 5 * rl + 7 * one, fa * R + 13 * W.slam - 8 * W.haul, -11 * rl + (-12 * W.haul + 14 * W.slam) + (W.wring || 0), sd * R * 0.8 + 10 * rl + (10 * W.haul - 8 * W.slam) + 17 * one);      // (one: by his left hand alone, all his weight on that shoulder)
      const lx = clamp((s1 - s0) * by, -(W.roomR ?? 0.4), 0.4), lz = clamp((f1 - f0) * by, -0.5, 0.6), up = 0.75 * W.haul - 0.25 * W.slam;      // (hauling at the cable he draws his knees up; bringing it down he kicks)
      for (let i = 0; i < 2; i++) { turn(P, HIP[i], lz - up * (i ? 1.15 : 0.85), 0, lx); if (up > 0) turn(P, KNEE[i], up * 1.5, 0, 0); }
    }
    if (W.tuck > 0.001) for (let i = 0; i < 2; i++) { turn(P, HIP[i], -(i ? 1.75 : 1.95) * W.tuck, 0, (i ? -0.16 : 0.16) * W.tuck); turn(P, KNEE[i], (i ? 1.9 : 1.75) * W.tuck, 0, 0); }
    face(P, W.up, W.left, W.tip, dt); eyes(W.ex, W.ey); m.worn(dt); fresh = false;
  };
  /**
   * At a run: his legs go as fast as he gets on (a heavy man's jog), over them the trunk, head and arms of one who goes low after something, a hand out for it.
   * W: d (how far he has run), low (0..1: how much of that), up, left, ex, ey (his face, as on the wall)
   */
  const lib = game.app.motion, J = lib.get('jog_b'), C = lib.get('chase_low'), RL = [['jog_b', 0, 1], ['chase_low', 0, 0, UP]];
  const TOES = [0, 0], run = (dt, W) => {
    let u = (W.d / (J.speed * J.dur)) % 1; if (u < 0) u += 1; RL[0][1] = u * J.dur; RL[1][1] = ((u + 0.375) % 1) * C.dur; RL[1][2] = W.low;      // (.375: there the same foot is down in both)
    const P = m.wear(dt, RL, O); face(P, W.up, W.left, 0, dt); eyes(W.ex, W.ey);
    m._fk(P, 0, 19); for (let i = 0; i < 2; i++) { const b = (i ? 18 : 15), y = m.P[b * 3 + 1]; rot(q, 0, m.Q, b * 4, 0, 0, 1); TOES[i] = Math.max(0, Math.asin(clamp(-q[1], -1, 1))) * (1 - 0.6 * smooth((y - 4.2) / 3)); }      // (the heel up, the toes flat on the ground)
    m.worn(dt, TOES); fresh = false;
  };
  /** thrown after the rat, over nothing: k: 0 (off his feet) .. 1 (flat out), fall: 0..1 (dropping: upright again, his legs going), t: his clock */
  const DL = [['dive', 0, 1], ['hang_a', 0, 0]];
  const dive = (dt, W) => {
    DL[0][1] = lerp(0.4, 0.8, W.k); DL[0][2] = 1 - W.fall; DL[1][1] = W.t * 1.5; DL[1][2] = W.fall; const P = m.wear(dt, DL, O), big = m.big, f = 1 - W.fall;
    P.p[0] = lerp(P.p[0] * 0.3, 0, f) * big; P.p[1] = (11.7 - 4.2 * W.k * f) * big; P.p[2] = 9.5 * W.k * f * big;
    face(P, W.up, W.left, 0, dt); eyes(W.ex, W.ey); m.worn(dt); fresh = false;
  };
  return { m, wall, run, dive, trunk, turn, face, eyes, S, cut() { fresh = true; }, get fresh() { return fresh; } };
}
