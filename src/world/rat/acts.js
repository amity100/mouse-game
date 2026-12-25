// WHAT HE CAN DO. A state writes his whole pose for this moment: STATES.name(p, m, t, dt, o)
//   p: the pose to write (pose.js), m: the rat (m.I = this frame's inputs), t: seconds in this state, o: the options given to setState
import { clamp, lerp, smooth, ss, noise1, TAU } from '../../engine/util.js';
import { POSES, stand, carry, trunk, rear, tuck, track } from './pose.js';
import { wear } from './face.js';

/** the feet where the gait has them (planted), whatever the body above them does */
export function feet(p, m, dt, hold = false) { const I = m.I, g = m.gait; _g.v = I.v; _g.vx = I.vx; _g.w = I.w; _g.dz = I.dz; _g.dx = I.dx; _g.da = I.da; _g.k = I.k; _g.slip = Math.max(I.slip, m.scrab); _g.hold = hold; g.step(dt, _g); for (let i = 0; i < 4; i++) g.put(p, i); }
const _g = { v: 0, vx: 0, w: 0, dz: 0, dx: 0, da: 0, k: 1, slip: 0, hold: false };

export const STATES = {
  /** at rest on all fours: breathing, looking about, the nose working; now and then up on his haunches for a better look */
  idle(p, m, t, dt) {
    const T = m.time + m.seed; stand(p); p.hs = 1; feet(p, m, dt);
    const sniff = ss(0.25, 0.6, noise1(T * 0.42 + 5.3)), look = noise1(T * 0.55 + 2.2), b = Math.sin(m.breathe), up = ss(0.42, 0.62, noise1(T * 0.21 + 9.1));
    trunk(p, -0.01 + 0.004 * b, 0.035 + 0.025 * sniff + 0.004 * b, 0.1 - 0.1 * sniff, -0.03, 0.4); p.ch = -0.14 - 0.08 * sniff; p.nk = 0.72 + 0.15 * sniff; p.twist = 0.12 * look; p.sway = 0.05 * noise1(T * 0.3); p.hipX = 0.014 * noise1(T * 0.33 + 7);
    p.headP = 0.08 - 0.3 * sniff + 0.035 * Math.sin(T * 12) * sniff; p.headY = 0.62 * look * (1 - 0.5 * sniff); p.headR = 0.12 * noise1(T * 0.37 + 40); p.nz = 0.02 * sniff;
    p.nose = 0.25 + 0.75 * sniff; p.whis = 0.5 * sniff; p.earB = 0.02 - 0.16 * sniff; p.earY = 0.2 * noise1(T * 0.5 + 70); p.lookX = 0.7 * look; p.tailUp = 0.05; p.tailS = 0.3 * noise1(T * 0.25 + 3); p.tailC = 0.0; wear(p, 'calm', 0.5); p.earB -= 0.1 * sniff;
    if (up > 0.002) { rear(p, up * 0.9); p.headP = lerp(p.headP, -0.1, up); }
    carry(p);
  },
  /** running at whatever speed the game says: standing, creeping, trotting, galloping, flat out */
  run(p, m, t, dt) {
    const I = m.I; _g.v = I.v; _g.vx = I.vx; _g.w = I.w; _g.dz = I.dz; _g.dx = I.dx; _g.da = I.da; _g.k = I.k; _g.slip = Math.max(I.slip, m.scrab); _g.hold = false; m.gait.step(dt, _g); m.gait.pose(p, _g, m.time + m.seed); carry(p);
    // braking: the rump goes down, the forelegs are braced
    const br = m.brk = lerp(m.brk, clamp(-(I.acc + 9) / 22), 1 - Math.exp(-18 * dt)); if (br > 0.01) { p.hipY -= 0.09 * br; p.pelvis -= 0.22 * br; p.lean += 0.25 * br; p.headP -= 0.05 * br; p.tailUp += 0.35 * br; p.earB -= 0.3 * br; p.pLz += 0.05 * br; p.pRz += 0.05 * br; }
  },
  air(p, m) { POSES.air(p, m.I.u, m.I.vy); }, slide(p, m) { POSES.slide(p, m.I.u); }, freeze(p, m) { POSES.freeze(p, m.time); }, reach(p, m) { POSES.reach(p, m.time, m.I.reach); }, grab(p, m, t) { POSES.grab(p, m.time, clamp(t / 0.4)); }, tumble(p, m) { POSES.tumble(p, m.time); }, dazed(p, m) { POSES.dazed(p, m.time); }, hero(p, m) { POSES.hero(p, m.time); },
  rest(p) { stand(p); p.hs = 1; },
};
void smooth; void TAU; void tuck; void track;
