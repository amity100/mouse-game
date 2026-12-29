// THE PAINTED SURFACES. What everything is made of: fifteen tileable pictures (tools/paint: stone, plaster, boards, worn paint, hammered copper, linen...), kept on the
// graphics chip as two stacks of layers: A = painted detail (rgb, times the colour of the thing) + a mask (where another colour shows through: bare wood under chipped paint);
// B = slopes (the relief), height, gloss. The two builders (src/look/facet.js for the sets, src/engine/pbr.js for loose things) give every triangle:
//   * which surface it is (KIND, guessed from its colour when nobody says), and where on the picture it lies: along the piece, every piece somewhere else
//   * how far it is to its edges, and which of them are sharp corners: those are worn - paler, chipped, catching the light - and inner corners are dark
import * as THREE from 'three';

export const KINDS = ['stone', 'plaster', 'wood', 'paint', 'copper', 'iron', 'clay', 'cotto', 'cloth', 'sack', 'leaf', 'skin', 'glaze', 'cheese', 'brush'];
/** the code of a surface in the vertices: 0 = plain */
export const KIND = Object.fromEntries([['plain', 0], ...KINDS.map((k, i) => [k, i + 1])]);
/** how many units one picture covers (1 unit = 7 cm) */
export const TILE = [0, 13, 26, 9, 12, 8, 8, 10, 16, 6, 8, 3, 5, 9, 4.5, 8];
//                       wear of the edges per surface (0..1)
const WEAR = [0.35, 0.8, 0.25, 1.0, 0.5, 0.35, 0.7, 0.75, 0.6, 0.3, 0.2, 0.35, 0.22, 0.5, 0.55, 0.5];
//                       ...and of the soft folds between two facets
const SOFT = [0.15, 0.45, 0, 0.45, 0.45, 0.4, 0.4, 0.3, 0.3, 0, 0, 0, 0.12, 0.2, 0.3, 0.2];
// what shows through the mask: colour, and how the mask works (0: as painted, 1: a threshold - the edges chip too, 2: not at all)
const UNDER = [[0, 0, 0, 2], [0.13, 0.10, 0.09, 2], [0.20, 0.135, 0.095, 1], [0.05, 0.026, 0.014, 0], [0.080, 0.045, 0.030, 1], [0.10, 0.035, 0.028, 0], [0.10, 0.045, 0.03, 0], [0.50, 0.26, 0.16, 0], [0.36, 0.16, 0.09, 0], [0.42, 0.32, 0.22, 2], [0.3, 0.2, 0.1, 0], [0.30, 0.44, 0.10, 0], [0.85, 0.5, 0.2, 0], [0.42, 0.30, 0.18, 0], [0.62, 0.34, 0.08, 0], [0.18, 0.08, 0.06, 0]];

// how strongly the painted detail and the relief of each surface show (stone is calm: the facets do the talking)
//             plain stone plaster wood paint copper iron clay cotto cloth sack leaf skin glaze cheese brush
const DETAIL = [1, 0.55, 0.6, 0.44, 0.62, 0.16, 0.5, 0.6, 0.7, 0.7, 0.9, 0.85, 0.7, 0.45, 0.85, 0.7], RELIEF = [1, 0.42, 0.4, 0.38, 0.6, 0.06, 0.22, 0.45, 0.6, 0.6, 0.9, 0.7, 0.4, 0.25, 0.7, 0.45];

const blank = (v) => { const t = new THREE.DataArrayTexture(new Uint8Array(v), 1, 1, 1); t.needsUpdate = true; return t; };
export const PAINT = {
  uPa: { value: blank([128, 128, 128, 0]) }, uPb: { value: blank([128, 128, 128, 128]) },
  uPOn: { value: 0 },                                   // 1 once the pictures are there
  uPDbg: { value: typeof location !== 'undefined' && location.search.includes('kinds=1') ? 1 : 0 }, uPK: { value: new THREE.Vector4(1, 1, 1, 1) },        // dials: painted detail, relief, worn edges, dark corners
  uPUnder: { value: UNDER.map((u) => new THREE.Vector4(...u)) }, uPWear: { value: WEAR }, uPAmt: { value: DETAIL.map((d, i) => new THREE.Vector2(d, RELIEF[i])) }, uPSoft: { value: SOFT }, uPTile: { value: TILE.map((v, i) => (i === 9 ? 4.5 : i === 15 ? 7 : v || 8)) },
};

