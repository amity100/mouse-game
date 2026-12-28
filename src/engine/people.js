// The people's part of the pack (public/cast.pack, written by tools/people/pack.py): bodies and heads with their levels of detail and the head's
// expressions. A Part keeps shared vertices with one material per face; assemble() joins a body and a head into ONE flat-shaded skinned geometry, and
// Face moves the head's vertices of that geometry when the face changes (on the CPU, and only then: a face at rest costs nothing).
import * as THREE from 'three';

const _c = new THREE.Color(), _d = new THREE.Color();

export class Part {
  constructor(name, meta, bytes, base) { this.name = name; this.meta = meta; this.bones = meta.bones; this.mats = meta.mats; this.shapes = meta.shapes; this.bytes = bytes; this.base = base; this.levels = []; this.part = true; }
  /** the decoded level k (0 near .. 2 far): nv, nf, P positions, F faces, M material of each face, I/W four bones, ao, blush, stub, N smooth normals, X the shapes */
  level(k) {
    if (this.levels[k]) return this.levels[k];
    const m = this.meta.lods[k], { nv, nf } = m, B = this.bytes, at = (o) => B.byteOffset + this.base + o, u8 = (o, n) => new Uint8Array(B.buffer, at(o), n);
    const u16 = (a, o, n, i) => a[o + i] | (a[o + n + i] << 8);
    const P = new Float32Array(nv * 3), p = u8(m.p, nv * 6);
    for (let c = 0; c < 3; c++) { let q = 0; for (let v = 0; v < nv; v++) { const z = u16(p, c * nv * 2, nv, v); q += z & 1 ? -((z + 1) >> 1) : z >> 1; P[v * 3 + c] = m.lo[c] + q * m.st; } }
    const F = new Uint16Array(nf * 3), f = u8(m.f, nf * 6); let hi = 0;
    for (let t = 0; t < nf; t++) for (let c = 0; c < 3; c++) { const z = u16(f, c * nf * 2, nf, t), v = hi - z; F[t * 3 + c] = v; if (z === 0) hi++; }
    const I = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), i8 = u8(m.i, nv * 4), w8 = u8(m.w, nv * 4);
    for (let v = 0; v < nv; v++) for (let c = 0; c < 4; c++) { I[v * 4 + c] = i8[c * nv + v]; W[v * 4 + c] = w8[c * nv + v]; }
    const X = (m.x || []).map((s) => {
      if (!s) return null; const [n, mx, o] = s, a = u8(o, n * 5), u = new Uint16Array(n), d = new Float32Array(n * 3), k1 = mx / 127; let q = 0;
      for (let i = 0; i < n; i++) { q += u16(a, 0, n, i); u[i] = q; for (let c = 0; c < 3; c++) { const b = a[n * (2 + c) + i]; d[i * 3 + c] = (b > 127 ? b - 256 : b) * k1; } }
      return { u, d };
    });
    return (this.levels[k] = { nv, nf, P, F, M: u8(m.m, nf), I, W, ao: m.a !== undefined ? u8(m.a, nv) : null, blush: m.b !== undefined ? u8(m.b, nv) : null, stub: m.s !== undefined ? u8(m.s, nv) : null, N: normals(P, F, nv, nf), X });
  }
}

