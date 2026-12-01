// FACETS. Turns a dense, smooth sculpt into a few hundred / thousand well-placed flat polygons.
//   * quadric-error edge collapse with SUBSET placement: an edge collapses onto one of its two endpoints, so every vertex
//     that survives keeps its own position (it still lies on the sculpted surface), bone weights, AO and thickness;
//   * every triangle keeps the material it was born with, and the lines where two "hard" materials meet (moustache / skin,
//     apron / jacket, scarf / fur) are protected: a vertex on such a line may only slide along it, a corner never moves;
//   * `importance(x, y, z, v)` says how much smaller the facets must be somewhere (faces, hands, paws): the error of a
//     collapse is multiplied by its square;
//   * the result is UN-INDEXED: three vertices per facet, all carrying the facet's one colour and a random "tone" byte
//     (mat[v * 4 + 3]) the shader uses to paint each facet a slightly different value.
// Knobs: target (triangles), importance, borderW (how stiff material borders are), even (how much it prefers evenly sized
// facets over following curvature), flip (smallest allowed cosine between a facet's normal before / after a collapse).

//   apart (per-vertex numbers) + apartMax: two vertices whose values differ by more may never be joined (the two lips: the
//   value is the jaw weight); toneAmp(x, y, z, material) scales the random tone of a facet (1 = the full range).
export function decimate(mesh, S, { target = 1500, importance = null, borderW = 40, even = 6e-4, flip = 0.25, shape = 1.2, softW = 0.12, log = false, apart = null, apartMax = 0.3, toneAmp = null } = {}) {
  const t0 = Date.now();
  const nvIn = mesh.nv, P = mesh.position, idx = mesh.index, MAT = mesh.mat, nm = S.mats.length;
  const hard = S.mats.map((m) => !m.soft);
  // ---- weld the copies of split border vertices
  let rep = mesh.rep;
  if (!rep) {
    rep = new Int32Array(nvIn); const seen = new Map();
    for (let v = 0; v < nvIn; v++) { const k = Math.round(P[v * 3] * 2e4) + ',' + Math.round(P[v * 3 + 1] * 2e4) + ',' + Math.round(P[v * 3 + 2] * 2e4); const q = seen.get(k); if (q === undefined) { seen.set(k, v); rep[v] = v; } else rep[v] = q; }
  }
  const nt0 = idx.length / 3, T = new Int32Array(nt0 * 3), cls = new Int16Array(nt0), alive = new Uint8Array(nt0);
  const vt = Array.from({ length: nvIn }, () => []);          // vertex -> its triangles
  const wm = new Float32Array(nm);
  let nt = 0;
  for (let t = 0; t < nt0; t++) {
    const a = rep[idx[t * 3]], b = rep[idx[t * 3 + 1]], c = rep[idx[t * 3 + 2]];
    T[t * 3] = a; T[t * 3 + 1] = b; T[t * 3 + 2] = c;
    if (a === b || b === c || a === c) continue;
    wm.fill(0);
    for (let k = 0; k < 3; k++) { const v = idx[t * 3 + k], bl = MAT[v * 4 + 2] / 255; wm[MAT[v * 4]] += 1 - bl; wm[MAT[v * 4 + 1]] += bl; }
    let m0 = 0; for (let m = 1; m < nm; m++) if (wm[m] > wm[m0]) m0 = m;
    cls[t] = m0; alive[t] = 1; nt++; vt[a].push(t); vt[b].push(t); vt[c].push(t);
  }
  const ntStart = nt;
  // ---- quadrics
  const Q = new Float64Array(nvIn * 10);
  const addPlane = (v, a, b, c, d, w) => { const o = v * 10; Q[o] += w * a * a; Q[o + 1] += w * a * b; Q[o + 2] += w * a * c; Q[o + 3] += w * a * d; Q[o + 4] += w * b * b; Q[o + 5] += w * b * c; Q[o + 6] += w * b * d; Q[o + 7] += w * c * c; Q[o + 8] += w * c * d; Q[o + 9] += w * d * d; };
  const qerr = (u, v, x, y, z) => {
    let e = 0;
    for (const o of [u * 10, v * 10]) e += Q[o] * x * x + 2 * Q[o + 1] * x * y + 2 * Q[o + 2] * x * z + 2 * Q[o + 3] * x + Q[o + 4] * y * y + 2 * Q[o + 5] * y * z + 2 * Q[o + 6] * y + Q[o + 7] * z * z + 2 * Q[o + 8] * z + Q[o + 9];
    return e;
  };
  const fn = [0, 0, 0];
  const faceN = (a, b, c) => {
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    fn[0] = uy * vz - uz * vy; fn[1] = uz * vx - ux * vz; fn[2] = ux * vy - uy * vx; return Math.hypot(fn[0], fn[1], fn[2]);
  };
  for (let t = 0; t < nt0; t++) {
    if (!alive[t]) continue;
    const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2], l = faceN(a, b, c); if (l < 1e-14) continue;
    const nx = fn[0] / l, ny = fn[1] / l, nz = fn[2] / l, d = -(nx * P[a * 3] + ny * P[a * 3 + 1] + nz * P[a * 3 + 2]), w = l * 0.5;
    addPlane(a, nx, ny, nz, d, w); addPlane(b, nx, ny, nz, d, w); addPlane(c, nx, ny, nz, d, w);
  }
  // borders: an edge between two materials (or on an open rim) gets a plane standing on it, so that sliding off costs
  const edgeTris = (u, v, out) => { out.length = 0; for (const t of vt[u]) if (T[t * 3] === v || T[t * 3 + 1] === v || T[t * 3 + 2] === v) out.push(t); return out; };
  const et = [];
  /** 0 = ordinary edge, 1 = soft colour change, 2 = hard border / open rim, 3 = non-manifold */
  const edgeKind = (u, v) => {
    edgeTris(u, v, et);
    if (et.length === 1) return 2; if (et.length > 2) return 3; if (et.length < 2) return 0;
    const a = cls[et[0]], b = cls[et[1]]; if (a === b) return 0;
    return hard[a] && hard[b] ? 2 : 1;
  };
  for (let t = 0; t < nt0; t++) {
    if (!alive[t]) continue;
    for (let k = 0; k < 3; k++) {
      const u = T[t * 3 + k], v = T[t * 3 + (k + 1) % 3];
      const kind = edgeKind(u, v); if (!kind) continue;
      if (et.length === 2 && u > v) continue;                 // (once per edge)
      const l = faceN(T[t * 3], T[t * 3 + 1], T[t * 3 + 2]); if (l < 1e-14) continue;
      const ex = P[v * 3] - P[u * 3], ey = P[v * 3 + 1] - P[u * 3 + 1], ez = P[v * 3 + 2] - P[u * 3 + 2], el = Math.hypot(ex, ey, ez) || 1;
      let bx = ey * fn[2] - ez * fn[1], by = ez * fn[0] - ex * fn[2], bz = ex * fn[1] - ey * fn[0]; const bl = Math.hypot(bx, by, bz) || 1; bx /= bl; by /= bl; bz /= bl;
      const d = -(bx * P[u * 3] + by * P[u * 3 + 1] + bz * P[u * 3 + 2]), w = (kind === 1 ? softW : 1) * borderW * el * el;
      addPlane(u, bx, by, bz, d, w); addPlane(v, bx, by, bz, d, w);
    }
  }
  // ---- how fine must the facets be here?
  const imp = new Float32Array(nvIn).fill(1);
  if (importance) for (let v = 0; v < nvIn; v++) if (vt[v].length) imp[v] = importance(P[v * 3], P[v * 3 + 1], P[v * 3 + 2], v);

  // ---- can u collapse onto v, and what does it cost?  (Infinity = not allowed)
  const nbU = new Set(), nbV = new Set(), n0 = [0, 0, 0];
  const cost = (u, v) => {
    if (apart && Math.abs(apart[u] - apart[v]) > apartMax) return Infinity;
    const kind = edgeKind(u, v); if (kind === 3) return Infinity;
    const nOnEdge = et.length;
    // a vertex on a hard border may only slide along that border; a corner of borders never moves
    let hb = 0, nonMan = false; nbU.clear();
    for (const t of vt[u]) for (let k = 0; k < 3; k++) { const w = T[t * 3 + k]; if (w !== u) nbU.add(w); }
    for (const w of nbU) { const k2 = edgeKind(u, w); if (k2 === 2) hb++; else if (k2 === 3) nonMan = true; }
    if (nonMan) return Infinity;
    if (hb) { if (hb !== 2 || kind !== 2) return Infinity; }
    // the link condition keeps the surface a surface
    nbV.clear(); for (const t of vt[v]) for (let k = 0; k < 3; k++) { const w = T[t * 3 + k]; if (w !== v) nbV.add(w); }
    let common = 0; for (const w of nbU) if (nbV.has(w)) common++;
    edgeTris(u, v, et); if (common !== nOnEdge) return Infinity;
    // no facet may flip over or collapse to a sliver
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    let qmin = 1;
    for (const t of vt[u]) {
      const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; if (a === v || b === v || c === v) continue;
      const l0 = faceN(a, b, c); n0[0] = fn[0]; n0[1] = fn[1]; n0[2] = fn[2];
      const a2 = a === u ? v : a, b2 = b === u ? v : b, c2 = c === u ? v : c, l1 = faceN(a2, b2, c2);
      if (l1 < 1e-12) return Infinity;
      if (l0 > 1e-12 && (n0[0] * fn[0] + n0[1] * fn[1] + n0[2] * fn[2]) < flip * l0 * l1) return Infinity;
      const s = (P[a2 * 3] - P[b2 * 3]) ** 2 + (P[a2 * 3 + 1] - P[b2 * 3 + 1]) ** 2 + (P[a2 * 3 + 2] - P[b2 * 3 + 2]) ** 2 + (P[b2 * 3] - P[c2 * 3]) ** 2 + (P[b2 * 3 + 1] - P[c2 * 3 + 1]) ** 2 + (P[b2 * 3 + 2] - P[c2 * 3 + 2]) ** 2 + (P[c2 * 3] - P[a2 * 3]) ** 2 + (P[c2 * 3 + 1] - P[a2 * 3 + 1]) ** 2 + (P[c2 * 3 + 2] - P[a2 * 3 + 2]) ** 2;
      const q = 3.4641 * l1 / s; if (q < qmin) qmin = q;
    }
    const dx = P[u * 3] - x, dy = P[u * 3 + 1] - y, dz = P[u * 3 + 2] - z, l2 = dx * dx + dy * dy + dz * dz;
    const s = Math.max(imp[u], imp[v]);
    return (Math.max(0, qerr(u, v, x, y, z)) + even * l2 * l2) * s * s * s * s * (1 + shape * (1 - qmin) * (1 - qmin));
  };
  // ---- a heap of candidate collapses (lazy: an entry is thrown away if either end has changed since it was made)
  const stamp = new Int32Array(nvIn), heap = [];
  const push = (e) => { let i = heap.length; heap.push(e); while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= e[0]) break; heap[i] = heap[p]; i = p; } heap[i] = e; };
  const pop = () => {
    const top = heap[0], e = heap.pop(), n = heap.length;
    if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; }
    return top;
  };
  const consider = (u, v) => {
    const c1 = cost(u, v), c2 = cost(v, u);
    if (c1 === Infinity && c2 === Infinity) return;
    if (c1 <= c2) push([c1, u, v, stamp[u], stamp[v]]); else push([c2, v, u, stamp[v], stamp[u]]);
  };
  for (let t = 0; t < nt0; t++) { if (!alive[t]) continue; for (let k = 0; k < 3; k++) { const u = T[t * 3 + k], v = T[t * 3 + (k + 1) % 3]; if (u < v || edgeTris(u, v, et).length === 1) consider(u, v); } }
  const ring = new Set();
  while (nt > target && heap.length) {
    const e = pop(), u = e[1], v = e[2];
    if (stamp[u] !== e[3] || stamp[v] !== e[4]) continue;
    // collapse u onto v
    for (const t of vt[u]) {
      const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2];
      if (a === v || b === v || c === v) {
        alive[t] = 0; nt--;
        for (const w of [a, b, c]) if (w !== u) { const l = vt[w], i = l.indexOf(t); if (i >= 0) { l[i] = l[l.length - 1]; l.pop(); } }
      } else { if (a === u) T[t * 3] = v; else if (b === u) T[t * 3 + 1] = v; else T[t * 3 + 2] = v; vt[v].push(t); }
    }
    vt[u] = [];
    for (let k = 0; k < 10; k++) Q[v * 10 + k] += Q[u * 10 + k];
    imp[v] = Math.max(imp[v], imp[u] * 0.9);
    // everything around v must be costed again
    ring.clear(); for (const t of vt[v]) for (let k = 0; k < 3; k++) ring.add(T[t * 3 + k]);
    for (const w of ring) stamp[w]++;
    stamp[u]++;
    for (const w of ring) {
      if (w === v) continue;
      consider(v, w);
    }
    // (edges between two ring vertices changed validity too)
    for (const t of vt[v]) { const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; const o = a === v ? [b, c] : b === v ? [c, a] : [a, b]; consider(o[0], o[1]); }
    for (const w of ring) { if (w === v) continue; for (const t of vt[w]) for (let k = 0; k < 3; k++) { const x = T[t * 3 + k]; if (x !== w && !ring.has(x)) consider(w, x); } }
  }

  // ---- write the facets out: three vertices each, one colour each
  const nv = nt * 3, o = { position: new Float32Array(nv * 3), normal: new Float32Array(nv * 3), index: new Array(nv), mat: new Uint8Array(nv * 4), skinI: new Uint8Array(nv * 4), skinW: new Uint8Array(nv * 4), misc: new Uint8Array(nv * 4), nv, cell: mesh.cell, facets: nt };
  if (mesh.flow) o.flow = new Int8Array(nv * 3);
  let q = 0, seed = 12345;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let t = 0; t < nt0; t++) {
    if (!alive[t]) continue;
    const C = cls[t]; wm.fill(0); let ao = 0;
    for (let k = 0; k < 3; k++) {
      const r = T[t * 3 + k], vm0 = MAT[r * 4], vm1 = MAT[r * 4 + 1], bl = MAT[r * 4 + 2] / 255; ao += mesh.misc[r * 4];
      if (vm0 === C) { if (vm1 !== C) wm[vm1] += bl; } else if (vm1 === C) wm[vm0] += 1 - bl; else if (!hard[C] || !hard[vm0]) wm[vm0] += (1 - bl) * 0.5;
    }
    let m1 = C, w1 = 0; for (let m = 0; m < nm; m++) if (m !== C && wm[m] > w1) { w1 = wm[m]; m1 = m; }
    let tone = Math.floor(rnd() * 256); ao /= 3;
    if (toneAmp) { const a = T[t * 3] * 3, b = T[t * 3 + 1] * 3, c = T[t * 3 + 2] * 3; tone = Math.round(127.5 + (tone - 127.5) * toneAmp((P[a] + P[b] + P[c]) / 3, (P[a + 1] + P[b + 1] + P[c + 1]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3, C)); }
    const blend = Math.round(255 * Math.min(1, w1 / 3));
    for (let k = 0; k < 3; k++, q++) {
      const r = T[t * 3 + k];
      for (let c = 0; c < 3; c++) { o.position[q * 3 + c] = P[r * 3 + c]; o.normal[q * 3 + c] = mesh.normal[r * 3 + c]; if (o.flow) o.flow[q * 3 + c] = mesh.flow[r * 3 + c]; }
      for (let c = 0; c < 4; c++) { o.skinI[q * 4 + c] = mesh.skinI[r * 4 + c]; o.skinW[q * 4 + c] = mesh.skinW[r * 4 + c]; o.misc[q * 4 + c] = mesh.misc[r * 4 + c]; }
      o.misc[q * 4] = Math.round(0.5 * mesh.misc[r * 4] + 0.5 * ao);
      o.mat[q * 4] = C; o.mat[q * 4 + 1] = m1; o.mat[q * 4 + 2] = blend; o.mat[q * 4 + 3] = tone;
      o.index[q] = q;
    }
  }
  if (log) console.log(`   facets: ${ntStart} -> ${nt} tris  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  o.trisBefore = ntStart;
  return o;
}

/**
 * Surface nets put one vertex in every cell, so where two sheets of the surface pass through the same cell (the bottom of a
 * sharp crevice: a moustache against a cheek, a tuft of hair against the skull) four triangles end up on one edge. Such an
 * edge - and everything round it - can never be collapsed. This pulls the sheets apart again: the triangles round each
 * vertex are grouped into fans (neighbours across an ordinary edge, or the two that bound the same solid wedge at a bad
 * edge) and every fan after the first gets its own copy of the vertex. Nothing moves; the result is a new mesh for decimate().
 */
export function splitNonManifold(mesh) {
  const rep = mesh.rep, idx = mesh.index, P = mesh.position, nt = idx.length / 3, nv = mesh.nv;
  const key = (a, b) => (a < b ? a * 4194304 + b : b * 4194304 + a), E = new Map();
  for (let t = 0; t < nt; t++) { const a = rep[idx[t * 3]], b = rep[idx[t * 3 + 1]], c = rep[idx[t * 3 + 2]]; if (a === b || b === c || a === c) continue; for (const [u, v] of [[a, b], [b, c], [c, a]]) { const k = key(u, v); let l = E.get(k); if (!l) E.set(k, l = []); l.push(t); } }
  // which triangles belong together across each edge
  const par = new Int32Array(nt * 3); for (let i = 0; i < par.length; i++) par[i] = i;            // union-find over triangle corners
  const find = (i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
  const corner = (t, v) => (rep[idx[t * 3]] === v ? t * 3 : rep[idx[t * 3 + 1]] === v ? t * 3 + 1 : t * 3 + 2);
  const join = (t1, t2, u, v) => { for (const w of [u, v]) { const a = find(corner(t1, w)), b = find(corner(t2, w)); if (a !== b) par[a] = b; } };
  const bad = new Set(); let nBad = 0, nFixed = 0;
  for (const [k, l] of E) {
    const u = Math.floor(k / 4194304), v = k - u * 4194304;
    if (l.length === 2) { join(l[0], l[1], u, v); continue; }
    if (l.length < 2) continue;
    nBad++; bad.add(u); bad.add(v);
    if (l.length !== 4) continue;
    // sort the four triangles round the edge, then pair the ones that enclose a wedge of the solid
    const ax = [P[v * 3] - P[u * 3], P[v * 3 + 1] - P[u * 3 + 1], P[v * 3 + 2] - P[u * 3 + 2]], al = Math.hypot(...ax) || 1; ax[0] /= al; ax[1] /= al; ax[2] /= al;
    const info = l.map((t) => {
      const a = rep[idx[t * 3]], b = rep[idx[t * 3 + 1]], c = rep[idx[t * 3 + 2]], w = a !== u && a !== v ? a : b !== u && b !== v ? b : c;
      let r = [P[w * 3] - P[u * 3], P[w * 3 + 1] - P[u * 3 + 1], P[w * 3 + 2] - P[u * 3 + 2]]; const d = r[0] * ax[0] + r[1] * ax[1] + r[2] * ax[2]; r = [r[0] - ax[0] * d, r[1] - ax[1] * d, r[2] - ax[2] * d];
      const e1 = [P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]], e2 = [P[c * 3] - P[a * 3], P[c * 3 + 1] - P[a * 3 + 1], P[c * 3 + 2] - P[a * 3 + 2]];
      return { t, r, n: [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]] };
    });
    const r0 = info[0].r, s0 = [ax[1] * r0[2] - ax[2] * r0[1], ax[2] * r0[0] - ax[0] * r0[2], ax[0] * r0[1] - ax[1] * r0[0]];
    for (const q of info) q.a = Math.atan2(q.r[0] * s0[0] + q.r[1] * s0[1] + q.r[2] * s0[2], q.r[0] * r0[0] + q.r[1] * r0[1] + q.r[2] * r0[2]);
    info.sort((p, q) => p.a - q.a);
    const inside01 = info[0].n[0] * info[1].r[0] + info[0].n[1] * info[1].r[1] + info[0].n[2] * info[1].r[2] < 0;        // is the wedge from triangle 0 to triangle 1 solid?
    if (inside01) { join(info[0].t, info[1].t, u, v); join(info[2].t, info[3].t, u, v); } else { join(info[1].t, info[2].t, u, v); join(info[3].t, info[0].t, u, v); }
    nFixed++;
  }
  if (!nBad) return mesh;
  // every fan after the first gets its own vertices
  const extra = [], repOut = Array.from(rep), index = Array.from(idx), firstFan = new Map(), fanRep = new Map(), copy = new Map();
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) {
    const c = idx[t * 3 + k], r = rep[c]; if (!bad.has(r)) continue;
    const f = find(t * 3 + k);
    if (!firstFan.has(r)) firstFan.set(r, f);
    if (firstFan.get(r) === f) continue;
    let R = fanRep.get(f); if (R === undefined) { R = nv + extra.length; extra.push(r); repOut.push(R); fanRep.set(f, R); }
    if (c === r) { index[t * 3 + k] = R; continue; }
    const ck = c * 4194304 + f; let d = copy.get(ck); if (d === undefined) { d = nv + extra.length; extra.push(c); repOut.push(R); copy.set(ck, d); }
    index[t * 3 + k] = d;
  }
  const n2 = nv + extra.length, grow = (A, c) => { if (!A) return A; const B = new A.constructor(n2 * c); B.set(A.subarray(0, nv * c)); for (let i = 0; i < extra.length; i++) for (let q = 0; q < c; q++) B[(nv + i) * c + q] = A[extra[i] * c + q]; return B; };
  return { ...mesh, position: grow(P, 3), normal: grow(mesh.normal, 3), mat: grow(mesh.mat, 4), skinI: grow(mesh.skinI, 4), skinW: grow(mesh.skinW, 4), misc: grow(mesh.misc, 4), flow: grow(mesh.flow, 3), index, rep: Int32Array.from(repOut), nv: n2, nbrs: null, nmFixed: nFixed, nmBad: nBad };
}
