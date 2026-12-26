// The baby: a year old, round, a head as heavy as the rest of him, delighted. Nobody has recorded one, so he is made by hand (keyed.mjs) on his own small rig: every slap of a hand and every
// knee has its place on the floor, the trunk rides on what carries him just then, and the head follows on a soft neck.
import { book, mq, FPS } from './kit.mjs';
import { keyed, track } from '../keyed.mjs';
import { RIGS } from '../rig.mjs';
const clip = book('baby.mjs'), { lerp, ss, clamp, smooth } = mq, RIG = RIGS.baby, V = 9, T = 0.48, STRIDE = V * T;
const joy = { mouth: [[0, 0.75]], brow: [[0, 0.1]], eye: [[0, 1.15]] };

// ---------------------------------------------------------------------------------------------------------------- on all fours
/**
 * One hand or knee: stands = [[from, to, x, z], ...] seconds and places in the world; in between it swings over. up(u, i): how high (u 0..1 through the swing), way(u): how far on.
 * Returns t -> { x, z, y, on (0..1), u (-1 while it stands), i }
 */
const limb = (stands, up, way) => (t) => {
  let i = 0; while (i < stands.length - 1 && t >= stands[i + 1][0]) i++; const a = stands[i], b = stands[i + 1]; if (t <= a[1] || !b) return { x: a[2], z: a[3], y: 0, on: 1, u: -1, i };
  const u = (t - a[1]) / (b[0] - a[1]), k = way(u); return { x: lerp(a[2], b[2], k), z: lerp(a[3], b[3], k), y: up(u, i), on: 0, u, i };
};
/** the steps of a steady crawl: from cycle n0 to n1, landing at phase p of each, standing for a part `duty` of it, `mid` ahead of the hips in the middle of its stand */
const steps = (n0, n1, p, duty, x, mid, vary = () => [0, 0]) => { const r = []; for (let n = n0; n <= n1; n++) { const on = (n + p) * T, [dx, dz] = vary(((n % 4) + 4) % 4); r.push([on, on + duty * T, x + dx, V * (on + duty * T / 2) + mid + dz]); } return r; };
/** weight on a limb as it is felt: it comes on and goes off within a few hundredths of a second */
const load = (L, t, w = 0.05) => { let s = 0; for (let k = -2; k <= 2; k++) s += L(t + k * w / 2).on; return s / 5; };
/**
 * The whole of him over his four limbs. o: { dur, loop, at(t): how far the crawl has come (world z of the hips), H: [left, right hand], K: [knees], add(t): { rear, pitch, dip, z, face: [p, y, r] } }
 */
function fours(o) {
  const TH = RIG.thigh, add = o.add || (() => ({})), cache = new Map(), kneeY = 0.6;
  const pose = (t) => {
    let c = cache.get(t); if (c) return c; const A = add(t) || {}, z0 = o.at(t), k = o.K.map((L) => L(t)), h = o.H.map((L) => L(t)), wk = o.K.map((L) => load(L, t)), wh = o.H.map((L) => load(L, t));
    // the rump goes over to the side that carries, and turns with the knees; its height is what the standing thighs make it
    const sway = 0.3 * (load(o.K[0], t - 0.03, 0.12) - load(o.K[1], t - 0.03, 0.12)) + (A.x || 0), yaw = clamp((k[1].z - k[0].z) * 0.1, -0.3, 0.3), hz = z0 + (A.z || 0), jx = 0.8 * Math.cos(yaw), jz = 0.8 * Math.sin(yaw);
    const high = [0, 1].map((s) => { const g = s ? -1 : 1, dx = k[s].x - (sway + g * jx), dz = k[s].z - (hz - g * jz - 0.3); return kneeY + Math.sqrt(Math.max(1.1, TH * TH - dx * dx - dz * dz)); }), tot = wk[0] + wk[1] + 1e-3, mean = (high[0] * wk[0] + high[1] * wk[1]) / tot;
    const yl = lerp(mean - 0.1, high[0], clamp(wk[0])), yr = lerp(mean - 0.1, high[1], clamp(wk[1])), roll = Math.asin(clamp((yl - yr) / 1.6, -0.35, 0.35)) * 57.3, hy = (yl + yr) / 2 + (A.dip || 0);
    const cy = clamp((h[1].z - h[0].z) * -0.055, -0.3, 0.3) * 57.3, cr = (wh[0] - wh[1]) * 5.5, bump = o.H.reduce((s, L) => { const q = t - lastOn(L, t); return s + (q >= 0 && q < 0.2 ? Math.sin(Math.min(1, q / 0.05) * Math.PI / 2) * (1 - ss(0.05, 0.2, q)) : 0); }, 0);
    let low = 0; for (const x of [0, 1]) { const g = x ? -1 : 1, y = hy + g * 0.8 * Math.sin(roll / 57.3), dx = k[x].x - (sway + g * jx), dz = k[x].z - (hz - g * jz - 0.3), d2 = TH * TH - dx * dx - dz * dz; if (k[x].on && d2 > 0) low = Math.max(low, 0.52 - (y - Math.sqrt(d2))); }
    c = { k, h, wk, wh, hips: [sway, hy + low, hz], pel: [86 + (A.pitch || 0), yaw * 57.3 + (A.yaw || 0), roll], chest: [75 + bump * 3.5 + (A.pitch || 0) + (A.rear || 0), cy + (A.yaw || 0) + (A.twist || 0), cr + (A.roll || 0)], bump, A }; cache.set(t, c); return c;
  };
  const K = { hips: (t) => { const p = pose(t); return [p.hips[0], p.hips[1], p.hips[2] - o.root(t)]; }, pelvis: (t) => pose(t).pel, chest: (t) => pose(t).chest };
  K.face = (t) => { const p = pose(t), f = p.A.face || [0, 0, 0]; return [-4 + p.bump * 5 + f[0], p.chest[1] * 0.25 + f[1], -p.hips[0] * 16 + f[2]]; };
  for (const s of [0, 1]) {
    const S = s ? 'R' : 'L', g = s ? -1 : 1;
    // towards the end of its stand the shoulder is ahead of the hand: the heel of the hand comes up, he leans on his fingers
    const lean = (t) => { const p = pose(t), a = Math.atan2(p.hips[2] + 3.36 - g * 1.3 * Math.sin(p.chest[1] / 57.3) - p.h[s].z, 2.75) * 57.3; return -clamp(a + 6, 0, 45); }, tipAt = (t, h) => (h.u < 0 ? lean(t) : tipOf(h.u)[0] + lean(t) * (1 - ss(0, 0.3, h.u)));
    K['hand' + S] = (t) => { const p = pose(t), h = p.h[s], q = p.A['hand' + S], a = h.u < 0 ? -lean(t) / 57.3 : 0, b = [h.x, 0.24 + h.y + 0.4 * Math.sin(a), h.z - o.root(t) + 0.4 * (1 - Math.cos(a))]; if (h.u >= 0) b[1] += 0.4 * Math.sin(-lean(t) / 57.3) * (1 - ss(0, 0.3, h.u)); if (!q || q[3] <= 0) return b; return b.map((v, c) => lerp(v, c === 2 ? q[2] - o.root(t) : q[c], q[3])); };
    K['turn' + S] = (t) => { const p = pose(t), h = p.h[s], q = p.A['turn' + S], b = h.u < 0 ? [10, tipAt(t, h), 0] : [10 - 6 * Math.sin(h.u * Math.PI), tipAt(t, h), 10 * Math.sin(h.u * Math.PI)]; return q ? b.map((v, c) => lerp(v, q[c], q[3])) : b; };
    K['elb' + S] = (t) => { const q = pose(t).A['elb' + S]; return q ? [0.5, 0, 0.85].map((v, c) => lerp(v, q[c], q[3])) : [0.5, 0, 0.85]; };
    // the shin lies on the floor behind the knee, the foot trails; as the knee is pulled forward the foot kicks up a little and comes down after it
    K['foot' + S] = (t) => { const p = pose(t), k = p.k[s], j = joint(p, s), late = o.K[s](t - 0.045), lift = (late.u < 0 ? 0 : Math.sin(Math.PI * late.u ** 0.85)) * 0.62 + (p.A['kick' + S] || 0), kn = kneePlace(j, [k.x, kneeY + k.y, k.z]), out = 0.24 * g, a = [kn[0] + out, kn[1] - 0.14 + lift, kn[2] - Math.sqrt(Math.max(0.2, RIG.shin ** 2 - out * out - (lift - 0.14) ** 2))]; return [a[0], a[1], a[2] - o.root(t), 158 - lift * 22, -8]; };
    K['pole' + S] = (t) => { const p = pose(t), k = p.k[s], j = joint(p, s), kn = kneePlace(j, [k.x, kneeY + k.y, k.z]), a = K['foot' + S](t), m = [(j[0] + a[0]) / 2, (j[1] + a[1]) / 2, (j[2] + a[2] + o.root(t)) / 2]; return [kn[0] - m[0], kn[1] - m[1], kn[2] - m[2]]; };
  }
  const joint = (p, s) => { const g = s ? -1 : 1, y = p.pel[1] / 57.3, r = p.pel[2] / 57.3; return [p.hips[0] + g * 0.8 * Math.cos(y) + 0.3 * Math.sin(y) * -1, p.hips[1] + g * 0.8 * Math.sin(r), p.hips[2] - g * 0.8 * Math.sin(y) - 0.3]; };
  const kneePlace = (j, k) => { const d = [k[0] - j[0], k[1] - j[1], k[2] - j[2]], l = Math.hypot(...d) || 1; return j.map((v, c) => v + d[c] / l * TH); };
  const m = keyed('baby', o.dur, K, { loop: o.loop, fours: true, loose: { head: [2.7, 0.42] }, neck: 0.5, split: 0.5, marks: o.marks });
  for (let f = 0; f < m.n; f++) m.root.set([0, o.root(f / FPS), 0], f * 3); m.meta.rooted = true; if (o.loop) m.meta.travel = V; return m;
}
const lastOn = (L, t) => { const s = L(t); if (s.on) { let a = t, st = 0.01; while (st < 0.3 && L(t - st).on) st += 0.01; a = t - st; return a; } return -9; };
/** fingers: they trail as the hand comes off, reach up before it lands, and slap down */
const tipOf = track([[0, 0], [0.18, -42], [0.42, -38], [0.7, 14], [0.9, 16], [1, 0]]), one = (f) => (u) => f(u)[0];
const lift = one(track([[0, 0], [0.2, 0.55], [0.5, 1], [0.72, 0.9], [1, 0, 'hit']])), reach = one(track([[0, 0], [0.22, 0.12], [0.62, 0.8], [0.84, 1.03], [1, 1]])), drag = one(track([[0, 0], [0.3, 0.8], [0.6, 1], [1, 0, 'hit']])), pull = one(track([[0, 0], [0.5, 0.5], [0.85, 0.98], [1, 1]]));
const HANDS = (n0, n1, wild = [1.0, 1.35, 0.9, 1.15]) => [limb(steps(n0, n1, 0.5, 0.6, 1.25, 3.2, (n) => [[0, 0.12, -0.08, 0.05][n], [0, 0.1, -0.05, 0.08][n]]), (u, i) => lift(u) * 0.95 * wild[((i % 4) + 4) % 4], reach), limb(steps(n0, n1, 0, 0.6, -1.25, 3.2, (n) => [[-0.06, 0.05, -0.12, 0][n], [0.06, -0.04, 0.1, 0][n]]), (u, i) => lift(u) * 0.95 * wild[(((i + 2) % 4) + 4) % 4], reach)];
const KNEES = (n0, n1) => [limb(steps(n0, n1, 0.1, 0.58, 0.88, 0.1), (u) => drag(u) * 0.26, pull), limb(steps(n0, n1, 0.6, 0.58, -0.88, 0.1), (u) => drag(u) * 0.26, pull)];