if (typeof window !== 'undefined') window.__PAINT = PAINT;

// ------------------------------------------------------------------ the files
/** url: '.../paint/*.webp' (the * is the surface). size: 1024 or 512 a layer */
export async function loadPaint(url, size, aniso = 4) {
  const n = size, L = KINDS.length + 1, A = new Uint8Array(n * n * 4 * L), B = new Uint8Array(n * n * 4 * L), A4 = new Uint32Array(A.buffer), B4 = new Uint32Array(B.buffer);
  const cv = document.createElement('canvas'); cv.width = n * 3; cv.height = n * 2; const cx = cv.getContext('2d', { willReadFrequently: true });
  const imgs = KINDS.map((k) => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => no(new Error('no surface ' + k)); i.src = url.replace('*', k); }));
  for (let l = 0; l < KINDS.length; l++) {
    const im = await imgs[l]; cx.drawImage(im, 0, 0, n * 3, n * 2); const d = new Uint32Array(cx.getImageData(0, 0, n * 3, n * 2).data.buffer), W = n * 3, o = (l + 1) * n * n, E = n * 2;      // (four bytes at a time)
    for (let y = 0; y < n; y++) for (let x = 0, a = y * W, b = (y + n) * W, q = o + y * n; x < n; x++, a++, b++, q++) {
      A4[q] = (d[a] & 0xffffff) | (d[b + n] << 24); B4[q] = (d[a + n] & 255) | ((d[a + E] & 255) << 8) | ((d[b] & 255) << 16) | (d[b + E] << 24);
    }
  }
  A.fill(128, 0, n * n * 4); B.fill(128, 0, n * n * 4); for (let i = 3; i < n * n * 4; i += 4) A[i] = 0;
  const mk = (d) => { const t = new THREE.DataArrayTexture(d, n, n, L); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; };      // (once the graphics chip has it, our own copy goes: up to 130 MB)
  PAINT.uPa.value = mk(A); PAINT.uPb.value = mk(B); PAINT.uPOn.value = 1;
}

// ------------------------------------------------------------------ guessing what a thing is made of
const NAMED = new Map();
/** these colours are always this surface */
export const isKind = (kind, ...cols) => { for (const c of cols.flat()) NAMED.set(c, KIND[kind]); };
isKind('paint', 0x3f7f92, 0x2c5f70, 0x2f5a62, 0x346874, 0x2a525c, 0x4a8c9c);
isKind('wood', 0x7a5232, 0x4a2f1c, 0xa07a52, 0x4a3020, 0x8a6238);
/** c: hex or THREE.Color; r roughness, m metal, e glow */
export function kindOf(c, r, m, e) { const k = kindOf_(c, r, m, e); if (typeof window !== 'undefined' && window.__kindc) { const h = typeof c === 'number' ? c.toString(16).padStart(6, '0') : c && c.isColor ? c.getHexString() + '*' : '?', q = window.__kindc, w = h + ' ' + k; q[w] = (q[w] || 0) + 1; } return k; }
function kindOf_(c, r, m, e) {
  if (e > 1.2) return 0;
  if (typeof c === 'number') { const n = NAMED.get(c); if (n !== undefined) return n; }
  let R, G, B; if (c && c.isColor) { R = Math.sqrt(c.r); G = Math.sqrt(c.g); B = Math.sqrt(c.b); } else { R = ((c >> 16) & 255) / 255; G = ((c >> 8) & 255) / 255; B = (c & 255) / 255; }
  const mx = Math.max(R, G, B), mn = Math.min(R, G, B), s = mx > 0 ? (mx - mn) / mx : 0;
  if (m > 0.5) return R > B * 1.35 && mx > 0.3 ? KIND.copper : KIND.iron;
  if (G > R * 1.12 && G > B * 1.15) return r < 0.3 ? KIND.glaze : KIND.brush;                                    // greens
  if (s < 0.2 && mx > 0.72) return r < 0.45 ? KIND.glaze : KIND.cloth;                                           // china; linen
  if (s < 0.24) return r < 0.35 ? KIND.glaze : KIND.stone;
  if (R > G * 1.12 && G > B * 1.08 && s < 0.78 && mx < 0.72 && r > 0.5) return R > G * 1.6 ? KIND.clay : KIND.wood;  // browns
  return r < 0.35 ? KIND.skin : KIND.brush;
}

