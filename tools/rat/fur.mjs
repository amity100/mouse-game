// TOPO's fur: not a coat of hairs but CLUMPS of thin blades, standing where a painter would let the brush run out over the edge: hem of the
// coat, rear edge of the rump, thigh, elbows, cuffs, breast, cheeks, nape. A blade lies almost flat, points where the coat flows, has the
// colour of the coat it grows from and is LIT like it (its corners carry the coat's normal, see src/world/rat/skin.js): inside the shape one
// hardly sees it, at the edge it makes the outline ragged and catches the rim light. Plus a few flat STROKES on the coat: dashes of paint.
import { norm3, cross3, dot3 } from './planes.mjs';
import { sub, add, rng } from './parts.mjs';
import { C, mix, coat, luck, softBody } from './paint.mjs';
import { mPoint } from '../sculpt/sdf.mjs';
import { TAIL } from './rig.mjs';
const LIGHT_COAT = 0.5;

const lerp = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const FUR = { rough: 0.85, fur: 1, skin: 0 };

/** p: root on the skin, n: skin normal, d: where it points, L: length, W: half width, c0 / c1: colour at root / tip, w: weights, bend: extra direction towards the tip, thin: light through the tip */
export function blade(S, { p, n, d, L, W, c0, c1, w, bend = null, ao = 1, tone = 0.5, segs = 1, thin = 0.4, flat = 0.42, nl = null, fur = 1 }) {
  d = norm3(d); let sd = cross3(d, n); if (Math.hypot(...sd) < 0.05) sd = cross3(d, [1, 0, 0]); sd = norm3(sd); const up = norm3(cross3(sd, d)), root = add(add(p, n, -0.25 * W), d, -0.16 * L), ln = nl || norm3(add(n, up, 0.25));
  const c = (q, t, a = 1) => ({ p: q, n: ln, c: mix(c0, c1, t), w, ao: a, ...FUR, fur, thin: thin * t });
  const ring = (o, k, t) => [c(add(o, sd, -W * k), t, lerp(ao, 1, t)), c(add(o, up, W * flat * k), t, 1), c(add(o, sd, W * k), t, lerp(ao, 1, t))];
  const tip = c(add(add(p, d, L), bend || [0, 0, 0]), 1);
  const cap = (A) => { S.poly([A[0], A[1], tip], { tone, n: ln }); S.poly([A[1], A[2], tip], { tone: cl(tone + 0.12), n: ln }); S.poly([A[2], A[0], tip], { tone: cl(tone - 0.2), n: ln }); };
  const A = ring(root, 0.8, 0); if (segs < 2) { cap(A); return; }
  const B = ring(add(add(p, d, L * 0.42), bend ? bend.map((x) => x * 0.2) : [0, 0, 0]), 1, 0.4);
  for (let k = 0; k < 3; k++) { const k2 = (k + 1) % 3; S.poly([A[k], A[k2], B[k2], B[k]], { tone: cl(tone + [0, 0.12, -0.2][k]), n: ln }); }
  cap(B);
}
/** a lock: one long blade and its shorter neighbours, fanned out from one root (k: how many) */
export function lock(S, R, o, k = 3, fan = 0.34) {
  const sd = norm3(cross3(norm3(o.d), o.n)); const dir = R() < 0.5 ? -1 : 1;
  k = k + 3; fan *= 0.36; o = { ...o, W: o.W * 0.42, L: o.L * 1.1, c1: mix(o.c1, C.tip, o.tipK ?? 0.12), thin: Math.max(o.thin ?? 0.4, 0.55) };
  blade(S, o); for (let i = 1; i < k; i++) { const s = (i & 1 ? 1 : -1) * dir, q = 0.92 - 0.09 * i + R.r(-0.08, 0.08), a = fan * (0.4 + 0.26 * i) * s * R.r(0.8, 1.2); blade(S, { ...o, p: add(add(o.p, sd, s * o.W * (2.6 + 2.8 * ((i - 1) >> 1)) * R.r(0.8, 1.2)), norm3(o.d), o.L * R.r(-0.22, 0.22)), d: add(norm3(o.d), sd, a), L: o.L * q, W: o.W * R.r(0.7, 0.95), bend: o.bend ? o.bend.map((x) => x * q) : null, segs: 1, tone: R(), c1: mix(o.c1, o.c0, 0.25) }); }
}
/** a lock of the mantle: a fin that stands on the coat like the edge of a brush stroke - broad at its root, running out to a point close along the outline (art/targets/p1, p2, p4). Two sides, 6 triangles */
export function fin(S, { p, n, d, L, W, lift, c0, c1, w, tone = 0.5, thin = 0.75, drop = 0.12 }) {
  const t = norm3(sub(d, n.map((x) => x * dot3(d, n)))), at = (a, h) => add(add(p, t, a * L), n, h), c = (q, k) => ({ p: q, n, c: mix(c0, c1, k), w, ao: 1, ...FUR, thin: thin * k });
  const r0 = c(at(-0.06, -0.45 * W), 0.1), r1 = c(at(0.1, 0.55 * W), 0.35), m0 = c(at(0.5, lift * 0.34 * L - 0.12 * W), 0.55), m1 = c(at(0.56, lift * 0.5 * L + 0.4 * W), 0.8), T = c(add(at(1, lift * 0.62 * L), [0, -drop * L, 0]), 1);
  for (const [k, q] of [[0, [r0, m0, r1]], [0.1, [r1, m0, m1]], [-0.1, [m0, T, m1]]]) { S.poly(q, { tone: cl(tone + k), n }); S.poly([q[0], q[2], q[1]], { tone: cl(tone + k), n: n.map((x) => -x), keep: true }); }
}
/** a hair of the soft coat: one thin blade standing on edge, both its sides. Only the ones on the outline are ever seen (src/world/rat/skin.js), and there they make a fine bright fringe */
export function hair(S, { p, n, d, L, W, lift, c0, c1, w, tone = 0.5, thin = 0.7 }) {
  const t = norm3(sub(d, n.map((x) => x * dot3(d, n)))), at = (a, h) => add(add(p, t, a * L), n, h), c = (q, k) => ({ p: q, n, c: mix(c0, c1, k), w, ao: 1, ...FUR, thin: thin * k });
  const q = [c(at(-0.05, -0.5 * W), 0.05), c(at(1, lift * L), 1), c(at(0.16, 0.6 * W), 0.3)]; S.poly(q, { tone, n }); S.poly([q[0], q[2], q[1]], { tone, n: n.map((x) => -x), keep: true });
}
/** a flat dash lying on the coat: a long kite */
export function stroke(S, { p, n, d, L, W, c, w, tone = 0.5 }, planes = null) {
  { const k = coat(p, n, [0.5, 0.5]); if (k[0] - k[2] > 0.035 || k[0] * 0.3 + k[1] * 0.59 + k[2] * 0.11 > LIGHT_COAT) return; }      // (never on the pale fur of breast and belly: there a dash is a scratch)
  if (planes) { const h = planes(p, n); if (!h) return; p = h.p; n = h.n; w = h.w; }
  const t = norm3(sub(d, n.map((x) => x * dot3(d, n)))), s = cross3(t, n), o = add(p, n, 0.0028), k = (q) => ({ p: q, n, c, w, ao: 1, ...FUR, thin: 0 });
  S.poly([k(add(o, t, -L * 0.42)), k(add(o, s, W)), k(add(o, t, L * 0.58)), k(add(o, s, -W))], { tone, n });
}
/** which way the coat lies: backwards, down over the flanks, straight down behind */
const flow = (n) => { const a = Math.abs(n[0]), b = cl(-n[2] * 1.3); return norm3([0, -0.85 * a - 1.5 * b, -(1 - 0.75 * b)]); };