clip('baby_crawl', { local: true, tags: ['crawl', 'gait', 'baby'], low: false, feet: false, calm: false, face: joy, grip: { L: [[0, 'flat']], R: [[0, 'flat']] }, desc: 'crawls quickly, head up, hands slapping on the floor, the seat swinging from side to side' }, () => {
  // four strides, none quite like the other: the second hand comes down harder, in the third he throws his head up
  const cry = track([[0, 0, 0, 0], [0.5, 0, 6, 2], [0.95, 2, -7, -2], [1.3, -11, 2, 3], [1.55, -6, 5, 0], [1.92, 0, 0, 0]], 4 * T); return fours({ dur: 4 * T, loop: true, at: (t) => V * t, root: (t) => V * t, H: HANDS(-3, 8), K: KNEES(-3, 8), add: (t) => ({ face: cry(t), z: 0 }) });
});

/**
 * Out of the crawl (from the moment the right hand has just come down) she rears up on the other hand, the left one goes up beside her head, a moment - and down it comes, flat, far in front of her;
 * the crawl takes itself up again from there. HIT: the slap. BACK: from then on the steps are those of baby_crawl again
 */
const HIT = 0.46, BACK = 0.84, AT = track([[0, 0], [0.12, 0.95], [0.3, 1.6], [HIT, 2.6], [0.62, 3.8], [BACK, 5.55]]), GO = 5.55;
const slap = (wild = 1) => {
  const after = (S) => S.map(([a, b, x, z]) => [a + BACK, b + BACK, x, z + GO]), z = AT(HIT)[0] + 5.35, dur = BACK + 2 * T, at = (t) => (t < BACK ? AT(t)[0] : GO + V * (t - BACK));
  const HL = [[-1, 0.048, 1.3, 2.42], [HIT, BACK + 0.06, 1.05, z], ...after(steps(0, 3, 0.5, 0.6, 1.25, 3.2))], HR = [[-1, 0.5, -1.31, 4.55], ...after(steps(0, 3, 0, 0.6, -1.25, 3.2))];
  const KL = [[-1, -0.154, 0.88, -2.54], [0.048, 0.56, 0.9, 1.78], ...after(steps(0, 3, 0.1, 0.58, 0.88, 0.1))], KR = [[-1, 0.09, -0.88, -0.38], [0.3, 0.5, -0.95, 2.1], [BACK - 0.19, BACK + 0.086, -0.9, GO - 0.38], ...after(steps(0, 3, 0.6, 0.58, -0.88, 0.1))];
  const up = track([[0, 0, 0, 0, 0], [0.1, -2, 3, 6, 2], [0.24, -13 * wild, 9, 17, 3], [0.33, -15 * wild, 10, 19, 3], [0.41, 2, -4, 4, 0], [HIT, 9, -13, -9, -1, 'hit'], [0.56, 7, -10, -6, 0], [0.74, 0, -2, 0, 0], [dur, 0, 0, 0, 0]]), ahead = track([[0, 0], [0.24, -0.45], [0.33, -0.5], [HIT, 0.5], [0.6, 0.3], [BACK, 0]]);
  const face = track([[0, 0, 0, 0], [0.24, -13, 5, 6], [0.34, -10, 8, 9], [0.42, 6, 4, 2], [HIT, 14, 2, -4], [0.56, 8, 4, -5], [0.74, -9, 0, 3], [1.05, -3, -4, 2], [dur, 0, 0, 0]]);
  const hand = track([[0.05, 1.3, 0.6, 2.44], [0.13, 1.85, 2.5, 4.3], [0.23, 2.6, 5.6 * wild ** 0.5, 5.3], [0.33, 2.45, 6.35 * wild ** 0.5, 5.6], [0.4, 1.7, 5.0, 7.5], [HIT, 1.05, 0.24, z, 'hit']]), turn = track([[0.05, 10, -30, 0], [0.13, 4, -20, 20], [0.23, -6, 66, 0], [0.33, -4, 84, 0], [0.4, 2, 62, 0], [HIT, 8, 2, 0, 'hit']]);
  const m = fours({ dur, at, root: at, H: [limb(HL, () => 0, reach), limb(HR, (u) => lift(u) * 1.0, reach)], K: [limb(KL, (u) => drag(u) * 0.24, pull), limb(KR, (u) => drag(u) * 0.24, pull)], marks: { hold: 0.33, hit: HIT }, add: (t) => {
    const u = up(t), w = t > 0.05 && t < HIT ? smooth((t - 0.05) / 0.05) : 0; return { rear: u[0], twist: u[1], roll: u[2], yaw: u[3], z: ahead(t)[0], dip: t < HIT ? 0 : -0.12 * Math.max(0, 1 - (t - HIT) / 0.12), face: face(t), handL: [...hand(t), w], turnL: [...turn(t), w], elbL: [1, -0.1, 0.05, w] }; } });
  return m;
};
const squeal = { mouth: [[0, 0.7], [0.2, 0.35], [0.36, 0.5], [0.46, 1.15], [0.8, 0.9], [1.4, 0.75]], brow: [[0, 0.1], [0.3, -0.3], [0.5, 0.2]], eye: [[0, 1.15], [0.3, 1.45], [0.47, 0.8], [0.8, 1.2]] };
clip('baby_slap_l', { local: true, tags: ['baby_slap', 'baby', 'attack', 'low'], hands: 'L', feet: false, calm: false, face: squeal, grip: { L: [[0, 'flat'], [0.1, 'open'], [0.44, 'flat']], R: [[0, 'flat']] }, then: 'baby_crawl@0', desc: 'out of the crawl: rears up, the left hand high, and slaps it down flat in front of her; crawls on' }, () => slap(1));
clip('baby_slap_r', { local: true, tags: ['baby_slap', 'baby', 'attack', 'low'], hands: 'R', feet: false, calm: false, face: squeal, grip: { R: [[0, 'flat'], [0.1, 'open'], [0.44, 'flat']], L: [[0, 'flat']] }, then: 'baby_crawl@0.24', desc: 'the same with the right hand, still higher' }, () => { const m = slap(1.2).mirror(); m.meta.src = 'by hand'; return m; });