// ------------------------------------------------------------------ for the builders: edges and places on the picture
const eCache = new Map();
/** for a geometry taken apart into triangles (positions a, n of them): per triangle one byte, 2 bits for the edge opposite each corner:
 *  0 none, 1 a soft fold outwards, 2 a sharp corner (or the rim of an open sheet), 3 an inner corner */
export function edgeFlags(a, n, key = null, rim = 2) {
  if (key) { const c = eCache.get(key); if (c && c.length === n) return c; }
  const F = new Uint8Array(n), id = new Int32Array(n * 3), seen = new Map(), N = new Float32Array(n * 3); let big = 0;
  for (let i = 0; i < n * 9; i++) { const v = Math.abs(a[i]); if (v > big) big = v; } const q = 4096 / (big || 1);
  for (let i = 0; i < n * 3; i++) { const k = Math.round(a[i * 3] * q) * 67108864 + Math.round(a[i * 3 + 1] * q) * 8192.5 + Math.round(a[i * 3 + 2] * q); let v = seen.get(k); if (v === undefined) { v = seen.size; seen.set(k, v); } id[i] = v; }
  for (let t = 0; t < n; t++) { const i = t * 9, ax = a[i + 3] - a[i], ay = a[i + 4] - a[i + 1], az = a[i + 5] - a[i + 2], bx = a[i + 6] - a[i], by = a[i + 7] - a[i + 1], bz = a[i + 8] - a[i + 2]; const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1; N[t * 3] = x / l; N[t * 3 + 1] = y / l; N[t * 3 + 2] = z / l; }
  const E = new Map(), V = seen.size;
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) {
    const p = id[t * 3 + (k + 1) % 3], r = id[t * 3 + (k + 2) % 3]; if (p === r) continue; const key2 = p < r ? p * V + r : r * V + p, o = E.get(key2);
    if (o === undefined) { E.set(key2, t * 3 + k); continue; } if (o < 0) continue; E.set(key2, -1);
    const u = (o / 3) | 0, ku = o % 3, c = N[t * 3] * N[u * 3] + N[t * 3 + 1] * N[u * 3 + 1] + N[t * 3 + 2] * N[u * 3 + 2]; if (c > 0.982) continue;
    const w = (u * 3 + ku) * 3, e = (t * 3 + (k + 1) % 3) * 3, d = N[t * 3] * (a[w] - a[e]) + N[t * 3 + 1] * (a[w + 1] - a[e + 1]) + N[t * 3 + 2] * (a[w + 2] - a[e + 2]), f = d < 0 ? (c > 0.8 ? 1 : 2) : (c > 0.8 ? 0 : 3);
    F[t] |= f << (k * 2); F[u] |= f << (ku * 2);
  }
  if (rim) for (const o of E.values()) if (o >= 0) { const t = (o / 3) | 0; if (N[t * 3] || N[t * 3 + 1] || N[t * 3 + 2]) F[t] |= rim << ((o % 3) * 2); }
  if (key) eCache.set(key, F); return F;
}
/** a name for a stock geometry (its edges are always the same), or null */
export const geoKey = (g) => (g.parameters && !g.userData.own && /^(Box|RoundedBox|Cylinder|Cone|Torus|Lathe)Geometry$/.test(g.type) ? g.type + JSON.stringify(g.parameters) : null);
/** the length of an altitude in one byte (1/64 .. 256 units) */
export const altByte = (h) => { const b = Math.round((Math.log2(h < 0.0157 ? 0.0157 : h) + 6) / 14 * 255); return b < 0 ? 0 : b > 255 ? 255 : b; };
/** writes the altitudes over the three edges of a triangle into o */
export function altitudes(A, B, C, o) {
  const ux = B.x - A.x, uy = B.y - A.y, uz = B.z - A.z, vx = C.x - A.x, vy = C.y - A.y, vz = C.z - A.z, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, S = Math.sqrt(x * x + y * y + z * z);
  const wx = C.x - B.x, wy = C.y - B.y, wz = C.z - B.z; o[0] = altByte(S / (Math.sqrt(wx * wx + wy * wy + wz * wz) || 1)); o[1] = altByte(S / (Math.sqrt(vx * vx + vy * vy + vz * vz) || 1)); o[2] = altByte(S / (Math.sqrt(ux * ux + uy * uy + uz * uz) || 1));
}
const fr = (v) => v - Math.floor(v), hs = (x, y) => fr(Math.sin(x * 127.1 + y * 311.7) * 43758.5453), GRAIN = { [KIND.wood]: 1, [KIND.paint]: 1 };
/** Places the triangles of one piece on its picture. sx sy sz: how much the piece is enlarged; ext: its size [x, y, z]; seed: another part of the picture for every piece */
export class Lay {
  constructor() { this.uv = new Float32Array(6); }
  start(geo, kind, sx, sy, sz, seed, o) {
    const T = (o.tile ?? 1) * (TILE[kind] || 8); this.kind = kind; this.T = T; this.sx = sx; this.sy = sy; this.sz = sz; this.du = hs(seed, 1.3); this.dv = hs(seed, 7.7); this.round = 0; this.up = !!o.upright; this.gl = kind === KIND.wood ? 0.5 : 1;          // (gl: boards - the grain runs long and calm)
    if (!geo) return this;
    if (!geo.boundingBox) geo.computeBoundingBox(); const b = geo.boundingBox; this.ex = (b.max.x - b.min.x) * sx; this.ey = (b.max.y - b.min.y) * sy; this.ez = (b.max.z - b.min.z) * sz;
    const p = geo.parameters, ty = geo.type; this.gu = null;
    if (p && geo.attributes.uv && !geo.userData.own) {
      let cu = 0, cv = 0;                      // round things: once round = a whole number of pictures (or a part of one), along = the length of the profile
      if (ty === 'LatheGeometry') { let l = 0, r = 0, w = 0; const q = p.points; for (let i = 1; i < q.length; i++) { const d = Math.hypot((q[i].x - q[i - 1].x) * sx, (q[i].y - q[i - 1].y) * sy); l += d; w += d * (q[i].x + q[i - 1].x) * 0.5 * sx; } r = w / (l || 1); cu = r * p.phiLength; cv = l; }
      else if (ty === 'CylinderGeometry' || ty === 'ConeGeometry') { const r = Math.max(p.radiusTop ?? 0, p.radiusBottom ?? p.radius ?? 0) * sx; cu = r * 6.2832; cv = Math.hypot(p.height * sy, ((p.radiusTop ?? 0) - (p.radiusBottom ?? p.radius ?? 0)) * sx); this.caps = true; }
      else if (ty === 'TorusGeometry') { cu = p.radius * p.arc * sx; cv = p.tube * 6.2832 * sx; }
      if (cu > 0) { this.round = 1; this.ku = cu / T > 0.75 ? Math.max(1, Math.round(cu / T)) : cu / T; this.kv = cv / T; if (GRAIN[kind] && ty !== 'TorusGeometry') this.round = 2; }
    }
    return this;
  }
  /** the triangle's corners in the piece's own measure (a, b, c: [x, y, z] flat array at i j k), and the geometry's own uv if it has one */
  tri(P, i, j, k, U, ui, uj, uk) {
    const o = this.uv, sx = this.sx, sy = this.sy, sz = this.sz, ax = P[i] * sx, ay = P[i + 1] * sy, az = P[i + 2] * sz, bx = P[j] * sx, by = P[j + 1] * sy, bz = P[j + 2] * sz, cx = P[k] * sx, cy = P[k + 1] * sy, cz = P[k + 2] * sz;
    const nx = Math.abs((by - ay) * (cz - az) - (bz - az) * (cy - ay)), ny = Math.abs((bz - az) * (cx - ax) - (bx - ax) * (cz - az)), nz = Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
    if (this.round && U && !(this.caps && ny > 3 * (nx + nz))) {
      const s = this.round === 2; for (let q = 0; q < 3; q++) { const w = (q === 0 ? ui : q === 1 ? uj : uk), u = U[w] * this.ku, v = U[w + 1] * this.kv; o[q * 2] = (s ? v * this.gl : u) + this.du; o[q * 2 + 1] = (s ? u : v) + this.dv; }
    } else {
      // the box round the piece: look at it from the side it faces; the grain runs along the piece
      let U0, V0, U1, V1, U2, V2; const g = GRAIN[this.kind], X = this.ex, Y = this.ey, Z = this.ez; let sw;
      if (nx >= ny && nx >= nz) { U0 = az; V0 = ay; U1 = bz; V1 = by; U2 = cz; V2 = cy; sw = g ? Y > Z || (this.kind === KIND.paint && Y > 4) || this.up : 0; }
      else if (ny >= nz) { U0 = ax; V0 = az; U1 = bx; V1 = bz; U2 = cx; V2 = cz; sw = g ? Z > X : 0; }
      else { U0 = ax; V0 = ay; U1 = bx; V1 = by; U2 = cx; V2 = cy; sw = g ? Y > X || (this.kind === KIND.paint && Y > 4) || this.up : 0; }
      if (sw) { let t = U0; U0 = V0; V0 = t; t = U1; U1 = V1; V1 = t; t = U2; U2 = V2; V2 = t; } if (this.gl !== 1) { U0 *= this.gl; U1 *= this.gl; U2 *= this.gl; }
      const T = 1 / this.T; o[0] = U0 * T + this.du; o[1] = V0 * T + this.dv; o[2] = U1 * T + this.du; o[3] = V1 * T + this.dv; o[4] = U2 * T + this.du; o[5] = V2 * T + this.dv;
    }
    const fu = Math.floor((o[0] + o[2] + o[4]) / 3), fv = Math.floor((o[1] + o[3] + o[5]) / 3); o[0] -= fu; o[2] -= fu; o[4] -= fu; o[1] -= fv; o[3] -= fv; o[5] -= fv; return o;
  }
  /** a flat polygon given by hand (world points W): boards are laid along their longest side, each somewhere else on the picture; plaster runs on from piece to piece */
  poly(W, kind, o, seed, uvs) {
    const T = 1 / ((o.tile ?? 1) * (TILE[kind] || 8)), n = W.length, a = W[0], b = W[1], c = W[2]; let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    let ux, uy, uz, vx, vy, vz, du = 0, dv = 0;
    if (GRAIN[kind] && !o.upright) { let m = 0; for (let i = 0; i < n; i++) { const p = W[i], q = W[(i + 1) % n], d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (d > m) { m = d; ux = (q[0] - p[0]) / d; uy = (q[1] - p[1]) / d; uz = (q[2] - p[2]) / d; } } if (ux + uy * 1.7 + uz * 1.3 < 0) { ux = -ux; uy = -uy; uz = -uz; } }
    else if (Math.abs(ny) > 0.75) { ux = 1; uy = 0; uz = 0; const d = ux * nx; ux -= d * nx; uy -= d * ny; uz -= d * nz; } else { const h = Math.hypot(nx, nz) || 1; ux = nz / h; uy = 0; uz = -nx / h; if (ux + uz < 0) { ux = -ux; uz = -uz; } if (o.upright) { ux = 0; uy = 1; uz = 0; } }
    vx = ny * uz - nz * uy; vy = nz * ux - nx * uz; vz = nx * uy - ny * ux; if (vy < -0.3 || (Math.abs(vy) <= 0.3 && vx + vz < 0)) { vx = -vx; vy = -vy; vz = -vz; }
    let mx = 0, my = 0, mz = 0; for (const p of W) { mx += p[0]; my += p[1]; mz += p[2]; } mx /= n; my /= n; mz /= n;
    if (GRAIN[kind]) { const w = Math.round((mx * vx + my * vy + mz * vz) * 4); du = hs(w, 3.1); dv = hs(w, 9.4); } else if (kind !== KIND.plaster && !o.run) { du = hs(seed, 2.3); dv = hs(seed, 5.9); }
    const fu = Math.floor((mx * ux + my * uy + mz * uz) * T + du), fv = Math.floor((mx * vx + my * vy + mz * vz) * T + dv); if (kind === KIND.wood) { const g = 0.5, fu2 = Math.floor((mx * ux + my * uy + mz * uz) * T * g + du); uvs.length = 0; for (const p of W) uvs.push((p[0] * ux + p[1] * uy + p[2] * uz) * T * g + du - fu2, (p[0] * vx + p[1] * vy + p[2] * vz) * T + dv - fv); return uvs; }
    uvs.length = 0; for (const p of W) uvs.push((p[0] * ux + p[1] * uy + p[2] * uz) * T + du - fu, (p[0] * vx + p[1] * vy + p[2] * vz) * T + dv - fv); return uvs;
  }
}
/** a place on the picture as a 16-bit number (-16 .. 16 pictures) */
export const uv16 = (v) => { const q = Math.round(v * 2047.9375); return q < -32767 ? -32767 : q > 32767 ? 32767 : q; };

