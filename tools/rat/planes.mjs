// THE CHISEL. Turns a dense, smooth sculpt into a cut stone: a few dozen / hundred flat POLYGONS that follow the anatomy.
//
// A decimated mesh is triangle soup: the triangles lie any way they like, and what you see is noise. A painter (and a carver) sees
// PLANES: the slab of the haunch, the roof of the shoulder blade, the bevel of the cheekbone. This finds them
// (variational shape approximation: Cohen-Steiner, Alliez, Desbrun 2004):
//   1. the surface is divided into K regions, each as close as possible to one flat plane (Lloyd iterations: grow every region from its
//      flattest triangle, fit its plane again, repeat), with a mild wish to stay compact;
//   2. where three regions meet stands a corner; long curved borders get extra corners; tiny edges are welded;
//   3. the corners are moved onto the planes round them until every polygon really is flat (within a limit: he keeps his shape);
//   4. every polygon is cut into triangles.
// A region never crosses from one CLASS to another (skull / jaw / nose leather ...), so those borders are clean lines.
//
// chisel(mesh, opts) -> { polys: [{ loop: [corner...], n, c, area, cls }], pos: Map corner -> [x, y, z] }    corners are vertex ids of the
// dense mesh, so weights, occlusion and so on are read there.   facets(mesh, cut, paint) -> an un-indexed mesh for the pack.

class Heap {
  constructor(n = 4096) { this.k = new Float64Array(n); this.a = new Int32Array(n); this.b = new Int32Array(n); this.n = 0; }
  push(k, a, b) {
    if (this.n === this.k.length) { const g = (A) => { const B = new A.constructor(A.length * 2); B.set(A); return B; }; this.k = g(this.k); this.a = g(this.a); this.b = g(this.b); }
    let i = this.n++; const K = this.k, A = this.a, B = this.b;
    while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; A[i] = A[p]; B[i] = B[p]; i = p; }
    K[i] = k; A[i] = a; B[i] = b;
  }
  pop() {        // -> this.ta, this.tb
    const K = this.k, A = this.a, B = this.b; this.ta = A[0]; this.tb = B[0]; this.tk = K[0];
    const n = --this.n; if (!n) return; const k = K[n], a = A[n], b = B[n]; let i = 0;
    for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; A[i] = A[c]; B[i] = B[c]; i = c; }
    K[i] = k; A[i] = a; B[i] = b;
  }
}

/**
 * opts: planes (K), weight(x, y, z, v) -> how much finer the planes are there (1 = normal), cls(a, b, c) -> class of a triangle (vertex ids),
 *       compact (0.02 .. 0.3: how round the regions are), bend (corners added on curved borders: smaller = more), minEdge (weld shorter edges),
 *       move (how far a corner may leave the sculpt), iters, seeds: [[x, y, z], ...] (places that must get a plane of their own),
 *       keep(v) -> true: a corner that may not move (kept on the sculpt)
 */
