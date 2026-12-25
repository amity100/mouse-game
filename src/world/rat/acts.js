// HOW HE MOVES, AND WHAT IS DONE TO HIM. A state writes his whole pose for this moment: STATES.name(p, m, t, dt, o)
//   p: the pose to write (pose.js), m: the rat (m.I = this frame's inputs, in his own units), t: seconds in this state, o: the options given to setState
// The body answers at once: whatever wind-up there is lasts one to three frames, and the change from the last state is carried over by rat.js.
// (His units: about 0.8 of his body's length; times 2.64 = world units in the game.)
import { clamp, lerp, smooth, ss, noise1, ease, TAU } from '../../engine/util.js';
import { stand, carry, trunk, tuck, track, paws, hinds, tall, flatOut, makePose, mixPose, copyPose } from './pose.js';
import { wear } from './face.js';

const _g = { v: 0, vx: 0, w: 0, dz: 0, dx: 0, da: 0, k: 1, slip: 0, hold: false }, TP = makePose(), sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, PI = Math.PI;
const inputs = (m) => { const I = m.I; _g.v = I.v; _g.vx = I.vx; _g.w = I.w; _g.dz = I.dz; _g.dx = I.dx; _g.da = I.da; _g.k = I.k; _g.slip = max(I.slip, m.scrab); _g.hold = false; return _g; };
/** the feet where the gait has them (put down on the floor), whatever the body above them does */
export function feet(p, m, dt, hold = false) { const g = m.gait, G = inputs(m); G.hold = hold; g.step(dt, G); for (let i = 0; i < 4; i++) g.put(p, i); }
/** a rise and fall between t = a and t = b */
export const bump = (t, a, b) => (t <= a || t >= b ? 0 : sin(PI * (t - a) / (b - a)));
/** on between a and b, with soft edges of e seconds */
export const win = (t, a, b, e = 0.1) => smooth((t - a) / e) * (1 - smooth((t - b + e) / e));
/** what is over runs on as something else, without a pop: once t passes T */
const SF = { lean: 0, air: 0, vy: 0, duck: 0, speed: 1, fear: 0 };
/** the ride by the ordinary inputs, if nobody writes rat.surf */
function surfOf(I, o) { SF.lean = clamp(-I.vx * 0.2 - I.bank * 1.6, -1, 1); SF.air = I.airY > 0.03 ? 1 : 0; SF.vy = I.vy; SF.duck = max(I.duck, o.duck ?? 0); SF.speed = clamp(I.v / 5); SF.fear = I.fear; return SF; }
const after = (m, T, hl = 0.09) => { if (m.at(T)) m.cut(hl, 0.8); return m.stateTime >= T; };

/**
 * Getting up onto something: paws hooked over the edge, the hind feet kick at its side, the belly slides over, the rump pops up.
 * r: how high the edge still is above his feet (units), u: 0..1 how far he is, kick: phase of the kicking feet
 */
function over(p, m, r, u, kick, str) {
  const k = ss(0.02, 0.5, r), end = bump(u, 0.55, 1.0) * (1 - k), s = sin(kick), c = cos(kick); stand(p); p.hs = 0.75;
  trunk(p, 0.02, 0.02, 0.12 - 0.35 * k + 0.75 * end, -0.1 * k - 0.35 * end, 0.4); p.rx = -1.12 * k + 0.22 * end; p.up = 0.42 * r - 0.03 * k + 0.05 * end; p.hipZ -= 0.1 * k; p.long = 1 + 0.07 * k;
  paws(p, 0.01, r + 0.015, 0.14 + 0.05 * k, 0.1 * k); p.gripL = p.gripR = k;
  const y = 0.34 * r, z = 0.36 * k; p.fLx = 0.03; p.fRx = -0.03; p.fLy = y + k * 0.1 * (1 + s) + 0.16 * end; p.fRy = y + k * 0.1 * (1 - s) + 0.13 * end; p.fLz = z + 0.03 * c * k + 0.12 * end; p.fRz = z - 0.03 * c * k + 0.16 * end; p.fLp = lerp(0.6 * end, -1.0 - 0.35 * s, k); p.fRp = lerp(0.6 * end, -1.0 + 0.35 * s, k);
  p.sway = 0.2 * s * k; p.twist = 0.14 * c * k; p.headP = -0.32 * k - 0.05; p.nk = 0.5; p.tailUp = 0.2 - 0.5 * k; p.tailC = 0.25 * k; p.tailS = 0.5 * s * k; p.tailW = 0.4 * k; carry(p); wear(p, 'strain', 0.75 * str); p.earB = 0.2 + 0.3 * k; p.eye = 0.9; p.lookY = 0.4 * k;
}