function normals(P, F, nv, nf) {
  const N = new Float32Array(nv * 3);
  for (let t = 0; t < nf; t++) {
    const a = F[t * 3] * 3, b = F[t * 3 + 1] * 3, c = F[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    N[a] += x; N[a + 1] += y; N[a + 2] += z; N[b] += x; N[b + 1] += y; N[b + 2] += z; N[c] += x; N[c + 1] += y; N[c + 2] += z;
  }
  const o = new Int8Array(nv * 3); for (let v = 0; v < nv; v++) { const l = 127 / (Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1); for (let c = 0; c < 3; c++) o[v * 3 + c] = N[v * 3 + c] * l; }
  return o;
}

const SKIN = 1, HAIR = 2;
/** what the clothes are made of (src/engine/paint.js: KIND) */
const STUFF = (name, kind, metal) => (kind === SKIN ? 12 : kind === HAIR ? 15 : metal > 0.5 || /shoe|sole|welt|boot|rubber|teeth/.test(name) ? 0 : /clog/.test(name) ? 3 : /straw|basket/.test(name) ? 10 : /belt|button|petal|leaf|gold|pearl|mouth|tongue|lash|lip|glass|bow$/.test(name) ? 15 : 9);
/** nothing worn or grown is so dark that candle light cannot draw its folds: the brightest channel of a cloth is at least about 80 of 255, of shoe leather 70, of hair 55; the hue stays */
export function lit(c, low = 92) { const r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255, m = Math.max(r, g, b, 1); if (m >= low) return c; const k = low * 0.86 + m * 0.14, q = (x) => Math.round((x + 1.5) / (m + 1.5) * k); return q(r) << 16 | q(g) << 8 | q(b); }
const LOWEST = (name, kind) => kind === SKIN || /^(mouth|gum|tongue|teeth|white|iris|lash|brow|lip|petal|gold|steel|pearl|button|bow|freckle)$/.test(name) ? 0 : kind === HAIR ? 62 : /shoe|sole|welt|boot|belt/.test(name) ? 78 : 92;
/** a part's materials with the colours this person wears: palette { material: 0xrrggbb | { color, rough, metal } } */
function dress(part, palette) {
  return part.mats.map(([name, hex, rough, metal, kind]) => { const o = palette[name], c = o === undefined ? parseInt(hex, 16) : typeof o === 'object' ? o.color ?? parseInt(hex, 16) : o; _c.set(typeof c === 'number' ? lit(c, LOWEST(name, kind)) : c); return { name, r: _c.r, g: _c.g, b: _c.b, rough: (typeof o === 'object' && o.rough) || rough, metal: (typeof o === 'object' && o.metal) ?? metal, kind }; });
}

function without(l, gone) { const k = []; for (let t = 0; t < l.nf; t++) if (!gone[l.M[t]]) k.push(t); const F = new Uint16Array(k.length * 3), M = new Uint8Array(k.length); k.forEach((t, i) => { M[i] = l.M[t]; F[i * 3] = l.F[t * 3]; F[i * 3 + 1] = l.F[t * 3 + 1]; F[i * 3 + 2] = l.F[t * 3 + 2]; }); return { ...l, nf: k.length, F, M }; }
/** which faces lie in one plane: neighbours that look the same way are one stroke of the brush and get one tone (tools/people lays cloth into such planes) */
function strokes(l) {
  const n = l.nf, up = new Int32Array(n), N = new Float32Array(n * 3), E = new Map(), F = l.F, P = l.P; const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let t = 0; t < n; t++) {
    up[t] = t; const a = F[t * 3] * 3, b = F[t * 3 + 1] * 3, c = F[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, k = 1 / (Math.hypot(x, y, z) || 1); N[t * 3] = x * k; N[t * 3 + 1] = y * k; N[t * 3 + 2] = z * k;
  }
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { const a = F[t * 3 + k], b = F[t * 3 + (k + 1) % 3], key = a < b ? a * 65536 + b : b * 65536 + a, o = E.get(key); if (o === undefined) E.set(key, t); else if (l.M[o] === l.M[t] && N[o * 3] * N[t * 3] + N[o * 3 + 1] * N[t * 3 + 1] + N[o * 3 + 2] * N[t * 3 + 2] > 0.9955) up[root(o)] = root(t); }
  for (let t = 0; t < n; t++) up[t] = root(t); return up;
}
/**
 * The normal of every corner of every face: faces round a vertex that look nearly the same way melt into one soft surface, a real edge (the side of a nose, a cheekbone, a fold) stays an edge.
 * MELT: for skin, hair and the rest [cos up to which two faces are one surface, cos from which they are two]
 */
const MELT = { [SKIN]: [0.86, 0.40], [HAIR]: [0.90, 0.45], 0: [0.965, 0.76] };
/** arms and hands (their rest pose stretches them out to the sides) are round all over: no fingertip has a flat pane */
const HANDS = [0.86, 0.3];
function corners(l, kinds) {
  const { nf, nv, F, P, M } = l, N = new Float32Array(nf * 3), A = new Float32Array(nf), at = new Uint32Array(nv + 1), who = new Uint32Array(nf * 3), out = new Int8Array(nf * 9);
  for (let t = 0; t < nf; t++) {
    const a = F[t * 3] * 3, b = F[t * 3 + 1] * 3, c = F[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, k = Math.hypot(x, y, z), q = 1 / (k || 1);
    N[t * 3] = x * q; N[t * 3 + 1] = y * q; N[t * 3 + 2] = z * q; A[t] = Math.sqrt(k); for (let j = 0; j < 3; j++) at[F[t * 3 + j] + 1]++;
  }
  for (let v = 0; v < nv; v++) at[v + 1] += at[v]; const put = at.slice(); for (let t = 0; t < nf; t++) for (let j = 0; j < 3; j++) who[put[F[t * 3 + j]]++] = t;
  for (let t = 0; t < nf; t++) {
    const kd = kinds[M[t]], [c0, c1] = kd === SKIN && Math.abs(P[F[t * 3] * 3]) > 4 ? HANDS : MELT[kd] || MELT[0], nx = N[t * 3], ny = N[t * 3 + 1], nz = N[t * 3 + 2], w0 = 1 / (c0 - c1);
    for (let j = 0; j < 3; j++) {
      const v = F[t * 3 + j]; let x = 0, y = 0, z = 0;
      for (let i = at[v]; i < at[v + 1]; i++) { const o = who[i]; if (o !== t && kinds[M[o]] !== kd) continue; const ox = N[o * 3], oy = N[o * 3 + 1], oz = N[o * 3 + 2]; let w = (nx * ox + ny * oy + nz * oz - c1) * w0; if (w <= 0) continue; w = (w < 1 ? w * w * (3 - 2 * w) : 1) * A[o]; x += ox * w; y += oy * w; z += oz * w; }
      const q = 127 / (Math.hypot(x, y, z) || 1), i = t * 9 + j * 3; out[i] = x * q; out[i + 1] = y * q; out[i + 2] = z * q;
    }
  }
  return out;
}
/** head and body as one surface: where the head's skin ends on the very same points as the body's (tools/people/mesh.py: weld) it uses the body's vertices, and the neck has no seam. -> what corners() wants, both parts one after the other */
function joined(b, h, at, kb, kh) {
  const Q = 24, key = (x, y, z) => (Math.round(x * Q) + 512) * 1048576 + (Math.round(y * Q) + 512) * 1024 + Math.round(z * Q) + 512, near = new Map(), y0 = at[1] - 4, F = new Uint32Array((b.nf + h.nf) * 3), M = new Uint8Array(b.nf + h.nf), P = new Float32Array((b.nv + h.nv) * 3), to = new Uint32Array(h.nv);
  P.set(b.P); F.set(b.F); M.set(b.M); for (let t = 0; t < h.nf; t++) M[b.nf + t] = h.M[t] + kb.length;
  for (let t = 0; t < b.nf; t++) if (kb[b.M[t]] === SKIN) for (let k = 0; k < 3; k++) { const v = b.F[t * 3 + k]; if (b.P[v * 3 + 1] > y0) near.set(key(b.P[v * 3], b.P[v * 3 + 1], b.P[v * 3 + 2]), v); }
  for (let v = 0; v < h.nv; v++) {
    const x = h.P[v * 3] + at[0], y = h.P[v * 3 + 1] + at[1], z = h.P[v * 3 + 2] + at[2]; let o = b.nv + v, best = 0.0009; P[o * 3] = x; P[o * 3 + 1] = y; P[o * 3 + 2] = z;
    if (near.size && h.P[v * 3 + 1] < 0) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const u = near.get(key(x + i / Q, y + j / Q, z + k / Q)); if (u === undefined) continue; const d = (b.P[u * 3] - x) ** 2 + (b.P[u * 3 + 1] - y) ** 2 + (b.P[u * 3 + 2] - z) ** 2; if (d < best) { best = d; o = u; } }
    to[v] = o;
  }
  for (let i = 0; i < h.nf * 3; i++) F[b.nf * 3 + i] = to[h.F[i]];
  return [{ nf: b.nf + h.nf, nv: b.nv + h.nv, F, P, M }, [...kb, ...kh]];
}
/** cloth that hangs from the waist over the legs, and how far it stays off them (the more lies under it, the further): see OVER_LEGS in charmat.js */
const HANGS = { skirt: 0.24, dress: 0.28, apron: 0.6, string: 0.68, towel: 0.72, stripe: 0.72 }, LEGS = new Set(['trousers', 'skin', 'stocking', 'stockings', 'sock']);
const placed = (body, name) => { const by = body.byName ||= new Map(body.bones.map((b) => [b[0], b])); let b = by.get(name), y = 0, x = 0, z = 0; for (; b; b = by.get(b[1])) { x += b[2][0]; y += b[2][1]; z += b[2][2]; } return [x, y, z]; };          // (the hips, the legs and the apron are not turned in the bind pose)
const beltOf = (body) => placed(body, 'apronL')[1];
/** where the joints of the left leg are in the bind pose, and how thick the leg is in what it wears: the greatest distance of the cloth in front from the bone, at four places of the thigh and (from the knee) four of the shin */
export function legsOf(body) {
  if (body.legs) return body.legs; const J = ['hipL', 'kneeL', 'ankleL'].map((n) => placed(body, n)), l = body.level(1), r = new Float32Array(7), seen = new Uint8Array(l.nv);
  for (let t = 0; t < l.nf; t++) { if (!LEGS.has(body.mats[l.M[t]][0])) continue; for (let c = 0; c < 3; c++) seen[l.F[t * 3 + c]] = 1; }
  for (let v = 0; v < l.nv; v++) { if (!seen[v]) continue; const s = l.P[v * 3] < 0 ? -1 : 1, x = l.P[v * 3] * s, y = l.P[v * 3 + 1], z = l.P[v * 3 + 2];
    for (let q = 0; q < 2; q++) { const a = J[q], b = J[q + 1], u = (y - a[1]) / (b[1] - a[1]); if (u < (q ? 0 : 0.12) || u > 1) continue; const dx = x - (a[0] + (b[0] - a[0]) * u), dz = z - (a[2] + (b[2] - a[2]) * u); if (Math.abs(x) > 6 || dz < -0.1 * Math.abs(dx)) continue; const d = Math.hypot(dx, dz); for (let k = 0; k < 4; k++) if (Math.abs(u * 3 - k) < 0.62) { const i = q * 3 + k; r[i] = Math.max(r[i], d); } } }
  for (let i = 1; i < 7; i++) if (!r[i] && r[i - 1]) { let n = i + 1; while (n < 7 && !r[n]) n++; r[i] = n < 7 ? r[i - 1] + (r[n] - r[i - 1]) / (n - i + 1) : r[i - 1]; }          // (no corner of the cloth just there)
  r[5] += 0.15; r[6] += 0.3;          // (the turn-ups; and the cloth is made of flat pieces that cut its curve short)
  for (let i = 0; i < 4; i++) r[i] ||= 1.3;          // (under a skirt nothing is drawn: a knee all the same)
  return body.legs = { r, J };
}
const cache = new Map();           // what does not depend on the colours or the face is shared by everybody with the same body and head
/**
 * One level of a person: { geometry, head: { start, level } }. bones: name -> index in the person's skeleton; at: where the head bone sits in the
 * bind pose [x, y, z]; palette: colours by material name; own: this person needs their own positions (their face moves); hide: a Set of materials left out.
 */
/** the shared parts of the models put together so far are let go (somebody new would be put together from the start) */
export const forget = () => cache.clear();
/** a head's faces in the order they are drawn: first those some expression moves - only these are worked out and sent again while the face is alive (half of a head is hair, hat, ears and neck) */
function lively(l) {
  if (l.rank) return l; const F = l.F, mv = new Uint8Array(l.nv), rank = l.rank = new Uint32Array(l.nf), on = (t) => mv[F[t * 3]] | mv[F[t * 3 + 1]] | mv[F[t * 3 + 2]]; for (const x of l.X || []) if (x) for (let i = 0; i < x.u.length; i++) mv[x.u[i]] = 1;
  let n = 0; for (let t = 0; t < l.nf; t++) if (on(t)) rank[t] = n++; l.live = new Uint32Array(n * 3); for (let t = 0; t < l.nf; t++) if (on(t)) for (let c = 0; c < 3; c++) l.live[rank[t] * 3 + c] = F[t * 3 + c]; for (let t = 0; t < l.nf; t++) if (!on(t)) rank[t] = n++; return l;
}
export function assemble(body, head, lod, bones, at, palette, { own = true, hide = null } = {}) {
  const bl = body.level(lod), h = lively(head.level(lod)), gone = hide && body.mats.some((m) => hide.has(m[0])), b = gone ? without(bl, body.mats.map((m) => hide.has(m[0]))) : bl, nv = (b.nf + h.nf) * 3, key = body.name + '|' + head.name + '|' + lod + (gone ? '|' + [...hide].join() : ''); let S = cache.get(key);
  if (!S) {
    const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), si = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4), misc = new Uint8Array(nv * 4), fac = new Uint8Array(nv), leg = new Uint8Array(nv), belt = beltOf(body); let o = 0, seed = 1234567; const kinds = (p) => p.mats.map((m) => m[4]), CO = corners(...joined(b, h, at, kinds(body), kinds(head)));
    for (const [p, l, d] of [[body, b, [0, 0, 0]], [head, h, at]]) {
      const map = p.bones.map((q) => bones[q[0]] ?? 0), one = strokes(l), tones = new Map(), CN = p === body ? CO : CO.subarray(b.nf * 9);
      for (let t = 0; t < l.nf; t++) {
        const m = p.mats[l.M[t]], kind = m[4]; seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; if (!tones.has(one[t])) tones.set(one[t], seed >>> 24); let tone = tones.get(one[t]); if (kind === SKIN) tone = 128 + ((tone - 128) >> 3);      // (skin is calmer than cloth)
        o = p === body ? t * 3 : (b.nf + h.rank[t]) * 3;
        for (let c = 0; c < 3; c++, o++) {
          const v = l.F[t * 3 + c]; for (let k = 0; k < 3; k++) { pos[o * 3 + k] = l.P[v * 3 + k] + d[k]; nor[o * 4 + k] = CN[t * 9 + c * 3 + k]; }
          for (let k = 0; k < 4; k++) { si[o * 4 + k] = map[l.I[v * 4 + k]]; sw[o * 4 + k] = l.W[v * 4 + k]; }
          const a = l.ao ? l.ao[v] / 63 : 1; misc[o * 4] = 255 * (kind === HAIR || m[0] === 'mouth' ? 0.55 + 0.45 * a : 0.72 + 0.28 * a); misc[o * 4 + 1] = STUFF(m[0], kind, m[3]); misc[o * 4 + 2] = kind === HAIR ? 204 : 0; misc[o * 4 + 3] = kind === SKIN ? 255 : 0; fac[o] = tone;
          if (p === body && HANGS[m[0]] && Math.abs(l.P[v * 3]) < 5.5) leg[o] = 255 * Math.min(1, Math.max(0, (belt - 0.1 - l.P[v * 3 + 1]) / 1.2)) * Math.min(1, HANGS[m[0]] + 0.2 * lod);
        }
      }
    }
    S = { pos: new THREE.BufferAttribute(pos, 3), nor: new THREE.BufferAttribute(nor, 4, true), si: new THREE.BufferAttribute(si, 4), sw: new THREE.BufferAttribute(sw, 4, true), misc: new THREE.BufferAttribute(misc, 4, true), fac: new THREE.BufferAttribute(fac, 1, true), leg }; cache.set(key, S);
  }
  // colours: one per face, blush and stubble painted into the skin
  const col = new Uint16Array(nv * 4), pbr = new Uint8Array(nv * 4), put = (x) => Math.max(0, Math.min(65535, Math.round(x * 65535))); let o = 0;
  for (const [p, l] of [[body, b], [head, h]]) {
    const ms = dress(p, palette), sk = ms.find((m) => m.name === 'skin'); let br = 0, bg = 0, bb = 0, sr = 0, sg = 0, sb = 0;
    if (sk) { _c.setRGB(sk.r, sk.g, sk.b).lerp(_d.set(0xd2564e), 0.55); br = _c.r; bg = _c.g; bb = _c.b; _c.setRGB(sk.r, sk.g, sk.b).lerp(_d.set(palette.stubble?.color ?? palette.stubble ?? p.meta.stub ?? 0x4c4040), p.meta.stub > 0xd00000 ? 0.92 : 0.6); sr = _c.r; sg = _c.g; sb = _c.b; }
    for (let t = 0; t < l.nf; t++) {
      const m = ms[l.M[t]]; o = p === body ? t * 3 : (b.nf + h.rank[t]) * 3;
      for (let c = 0; c < 3; c++, o++) {
        let r = m.r, g = m.g, u = m.b;
        if (m === sk) { const v = l.F[t * 3 + c], x = l.blush ? l.blush[v] / 31 : 0, y = l.stub ? l.stub[v] / 31 : 0; r += (br - r) * x; g += (bg - g) * x; u += (bb - u) * x; r += (sr - r) * y; g += (sg - g) * y; u += (sb - u) * y; }
        col[o * 4] = put(r); col[o * 4 + 1] = put(g); col[o * 4 + 2] = put(u); col[o * 4 + 3] = 65535; pbr[o * 4] = m.rough * 255; pbr[o * 4 + 1] = m.metal * 255; pbr[o * 4 + 3] = S.leg[o];
      }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', own ? S.pos.clone() : S.pos); g.setAttribute('normal', S.nor); g.setAttribute('skinIndex', S.si); g.setAttribute('skinWeight', S.sw); g.setAttribute('aMisc', S.misc); g.setAttribute('aFacet', S.fac);
  g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.setAttribute('aPbr', new THREE.BufferAttribute(pbr, 4, true));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 13, 0), 40); g.boundingBox = new THREE.Box3(new THREE.Vector3(-14, -2, -10), new THREE.Vector3(14, 32, 10));
  return { geometry: g, head: { start: b.nf * 3, level: h, at }, parts: [[body, b], [head, h]] };      // (parts: the shared vertices and faces behind the geometry, for whoever bakes a posed person: src/look/diners2.js)
}

