// "Painterly faceted" geometry: a triangle-soup builder. Every triangle is its own flat facet (no shared normals), gets a
// slightly different tone, and every vertex carries a painted colour, roughness / metalness / glow and a BAKED LIGHT colour
// (dozens of lamps and fires cost nothing at run time: they are painted into the vertices once, per mood).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SHADE, xform } from '../engine/pbr.js';

const _c = new THREE.Color(), _c2 = new THREE.Color(), _m = new THREE.Matrix4(), _v = new THREE.Vector3();
export const hash = (x, y = 0, z = 0) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function rng(seed = 1) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// low-count primitives: the segment counts are chosen so that the facets show
export const GEO = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  cbox: (w, h, d, r = 0.3) => new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w * 0.45, h * 0.45, d * 0.45)),      // chamfered edges
  cyl: (rt, rb, h, seg = 8, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open),
  cone: (r, h, seg = 6) => new THREE.ConeGeometry(r, h, seg),
  lathe: (pts, seg = 8) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg),             // profile [[radius, y]...] bottom to top = faces outwards
  ico: (r, d = 1) => new THREE.IcosahedronGeometry(r, d),
  torus: (R, r, rs = 5, ts = 10, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, rs, ts, arc),
};

// The wet floor mirrors every lamp, fire and window as a soft pool of light. Those are far too many for real lights, so the
// floor material carries its own list: for each source, how close does the mirrored view ray pass to it? (a fat specular lobe).
// Every tile is a facet with its own slight tilt, so the pools break up tile by tile, like the painted references.
export const WET = { n: 24, pos: { value: [] }, col: { value: [] }, gain: { value: 1 }, amb: { value: 1 } };      // amb: how much of the sky / ambient light the wet floor takes (a dark wet floor at night lives on its reflections)
for (let i = 0; i < WET.n; i++) { WET.pos.value.push(new THREE.Vector4(0, -999, 0, 1)); WET.col.value.push(new THREE.Vector3()); }
/** how much of the REAL lights the static set takes (its lamps and fires are baked): 1 = as the characters; the game mood may lower it */
export const SET = { key: { value: 1 } };
export function setWetLights(list) {           // [{ p: [x,y,z], r: radius, c: [r,g,b] linear }]
  for (let i = 0; i < WET.n; i++) { const l = list[i]; if (l) { WET.pos.value[i].set(l.p[0], l.p[1], l.p[2], l.r); WET.col.value[i].set(l.c[0], l.c[1], l.c[2]); } else { WET.pos.value[i].set(0, -999, 0, 1); WET.col.value[i].set(0, 0, 0); } }
}

/** vertex-coloured PBR + per-vertex roughness / metalness / glow (aPbr) + baked light (aBake, added on top of the real lights). opts.wet: the mirror pools above */
export function makeFacetMaterial(opts = {}) {
  const wet = !!opts.wet; delete opts.wet;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...opts });
  const tex = !!opts.map;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uEnvDiffuse = SHADE.envDiffuse; sh.uniforms.uSetKey = SET.key;
    if (wet) { sh.uniforms.uWetPos = WET.pos; sh.uniforms.uWetCol = WET.col; sh.uniforms.uWetGain = WET.gain; sh.uniforms.uWetAmb = WET.amb; }
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aPbr; attribute vec3 aBake; varying vec3 vPbr; varying vec3 vBake;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = aPbr; vBake = aBake;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uEnvDiffuse; uniform float uSetKey; varying vec3 vPbr; varying vec3 vBake;' + (wet ? `\nuniform vec4 uWetPos[${WET.n}]; uniform vec3 uWetCol[${WET.n}]; uniform float uWetGain; uniform float uWetAmb;` : ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= vPbr.x;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= vPbr.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (vPbr.z + vBake * (1.0 - 0.45 * metalnessFactor));' + (wet ? `
{ vec3 pv = -vViewPosition, vd = normalize(pv), rv = reflect(vd, normal); float fr = 0.05 + 0.95 * pow(1.0 - max(dot(normal, -vd), 0.0), 3.0), gl = 1.0 - roughnessFactor;
  vec3 acc = vec3(0.0);
  for (int i = 0; i < ${WET.n}; i++) { vec3 tl = (viewMatrix * vec4(uWetPos[i].xyz, 1.0)).xyz - pv; float t = max(dot(tl, rv), 0.0); vec3 c = tl - rv * t; c.y *= 0.2; float s = uWetPos[i].w + t * (0.016 + 0.22 * roughnessFactor); acc += uWetCol[i] * exp(-dot(c, c) / (s * s)) * (uWetPos[i].w * uWetPos[i].w) / (s * s); }
  acc /= 1.0 + 0.4 * max(acc.r, max(acc.g, acc.b));                      // soft clip: a pool glows, it never becomes a second bulb
  totalEmissiveRadiance += acc * fr * gl * gl * uWetGain; }` : ''))
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#if defined( RE_IndirectDiffuse )\niblIrradiance *= uEnvDiffuse;\n#endif')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= uSetKey; reflectedLight.directSpecular *= uSetKey;');
    // the wet floor: the real lamps make a broad sheen, not a pin-point glare (its mirror pools are the list above)
    if (wet) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.roughness = max(material.roughness, 0.34);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular *= 0.4; reflectedLight.indirectDiffuse *= uWetAmb;');
  };
  m.customProgramCacheKey = () => 'facet' + (tex ? 't' : '') + (wet ? 'w' : '') + m.side;
  return m;
}

