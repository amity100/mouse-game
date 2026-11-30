// Cloth that is too thin to sculpt as a solid (aprons, coat tails): a sheet of quads laid over part of a loft's surface.
// It gets the same kind of vertex data as a sculpted mesh, so the game skins and shades it the same way (drawn two-sided).
/**
 * S: the Sculpt (for materials and bones);  shape: S.loftShape(keys, opts) - the form the cloth hangs on
 * o: { arc: [centre, half-angle], from, to (range along the keys, default all), nu, nt (grid), grow (gap to the body),
 *      mat, ao, fold(u, v, p) -> extra push outwards (u: 0..1 along, v: -1..1 across),
 *      extraWeights(u, v) -> { bone: weight } blended in on top of the loft's own weights (weights must sum <= 1) }
 */
export function sheetMesh(S, shape, o) {
  const K = shape.L.K, g0 = o.from ?? 0, g1 = o.to ?? K - 1, nu = o.nu ?? 24, nt = o.nt ?? 28, [ac, ah] = o.arc, nb = S.rig.bones.length;
  const nv = (nu + 1) * (nt + 1), P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), W = new Float32Array(nv * nb);
  const at = (i, j) => i * (nt + 1) + j, e = 1e-3;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nt; j++) {
    const u = i / nu, v = (j / nt) * 2 - 1, g = g0 + (g1 - g0) * u, th = ac + ah * v, k = at(i, j);
    const p = S.loftPoint(shape, g, th, o.grow ?? 0);
    // weights from the loft (at this g), then any extras
    let sum = 0; S._pw(shape, (b, w) => { W[k * nb + b] = w; sum += w; });
    for (let b = 0; b < nb; b++) W[k * nb + b] /= sum || 1;
    const ex = o.extraWeights?.(u, v);
    if (ex) { let es = 0; for (const w of Object.values(ex)) es += w; for (let b = 0; b < nb; b++) W[k * nb + b] *= 1 - es; for (const [name, w] of Object.entries(ex)) W[k * nb + S.rig.index(name)] += w; }
    // push out along the loft's own outward direction for folds
    if (o.fold) {
      const q = S.loftPoint(shape, g, th, (o.grow ?? 0) + 1), f = o.fold(u, v, p);
      p[0] += (q[0] - p[0]) * f; p[1] += (q[1] - p[1]) * f; p[2] += (q[2] - p[2]) * f;
    }
    P[k * 3] = p[0]; P[k * 3 + 1] = p[1]; P[k * 3 + 2] = p[2];
  }
  // normals from the grid itself
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nt; j++) {
    const a = at(Math.max(0, i - 1), j), b = at(Math.min(nu, i + 1), j), c = at(i, Math.max(0, j - 1)), d = at(i, Math.min(nt, j + 1)), k = at(i, j);
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[d * 3] - P[c * 3], vy = P[d * 3 + 1] - P[c * 3 + 1], vz = P[d * 3 + 2] - P[c * 3 + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
    N[k * 3] = nx / l; N[k * 3 + 1] = ny / l; N[k * 3 + 2] = nz / l;
  }
  // make the normals point away from the loft's centre line
  { const k = at(nu >> 1, nt >> 1), p = [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]], q = S.loftPoint(shape, (g0 + g1) / 2, ac, (o.grow ?? 0) + 1);
    if ((q[0] - p[0]) * N[k * 3] + (q[1] - p[1]) * N[k * 3 + 1] + (q[2] - p[2]) * N[k * 3 + 2] < 0) for (let i = 0; i < N.length; i++) N[i] = -N[i]; }
  const index = [];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nt; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); index.push(a, b, c, a, c, d); }
  // wind the triangles to agree with the normals
  { const a = index[0], b = index[1], c = index[2];
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const fn = (uy * vz - uz * vy) * N[a * 3] + (uz * vx - ux * vz) * N[a * 3 + 1] + (ux * vy - uy * vx) * N[a * 3 + 2];
    if (fn < 0) for (let t = 0; t < index.length; t += 3) { const q = index[t + 1]; index[t + 1] = index[t + 2]; index[t + 2] = q; } }
  const mat = new Uint8Array(nv * 4), skinI = new Uint8Array(nv * 4), skinW = new Uint8Array(nv * 4), misc = new Uint8Array(nv * 4), m = S.matIndex[o.mat];
  for (let k = 0; k < nv; k++) {
    mat[k * 4] = m; mat[k * 4 + 1] = m;
    const top = [[0, 0], [0, 0], [0, 0], [0, 0]];
    for (let b = 0; b < nb; b++) { const w = W[k * nb + b]; if (w <= top[3][1]) continue; top[3] = [b, w]; top.sort((p, q) => q[1] - p[1]); }
    const sum = top[0][1] + top[1][1] + top[2][1] + top[3][1] || 1; let acc = 0;
    for (let t = 0; t < 4; t++) { skinI[k * 4 + t] = top[t][0]; const q = t < 3 ? Math.round(255 * top[t][1] / sum) : 255 - acc; skinW[k * 4 + t] = Math.max(0, q); acc += t < 3 ? q : 0; }
    const i = Math.floor(k / (nt + 1)), u = i / nu;
    misc[k * 4] = Math.round(255 * (o.ao ? o.ao(u) : 0.92));
  }
  return { position: P, normal: N, index, mat, skinI, skinW, misc, nv };
}
/** glue several meshes (same sculpt) into one */
export function joinMeshes(list) {
  const nv = list.reduce((a, m) => a + m.nv, 0), out = { position: new Float32Array(nv * 3), normal: new Float32Array(nv * 3), index: [], mat: new Uint8Array(nv * 4), skinI: new Uint8Array(nv * 4), skinW: new Uint8Array(nv * 4), misc: new Uint8Array(nv * 4), nv };
  let o = 0;
  for (const m of list) { out.position.set(m.position, o * 3); out.normal.set(m.normal, o * 3); out.mat.set(m.mat, o * 4); out.skinI.set(m.skinI, o * 4); out.skinW.set(m.skinW, o * 4); out.misc.set(m.misc, o * 4); for (const i of m.index) out.index.push(i + o); o += m.nv; }
  return out;
}
