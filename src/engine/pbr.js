// One material + a geometry "builder" that lets us sculpt everything out of primitives,
// paint it per-vertex (colour / roughness / metalness / glow) and merge it into a handful of draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { probeLit } from './lightfield.js';
import { KIND, kindOf, edgeFlags, geoKey, altitudes, Lay, uv16 } from './paint.js';

// Global knobs shared by every surface in the game.
//  envDiffuse: how much of the reflection environment is allowed to act as flat ambient light.
//  Keeping this low is what gives the picture contrast, while reflections stay at full strength.
export const SHADE = { envDiffuse: { value: 0.3 } };

function inject(sh, vertexAttrs) {
  if (vertexAttrs) {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aPbr;\ncentroid varying vec3 vPbr;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = aPbr;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\ncentroid varying vec3 vPbr;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= vPbr.x;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= vPbr.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vPbr.z;');
  }
  probeLit(sh, { film: '0.5' });          // the light of the place (src/engine/lightfield.js); three's own lights are not used anywhere
}
function patch(m) {
  m.onBeforeCompile = (sh) => inject(sh, true);
  m.customProgramCacheKey = () => 'vpbr' + (m.isMeshPhysicalMaterial ? 'p' : 's');
  return m;
}
// for ordinary textured materials: only the ambient control
export function patchEnv(m) {
  m.onBeforeCompile = (sh) => inject(sh, false);
  m.customProgramCacheKey = () => 'envd';
  return m;
}

export function makeVPBR(opts = {}) {
  return patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...opts }));
}
export function makeVPBRPhysical(opts = {}) {
  return patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...opts }));
}

// shared default material (opaque, single sided)
export const VPBR = makeVPBR();
export const VPBR_DS = makeVPBR({ side: THREE.DoubleSide });

// ---------- cached primitive geometries ----------
const cache = new Map();
const memo = (key, fn) => { let g = cache.get(key); if (!g) { g = fn(); cache.set(key, g); } return g; };
export const G = {
  box: (w = 1, h = 1, d = 1) => memo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)),
  rbox: (w = 1, h = 1, d = 1, r = 0.1, seg = 2) =>
    memo(`rb${w},${h},${d},${r},${seg}`, () => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2))),
  sphere: (r = 1, ws = 20, hs = 14) => memo(`s${r},${ws},${hs}`, () => new THREE.SphereGeometry(r, ws, hs)),
  hemi: (r = 1, ws = 20, hs = 8) => memo(`h${r},${ws},${hs}`, () => new THREE.SphereGeometry(r, ws, hs, 0, Math.PI * 2, 0, Math.PI / 2)),
  cyl: (rt = 1, rb = 1, h = 1, seg = 16, open = false) =>
    memo(`c${rt},${rb},${h},${seg},${open}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open)),
  cone: (r = 1, h = 1, seg = 16) => memo(`k${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg)),
  capsule: (r = 0.5, len = 1, seg = 14, cap = 6) =>
    memo(`p${r},${len},${seg},${cap}`, () => new THREE.CapsuleGeometry(r, len, cap, seg)),
  torus: (R = 1, r = 0.2, rs = 10, ts = 24, arc = Math.PI * 2) =>
    memo(`t${R},${r},${rs},${ts},${arc}`, () => new THREE.TorusGeometry(R, r, rs, ts, arc)),
  // profile: [[radius, y], ...] bottom to top
  lathe: (profile, seg = 18) => new THREE.LatheGeometry(profile.map((p) => new THREE.Vector2(p[0], p[1])), seg),
  plane: (w = 1, h = 1) => memo(`pl${w},${h}`, () => new THREE.PlaneGeometry(w, h)),
  tube: (pts, r = 0.1, seg = 16, rs = 8, closed = false) =>
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), closed), seg, r, rs, closed),
};

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c1 = new THREE.Color();
const _c2 = new THREE.Color();
const _out = new THREE.Color();

export function xform(pos, rot, scale) {
  _p.set(pos ? pos[0] : 0, pos ? pos[1] : 0, pos ? pos[2] : 0);
  if (rot) _e.set(rot[0], rot[1], rot[2], 'YXZ'); else _e.set(0, 0, 0);
  _q.setFromEuler(_e);
  if (typeof scale === 'number') _s.set(scale, scale, scale);
  else if (scale) _s.set(scale[0], scale[1], scale[2]);
  else _s.set(1, 1, 1);
  return new THREE.Matrix4().compose(_p, _q, _s);
}