// ---------------------------------------------------------------------------------------------------------------- sitting on the floor
/** tracks in the place of the clip's start; root: [[t, z], ...] how far he himself goes */
function act(dur, root, K, o = {}) {
  const R = track(root), T = {}; for (const [k, v] of Object.entries(K)) T[k] = typeof v === 'function' ? v : track(v, o.loop ? dur : 0);
  for (const k of ['hips', 'handL', 'handR', 'footL', 'footR']) if (T[k]) { const g = T[k]; T[k] = (t) => { const v = g(t); v[2] -= R(t)[0]; return v; }; }
  const m = keyed('baby', dur, T, { split: 0.5, neck: 0.5, loose: { head: [2.6, 0.45], hands: [3.6, 0.55] }, ...o }); for (let f = 0; f < m.n; f++) m.root.set([0, R(f / FPS)[0], 0], f * 3); m.meta.rooted = true; return m;
}
const SEAT = 1.15, still = [[0, 0]];
/** the legs of somebody who sits: soles up and out, knees a little up; kick: [[t, left, right], ...] how far the feet come off the floor */
const legs = (z = 0, kick = [[0, 0, 0]], dur = 0) => { const k = track(kick, dur), r = {}; for (const s of [0, 1]) { const S = s ? 'R' : 'L', g = s ? -1 : 1; r['foot' + S] = (t) => { const u = k(t)[s]; return [g * (1.95 - 0.1 * s - u * 0.15), 0.55 + u * 0.75, z + 2.85 - 0.12 * s - u * 0.25, -42 - u * 14, 26 - u * 8]; }; r['pole' + S] = () => [g * 0.8, 0.6, 0.2]; } return r; };

clip('baby_sit', { local: true, tags: ['baby_sit', 'baby', 'idle', 'seated'], low: false, feet: false, calm: false, desc: 'sits on the floor, enchanted: flaps her arms, bounces, reaches out with opening and closing fists, puts her hand in her mouth',
  face: { mouth: [[0, 0.35], [0.5, 1.0], [1.6, 0.85], [2.2, 0.4], [3.1, 0.6], [3.7, 0.45], [4.8, 0.3], [5.6, 0.35]], brow: [[0, -0.15], [0.5, -0.45], [1.7, -0.1], [2.3, -0.35], [3.7, -0.5], [5.6, -0.15]], eye: [[0, 1.2], [0.5, 1.4], [1.5, 1.15], [2.3, 1.4], [3.7, 1.35], [5.6, 1.2]] },
  grip: { L: [[0, 'relax'], [0.45, 'open'], [1.75, 'fist'], [2.0, 'open'], [2.3, 'fist'], [2.6, 'open'], [2.95, 'fist'], [3.3, 'relax'], [4.2, 'open'], [4.7, 'relax']], R: [[0, 'relax'], [0.4, 'open'], [1.65, 'fist'], [1.9, 'open'], [2.2, 'fist'], [2.5, 'open'], [3.0, 'relax'], [3.5, 'claw'], [5.0, 'relax']] } }, () => act(5.6, still, {
  hips: [[0, 0, SEAT, 0], [0.42, 0.05, SEAT - 0.04, 0], [0.6, 0.05, SEAT + 0.2, 0.05], [0.74, 0.05, SEAT - 0.05, 0.05, 'hit'], [0.86, 0.04, SEAT, 0.05], [1.02, 0.03, SEAT + 0.16, 0.08], [1.15, 0.02, SEAT - 0.04, 0.08, 'hit'], [1.3, 0, SEAT, 0.08], [2.5, -0.12, SEAT + 0.03, 0.25], [3.3, 0.1, SEAT, 0], [4.4, 0.12, SEAT, 0], [5.2, 0, SEAT, 0]],
  pelvis: [[0, -7, 0, 0], [0.42, -2, 2, 1], [0.62, -12, 0, 0], [0.8, -4, -2, -1], [1.02, -12, -2, 0], [1.2, -3, 0, 1], [1.7, 0, 3, 1], [2.45, 15, 7, 3], [2.8, 13, 6, 2], [3.35, -11, -2, -2], [3.8, -8, -4, -3], [4.7, -6, -2, -2], [5.3, -7, 0, 0]],
  back: [[0, 12, 0, 0], [0.42, 17, 0, 0], [0.64, 2, 0, 2], [0.84, 14, 0, 2], [1.04, 3, 0, -2], [1.24, 13, 0, -1], [1.7, 12, 3, 0], [2.5, 21, 9, 3], [2.8, 19, 7, 2], [3.4, 10, -4, -2], [4.1, 14, -5, -3], [4.7, 13, -2, 0], [5.3, 12, 0, 0]],
  face: [[0, 13, 2, 4], [0.36, 17, 0, 2], [0.62, -3, 4, 5], [0.86, 9, 2, 3], [1.06, -2, -3, -4], [1.3, 9, -2, -3], [1.8, 15, 0, -6], [2.55, 21, 2, -9], [2.95, 17, 2, -5], [3.5, 5, -3, 3], [3.9, 8, -4, 9], [4.5, 11, 1, 11], [5.2, 13, 2, 5]],
  handL: [[0, 1.4, 1.8, 2.1], [0.34, 1.45, 1.7, 2.0], [0.62, 2.75, 5.2, 1.1], [0.84, 2.6, 3.5, 1.9], [1.05, 2.8, 5.4, 1.0], [1.28, 2.55, 3.5, 2.0], [1.46, 2.5, 4.3, 1.7], [1.85, 1.1, 3.1, 3.7], [2.15, 0.95, 2.9, 4.0], [2.35, 1.0, 3.2, 3.8], [2.65, 0.9, 2.7, 4.3], [3.0, 1.2, 3.0, 3.6], [3.45, 1.5, 1.95, 2.1], [4.05, 1.5, 1.8, 2.15], [4.25, 1.55, 2.6, 2.2], [4.4, 1.5, 1.75, 2.25, 'hit'], [5.0, 1.42, 1.8, 2.15]],
  turnL: [[0, 15, -14, 0], [0.34, 15, -20, 0], [0.62, -38, 48, 25], [0.84, -20, -18, 10], [1.05, -40, 50, 25], [1.28, -18, -16, 12], [1.46, -20, 20, 20], [1.85, 6, 12, 30], [2.65, 4, 6, 22], [3.0, 6, -10, 20], [3.45, 15, -14, 0], [4.05, 15, -12, 0], [4.25, 10, 25, 5], [4.4, 14, -14, 0], [5.0, 15, -14, 0]],
  handR: [[0, -1.3, 1.95, 1.95], [0.3, -1.3, 1.8, 1.9], [0.56, -2.6, 5.5, 1.3], [0.79, -2.6, 3.3, 1.8], [1.0, -2.7, 5.1, 1.2], [1.23, -2.4, 3.4, 2.0], [1.4, -2.4, 4.1, 1.8], [1.75, -0.9, 3.0, 3.9], [2.05, -0.8, 2.8, 4.2], [2.45, -0.45, 2.35, 5.0], [2.75, -0.45, 2.45, 4.9], [3.1, -1.1, 3.6, 3.4], [3.6, -1.0, 5.2, 3.25], [3.8, -0.8, 5.5, 3.1], [4.3, -0.85, 5.42, 3.15], [4.6, -0.8, 5.52, 3.08], [4.85, -1.1, 4.4, 3.1], [5.25, -1.3, 2.1, 2.1]],
  turnR: [[0, 15, -12, 0], [0.3, 15, -18, 0], [0.56, -36, 50, 25], [0.79, -20, -20, 10], [1.0, -36, 45, 25], [1.23, -16, -14, 12], [1.4, -18, 18, 20], [1.75, 5, 12, 30], [2.45, 8, 0, 20], [2.75, 8, 4, 20], [3.1, 40, 20, 50], [3.6, 80, 18, 72], [4.6, 82, 16, 72], [4.85, 55, -5, 40], [5.25, 16, -12, 0]],
  elbL: [[0, 0.7, -0.6, 0.3]], elbR: [[0, 0.7, -0.6, 0.3], [3.2, 0.8, -0.6, 0.2], [3.7, 0.7, -0.8, 0.0], [4.7, 0.7, -0.8, 0], [5.2, 0.7, -0.6, 0.3]],
  freeL: [[0, 1], [3.5, 0.4], [4.8, 0.6]], freeR: [[0, 1], [3.4, 0.5], [3.7, 0.25], [4.6, 0.25], [5.0, 0.8]],
  ...legs(0, [[0, 0, 0], [0.45, 0, 0], [0.64, 0.7, 0.45], [0.8, 0, 0.1], [1.03, 0.4, 0.75], [1.2, 0, 0], [2.3, 0.1, 0], [2.6, 0.35, 0.15], [3.3, 0, 0], [4.4, 0, 0.3], [4.8, 0, 0]], 5.6),
}, { loop: true }));