// ------------------------------------------------------------------ the shader
export const PAINT_VERT_PARS = /* glsl */`
attribute vec2 aUv; attribute vec4 aSf; varying vec2 vPuv; varying vec3 vEd; flat varying vec4 vSf;`;
export const PAINT_VERT = /* glsl */`
{ float ly = floor(aSf.x * 255.0 + 0.5), fl = floor(aSf.z * 255.0 + 0.5), al = exp2(aSf.y * 14.0 - 6.0); int k = gl_VertexID % 3;
  vSf = vec4(ly, mod(fl, 4.0), mod(floor(fl * 0.25), 4.0), floor(fl * 0.0625)); vEd = vec3(k == 0 ? al : 0.0, k == 1 ? al : 0.0, k == 2 ? al : 0.0); vPuv = aUv * 16.0; }`;
export const PAINT_FRAG_PARS = /* glsl */`
uniform highp sampler2DArray uPa; uniform highp sampler2DArray uPb; uniform float uPOn; uniform float uPDbg; uniform vec4 uPK; uniform vec4 uPUnder[16]; uniform float uPWear[16]; uniform float uPSoft[16]; uniform vec2 uPAmt[16];
varying vec2 vPuv; varying vec3 vEd; flat varying vec4 vSf;
vec4 pA, pB; float pW, pC, pM; vec3 pG;        // the two pictures; how much this is a worn edge (0..1), an inner corner; the mask; which of the three edges
/** the colour of the surface: painted detail, what shows through, worn edges, dark corners */
vec3 paintColour(vec3 col) {
  int ly = int(vSf.x + 0.5); pA = texture(uPa, vec3(vPuv, vSf.x)); pB = texture(uPb, vec3(vPuv, vSf.x)); vec4 un = uPUnder[ly];
  if (ly == 5) col *= mix(vec3(1.0, 0.94, 0.78), vec3(1.0), smoothstep(0.38, 0.5, col.g / max(col.r, 1e-4)));          // (copper is red: under yellow lamps it would turn to brass. How its darks and lights lie: lfCopper)
  vec3 f = vSf.yzw, pw = fwidth(vEd) + 1e-5, s1 = 1.0 - step(0.5, abs(f - 1.0)), s2 = 1.0 - step(0.5, abs(f - 2.0)), s3 = step(2.5, f);
  vec3 wc = (s1 * 0.05 + s2 * 0.13) * (0.3 + 1.5 * pB.z), cv = (1.0 - smoothstep(wc * 0.45, wc + pw * 1.2, vEd)) * clamp(wc / pw * 1.4, 0.0, 1.0) * (s1 * uPSoft[ly] + s2);
  pW = max(cv.x, max(cv.y, cv.z)); pG = step(vec3(pW), cv) * step(0.001, pW); vec3 cc = s3 * exp(-vEd * 1.6); pC = max(cc.x, max(cc.y, cc.z));
  float wr = uPWear[ly] * uPK.z; pM = un.a > 1.5 ? 0.0 : un.a > 0.5 ? (ly == 4 ? smoothstep(0.65, 0.71, pA.a + pW * 0.42) : smoothstep(0.5, 0.56, pA.a)) : pA.a;
  vec3 det = pA.rgb * pA.rgb * 4.0; col = mix(col, un.rgb, pM * uPOn) * mix(vec3(1.0), det, uPK.x * uPAmt[ly].x * uPOn);
  col *= 1.0 + pW * wr * 0.95; col = mix(col, vec3(dot(col, vec3(0.3, 0.59, 0.11))) * vec3(1.06, 1.0, 0.92), pW * wr * (ly == 4 ? 0.5 : 0.22));
  if (uPDbg > 0.5) { float h = vSf.x / 16.0 * 6.2832 * 2.0; return vSf.x < 0.5 ? vec3(0.02) : (0.5 + 0.5 * cos(vec3(h, h + 2.1, h + 4.2))) * (vSf.x < 8.5 ? 0.9 : 0.35); }
  return col * (1.0 - 0.55 * pC * uPK.w); }
float paintRough(float r) { return clamp(mix(r, r * (0.4 + 1.2 * pB.w) + pM * 0.12, uPOn), 0.05, 1.0); }
/** the relief, and the rounded-off edge that turns towards the light */
vec3 paintNormal(vec3 N) {
  vec3 p1 = dFdx(-vViewPosition), p2 = dFdy(-vViewPosition), a = cross(p2, N), b = cross(N, p1); vec2 u1 = dFdx(vPuv), u2 = dFdy(vPuv);
  vec3 T = a * u1.x + b * u2.x, B = a * u1.y + b * u2.y; float im = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20)); vec2 s = (pB.xy * 2.0 - 1.0) * uPK.y * uPAmt[int(vSf.x + 0.5)].y * uPOn;
  float w = dot(vEd, pG); vec3 g = a * dFdx(w) + b * dFdy(w); float gl = dot(g, g); vec3 R = N * sqrt(max(1.0 - dot(s, s), 0.05)) + (T * s.x + B * s.y) * im; if (gl > 1e-20) R -= g * inversesqrt(gl) * pW * 0.55 * uPK.z; return normalize(R); }`;
