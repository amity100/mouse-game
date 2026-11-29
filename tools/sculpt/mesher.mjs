// Turns a Sculpt into a triangle mesh (naive surface nets), snaps the vertices onto the true surface, and bakes:
//   smooth normals, material ids, bone weights, ambient occlusion and thickness (for light shining through ears).
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

export function meshSculpt(S, { cell, aoStep, thick, margin = 2, log = false } = {}) {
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
  const nv = pos.length / 3, P = new Float32Array(pos), N = new Float32Array(nv * 3);
  // snap onto the surface + normals from the field gradient
  const e = cell * 0.35;
  const grad = (x, y, z, out) => { out[0] = S.dist(x + e, y, z) - S.dist(x - e, y, z); out[1] = S.dist(x, y + e, z) - S.dist(x, y - e, z); out[2] = S.dist(x, y, z + e) - S.dist(x, y, z - e); };
  const g = [0, 0, 0];
  for (let v = 0; v < nv; v++) {
    let x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    for (let it = 0; it < 2; it++) {
      const d = S.dist(x, y, z); grad(x, y, z, g);
      const gl = Math.hypot(g[0], g[1], g[2]) / (2 * e) || 1, st = Math.max(-cell * 0.5, Math.min(cell * 0.5, d / gl)), il = 1 / (Math.hypot(g[0], g[1], g[2]) || 1);
      x -= g[0] * il * st; y -= g[1] * il * st; z -= g[2] * il * st;
    }
    grad(x, y, z, g); const il = 1 / (Math.hypot(g[0], g[1], g[2]) || 1);
    P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; N[v * 3] = g[0] * il; N[v * 3 + 1] = g[1] * il; N[v * 3 + 2] = g[2] * il;
  }
  // triangles, wound so that they face outwards
  const idx = [];
  for (let q = 0; q < quads.length; q += 4) {
    let a = quads[q], b = quads[q + 1], c = quads[q + 2], d = quads[q + 3];
    if (a < 0 || b < 0 || c < 0 || d < 0) continue;
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[d * 3] - P[a * 3], vy = P[d * 3 + 1] - P[a * 3 + 1], vz = P[d * 3 + 2] - P[a * 3 + 2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    const nn = fx * (N[a * 3] + N[c * 3]) + fy * (N[a * 3 + 1] + N[c * 3 + 1]) + fz * (N[a * 3 + 2] + N[c * 3 + 2]);
    if (nn < 0) { const t = b; b = d; d = t; }
    const d1 = (P[a * 3] - P[c * 3]) ** 2 + (P[a * 3 + 1] - P[c * 3 + 1]) ** 2 + (P[a * 3 + 2] - P[c * 3 + 2]) ** 2, d2 = (P[b * 3] - P[d * 3]) ** 2 + (P[b * 3 + 1] - P[d * 3 + 1]) ** 2 + (P[b * 3 + 2] - P[d * 3 + 2]) ** 2;
    if (d1 <= d2) idx.push(a, b, c, a, c, d); else idx.push(a, b, d, b, c, d);
  }
  // per-vertex attributes
  const nm = S.mats.length, nb = S.rig.bones.length;
  const mat = new Uint8Array(nv * 4), skinI = new Uint8Array(nv * 4), skinW = new Uint8Array(nv * 4), misc = new Uint8Array(nv * 4);
  const ao0 = aoStep ?? cell * 2.2, th = thick ?? cell * 6;
  for (let v = 0; v < nv; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], nx_ = N[v * 3], ny_ = N[v * 3 + 1], nz_ = N[v * 3 + 2];
    S.attrs(x, y, z);
    // two strongest materials
    let m0 = 0, m1 = 0, w0 = -1, w1 = -1;
    for (let m = 0; m < nm; m++) { const w = S.wMat[m]; if (w > w0) { m1 = m0; w1 = w0; m0 = m; w0 = w; } else if (w > w1) { m1 = m; w1 = w; } }
    mat[v * 4] = m0; mat[v * 4 + 1] = m1; mat[v * 4 + 2] = Math.round(255 * (w1 <= 0 ? 0 : w1 / (w0 + w1)));
    // four strongest bones
    const top = [[0, 0], [0, 0], [0, 0], [0, 0]];
    for (let b = 0; b < nb; b++) { const w = S.wBone[b]; if (w <= top[3][1]) continue; top[3] = [b, w]; top.sort((p, q) => q[1] - p[1]); }
    let sum = top[0][1] + top[1][1] + top[2][1] + top[3][1] || 1, acc = 0;
    for (let t = 0; t < 4; t++) { skinI[v * 4 + t] = top[t][0]; const q = t < 3 ? Math.round(255 * top[t][1] / sum) : 255 - acc; skinW[v * 4 + t] = Math.max(0, q); acc += t < 3 ? q : 0; }
    // ambient occlusion: how much does nearby geometry close in over this point?
    let occ = 0, wsum = 0;
    for (let s = 1; s <= 5; s++) { const r = ao0 * s, dd = S.dist(x + nx_ * r, y + ny_ * r, z + nz_ * r), w = 1 / s; occ += w * Math.max(0, r - dd) / r; wsum += w; }
    const ao = Math.max(0, Math.min(1, 1 - 1.5 * occ / wsum));
    // thickness: how soon do we come out the other side?
    let thin = 0;
    for (const f of [0.5, 1]) { const r = th * f, inside = -S.dist(x - nx_ * r, y - ny_ * r, z - nz_ * r); thin += 1 - Math.max(0, Math.min(1, inside / r)); }
    misc[v * 4] = Math.round(ao * 255); misc[v * 4 + 1] = Math.round(Math.min(1, thin / 2) * 255);
  }
  if (log) console.log(`   grid ${nx}x${ny}x${nz}, ${nv} verts, ${idx.length / 3} tris, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  return { position: P, normal: N, index: idx, mat, skinI, skinW, misc, nv };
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
  return { nv, ni: m.index.length, bmin: mn, bmax: mx, wide: nv > 65535, buffers: [pos, nor, m.mat, m.skinI, m.skinW, m.misc, index] };
}
