// HIT, BUT NOT OUT: what a blow does to him in the half second before he is running again. Laid over whatever pose he is in (Mouse.override).
//   spin: he ran into something that stands there - spun round into the next line    trip: something low - head over heels across it
//   bonk: something at head height - his head knocked back, down flat, under it      flat: something came down ON him - a pancake ... boing
//   fling: thrown up and forwards, tumbling                                          squeeze: caught in a fist - and out of it like wet soap
import { POSES, POSE_KEYS, makePose } from '../world/mouse.js';
import { clamp, lerp, smooth, ease } from '../engine/util.js';
const TP = makePose(), TAU = Math.PI * 2;
const win = (t, a, b, up = 0.1, down = 0.1) => smooth((t - a) / up) * (1 - smooth((t - (b - down)) / down));
export const HURT = {
  spin: { dur: 0.62, speed: (t) => (t < 0.07 ? -0.45 : lerp(0.25, 1, smooth((t - 0.12) / 0.45))) },
  trip: { dur: 0.6, speed: (t) => lerp(0.62, 1, smooth((t - 0.3) / 0.3)) },
  bonk: { dur: 0.66, speed: (t) => (t < 0.09 ? -0.5 : lerp(0.2, 1, smooth((t - 0.16) / 0.4))) },
  flat: { dur: 0.85, speed: (t) => (t < 0.3 ? 0.1 : lerp(0.1, 1, smooth((t - 0.3) / 0.4))), squash: (t) => (t < 0.3 ? 0.12 : lerp(0.12, 1, ease.outElastic(clamp((t - 0.3) / 0.45)))) },
  fling: { dur: 0.75, speed: (t) => lerp(1.35, 1, smooth(t / 0.6)) },
  squeeze: { dur: 0.7, speed: (t) => (t < 0.25 ? 0.05 : t < 0.5 ? 1.5 : 1), squash: (t) => (t < 0.25 ? 1 - 0.35 * Math.sin((t / 0.25) * Math.PI * 0.5) : lerp(1.3, 1, smooth((t - 0.25) / 0.3))) },
};
export function hurtPose(p, st, time) {
  const t = st.t, how = st.how;
  if (how === 'trip' || how === 'fling') {
    const D = how === 'trip' ? 0.46 : 0.6, u = clamp(t / D), k = win(u, 0, 1, 0.14, 0.2); POSES.tumble(TP, time); for (const key of POSE_KEYS) p[key] = lerp(p[key], TP[key], k);
    p.pitch = u < 1 ? TAU * ease.inOutQuad(u) : 0; p.squash = lerp(p.squash, 0.92, k);
  } else if (how === 'spin') {
    const u = clamp(t / 0.44), k = 1 - smooth(t / 0.62), kb = Math.exp(-9 * t); if (u < 1) p.yaw += (st.side || 1) * TAU * ease.outCubic(u);
    p.roll += -(st.side || 1) * 0.35 * k; p.squash *= 1 - 0.25 * kb; p.earS += 0.4 * k; p.eye = lerp(p.eye, 1.45, k); p.brow -= 0.5 * k; p.headP -= 0.4 * kb;
  } else if (how === 'bonk') {
    const k = 1 - smooth((t - 0.25) / 0.4), kb = Math.exp(-8 * t); p.pitch -= 0.55 * kb; p.headP -= 0.9 * kb; p.eye = lerp(p.eye, 1.4, k); p.earB += 0.5 * k; p.brow -= 0.4 * k;
  } else {
    const k = 1 - smooth((t - 0.45) / 0.4); p.eye = lerp(p.eye, 1.6, k); p.brow -= 0.6 * k; p.earS += 0.5 * k; p.headR += 0.25 * k * Math.sin(t * 34); p.roll += 0.12 * k * Math.sin(t * 29);
  }
}