/** clapping: the seconds of the claps; the arms are stiff, the whole of her goes with it, no two claps alike */
clip('baby_clap', { local: true, tags: ['baby_clap', 'baby', 'joy', 'seated'], feet: false, calm: false, desc: 'claps her hands for joy, the whole of her bouncing with it', face: { mouth: [[0, 1.0], [0.6, 0.8], [1.2, 1.15], [2.0, 0.9], [2.8, 1.0]], brow: [[0, -0.3]], eye: [[0, 0.95], [1.2, 0.7], [2.0, 1.1], [2.8, 0.95]] }, grip: { L: [[0, 'flat']], R: [[0, 'flat']] } }, () => {
  const hits = [0.24, 0.62, 0.98, 1.5, 1.9, 2.28, 2.62], dur = 2.8, wide = [1.7, 1.5, 2.5, 1.6, 1.5, 1.45, 1.75], L = [], R = [], tL = [], tR = [], back = [], hips = [], face = [];
  hits.forEach((h, i) => {
    const prev = i ? hits[i - 1] : hits[hits.length - 1] - dur, gap = h - prev, w = wide[i], y = 3.75 + [0, 0.25, 0.5, -0.1, 0.2, 0.35, 0.1][i], z = 3.2 + [0, 0.1, -0.1, 0.15, 0, 0.05, 0.1][i], c = [0.1, -0.1, 0, 0.15, 0, -0.12, 0.05][i], open = prev + gap * 0.56;
    if (open >= 0) { L.push([open, w, y + 0.35 * w, z - 0.5 * w + 0.3]); R.push([open, -w * 0.94, y + 0.42 * w, z - 0.45 * w + 0.3]); tL.push([open, -18, 38, 78]); tR.push([open, -16, 40, 78]); back.push([open, 5 - w * 2, 0, (i % 2 ? 2 : -2)]); hips.push([open + 0.02, 0, SEAT + (i % 3 === 2 ? 0.22 : 0.05), 0]); face.push([open + 0.05, -4 - w * 2, (i % 2 ? 5 : -5), (i % 3 - 1) * 8]); }
    L.push([h, c + 0.2, y, z, 'hit']); R.push([h, c - 0.2, y - 0.08, z, 'hit']); tL.push([h, 6, 22, 88]); tR.push([h, 6, 20, 88]); L.push([h + 0.07, c + 0.42, y - 0.03, z]); R.push([h + 0.07, c - 0.42, y - 0.1, z]); back.push([h + 0.03, 15, 0, (i % 2 ? 1 : -1)]); hips.push([h + 0.04, 0, SEAT - 0.03, 0.04]); face.push([h + 0.08, 9, (i % 2 ? 4 : -4), (i % 3 - 1) * 5]);
  });
  return act(dur, still, { hips, pelvis: [[0, -6, 0, 0], [1.2, -9, 2, 1], [2.0, -5, -2, -1]], back, face, handL: L, turnL: tL, handR: R, turnR: tR, elbL: [[0, 0.9, -0.4, 0.2]], elbR: [[0, 0.9, -0.4, 0.2]], freeL: [[0, 0]], freeR: [[0, 0]], ...legs(0, [[0, 0, 0], [0.62, 0, 0], [0.8, 0.6, 0.2], [1.0, 0, 0], [1.25, 0.5, 0.9], [1.52, 0, 0], [2.1, 0, 0.3], [2.3, 0, 0]], dur) }, { loop: true, loose: { head: [2.8, 0.4] } });
});

// ---------------------------------------------------------------------------------------------------------------- got him
/** where the crawl is at its second 0: every one of these clips takes over from there */
const C0 = { hips: [-0.2, 2.6, 0], pelvis: [86, -14, 0], chest: [76, 6, -5], face: [-4, 1, 3], handL: [1.35, 0.3, 2.42], turnL: [10, -26, 0], handR: [-1.3, 0.24, 4.55], turnR: [10, 0, 0], footL: [1.2, 1.17, -0.5, 145, -8], footR: [-1.1, 0.46, -2.2, 156, -8], poleL: [0, -0.3, 1], poleR: [0, -0.5, 0.8] };
const CATCH = 0.4, SAT = 1.16;
/** the pose of baby_beam at its second 0, z from where she sits */
const B0 = { hips: [0.05, SEAT, 0], pelvis: [-9, 2, 0], chest: [4, 3, -4], face: [2, 5, 7], handL: [1.6, 6.5, 3.05], turnL: [24, 8, 84], handR: [-1.35, 2.1, 2.1], turnR: [12, -8, 10] };
const from = (t, P, z = 0, ...more) => [t, P[0], P[1], P[2] + z, ...P.slice(3), ...more];

