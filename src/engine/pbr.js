// One material + a geometry "builder" that lets us sculpt everything out of primitives,
// paint it per-vertex (colour / roughness / metalness / glow) and merge it into a handful of draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Global knobs shared by every surface in the game.
//  envDiffuse: how much of the reflection environment is allowed to act as flat ambient light.
//  Keeping this low is what gives the picture contrast, while reflections stay at full strength.
export const SHADE = { envDiffuse: { value: 0.3 } };

function inject(sh, vertexAttrs) {
  sh.uniforms.uEnvDiffuse = SHADE.envDiffuse;
  let f = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float uEnvDiffuse;' + (vertexAttrs ? '\nvarying vec3 vPbr;' : ''))
    .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#if defined( RE_IndirectDiffuse )\niblIrradiance *= uEnvDiffuse;\n#endif');
  if (vertexAttrs) {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aPbr;\nvarying vec3 vPbr;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = aPbr;');
    f = f
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= vPbr.x;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= vPbr.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vPbr.z;');
  }
  sh.fragmentShader = f;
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
  return patch(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...opts }));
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
    g.setAttribute('aPbr', new THREE.BufferAttribute(pbr, 3));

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