export function chisel(mesh, { planes: K = 200, weight = null, cls = null, compact = 0.1, bend = 0.22, bendAbs = 0.03, minEdge = 0.012, move = 0.03, iters = 14, seeds = null, seed = 7, sym = false, log = null } = {}) {
  const P = mesh.position, rep = mesh.rep, idx = mesh.index, nv = mesh.nv;
  // ---------------------------------------------------------------- welded triangles, their planes, their neighbours
  const T = [], orig = [];
  for (let t = 0; t < idx.length; t += 3) { const a = rep ? rep[idx[t]] : idx[t], b = rep ? rep[idx[t + 1]] : idx[t + 1], c = rep ? rep[idx[t + 2]] : idx[t + 2]; if (a !== b && b !== c && a !== c) { T.push(a, b, c); orig.push(idx[t], idx[t + 1], idx[t + 2]); } }
  const nt = T.length / 3, nrm = new Float64Array(nt * 3), cen = new Float64Array(nt * 3), area = new Float64Array(nt), nb = new Int32Array(nt * 3).fill(-1), kls = new Int32Array(nt), wt = new Float64Array(nt).fill(1);
  const E = new Map(); let total = 0;
  for (let t = 0; t < nt; t++) {
    const a = T[t * 3] * 3, b = T[t * 3 + 1] * 3, c = T[t * 3 + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1e-12;
    nrm[t * 3] = x / l; nrm[t * 3 + 1] = y / l; nrm[t * 3 + 2] = z / l; area[t] = l / 2; total += l / 2;
    for (let q = 0; q < 3; q++) cen[t * 3 + q] = (P[a + q] + P[b + q] + P[c + q]) / 3;
    kls[t] = cls ? cls(orig[t * 3], orig[t * 3 + 1], orig[t * 3 + 2], cen[t * 3], cen[t * 3 + 1], cen[t * 3 + 2]) : 0;
    if (weight) wt[t] = weight(cen[t * 3], cen[t * 3 + 1], cen[t * 3 + 2], T[t * 3]) ** 2;
    for (let k = 0; k < 3; k++) { const u = T[t * 3 + k], v = T[t * 3 + (k + 1) % 3], key = u < v ? u * nv + v : v * nv + u, o = E.get(key); if (o === undefined) E.set(key, t * 3 + k); else if (o >= 0) { nb[t * 3 + k] = (o / 3) | 0; nb[o] = t; E.set(key, -1); } }
  }
  const s2 = total / K;                                         // the area of an average plane
  // ---------------------------------------------------------------- regions
  let rnd = seed >>> 0; const rand = () => { rnd = (rnd * 1664525 + 1013904223) >>> 0; return rnd / 4294967296; };
  let R = []; const asg = new Int32Array(nt).fill(-1), heap = new Heap(nt * 2);
  const region = (t, fixed = false) => ({ n: [nrm[t * 3], nrm[t * 3 + 1], nrm[t * 3 + 2]], c: [cen[t * 3], cen[t * 3 + 1], cen[t * 3 + 2]], seed: t, err: 0, area: 0, fixed });
  const cost = (t, r) => {
    const q = R[r], dx = nrm[t * 3] - q.n[0], dy = nrm[t * 3 + 1] - q.n[1], dz = nrm[t * 3 + 2] - q.n[2];
    const ex = cen[t * 3] - q.c[0], ey = cen[t * 3 + 1] - q.c[1], ez = cen[t * 3 + 2] - q.c[2];
    return wt[t] * area[t] * (dx * dx + dy * dy + dz * dz + compact * (ex * ex + ey * ey + ez * ez) * wt[t] / s2);
  };
  const grow = () => {
    asg.fill(-1); heap.n = 0;
    for (let r = 0; r < R.length; r++) heap.push(-1, R[r].seed, r);
    while (heap.n) { heap.pop(); const t = heap.ta, r = heap.tb; if (asg[t] >= 0) continue; asg[t] = r; for (let k = 0; k < 3; k++) { const u = nb[t * 3 + k]; if (u >= 0 && asg[u] < 0 && kls[u] === kls[t]) heap.push(cost(u, r), u, r); } }
  };
  const fit = () => {
    for (const q of R) { q.sn = [0, 0, 0]; q.sc = [0, 0, 0]; q.area = 0; q.err = 0; q.best = 1e9; q.worst = -1; q.count = 0; }
    for (let t = 0; t < nt; t++) { const r = asg[t]; if (r < 0) continue; const q = R[r], a = area[t]; q.area += a; q.count++; for (let k = 0; k < 3; k++) { q.sn[k] += a * nrm[t * 3 + k]; q.sc[k] += a * cen[t * 3 + k]; } }
    for (const q of R) { const l = Math.hypot(q.sn[0], q.sn[1], q.sn[2]) || 1; if (q.area > 0) { q.n = q.sn.map((v) => v / l); q.c = q.sc.map((v) => v / q.area); } }
    for (let t = 0; t < nt; t++) {
      const r = asg[t]; if (r < 0) continue; const q = R[r], e = cost(t, r); q.err += e;
      const b = e / (wt[t] * area[t]); if (b < q.best) { q.best = b; if (!q.fixed) q.seed = t; }      // the next seed: the triangle most like the plane
      if (b > q.worst) { q.worst = b; q.far = t; }
    }
  };
  // one seed in every class and every separate piece ...
  { const seen = new Uint8Array(nt), st = [];
    for (let t0 = 0; t0 < nt; t0++) { if (seen[t0]) continue; R.push(region(t0)); st.push(t0); seen[t0] = 1; while (st.length) { const t = st.pop(); for (let k = 0; k < 3; k++) { const u = nb[t * 3 + k]; if (u >= 0 && !seen[u] && kls[u] === kls[t]) { seen[u] = 1; st.push(u); } } } } }
  if (seeds) for (const s of seeds) { let b = -1, bd = 1e9; for (let t = 0; t < nt; t++) { const d = (cen[t * 3] - s[0]) ** 2 + (cen[t * 3 + 1] - s[1]) ** 2 + (cen[t * 3 + 2] - s[2]) ** 2; if (d < bd) { bd = d; b = t; } } R.push(region(b, true)); }
  // ... then more where the error is worst, a few at a time
  grow(); fit();
  while (R.length < K) {
    const order = R.map((q, i) => i).filter((i) => R[i].count > 3).sort((a, b) => R[b].err - R[a].err), n = Math.min(K - R.length, Math.max(1, Math.ceil(R.length * 0.25)), order.length);
    if (!n) break;
    for (let i = 0; i < n; i++) { const q = R[order[i]]; R.push(region(q.far)); }
    for (let i = 0; i < 2; i++) { grow(); fit(); }
  }
  for (let i = 0; i < iters; i++) {
    grow(); fit();
    // teleport: the region that is needed least (its neighbour would hardly miss it) goes where the error is worst
    if (i < iters - 5) {
      const adj = new Map();
      for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const u = nb[t * 3 + k]; if (u < 0) continue; const a = asg[t], b = asg[u]; if (a < b && kls[t] === kls[u]) adj.set(a * 65536 + b, 1); }
      let best = null, bd = 1e9;
      for (const key of adj.keys()) { const a = (key / 65536) | 0, b = key % 65536, A = R[a], B = R[b]; if (A.fixed || B.fixed) continue; const dn = (A.n[0] - B.n[0]) ** 2 + (A.n[1] - B.n[1]) ** 2 + (A.n[2] - B.n[2]) ** 2, d = dn * A.area * B.area / (A.area + B.area) * wt[A.seed]; if (d < bd) { bd = d; best = [a, b]; } }
      let w = 0; for (let r = 1; r < R.length; r++) if (R[r].err > R[w].err) w = r;
      if (best && !best.includes(w) && R[w].err > bd * 4) { const gone = R[best[0]].area < R[best[1]].area ? best[0] : best[1], far = R[w].far; R[gone] = region(far); }
    }
  }
  grow(); fit();

  // ---------------------------------------------------------------- corners
  const vt = Array.from({ length: nv }, () => []); for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) vt[T[t * 3 + k]].push(t);
  const anchor = new Uint8Array(nv);
  const mark = () => { for (let v = 0; v < nv; v++) { const l = vt[v]; if (!l.length) continue; let a = -1, b = -1, many = 0; for (const t of l) { const r = asg[t]; if (a < 0) a = r; else if (r !== a) { if (b < 0) b = r; else if (r !== b) { many = 1; break; } } } if (many) anchor[v] = 2; else if (b >= 0) { let open = 0; for (const t of l) for (let k = 0; k < 3; k++) if (nb[t * 3 + k] < 0 && (T[t * 3 + k] === v || T[t * 3 + (k + 1) % 3] === v)) open = 1; if (open) anchor[v] = 2; } } };
  mark();
  /** the closed borders of every region, as lists of vertices */
  const trace = () => {
    const loops = R.map(() => []), done = new Uint8Array(nt * 3);
    for (let t0 = 0; t0 < nt; t0++) for (let k0 = 0; k0 < 3; k0++) {
      const r = asg[t0]; if (r < 0 || done[t0 * 3 + k0]) continue; const u0 = nb[t0 * 3 + k0]; if (u0 >= 0 && asg[u0] === r) continue;
      const loop = []; let t = t0, k = k0, guard = 0;
      while (!done[t * 3 + k] && guard++ < 1e5) {
        done[t * 3 + k] = 1; loop.push(T[t * 3 + k]);
        // turn about the head of this edge, inside the region, until the next border edge
        let v = T[t * 3 + (k + 1) % 3], kk = (k + 1) % 3, tt = t, g2 = 0;
        while (g2++ < 200) { const u = nb[tt * 3 + kk]; if (u < 0 || asg[u] !== r) break; tt = u; kk = T[u * 3] === v ? 0 : T[u * 3 + 1] === v ? 1 : 2; }
        t = tt; k = kk;
      }
      loops[r].push(loop);
    }
    return loops;
  };
  const loops = trace();
  const dist = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
  const off = (v, a, b) => {        // distance of v from the line a-b
    const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], dx = P[b * 3] - ax, dy = P[b * 3 + 1] - ay, dz = P[b * 3 + 2] - az, l2 = dx * dx + dy * dy + dz * dz || 1e-12, px = P[v * 3] - ax, py = P[v * 3 + 1] - ay, pz = P[v * 3 + 2] - az, t = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / l2));
    return Math.hypot(px - dx * t, py - dy * t, pz - dz * t);
  };
  // a loop with fewer than three corners gets them where it is widest
  for (const ls of loops) for (const loop of ls) {
    let c = loop.filter((v) => anchor[v]); let guard = 0;
    while (c.length < 3 && loop.length >= 3 && guard++ < 4) {
      let best = -1, bd = -1;
      for (const v of loop) { if (anchor[v]) continue; let d = 1e9; if (!c.length) d = dist(v, loop[0]) + 1e-6; else if (c.length === 1) d = dist(v, c[0]); else d = off(v, c[0], c[1]); if (d > bd) { bd = d; best = v; } }
      if (best < 0) break; anchor[best] = 1; c = loop.filter((v) => anchor[v]);
    }
  }
  // which two regions does a border vertex lie between? (the bend of a border only matters if the two planes really differ)
  const across = (v, r) => { for (const t of vt[v]) if (asg[t] !== r) return asg[t]; return -1; };
  for (let pass = 0; pass < 6; pass++) {
    let added = 0;
    for (let r = 0; r < R.length; r++) for (const loop of loops[r]) {
      const n = loop.length, at = []; for (let i = 0; i < n; i++) if (anchor[loop[i]]) at.push(i);
      for (let i = 0; i < at.length; i++) {
        const i0 = at[i], i1 = at[(i + 1) % at.length], len = (i1 - i0 + n) % n || n; if (len < 3) continue;
        const a = loop[i0], b = loop[i1]; let bd = 0, bv = -1;
        for (let j = 1; j < len; j++) { const v = loop[(i0 + j) % n], d = off(v, a, b); if (d > bd) { bd = d; bv = v; } }
        if (bv < 0) continue; const o = across(bv, r); if (o >= 0 && o < r) continue;
        const q = R[r], p = o >= 0 ? R[o] : null, dot = p ? q.n[0] * p.n[0] + q.n[1] * p.n[1] + q.n[2] * p.n[2] : 0, sn = p ? Math.sqrt(Math.max(0, 1 - dot * dot)) + (dot < 0 ? 1 : 0) : 1, chord = dist(a, b) || 1e-6;
        const border = p && kls[q.seed] !== kls[p.seed];
        if (bd > minEdge * 0.6 && (bd * sn / chord > bend || bd * sn > bendAbs || (border && (bd / chord > bend * 0.6 || bd > bendAbs * 0.5)))) { anchor[bv] = 1; added++; }
      }
    }
    if (!added) break;
  }
  // ---------------------------------------------------------------- polygons
  const par = new Map(), find = (v) => { let p = par.get(v); if (p === undefined) return v; while (par.get(p) !== undefined) p = par.get(p); return p; };
  let polys = [];
  for (let r = 0; r < R.length; r++) { const ls = loops[r].map((l) => l.filter((v) => anchor[v])).filter((l) => l.length >= 3); if (!ls.length) continue; ls.sort((a, b) => b.length - a.length); polys.push({ r, loops: ls, n: R[r].n.slice(), c: R[r].c.slice(), area: R[r].area, cls: kls[R[r].seed] }); }
  // weld corners that stand too close together
  { const edges = []; const seen = new Set();
    for (const p of polys) for (const l of p.loops) for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length], key = a < b ? a * nv + b : b * nv + a; if (a === b || seen.has(key)) continue; seen.add(key); const w = Math.sqrt(weight ? weight(P[a * 3], P[a * 3 + 1], P[a * 3 + 2], a) : 1); edges.push([dist(a, b) * w, a, b]); }
    edges.sort((x, y) => x[0] - y[0]);
    for (const [d, a, b] of edges) { if (d > minEdge) break; const x = find(a), y = find(b); if (x === y || dist(x, y) > minEdge * 1.6) continue; const mx = sym && Math.abs(P[x * 3]) < 1e-4, my = sym && Math.abs(P[y * 3]) < 1e-4;      // (a corner on the mirror's line stays on it: welded into one beside it, it would leave a slit down the middle)
      if (mx !== my ? mx : anchor[x] >= anchor[y]) par.set(y, x); else par.set(x, y); } }
  const clean = (l) => { let o = []; for (const v of l) { const f = find(v); if (o[o.length - 1] !== f) o.push(f); } while (o.length > 1 && o[0] === o[o.length - 1]) o.pop(); for (let i = 0; i < o.length && o.length >= 3;) { const a = o[(i + o.length - 1) % o.length], b = o[(i + 1) % o.length]; if (a === b) { o.splice(i, 1); const j = i % o.length; if (o[j] === o[(j + o.length - 1) % o.length]) o.splice(j, 1); i = Math.max(0, i - 2); } else i++; } return o; };
  for (const p of polys) p.loops = p.loops.map(clean).filter((l) => l.length >= 3);
  polys = polys.filter((p) => p.loops.length);
  // a region with a hole: cut it open along the shortest bridge
  let holes = 0;
  for (const p of polys) {
    let loop = p.loops[0];
    for (let h = 1; h < p.loops.length; h++) { holes++; const H = p.loops[h]; let b = [0, 0], bd = 1e9; for (let i = 0; i < loop.length; i++) for (let j = 0; j < H.length; j++) { const d = dist(loop[i], H[j]); if (d < bd) { bd = d; b = [i, j]; } } const [i, j] = b; loop = [...loop.slice(0, i + 1), ...H.slice(j), ...H.slice(0, j + 1), ...loop.slice(i)]; }
    p.loop = loop;
  }
  // ---------------------------------------------------------------- flat: every corner onto the planes round it
  const pos = new Map(), home = new Map(), use = new Map();
  for (let i = 0; i < polys.length; i++) for (const v of polys[i].loop) { if (!pos.has(v)) { const x = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]; pos.set(v, x.slice()); home.set(v, x); use.set(v, []); } const u = use.get(v); if (!u.includes(i)) u.push(i); }
  const newell = (loop) => { let x = 0, y = 0, z = 0, cx = 0, cy = 0, cz = 0; for (let i = 0; i < loop.length; i++) { const a = pos.get(loop[i]), b = pos.get(loop[(i + 1) % loop.length]); x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); cx += a[0]; cy += a[1]; cz += a[2]; } const l = Math.hypot(x, y, z) || 1e-9; return { n: [x / l, y / l, z / l], c: [cx / loop.length, cy / loop.length, cz / loop.length], l }; };
  for (let it = 0; it < 60; it++) {
    for (const p of polys) { const f = newell(p.loop), k = it < 20 ? 0.5 : 0.15, n = [0, 1, 2].map((q) => f.n[q] * (1 - k) + p.n0?.[q] * k || f.n[q]), l = Math.hypot(...n); if (!p.n0) p.n0 = p.n.slice(); p.pn = it < 40 ? n.map((v) => v / l) : f.n; p.pd = p.pn[0] * f.c[0] + p.pn[1] * f.c[1] + p.pn[2] * f.c[2]; p.area2 = f.l / 2; }
    for (const [v, x] of pos) {
      const h = home.get(v), eps = 0.02;      // least squares: on every plane, and near home
      let a = eps, b = 0, c = 0, d = eps, e = 0, f = eps, gx = eps * h[0], gy = eps * h[1], gz = eps * h[2];
      for (const i of use.get(v)) { const p = polys[i], n = p.pn, w = Math.min(1, 0.25 + p.area2 / s2); a += w * n[0] * n[0]; b += w * n[0] * n[1]; c += w * n[0] * n[2]; d += w * n[1] * n[1]; e += w * n[1] * n[2]; f += w * n[2] * n[2]; gx += w * n[0] * p.pd; gy += w * n[1] * p.pd; gz += w * n[2] * p.pd; }
      const A = d * f - e * e, B = c * e - b * f, C = b * e - c * d, det = a * A + b * B + c * C || 1e-12;
      let X = (A * gx + B * gy + C * gz) / det, Y = (B * gx + (a * f - c * c) * gy + (b * c - a * e) * gz) / det, Z = (C * gx + (b * c - a * e) * gy + (a * d - b * b) * gz) / det;
      const dx = X - h[0], dy = Y - h[1], dz = Z - h[2], l = Math.hypot(dx, dy, dz), m = move; if (l > m) { X = h[0] + dx * m / l; Y = h[1] + dy * m / l; Z = h[2] + dz * m / l; }
      if (sym && Math.abs(h[0]) < 1e-4) X = 0;
      x[0] = x[0] * 0.4 + X * 0.6; x[1] = x[1] * 0.4 + Y * 0.6; x[2] = x[2] * 0.4 + Z * 0.6;
    }
  }
  let flat = 0, cnt = 0; for (const p of polys) { const f = newell(p.loop); p.n = f.n; p.c = f.c; p.area = f.l / 2; for (const v of p.loop) { const x = pos.get(v); flat += Math.abs((x[0] - f.c[0]) * f.n[0] + (x[1] - f.c[1]) * f.n[1] + (x[2] - f.c[2]) * f.n[2]); cnt++; } }
  polys = polys.filter((p) => p.area > 1e-7);
  if (log) console.log(`   ${log}: ${nt} triangles -> ${polys.length} planes, ${pos.size} corners, off flat ${(flat / cnt * 1000).toFixed(2)}e-3${holes ? ', ' + holes + ' holes bridged' : ''}`);
  return { polys, pos };
}