clip('baby_catch', { local: true, tags: ['baby_catch', 'baby', 'low', 'grab'], hands: 'L', feet: false, calm: false, then: 'baby_beam', desc: 'out of the crawl: claps the left hand down on his tail, shuts the fist, cannot believe it, pushes herself back onto her seat and holds him up before her nose',
  face: { mouth: [[0, 0.7], [0.3, 0.4], [0.42, 1.0], [0.6, 0.55], [1.1, 0.5], [1.45, 1.2], [1.9, 0.9]], brow: [[0, 0], [0.42, 0.2], [0.62, -0.7], [1.2, -0.5], [1.6, -0.2]], eye: [[0, 1.15], [0.42, 0.8], [0.6, 1.5], [1.2, 1.4], [1.6, 1.0]] },
  grip: { L: [[0, 'flat'], [0.1, 'open'], [0.38, 'open'], [0.46, 'fist']], R: [[0, 'flat'], [0.9, 'relax']] } }, () => {
  const Z = 1.9, L = legs(Z), end = 1.9, f = (S) => L['foot' + S](0), g = 7.35;
  return act(end, [[0, 0], [0.12, 0.95], [0.3, 1.75], [CATCH, 2.35], [0.55, 2.65], [0.8, 2.3], [1.05, Z], [end, Z]], {
    hips: [[0, ...C0.hips], [0.14, 0, 2.55, 0.95], [0.3, 0.1, 2.6, 1.7], [CATCH, 0.1, 2.35, 2.7], [0.54, 0.1, 2.25, 2.95], [0.7, 0.35, 2.3, 2.45], [0.9, 0.75, 1.75, 1.9], [1.06, 0.6, SEAT - 0.06, 1.75, 'hit'], [1.2, 0.35, SEAT + 0.12, Z - 0.05], [SAT + 0.2, 0.15, SEAT - 0.02, Z], [end, ...from(0, B0.hips, Z).slice(1)]],
    pelvis: [[0, ...C0.pelvis], [0.28, 78, 6, 4], [CATCH, 88, -8, -4], [0.54, 88, -8, -4], [0.72, 72, -14, -8], [0.92, 34, -20, -14], [1.08, 2, -14, -9], [1.24, -14, -4, 2], [1.5, -7, 1, 0], [end, ...B0.pelvis]],
    chest: [[0, ...C0.chest], [0.28, 62, 8, 14], [CATCH, 84, -10, -8], [0.55, 80, -12, -8], [0.74, 66, -14, -8], [0.94, 44, -12, -6], [1.1, 24, -4, 2], [1.28, 0, 4, 4], [1.55, 8, 4, -2], [end, ...B0.chest]],
    face: [[0, ...C0.face], [0.28, -8, 4, 8], [CATCH, 22, 6, -4], [0.6, 26, 10, -8], [0.8, 20, 12, 4], [1.04, 14, 10, 8], [1.3, -8, 8, 4], [1.55, 4, 6, 10], [end, ...B0.face]],
    handL: [[0, ...C0.handL], [0.12, 1.7, 1.9, 4.1], [0.22, 2.1, 4.3, 5.0], [0.29, 1.95, 4.7, 5.4], [CATCH, 1.0, 0.24, g, 'hit'], [0.62, 1.0, 0.3, g - 0.02], [0.78, 1.05, 0.7, g - 0.55], [0.95, 1.2, 2.0, Z + 3.9], [1.12, 1.45, 4.0, Z + 3.5], [1.36, 1.75, 6.95, Z + 2.8], [1.52, 1.55, 6.35, Z + 3.15], [end, ...from(0, B0.handL, Z).slice(1)]],
    turnL: [[0, ...C0.turnL], [0.12, 4, -20, 20], [0.22, 0, 40, 10], [0.29, 0, 52, 5], [CATCH, 10, 0, 0, 'hit'], [0.6, 14, -6, 20], [0.85, 24, -10, 60], [1.1, 26, -6, 84], [1.4, 22, 16, 84], [end, ...B0.turnL]],
    handR: [[0, ...C0.handR], [0.5, -1.35, 0.24, 4.7], [0.56, -1.4, 0.35, 4.65], [0.68, -1.7, 0.9, 5.4], [0.78, -1.75, 0.24, 5.5, 'hit'], [0.98, -1.8, 0.24, 5.5], [1.1, -2.1, 1.0, 5.1], [1.3, -2.35, 3.3, Z + 2.2], [1.55, -1.5, 2.3, Z + 2.2], [end, ...from(0, B0.handR, Z).slice(1)]],
    turnR: [[0, ...C0.turnR], [0.5, 10, -14, 0], [0.62, 4, -38, 5], [0.78, 0, 0, 0, 'hit'], [0.95, 0, -8, 0], [1.1, -10, -30, 10], [1.3, -25, 25, 20], [1.55, 10, 0, 10], [end, ...B0.turnR]],
    elbL: [[0, 0.5, 0, 0.85], [0.12, 1, 0, 0.1], [0.45, 1, 0, 0.1], [0.7, 0.8, 0, 0.6], [1.1, 0.9, -0.5, 0.1]], elbR: [[0, 0.5, 0, 0.85], [1.0, 0.6, 0, 0.7], [1.3, 0.8, -0.6, 0.2]], freeL: [[0, 0], [0.6, 0], [1.0, 0.5], [end, 0.6]], freeR: [[0, 0], [1.0, 0], [1.3, 1]],
    // the left leg comes round the outside, then the right one; the shins lie on the floor until then
    footL: [[0, ...C0.footL], [0.05, 1.15, 0.6, -0.2, 152, -8], [0.5, 1.2, 0.46, -0.1, 158, -8], [0.66, 1.5, 0.5, 0.05, 150, 0], [0.86, 2.6, 1.15, 0.9, 100, 60], [1.04, 3.0, 1.05, 2.6, 20, 70], [1.24, 2.3, 1.15, f('L')[2] + 0.1, -38, 34], [1.42, ...f('L')], [end, ...f('L')]],
    footR: [[0, ...C0.footR], [0.1, -1.1, 0.46, -2.15, 156, -8], [0.24, -1.2, 1.0, -0.4, 135, -8], [0.34, -1.2, 0.46, 0.3, 158, -8], [0.8, -1.3, 0.46, 0.25, 158, -4], [0.98, -2.2, 1.1, 0.7, 110, 40], [1.16, -3.0, 1.1, 2.4, 25, 70], [1.34, -2.3, 1.05, f('R')[2] + 0.1, -36, 34], [1.5, ...f('R')], [end, ...f('R')]],
    poleL: [[0, ...C0.poleL], [0.6, 0.1, -0.4, 1], [0.86, 1, 0.1, 0.7], [1.06, 1, 0.6, 0.4], [1.3, 0.8, 0.6, 0.2]], poleR: [[0, ...C0.poleR], [0.76, -0.1, -0.4, 1], [0.98, -1, 0.1, 0.7], [1.18, -1, 0.6, 0.4], [1.42, -0.8, 0.6, 0.2]],
  }, { fours: true, marks: { hold: 0.29, grab: CATCH, up: 1.4 } });
});

clip('baby_beam', { local: true, tags: ['baby_beam', 'baby', 'joy', 'seated'], hands: 'L', feet: false, calm: false, desc: 'sits and holds something up in her left fist, nose to nose with it, beaming; pats it, shakes it for joy',
  face: { mouth: [[0, 0.9], [0.9, 0.7], [1.5, 1.1], [2.2, 1.25], [2.9, 0.95], [3.6, 0.9]], brow: [[0, -0.2], [1.2, -0.5], [2.1, 0], [3.6, -0.2]], eye: [[0, 1.0], [1.2, 1.35], [2.2, 0.75], [3.0, 1.0], [3.6, 1.0]] }, grip: { L: [[0, 'fist']], R: [[0, 'relax'], [0.8, 'open'], [1.5, 'flat'], [2.0, 'open'], [3.1, 'relax']] } }, () => act(3.6, still, {
  hips: [[0, ...B0.hips], [0.9, 0.12, SEAT, 0.1], [1.4, 0.08, SEAT, 0.2], [2.0, 0, SEAT - 0.03, 0.05], [2.14, 0, SEAT + 0.2, 0], [2.28, 0, SEAT - 0.04, 0.02, 'hit'], [2.5, 0, SEAT + 0.14, 0], [2.66, 0, SEAT - 0.03, 0, 'hit'], [3.0, 0.02, SEAT, 0]],
  pelvis: [[0, ...B0.pelvis], [0.9, -3, 3, 2], [1.4, 0, 3, 2], [2.0, -8, 1, 0], [2.6, -10, 0, -1], [3.1, -9, 1, 0]], chest: [[0, ...B0.chest], [0.85, 12, 5, 3], [1.4, 15, 5, 4], [1.95, 6, 2, 0], [2.14, -4, 2, -3], [2.3, 8, 2, -2], [2.5, -2, 2, 2], [2.7, 7, 2, 0], [3.1, 4, 3, -3]],
  face: [[0, ...B0.face], [0.8, 8, 4, -9], [1.4, 11, 3, -11], [1.95, 0, 4, -2], [2.18, -10, 5, 6], [2.36, 3, 5, 5], [2.55, -8, 4, 9], [2.8, 3, 4, 8], [3.2, 2, 5, 8]],
  handL: [[0, ...B0.handL], [0.85, 1.4, 6.35, 3.35], [1.45, 1.35, 6.3, 3.4], [1.95, 1.55, 6.15, 3.2], [2.12, 1.85, 7.2, 2.8], [2.3, 1.75, 6.1, 3.2], [2.48, 1.9, 7.1, 2.8], [2.68, 1.7, 6.2, 3.15], [2.86, 1.65, 6.65, 3.0], [3.2, 1.6, 6.45, 3.1]], turnL: [[0, ...B0.turnL], [0.85, 26, 4, 86], [1.95, 26, 2, 84], [2.12, 18, 26, 80], [2.3, 26, -8, 86], [2.48, 18, 24, 80], [2.68, 26, -4, 86], [3.0, 24, 8, 84]],
  handR: [[0, ...B0.handR], [0.55, -1.5, 2.2, 2.2], [0.95, -1.5, 4.5, 3.1], [1.2, -0.55, 4.7, 3.9], [1.32, 0.2, 4.7, 4.1, 'hit'], [1.46, -0.4, 5.0, 3.9], [1.62, 0.25, 4.7, 4.1, 'hit'], [1.8, -1.0, 4.7, 3.3], [2.06, -2.7, 5.6, 1.2], [2.24, -2.6, 3.9, 1.9], [2.42, -2.7, 5.5, 1.3], [2.62, -2.5, 3.8, 1.9], [2.95, -1.7, 3.0, 2.3], [3.3, -1.35, 2.05, 2.1]],
  turnR: [[0, ...B0.turnR], [0.95, 10, 10, 40], [1.32, 24, 26, 30, 'hit'], [1.46, 14, 36, 30], [1.62, 24, 26, 30, 'hit'], [2.06, -36, 46, 25], [2.24, -24, -14, 15], [2.42, -36, 44, 25], [2.62, -22, -14, 15], [2.95, -5, 5, 15], [3.3, 12, -10, 8]],
  elbL: [[0, 0.8, -0.7, 0.1]], elbR: [[0, 0.8, -0.6, 0.2]], freeL: [[0, 0.7]], freeR: [[0, 0.8], [1.1, 0.2], [1.7, 0.2], [2.0, 1], [3.3, 0.8]],
  ...legs(0, [[0, 0, 0], [1.0, 0.2, 0], [1.6, 0, 0.1], [2.0, 0, 0], [2.14, 0.8, 0.5], [2.3, 0.1, 0.1], [2.5, 0.4, 0.8], [2.7, 0, 0], [3.2, 0, 0.15]], 3.6),
}, { loop: true, loose: { head: [2.5, 0.42], hands: [3.4, 0.5] } }));

