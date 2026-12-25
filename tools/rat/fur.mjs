// TOPO's fur: not a coat of hairs but a few hundred separate BLADES, thin three-sided spikes, standing where a painter would let the
// brush run out over the edge: rump, ridge of the back, thigh, elbows, cuffs, breast, cheeks, nape. They catch the light from behind.
// Plus flat STROKES lying on the coat: dark dashes on neck and shoulders.
import { norm3, cross3, dot3 } from './planes.mjs';
import { sub, add, rng } from './parts.mjs';
import { C, mix, coat, luck } from './paint.mjs';
import { mPoint } from '../sculpt/sdf.mjs';
import { TAIL } from './rig.mjs';

const lerp = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const FUR = { rough: 0.85, fur: 1, thin: 1, skin: 0 };

/** p: root on the skin, n: skin normal, d: where it points, L: length, W: half width, c0 / c1: colour at root / tip, w: weights, bend: extra direction towards the tip */
export function blade(S, { p, n, d, L, W, c0, c1, w, bend = null, ao = 1, tone = 0.5, segs = 1 }) {
  d = norm3(d); let sd = cross3(d, n); if (Math.hypot(...sd) < 0.05) sd = cross3(d, [1, 0, 0]); sd = norm3(sd); const up = norm3(cross3(sd, d)), root = add(add(p, n, -0.3 * W), d, -0.12 * L);
  const c = (q, t, a = 1) => ({ p: q, n: up, c: mix(c0, c1, t), w, ao: a, ...FUR, thin: 0.35 + 0.65 * t });
  const ring = (o, k, t, dd) => { void dd; return [c(add(o, sd, -W * k), t, lerp(ao * 0.8, 1, t)), c(add(o, up, W * 0.62 * k), t, lerp(ao, 1, t)), c(add(o, sd, W * k), t, lerp(ao * 0.8, 1, t))]; };
  const tip = c(add(add(p, d, L), bend || [0, 0, 0]), 1);
  const cap = (A) => { S.poly([A[0], A[1], tip].reverse(), { tone }); S.poly([A[1], A[2], tip].reverse(), { tone: cl(tone + 0.2) }); S.poly([A[2], A[0], tip].reverse(), { tone: cl(tone - 0.2) }); };
  const A = ring(root, 1, 0);
  if (segs < 2) { cap(A); return; }
  const B = ring(add(add(p, d, L * 0.5), bend ? bend.map((x) => x * 0.22) : [0, 0, 0]), 0.82, 0.45);
  for (let k = 0; k < 3; k++) { const k2 = (k + 1) % 3; S.poly([A[k], A[k2], B[k2], B[k]].reverse(), { tone: cl(tone + [0, 0.2, -0.2][k]) }); }
  cap(B);
}
/** a flat dash lying on the coat: a long thin kite */
export function stroke(S, { p, n, d, L, W, c, w, tone = 0.5 }, planes = null) {
  if (planes) { const h = planes(p, n); if (!h) return; p = h.p; n = h.n; }
  const t = norm3(sub(d, n.map((x) => x * dot3(d, n)))), s = cross3(t, n), o = add(p, n, 0.0028), k = (q) => ({ p: q, n, c, w, ao: 1, ...FUR, thin: 0 });
  S.poly([k(add(o, t, -L * 0.42)), k(add(o, s, W)), k(add(o, t, L * 0.58)), k(add(o, s, -W))], { tone, n });
}

