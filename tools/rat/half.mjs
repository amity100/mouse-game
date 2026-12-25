// The face is symmetric: only its left half (x > 0) is chiselled, then mirrored. This cuts a dense mesh in two along x = 0.
/** the part of a welded mesh with x >= 0; new corners on the cut have x = 0 exactly */
export function leftHalf(m) {
  const rep = m.rep, P = Array.from(m.position), N = Array.from(m.normal), src = [], ix = [], cut = new Map(); let nv = m.nv;
  const mix = [];                         // for every new vertex: [a, b, t]
  const eps = m.cell * 0.12, X = new Float64Array(nv); for (let v = 0; v < nv; v++) { const r = rep ? rep[v] : v; X[v] = Math.abs(P[r * 3]) < eps ? 0 : P[r * 3]; if (X[v] === 0) P[v * 3] = 0; }
  const edge = (a, b, ca, cb) => {       // a, b: representatives
    const k = a < b ? a * 1e6 + b : b * 1e6 + a, key = k + ':' + (m.mat[ca * 4] | 0); let v = cut.get(key); if (v !== undefined) return v;
    const t = X[a] / (X[a] - X[b]); v = nv++; for (let q = 0; q < 3; q++) { P.push(P[a * 3 + q] + (P[b * 3 + q] - P[a * 3 + q]) * t); N.push(N[a * 3 + q] + (N[b * 3 + q] - N[a * 3 + q]) * t); } P[v * 3] = 0; mix.push([ca, cb, t]); cut.set(key, v); return v;
  };
  for (let t = 0; t < m.index.length; t += 3) {
    const c = [m.index[t], m.index[t + 1], m.index[t + 2]], r = c.map((v) => (rep ? rep[v] : v)), s = r.map((v) => X[v]);
    if (s[0] <= 0 && s[1] <= 0 && s[2] <= 0) continue;
    if (s[0] >= 0 && s[1] >= 0 && s[2] >= 0) { ix.push(...c); continue; }
    const poly = [];
    for (let k = 0; k < 3; k++) { const k2 = (k + 1) % 3; if (s[k] >= 0) poly.push(c[k]); if ((s[k] > 0 && s[k2] < 0) || (s[k] < 0 && s[k2] > 0)) poly.push(edge(r[k], r[k2], c[k], c[k2])); }
    for (let k = 1; k + 1 < poly.length; k++) ix.push(poly[0], poly[k], poly[k + 1]);
  }
  void src;
  const grow = (A, n) => { const B = new A.constructor(nv * n); B.set(A); mix.forEach(([a, b, t], i) => { const v = m.nv + i; for (let q = 0; q < n; q++) B[v * n + q] = n === 4 && A === m.mat ? A[(t < 0.5 ? a : b) * n + q] : A[a * n + q] * (1 - t) + A[b * n + q] * t; }); return B; };
  const rp = new Int32Array(nv); for (let v = 0; v < m.nv; v++) rp[v] = rep ? rep[v] : v; { const seen = new Map(); for (let v = m.nv; v < nv; v++) { const k = Math.round(P[v * 3 + 1] * 1e5) + ',' + Math.round(P[v * 3 + 2] * 1e5); const q = seen.get(k); if (q === undefined) { seen.set(k, v); rp[v] = v; } else rp[v] = q; } }
  return { position: Float32Array.from(P), normal: Float32Array.from(N), index: ix, mat: grow(m.mat, 4), misc: grow(m.misc, 4), W: m.W ? grow(m.W, m.nb) : null, nb: m.nb, nv, rep: rp, cell: m.cell };
}