clip('baby_lost', { local: true, tags: ['baby_lost', 'baby', 'seated'], hands: 'L', feet: false, calm: false, then: 'baby_go', desc: 'what she held is gone out of her fist: the arm flies up, she looks at the empty hand, turns it over, looks after him',
  face: { mouth: [[0, 0.9], [0.14, 0.5], [0.4, 0.55], [1.0, 0.3], [1.3, 0.5]], brow: [[0, -0.2], [0.2, -0.9], [1.0, -0.6], [1.3, -0.2]], eye: [[0, 1.0], [0.2, 1.55], [1.0, 1.4], [1.3, 1.2]] }, grip: { L: [[0, 'fist'], [0.34, 'fist'], [0.5, 'open'], [1.1, 'relax']], R: [[0, 'relax']] } }, () => {
  const L = legs(0); return act(1.3, still, {
    hips: [[0, ...B0.hips], [0.16, 0, SEAT, -0.12], [0.45, 0.05, SEAT, 0], [1.3, 0, SEAT, 0.1]], pelvis: [[0, ...B0.pelvis], [0.16, -13, 0, 0], [0.5, -5, 2, 1], [1.3, -2, 0, 0]], chest: [[0, ...B0.chest], [0.14, -5, 6, -5], [0.45, 9, 3, 2], [0.9, 11, 4, 3], [1.3, 13, 0, 0]],
    face: [[0, ...B0.face], [0.16, -5, 6, 0], [0.44, 12, 15, 9], [0.62, 15, 16, 11], [0.84, 13, 14, -9], [1.0, 13, 6, -5], [1.14, 21, -2, 0], [1.3, 20, -2, 0]],
    handL: [[0, ...B0.handL], [0.05, 1.6, 6.3, 3.05], [0.15, 2.0, 7.9, 2.0], [0.27, 1.7, 7.1, 2.7], [0.42, 1.2, 5.4, 3.5], [0.6, 1.1, 5.2, 3.55], [0.8, 1.15, 5.3, 3.5], [0.98, 1.3, 4.9, 3.4], [1.3, 1.5, 3.0, 3.0]], turnL: [[0, ...B0.turnL], [0.15, 30, 46, 80], [0.42, 58, 40, 120], [0.6, 60, 46, 130], [0.8, 30, 60, 30], [0.98, 10, 30, 10], [1.3, 10, -15, 0]],
    handR: [[0, ...B0.handR], [0.2, -1.6, 2.6, 2.0], [0.5, -1.45, 2.1, 2.15], [1.0, -1.45, 2.1, 2.2], [1.3, -1.4, 2.4, 2.9]], turnR: [[0, ...B0.turnR], [0.2, 0, 10, 20], [0.5, 12, -8, 8], [1.3, 10, -14, 0]], elbL: [[0, 0.8, -0.7, 0.1]], elbR: [[0, 0.8, -0.6, 0.2]], footL: L.footL, footR: L.footR, poleL: L.poleL, poleR: L.poleR,
  }, { marks: { slip: 0.05, notice: 1.12 }, loose: { head: [2.6, 0.5], hands: [4.2, 0.6] } });
});

clip('baby_go', { local: true, tags: ['baby_go', 'baby', 'low'], feet: false, calm: false, then: 'baby_crawl@0', desc: 'from sitting: falls forward onto both hands, the legs come round behind her, and off she crawls', face: { mouth: [[0, 0.5], [0.4, 0.8], [1.0, 0.75]], eye: [[0, 1.2]] }, grip: { L: [[0, 'relax'], [0.2, 'flat']], R: [[0, 'relax'], [0.2, 'flat']] } }, () => {
  const L = legs(0), f = (S) => L['foot' + S](0), Z = 3.3, dur = 1.08, e = (P, dz = 0) => from(dur, P, Z + dz);
  return act(dur, [[0, 0], [0.25, 0.1], [0.6, 1.1], [0.85, 2.0], [1.08, Z]], {
    hips: [[0, 0, SEAT, 0.1], [0.14, 0, SEAT - 0.02, -0.1], [0.32, 0, SEAT + 0.1, 0.45], [0.5, 0.15, 1.75, 1.0], [0.7, -0.1, 2.45, 1.55], [0.85, 0.1, 2.5, 2.15], e(C0.hips)], pelvis: [[0, -2, 0, 0], [0.14, -8, 0, 0], [0.32, 22, 2, 2], [0.5, 58, 4, 6], [0.7, 82, 4, -4], [0.85, 86, 8, 3], [dur, ...C0.pelvis]],
    chest: [[0, 13, 0, 0], [0.14, 6, 0, 0], [0.32, 44, 2, 0], [0.48, 72, 4, 4], [0.7, 76, 0, -4], [0.85, 75, -4, 4], [dur, ...C0.chest]], face: [[0, 20, -2, 0], [0.14, 4, 0, 3], [0.36, 10, 2, 0], [0.48, 12, 0, -4], [0.7, -6, 0, 3], [dur, ...C0.face]],
    handL: [[0, 1.5, 3.0, 3.0], [0.14, 1.7, 3.6, 2.7], [0.42, 1.35, 0.24, 4.1, 'hit'], [0.86, 1.35, 0.24, 4.1], [0.9, 1.35, 0.35, 4.2], [0.98, 1.35, 0.85, 5.2], [dur, 1.35, 0.7, 5.95]], turnL: [[0, 10, -15, 0], [0.14, 0, 20, 10], [0.42, 10, 0, 0, 'hit'], [0.8, 10, -10, 0], [0.9, 8, -36, 0], [dur, 10, -30, 0]],
    handR: [[0, -1.4, 2.4, 2.9], [0.14, -1.5, 3.3, 2.7], [0.37, -1.3, 0.24, 4.3, 'hit'], [0.66, -1.3, 0.24, 4.3], [0.72, -1.3, 0.5, 4.4], [0.88, -1.3, 1.2, 6.6], [1.02, -1.3, 0.5, 7.95], [dur, -1.3, 0.24, Z + 4.55, 'hit']], turnR: [[0, 10, -14, 0], [0.14, 0, 18, 10], [0.37, 10, 0, 0, 'hit'], [0.62, 10, -12, 0], [0.72, 6, -40, 5], [0.92, 6, 12, 8], [dur, 10, 0, 0, 'hit']],
    elbL: [[0, 0.8, -0.5, 0.2], [0.42, 0.5, 0, 0.85]], elbR: [[0, 0.8, -0.5, 0.2], [0.4, 0.5, 0, 0.85]], freeL: [[0, 1], [0.25, 0]], freeR: [[0, 1], [0.2, 0]],
    footL: [[0, ...f('L')], [0.2, ...f('L')], [0.38, 2.5, 0.8, 2.4, -10, 62], [0.56, 2.7, 1.2, 1.0, 70, 70], [0.72, 1.6, 1.0, -0.4, 135, 15], [0.8, 1.2, 0.5, -0.6, 156, -6], [0.92, 1.2, 0.6, -0.4, 150, -8], [1.0, 1.2, 1.15, 0.9, 138, -8], [dur, ...C0.footL.slice(0, 2), Z - 0.5, 145, -8]],
    footR: [[0, ...f('R')], [0.12, ...f('R')], [0.3, -2.6, 0.85, 2.3, -5, 64], [0.47, -2.7, 1.2, 0.8, 75, 70], [0.6, -1.5, 0.95, -0.6, 140, 12], [0.68, -1.1, 0.46, -0.85, 158, -8], [0.78, -1.1, 0.46, -0.85, 158, -8], [0.9, -1.15, 1.0, 0.5, 138, -8], [1.0, -1.1, 0.46, Z - 2.2, 156, -8], [dur, -1.1, 0.46, Z - 2.2, 156, -8]],
    poleL: [[0, 0.8, 0.6, 0.2], [0.38, 1, 0.5, 0.5], [0.58, 0.8, -0.1, 0.8], [0.76, 0, -0.4, 1]], poleR: [[0, -0.8, 0.6, 0.2], [0.3, -1, 0.5, 0.5], [0.48, -0.8, -0.1, 0.8], [0.64, 0, -0.4, 1]],
  }, { fours: true, marks: { off: 0.4 } });
});