export function tufts(S, { body, head, wOf, toHead, lo }) {
  const T0 = S.tri.slice(), nT = T0.length;          // the planes that are there already: where does a line through p along n cross one?
  const planes = (p, n) => { let best = null, bd = 0.045; for (let i = 0; i < nT; i += 3) { const a = S.v[T0[i]].p; if (Math.abs(a[0] - p[0]) > 0.16 || Math.abs(a[1] - p[1]) > 0.16 || Math.abs(a[2] - p[2]) > 0.16) continue; const b = S.v[T0[i + 1]].p, c = S.v[T0[i + 2]].p, e1 = sub(b, a), e2 = sub(c, a), m = norm3(cross3(e1, e2)), dn = dot3(m, n); if (dn < 0.4) continue; const t = dot3(sub(a, p), m) / dn; if (Math.abs(t) > bd) continue; const q = add(p, n, t), g = (u, v, w) => dot3(cross3(sub(v, u), sub(w, u)), m); if (g(a, b, q) < 0 || g(b, c, q) < 0 || g(c, a, q) < 0) continue; bd = Math.abs(t); best = { p: q, n: m }; } return best; };
  const R = rng(191), V = (m, v) => [m.position[v * 3], m.position[v * 3 + 1], m.position[v * 3 + 2]], N = (m, v) => [m.normal[v * 3], m.normal[v * 3 + 1], m.normal[v * 3 + 2]], q = lo ? 0.34 : 1;
  /** scatter: up to `count` places on mesh m where mask(p, n) > a random number, at least `gap` apart */
  const scatter = (m, mask, count, gap) => {
    count = Math.max(1, Math.round(count * q)); if (lo) gap *= 1.5; const out = [], ord = Array.from({ length: m.nv }, (_, i) => i); for (let i = ord.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }
    for (const v of ord) { if (out.length >= count) break; const p = V(m, v), n = N(m, v); if (R() > mask(p, n)) continue; if (out.some((o) => Math.hypot(o.p[0] - p[0], o.p[1] - p[1], o.p[2] - p[2]) < gap)) continue; out.push({ p, n, w: wOf(m, v) }); }
    return out;
  };
  /** direction: mostly along `f` in the skin, lifted by `up` */
  const lay = (n, f, up, wob = 0.18) => { const t = norm3(sub(f, n.map((x) => x * dot3(f, n)))); return norm3([t[0] + n[0] * up + R.r(-wob, wob), t[1] + n[1] * up + R.r(-wob, wob), t[2] + n[2] * up + R.r(-wob, wob)]); };
  const box = (v, a, b, s = 0.02) => cl((v - a) / s + 0.5) * cl((b - v) / s + 0.5), seg = lo ? 1 : 2, fat = lo ? 1.6 : 1;
  const run = (list, f) => { for (const t of list) { const o = f(t, R); if (o) blade(S, { p: t.p, n: t.n, w: t.w, tone: R(), ...o, W: (o.W || 0.01) * fat }); } };
  const coatAt = (t) => coat(t.p, t.n, [0.5, 0.5]);

  S.name('tufts');
  // ---- the rump: long guard hairs that run out over its rear edge, above and beside the tail (nothing lies on the big planes in front of it)
  run(scatter(body, (p, n) => box(p[2], -0.7, -0.5, 0.05) * box(p[1], 0.34, 0.7) * box(-n[2], 0.25, 1.2, 0.3) * (0.1 + 0.9 * box(Math.abs(p[0]), 0.07, 0.24)), 26, 0.045), (t) => { const s = Math.sign(t.p[0]) || 1, L = R.r(0.07, 0.14); return { d: lay(t.n, [s * 0.3, -0.9, -0.5], 0.3, 0.12), L, W: R.r(0.009, 0.014), c0: coatAt(t), c1: mix(mix(coatAt(t), C.steel, 0.45), C.cream, 0.35 * R()), bend: [0, -0.16 * L, 0], segs: seg }; });
  run(scatter(body, (p, n) => box(p[2], -0.62, -0.3, 0.05) * box(p[1], 0.5, 0.75) * box(Math.abs(n[0]), 0.35, 0.9, 0.2), 14, 0.05), (t) => { const s = Math.sign(t.p[0]) || 1, L = R.r(0.05, 0.1); return { d: lay(t.n, [s * 0.35, -0.35, -1], 0.24, 0.1), L, W: R.r(0.008, 0.012), c0: coatAt(t), c1: mix(coatAt(t), C.steel, 0.3 + 0.5 * R()), segs: 1 }; });
  // ---- the ridge of the back: short, upright
  run(scatter(body, (p) => box(Math.abs(p[0]), -0.1, 0.045) * box(p[1], 0.6, 0.8) * box(p[2], -0.56, 0.06), 17, 0.04), (t) => ({ d: lay(t.n, [0, -0.05, -1], 0.42, 0.14), L: R.r(0.05, 0.085), W: R.r(0.007, 0.011), c0: coatAt(t), c1: mix(coatAt(t), C.steel, 0.4 + 0.6 * R()), segs: 1 }));
  // ---- the side of the back: a few, almost flat
  run(scatter(body, (p) => box(Math.abs(p[0]), 0.1, 0.24) * box(p[1], 0.46, 0.68) * box(p[2], -0.45, 0.02), 20, 0.075), (t) => ({ d: lay(t.n, [0, -0.45, -1], 0.13, 0.12), L: R.r(0.06, 0.1), W: R.r(0.009, 0.014), c0: coatAt(t), c1: luck(mix(coatAt(t), R() < 0.5 ? C.steel : C.deep, 0.65), [R(), R()], 0.15, 0.4), segs: 1 }));
  // ---- front edge of the thigh, pale; its lower edge ragged and dark
  run(scatter(body, (p) => box(Math.abs(p[0]), 0.185, 0.3) * box(p[2], -0.08, 0.0) * box(p[1], 0.15, 0.52), 22, 0.032), (t) => ({ d: lay(t.n, [0, -1, -0.12], 0.3, 0.14), L: R.r(0.05, 0.085), W: R.r(0.008, 0.012), c0: C.ash, c1: mix(C.sand, C.cream, R()), segs: 1 }));
  run(scatter(body, (p) => box(Math.abs(p[0]), 0.14, 0.32) * box(p[1], 0.07, 0.165) * box(p[2], -0.56, -0.08), 34, 0.034), (t) => ({ d: lay(t.n, [0, -1, -0.45], 0.25, 0.18), L: R.r(0.05, 0.095), W: R.r(0.01, 0.015), c0: C.deep, c1: mix(R() < 0.6 ? C.deep : C.ash, C.slate, R()), segs: 1 }));
  // ---- belly line and breast: cream
  run(scatter(body, (p) => box(Math.abs(p[0]), 0.08, 0.2) * box(p[1], 0.08, 0.24) * box(p[2], -0.04, 0.2), 22, 0.036), (t) => ({ d: lay(t.n, [0, -1, -0.7], 0.3, 0.16), L: R.r(0.045, 0.08), W: R.r(0.008, 0.012), c0: C.sand, c1: C.cream, segs: 1 }));
  run(scatter(body, (p, n) => box(p[2], 0.27, 0.42) * box(p[1], 0.18, 0.46) * box(n[2], 0.1, 1.1), 26, 0.036), (t) => { const L = R.r(0.07, 0.12); return { d: lay(t.n, [t.p[0] * 1.2, -1, -0.1], 0.4, 0.14), L, W: R.r(0.01, 0.015), c0: mix(C.sand, C.cream, 0.5), c1: C.white, bend: [0, -0.12 * L, -0.1 * L], segs: seg }; });
  // ---- elbows: a tuft that points back; cuffs of the sleeves; the hocks
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    const E = S.rig.world('el' + L), K = S.rig.world('knee' + L);
    run(scatter(body, (p, n) => box(p[0] * s, 0.08, 0.24) * box(p[1], 0.15, 0.27) * box(p[2], 0.05, 0.17) * box(n[2], -1.2, -0.2), 9, 0.026), (t) => { const l = R.r(0.07, 0.115); return { d: lay(t.n, [0, -0.8, -0.8], 0.45, 0.16), L: l, W: R.r(0.009, 0.014), c0: C.ash, c1: mix(C.sand, C.cream, R()), bend: [0, -0.2 * l, 0], segs: seg }; });
    const cuff = (M, y, r, k, c0, c1, l0, l1, bone) => { const cnt = Math.max(4, Math.round(k * (lo ? 0.5 : 1))); for (let i = 0; i < cnt; i++) { const a = (i / cnt) * Math.PI * 2 + R.r(-0.2, 0.2), n0 = [Math.sin(a), 0, Math.cos(a)], o = mPoint(M, [0, 0, 0]), at = (x) => mPoint(M, x), n = norm3(sub(at(n0), o)), dn = norm3(sub(at([0, -1, 0]), o)); blade(S, { p: at([n0[0] * r, y + R.r(-0.008, 0.012), n0[2] * r * 1.04]), n, d: add(dn, n, 0.32), L: R.r(l0, l1), W: R.r(0.009, 0.013) * fat, c0, c1: mix(c1, C.white, R() * 0.5), w: { [bone + L]: 1 }, tone: R() }); } };
    cuff(E, -0.084, 0.034, 12, C.sand, C.cream, 0.036, 0.06, 'el'); cuff(K, -0.196, 0.036, 10, C.deep, C.ash, 0.036, 0.06, 'knee');
    // ---- cheeks and jowls (weights: the cheek bone, so they shake)
    run(scatter(head, (p) => { const h = toHead(p); return box(h[0] * s, 0.09, 0.2) * box(h[1], -0.11, -0.005) * box(h[2], -0.03, 0.075); }, 15, 0.027), (t) => { const l = R.r(0.07, 0.125); return { d: lay(t.n, [s * 0.3, -0.62, -0.85], 0.4, 0.14), L: l, W: R.r(0.009, 0.014), c0: mix(C.dusk, C.sand, 0.5 + 0.5 * R()), c1: mix(C.cream, C.white, R()), bend: [0, -0.15 * l, 0], segs: seg }; });
    // ---- before the ear, and behind it
    run(scatter(head, (p) => { const h = toHead(p); return box(h[0] * s, 0.055, 0.14) * box(h[1], 0.07, 0.16) * box(h[2], -0.075, 0.06); }, 9, 0.026), (t) => ({ d: lay(t.n, [s * 0.35, 0.25, -1], 0.5, 0.2), L: R.r(0.055, 0.1), W: R.r(0.006, 0.01), c0: C.ash, c1: mix(C.steel, C.cream, R()), segs: 1 }));
  }
  // ---- nape and crown; throat
  run(scatter(head, (p) => { const h = toHead(p); return box(Math.abs(h[0]), -0.1, 0.08) * box(h[1], 0.09, 0.2) * box(h[2], -0.13, 0.03); }, 15, 0.03), (t) => { const h = toHead(t.p); return { d: lay(t.n, [t.p[0] * 2, 0.2, -1], 0.55, 0.2), L: R.r(0.06, 0.115) * (h[2] > -0.05 ? 0.8 : 1), W: R.r(0.006, 0.009), c0: C.slate, c1: mix(C.steel, C.white, 0.5 * R()), segs: 1 }; });
  run(scatter(head, (p, n) => { const h = toHead(p); return box(Math.abs(h[0]), -0.1, 0.12) * box(h[1], -0.3, -0.1) * box(h[2], -0.09, 0.09) * box(n[1], -1.2, -0.15); }, 18, 0.034), (t) => ({ d: lay(t.n, [t.p[0] * 1.5, -0.6, -1], 0.45, 0.16), L: R.r(0.05, 0.09), W: R.r(0.009, 0.013), c0: C.sand, c1: C.white, segs: 1 }));
  // ---- the collar of fur round the root of the tail
  { const M = S.rig.world('tail0'), k = lo ? 6 : 13; for (let i = 0; i < k; i++) { const a = (i / k) * Math.PI * 2, n = [Math.sin(a), Math.cos(a), 0], r = TAIL.r0 * 1.02; blade(S, { p: mPoint(M, [n[0] * r, n[1] * r, 0.012]), n, d: [n[0] * 0.24, n[1] * 0.24 - 0.05, -1], L: R.r(0.075, 0.13), W: R.r(0.012, 0.017) * fat, c0: Math.cos(a) > 0 ? C.slate : C.dark, c1: Math.cos(a) > 0 ? C.ash : C.deep, w: { hips: 0.6, tail0: 0.4 }, tone: R() }); } }
  // ---- dashes: dark on neck and shoulders, light and dark on the back
  if (!lo) {
    S.name('strokes');
    for (const t of scatter(body, (p) => box(Math.abs(p[0]), 0.08, 0.24) * box(p[1], 0.3, 0.63) * box(p[2], -0.03, 0.3), 34, 0.04)) stroke(S, { ...t, d: [0, -0.7, -0.75], L: R.r(0.05, 0.1), W: R.r(0.005, 0.009), c: luck(R() < 0.72 ? C.dark : C.ash, [R(), R()], 0.2, 0.3), tone: R() }, planes);
    for (const t of scatter(body, (p) => box(Math.abs(p[0]), 0.05, 0.26) * box(p[1], 0.28, 0.69) * box(p[2], -0.55, -0.1), 30, 0.07)) stroke(S, { ...t, d: [0, -0.7, -0.7], L: R.r(0.06, 0.12), W: R.r(0.005, 0.009), c: luck(mix(coatAt(t), R() < 0.5 ? C.steel : C.dark, 0.5), [R(), R()], 0.1, 0.3), tone: R() }, planes);
    for (const t of scatter(head, (p) => { const h = toHead(p); return box(Math.abs(h[0]), 0.09, 0.2) * box(h[1], -0.12, 0.09) * box(h[2], -0.16, 0.0); }, 20, 0.034)) stroke(S, { ...t, d: [0, -0.4, -1], L: R.r(0.045, 0.08), W: R.r(0.004, 0.007), c: luck(R() < 0.7 ? C.dark : C.sand, [R(), R()], 0.2, 0.3), tone: R() }, planes);
  }
}