/** for whoever moves (people): no places in the corners; the picture lies on him as he stood when he was made: seen from the side the facet faces. Run PAINT_REST before paintColour; needs varying vRest (his resting place), and kindF (GLSL float) = which surface */
export const PAINT_FRAG_REST = PAINT_FRAG_PARS.replace('varying vec2 vPuv; varying vec3 vEd; flat varying vec4 vSf;', 'varying vec3 vRest; flat varying float vKind; vec2 vPuv; vec3 vEd; vec4 vSf; uniform float uPTile[16];').replace('pM = un.a > 1.5 ? 0.0 :', 'pM = un.a < 0.5 ? 0.0 : un.a > 1.5 ? 0.0 :');          // (nobody's clothes are worn through)
export const PAINT_REST = /* glsl */`{ vec3 rn = abs(cross(dFdx(vRest), dFdy(vRest))); vSf = vec4(floor(vKind + 0.5), 0.0, 0.0, 0.0); vEd = vec3(1.0); vPuv = (rn.x > rn.y && rn.x > rn.z ? vRest.zy : rn.y > rn.z ? vRest.xz : vRest.xy) / uPTile[int(vSf.x)]; }`;
/** glass (glazed, with a trace of glow): one sees the light that comes through from behind it - bright in the middle, dark along its outline. glow: the GLSL name of its glow. Goes in as probeLit's `paint` */
/** GLASS: dark in its middle and along its outline; on the side away from the light the light gathers behind the glass and glows in its colour, on the light's side stands one tall crisp streak.
 *  n, vd: view space (the lamp of this little play always stands to the left of the lens: nothing jumps when the real light changes sides); le: how much light there is; returns what comes through, `sp`: the streaks */