clip('baby_plop', { local: true, tags: ['baby_plop', 'baby', 'low'], feet: false, calm: false, then: 'baby_sit', desc: 'stops crawling, pushes herself back and plumps down on her seat, the legs come round to the front', face: { mouth: [[0, 0.7], [0.5, 0.35], [0.8, 0.8], [1.3, 0.35]], brow: [[0, 0], [0.5, -0.4], [1.3, -0.15]], eye: [[0, 1.15], [0.7, 0.8], [0.9, 1.35], [1.3, 1.2]] }, grip: { L: [[0, 'flat'], [0.7, 'relax']], R: [[0, 'flat'], [0.7, 'relax']] } }, () => {
  const Z = 1.5, L = legs(Z), end = 1.35, f = (S) => L['foot' + S](0), S0 = { handL: [1.4, 1.8, 2.1], turnL: [15, -14, 0], handR: [-1.3, 1.95, 1.95], turnR: [15, -12, 0] };
  return act(end, [[0, 0], [0.12, 0.9], [0.28, 1.75], [0.45, 2.0], [0.7, Z], [end, Z]], {
    hips: [[0, ...C0.hips], [0.13, 0, 2.5, 0.95], [0.27, 0.15, 2.45, 1.8], [0.42, 0.45, 2.2, 1.75], [0.6, 0.75, 1.6, 1.35], [0.74, 0.55, SEAT - 0.06, 1.35, 'hit'], [0.86, 0.3, SEAT + 0.14, 1.45], [0.99, 0.12, SEAT - 0.02, Z], [end, 0, SEAT, Z]],
    pelvis: [[0, ...C0.pelvis], [0.25, 84, -4, -2], [0.42, 66, -14, -8], [0.6, 32, -20, -14], [0.76, 0, -12, -8], [0.92, -14, -3, 2], [1.15, -6, 0, 0], [end, -7, 0, 0]], chest: [[0, ...C0.chest], [0.25, 70, -6, -4], [0.44, 58, -12, -6], [0.62, 40, -10, -5], [0.78, 21, -3, 2], [0.96, -2, 3, 3], [1.18, 8, 1, 0], [end, 5, 0, 0]],
    face: [[0, ...C0.face], [0.25, 6, 0, -4], [0.6, 14, 4, 5], [0.77, 20, 2, 3], [0.98, -8, 0, -3], [1.2, 14, 2, 3], [end, 13, 2, 4]],
    handL: [[0, ...C0.handL], [0.06, 1.35, 0.4, 2.7], [0.18, 1.4, 1.1, 5.0], [0.3, 1.45, 0.24, 5.9, 'hit'], [0.52, 1.5, 0.24, 5.85], [0.64, 1.6, 0.8, 5.5], [0.82, 1.9, 2.6, Z + 3.2], [1.0, 1.7, 2.9, Z + 2.5], [end, ...from(0, S0.handL, Z).slice(1)]], turnL: [[0, ...C0.turnL], [0.1, 8, -36, 0], [0.3, 10, 0, 0, 'hit'], [0.52, 10, -10, 0], [0.66, 0, -36, 10], [0.85, -10, 20, 20], [end, ...S0.turnL]],
    handR: [[0, ...C0.handR], [0.26, -1.3, 0.24, 4.7], [0.32, -1.35, 0.4, 4.7], [0.42, -1.6, 0.8, 5.2], [0.5, -1.7, 0.24, 5.3, 'hit'], [0.68, -1.75, 0.24, 5.25], [0.78, -2.0, 0.9, 4.8], [0.95, -2.3, 3.0, Z + 2.2], [1.15, -1.5, 2.1, Z + 2.1], [end, ...from(0, S0.handR, Z).slice(1)]], turnR: [[0, ...C0.turnR], [0.26, 10, -14, 0], [0.36, 4, -36, 5], [0.5, 0, 0, 0, 'hit'], [0.66, 0, -8, 0], [0.78, -10, -30, 10], [0.95, -25, 25, 20], [end, ...S0.turnR]],
    elbL: [[0, 0.5, 0, 0.85], [0.7, 0.6, 0, 0.7], [1.0, 0.7, -0.6, 0.3]], elbR: [[0, 0.5, 0, 0.85], [0.75, 0.6, 0, 0.7], [1.0, 0.7, -0.6, 0.3]], freeL: [[0, 0], [0.6, 0], [0.85, 1]], freeR: [[0, 0], [0.7, 0], [0.95, 1]],
    footL: [[0, ...C0.footL], [0.05, 1.15, 0.6, -0.2, 152, -8], [0.3, 1.2, 0.46, -0.1, 158, -8], [0.42, 1.5, 0.6, 0.0, 150, 0], [0.58, 2.5, 1.15, 0.6, 100, 60], [0.74, 3.0, 1.05, 2.2, 20, 70], [0.93, 2.3, 1.15, f('L')[2] + 0.1, -38, 34], [1.1, ...f('L')], [end, ...f('L')]],
    footR: [[0, ...C0.footR], [0.1, -1.1, 0.46, -2.15, 156, -8], [0.24, -1.2, 1.0, -0.7, 135, -8], [0.34, -1.2, 0.46, -0.1, 158, -8], [0.5, -1.3, 0.46, -0.1, 158, -4], [0.68, -2.2, 1.1, 0.35, 110, 40], [0.86, -3.0, 1.1, 2.0, 25, 70], [1.03, -2.3, 1.05, f('R')[2] + 0.1, -36, 34], [1.2, ...f('R')], [end, ...f('R')]],
    poleL: [[0, ...C0.poleL], [0.36, 0.1, -0.4, 1], [0.58, 1, 0.1, 0.7], [0.76, 1, 0.6, 0.4], [1.0, 0.8, 0.6, 0.2]], poleR: [[0, ...C0.poleR], [0.46, -0.1, -0.4, 1], [0.68, -1, 0.1, 0.7], [0.88, -1, 0.6, 0.4], [1.12, -0.8, 0.6, 0.2]],
  }, { fours: true, marks: { land: 0.74 } });
});

