// Washing on a line over an alley: sheets, shirts, long johns, striped towels, each hanging in its own folds.
import { GEO, rng } from './facet.js';

const PI = Math.PI, RED = 0xa8262c;

/** washing on a line, pegged by its corners and hanging in folds: a, c = its top corners, h = how long, q0 (0..1) = which piece and which folds: a sheet, a shirt hung by its hem, long johns, a striped towel.
 *  ds = the builder of thin cloth (seen from both sides), sm = the builder of the pegs */
export function washing(ds, sm, a, c, h, col, q0, what) {
  const q = rng(1 + Math.floor(q0 * 1e6)), dx = c[0] - a[0], dz = c[2] - a[2], w = Math.hypot(dx, dz) || 1, nx = -dz / w, nz = dx / w, wind = (q() - 0.5) * 0.16 * h, k = q();
  const kind = what || (w > 4.7 ? 'sheet' : k < 0.45 ? 'shirt' : k < 0.72 ? 'johns' : 'towel'), P = (u, v, d) => [a[0] + dx * u + nx * d, a[1] + (c[1] - a[1]) * u - v, a[2] + dz * u + nz * d], face = P(0.5, h / 2, 60);
  /** a piece of cloth from u0..u1 at the top (t0..t1 at the bottom), v0..v1 down, n folds, m rows; band(j): another colour for a row */
  const grid = (u0, u1, t0, t1, v0, v1, n, m, band) => {
    const f = []; for (let i = 0; i <= n; i++) f.push((i % 2 ? 1 : -1) * (0.5 + 0.9 * q()));
    const G = []; for (let j = 0; j <= m; j++) { const t = j / m, row = []; for (let i = 0; i <= n; i++) { const s = i / n, v = v0 + (v1 - v0) * t, e = v / h; row.push(P((u0 + (u1 - u0) * s) * (1 - t) + (t0 + (t1 - t0) * s) * t, v + (j === 0 && v0 === 0 ? 0.32 * Math.sin(s * PI) : 0) + (j === m ? 0.25 * f[i] : 0), wind * e * e + 0.34 * f[i] * (0.25 + 0.75 * e) + 0.1 * (q() - 0.5))); } G.push(row); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) ds.quad(G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j + 1][i], { c: band && band(j) ? RED : col, r: 0.9, tone: 0.14, split: 0.06, mat: 'cloth', face });
  };
  if (kind === 'sheet') grid(0, 1, 0.02, 0.97, 0, h, 7, 3);
  else if (kind === 'towel') grid(0, 1, 0.03, 0.96, 0, h * 0.86, 4, 7, (j) => j === 1 || j === 5);
  else if (kind === 'johns') { grid(0.06, 0.94, 0.04, 0.96, 0, h * 0.3, 5, 1); grid(0.04, 0.47, 0.0, 0.36, h * 0.3, h, 2, 3, (j) => j === 2 && k > 0.6); grid(0.53, 0.96, 0.62, 1.0, h * 0.3, h * 0.97, 2, 3, (j) => j === 2 && k > 0.6); }
  else { grid(0.16, 0.84, 0.13, 0.87, 0, h * 0.62, 5, 2); grid(0.13, 0.34, -0.08, 0.1, h * 0.44, h * 1.02, 1, 2); grid(0.66, 0.87, 0.9, 1.08, h * 0.44, h, 1, 2); grid(0.36, 0.64, 0.42, 0.58, h * 0.62, h * 0.7, 2, 1); }
  for (const u of kind === 'shirt' ? [0.18, 0.82] : [0.03, 0.97]) sm.add(GEO.box(0.16, 0.75, 0.2), { pos: P(u, -0.12, 0), rot: [0, Math.atan2(dx, dz), 0], c: 0xb08a58, r: 0.9, tone: 0.2, mat: 'wood' });
}