export const GLSL_GLASS = /* glsl */`
vec3 glassLook(vec3 n, float ndv, vec3 alb, float le, out vec3 sp) {
  float u = dot(n, vec3(-0.8, 0.6, 0.0)), far = exp(-pow((u + 0.46) / 0.2, 2.0)), nearS = exp(-pow((u - 0.22) / 0.3, 2.0)), l = min(le, 0.55 + 0.1 * le) + 0.02;
  sp = l * ((alb * 1.6 + vec3(0.17, 0.16, 0.14)) * exp(-pow((u - 0.57) / 0.075, 2.0)) + vec3(0.9, 0.72, 0.46) * 0.3 * exp(-pow((u + 0.7) / 0.05, 2.0)) + vec3(0.42, 0.5, 0.8) * 0.16 * exp(-pow((u - 0.05) / 0.07, 2.0)));
  return (alb * (0.22 + 0.5 * nearS + 2.3 * far) + sqrt(alb) * alb * far * 0.9) * l * vec3(1.08, 1.0, 0.86) * mix(0.3, 1.0, smoothstep(0.0, 0.34, ndv));
}`;
export const paintGlass = (glow) => `if (abs(vSf.x - 13.0) < 0.5 && ${glow} > 0.002) { vec3 sp; float le = dot(vL0, vec3(0.3, 0.59, 0.11)) * 1.5; vec3 gls = glassLook(normal, ndv, alb, le, sp); reflectedLight.indirectDiffuse += gls; reflectedLight.indirectSpecular += sp; alb = vec3(0.0); roughnessFactor = min(roughnessFactor, 0.09); }`;
/** adds the painted surfaces to a standard material's shader. The caller's colour must already be in diffuseColor when color_fragment ends */
export function paintInto(sh) {
  Object.assign(sh.uniforms, PAINT);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + PAINT_VERT_PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + PAINT_VERT);
  sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + PAINT_FRAG_PARS + GLSL_GLASS);
}