export function tufts(S, { body, arm, mirrorW, head, wOf, toHead, rows = [], lo }) {
  const cloth = rows.flat().map((r) => r.p), under = (p, d) => cloth.some((c) => (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2 < d * d);          // (nothing grows through the scarf)
  const T0 = S.tri.slice(), nT = T0.length;          // the planes that are there already: where does a line through p along n cross one?
  const planes = (p, n) => { let best = null, bd = 0.045; for (let i = 0; i < nT; i += 3) { const a = S.v[T0[i]].p; if (Math.abs(a[0] - p[0]) > 0.2 || Math.abs(a[1] - p[1]) > 0.2 || Math.abs(a[2] - p[2]) > 0.2) continue; const b = S.v[T0[i + 1]].p, c = S.v[T0[i + 2]].p, e1 = sub(b, a), e2 = sub(c, a), m = norm3(cross3(e1, e2)), dn = dot3(m, n); if (dn < 0.4) continue; const t = dot3(sub(a, p), m) / dn; if (Math.abs(t) > bd) continue; const q = add(p, n, t), g = (u, v, w) => dot3(cross3(sub(v, u), sub(w, u)), m); const wc = g(a, b, q), wa = g(b, c, q), wb = g(c, a, q); if (wa < 0 || wb < 0 || wc < 0) continue; bd = Math.abs(t); best = { p: q, n: m, i, b: [wa, wb, wc].map((x) => x / (wa + wb + wc || 1)) }; } if (best) { const W = new Map(); for (let k = 0; k < 3; k++) { const l = S.v[T0[best.i + k]].w; for (const [bn, x] of Array.isArray(l) ? l : Object.entries(l).map(([nm, y]) => [S.rig.index(nm), y])) W.set(bn, (W.get(bn) || 0) + x * best.b[k]); } best.w = [...W]; } return best; };          // (its weights: those of the triangle it stands on, so that it never leaves the coat)
  const R = rng(191), V = (m, v) => [m.position[v * 3], m.position[v * 3 + 1], m.position[v * 3 + 2]], N = (m, v) => [m.normal[v * 3], m.normal[v * 3 + 1], m.normal[v * 3 + 2]], q = lo ? 0.42 : 1, seg = lo ? 1 : 2, fat = lo ? 1.5 : 1;
  /** scatter: up to `count` places on mesh m where mask(p, n) > a random number, at least `gap` apart */
  const scatter = (m, mask, count, gap, side = 1) => {
    count = Math.max(1, Math.round(count * q)); if (lo) gap *= 1.5; const out = [], ord = Array.from({ length: m.nv }, (_, i) => i); for (let i = ord.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }
    for (const v of ord) { if (out.length >= count) break; const p = V(m, v), n = N(m, v); p[0] *= side; n[0] *= side; if (R() > mask(p, n)) continue; if (under(p, 0.062)) continue; if (out.some((o) => Math.hypot(o.p[0] - p[0], o.p[1] - p[1], o.p[2] - p[2]) < gap)) continue; const h = planes(p, n); out.push({ p: h ? h.p : p, n: h ? norm3(add(n, h.n, 0.6)) : n, w: h ? h.w : side > 0 ? wOf(m, v) : mirrorW(wOf(m, v)) }); }
    return out;
  };
  /** the place on the mesh nearest to a point */
  const spot = (m, a) => { let b = -1, bd = 1e9; for (let v = 0; v < m.nv; v++) { const d = (m.position[v * 3] - a[0]) ** 2 + (m.position[v * 3 + 1] - a[1]) ** 2 + (m.position[v * 3 + 2] - a[2]) ** 2; if (d < bd) { bd = d; b = v; } } const p = V(m, b), n = N(m, b), h = planes(p, n); return { p: h ? h.p : p, n: h ? norm3(add(n, h.n, 0.6)) : n, w: h ? h.w : wOf(m, b) }; };
  /** direction: mostly along `f` in the skin, lifted by `up` */
  const lay = (n, f, up, wob = 0.1) => { const t = norm3(sub(f, n.map((x) => x * dot3(f, n)))); return norm3([t[0] + n[0] * up + R.r(-wob, wob), t[1] + n[1] * up + R.r(-wob, wob), t[2] + n[2] * up + R.r(-wob, wob)]); };
  const box = (v, a, b, s = 0.02) => cl((v - a) / s + 0.5) * cl((b - v) / s + 0.5);
  const run = (list, f, k = 1) => { for (const t of list) { const o = f(t, R); if (!o || under(add(t.p, norm3(o.d), o.L * 0.35), 0.03)) continue; const b = { p: t.p, n: t.n, w: t.w, tone: 0.35 + 0.4 * R(), segs: 1, ...o, W: (o.W || 0.012) * fat }; if (k > 1 && !lo) lock(S, R, b, k, o.fan); else blade(S, b); } };
  const coatAt = (t) => coat(t.p, t.n, [0.5, 0.5]), lift = (c, k, to = C.steel) => mix(c, to, k);

  S.name('tufts');
  for (const s of [1, -1]) {
    const at = (list) => list.map(([x, y, z]) => spot(body, [s * x, y, z]));
    // ---- the rear edge of the rump, from the small of the back round to the root of the thigh: long locks that run out over the outline
    run(at([[0.1, 0.69, -0.5], [0.17, 0.62, -0.5], [0.21, 0.52, -0.55], [0.228, 0.42, -0.58], [0.225, 0.31, -0.575], [0.21, 0.2, -0.55]]), (t) => { const c = coatAt(t), L = R.r(0.105, 0.15); return { d: lay(t.n, [s * 0.3, -0.8, -0.75], 0.17, 0.05), L, W: 0.0165, tipK: 0.75, c0: c, c1: lift(c, 0.55, R() < 0.5 ? C.steel : C.ash), bend: [0, -0.16 * L, -0.02 * L], segs: seg, thin: 0.6, fan: 0.3 }; }, 4);
    run(at([[0.13, 0.6, -0.56], [0.165, 0.46, -0.6], [0.16, 0.34, -0.61]]), (t) => { const c = coatAt(t), L = R.r(0.08, 0.11); return { d: lay(t.n, [s * 0.15, -1, -0.3], 0.1, 0.05), L, W: 0.014, c0: c, c1: lift(c, 0.35), bend: [0, -0.1 * L, 0], thin: 0.2 }; }, 3);
    // ---- the front edge of the thigh: pale locks from the waist to the knee
    run(at([[0.215, 0.5, -0.06], [0.236, 0.42, -0.04], [0.238, 0.33, -0.02], [0.232, 0.24, -0.02], [0.215, 0.165, -0.04]]), (t) => ({ d: lay(t.n, [s * 0.05, -1, 0.02], 0.13, 0.07), L: R.r(0.085, 0.12), W: 0.0135, c0: mix(C.slate, C.ash, 0.6), c1: mix(C.ash, C.sand, 0.55), segs: 1, thin: 0.45, fan: 0.24 }), 3);
    // ---- behind the shoulder and on the shoulder blade: three locks lying flat
    run(at([[0.15, 0.6, -0.01], [0.19, 0.48, -0.01], [0.185, 0.36, 0.05]]), (t) => { const c = coatAt(t); return { d: lay(t.n, [0, -0.55, -1], 0.1, 0.06), L: R.r(0.08, 0.11), W: 0.015, c0: c, c1: mix(c, R() < 0.5 ? C.steel : C.deep, 0.4), thin: 0.1 }; }, 3);
    // ---- the breast: cream, in two rows under the scarf
    run(at([[0.035, 0.45, 0.36], [0.085, 0.4, 0.34], [0.04, 0.35, 0.365], [0.095, 0.3, 0.32], [0.045, 0.25, 0.33]]), (t) => { const L = R.r(0.095, 0.135); return { d: lay(t.n, [s * 0.14, -1, -0.12], 0.16, 0.06), L, W: 0.018, c0: mix(C.sand, C.cream, 0.55), c1: C.white, tipK: 0.3, bend: [0, -0.14 * L, -0.1 * L], segs: seg, thin: 0.55 }; }, 4);
    // ---- cheeks and jowls (weights: the cheek bone, so they shake)
    const ch = (list) => list.map(([x, y, z]) => { const m = S.rig.world('head'); return spot(head, mPoint(m, [s * x * 1.22, y * 1.22, z * 1.22])); });
    run(ch([[0.152, -0.015, 0.0], [0.148, -0.055, 0.03], [0.128, -0.095, 0.045], [0.14, -0.05, -0.05]]), (t) => { const L = R.r(0.085, 0.125); return { d: lay(t.n, [s * 0.35, -0.55, -1], 0.3, 0.06), L, W: 0.0145, c0: mix(C.dusk, C.sand, 0.6 + 0.4 * R()), c1: mix(C.cream, C.white, R()), tipK: 0.4, bend: [0, -0.14 * L, 0], segs: seg, thin: 0.55 }; }, 4);
    // ---- before the ear, and behind it
    run(ch([[0.09, 0.14, 0.05], [0.06, 0.155, 0.01], [0.13, 0.07, -0.06]]), (t) => { const h = toHead(t.p); return { d: lay(t.n, [s * 0.25, 0.1, -1], 0.4, 0.08), L: R.r(0.06, 0.09), W: 0.0095, c0: mix(C.ash, C.slate, h[2] < 0 ? 0.6 : 0.2), c1: mix(C.steel, C.cream, h[2] < 0 ? 0.2 : 0.6), thin: 0.45 }; }, 3);
  }
  // ---- the ridge of the back: low, pointing backwards; they only show against the light
  run([[-0.012, 0.715, -0.14], [0.014, 0.718, -0.23], [-0.012, 0.715, -0.32], [0.012, 0.705, -0.42], [0, 0.68, -0.5]].map((a) => spot(body, a)), (t) => { const c = coatAt(t); return { d: lay(t.n, [0, 0, -1], 0.24, 0.05), L: R.r(0.085, 0.12), W: 0.012, tipK: 0.7, c0: c, c1: lift(c, 0.3, C.ash), thin: 0.5 }; }, 4);
  // ---- the mantle: locks all over back, flanks and haunches, standing off the coat against the way he runs. One sees only those on the outline (src/world/rat/skin.js), from
  // wherever one looks: there his fur is ragged and full of light
  // (short along back and flanks, in the colour of the coat; only at the haunches, beside the tail, a few long pale ones - as in p1 and p2)
  for (const t of scatter(body, (p, n) => box(p[1], 0.2, 0.85, 0.05) * box(p[2], -0.68, 0.14, 0.05) * box(n[1], -0.3, 1.2, 0.1), 78, 0.066)) {
    const c = coatAt(t), f = flow(t.n), sd = norm3(cross3(f, t.n)), rump = cl((-0.38 - t.p[2]) / 0.12) * cl((0.66 - t.p[1]) / 0.1), L = lerp(R.r(0.04, 0.072), R.r(0.09, 0.16), rump * (R() < 0.6 ? 1 : 0.3)) * (lo ? 1.2 : 1), k = lo ? 1 : R() < 0.55 ? 3 : 2; if (under(add(t.p, f, L * 0.35), 0.03)) continue;
    for (let i = 0; i < k; i++) {
      const s = i ? (i & 1 ? 1 : -1) : 0, q = i ? R.r(0.55, 0.85) : 1, x = R() + 0.25 * rump, pale = x > 0.85;
      fin(S, { p: add(add(t.p, sd, s * R.r(0.008, 0.02)), f, i ? R.r(-0.04, 0.03) : 0), n: t.n, w: t.w, d: add(f, sd, s * R.r(0.05, 0.22) + R.r(-0.06, 0.06)), L: L * q, W: R.r(0.011, 0.02) * fat * (i ? 0.8 : 1), lift: rump > 0.4 ? R.r(0.1, 0.27) : R.r(0.04, 0.2), c0: c, c1: pale ? mix(C.sand, C.cream, R() * 0.7) : x < 0.5 ? lift(c, 0.55, C.steel) : mix(c, C.ash, 0.8), thin: pale ? R.r(0.45, 0.75) : 0.22, tone: R() });
    }
  }
  // ---- belly and breast: cream locks lying along the body, over each other like tiles (upright they hang down, on all fours they point backwards)
  run(scatter(body, (p, n) => box(Math.abs(p[0]), -0.1, 0.15, 0.04) * box(p[2], -0.4, 0.3) * box(n[1], -1.2, -0.35, 0.1), 8, 0.1), (t) => { const L = R.r(0.085, 0.125), l = R(); return { d: lay(t.n, [t.p[0] * 0.8, -0.1, -1], 0.035, 0.06), L, W: R.r(0.015, 0.02), c0: mix(coatAt(t), C.cream, 0.5), c1: l < 0.45 ? C.white : l < 0.75 ? C.cream : C.sand, bend: [0, -0.05 * L, 0], thin: 0.4, fan: 0.22 }; }, 3);
  // ---- the soft fur: a dense fringe of fine short hairs, three to a root, wherever he is not planes
  { const fuzz = (list, f, len, c1of) => { for (const t of list) { const d = f(t), sd = norm3(cross3(norm3(d), t.n)), c = coatAt(t); if (under(add(t.p, norm3(d), 0.03), 0.03)) continue;
      for (let i = 0; i < (lo ? 1 : 3); i++) hair(S, { p: add(add(t.p, sd, (i - 1) * 0.013 * R.r(0.5, 1.4)), norm3(d), R.r(-0.02, 0.02)), n: t.n, w: t.w, d: add(norm3(d), sd, R.r(-0.22, 0.22)), L: R.r(len[0], len[1]) * (lo ? 1.25 : 1), W: R.r(0.0065, 0.0105) * fat, lift: R.r(0.16, 0.42), c0: c, c1: c1of(t, c), thin: R.r(0.45, 0.8), tone: R() }); } };
    const pale = (t, c) => mix(c, R() < 0.6 ? C.cream : C.white, 0.45 + 0.45 * R());
    fuzz(scatter(body, (p, n) => softBody(p, n) > 0.55 && p[2] > -0.5 ? 1 : 0, 150, 0.036), (t) => { const u = cl(-t.n[1]); return [t.n[0] * 0.15, -0.75 * (1 - u) - 0.05, -0.55 - 0.45 * u]; }, [0.045, 0.085], pale);
    for (const s of [1, -1]) fuzz(scatter(arm, (p) => (p[0] * s > 0 ? 1 : 1) * box(p[1], 0.1, 0.42), 26, 0.036, s), (t) => [0, -0.85, -0.5], [0.032, 0.06], pale);
    fuzz(scatter(head, (p, n) => { const h = toHead(p); return h[2] < 0.19 && (h[1] < 0.0 || h[2] < -0.02) ? 1 : 0; }, 64, 0.032), (t) => [t.n[0] * 0.3, -0.45, -1], [0.035, 0.065], pale); }
  // ---- where the cream of the belly runs out into the blue of the flank: a ragged border from the armpit to the thigh
  for (const s of [1, -1]) run([[0.15, 0.27, 0.16], [0.165, 0.24, 0.1], [0.172, 0.22, 0.05], [0.178, 0.2, -0.01], [0.17, 0.33, 0.02], [0.16, 0.36, 0.13]].map(([x, y, z]) => spot(body, [s * x, y, z])), (t) => { const L = R.r(0.08, 0.115); return { d: lay(t.n, [0, 0.2, -1], 0.03, 0.05), L, W: 0.0145, c0: mix(coatAt(t), C.sand, 0.35), c1: mix(C.sand, C.ash, 0.25 + 0.6 * R()), thin: 0.3, fan: 0.26 }; }, 3);
  // ---- the mane: from the back of the skull down to the scarf
  run([[0.0, 0.11, -0.125], [0.05, 0.1, -0.12], [-0.052, 0.098, -0.12], [0.095, 0.06, -0.105], [-0.095, 0.062, -0.105], [0.028, 0.115, -0.15], [-0.03, 0.115, -0.15], [0.115, 0.01, -0.09], [-0.115, 0.012, -0.09]].map(([x, y, z]) => spot(head, mPoint(S.rig.world('head'), [x * 1.22, y * 1.22, z * 1.22]))), (t) => { const L = R.r(0.085, 0.12); return { d: lay(t.n, [t.p[0] * 0.5, -0.35, -1], 0.08, 0.06), L, W: 0.0165, c0: mix(C.slate, C.deep, 0.4), c1: mix(C.slate, R() < 0.5 ? C.steel : C.ash, 0.7), bend: [0, -0.12 * L, 0], thin: 0.2, fan: 0.3 }; }, 3);
  // ---- nape and crown
  run([[0.0, 0.158, -0.02], [0.032, 0.15, -0.05], [-0.034, 0.148, -0.055]].map(([x, y, z]) => spot(head, mPoint(S.rig.world('head'), [x * 1.22, y * 1.22, z * 1.22]))), (t) => ({ d: lay(t.n, [t.p[0] * 3, 0.12, -1], 0.42, 0.08), L: R.r(0.06, 0.09), W: 0.0105, c0: C.slate, c1: mix(C.steel, C.ash, R()), tipK: 0.6, thin: 0.5 }), 3);
  // ---- the hem of the coat: under the thigh dark, along the belly cream. One ragged row
  run(scatter(body, (p) => box(Math.abs(p[0]), 0.15, 0.32) * box(p[1], 0.07, 0.15) * box(p[2], -0.57, -0.06), 30, 0.04), (t) => ({ d: lay(t.n, [0, -1, -0.5], 0.12, 0.12), L: R.r(0.035, 0.062), W: R.r(0.011, 0.016), c0: C.deep, c1: mix(C.deep, C.ash, R()), thin: 0.35 }));          // (short: a long one is a skirt)
  run(scatter(body, (p) => box(Math.abs(p[0]), 0.07, 0.21) * box(p[1], 0.08, 0.24) * box(p[2], -0.05, 0.2), 22, 0.042), (t) => ({ d: lay(t.n, [0, -1, -0.6], 0.2, 0.1), L: R.r(0.055, 0.09), W: R.r(0.011, 0.015), c0: C.sand, c1: C.cream, thin: 0.5 }));
  run(scatter(head, (p, n) => { const h = toHead(p); return box(Math.abs(h[0]), -0.1, 0.1) * box(h[1], -0.3, -0.1) * box(h[2], -0.09, 0.07) * box(n[1], -1.2, -0.15); }, 12, 0.04), (t) => ({ d: lay(t.n, [t.p[0] * 1.5, -0.6, -1], 0.35, 0.1), L: R.r(0.06, 0.09), W: R.r(0.011, 0.014), c0: C.sand, c1: C.white, thin: 0.5 }));
  // ---- elbows: a lock that points back; cuffs of the sleeves; the hocks
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    const E = S.rig.world('el' + L), K = S.rig.world('knee' + L);
    run(scatter(arm, (p, n) => box(p[0] * s, 0.09, 0.24) * box(p[1], 0.16, 0.28) * box(p[2], 0.05, 0.16) * box(n[2], -1.2, -0.25), 3, 0.045, s), (t) => { const l = R.r(0.085, 0.12); return { d: lay(t.n, [0, -0.75, -0.9], 0.22, 0.06), L: l, W: 0.015, c0: mix(C.ash, C.sand, 0.4), c1: mix(C.sand, C.cream, 0.4 + 0.6 * R()), bend: [0, -0.18 * l, 0], segs: seg, thin: 0.5 }; }, 3);
    const cuff = (M, y, r, k, c0, c1, l0, l1, bone) => { const cnt = Math.max(5, Math.round(k * (lo ? 0.6 : 1))); for (let i = 0; i < cnt; i++) { const a = (i / cnt) * Math.PI * 2 + R.r(-0.15, 0.15), n0 = [Math.sin(a), 0, Math.cos(a)], o = mPoint(M, [0, 0, 0]), at = (x) => mPoint(M, x), n = norm3(sub(at(n0), o)), dn = norm3(sub(at([0, -1, 0]), o)); blade(S, { p: at([n0[0] * r, y + R.r(-0.008, 0.012), n0[2] * r * 1.04]), n, d: add(dn, n, 0.2), L: R.r(l0, l1), W: R.r(0.0055, 0.0085) * fat, c0, c1: mix(c1, c0, R() * 0.5), w: { [bone + L]: 1 }, tone: R(), thin: 0.45 }); } };
    cuff(E, -0.074, 0.031, 13, mix(C.sand, C.cream, 0.62), C.cream, 0.018, 0.046, 'el'); cuff(K, -0.194, 0.036, 15, C.deep, mix(C.deep, C.ash, 0.6), 0.04, 0.06, 'knee');
  }
  // ---- the collar of fur round the root of the tail
  { const M = S.rig.world('tail0'), k = lo ? 7 : 13; for (let i = 0; i < k; i++) { const a = (i / k) * Math.PI * 2, n = [Math.sin(a), Math.cos(a), 0], r = TAIL.r0 * 1.16; blade(S, { p: mPoint(M, [n[0] * r, n[1] * r, -0.03]), n, d: [n[0] * -0.1, n[1] * -0.1, -1], L: R.r(0.1, 0.17) * (1 + 0.25 * n[1]), W: R.r(0.02, 0.025) * fat, c0: Math.cos(a) > 0 ? C.slate : C.dark, c1: Math.cos(a) > 0 ? mix(C.slate, C.deep, 0.5) : C.dark, w: { hips: 0.4, tail0: 0.6 }, tone: R(), thin: 0, flat: 0.3, fur: 0.44, nl: norm3([n[0] * 0.5, n[1] * 0.5 + 0.25, -1]) }); } }
  // ---- dashes: flat strokes of a slightly lighter or darker paint, along the flow of the coat
  if (!lo) {
    S.name('strokes');
    for (const t of scatter(body, (p, n) => box(Math.abs(p[0]), 0.07, 0.24) * box(p[1], 0.3, 0.66) * box(p[2], -0.05, 0.17) * box(n[1], -0.5, 1.1) * box(n[2], -1.2, 0.35, 0.2), 12, 0.09)) stroke(S, { ...t, d: flow(t.n), L: R.r(0.08, 0.12), W: R.r(0.012, 0.018), c: luck(mix(coatAt(t), R() < 0.5 ? C.dark : C.steel, 0.2), [R(), R()], 0.06, 0.2), tone: R() }, planes);
    for (const t of scatter(body, (p) => box(Math.abs(p[0]), 0.03, 0.3) * box(p[1], 0.24, 0.72) * box(p[2], -0.58, -0.1), 26, 0.09)) stroke(S, { ...t, d: flow(t.n), L: R.r(0.09, 0.15), W: R.r(0.01, 0.016), c: luck(mix(coatAt(t), R() < 0.6 ? C.steel : C.dark, 0.24), [R(), R()], 0.07, 0.25), tone: R() }, planes);
    for (const t of scatter(head, (p) => { const h = toHead(p); return box(Math.abs(h[0]), 0.09, 0.2) * box(h[1], -0.1, 0.09) * box(h[2], -0.16, 0.0); }, 10, 0.05)) stroke(S, { ...t, d: [0, -0.4, -1], L: R.r(0.055, 0.09), W: R.r(0.006, 0.009), c: luck(mix(coatAt(t), R() < 0.6 ? C.dark : C.sand, 0.35), [R(), R()], 0.1, 0.25), tone: R() }, planes);
  }
}