export const ACTS = {
  // ================================================================================================ running
  /** running at whatever speed the game says: standing, creeping, trotting, galloping, flat out. Braking hard he sits back on his heels */
  run: Object.assign((p, m, t, dt) => {
    const I = m.I; m.gait.step(dt, inputs(m)); m.gait.pose(p, _g, m.time + m.seed); carry(p, cos(m.phase));
    const br = m.brk = lerp(m.brk, clamp(-(I.acc + 9) / 22), 1 - Math.exp(-18 * dt));
    if (br > 0.01) { p.hipY -= 0.09 * br; p.pelvis -= 0.22 * br; p.lean += 0.25 * br; p.headP -= 0.05 * br; p.tailUp += 0.35 * br; p.earB -= 0.3 * br; p.pLz += 0.05 * br; p.pRz += 0.05 * br; }
    const go = clamp(I.acc / 26) * (1 - ss(5, 8, I.v)); if (go > 0.01) { p.rx -= 0.16 * go; p.nz += 0.03 * go; p.earB += 0.3 * go; }          // (off he goes: the nose lifts, the rump digs in)
    if (m.scrab > 0.01) { const s = m.scrab; p.fLy += 0.03 * s * abs(sin(m.time * 47)); p.fRy += 0.03 * s * abs(cos(m.time * 51)); p.pLz += 0.05 * s * sin(m.time * 53); p.pRz += 0.05 * s * cos(m.time * 49); p.hipX -= 0.04 * s * sin(m.time * 31); wear(p, 'scared', 0.5 * s); }
  }, { enter(m, old) { if (old !== 'idle' && old !== 'stop' && old !== 'carry') { m.gait.take(m.pose); if (m.I.v > 1.5 && old !== 'air') m.gait.at(0.02); } } }),
  /** the same, the wedge carried high and proudly */
  carry(p, m, t, dt) { ACTS.run(p, m, t, dt); p.headP -= 0.1; p.nk += 0.16; p.tailUp += 0.12; wear(p, 'cheeky', 0.35); p.mouth = 0; },
  /** stopping dead: forelegs braced, rump down, all four feet skid and scrabble; everything loose flies on forwards; then he settles. o.look: seconds until he looks about */
  stop(p, m, t, dt, o) {
    const I = m.I; if (t <= dt * 1.5) { m.a = 0; m.b = clamp(I.v / 4, 0.4, 1); m.sq.kick(-1.4 * m.b); } const v = clamp(I.v / 3.5), k = smooth(v * 1.6) * smooth(t / 0.05); if (I.v < 0.25) m.a += dt; const q = m.a, back = bump(q, 0.0, 0.26) * m.b, T = m.time;
    ACTS.idle(p, m, t, dt, o); if (k > 0.001) {
      stand(TP); TP.hs = 1; trunk(TP, -0.13, 0.015, 0.3, -0.36, 0.2); TP.hipZ += 0.06; TP.rx = -0.12; paws(TP, 0.035, 0.012 * abs(sin(T * 57)), 0.17 + 0.012 * sin(T * 61), -0.25, 0.15); hinds(TP, 0.06, 0.01 * abs(cos(T * 53)), 0.2 + 0.015 * cos(T * 49), -0.2, 0.2);
      TP.sway = 0.1 * sin(T * 23); TP.hipX = 0.02 * sin(T * 31); TP.headP = -0.12; TP.nz = -0.02; TP.nk = 0.55; TP.tailUp = 0.75; TP.tailC = 0.12; TP.earB = -0.35; carry(TP); wear(TP, 'scared', 0.75); TP.earB = -0.4; mixPose(p, p, TP, k);
    }
    p.hipY += 0.13 * back; p.rx += 0.12 * back; p.headP += 0.14 * back; p.fLy += 0.03 * back; p.fRy += 0.03 * back;          // (and the rump comes up once more)
  },
  /** in a hard corner, or across the floor to a halt: his body stands across the way, feet braced, claws scratching. o.side: +1 = the tail swings out to his right (he turns left) */
  drift(p, m, t, dt, o) {
    const I = m.I, s = o.side ?? (Math.sign(I.vx || I.w) || 1), k = smooth(t / 0.07) * clamp(0.35 + I.v / 4), T = m.time; stand(p); p.hs = 0.55;
    trunk(p, -0.1, -0.05, 0.16, -0.12, 0.4); p.ry = s * 0.95 * k; p.rz = -s * 0.2 * k; p.fs = 1; p.sway = s * 0.28 * k; p.twist = s * 0.3 * k; const j = 0.012 * abs(sin(T * 57)), h = 0.012 * abs(cos(T * 51));
    p.pLx = 0.05 + (s > 0 ? 0 : 0.08) * k; p.pRx = -0.05 - (s > 0 ? 0.08 : 0) * k; p.pLy = j; p.pRy = h; p.pLz = 0.08; p.pRz = 0.05; p.fLx = 0.06 + (s > 0 ? 0 : 0.12) * k; p.fRx = -0.06 - (s > 0 ? 0.12 : 0) * k; p.fLy = h; p.fRy = j; p.fLz = 0.05; p.fRz = 0.02; p.fLp = p.fRp = 0.1;
    p.headY = -s * 0.85 * k; p.headP = 0.02; p.nk = 0.4; p.tailS = -s * 0.9 * k; p.tailUp = 0.25; p.tailW = 0.4; p.earB = 0.15; carry(p); wear(p, 'brave', 0.6);
  },

  // ================================================================================================ in the air
  /**
   * A leap. The game says where he is in it (airU or u: 0 = off the floor, 0.5 = the top, 1 = down; vy: +1 rising .. -1 falling). Both hind legs shove, he flies stretched
   * out long, sails if it lasts, gathers himself and reaches for the floor. A dart in mid-air: a full turn about his own length, if there is time for it
   */
  air(p, m, t, dt) {
    const I = m.I, vy = I.vy, up = ss(0.1, 0.8, vy), dn = ss(0.12, 0.85, -vy), top = 1 - max(up, dn), sail = top * ss(0.2, 0.32, t), T = m.time; stand(p); p.hs = 0.85; p.fs = 1;
    trunk(p, 0, 0, -0.22 * up - 0.34 * top + 0.5 * dn, 0.16 * up + 0.12 * top - 0.36 * dn, 0.5); p.rx = -0.44 * up - 0.02 * top + 0.24 * dn; p.long = 1 + 0.08 * up + 0.06 * top - 0.05 * dn; p.squash = 1 - 0.03 * top + 0.03 * dn;
    paws(p, 0.01 + 0.07 * sail, 0.2 * up + 0.22 * top + 0.03 * dn, 0.27 * up + 0.29 * top + 0.17 * dn, 0.45 * up + 0.3 * top - 0.3 * dn); p.pRz -= 0.05; p.pRy += 0.02; p.pLw = 0.3 * sail; p.pRw = 0.3 * sail;
    hinds(p, 0.02 + 0.08 * sail, 0.13 * up + 0.2 * top + 0.12 * dn, -0.5 * up - 0.44 * top + 0.14 * dn, 2.5 * up + 2.3 * top + 0.3 * dn, 0.15 * sail); p.fRz += 0.06; p.fRy -= 0.02;
    const push = 1 - smooth((t - 0.035) / 0.06); if (push > 0.001 && vy > 0.2) { const y = -m.alt * 0.9, z = -0.12 - m.fwd * 0.9; p.fLy = lerp(p.fLy, y, push); p.fRy = lerp(p.fRy, y, push); p.fLz = lerp(p.fLz, z, push); p.fRz = lerp(p.fRz, z + 0.03, push); p.fLp = lerp(p.fLp, 1.0, push); p.fRp = lerp(p.fRp, 1.0, push); }          // (the feet are still on the spot he leaps from)
    p.headP = -0.1 * up + 0.02 * top + 0.16 * dn; p.nz = 0.03 * up + 0.02 * top; p.nk = 0.3 + 0.15 * dn; p.earB = 0.2 * up - 0.1 * top - 0.35 * dn; p.earS = 0.1 + 0.3 * sail; p.earY = -0.34; p.tailUp = -0.3 * up + 0.05 * top + 0.55 * dn; p.tailC = 0.1 * top; p.tailW = 0.25; p.tailK = 0.8;
    p.eye = 1.2 + 0.15 * sail; p.brow = -0.15; p.browA = 0.3 * sail; p.lookY = 0.1 - 0.5 * dn; p.cheek = 0.5 * sail; carry(p); p.sway = 0.05 * sin(T * 9) * sail;
    // the twist
    if (m.dartT <= dt * 1.01 && !m.spinT && t > 0.02) { m.spinD = m.dartD; m.spin0 = t; m.spinT = m.left > 0.25 ? clamp(m.left - 0.04, 0.24, 0.36) : -1; }
    if (m.spinT > 0) { const q = clamp((t - m.spin0) / m.spinT), e = q * q * (3 - 2 * q), f = sin(PI * q); p.rz -= m.spinD * TAU * e; p.twist += m.spinD * 0.55 * f; p.sway -= m.spinD * 0.2 * f; p.pLz -= 0.16 * f; p.pRz -= 0.12 * f; p.fLz += 0.3 * f; p.fRz += 0.26 * f; p.tailC += 0.35 * f; p.earS += 0.3 * f; if (q >= 1) m.spinT = -1; }
  },
  /** slow motion against the sky: the longest leap there is */
  hero(p, m, t, dt) { const T = m.time; ACTS.air(p, m, max(t, 0.5), dt); mixPose(p, p, heroPose(TP, T), 0.8); },
  /** up onto something low while running (o.T seconds, default 0.25; o.h: its height in world units): paws on the edge, hind feet kick, over */
  mantle: Object.assign((p, m, t, dt, o) => {
    const T = o.T ?? 0.25, u = clamp(t / T), r = o.h !== undefined ? max(0, o.h / m.size - m.rise) : 0.62 * (1 - smooth(u)); if (after(m, T, 0.06) && r < 0.05) { ACTS.run(p, m, t, dt); return; } over(p, m, r, u, t * TAU * 11, 1);
  }, { enter(m) { m.sq.kick(1.2); m.gait.at(0.1); } }),
  /** the long version: it is almost too high. Three or four kicks, he slips back once, then he is up. o.T default 0.8 */
  scramble: Object.assign((p, m, t, dt, o) => {
    const T = o.T ?? 0.8, u = clamp(t / T), r = o.h !== undefined ? max(0, o.h / m.size - m.rise) : 0.8 * (1 - smooth((u - 0.55) / 0.45)); if (after(m, T, 0.08) && r < 0.05) { ACTS.run(p, m, t, dt); return; } over(p, m, r, u, t * TAU * 7.5, 1); const sl = bump(u, 0.28, 0.5); p.up -= 0.08 * sl; p.pLy -= 0.0; p.rx -= 0.1 * sl; if (m.at(T * 0.3)) m.whisk.kick(5);
  }, { enter(m) { m.sq.kick(1.5); } }),
  /** along a wall for a moment. The root is where his feet touch the wall; o.side: +1 = the wall is on his left */
  wall(p, m, t, dt, o) { const s = o.side ?? 1; ACTS.run(p, m, t, dt); p.roll = s * (o.angle ?? 1.2); p.headR = -s * 0.55; p.headY = -s * 0.2; p.twist -= s * 0.15; p.tailS = s * 0.7; p.tailUp = 0.5; wear(p, 'strain', 0.4); p.eye = 1.25; p.earB = 0.2; },
  /** through a gap too narrow for him: thin and long, wriggling, cheeks blown up; it presses his ears flat. (Leave it with setState('run'): he pops out) */
  squeeze: Object.assign((p, m, t, dt) => {
    const k = smooth(t / 0.09), T = m.time, w = T * 15, s = sin(w), c = cos(w); m.gait.step(dt, inputs(m)); m.gait.pose(p, _g, T + m.seed); const q = 0.35; p.hipY = lerp(0.47, p.hipY, q); p.lean *= q; p.pelvis *= q; p.hipZ *= q;
    p.wide = lerp(1, 0.6, k); p.long = 1 + 0.2 * k + 0.03 * s; p.squash = 1 + 0.04 * k; p.sway = 0.24 * s * k; p.twist = 0.2 * c * k; p.hipX = 0.02 * c * k; for (const i of ['pLx', 'pRx', 'fLx', 'fRx']) p[i] += (i[1] === 'L' ? -0.05 : 0.05) * k;
    p.nz = 0.035 + 0.02 * s; p.headR = 0.12 * s; p.headP = -0.02; carry(p); wear(p, 'strain', k); p.earB = 1.15 * k; p.cheek = 0.9 * k; p.eye = 0.7; p.tailUp = 0; p.tailS = 0.3 * s;
  }, { enter(m) { m.sq.kick(0.8); } }),

  // ================================================================================================ on his belly
  /**
   * Flat on his belly for as long as the game says (u or airU: the first tenth he throws himself down, the last fifth he is up again; it may stand still in between), forelegs out, hind
   * legs trailing, ears flat. Pulled sideways he drifts: hind end out, one hand down. Under low things: about 1.05 world units high
   */
  slide(p, m, t, dt) {
    const I = m.I, inn = max(smooth(t / 0.075), 0.35), out = smooth((I.u - 0.84) / 0.16), k = inn * (1 - out), T = m.time, S = clamp(I.vx * 0.22, -1, 1), j = noise1(T * 23) * clamp(I.v / 5), kick = max(0, sin(T * 9.5)) ** 6 * k; stand(p); p.hs = 0.9;
    trunk(p, -0.105 * k + 0.02 * out, -0.115 * k, 0.05 * k + 0.35 * bump(I.u, 0.84, 1.0), 0.02 - 0.2 * bump(I.u, 0.84, 1.0), 0.4); p.squash = 1 - 0.32 * k; p.long = 1 + 0.07 * k; p.up = 0.006 * j * k; p.rx = 0.16 * bump(t, 0, 0.13) * (1 - out); p.ry = 0.24 * S * k; p.sway = 0.16 * S * k + 0.03 * j;
    p.pLx = 0.05 * k; p.pRx = -0.05 * k; p.pLz = (0.2 + 0.05 * S) * k; p.pRz = (0.2 - 0.05 * S) * k; p.pLy = p.pRy = 0.012 * k; p.pLp = p.pRp = -0.1 * k; p.pLw = p.pRw = 0.2 * k;
    p.fLx = (0.13 + 0.05 * kick) * k; p.fRx = -(0.13 + 0.05 * kick) * k; p.fLz = (-0.38 + 0.16 * kick) * k; p.fRz = (-0.34 + 0.16 * kick) * k; p.fLp = p.fRp = 2.55 * k; p.fLy = p.fRy = 0.045 * k; p.fLw = p.fRw = 0.3 * k;
    p.nk = lerp(0.42, 0.06, k); p.headP = 0.0 * k; p.nz = 0.02 * k; p.earB = lerp(0.1, 1.0, k); p.earS = 0.12 * k; p.earY = -0.3; p.tailUp = 0.03; p.tailW = 0.15; p.tailS = -0.3 * S; carry(p); wear(p, 'brave', 0.7 * k); p.earB = lerp(0.1, 1.0, k); p.eye = 0.95; p.lookY = 0.25 * k; p.whis = -0.6 * k;
  },
  /**
   * Riding the silver tray (its middle = the root, its rim 0.93 of his size away and 0.08 high): sitting at the bow like the captain of a sled, forepaws on the rim, hind feet braced wide.
   * The game writes rat.surf = { lean -1..1 (+ = to his right), air 0|1, vy, duck 0..1 (flat: something is coming at his head), speed 0..1, fear 0..1 } every frame
   */
  surf(p, m, t, dt, o) {
    const I = m.I, Q = m.surf || surfOf(I, o), T = m.time, e = (r) => 1 - Math.exp(-r * dt), L = m.sfL = lerp(m.sfL, clamp(Q.lean || 0, -1, 1), e(26)), d = m.sfD = lerp(m.sfD, clamp(Q.duck || 0), e(30)), a = m.sfA = lerp(m.sfA, Q.air ? 1 : 0, e(Q.air ? 24 : 34)), f = clamp(Q.fear || 0), hi = 1 - d, vy = clamp(Q.vy || 0, -1, 1) * a;
    const rat = (0.5 * sin(T * 33.9) + 0.5 * noise1(T * 15)) * (Q.speed ?? 1) * (1 - a), hum = noise1(T * 41) * (1 - a) * (Q.speed ?? 1); stand(p); p.hs = 0.92;          // (the joints of the tiles go by under him five times a second)
    trunk(p, -0.115 + 0.01 * rat + 0.07 * a, 0.01 + 0.02 * rat + 0.05 * a, 0.3 + 0.12 * a, -0.2, 0.4); p.hipZ += 0.44 - 0.05 * a; p.squash = 1 + 0.05 * a; p.up = 0.004 * hum * hi; p.nk = 0.62; p.headP = -0.02;
    const h0 = p.hipZ; flatOut(p, d); { const q = 1 / Math.sqrt(p.squash) * p.long; p.hipZ = lerp(h0, (h0 - 0.38) / q + 0.36, d); }          // (stretched out flat he must not grow over the rim)
    const roll = m.root.rotation.order === 'YXZ' ? m.root.rotation.z : 0; p.rz = (0.5 * L - roll) * (1 - 0.8 * d); p.hipX = -0.06 * L * hi; p.sway = -0.24 * L; p.twist = -0.16 * L; p.ry = -0.1 * L; p.rx = -0.16 * vy * hi;
    // paws on the rim (they slide along it as he leans), feet spread wide on the silver; in the air the feet come off it and only the paws hold on
    const iv = 1 / Math.sqrt(p.squash), kx = iv * p.wide, kz = iv * p.long, th = -0.16 * L, R = 0.9, w = 0.25 + 0.05 * d; for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, q = s * w + th * 0.6, x = R * sin(q) / kx, z = R * cos(q) / kz; if (i) { p.pRx = x + 0.134; p.pRz = z - 0.263; } else { p.pLx = x - 0.134; p.pLz = z - 0.263; } } p.pLy = p.pRy = 0.07 / p.squash; p.pLp = p.pRp = 0.35; p.pLw = p.pRw = 0.12; p.gripL = p.gripR = 0.95;
    const kick = a * 0.1; hinds(p, 0.13 + 0.05 * d, 0, 0.4 + 0.02 * d, 0, 0.55 + 0.2 * d); p.fLx += 0.05 * max(0, L); p.fRx += 0.05 * min(0, L); p.fLy = kick * (0.8 + 0.4 * sin(T * 21)); p.fRy = kick * (0.8 + 0.4 * cos(T * 19)); p.fLp = p.fRp = 0.7 * a;
    p.headP += (-0.14 * vy - 0.03 * rat) * hi; p.headY = -0.3 * L; p.headR = 0.1 * L; p.nz = 0.02;
    p.tailUp = 0.22 - 0.2 * d + 0.5 * a; p.tailS = 0.55 * L; p.tailC = 0.06; p.tailW = 0.25; p.tailK = 0.9; carry(p);
    // the face: set, then frightened; once he is really frightened (the tray turns him round: now we see it) he stares, and his eyes go back over his shoulder
    wear(p, d > 0.5 ? 'strain' : 'brave', 0.7); p.earB = lerp(0.18, 1.05, d) - 0.3 * a * hi; p.earS = 0.1 + 0.15 * a; p.earY = -0.32; p.eye = lerp(1.18, 0.8, d) + 0.2 * a; p.mouth = 0.12 + 0.2 * a; p.cheek = 0.25 * abs(rat); p.whis = -0.6; p.lookY = 0.05;
    const k = smooth((f - 0.25) / 0.65) * hi; if (k > 0.001) { wear(p, 'scared', k); p.earB = lerp(p.earB, 0.42, k); p.earS = lerp(p.earS, 0.42, k); p.earY = lerp(p.earY, 0.1, k); p.mouth = lerp(p.mouth, m.cheeseVisible ? 0.12 : 0.75 + 0.12 * hum, k * smooth((f - 0.5) / 0.4)); if (m.cheeseVisible) { p.pad = lerp(p.pad, 0.9, k); p.smile = lerp(p.smile, -0.7, k); } else p.tongue = 0.25 * k * f; p.headP -= 0.2 * k; p.nk += 0.22 * k; p.nz -= 0.04 * k; p.headR += 0.06 * hum * k; p.headY *= 1 - 0.7 * k; p.lookY = 0.1; p.pupil = lerp(p.pupil, -0.8, k); }
    m.gust = (-0.2 * d * (Q.speed ?? 1) + (0.42 + 0.25 * noise1(T * 9)) * k * f) * max(I.v, 6 * (Q.speed ?? 1));          // (the ends of the scarf: along his back when he lies flat; up and out of his face when the wind comes from behind)
  },

  // ================================================================================================ hit
  /** head over heels along the floor, a ball of fur: o.turns (1), o.T seconds (0.45); then he runs on. The game moves the root along */
  roll: Object.assign((p, m, t, dt, o) => {
    const T = o.T ?? 0.45, n = o.turns ?? 1, u = clamp(t / T), e = u < 0.25 ? u * u * 2 : u > 0.8 ? 1 - (1 - u) * (1 - u) * 2.2 : 0.125 + (u - 0.25) * 1.4309, k = win(u, 0, 1, 0.16); if (after(m, T, 0.07)) { ACTS.run(p, m, t, dt); return; }
    stand(p); p.fs = 1; trunk(p, 0, 0, 0.3 + 1.0 * k, -0.45 * k, 0.5); p.rx = TAU * n * e; p.up = -0.03 * k + 0.03 * sin(u * TAU * n) * k; p.squash = 1 - 0.06 * k; paws(p, -0.02, 0.17 * k, -0.1 * k, 0.8 * k); hinds(p, 0.02, 0.17 * k, 0.22 * k, 0.5 * k); p.fRz -= 0.04; p.pLz += 0.03;
    p.headP = 0.75 * k; p.nk = 0.2; p.tailC = 0.5 * k; p.tailUp = 0.2; p.rz = 0.25 * (o.side ?? 0) * sin(PI * u); carry(p); wear(p, 'ouch', 0.7 * k); p.earB = 0.6 * k;
  }, { enter(m) { m.sq.kick(-1); m.bump(1); } }),
  /** knocked about in the air or over the floor, arms and legs everywhere (the game turns the root, or o.spin: turns per second) */
  tumble(p, m, t, dt, o) {
    const T = m.time, a = sin(T * 17), b = cos(T * 15.3), c = sin(T * 13.1 + 1); stand(p); p.fs = 1; trunk(p, 0, 0, 0.35 + 0.35 * c, -0.2, 0.5); p.twist = 0.35 * a; p.sway = 0.25 * b; p.headP = 0.2 * b; p.headY = 0.5 * c; p.headR = 0.3 * a; if (o.spin) { p.rx = TAU * o.spin * t; p.rz = 0.5 * sin(t * 5); p.up = 0.05; }
    p.pLx = 0.09 + 0.05 * b; p.pLy = 0.16 + 0.1 * a; p.pLz = 0.12 + 0.13 * b; p.pLp = 0.7 + 0.5 * a; p.pRx = -0.09 - 0.05 * a; p.pRy = 0.16 - 0.1 * b; p.pRz = 0.12 + 0.13 * a; p.pRp = 0.7 - 0.5 * b; p.fLx = 0.1 + 0.05 * c; p.fLy = 0.16 + 0.08 * b; p.fLz = 0.12 * a; p.fLp = 0.7 + 0.7 * a; p.fRx = -0.1 - 0.05 * a; p.fRy = 0.16 + 0.08 * a; p.fRz = 0.12 * c; p.fRp = 0.7 - 0.7 * c;
    carry(p); wear(p, 'scared', 0.9); p.earB = 0.3 * a; p.earS = 0.4; p.earL = 0.4 * b; p.earR = 0.4 * a; p.lookX = 0.5 * c; p.lookY = 0.5 * b; p.tailUp = 0.4; p.tailC = 0.3 * c; p.tailW = 0.4;          // (whatever happens, he does not let go of the wedge)
  },
  /** thrown through the air: he turns over slowly, stretched out, rowing with everything he has. o.spin turns per second (0.9), o.side */
  thrown(p, m, t, dt, o) {
    const T = m.time, w = T * 19, a = sin(w), b = cos(w * 0.93), s = o.side ?? 0.6; stand(p); p.fs = 1; trunk(p, 0, 0, -0.28 + 0.1 * sin(T * 8), 0.1, 0.5); p.rx = TAU * (o.spin ?? 0.9) * t; p.rz = s * 0.9 * sin(t * 3.1); p.long = 1.05; p.sway = 0.2 * b; p.headP = -0.1; p.headY = 0.3 * sin(T * 7);
    p.pLx = 0.1; p.pLy = 0.2 + 0.09 * a; p.pLz = 0.2 + 0.13 * b; p.pLp = 0.5 + 0.6 * a; p.pRx = -0.1; p.pRy = 0.2 - 0.09 * a; p.pRz = 0.2 - 0.13 * b; p.pRp = 0.5 - 0.6 * a; p.fLx = 0.1; p.fLy = 0.18 + 0.07 * b; p.fLz = -0.3 + 0.15 * a; p.fLp = 1.9 + 0.5 * b; p.fRx = -0.1; p.fRy = 0.18 - 0.07 * b; p.fRz = -0.3 - 0.15 * a; p.fRp = 1.9 - 0.5 * b;
    carry(p); wear(p, 'scared', 1); p.mouth = 0.55; p.tongue = 0.2; p.earS = 0.45; p.earB = 0.1 + 0.3 * b; p.tailUp = 0.1; p.tailC = 0.35 * sin(T * 6); p.tailW = 0.5;
  },
  /** a pancake. o.T: how long he lies there (0.35 s), then he peels off the floor, springs back into shape and stands (o.up = false: stays flat) */
  flat: Object.assign((p, m, t, dt, o) => {
    const T = o.T ?? 0.35, q = o.up === false ? 0 : clamp((t - T) / 0.5), T2 = m.time; if (q >= 1 && after(m, T + 0.5, 0.1)) { ACTS.idle(p, m, t, dt, o); return; } const k = 1 - smooth(q / 0.35), e = q > 0 ? ease.outElastic(q) : 0; stand(p); p.hs = 1 - k;
    trunk(p, -0.04 * k, -0.05 * k, 0.1 * (1 - k), 0, 0.4); p.squash = lerp(0.13 + 0.02 * sin(t * 40) * Math.exp(-9 * t), 1, e); p.up = 0.5 * bump(q, 0.05, 0.5) * 0.3; paws(p, 0.17 * k, 0.03 * k, 0.1 * k, 0, 0.7 * k); hinds(p, 0.2 * k, 0.03 * k, -0.12 * k, 1.4 * k * 0, 0.9 * k);
    p.headP = 0.05; p.nk = 0.42 * (1 - k); p.earS = 0.8 * k; p.earB = 0.3 * k; p.sway = 0.12 * sin(T2 * 31) * bump(q, 0.1, 1); carry(p); wear(p, 'ouch', k); p.eye = lerp(p.eye, 1.4, k); p.pupil = -0.7 * k; p.tongue = 0.8 * k; p.tailUp = 0.02; p.tailS = 0.2;
  }, { enter(m) { m.blinkT = 2; } }),
  /** seeing stars: he sits there, head and eyes going round */
  dazed(p, m, t, dt) {
    const T = m.time, w = T * 4.2, k = smooth(t / 0.25); stand(p); p.hs = 1; tall(p, 0.62 * k, 0.05); p.ika = 1 - k; tuck(p, 0.5); p.aLa = 0.25; p.aRa = 0.25; p.aLe = 0.9; p.aRe = 0.9; p.roll = 0.09 * sin(w * 0.8); p.pitch = 0.06 * cos(w * 0.8); p.sway = 0.18 * sin(w * 0.8 + 0.6); p.twist = 0.15 * cos(w * 0.8);
    p.headP = 0.16 * cos(w) + 0.05; p.headY = 0.4 * sin(w); p.headR = 0.36 * cos(w + 0.5); hinds(p, 0.05, 0, 0.13, -0.35, 0.35); p.tailUp = 0; p.tailS = 0.4 * sin(w * 0.5); carry(p); p.earB = 0.35; p.earS = 0.75; p.earL = 0.3 * sin(w); p.earR = 0.3 * cos(w); p.eye = 0.82; p.lidL = 0.15 + 0.15 * sin(w * 0.5); p.lidR = 0.15 - 0.15 * sin(w * 0.5); p.brow = -0.5; p.browA = 0.2; p.pupil = 0.4; p.lookX = 0.85 * sin(w * 1.7); p.lookY = 0.85 * cos(w * 1.7); p.mouth = 0.25; p.smile = 0.3; p.tongue = 0.7; p.breath = 1.4;
  },
  /**
   * Caught. o.by: 'tail' (hangs head down) or 'scarf' (hangs by the neck of it); the root = the hand that holds him (the game sets rat.tailHeld or rat.scarfHeld to the same
   * point every frame; for the tail: rat.tailHi = 10 = held near its middle, the rest hangs over the hand). He swings after the hand and wriggles; o.calm: 0..1
   */
  caught: Object.assign((p, m, t, dt, o) => {
    // a pendulum under the hand: it lags behind the hand's own movement, and his kicking keeps it going
    const tail = o.by !== 'scarf', T = m.time, w = T * 13, a = sin(w), b = cos(w), live = (1 - (o.calm ?? 0)) * (0.55 + 0.45 * ss(-0.3, 0.3, noise1(T * 0.9 + 3))), h = min(dt, 0.033);
    if (dt > 1e-5) { const c = Math.cos(m.hd), s = Math.sin(m.hd), vx = m.mv.x * c - m.mv.z * s, vz = m.mv.x * s + m.mv.z * c; const ax = clamp((vx - m.spinD) / dt, -90, 90), az = clamp((vz - m.spin0) / dt, -90, 90); m.spinD = vx; m.spin0 = vz; m.swVX += (-42 * m.swX - 2.2 * m.swVX - az * 0.7 + live * 6 * sin(T * 6.1)) * h; m.swVZ += (-42 * m.swZ - 2.2 * m.swVZ + ax * 0.7 + live * 5 * sin(T * 5.3 + 1)) * h; m.swX = clamp(m.swX + m.swVX * h, -1.1, 1.1); m.swZ = clamp(m.swZ + m.swVZ * h, -1.1, 1.1); }
    stand(p); p.fs = 1; p.pitch = m.swX; p.roll = m.swZ;
    if (tail) {
      const L = o.len ?? 1.0, curl = 0.35 + 0.55 * live * ss(-0.1, 0.8, sin(T * 2.3)); trunk(p, 0, 0, curl, -0.2, 0.5); p.rx = 1.45 + 0.12 * a * live; p.up = -(L + 0.84); p.twist = 0.5 * live * b; p.sway = 0.3 * live * a; p.headP = -0.75 - 0.3 * curl; p.headY = 0.5 * sin(T * 3.1); p.headR = 0.25 * a * live;
      p.pLx = 0.04; p.pLy = 0.13 + 0.09 * a; p.pLz = 0.16 + 0.12 * b; p.pLp = 0.5 + 0.4 * a; p.pRx = -0.04; p.pRy = 0.13 - 0.09 * a; p.pRz = 0.16 - 0.12 * b; p.pRp = 0.5 - 0.4 * a; p.fLx = 0.05; p.fLy = 0.12 + 0.07 * b; p.fLz = 0.05 + 0.13 * a; p.fLp = 0.6 + 0.6 * b; p.fRx = -0.05; p.fRy = 0.12 - 0.07 * b; p.fRz = 0.05 - 0.13 * a; p.fRp = 0.6 - 0.6 * b; p.earB = 0.3; p.earS = 0.6; p.tailUp = 0;
    } else {
      const L = o.len ?? 0.42; trunk(p, 0, 0, 0.3 + 0.25 * live * sin(T * 3.1), -0.15, 0.5); p.rx = -1.18 + 0.1 * a * live; p.up = -(L + 0.52); p.twist = 0.4 * live * a; p.sway = 0.25 * live * b; p.headP = 1.0; p.headY = 0.35 * sin(T * 2.7); p.headR = 0.15 * b * live; p.ika = 0; p.aLp = 2.1 + 0.25 * a * live; p.aRp = 2.1 - 0.25 * a * live; p.aLa = -0.15; p.aRa = -0.15; p.aLe = 2.0; p.aRe = 2.0; p.gripL = p.gripR = 0.9;
      p.fLx = 0.03; p.fLy = 0.05 + 0.1 * a; p.fLz = 0.1 + 0.17 * b; p.fLp = 0.9 + 0.6 * a; p.fRx = -0.03; p.fRy = 0.05 - 0.1 * a; p.fRz = 0.1 - 0.17 * b; p.fRp = 0.9 - 0.6 * a; p.tailUp = -0.5; p.tailC = 0.3 * a; p.tailS = 0.5 * b;
    }
    carry(p); wear(p, live > 0.7 ? 'strain' : 'scared', 0.85); p.pant = 0.7; if (!tail) { p.cheek = 0.7; p.pupil = -0.4; }
  }, { enter(m) { m.swX = m.swZ = 0; m.swVX = m.swVZ = 0; m.spinD = m.spin0 = 0; m.bump(1.5); } }),
  /** a belly flop into something soft: it is all over him (rat.mess goes up by itself; colour: rat.uni.uMess), he lifts his head, blinks, spits. Then: setState('shake') */
  splash: Object.assign((p, m, t, dt, o) => {
    const k = 1 - smooth((t - 0.75) / 0.35), T = m.time, sp = bump(t, 0.62, 0.8) + bump(t, 0.86, 1.0); if (o.mess !== 0) m.mess = max(m.mess, (o.mess ?? 1) * smooth(t / 0.06)); stand(p); p.hs = 1; trunk(p, -0.1 * k, -0.12 * k + 0.05 * (1 - k), 0.05, 0, 0.4); p.squash = 1 - 0.36 * Math.exp(-7 * t) * cos(t * 22) - 0.12 * k; paws(p, 0.14 * k, 0.02 * k, 0.08 * k, 0, 0.6 * k); hinds(p, 0.17 * k, 0.03 * k, -0.2 * k, 1.2 * k, 0.8 * k);
    p.headP = lerp(0.3, -0.12, smooth((t - 0.3) / 0.25)); p.nk = 0.1 + 0.4 * smooth((t - 0.3) / 0.25); p.headR = 0.1 * sin(T * 9) * (1 - k); p.earS = 0.8 * k; p.earB = 0.2 + 0.4 * k; carry(p); wear(p, 'ouch', 1 - 0.75 * smooth((t - 0.35) / 0.2)); p.eye = t < 0.4 ? 0 : 0.95 + 0.3 * sin(T * 3); p.mouth = 0.6 * sp + 0.1; p.tongue = 0.9 * sp; p.cheek = 1.0 * bump(t, 0.5, 0.66); p.tailUp = 0.05;
  }, { enter(m) { m.bump(1.5); } }),
  /** shakes himself dry and clean like a dog, from the nose back to the tail (o.T: 0.8 s; rat.wet, rat.mess and rat.flour go down with it) */
  shake(p, m, t, dt, o) {
    const T = o.T ?? 0.8, k = win(t, 0.02, T, 0.12), w = t * TAU * 6.5; ACTS.idle(p, m, t, dt, o); if (t < T) { const f = Math.exp(-3.4 * dt / T); m.wet *= f; m.mess *= f; m.flour *= f; } if (after(m, T, 0.1)) return;
    trunk(p, 0.0, -0.01, 0.05, 0, 0.4); p.hs = 1 - 0.6 * k; p.headR = 0.95 * sin(w) * k; p.headP = 0.14 * k; p.headY = 0.1 * cos(w) * k; p.twist = 0.55 * sin(w - 0.9) * k; p.sway = 0.42 * sin(w - 1.5) * k; p.hipX = 0.03 * sin(w - 2.3) * k; p.rz = 0.2 * sin(w - 1.2) * k; p.tailS = 0.9 * sin(w - 3) * k; p.tailUp = 0.2 * k; p.pLx += 0.05 * k; p.pRx -= 0.05 * k; p.fLx += 0.05 * k; p.fRx -= 0.05 * k;
    p.earS = 0.25 * k + 0.5 * sin(w - 0.5) * k; p.earL = 0.6 * sin(w - 0.6) * k; p.earR = -0.6 * sin(w - 0.6) * k; p.eye = lerp(p.eye, 0, k); p.squint = k; p.cheek = 0.7 * sin(w - 0.4) * k; p.mouth = 0.15 * k; p.whis = -0.3 * k;
  },

  // ================================================================================================ standing still
  /** at rest on all fours: breathing, looking about, the nose working; now and then he washes his face, or sits up for a better look */
  idle(p, m, t, dt) {
    const T = m.time + m.seed; stand(p); p.hs = 1; feet(p, m, dt); const sniff = ss(0.25, 0.6, noise1(T * 0.42 + 5.3)), look = noise1(T * 0.55 + 2.2), b = sin(m.breathe), up = ss(0.42, 0.62, noise1(T * 0.21 + 9.1)) * ss(1, 2, t);
    trunk(p, -0.01 + 0.004 * b, 0.035 + 0.025 * sniff + 0.004 * b, 0.1 - 0.1 * sniff, -0.03, 0.4); p.ch = -0.14 - 0.08 * sniff; p.nk = 0.72 + 0.15 * sniff; p.twist = 0.12 * look; p.sway = 0.05 * noise1(T * 0.3); p.hipX = 0.014 * noise1(T * 0.33 + 7);
    p.headP = 0.08 - 0.3 * sniff + 0.035 * sin(T * 12) * sniff; p.headY = 0.62 * look * (1 - 0.5 * sniff); p.headR = 0.12 * noise1(T * 0.37 + 40); p.nz = 0.02 * sniff; p.nose = 0.25 + 0.75 * sniff; p.whis = 0.5 * sniff; p.earY = 0.2 * noise1(T * 0.5 + 70); p.lookX = 0.7 * look; p.tailUp = 0.05; p.tailS = 0.3 * noise1(T * 0.25 + 3); wear(p, 'calm', 0.5); p.earB = 0.02 - 0.26 * sniff; carry(p);
    if (up > 0.002) { copyPose(TP, p); tall(TP, 0.92, 0.1); TP.headP = -0.1; TP.whis = 0.5; mixPose(p, p, TP, up); }
  },
  /** a plain stand (for tests and for scenes that write everything themselves) */
  rest(p) { stand(p); p.hs = 1; },
};
/** the picture on the poster */
function heroPose(p, T) {
  stand(p); p.fs = 1; p.hs = 0.8; trunk(p, 0, 0, -0.34, 0.16, 0.5); p.rx = -0.3; p.long = 1.08; p.squash = 0.98; p.pLx = 0.05; p.pLy = 0.27; p.pLz = 0.33; p.pLp = 0.35; p.pRx = -0.03; p.pRy = 0.16; p.pRz = 0.27; p.pRp = 0.6; p.fLx = 0.05; p.fLy = 0.13; p.fLz = -0.5; p.fLp = 2.5; p.fRx = -0.06; p.fRy = 0.2; p.fRz = -0.42; p.fRp = 2.3; p.sway = 0.06 * sin(T * 3);
  p.headP = -0.08; p.nk = 0.3; p.nz = 0.03; carry(p); wear(p, 'brave', 0.8); p.eye = 1.15; p.earB = 0.15; p.earS = 0.2; p.earY = -0.2; p.tailUp = 0.1; p.tailC = 0.15; p.tailW = 0.5; p.whis = -0.3; return p;
}
void track; void hinds;