// ---------------------------------------------------------------------------------------------------------------- the last pounce
const FLAT = 1.0, F0 = { hips: [0, FLAT, 0], pelvis: [92, 0, 0], chest: [84, 0, 0], face: [-3, 0, 4], handL: [1.7, 0.24, 4.7], turnL: [14, 0, 0], handR: [-1.6, 0.24, 4.9], turnR: [12, 0, 0], footL: [1.35, 0.75, -4.2, 150, 4], footR: [-1.35, 1.6, -3.7, 118, 4], poleL: [0.35, -1, 0.1], poleR: [-0.35, -1, 0.1] };
clip('baby_pounce', { local: true, tags: ['baby_pounce', 'baby', 'attack', 'low'], hands: 'both', feet: false, calm: false, hold: false, then: 'baby_flat', desc: 'out of the crawl: sits back on her heels, both arms up, and throws the whole of herself forward: both hands flat on the floor, then the tummy',
  face: { mouth: [[0, 0.7], [0.3, 0.45], [0.55, 1.2], [0.75, 0.6], [1.1, 1.0], [1.5, 0.9]], brow: [[0, 0.1], [0.34, -0.5], [0.6, 0.3], [0.8, -0.4], [1.3, -0.1]], eye: [[0, 1.15], [0.34, 1.5], [0.58, 0.6], [0.8, 1.4], [1.4, 1.05]] }, grip: { L: [[0, 'flat'], [0.15, 'open'], [0.52, 'flat']], R: [[0, 'flat'], [0.12, 'open'], [0.52, 'flat']] } }, () => {
  const Z = 4.4, H = 0.58, end = 1.5, e = (P) => from(end, P, Z), hz = Z + 4.7;
  return act(end, [[0, 0], [0.14, 0.75], [0.32, 0.9], [0.44, 1.5], [H, 3.5], [0.72, 4.3], [0.9, Z], [end, Z]], {
    hips: [[0, ...C0.hips], [0.16, 0, 2.3, 0.6], [0.32, 0, 2.15, 0.35], [0.4, 0, 2.3, 0.6], [0.5, 0, 2.55, 2.0], [H, 0, 2.05, 3.3], [0.68, 0, FLAT - 0.12, 4.15, 'hit'], [0.8, 0, FLAT + 0.2, 4.4], [0.95, 0, FLAT - 0.03, Z], [end, ...from(0, F0.hips, Z).slice(1)]],
    pelvis: [[0, ...C0.pelvis], [0.16, 66, -6, 0], [0.32, 38, 0, 0], [0.42, 58, 0, 0], [H, 88, 0, 0], [0.68, 96, 0, 0], [0.8, 88, 0, 0], [0.95, 94, 1, 2], [end, ...F0.pelvis]], chest: [[0, ...C0.chest], [0.16, 48, 2, -3], [0.32, 14, 3, 3], [0.41, 34, 1, 0], [0.5, 66, 0, 0], [H, 88, 0, 0], [0.7, 92, 0, 0], [0.84, 76, -2, -2], [1.05, 87, 0, 0], [end, ...F0.chest]],
    face: [[0, ...C0.face], [0.2, 4, 3, 5], [0.33, 12, 0, 7], [0.46, 4, 0, 0], [H, 10, 0, 0], [0.71, 16, 0, -4], [0.88, -14, 3, 4], [1.1, 2, 4, 7], [end, ...F0.face]],
    handL: [[0, ...C0.handL], [0.08, 1.7, 1.0, 3.6], [0.16, 2.8, 3.9, 3.7], [0.25, 3.0, 6.3, 2.9], [0.35, 2.3, 7.4, 2.5], [0.43, 2.0, 7.0, 4.6], [0.5, 1.5, 4.4, 7.6], [H + 0.02, 1.05, 0.24, hz, 'hit'], [0.8, 1.1, 0.24, hz], [0.9, 1.2, 0.5, hz], [1.0, 1.6, 1.5, hz - 0.1], [1.12, 1.6, 0.24, hz - 0.05, 'hit'], [end, 1.7, 0.24, hz]], turnL: [[0, ...C0.turnL], [0.1, 0, -20, 15], [0.24, -10, 60, 5], [0.35, -4, 88, 0], [0.45, 0, 58, 0], [H + 0.02, 12, 2, 0, 'hit'], [0.82, 12, 0, 0], [1.0, 6, 34, 5], [1.12, 14, 0, 0, 'hit'], [end, 14, 0, 0]],
    handR: [[0, ...C0.handR], [0.07, -1.35, 0.3, 4.4], [0.17, -2.7, 3.8, 4.0], [0.26, -2.9, 6.5, 3.0], [0.35, -2.2, 7.5, 2.6], [0.42, -1.9, 7.2, 4.6], [0.49, -1.4, 4.4, 7.7], [H, -1.0, 0.24, hz + 0.15, 'hit'], [end, -1.3, 0.24, hz + 0.15]], turnR: [[0, ...C0.turnR], [0.09, 0, -30, 10], [0.25, -8, 62, 5], [0.34, -4, 88, 0], [0.44, 0, 60, 0], [H, 12, 2, 0, 'hit'], [end, 12, 0, 0]],
    elbL: [[0, 0.6, 0, 0.8], [0.1, 1, 0, 0.1], [0.6, 1, 0.1, 0.1], [0.75, 1, 0.4, 0.1]], elbR: [[0, 0.6, 0, 0.8], [0.1, 1, 0, 0.1], [0.6, 1, 0.1, 0.1], [0.75, 1, 0.4, 0.1]], freeL: [[0, 0.5], [0.42, 0.5], [0.5, 0]], freeR: [[0, 0.5], [0.42, 0.5], [0.5, 0]],
    footL: [[0, ...C0.footL], [0.06, 1.2, 0.46, -0.4, 156, -8], [0.4, 1.2, 0.46, -0.4, 150, -4], [0.5, 1.25, 0.5, -0.1, 130, 0], [H, 1.3, 1.0, 0.4, 118, 4], [0.7, 1.5, 2.6, 1.6, 92, 8], [0.82, 1.45, 2.5, 1.7, 90, 8], [1.02, 1.35, 0.62, Z - 4.1, 156, 4], [1.1, 1.35, 0.9, Z - 4.1, 148, 4], [end, ...from(0, F0.footL, Z).slice(1)]],
    footR: [[0, ...C0.footR], [0.1, -1.1, 0.46, -2.15, 156, -8], [0.22, -1.2, 0.9, -0.9, 138, -8], [0.32, -1.2, 0.46, -0.55, 154, -4], [0.42, -1.2, 0.46, -0.55, 145, -4], [0.52, -1.3, 0.7, -0.1, 125, 0], [H, -1.4, 1.5, 0.6, 105, 4], [0.68, -1.5, 3.0, 2.0, 85, 8], [0.8, -1.5, 2.9, 2.2, 84, 8], [1.12, -1.35, 0.7, Z - 4.1, 154, 4], [1.3, -1.35, 1.0, Z - 4.0, 140, 4], [end, ...from(0, F0.footR, Z).slice(1)]],
    poleL: [[0, ...C0.poleL], [0.4, 0.15, -0.4, 1], [H, 0.3, -1, 0.5], [0.72, ...F0.poleL]], poleR: [[0, ...C0.poleR], [0.4, -0.15, -0.4, 1], [H, -0.3, -1, 0.5], [0.72, ...F0.poleR]],
  }, { fours: true, marks: { hold: 0.35, hit: H, land: 0.68 }, loose: { head: [2.6, 0.45], hands: [5, 0.6] } });
});

clip('baby_flat', { local: true, tags: ['baby_flat', 'baby', 'joy', 'low'], feet: false, calm: false, desc: 'lies on her tummy, slaps the floor, kicks her legs and squeals', face: { mouth: [[0, 0.9], [0.5, 1.2], [1.3, 0.7], [1.9, 1.1], [2.6, 0.9]], brow: [[0, -0.1], [1.3, -0.4]], eye: [[0, 1.05], [0.5, 0.75], [1.3, 1.3], [1.9, 0.9], [2.6, 1.05]] }, grip: { L: [[0, 'flat']], R: [[0, 'flat']] } }, () => act(2.6, still, {
  hips: [[0, ...F0.hips], [0.5, 0.06, FLAT + 0.05, 0], [1.2, -0.08, FLAT, 0], [1.9, 0.05, FLAT + 0.05, 0]], pelvis: [[0, ...F0.pelvis], [0.45, 90, 3, 5], [0.9, 92, -3, -5], [1.4, 93, 2, 3], [1.9, 91, -2, -4]], chest: [[0, ...F0.chest], [0.18, 80, -2, -4], [0.34, 87, 2, 3], [0.55, 79, 2, 5], [0.72, 87, -2, -2], [1.2, 78, 3, 2], [1.75, 77, 2, 3], [1.95, 86, 0, 0]],
  face: [[0, ...F0.face], [0.2, -10, 3, 6], [0.4, 3, -2, 2], [0.6, -9, -3, -6], [0.8, 2, 0, -4], [1.3, 6, 6, -10], [1.75, -8, 3, 0], [2.0, 3, 0, 5]],
  handL: [[0, 1.7, 0.24, 4.7], [0.1, 1.7, 0.3, 4.7], [0.26, 2.3, 2.1, 4.7], [0.4, 1.75, 0.24, 4.9, 'hit'], [0.75, 1.75, 0.24, 4.9], [0.9, 1.75, 0.5, 4.8], [1.1, 1.7, 1.1, 5.2], [1.5, 1.5, 0.24, 5.2], [1.66, 1.6, 0.3, 5.1], [1.8, 2.3, 2.4, 4.7], [1.93, 1.75, 0.24, 4.8, 'hit'], [2.3, 1.7, 0.24, 4.7]], turnL: [[0, 14, 0, 0], [0.26, 0, 40, 10], [0.4, 14, 0, 0, 'hit'], [0.8, 14, 0, 0], [1.1, 10, 16, 5], [1.5, 14, 0, 0], [1.8, -4, 44, 10], [1.93, 14, 0, 0, 'hit']],
  handR: [[0, -1.3, 0.24, 4.85], [0.38, -1.3, 0.3, 4.85], [0.54, -2.2, 2.3, 4.7], [0.69, -1.6, 0.24, 5.0, 'hit'], [1.05, -1.6, 0.24, 5.0], [1.6, -1.5, 0.24, 4.9], [1.68, -1.5, 0.4, 4.9], [1.85, -2.3, 2.2, 4.6], [1.99, -1.5, 0.24, 4.9, 'hit']], turnR: [[0, 12, 0, 0], [0.38, 12, 0, 0], [0.54, 0, 42, 10], [0.69, 12, 0, 0, 'hit'], [1.6, 12, 0, 0], [1.85, -4, 42, 10], [1.99, 12, 0, 0, 'hit']],
  elbL: [[0, 1, 0.4, 0.1]], elbR: [[0, 1, 0.4, 0.1]], freeL: [[0, 0]], freeR: [[0, 0]], poleL: [[0, ...F0.poleL]], poleR: [[0, ...F0.poleR]],
  footL: [[0, ...F0.footL], [0.3, 1.4, 2.1, -3.3, 95, 6], [0.52, 1.35, 0.7, -4.15, 152, 4], [0.85, 1.4, 2.2, -3.2, 92, 6], [1.1, 1.35, 0.8, -4.1, 148, 4], [1.5, 1.35, 0.7, -4.15, 152, 4], [1.85, 1.4, 2.0, -3.4, 98, 6], [2.12, 1.35, 0.7, -4.15, 152, 4]], footR: [[0, ...F0.footR], [0.24, -1.35, 0.7, -4.15, 152, 4], [0.56, -1.4, 2.2, -3.2, 92, 6], [0.8, -1.35, 0.7, -4.15, 152, 4], [1.3, -1.4, 1.7, -3.6, 112, 6], [1.62, -1.35, 0.75, -4.1, 150, 4], [2.1, -1.4, 2.1, -3.3, 95, 6]],
}, { loop: true, fours: true, loose: { head: [2.6, 0.45] } }));