export class FB {
  constructor(seed = 1) { this.pos = []; this.col = []; this.pbr = []; this.uv = []; this.stack = [new THREE.Matrix4()]; this.seed = seed; this.tris = 0; this.jit = 0; this.jitK = 1; this.face = null; this.dent = 0.24; }
  get top() { return this.stack[this.stack.length - 1]; }
  push(pos, rot, scale) { this.stack.push(this.top.clone().multiply(xform(pos, rot, scale))); return this; }
  pop() { this.stack.pop(); return this; }

  /**
   * Add a three.js geometry. o: { pos, rot, scale, c (colour), c2 (colour at the top: vertical gradient), r (roughness), m (metal), e (glow),
   *   jit (random vertex offset, world units; shared corners move together), tone (per-facet tone variation), hue (how much of it is a warm / cool shift, default 1), pair (false: every triangle its own tone) }
   */
  add(geo, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, a = g.attributes.position.array, n = (a.length / 9) | 0;
    _m.copy(this.top); if (o.pos || o.rot || o.scale !== undefined) _m.multiply(xform(o.pos, o.rot, o.scale));
    const flip = _m.determinant() < 0, jit = (o.jit ?? this.jit) * this.jitK, tone = o.tone ?? 0.1, pair = o.pair !== false;
    let y0 = Infinity, y1 = -Infinity; for (let i = 1; i < a.length; i += 3) { if (a[i] < y0) y0 = a[i]; if (a[i] > y1) y1 = a[i]; }
    _c.set(o.c ?? 0xffffff); const grad = o.c2 !== undefined; if (grad) _c2.set(o.c2);
    const r = o.r ?? 0.8, m = o.m ?? 0, e = o.e ?? 0, sd = this.seed + this.tris * 0.0131;
    for (let t = 0; t < n; t++) {
      const k = 1 + tone * (hash((pair ? t >> 1 : t) + 0.5, sd) * 2 - 1), w = tone * 0.6 * (o.hue ?? 1) * (hash(t * 1.7 + 0.3, sd + 3.1) * 2 - 1);      // hue: 0 = the facets differ in value only (metal)
      for (let v = 0; v < 3; v++) {
        const s = (t * 3 + (flip ? 2 - v : v)) * 3, ty = (a[s + 1] - y0) / (y1 - y0 || 1);
        _v.set(a[s], a[s + 1], a[s + 2]).applyMatrix4(_m);
        if (jit) {
          const qx = Math.round(_v.x * 16), qy = Math.round(_v.y * 16), qz = Math.round(_v.z * 16);
          _v.x += (hash(qx, qy, qz) - 0.5) * 2 * jit; _v.y += (hash(qy, qz, qx + 7) - 0.5) * 2 * jit; _v.z += (hash(qz, qx, qy + 13) - 0.5) * 2 * jit;
        }
        this.pos.push(_v.x, _v.y, _v.z);
        let cr = _c.r, cg = _c.g, cb = _c.b; if (grad) { cr += (_c2.r - cr) * ty; cg += (_c2.g - cg) * ty; cb += (_c2.b - cb) * ty; }
        this.col.push(cr * k * (1 + w), cg * k, cb * k * (1 - w)); this.pbr.push(r, m, e); this.uv.push(0, 0);
      }
    }
    this.tris += n; if (g !== geo) g.dispose(); geo.dispose();
    return this;
  }
  /** a hand-made polygon (fan) from local-space points [[x,y,z]...]. o as in add(), plus face: [x,y,z] a world point the front must look at, uv: [[u,v]...] */
  poly(pts, o = {}) {
    const W = pts.map((p) => { _v.set(p[0], p[1], p[2]).applyMatrix4(this.top); return [_v.x, _v.y, _v.z]; });
    let f = o.face || this.face;
    if (o.out) {            // a face of a closed solid: look away from its centre (o.out, local space)
      _v.set(o.out[0], o.out[1], o.out[2]).applyMatrix4(this.top); let cx = 0, cy = 0, cz = 0; for (const p of W) { cx += p[0]; cy += p[1]; cz += p[2]; } cx /= W.length; cy /= W.length; cz /= W.length;
      f = [cx + (cx - _v.x) * 1e3, cy + (cy - _v.y) * 1e3, cz + (cz - _v.z) * 1e3];
    }
    if (f) {
      const a = W[0], b = W[1], c = W[2];
      const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (nx * (f[0] - a[0]) + ny * (f[1] - a[1]) + nz * (f[2] - a[2]) < 0) { W.reverse(); if (o.uv) o.uv = [...o.uv].reverse(); }
    }
    if (o.c && o.c.isColor) _c.copy(o.c); else _c.set(o.c ?? 0xffffff);
    const r = o.r ?? 0.8, m = o.m ?? 0, e = o.e ?? 0, tone = o.tone ?? 0.1, sd = this.seed + this.tris * 0.0131;
    const k = 1 + tone * (hash(0.5, sd) * 2 - 1), w = tone * 0.6 * (hash(1.3, sd + 3.1) * 2 - 1);
    for (let i = 1; i < W.length - 1; i++) {
      const k2 = k * (1 + (o.split ?? 0.035) * (i % 2 ? 1 : -1));                // the two halves of a quad differ a touch: the triangulation shows, as in a paper model
      for (const j of [0, i, i + 1]) { this.pos.push(W[j][0], W[j][1], W[j][2]); this.col.push(_c.r * k2 * (1 + w), _c.g * k2, _c.b * k2 * (1 - w)); this.pbr.push(r, m, e); if (o.uv) this.uv.push(o.uv[j][0], o.uv[j][1]); else this.uv.push(0, 0); }
      this.tris++;
    }
    return this;
  }
  quad(a, b, c, d, o) { return this.poly([a, b, c, d], o); }
  tri(a, b, c, o) { return this.poly([a, b, c], o); }

