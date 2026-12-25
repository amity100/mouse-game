// A quick look at the model without a browser: a tiny software renderer (z-buffer, flat facets, one lamp, sky, light through thin flesh).
// draft(soup, file, views)   view: { eye, at, fov, light: 'back' | 'studio' }
import fs from 'node:fs';
import zlib from 'node:zlib';
import { norm3, cross3, dot3 } from './planes.mjs';

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), srgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055), aces = (x) => Math.max(0, Math.min(1, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)));
export const LIGHTS = {
  back: { dir: norm3([-0.75, 0.5, 0.62]), key: [3.1, 1.95, 1.05], sky: [0.34, 0.4, 0.62], floor: [0.34, 0.2, 0.16], rim: [1.5, 0.95, 0.55], bg: [0.05, 0.035, 0.05] },
  studio: { dir: norm3([-0.5, 0.8, -0.6]), key: [1.9, 1.75, 1.55], sky: [0.42, 0.46, 0.58], floor: [0.26, 0.22, 0.22], rim: [0.35, 0.35, 0.4], bg: [0.16, 0.16, 0.18] },
};
export const VIEWS = {
  game: { eye: [-0.55, 2.35, -4.1], at: [0, 0.36, 0.05], fov: 17 }, back: { eye: [0, 1.05, -4.2], at: [0, 0.38, 0], fov: 17 }, q: { eye: [2.7, 1.0, -2.9], at: [0, 0.36, 0.05], fov: 20, light: 'back' },
  side: { eye: [4.2, 0.62, 0.05], at: [0, 0.4, 0.05], fov: 22 }, front: { eye: [1.6, 0.75, 3.4], at: [0, 0.42, 0.2], fov: 19, light: 'studio' }, face: { eye: [1.3, 0.75, 2.3], at: [0, 0.6, 0.42], fov: 15, light: 'studio' }, top: { eye: [0, 4.6, 0.02], at: [0, 0.3, 0], fov: 19, light: 'studio' }, under: { eye: [1.9, -2.2, 1.6], at: [0, 0.35, 0.05], fov: 22, light: 'studio' },
};
export function draft(soups, file, views, { w = 480, h = 440, cols = 3, ss = 2, wire = false } = {}) {
  const list = views.map((v) => (typeof v === 'string' ? VIEWS[v] : v)), rows = Math.ceil(list.length / cols), W = w * cols, H = h * rows, out = Buffer.alloc((W * 3 + 1) * H);
  const L = Array.isArray(soups) ? soups : [soups], w2 = w * ss, h2 = h * ss, zb = new Float32Array(w2 * h2), col = new Float32Array(w2 * h2 * 3);
  list.forEach((V, k) => {
    const li = LIGHTS[V.light || 'back'], f = norm3([V.at[0] - V.eye[0], V.at[1] - V.eye[1], V.at[2] - V.eye[2]]), r = norm3(cross3(f, [0, 1, 0])), u = cross3(r, f), foc = h2 / 2 / Math.tan(V.fov * Math.PI / 360);
    zb.fill(1e9); for (let i = 0; i < w2 * h2; i++) { const t = 1 - ((i / w2) | 0) / h2; col[i * 3] = li.bg[0] * (0.6 + 0.8 * t); col[i * 3 + 1] = li.bg[1] * (0.6 + 0.8 * t); col[i * 3 + 2] = li.bg[2] * (0.6 + 0.8 * t); }
    for (const S of L) {
      const q = S.v.map((v) => { const d = [v.p[0] - V.eye[0], v.p[1] - V.eye[1], v.p[2] - V.eye[2]], z = dot3(d, f); return [w2 / 2 + foc * dot3(d, r) / z, h2 / 2 - foc * dot3(d, u) / z, z]; });
      for (let t = 0; t < S.tri.length; t += 3) {
        const ia = S.tri[t], ib = S.tri[t + 1], ic = S.tri[t + 2], A = q[ia], B = q[ib], C = q[ic], ar = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
        const front = ar < 0; if (!front && !S.two) continue;
        const a = S.v[ia], b = S.v[ib], c = S.v[ic]; let n = norm3(cross3([b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]], [c.p[0] - a.p[0], c.p[1] - a.p[1], c.p[2] - a.p[2]])); if (!front) n = n.map((x) => -x);
        const vd = norm3([V.eye[0] - a.p[0], V.eye[1] - a.p[1], V.eye[2] - a.p[2]]), ndl = dot3(n, li.dir), ndv = Math.max(0, dot3(n, vd)), tn = 1 + 0.18 * (a.tone / 255 - 0.5), hs = n[1] * 0.5 + 0.5, rim = (1 - ndv) ** 3 * Math.max(0, Math.min(1, (ndl + 0.6) / 0.95));
        const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), x1 = Math.min(w2 - 1, Math.ceil(Math.max(A[0], B[0], C[0]))), y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), y1 = Math.min(h2 - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const px = x + 0.5, py = y + 0.5, wa = ((B[0] - px) * (C[1] - py) - (B[1] - py) * (C[0] - px)) / ar, wb = ((C[0] - px) * (A[1] - py) - (C[1] - py) * (A[0] - px)) / ar, wc = 1 - wa - wb; if (wa < 0 || wb < 0 || wc < 0) continue;
          const z = wa * A[2] + wb * B[2] + wc * C[2], o = y * w2 + x; if (z >= zb[o]) continue; zb[o] = z;
          const ao = wa * a.ao + wb * b.ao + wc * c.ao, th = wa * a.thin * a.skin + wb * b.thin * b.skin + wc * c.thin * c.skin, edge = wire && Math.min(wa, wb, wc) < 0.015 ? 0.5 : 1;
          for (let k2 = 0; k2 < 3; k2++) { const al = lin(wa * a.c[k2] + wb * b.c[k2] + wc * c.c[k2]) * tn; col[o * 3 + k2] = edge * al * (Math.max(0, ndl) * li.key[k2] * (0.4 + 0.6 * ao) + (li.floor[k2] + (li.sky[k2] - li.floor[k2]) * hs) * ao + Math.max(0, 0.45 - ndl * 0.55) * th * li.key[k2] * [1, 0.45, 0.28][k2] * 0.7 + rim * li.rim[k2] * ao); }
        }
      }
    }
    const ox = (k % cols) * w, oy = ((k / cols) | 0) * h;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { let s = 0; for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) s += srgb(aces(col[((y * ss + j) * w2 + x * ss + i) * 3 + c] * 1.1)); out[(oy + y) * (W * 3 + 1) + 1 + (ox + x) * 3 + c] = Math.round(255 * s / (ss * ss)); }
  });
  const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }), crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (n, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const b = Buffer.concat([Buffer.from(n), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(b)); return Buffer.concat([l, b, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(out, { level: 6 })), chunk('IEND', Buffer.alloc(0))]));
}
