// UPRIGHT he is another shape: a pear - a round belly sitting between two haunches. The bones alone cannot make that of the trunk he has on all fours (the skin between
// his knees becomes a sheet, and he wears a skirt). So the trunk gets a second form: every corner knows how far it has to move, in rest space, to lie on the sitting body that is
// sculpted here; src/world/rat/skin.js adds it by as much as he sits up (uStand).
//   stand.json: the bones' matrices (rest -> his own space, column by column) while he sits up (pose.js: tall(p, 1, 0.3))
import fs from 'node:fs';

const E = JSON.parse(fs.readFileSync(new URL('./stand.json', import.meta.url))), sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** an egg: centre, half lengths, turned about x, y, z. -> distance (near the skin) */
const egg = (at, r, rot = [0, 0, 0]) => {
  const [a, b, c] = rot, X = [Math.cos(b) * Math.cos(c), Math.cos(b) * Math.sin(c), -Math.sin(b)], Y = [Math.sin(a) * Math.sin(b) * Math.cos(c) - Math.cos(a) * Math.sin(c), Math.sin(a) * Math.sin(b) * Math.sin(c) + Math.cos(a) * Math.cos(c), Math.sin(a) * Math.cos(b)], Z = [Math.cos(a) * Math.sin(b) * Math.cos(c) + Math.sin(a) * Math.sin(c), Math.cos(a) * Math.sin(b) * Math.sin(c) - Math.sin(a) * Math.cos(c), Math.cos(a) * Math.cos(b)];
  return (x, y, z) => { x -= at[0]; y -= at[1]; z -= at[2]; const u = X[0] * x + X[1] * y + X[2] * z, v = Y[0] * x + Y[1] * y + Y[2] * z, w = Z[0] * x + Z[1] * y + Z[2] * z, k0 = Math.hypot(u / r[0], v / r[1], w / r[2]), k1 = Math.hypot(u / (r[0] * r[0]), v / (r[1] * r[1]), w / (r[2] * r[2])); return k1 < 1e-9 ? -Math.min(...r) : k0 * (k0 - 1) / k1; };
};
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
// the sitting body, in his own space (floor y = 0, nose to +z): belly, ribs, the rump he sits on, the root of the tail, the haunches
const BODY = [egg([0, 0.3, -0.19], [0.205, 0.25, 0.27]), egg([0, 0.47, -0.2], [0.208, 0.24, 0.215]), egg([0, 0.62, -0.17], [0.162, 0.25, 0.17]), egg([0, 0.225, -0.35], [0.215, 0.23, 0.18]), egg([0, 0.1, -0.44], [0.085, 0.085, 0.1])];
const HAUNCH = [1, -1].map((s) => egg([s * 0.215, 0.195, -0.15], [0.1, 0.165, 0.205], [-0.3, s * 0.16, s * 0.14]));
const body = (x, y, z) => { let d = BODY[0](x, y, z); for (let i = 1; i < BODY.length; i++) d = smin(d, BODY[i](x, y, z), 0.12); return d; }, haunch = (x, y, z) => HAUNCH[x > 0 ? 0 : 1](x, y, z);
const field = (k) => (x, y, z) => smin(body(x, y, z), haunch(x, y, z), k), e = 1e-3;
const grad = (F, x, y, z) => { const a = F(x + e, y, z) - F(x - e, y, z), b = F(x, y + e, z) - F(x, y - e, z), c = F(x, y, z + e) - F(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };

/** -> { D: per corner of the dense trunk (rest space, x y z), N: the same for the way the skin faces, thigh: per corner, how much it is haunch when he sits (0..1) } */
export function standField(m, rig) {
  if (m.stand) return m.stand; const nb = m.nb, nv = m.nv, rep = m.rep, D = new Float64Array(nv * 3), thigh = new Float32Array(nv), M = rig.bones.map((b) => E[b.name] || null), knee = [rig.index('kneeL'), rig.index('kneeR')];
  const A = new Float64Array(nv * 9), Q = new Float64Array(nv * 3), K = new Float32Array(nv), r = (v) => (rep ? rep[v] : v);
  for (let v = 0; v < nv; v++) {          // where the bones alone put it, and how much it may move (breast and shins: not at all)
    const p = [m.position[v * 3], m.position[v * 3 + 1], m.position[v * 3 + 2]], B = new Float64Array(12); let s = 0; for (let b = 0; b < nb; b++) { const w = m.W[v * nb + b]; if (w > 0.004 && M[b]) { const q = M[b]; s += w; for (let c = 0; c < 4; c++) for (let i = 0; i < 3; i++) B[c * 3 + i] += w * q[c * 4 + i]; } } if (s < 0.5) continue; for (let i = 0; i < 12; i++) B[i] /= s;
    for (let i = 0; i < 9; i++) A[v * 9 + i] = B[i]; for (let i = 0; i < 3; i++) Q[v * 3 + i] = B[i] * p[0] + B[3 + i] * p[1] + B[6 + i] * p[2] + B[9 + i]; K[v] = (1 - sst(0.42, 0.66, Q[v * 3 + 1])) * (1 - sst(0.45, 0.85, m.W[v * nb + knee[0]] + m.W[v * nb + knee[1]]));
  }
  // the skin is pulled over the sitting body like a stocking: every corner is drawn towards the middle of its neighbours, along the surface, and laid back onto it, until nothing is
  // stretched or folded. First over a body whose creases are filled, then over the real one. What does not move (breast, shins) holds the edge
  const near = Array.from({ length: nv }, () => new Set()); for (let t = 0; t < m.index.length; t += 3) for (let k = 0; k < 3; k++) { const a = r(m.index[t + k]), b = r(m.index[t + (k + 1) % 3]); if (a !== b) { near[a].add(b); near[b].add(a); } }
  const own = []; for (let v = 0; v < nv; v++) if (r(v) === v && near[v].size) own.push(v); const nbr = near.map((s) => Array.from(s)), P = Q.slice();
  for (const [fill, n, pull] of [[0.16, 90, 0.7], [0.08, 40, 0.6], [0.03, 25, 0.5]]) { const F = field(fill); for (let it = 0; it < n; it++) {
    const C = P.slice(); for (const v of own) {
      if (K[v] < 0.02) continue; let a = 0, b = 0, c = 0; const l = nbr[v], w = 1 / l.length; for (const u of l) { a += C[u * 3] * w; b += C[u * 3 + 1] * w; c += C[u * 3 + 2] * w; } const x = C[v * 3], y = C[v * 3 + 1], z = C[v * 3 + 2], g = grad(F, x, y, z); a -= x; b -= y; c -= z; const dn = a * g[0] + b * g[1] + c * g[2] + F(x, y, z) * (0.9 / pull);
      P[v * 3] = x + pull * (a - dn * g[0]); P[v * 3 + 1] = y + pull * (b - dn * g[1]); P[v * 3 + 2] = z + pull * (c - dn * g[2]); } } }
  for (const v of own) { thigh[v] = sst(0.016, -0.004, haunch(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]) - Math.max(0, body(P[v * 3], P[v * 3 + 1], P[v * 3 + 2])) * 0.5) * sst(0.0, 0.02, body(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]) + 0.012); for (let c = 0; c < 3; c++) D[v * 3 + c] = (P[v * 3 + c] - Q[v * 3 + c]) * K[v]; }
  for (let it = 0; it < 3; it++) { const C = D.slice(); for (const v of own) for (let c = 0; c < 3; c++) { let s = 0; for (const u of nbr[v]) s += C[u * 3 + c]; D[v * 3 + c] = 0.6 * C[v * 3 + c] + 0.4 * s / nbr[v].length; } }
  for (let v = 0; v < nv; v++) { const u = r(v); if (u !== v) { for (let c = 0; c < 3; c++) D[v * 3 + c] = D[u * 3 + c]; thigh[v] = thigh[u]; } }
  if (process.env.STAND_DUMP && !fs.existsSync(process.env.STAND_DUMP)) { const q = [], col = []; for (let v = 0; v < nv; v++) { q.push(Q[v * 3] + D[v * 3], Q[v * 3 + 1] + D[v * 3 + 1], Q[v * 3 + 2] + D[v * 3 + 2]); col.push(...(thigh[v] > 0.5 ? [0.3, 0.3, 0.45] : m.position[v * 3 + 1] < 0.2 ? [0.8, 0.7, 0.6] : [0.4, 0.4, 0.4])); } fs.writeFileSync(process.env.STAND_DUMP, JSON.stringify({ near: { q, ix: Array.from(m.index), col, fur: new Array(nv).fill(0) } })); }
  // how the skin faces there
  const F = new Float64Array(nv * 3); for (let t = 0; t < m.index.length; t += 3) { const [i, j, k] = [r(m.index[t]), r(m.index[t + 1]), r(m.index[t + 2])], at = (v, c) => Q[v * 3 + c] + D[v * 3 + c], u = [0, 1, 2].map((c) => at(j, c) - at(i, c)), w = [0, 1, 2].map((c) => at(k, c) - at(i, c)), x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const v of [i, j, k]) for (let c = 0; c < 3; c++) F[v * 3 + c] += x[c]; }
  // back into rest space: the inverse of the bones' blend
  const out = new Float32Array(nv * 3), N = new Float32Array(nv * 3); let max = 0;
  for (let v = 0; v < nv; v++) {
    const B = A.subarray(v * 9, v * 9 + 9), a = B[0], b = B[3], c = B[6], d = B[1], f = B[4], g = B[7], h = B[2], i = B[5], j = B[8], det = a * (f * j - g * i) - b * (d * j - g * h) + c * (d * i - f * h); if (Math.abs(det) < 1e-3) continue; const back = (x, y, z) => [((f * j - g * i) * x + (c * i - b * j) * y + (b * g - c * f) * z) / det, ((g * h - d * j) * x + (a * j - c * h) * y + (c * d - a * g) * z) / det, ((d * i - f * h) * x + (b * h - a * i) * y + (a * f - b * d) * z) / det];
    out.set(back(D[v * 3], D[v * 3 + 1], D[v * 3 + 2]), v * 3); { const u = r(v), n = back(F[u * 3], F[u * 3 + 1], F[u * 3 + 2]), l = Math.hypot(...n) || 1, k = Math.min(1, K[u] * 1.5); for (let c = 0; c < 3; c++) N[v * 3 + c] = (n[c] / l - m.normal[v * 3 + c]) * k; }
    for (let k = 0; k < 3; k++) { out[v * 3 + k] = Math.max(-0.3, Math.min(0.3, out[v * 3 + k])); max = Math.max(max, Math.abs(out[v * 3 + k])); }
  }
  return m.stand = { D: out, N, thigh, max };
}
/** the corners of blades and strokes that grow on the trunk move with the skin under them */
export function carryAlong(S, m, rig) {
  const { D, N } = m.stand, on = new Set(['hips', 'loin', 'spine', 'chest', 'keelA', 'belly', 'keelB', 'keelC', 'scapL', 'scapR', 'hipL', 'hipR', 'hipHL', 'hipHR', 'kneeL', 'kneeR', 'kneeHL', 'kneeHR'].map((n) => rig.index(n))), cell = 0.04, G = new Map(), key = (x, y, z) => ((x / cell + 64) | 0) * 16384 + ((y / cell + 64) | 0) * 128 + ((z / cell + 64) | 0);
  for (let v = 0; v < m.nv; v++) { const k = key(m.position[v * 3], m.position[v * 3 + 1], m.position[v * 3 + 2]); let l = G.get(k); if (!l) G.set(k, l = []); l.push(v); }
  const roots = new Map();          // (a blade moves as one piece, with its root: its corners share one list of weights, and the root comes first)
  for (const c of S.v) {
    if (c.part === 'scarf' && c.d && c.a !== undefined && !c.st) {          // the band sits looser when he sits up: his shoulders come forward under it (behind, at the knot, it stays where it is)
      const u = Math.cos(c.a), f = Math.min(1, Math.max(0, (0.55 - u) / 0.7)), k = 0.032 * f * f * (3 - 2 * f); c.st = [c.d[0] * k, c.d[1] * k, c.d[2] * k]; c.sn = [0, 0, 0]; continue;
    }
    if (c.st || !/^(tufts|strokes)$/.test(c.part)) continue; if (c.part === 'tufts' && roots.has(c.w)) { c.st = roots.get(c.w).st; c.sn = roots.get(c.w).sn; continue; } const w = Array.isArray(c.w) ? c.w : Object.entries(c.w).map(([n, x]) => [rig.index(n), x]); let s = 0, t = 0; for (const [b, x] of w) { t += x; if (on.has(b)) s += x; } if (s < 0.6 * t) continue;
    let best = -1, bd = 1e9; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) for (const v of G.get(key(c.p[0] + i * cell, c.p[1] + j * cell, c.p[2] + k * cell)) || []) { const d = (m.position[v * 3] - c.p[0]) ** 2 + (m.position[v * 3 + 1] - c.p[1]) ** 2 + (m.position[v * 3 + 2] - c.p[2]) ** 2; if (d < bd) { bd = d; best = v; } }
    if (best >= 0) { c.st = [D[best * 3], D[best * 3 + 1], D[best * 3 + 2]]; c.sn = [N[best * 3], N[best * 3 + 1], N[best * 3 + 2]]; roots.set(c.w, c); }
  }
  // and down onto the planes themselves: where a facet cuts straight across the round clay, a blade that grew on the clay would hang in the air beside him
  const M = rig.bones.map((b) => E[b.name] || null), cache = new Map(), mat = (w) => { let B = cache.get(w); if (B) return B; B = new Float64Array(12); let s = 0; for (const [b, x] of Array.isArray(w) ? w : Object.entries(w).map(([n, x]) => [rig.index(n), x])) if (M[b]) { s += x; for (let c = 0; c < 4; c++) for (let i = 0; i < 3; i++) B[c * 3 + i] += x * M[b][c * 4 + i]; } if (s < 0.5) B = null; else for (let i = 0; i < 12; i++) B[i] /= s; cache.set(w, B); return B; };
  const now = (c) => { const B = mat(c.w); if (!B) return null; const t = c.st || [0, 0, 0], x = c.p[0] + t[0], y = c.p[1] + t[1], z = c.p[2] + t[2]; return [B[0] * x + B[3] * y + B[6] * z + B[9], B[1] * x + B[4] * y + B[7] * z + B[10], B[2] * x + B[5] * y + B[8] * z + B[11]]; };
  const T = []; for (let i = 0; i < S.tri.length; i += 3) { const v = [0, 1, 2].map((k) => S.v[S.tri[i + k]]); if (v[0].part !== 'body') continue; const q = v.map(now); if (q.every(Boolean)) T.push(q); }
  const close = (p, [a, b, c]) => {          // the point of a triangle nearest to p
    const s = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], d = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], at = (o, u, k, w, l) => [0, 1, 2].map((i) => o[i] + u[i] * k + (w ? w[i] * l : 0)), ab = s(b, a), ac = s(c, a), ap = s(p, a), d1 = d(ab, ap), d2 = d(ac, ap); if (d1 <= 0 && d2 <= 0) return a;
    const bp = s(p, b), d3 = d(ab, bp), d4 = d(ac, bp); if (d3 >= 0 && d4 <= d3) return b; const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(a, ab, d1 / (d1 - d3)); const cp = s(p, c), d5 = d(ab, cp), d6 = d(ac, cp); if (d6 >= 0 && d5 <= d6) return c;
    const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(a, ac, d2 / (d2 - d6)); const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return at(b, s(c, b), (d4 - d3) / (d4 - d3 + d5 - d6)); const q = 1 / (va + vb + vc); return at(a, ab, vb * q, ac, vc * q); };
  const up = S.v.map((_, i) => i), find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, at = new Map(), wid = new Map();          // (a blade: triangles that share corners; the blades of one lock are set down one by one)
  S.v.forEach((c, i) => { if (c.part !== 'tufts' || !c.st) return; let q = wid.get(c.w); if (q === undefined) wid.set(c.w, q = wid.size); const k = q + ':' + c.p.map((x) => Math.round(x * 1e4)).join(); if (at.has(k)) up[find(i)] = find(at.get(k)); else at.set(k, i); });
  for (let i = 0; i < S.tri.length; i += 3) if (S.v[S.tri[i]].part === 'tufts') { up[find(S.tri[i + 1])] = find(S.tri[i]); up[find(S.tri[i + 2])] = find(S.tri[i]); }
  const blades = new Map(); S.v.forEach((c, i) => { if (c.part !== 'tufts' || !c.st) return; const g = find(i); let l = blades.get(g); if (!l) blades.set(g, l = []); l.push(c); });
  let moved = 0; for (const l of blades.values()) { const w = l[0].w;
    let bd = 1e9, from = null, to = null; for (const c of l) { const p = now(c); for (const t of T) { const q = close(p, t), d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (d < bd) { bd = d; from = p; to = q; } } } if (!from || bd < 0.004) continue;
    const k = 1 + 0.008 / bd, dx = (to[0] - from[0]) * k, dy = (to[1] - from[1]) * k, dz = (to[2] - from[2]) * k, B = mat(w), a = B[0], b = B[3], c = B[6], d = B[1], f = B[4], g = B[7], h = B[2], i = B[5], j = B[8], det = a * (f * j - g * i) - b * (d * j - g * h) + c * (d * i - f * h); if (Math.abs(det) < 1e-3) continue;
    const r = [((f * j - g * i) * dx + (c * i - b * j) * dy + (b * g - c * f) * dz) / det, ((g * h - d * j) * dx + (a * j - c * h) * dy + (c * d - a * g) * dz) / det, ((d * i - f * h) * dx + (b * h - a * i) * dy + (a * f - b * d) * dz) / det]; const st = l[0].st.map((x, q) => Math.max(-0.3, Math.min(0.3, x + r[q]))); for (const v of l) v.st = st; moved++;
  }
  console.log(`   blades set down on the planes: ${moved} of ${blades.size}`);
}