  /** shade(P, N, C, B, R, i): called for every vertex (i = offset of its x): may repaint the colour C and writes the baked light B */
  build(shade) {
    const n = this.pos.length / 3, P = new Float32Array(this.pos), C = new Float32Array(this.col), R = new Float32Array(this.pbr), N = new Float32Array(n * 3), B = new Float32Array(n * 3);
    for (let i = 0; i < P.length; i += 9) {
      const ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      if (R[i + 1] > 0.5) {                       // metal: tilt the SHADING normal of every facet a little (hammered copper: each facet mirrors another piece of the room)
        const f = i / 9 + this.seed * 91.3, d = this.dent; nx += (hash(f, 1.7) - 0.5) * 2 * d; ny += (hash(f, 5.3) - 0.5) * 2 * d; nz += (hash(f, 9.1) - 0.5) * 2 * d;
        const l2 = Math.hypot(nx, ny, nz) || 1; nx /= l2; ny /= l2; nz /= l2;
      }
      for (let k = 0; k < 9; k += 3) { N[i + k] = nx; N[i + k + 1] = ny; N[i + k + 2] = nz; }
    }
    if (shade) for (let i = 0; i < P.length; i += 3) shade(P, N, C, B, R, i);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.setAttribute('aPbr', new THREE.BufferAttribute(R, 3)); g.setAttribute('aBake', new THREE.BufferAttribute(B, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2));
    g.computeBoundingSphere(); g.computeBoundingBox();
    this.pos = this.col = this.pbr = this.uv = null;
    return g;
  }
  mesh(material, shade, { cast = true, receive = true, name } = {}) {
    const m = new THREE.Mesh(this.build(shade), material); m.castShadow = cast; m.receiveShadow = receive; if (name) m.name = name; return m;
  }
}
