// Turns a Sculpt into a triangle mesh (naive surface nets), snaps the vertices onto the true surface, and bakes:
//   smooth normals, material ids, bone weights, ambient occlusion and thickness (for light shining through ears).
// Two finishing passes make the result look modelled rather than scanned:
//   * where two "hard" materials meet (sleeve / skin, lip / face, nose leather / fur) the nearest vertices are slid onto
//     the border and split, so the colour changes along a clean line instead of a staircase of triangles;
//   * skin weights are relaxed over the surface, so joints bend as a smooth gradient instead of a crease.
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

export function meshSculpt(S, { cell, aoStep, thick, margin = 2, log = false, snap = true, smoothW = 2, relax = 3 } = {}) {
  const t0 = Date.now();
  const mn = S.bmin.map((v) => v - cell * margin), mx = S.bmax.map((v) => v + cell * margin);
  const nx = Math.ceil((mx[0] - mn[0]) / cell) + 1, ny = Math.ceil((mx[1] - mn[1]) / cell) + 1, nz = Math.ceil((mx[2] - mn[2]) / cell) + 1;
  const D = new Float32Array(nx * ny * nz);
  for (let k = 0, o = 0; k < nz; k++) { const z = mn[2] + k * cell; for (let j = 0; j < ny; j++) { const y = mn[1] + j * cell; for (let i = 0; i < nx; i++, o++) D[o] = S.dist(mn[0] + i * cell, y, z); } }
  const cx = nx - 1, cy = ny - 1, cz = nz - 1, vid = new Int32Array(cx * cy * cz).fill(-1);
  const pos = [], d8 = new Float32Array(8);
  for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) { const v = D[(i + (c & 1)) + nx * ((j + ((c >> 1) & 1)) + ny * (k + (c >> 2)))]; d8[c] = v; if (v < 0) mask |= 1 << c; }
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of EDGES) {
      const da = d8[a], db = d8[b]; if ((da < 0) === (db < 0)) continue;
      const t = da / (da - db);
      sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++;
    }
    vid[i + cx * (j + cy * k)] = pos.length / 3;
    pos.push(mn[0] + (i + sx / n) * cell, mn[1] + (j + sy / n) * cell, mn[2] + (k + sz / n) * cell);
  }
  const quads = [];
  const V = (i, j, k) => vid[i + cx * (j + cy * k)];
  for (let k = 1; k < cz; k++) for (let j = 1; j < cy; j++) for (let i = 0; i < cx; i++) {
    const a = D[i + nx * (j + ny * k)], b = D[i + 1 + nx * (j + ny * k)]; if ((a < 0) === (b < 0)) continue;
    quads.push(V(i, j - 1, k - 1), V(i, j, k - 1), V(i, j, k), V(i, j - 1, k));
  }
  for (let k = 1; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 1; i < cx; i++) {
    const a = D[i + nx * (j + ny * k)], b = D[i + nx * (j + 1 + ny * k)]; if ((a < 0) === (b < 0)) continue;
    quads.push(V(i - 1, j, k - 1), V(i, j, k - 1), V(i, j, k), V(i - 1, j, k));
  }
  for (let k = 0; k < cz; k++) for (let j = 1; j < cy; j++) for (let i = 1; i < cx; i++) {
    const a = D[i + nx * (j + ny * k)], b = D[i + nx * (j + ny * (k + 1))]; if ((a < 0) === (b < 0)) continue;
    quads.push(V(i - 1, j - 1, k), V(i, j - 1, k), V(i, j, k), V(i - 1, j, k));
  }
  const nv0 = pos.length / 3, P0 = new Float32Array(pos), N0 = new Float32Array(nv0 * 3);
  // snap onto the surface + normals from the field gradient
  const e = cell * 0.35;
  const grad = (x, y, z, out) => { out[0] = S.dist(x + e, y, z) - S.dist(x - e, y, z); out[1] = S.dist(x, y + e, z) - S.dist(x, y - e, z); out[2] = S.dist(x, y, z + e) - S.dist(x, y, z - e); };
  const g = [0, 0, 0];
  const project = (v, its) => {
    let x = P0[v * 3], y = P0[v * 3 + 1], z = P0[v * 3 + 2];
    for (let it = 0; it < its; it++) {
      const d = S.dist(x, y, z); grad(x, y, z, g);
      const gl = Math.hypot(g[0], g[1], g[2]) / (2 * e) || 1, st = Math.max(-cell * 0.5, Math.min(cell * 0.5, d / gl)), il = 1 / (Math.hypot(g[0], g[1], g[2]) || 1);
      x -= g[0] * il * st; y -= g[1] * il * st; z -= g[2] * il * st;
    }
    grad(x, y, z, g); const il = 1 / (Math.hypot(g[0], g[1], g[2]) || 1);
    P0[v * 3] = x; P0[v * 3 + 1] = y; P0[v * 3 + 2] = z; N0[v * 3] = g[0] * il; N0[v * 3 + 1] = g[1] * il; N0[v * 3 + 2] = g[2] * il;
  };
  for (let v = 0; v < nv0; v++) project(v, 2);
  // triangles, wound so that they face outwards
  let idx = [];
  for (let q = 0; q < quads.length; q += 4) {
    let a = quads[q], b = quads[q + 1], c = quads[q + 2], d = quads[q + 3];
    if (a < 0 || b < 0 || c < 0 || d < 0) continue;
    const ux = P0[b * 3] - P0[a * 3], uy = P0[b * 3 + 1] - P0[a * 3 + 1], uz = P0[b * 3 + 2] - P0[a * 3 + 2], vx = P0[d * 3] - P0[a * 3], vy = P0[d * 3 + 1] - P0[a * 3 + 1], vz = P0[d * 3 + 2] - P0[a * 3 + 2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    const nn = fx * (N0[a * 3] + N0[c * 3]) + fy * (N0[a * 3 + 1] + N0[c * 3 + 1]) + fz * (N0[a * 3 + 2] + N0[c * 3 + 2]);
    if (nn < 0) { const t = b; b = d; d = t; }
    const d1 = (P0[a * 3] - P0[c * 3]) ** 2 + (P0[a * 3 + 1] - P0[c * 3 + 1]) ** 2 + (P0[a * 3 + 2] - P0[c * 3 + 2]) ** 2, d2 = (P0[b * 3] - P0[d * 3]) ** 2 + (P0[b * 3 + 1] - P0[d * 3 + 1]) ** 2 + (P0[b * 3 + 2] - P0[d * 3 + 2]) ** 2;
    if (d1 <= d2) idx.push(a, b, c, a, c, d); else idx.push(a, b, d, b, c, d);
  }

  // ---------------------------------------------------------------- relax
  // Surface nets leave a zig-zag wherever two forms meet in a crease. Let every vertex drift towards the middle of its
  // neighbours and drop it back onto the true surface: creases straighten out and the triangles even up.
  if (relax) {
    const nb0 = neighbours(nv0, idx, Array.from({ length: nv0 }, (_, i) => i)), T = new Float32Array(nv0 * 3);
    for (let it = 0; it < relax; it++) {
      for (let v = 0; v < nv0; v++) {
        const a = nb0.start[v], b = nb0.start[v + 1], k = b - a; let x = 0, y = 0, z = 0;
        for (let j = a; j < b; j++) { const q = nb0.list[j]; x += P0[q * 3]; y += P0[q * 3 + 1]; z += P0[q * 3 + 2]; }
        if (!k) { T[v * 3] = P0[v * 3]; T[v * 3 + 1] = P0[v * 3 + 1]; T[v * 3 + 2] = P0[v * 3 + 2]; continue; }
        T[v * 3] = P0[v * 3] * 0.45 + 0.55 * x / k; T[v * 3 + 1] = P0[v * 3 + 1] * 0.45 + 0.55 * y / k; T[v * 3 + 2] = P0[v * 3 + 2] * 0.45 + 0.55 * z / k;
      }
      P0.set(T);
      for (let v = 0; v < nv0; v++) project(v, it === relax - 1 ? 2 : 1);
    }
  }

  // ---------------------------------------------------------------- clean material borders
  const nm = S.mats.length, nb = S.rig.bones.length, hard = S.mats.map((m) => !m.soft);
  const dominant = (x, y, z) => { S.attrs(x, y, z); let m0 = 0, w0 = -1; for (let m = 0; m < nm; m++) if (S.wMat[m] > w0) { w0 = S.wMat[m]; m0 = m; } return m0; };
  const cls = new Int16Array(nv0), snapped = new Uint8Array(nv0);
  for (let v = 0; v < nv0; v++) { const m = dominant(P0[v * 3], P0[v * 3 + 1], P0[v * 3 + 2]); cls[v] = hard[m] ? m : -1; }
  let nSnap = 0;
  if (snap) {
    const seen = new Set(), cand = [];
    for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) {
      let a = idx[t + k], b = idx[t + (k + 1) % 3]; if (a > b) { const q = a; a = b; b = q; }
      if (cls[a] === cls[b] || cls[a] < 0 || cls[b] < 0) continue;
      const key = a * nv0 + b; if (seen.has(key)) continue; seen.add(key);
      const ax = P0[a * 3], ay = P0[a * 3 + 1], az = P0[a * 3 + 2], bx = P0[b * 3] - ax, by = P0[b * 3 + 1] - ay, bz = P0[b * 3 + 2] - az;
      let lo = 0, hi = 1;
      for (let it = 0; it < 7; it++) { const m = (lo + hi) / 2; if (dominant(ax + bx * m, ay + by * m, az + bz * m) === cls[a]) lo = m; else hi = m; }
      const tc = (lo + hi) / 2;
      cand.push([Math.min(tc, 1 - tc) * Math.hypot(bx, by, bz), tc <= 0.5 ? a : b, ax + bx * tc, ay + by * tc, az + bz * tc]);
    }
    cand.sort((p, q) => p[0] - q[0]);
    for (const c of cand) { const v = c[1]; if (snapped[v]) continue; snapped[v] = 1; nSnap++; P0[v * 3] = c[2]; P0[v * 3 + 1] = c[3]; P0[v * 3 + 2] = c[4]; project(v, 2); }
  }
  // which material does each triangle show?  then split the border vertices: one copy per material
  const rep = [], force = [], copies = new Map();
  for (let v = 0; v < nv0; v++) { rep.push(v); force.push(-2); }       // -2: not a border vertex
  if (nSnap) {
    const out = new Array(idx.length);
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t], b = idx[t + 1], c = idx[t + 2]; let tc = -3;
      for (const v of [a, b, c]) if (!snapped[v]) { if (tc === -3 || (tc < 0 && cls[v] >= 0)) tc = cls[v]; }
      if (tc === -3) { const m = dominant((P0[a * 3] + P0[b * 3] + P0[c * 3]) / 3, (P0[a * 3 + 1] + P0[b * 3 + 1] + P0[c * 3 + 1]) / 3, (P0[a * 3 + 2] + P0[b * 3 + 2] + P0[c * 3 + 2]) / 3); tc = hard[m] ? m : -1; }
      for (let k = 0; k < 3; k++) {
        const v = idx[t + k]; if (!snapped[v]) { out[t + k] = v; continue; }
        const key = v * 64 + (tc + 1);
        let id = copies.get(key);
        if (id === undefined) { if (force[v] === -2) { id = v; force[v] = tc; } else { id = rep.length; rep.push(v); force.push(tc); } copies.set(key, id); }
        out[t + k] = id;
      }
    }
    idx = out;
  }
  const nv = rep.length, P = new Float32Array(nv * 3), N = new Float32Array(nv * 3);
  for (let v = 0; v < nv; v++) { const r = rep[v]; P[v * 3] = P0[r * 3]; P[v * 3 + 1] = P0[r * 3 + 1]; P[v * 3 + 2] = P0[r * 3 + 2]; N[v * 3] = N0[r * 3]; N[v * 3 + 1] = N0[r * 3 + 1]; N[v * 3 + 2] = N0[r * 3 + 2]; }

  // ---------------------------------------------------------------- per-vertex attributes
  const mat = new Uint8Array(nv * 4), skinI = new Uint8Array(nv * 4), skinW = new Uint8Array(nv * 4), misc = new Uint8Array(nv * 4);
  const ao0 = aoStep ?? cell * 2.2, th = thick ?? cell * 6;
  let W = new Float32Array(nv0 * nb);
  const m4 = new Uint8Array(nv0 * 4), mi = new Uint8Array(nv0 * 4);
  for (let v = 0; v < nv0; v++) {
    const x = P0[v * 3], y = P0[v * 3 + 1], z = P0[v * 3 + 2], nx_ = N0[v * 3], ny_ = N0[v * 3 + 1], nz_ = N0[v * 3 + 2];
    S.attrs(x, y, z);
    // two strongest materials
    let m0 = 0, m1 = 0, w0 = -1, w1 = -1;
    for (let m = 0; m < nm; m++) { const w = S.wMat[m]; if (w > w0) { m1 = m0; w1 = w0; m0 = m; w0 = w; } else if (w > w1) { m1 = m; w1 = w; } }
    let bl = w1 <= 0 ? 0 : w1 / (w0 + w1);
    if (snap && hard[m0] && hard[m1]) bl = 0;          // the border itself is drawn by the split vertices
    m4[v * 4] = m0; m4[v * 4 + 1] = m1; m4[v * 4 + 2] = Math.round(255 * bl);
    let sum = 0; for (let b = 0; b < nb; b++) sum += S.wBone[b];
    for (let b = 0; b < nb; b++) W[v * nb + b] = S.wBone[b] / (sum || 1);
    // ambient occlusion: how much does nearby geometry close in over this point?
    let occ = 0, wsum = 0;
    for (let s = 1; s <= 5; s++) { const r = ao0 * s, dd = S.dist(x + nx_ * r, y + ny_ * r, z + nz_ * r), w = 1 / s; occ += w * Math.max(0, r - dd) / r; wsum += w; }
    const ao = Math.max(0, Math.min(1, 1 - 1.5 * occ / wsum));
    // thickness: how soon do we come out the other side?
    let thin = 0;
    for (const f of [0.5, 1]) { const r = th * f, inside = -S.dist(x - nx_ * r, y - ny_ * r, z - nz_ * r); thin += 1 - Math.max(0, Math.min(1, inside / r)); }
    mi[v * 4] = Math.round(ao * 255); mi[v * 4 + 1] = Math.round(Math.min(1, thin / 2) * 255);
  }
  // neighbours (on the un-split mesh, so the copies of a border vertex always move together)
  const nbrs = neighbours(nv0, idx, rep);
  // a crease is darker than its surroundings, but baked per vertex it comes out as a row of dark teeth: soften it
  for (let it = 0; it < 2; it++) {
    const A = new Float32Array(nv0);
    for (let v = 0; v < nv0; v++) { const a = nbrs.start[v], b = nbrs.start[v + 1]; let sum = 0; for (let j = a; j < b; j++) sum += mi[nbrs.list[j] * 4]; A[v] = b > a ? 0.4 * mi[v * 4] + 0.6 * sum / (b - a) : mi[v * 4]; }
    for (let v = 0; v < nv0; v++) mi[v * 4] = Math.round(A[v]);
  }
  for (let it = 0; it < smoothW; it++) {
    const W2 = new Float32Array(W.length);
    for (let v = 0; v < nv0; v++) {
      const a = nbrs.start[v], b = nbrs.start[v + 1], k = b - a; if (!k) { for (let q = 0; q < nb; q++) W2[v * nb + q] = W[v * nb + q]; continue; }
      for (let q = 0; q < nb; q++) { let s = 0; for (let j = a; j < b; j++) s += W[nbrs.list[j] * nb + q]; W2[v * nb + q] = 0.5 * W[v * nb + q] + 0.5 * s / k; }
    }
    W = W2;
  }
  for (let v = 0; v < nv; v++) {
    const r = rep[v];
    mat[v * 4] = m4[r * 4]; mat[v * 4 + 1] = m4[r * 4 + 1]; mat[v * 4 + 2] = m4[r * 4 + 2];
    if (force[v] >= 0) { mat[v * 4] = force[v]; mat[v * 4 + 1] = force[v]; mat[v * 4 + 2] = 0; }
    misc[v * 4] = mi[r * 4]; misc[v * 4 + 1] = mi[r * 4 + 1];
    // four strongest bones
    const top = [[0, 0], [0, 0], [0, 0], [0, 0]];
    for (let b = 0; b < nb; b++) { const w = W[r * nb + b]; if (w <= top[3][1]) continue; top[3] = [b, w]; top.sort((p, q) => q[1] - p[1]); }
    const sum = top[0][1] + top[1][1] + top[2][1] + top[3][1] || 1; let acc = 0;
    for (let t = 0; t < 4; t++) { skinI[v * 4 + t] = top[t][0]; const q = t < 3 ? Math.round(255 * top[t][1] / sum) : 255 - acc; skinW[v * 4 + t] = Math.max(0, q); acc += t < 3 ? q : 0; }
  }
  if (log) console.log(`   grid ${nx}x${ny}x${nz}, ${nv} verts (${nSnap} on borders), ${idx.length / 3} tris, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  return { position: P, normal: N, index: idx, mat, skinI, skinW, misc, nv, rep: Int32Array.from(rep), nbrs, cell };
}

/** vertex -> neighbouring vertices, as compact arrays { start, list }, in terms of each vertex's representative */
function neighbours(nv0, idx, rep) {
  const sets = Array.from({ length: nv0 }, () => new Set());
  for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) { const a = rep[idx[t + k]], b = rep[idx[t + (k + 1) % 3]]; if (a !== b) { sets[a].add(b); sets[b].add(a); } }
  const start = new Int32Array(nv0 + 1); let n = 0; for (let v = 0; v < nv0; v++) { start[v] = n; n += sets[v].size; } start[nv0] = n;
  const list = new Int32Array(n); let o = 0; for (let v = 0; v < nv0; v++) for (const q of sets[v]) list[o++] = q;
  return { start, list };
}

/**
 * Relax a per-vertex field (c numbers per vertex) over the surface. `keep(v)` in 0..1 pins a vertex (1 = never changes).
 * Returns the smoothed Float32Array; the copies of a split border vertex get the same value.
 */
export function smoothField(mesh, values, c, iters = 3, keep = null) {
  const { rep, nbrs, nv } = mesh, nv0 = nbrs.start.length - 1;
  let A = new Float32Array(nv0 * c);
  for (let v = 0; v < nv0; v++) for (let q = 0; q < c; q++) A[v * c + q] = values[v * c + q];
  for (let it = 0; it < iters; it++) {
    const B = new Float32Array(A.length);
    for (let v = 0; v < nv0; v++) {
      const a = nbrs.start[v], b = nbrs.start[v + 1], k = b - a, pin = keep ? keep(v) : 0;
      for (let q = 0; q < c; q++) { let s = 0; for (let j = a; j < b; j++) s += A[nbrs.list[j] * c + q]; const sm = k ? 0.5 * A[v * c + q] + 0.5 * s / k : A[v * c + q]; B[v * c + q] = A[v * c + q] * pin + sm * (1 - pin); }
    }
    A = B;
  }
  const out = new Float32Array(nv * c);
  for (let v = 0; v < nv; v++) for (let q = 0; q < c; q++) out[v * c + q] = A[rep[v] * c + q];
  return out;
}

/** pack a mesh into compact typed arrays (positions as 16-bit relative to the bounding box) */
export function packMesh(m) {
  const nv = m.nv, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let v = 0; v < nv; v++) for (let c = 0; c < 3; c++) { const x = m.position[v * 3 + c]; if (x < mn[c]) mn[c] = x; if (x > mx[c]) mx[c] = x; }
  const pos = new Uint16Array(nv * 3), nor = new Int8Array(nv * 3);
  for (let v = 0; v < nv; v++) for (let c = 0; c < 3; c++) {
    pos[v * 3 + c] = Math.round(65535 * (m.position[v * 3 + c] - mn[c]) / (mx[c] - mn[c] || 1));
    nor[v * 3 + c] = Math.max(-127, Math.min(127, Math.round(m.normal[v * 3 + c] * 127)));
  }
  const index = nv > 65535 ? new Uint32Array(m.index) : new Uint16Array(m.index);
  const buffers = [pos, nor, m.mat, m.skinI, m.skinW, m.misc, index];
  if (m.flow) buffers.push(m.flow);          // Int8 x3: which way the fur lies
  return { nv, ni: m.index.length, bmin: mn, bmax: mx, wide: nv > 65535, flow: !!m.flow, buffers };
}