/** cut a flat polygon (list of 3D points, normal n) into triangles, best-shaped ears first. Returns index triples */
export function earcut3(pts, n) {
  const ax = Math.abs(n[0]) > 0.7 ? [0, 1, 0] : [1, 0, 0], u = norm3(cross3(ax, n)), v = cross3(n, u), Q = pts.map((p) => [dot3(p, u), dot3(p, v)]);
  const ix = pts.map((_, i) => i), out = [], ar = (a, b, c) => (Q[b][0] - Q[a][0]) * (Q[c][1] - Q[a][1]) - (Q[b][1] - Q[a][1]) * (Q[c][0] - Q[a][0]);
  const inside = (p, a, b, c) => { const e = 1e-10; return ar(a, b, p) > e && ar(b, c, p) > e && ar(c, a, p) > e; };
  let guard = 0;
  while (ix.length > 3 && guard++ < 400) {
    let best = -1, bq = -1;
    for (let i = 0; i < ix.length; i++) {
      const a = ix[(i + ix.length - 1) % ix.length], b = ix[i], c = ix[(i + 1) % ix.length], s = ar(a, b, c); if (s <= 1e-12) continue;
      let ok = true; for (const p of ix) if (p !== a && p !== b && p !== c && inside(p, a, b, c)) { ok = false; break; }
      if (!ok) continue;
      const l = (Q[a][0] - Q[b][0]) ** 2 + (Q[a][1] - Q[b][1]) ** 2 + (Q[b][0] - Q[c][0]) ** 2 + (Q[b][1] - Q[c][1]) ** 2 + (Q[c][0] - Q[a][0]) ** 2 + (Q[c][1] - Q[a][1]) ** 2, q = s / l;
      if (q > bq) { bq = q; best = i; }
    }
    if (best < 0) {         // (a twisted little polygon: take the least bad corner)
      let m = -1e9; for (let i = 0; i < ix.length; i++) { const s = ar(ix[(i + ix.length - 1) % ix.length], ix[i], ix[(i + 1) % ix.length]); if (s > m) { m = s; best = i; } }
    }
    out.push([ix[(best + ix.length - 1) % ix.length], ix[best], ix[(best + 1) % ix.length]]); ix.splice(best, 1);
  }
  if (ix.length === 3) out.push([ix[0], ix[1], ix[2]]);
  return out;
}
export const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm3 = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