export class Builder {
  constructor() { this.geos = []; this.stack = [new THREE.Matrix4()]; }
  // nested transforms: b.push([x,y,z],[rx,ry,rz],scale) ... b.pop()
  push(pos, rot, scale) {
    const m = this.stack[this.stack.length - 1].clone().multiply(xform(pos, rot, scale));
    this.stack.push(m); return this;
  }
  pushMatrix(mat) { this.stack.push(this.stack[this.stack.length - 1].clone().multiply(mat)); return this; }
  pop() { this.stack.pop(); return this; }
  get top() { return this.stack[this.stack.length - 1]; }

  /**
   * o: { pos, rot, scale, color, color2 (top colour for a vertical gradient), rough, metal, emit,
   *      ao (0..1 darkening towards the bottom), paint(x,y,z,nx,ny,nz,color) }
   */
  add(geo, o = {}) {
    const src = geo;
    const g = new THREE.BufferGeometry();
    const pos = src.attributes.position.clone();
    const nor = src.attributes.normal ? src.attributes.normal.clone() : null;
    g.setAttribute('position', pos);
    if (nor) g.setAttribute('normal', nor);
    if (src.index) g.setIndex(src.index.clone());
    else {
      const idx = new (pos.count > 65535 ? Uint32Array : Uint16Array)(pos.count);
      for (let i = 0; i < idx.length; i++) idx[i] = i;
      g.setIndex(new THREE.BufferAttribute(idx, 1));
    }
    if (!nor) g.computeVertexNormals();

    const n = pos.count;
    const col = new Float32Array(n * 3), pbr = new Float32Array(n * 3);
    _c1.set(o.color ?? 0xffffff);
    const grad = o.color2 !== undefined;
    if (grad) _c2.set(o.color2);
    let y0 = 0, y1 = 1;
    if (grad || o.ao) {
      src.computeBoundingBox(); y0 = src.boundingBox.min.y; y1 = src.boundingBox.max.y;
      if (y1 - y0 < 1e-5) y1 = y0 + 1;
    }
    const rough = o.rough ?? 0.7, metal = o.metal ?? 0, emit = o.emit ?? 0;
    const na = g.attributes.normal;
    for (let i = 0; i < n; i++) {
      _out.copy(_c1);
      const t = (pos.getY(i) - y0) / (y1 - y0);
      if (grad) _out.lerp(_c2, t);
      if (o.ao) _out.multiplyScalar(1 - o.ao * (1 - Math.sqrt(clamp01(t))));
      if (o.paint) o.paint(pos.getX(i), pos.getY(i), pos.getZ(i), na.getX(i), na.getY(i), na.getZ(i), _out);
      col[i * 3] = _out.r; col[i * 3 + 1] = _out.g; col[i * 3 + 2] = _out.b;
      pbr[i * 3] = rough; pbr[i * 3 + 1] = metal; pbr[i * 3 + 2] = emit;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aPbr', new THREE.BufferAttribute(pbr, 3)); g.setAttribute('aUv', new THREE.BufferAttribute(new Int16Array(n * 2), 2, true)); g.setAttribute('aSf', new THREE.BufferAttribute(new Uint8Array(n * 4), 4, true));

    _m.copy(this.top);
    if (o.matrix) _m.multiply(o.matrix);
    if (o.pos || o.rot || o.scale !== undefined) _m.multiply(xform(o.pos, o.rot, o.scale));
    g.applyMatrix4(_m);
    if (_m.determinant() < 0) {
      const ix = g.index.array;
      for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; }
    }
    this.geos.push(g);
    return this;
  }
  get empty() { return this.geos.length === 0; }
  build() {
    if (!this.geos.length) return new THREE.BufferGeometry();
    const g = this.geos.length === 1 ? this.geos[0] : mergeGeometries(this.geos, false);
    for (const x of this.geos) if (x !== g) x.dispose();
    this.geos = [];
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
  mesh(material = VPBR, { cast = true, receive = true, name } = {}) {
    const m = new THREE.Mesh(this.build(), material);
    m.castShadow = cast; m.receiveShadow = receive;
    if (name) m.name = name;
    return m;
  }
}
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

// ---------- FACETS: the low-poly look ("every polygon a brush stroke") ----------
// Builder.fadd(geo, o) is add() for faceted things. The geometry is taken apart into single triangles: each gets its own
// flat normal and its own slightly different TONE, baked into the vertex colours (so nothing swims when the thing spins).
// Metal facets also get their normal tilted a little: each one then mirrors another piece of the room (hammered copper).
// Extra options: tone (0.12: how much a facet may differ), hue (1: part of it is a warm / cool shift; 0 for metal: value only),
//   pair (two triangles of a quad share a tone), mono (the whole geometry one tone), split (the two halves of a quad differ a touch),
//   jit (random corner offset, object units; shared corners move together), dent (normal tilt of metal facets), fleck [colour, share].
// It lives on Builder itself, so a prop builder (world/props.js) makes facets whatever builder it is handed.
const fhash = (x, y = 0, z = 0) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const _lay = new Lay(), _al = [0, 0, 0];
const _fl = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], _fw = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], _fk = new THREE.Color();
Builder.prototype.fadd = function (geo, o = {}) {
  const P = geo.attributes.position, ix = geo.index, nT = ((ix ? ix.count : P.count) / 3) | 0;
  _m.copy(this.top); if (o.matrix) _m.multiply(o.matrix); if (o.pos || o.rot || o.scale !== undefined) _m.multiply(xform(o.pos, o.rot, o.scale));
  const flip = _m.determinant() < 0, metal = o.metal ?? 0, rough = o.rough ?? 0.7, emit = o.emit ?? 0;
  const tone = o.tone ?? 0.12, hue = o.hue ?? (metal > 0.5 ? 0 : 1), jit = o.jit ?? 0, dent = o.dent ?? (metal > 0.5 ? 0.14 : 0), split = o.split ?? 0.035;
  const pair = o.pair ?? !/hedron|Cone/.test(geo.type), mono = !!o.mono, fleck = o.fleck || null;
  let y0 = Infinity, y1 = -Infinity; for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; } if (y1 - y0 < 1e-5) y1 = y0 + 1;
  _c1.set(o.color ?? 0xffffff); const grad = o.color2 !== undefined; if (grad) _c2.set(o.color2); if (fleck) _fk.set(fleck[0]);
  const sd = this.fseed = (this.fseed ?? 0.37) + 1.618, pos = [], nor = [], col = [], pbr = [], tu = [], sf = [];
  const mk = o.mat ?? this.mat, kind = mk !== undefined ? (typeof mk === 'string' ? KIND[mk] : mk) : kindOf(o.color ?? 0xffffff, rough, metal, emit), M = _m.elements, UV = geo.attributes.uv?.array, La = new Float32Array(nT * 9);
  for (let i = 0; i < nT * 3; i++) { const q = ix ? ix.getX(i) : i; La[i * 3] = P.getX(q); La[i * 3 + 1] = P.getY(q); La[i * 3 + 2] = P.getZ(q); }
  const efl = o.edge === 0 ? null : edgeFlags(La, nT, geoKey(geo), mono ? 2 : 2), lay = _lay.start(geo, kind, Math.hypot(M[0], M[1], M[2]), Math.hypot(M[4], M[5], M[6]), Math.hypot(M[8], M[9], M[10]), sd * 3.77, o);
  for (let t = 0; t < nT; t++) {
    for (let v = 0; v < 3; v++) {
      const i = ix ? ix.getX(t * 3 + v) : t * 3 + v, l = _fl[v].fromBufferAttribute(P, i), w = _fw[flip ? 2 - v : v].copy(l).applyMatrix4(_m);
      if (jit) { const qx = Math.round(w.x * 24), qy = Math.round(w.y * 24), qz = Math.round(w.z * 24); w.x += (fhash(qx, qy, qz) - 0.5) * 2 * jit; w.y += (fhash(qy, qz, qx + 7) - 0.5) * 2 * jit; w.z += (fhash(qz, qx, qy + 13) - 0.5) * 2 * jit; }
    }
    const A = _fw[0], B = _fw[1], Cc = _fw[2];
    let nx = (B.y - A.y) * (Cc.z - A.z) - (B.z - A.z) * (Cc.y - A.y), ny = (B.z - A.z) * (Cc.x - A.x) - (B.x - A.x) * (Cc.z - A.z), nz = (B.x - A.x) * (Cc.y - A.y) - (B.y - A.y) * (Cc.x - A.x);
    const ln = Math.hypot(nx, ny, nz); if (ln < 1e-9) continue;                 // (the collapsed triangles on the axis of a lathe)
    nx /= ln; ny /= ln; nz /= ln;
    const tk = mono ? 0 : pair ? t >> 1 : t, k = (1 + tone * (fhash(tk + 0.5, sd) * 2 - 1)) * (1 + split * (t & 1 ? 1 : -1)), wv = tone * 0.6 * hue * (fhash(tk * 1.7 + 0.3, sd + 3.1) * 2 - 1), fk = fleck && fhash(tk * 3.3 + 0.7, sd + 7.7) < fleck[1];
    let sx = nx, sy = ny, sz = nz;
    if (dent) { sx += (fhash(t, sd + 1.7) - 0.5) * 2 * dent; sy += (fhash(t, sd + 5.3) - 0.5) * 2 * dent; sz += (fhash(t, sd + 9.1) - 0.5) * 2 * dent; const l2 = Math.hypot(sx, sy, sz) || 1; sx /= l2; sy /= l2; sz /= l2; }
    altitudes(A, B, Cc, _al); const iq = (v) => (ix ? ix.getX(t * 3 + v) : t * 3 + v) * 2, puv = lay.tri(La, t * 9, t * 9 + 3, t * 9 + 6, UV, iq(0), iq(1), iq(2)); let ef = efl ? efl[t] : 0; if (flip) ef = ((ef & 3) << 4) | (ef & 12) | (ef >> 4);
    for (let v = 0; v < 3; v++) {
      const w = _fw[v], l = _fl[flip ? 2 - v : v], ty = (l.y - y0) / (y1 - y0), qv = (flip ? 2 - v : v) * 2; tu.push(uv16(puv[qv]), uv16(puv[qv + 1])); sf.push(kind, _al[v], ef, 0);
      if (fk) _out.copy(_fk); else { _out.copy(_c1); if (grad) _out.lerp(_c2, ty); }
      if (o.ao) _out.multiplyScalar(1 - o.ao * (1 - Math.sqrt(clamp01(ty))));
      if (o.paint) o.paint(l.x, l.y, l.z, nx, ny, nz, _out);
      pos.push(w.x, w.y, w.z); nor.push(sx, sy, sz); col.push(_out.r * k * (1 + wv), _out.g * k, _out.b * k * (1 - wv)); pbr.push(rough, metal, emit);
    }
  }
  const g = new THREE.BufferGeometry(), n = pos.length / 3, idx = new (n > 65535 ? Uint32Array : Uint16Array)(n); for (let i = 0; i < n; i++) idx[i] = i;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); g.setAttribute('aPbr', new THREE.BufferAttribute(new Float32Array(pbr), 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.setAttribute('aUv', new THREE.BufferAttribute(new Int16Array(tu), 2, true)); g.setAttribute('aSf', new THREE.BufferAttribute(new Uint8Array(sf), 4, true));
  if (n) this.geos.push(g);
  return this;
};
/** a Builder whose add() makes facets too: old `b.add(G.box(...))` code comes out flat-shaded, each facet its own tone */
export class FacetBuilder extends Builder { add(geo, o) { return this.fadd(geo, o); } }

// quick one-off mesh from a single primitive
export function part(geo, o = {}, material = VPBR) {
  return new Builder().add(geo, o).mesh(material, o);
}

// ---------- textured builder: merges boxes/planes that share one tiling texture, with world-space UVs ----------
export class TBuilder {
  constructor(uvScale = 0.1, uvRot = 0) { this.geos = []; this.uvScale = uvScale; this.c = Math.cos(uvRot); this.s = Math.sin(uvRot); }
  add(geo, o = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', geo.attributes.position.clone());
    g.setAttribute('normal', geo.attributes.normal.clone());
    if (geo.index) g.setIndex(geo.index.clone());
    else {
      const n = geo.attributes.position.count, idx = new Uint16Array(n);
      for (let i = 0; i < n; i++) idx[i] = i;
      g.setIndex(new THREE.BufferAttribute(idx, 1));
    }
    const m = o.matrix ? o.matrix.clone() : xform(o.pos, o.rot, o.scale);
    g.applyMatrix4(m);
    const p = g.attributes.position, nn = g.attributes.normal, uv = new Float32Array(p.count * 2);
    const sc = o.uvScale ?? this.uvScale;
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i)), az = Math.abs(nn.getZ(i));
      let u, v;
      if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); }
      else if (az >= ax) { u = p.getX(i); v = p.getY(i); }
      else { u = p.getZ(i); v = p.getY(i); }
      if (o.swapUV) { const t = u; u = v; v = t; }
      uv[i * 2] = (u * this.c - v * this.s) * sc; uv[i * 2 + 1] = (u * this.s + v * this.c) * sc;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    this.geos.push(g);
    return this;
  }
  mesh(material, { cast = true, receive = true } = {}) {
    const g = this.geos.length === 1 ? this.geos[0] : mergeGeometries(this.geos, false);
    g.computeBoundingSphere(); g.computeBoundingBox();
    const m = new THREE.Mesh(g, material);
    m.castShadow = cast; m.receiveShadow = receive;
    this.geos = [];
    return m;
  }
}