/** the names of the expressions a head carries; ...L / ...R: only that side of the face */
export const SHAPES = ['smile', 'frown', 'open', 'ee', 'oo', 'press', 'upper', 'lower', 'puff', 'sneer', 'squint', 'half', 'blink', 'wide', 'browUp', 'browDown', 'browSad'];
/** moves the head in a geometry made by assemble() to the weights w (Float32Array: left side, then right side, in the order of SHAPES) */
export function pose(geo, head, w) {
  const { level: l, start, at } = head, n = SHAPES.length; let C = head.cur; if (!C) { C = head.cur = new Float32Array(l.nv * 3); head.side = new Float32Array(l.nv); for (let v = 0; v < l.nv; v++) { const t = Math.max(0, Math.min(1, l.P[v * 3] / 0.5 + 0.5)); head.side[v] = t * t * (3 - 2 * t); } }
  C.set(l.P); const sd = head.side;
  for (let s = 0; s < n; s++) {
    const a = w[s], b = w[s + n], x = l.X[s]; if (!x || (Math.abs(a) < 1e-3 && Math.abs(b) < 1e-3)) continue; const { u, d } = x;
    if (Math.abs(a - b) < 1e-3) for (let i = 0; i < u.length; i++) { const v = u[i] * 3, j = i * 3; C[v] += d[j] * a; C[v + 1] += d[j + 1] * a; C[v + 2] += d[j + 2] * a; }
    else for (let i = 0; i < u.length; i++) { const v = u[i] * 3, j = i * 3, k = b + (a - b) * sd[u[i]]; C[v] += d[j] * k; C[v + 1] += d[j + 1] * k; C[v + 2] += d[j + 2] * k; }
  }
  const A = geo.attributes.position, p = A.array, F = l.live, N = F.length; let o = start * 3; const [ax, ay, az] = at;
  for (let i = 0; i < N; i++) { const v = F[i] * 3; p[o++] = C[v] + ax; p[o++] = C[v + 1] + ay; p[o++] = C[v + 2] + az; }
  A.clearUpdateRanges(); A.addUpdateRange(start * 3, N * 3); A.needsUpdate = true;
}
