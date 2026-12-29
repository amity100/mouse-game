// Atmosphere of the look: volumetric light rays and glow halos (one instanced draw call), faceted flames, soft blob shadows
// and the painted view through the window. Everything is additive cards + a few shader lines: cheap enough for a phone.
import * as THREE from 'three';
import { rng } from './facet.js';
import { MIRROR_LAYER, FLOOR } from './floor.js';

const NOISE = /* glsl */`
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }`;

/** Rays + glows. A ray is a quad that turns about its own axis to face the camera (a light shaft seen from the side); a glow faces the camera outright. */
export class Rays {
  static VEIL = { value: 1.6 };      // how much a halo hides of what is behind it
  constructor(max = 96) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new Float32Array(max * 3); this.b = new Float32Array(max * 4); this.c = new Float32Array(max * 4); this.d = new Float32Array(max * 2); this.n = 0; this.max = max;
    g.setAttribute('iA', new THREE.InstancedBufferAttribute(this.a, 3)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(this.b, 4));
    g.setAttribute('iC', new THREE.InstancedBufferAttribute(this.c, 4)); g.setAttribute('iD', new THREE.InstancedBufferAttribute(this.d, 2));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, gain: { value: 1 }, uVeil: Rays.VEIL },
      vertexShader: /* glsl */`
        attribute vec3 iA; attribute vec4 iB; attribute vec4 iC; attribute vec2 iD;
        varying vec2 vUv; varying vec3 vCol; varying vec2 vK;
        void main(){
          vUv = position.xy; vCol = iC.rgb; vK = iD; vec3 p;
          { float t = clamp(dot(cameraPosition - iA, iB.xyz) / max(dot(iB.xyz, iB.xyz), 1e-3), 0.0, 1.0), w = max(iB.w, 1.0) * (iD.y > 0.5 ? 0.5 : 1.0); if (iD.y < 0.5) w = mix(iB.w, iC.a, t); float cn = step(0.1, iD.y) * step(iD.y, 0.5); vCol *= 0.12 + 0.88 * smoothstep(mix(0.3, 0.7, cn), mix(1.25, 2.6, cn), length(cameraPosition - iA - (iD.y > 0.5 ? vec3(0.0) : iB.xyz * t)) / w); }      // (the lens inside a shaft sees the room, not a white-out)
          if (iD.y > 0.5) { vec4 mv = viewMatrix * vec4(iA, 1.0); mv.xy += (position.xy - 0.5) * iB.w; gl_Position = projectionMatrix * mv; return; }
          vec3 c = iA + iB.xyz * position.y, side = normalize(cross(iB.xyz, cameraPosition - c));
          p = c + side * (position.x - 0.5) * mix(iB.w, iC.a, position.y);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */`
        uniform float time, gain, uVeil; varying vec2 vUv; varying vec3 vCol; varying vec2 vK;
        ${NOISE}
        void main(){
          float a, veil = 0.0;
          if (vK.y > 0.5) { float r = length(vUv - 0.5) * 2.0; a = pow(max(0.0, 1.0 - r), 2.6); veil = min(0.85, a * uVeil * gain * max(vCol.r, max(vCol.g, vCol.b))); }      // (a halo also takes the night's blue away behind it: amber, not lavender)
          else {
            float e = sin(vUv.x * 3.14159), cone = step(0.1, vK.y); e = mix(e * e, smoothstep(0.0, 0.34, e), cone);                                       // soft edges (a lamp's cone: clearer ones)
            float streak = 0.3 + 0.7 * vn(vec2(vUv.x * 7.0 + vK.x * 31.0, vK.x * 9.0 + time * 0.07));      // dusty bands that drift
            float breathe = 0.7 + 0.3 * vn(vec2(vUv.y * 2.5 - time * 0.11 + vK.x * 5.0, vUv.x * 2.0 + time * 0.05));
            a = e * mix(streak, 0.55 + 0.45 * streak, cone) * breathe * pow(1.0 - vUv.y, mix(1.15, 1.9, cone)) * smoothstep(0.0, vK.y < -0.5 ? 0.3 : 0.05, vUv.y);
          }
          gl_FragColor = vec4(vCol * a * gain, veil);
        }`,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, depthWrite: false, transparent: true, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 30; this.geo = g;
  }
  _put(a, dir, w0, w1, col, k, kind) {
    const i = this.n++; if (i >= this.max) { this.n = this.max; return; }
    this.a.set(a, i * 3); this.b.set([dir[0], dir[1], dir[2], w0], i * 4); this.c.set([col[0] * k, col[1] * k, col[2] * k, w1], i * 4); this.d.set([(i * 0.618) % 1, kind], i * 2);
    this.geo.instanceCount = this.n;
  }
  /** from: start point, dir: direction * length, w0 / w1: width at the start / end, col: linear rgb, k: strength */
  ray(from, dir, w0, w1, col, k = 1, slowStart = false) { this._put(from, dir, w0, w1, col, k, slowStart ? -1 : 0); }
  /** the cone of light under a hanging lamp: as wide as its shade at the top, then opening; brightest close to the lamp (art/targets/p4) */
  cone(from, dir, w0, w1, col, k = 1) { this._put(from, dir, w0, w1, col, k, 0.25); }
  glow(p, size, col, k = 1) { this._put(p, [0, 0, 0], size, size, col, k, 1); }
}

/** FIRE as a painter does it: tongues with a pale core, golden flesh and an orange-red edge, their outline made of short straight strokes. Upright cards that turn to the lens (one draw call).
 *  list = [{ x, y, z (its foot), s, h (a single tongue: about s wide, s * h high) or w, H (half width and height of a whole fire) and n (its tongues, 1..8), fix: [x, z] = the card stays along this direction }] */
if (typeof window !== 'undefined') window.__VEIL = Rays.VEIL;
export class Flames {
  constructor(list) {
    const g = new THREE.InstancedBufferGeometry(), N = list.length, P = new Float32Array(N * 4), S = new Float32Array(N * 4), F = new Float32Array(N * 2);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    list.forEach((f, i) => { const n = f.n ?? 1; P.set([f.x, f.y, f.z, f.x * 0.37 + f.z * 0.71 + f.y * 0.13 + i * 0.618], i * 4); S.set([f.w ?? f.s * 0.5, f.H ?? f.s * (f.h || 1.6) * 1.2, n, f.out ?? 0], i * 4); F.set(f.fix || [0, 0], i * 2); });
    g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iS', new THREE.InstancedBufferAttribute(S, 4)); g.setAttribute('iF', new THREE.InstancedBufferAttribute(F, 2)); g.instanceCount = N;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, uE: { value: new THREE.Color(1.25, 0.17, 0.01) }, uM: { value: new THREE.Color(1.9, 0.5, 0.03) }, uI: { value: new THREE.Color(2.5, 1.12, 0.1) }, uC: { value: new THREE.Color(3.2, 2.5, 0.85) } },
      vertexShader: /* glsl */`
        attribute vec4 iP; attribute vec4 iS; attribute vec2 iF; varying vec2 vUv; varying vec4 vK;
        void main(){
          vec2 to = cameraPosition.xz - iP.xz; to /= max(length(to), 1e-3); vec2 sd = dot(iF, iF) > 0.01 ? iF : vec2(to.y, -to.x);
          vec3 p = iP.xyz + vec3(sd.x, 0.0, sd.y) * position.x * iS.x + vec3(0.0, position.y * iS.y, 0.0) + vec3(to.x, 0.0, to.y) * iS.w;
          vUv = position.xy; vK = vec4(fract(iP.w), iS.z, iS.x / iS.y, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */`
        uniform float time; uniform vec3 uE, uM, uI, uC; varying vec2 vUv; varying vec4 vK;
        float h(float n){ return fract(sin(n) * 43758.5453); }
        float ln(float x, float s){ float i = floor(x); return mix(h(i * 1.37 + s), h((i + 1.0) * 1.37 + s), x - i); }             // straight strokes between random points
        void main(){
          vec2 p = vec2(vUv.x * vK.z, vUv.y); float q = -1.0, vv = 1.0, many = step(1.5, vK.y);
          for (int i = 0; i < 8; i++) {
            float fi = float(i); if (fi >= vK.y) break; float sd = vK.x * 91.7 + fi * 17.31, px = 0.0, hi = 0.96, w = vK.z * 0.62;
            if (many > 0.5) { float u = (fi + 0.5 + (h(sd) - 0.5) * 0.9) / vK.y * 2.0 - 1.0; px = u * 0.74 * vK.z; hi = (0.34 + 0.66 * h(sd + 1.7)) * (1.0 - 0.5 * u * u); w = vK.z * (0.7 + 0.5 * h(sd + 2.9)) / max(1.0, vK.y * 0.42); }
            float beat = ln(time * (2.2 + 1.4 * h(sd + 4.1)) + sd, sd); hi *= mix(0.86 + 0.14 * beat, 0.6 + 0.44 * beat, many);               // it leaps and sinks
            float v = p.y / hi; if (v > 1.0) continue; float up = p.y * mix(3.0, 2.6 / hi * 0.5 + 1.6, many);
            float bend = sin(up * 2.1 - time * 5.2 + sd) * 0.13 * v * hi + (ln(up * 1.1 - time * 1.9, sd + 3.0) - 0.5) * 0.3 * v * hi;
            float x = p.x - px - bend, side = x < 0.0 ? 11.0 : 23.0;                                                                       // (its two sides are never alike)
            float ww = w * (0.62 + 0.62 * ln(up * 1.35 - time * 2.7, sd + side)) * pow(1.0 - v, 0.86) * mix(smoothstep(-0.2, 0.24, v), 1.0, many);
            float d = 1.0 - abs(x) / max(ww, 1e-4); if (d > q) { q = d; vv = v; }
          }
          float a = smoothstep(0.0, max(fwidth(q) * 1.3, 0.03), q); if (a < 0.01) discard;
          float k = q - 0.62 * vv + 0.16 * (ln(p.y * 7.0 - time * 4.0 + p.x * 3.0, vK.x * 7.0) - 0.5), e = 0.045;
          vec3 c = mix(uE, uM, smoothstep(-0.18 - e, -0.18 + e, k)); c = mix(c, uI, smoothstep(0.12 - e, 0.12 + e, k)); c = mix(c, uC, smoothstep(0.5 - e, 0.5 + e, k));
          vec2 f = floor(vec2(p.x * 9.0 + p.y * 3.0, p.x * 4.0 - p.y * 6.0 + time * 1.8)); c *= 0.86 + 0.28 * h(dot(f, vec2(12.7, 31.1)) + vK.x);               // a tone per stroke
          gl_FragColor = vec4(c, a * 0.97);
        }`,
      blending: THREE.NormalBlending, depthWrite: false, side: THREE.DoubleSide, transparent: true,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; this.mesh.name = 'flames';
  }
}

/** the inside of an oven behind its fire: rings of brick lit by it, golden where it burns, deep red at the rim. P(u, v) = a point of the back wall (u across, v up from the sill), hw the mouth's half width, va the height where its arch begins, f = [u, v] the heart of the fire */
export function emberWall(P, hw, va, f, seed = 3) {
  const rd = rng(seed), V = [], C = [], R = [0.0, 0.3, 0.52, 0.72, 0.88, 1.02], N = 11, at = (r, k) => { const t = k / N * Math.PI, c = Math.cos(t), s = Math.sin(t), base = va * 0.0; return [c * r * hw, base + s * r * hw + va * Math.min(1, s * 2.4) * r]; };
  const tone = (u, v) => { const d = Math.min(1, Math.hypot((u - f[0]) * 0.9, (v - f[1]) * 0.8) / (hw * 1.25)), m = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t), hot = [2.3, 1.0, 0.13], mid = [1.35, 0.32, 0.03], far = [0.42, 0.06, 0.012]; return d < 0.45 ? m(hot, mid, d / 0.45) : m(mid, far, (d - 0.45) / 0.55); };
  const tri = (a, b, c) => { const u = (a[0] + b[0] + c[0]) / 3, v = (a[1] + b[1] + c[1]) / 3, k = 0.68 + 0.62 * rd(), t = tone(u, v).map((x) => x * k); for (const q of [a, b, c]) { V.push(...P(q[0], q[1])); C.push(...t); } };
  const pts = R.map((r, i) => Array.from({ length: N + 1 }, (_, k) => { const p = at(r, k + (k > 0 && k < N ? (rd() - 0.5) * 0.5 : 0)); return p; }));
  for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < N; k++) { const a = pts[i][k], b = pts[i][k + 1], c = pts[i + 1][k + 1], d = pts[i + 1][k]; if (rd() < 0.5) { tri(a, b, c); tri(a, c, d); } else { tri(a, b, d); tri(b, c, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide })); m.name = 'emberWall'; return m;
}

/** STEAM over what cooks: one upright card a pot, on it a plume that climbs, curls and thins out; warm where it leaves the pot, violet above.
 *  list = [{ x, y, z (where it leaves the pot), w (half width at the top), H (height), k (how dense), c (its light, linear rgb) }] */
export class Steam {
  constructor(list) {
    const g = new THREE.InstancedBufferGeometry(), N = list.length, P = new Float32Array(N * 4), S = new Float32Array(N * 4), C = new Float32Array(N * 3);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    list.forEach((f, i) => { P.set([f.x, f.y, f.z, (f.x * 0.37 + f.z * 0.71 + i * 0.618) % 1], i * 4); S.set([f.w ?? 3, f.H ?? 9, f.k ?? 0.6, f.mouth ?? 0.45], i * 4); C.set(f.c || [0.86, 0.56, 0.44], i * 3); });
    g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iS', new THREE.InstancedBufferAttribute(S, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(C, 3)); g.instanceCount = N;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, uTop: { value: new THREE.Color(0.40, 0.29, 0.42) } },
      vertexShader: /* glsl */`
        attribute vec4 iP; attribute vec4 iS; attribute vec3 iC; varying vec2 vUv; varying vec4 vK; varying vec3 vC; varying float vW;
        void main(){
          vec3 to = cameraPosition - iP.xyz; float d = length(to.xz); vec2 sd = vec2(to.z, -to.x) / max(d, 1e-3);
          vec3 p = iP.xyz + vec3(sd.x, 0.0, sd.y) * position.x * iS.x + vec3(0.0, position.y * iS.y, 0.0);
          vUv = position.xy; vK = vec4(fract(iP.w) * 31.0, iS.z * smoothstep(3.5, 11.0, length(cameraPosition - p)), iS.w, iS.y / iS.x); vW = sqrt(iS.x / 3.4); vC = iC; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */`
        uniform float time; uniform vec3 uTop; varying vec2 vUv; varying vec4 vK; varying vec3 vC; varying float vW;
        ${NOISE}
        float fb(vec2 p){ return vn(p) * 0.55 + vn(p * 2.1 + 3.7) * 0.29 + vn(p * 4.3 + 9.1) * 0.16; }
        void main(){      // (vW: a wide plume has more billows in it, not bigger ones)
          float y = vUv.y, t = time, w = mix(vK.z, 0.92, pow(y, 0.7)) * (1.0 + 0.22 * (vn(vec2(y * 5.0 * vW - t * 0.7, vK.x + sign(vUv.x) * 3.0)) - 0.5)), sway = (vn(vec2(y * 2.3 - t * 0.32, vK.x)) - 0.5) * 0.75 * y;
          float x = (vUv.x - sway) / w, ed = 1.0 - x * x; if (ed <= 0.0) discard;
          vec2 q = vec2(vUv.x * 1.25 + vK.x, (y - t * 0.15 / vW) * vK.w * 0.62) * vW; vec2 b = vec2(vn(q * 1.2 + 5.2), vn(q * 1.2 + 17.9)) - 0.5; q += b * 1.7; b = vec2(vn(q * 2.4 + 1.2), vn(q * 2.4 + 8.8)) - 0.5; q += b * 0.75;      // the air turns, and the plume folds over itself
          vec2 st = vec2(1.5, mix(0.95, 1.25, clamp(vW - 1.0, 0.0, 1.0))); float f = fb(q * st), f2 = fb(q * st + vec2(-0.16, 0.2));
          float th = mix(0.16, 0.44, pow(y, 0.5)), a = smoothstep(th, th + 0.42, f) * smoothstep(0.0, 0.8, ed) * smoothstep(0.0, 0.05, y) * pow(1.0 - y, 1.05) * vK.y;
          vec3 c = mix(vC, uTop, smoothstep(0.05, 0.8, y)) * (0.74 + 0.5 * smoothstep(0.3, 0.75, f) + clamp((f - f2) * 3.4, -0.35, 0.6));      // (its folds catch the light on one side)
          a = min(a * 1.35, 0.86); gl_FragColor = vec4(c, a);
        }`,
      blending: THREE.NormalBlending, depthWrite: false, side: THREE.DoubleSide, transparent: true,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 26; this.mesh.name = 'steam';
  }
}

/** Soapy water let go on a floor: a clear film (the tiles show through it, a little darker), rings running out in it, the room and its lamps broken up by the rings,
 *  rafts of bubbles towards its ragged edge. A disc of radius 1 about its own middle: scale it; userData.t: seconds since it hit the floor. */
export function waterFilm() {
  const n = 44, rag = (i) => 1 + 0.09 * Math.sin(i * 1.6) + 0.06 * Math.sin(i * 3.0 + 1) + 0.03 * Math.sin(i * 7.3), P = [0, 0, 0], U = [0, 0], I = [];
  [0.55, 0.86, 1].forEach((r) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, k = r * (1 + (rag(i) - 1) * r * r); P.push(Math.cos(a) * k, 0, Math.sin(a) * k); U.push(r, 0); } });
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(0, 1 + j, 1 + i); for (let q = 0; q < 2; q++) { const a = 1 + q * n + i, b = 1 + q * n + j; I.push(a, b, a + n, b, b + n, a + n); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uMir: FLOOR.uMir, uMirOn: FLOOR.uMirOn, uMirLod: FLOOR.uMirLod, uMirVP: FLOOR.uMirVP, uT: { value: 0 } },
    vertexShader: /* glsl */`varying vec3 vW; varying vec3 vC; varying float vR; void main(){ vR = uv.x; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vC = modelMatrix[3].xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`uniform sampler2D uMir; uniform float uMirOn; uniform float uMirLod; uniform float uT; uniform mat4 uMirVP; varying vec3 vW; varying vec3 vC; varying float vR; ${NOISE}
void main(){
  vec2 p = vW.xz - vC.xz; float r = length(p); vec2 d = p / max(r, 1e-3); float an = atan(p.y, p.x), wob = 0.5 * sin(an * 5.0) + 0.3 * sin(an * 9.0 + 2.0), calm = exp(-uT * 0.5);
  float a1 = (r + wob * 0.3) * 2.1 - uT * 9.0, a2 = (r - wob * 0.25) * 3.9 - uT * 12.0;          // the rings, and small slow waves across them
  vec2 g = d * (cos(a1) * 0.7 + cos(a2) * 0.45) * (0.2 + 0.8 * calm) + vec2(cos(vW.x * 1.9 + uT * 2.3 + vW.z * 0.7), cos(vW.z * 2.2 - uT * 1.9 + vW.x * 0.9)) * 0.24;
  vec3 V = normalize(cameraPosition - vW), N = normalize(vec3(-g.x * 0.17, 1.0, -g.y * 0.17)); float F = 0.06 + 0.94 * pow(1.0 - clamp(dot(V, N), 0.0, 1.0), 2.6);
  vec2 q = (viewMatrix * vec4(g.x, 0.0, g.y, 0.0)).xy, uv = (uMirVP * vec4(vW, 1.0)).xy / (uMirVP * vec4(vW, 1.0)).w * 0.5 + 0.5; uv.x = 1.0 - uv.x; uv += vec2(-q.x, q.y) * 0.03;
  vec4 m = uMirOn > 0.5 ? textureLod(uMir, uv, uMirLod + 1.0) : vec4(0.2, 0.17, 0.24, 0.0);
  vec3 a = (m.rgb * 2.0 + vec3(1.0, 0.62, 0.3) * m.a * 1.6 + vec3(0.10, 0.085, 0.13)) * F; a = a / (1.0 + max(a.r, a.b) * 0.8);
  float crest = smoothstep(0.75, 1.15, (cos(a1 + 1.4) * 0.7 + cos(a2 + 1.2) * 0.45) * (0.35 + 0.65 * calm)); a += vec3(0.30, 0.24, 0.30) * crest * (0.25 + F);
  float s = vn(vW.xz * 1.5 - d * uT * 0.4) * 0.62 + vn(vW.xz * 4.3) * 0.38, e = smoothstep(0.5, 1.0, vR), scum = smoothstep(0.66 - 0.36 * e, 0.8 - 0.26 * e, s) * (0.3 + 0.7 * e);          // the soap: rafts of bubbles
  vec2 bq = vW.xz * 2.3 + 1.3 * vec2(vn(vW.xz * 1.1), vn(vW.zx * 1.1 + 7.0)), bi = floor(bq), bc = fract(bq) - 0.5 - 0.5 * (vec2(h21(bi), h21(bi + 3.7)) - 0.5); float br = 0.16 + 0.26 * h21(bi + 9.1), bub = smoothstep(br, br * 0.72, length(bc)) * (0.35 + 0.65 * smoothstep(-0.1, 0.5, bc.x + bc.y + br));
  vec3 foam = mix(vec3(0.56, 0.49, 0.58), vec3(0.26, 0.19, 0.25), bub * 0.8);
  float edge = 1.0 - smoothstep(0.9, 1.0, vR), al = mix(0.34 + 0.3 * F, 0.8, scum) * edge; gl_FragColor = vec4(mix(a, foam, scum * 0.85) * edge, al);
}`,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  const o = new THREE.Mesh(g, mat); o.renderOrder = 6; o.name = 'water'; o.time = mat.uniforms.uT; return o;
}

/** soft dark discs on the floor under characters and props (contact shadows that cost one draw call) */
export class Blobs {
  constructor(list) {          // [{x, y, z, rx, rz, k}]
    const g = new THREE.CircleGeometry(1, 12); g.rotateX(-Math.PI / 2);
    const mat = new THREE.ShaderMaterial({
      vertexShader: /* glsl */`varying vec2 vP; varying float vK; void main(){ vP = position.xz; vK = instanceColor.r; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */`varying vec2 vP; varying float vK; void main(){ float a = pow(max(0.0, 1.0 - length(vP)), 1.6) * vK; gl_FragColor = vec4(0.02, 0.0085, 0.009, a); }`,          // (a warm dark: a blue one glows in the picture)
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    this.mesh = new THREE.InstancedMesh(g, mat, list.length);
    list.forEach((b, i) => { m4.compose(p.set(b.x, b.y + 0.12, b.z), q.identity(), s.set(b.rx, 1, b.rz)); this.mesh.setMatrixAt(i, m4); this.mesh.setColorAt(i, c.setRGB(b.k ?? 0.8, 0, 0)); });
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
}

/** the view through the window, painted once on a canvas in the same faceted manner: sky, moon or sunset, a hill town with lit windows.
 *  It hangs close behind the window, so the hero camera sees its middle half: moon / town are composed for that. */
export function backdropTex(M) {
  const W = 768, H = 800, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), rd = rng(M.night ? 5 : 9), N = M.night, Q = M.hour === 'blue', sel = (n, q, d) => (N ? n : Q ? q : d);
  const sky = x.createLinearGradient(0, 0, 0, H);
  if (N) { sky.addColorStop(0, '#04092c'); sky.addColorStop(0.3, '#0a1c66'); sky.addColorStop(0.6, '#173a9c'); sky.addColorStop(1, '#0c1a52'); }
  else if (Q) { sky.addColorStop(0, '#0b1244'); sky.addColorStop(0.24, '#1c2c80'); sky.addColorStop(0.42, '#4048a4'); sky.addColorStop(0.55, '#7c62b0'); sky.addColorStop(0.66, '#c07c9c'); sky.addColorStop(1, '#6a5090'); }
  else { sky.addColorStop(0, '#3c4ea6'); sky.addColorStop(0.2, '#7468bc'); sky.addColorStop(0.38, '#c080bc'); sky.addColorStop(0.52, '#f09a9c'); sky.addColorStop(0.66, '#ffc08a'); sky.addColorStop(1, '#e88a70'); }
  x.fillStyle = sky; x.fillRect(0, 0, W, H);
  const poly = (pts, fill) => { x.fillStyle = fill; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); };
  for (let i = 0; i < 60; i++) { const px = rd() * W, py = rd() * H * 0.6, s = 50 + rd() * 130; poly([[px, py], [px + s, py + (rd() - 0.5) * s], [px + (rd() - 0.5) * s, py + s * 0.6]], N ? `rgba(${30 + rd() * 40},${60 + rd() * 60},255,0.06)` : Q ? `rgba(${110 + rd() * 60},${110 + rd() * 60},255,0.06)` : `rgba(255,${150 + rd() * 60},${190 + rd() * 60},0.07)`); }       // faceted sky: big translucent shards
  if (Q) for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(220,230,255,${0.15 + rd() * 0.5})`; x.fillRect(rd() * W, rd() * H * 0.34, 1.6, 1.6); }
  if (N) {
    for (let i = 0; i < 300; i++) { const s = rd() < 0.12 ? 2.4 : 1.3; x.fillStyle = `rgba(${200 + rd() * 55},${220 + rd() * 35},255,${0.3 + rd() * 0.7})`; x.fillRect(rd() * W, rd() * H * 0.55, s, s); }
    const mx = W * 0.4, my = H * 0.3, g = x.createRadialGradient(mx, my, 20, mx, my, 250); g.addColorStop(0, 'rgba(170,205,255,0.95)'); g.addColorStop(0.22, 'rgba(90,140,255,0.45)'); g.addColorStop(0.55, 'rgba(50,90,230,0.12)'); g.addColorStop(1, 'rgba(40,80,220,0)');
    x.fillStyle = g; x.fillRect(mx - 260, my - 260, 520, 520);
    for (let i = 0; i < 12; i++) { const a0 = i / 12 * 6.283, a1 = (i + 1) / 12 * 6.283, r = 58; poly([[mx, my], [mx + Math.cos(a0) * r, my + Math.sin(a0) * r], [mx + Math.cos(a1) * r, my + Math.sin(a1) * r]], `rgb(${214 + rd() * 36},${230 + rd() * 25},255)`); }
    for (const [dx, dy, r] of [[-18, -13, 12], [16, 9, 15], [-6, 24, 9], [24, -21, 8], [-27, 15, 7]]) { x.fillStyle = 'rgba(150,180,236,0.5)'; x.beginPath(); x.arc(mx + dx, my + dy, r, 0, 6.3); x.fill(); }
  } else {
    const sx = W * 0.3, sy = H * 0.52, g = x.createRadialGradient(sx, sy, 10, sx, sy, 380); g.addColorStop(0, 'rgba(255,214,170,0.6)'); g.addColorStop(0.3, 'rgba(255,170,140,0.25)'); g.addColorStop(1, 'rgba(255,140,140,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { const px = rd() * W, py = H * (0.12 + rd() * 0.28), s = 40 + rd() * 70; poly([[px, py], [px + s * 1.6, py - s * 0.12], [px + s * 2.2, py + s * 0.2], [px + s * 0.5, py + s * 0.3]], `rgba(255,${180 + rd() * 40},${180 + rd() * 50},0.55)`); }
  }
  const ridge = (y0, amp, col, seed) => { const pts = [[0, H]]; for (let i = 0; i <= 16; i++) pts.push([i / 16 * W, H * y0 - amp * (Math.sin(i * 0.7 + seed) * 0.5 + 0.5) - amp * 0.4 * Math.sin(i * 2.1 + seed * 3)]); pts.push([W, H]); poly(pts, col); };
  ridge(0.56, 50, sel('#12206a', '#3c3c8a', '#7c68ac'), 1); ridge(0.62, 60, sel('#0e1a54', '#2a2c70', '#5f5296'), 4);
  // the hill town: rows of little faceted houses climbing a slope (higher on the right), windows lit
  const hill = (u) => H * (0.68 - 0.3 * Math.pow(u, 1.25) - 0.03 * Math.sin(u * 9));
  { const pts = [[0, H]]; for (let i = 0; i <= 20; i++) pts.push([i / 20 * W, hill(i / 20) + 12]); pts.push([W, H]); poly(pts, sel('#0a1038', '#161a48', '#3a4060')); }
  const WALLS = N ? ['#232862', '#2e3474', '#1d2254', '#383672', '#2a2f68', '#40336c'] : Q ? ['#4a4688', '#3c3c7c', '#5a4e90', '#34386f', '#665490', '#443e82'] : ['#a87ca0', '#8d6c9c', '#c0909c', '#7a6296', '#d49a94', '#9a74a4', '#b48aa8'];
  const ROOFS = N ? ['#34264f', '#432b58', '#272148'] : Q ? ['#4c305e', '#3c2852', '#5a3860'] : ['#8a4a62', '#74405e', '#a05a68'];
  const house = (px, base, w, h) => {
    const sk = (rd() - 0.5) * 3;
    poly([[px, base], [px + w, base], [px + w + sk, base - h], [px + sk, base - h]], WALLS[(rd() * WALLS.length) | 0]);
    poly([[px, base], [px + w * 0.42, base], [px + w * 0.42 + sk, base - h], [px + sk, base - h]], N ? 'rgba(8,10,44,0.5)' : 'rgba(70,50,110,0.5)');      // the shaded side: every house has two facets
    poly([[px - 2 + sk, base - h], [px + w + 2 + sk, base - h], [px + w * 0.5 + sk, base - h - 5 - rd() * 6]], ROOFS[(rd() * ROOFS.length) | 0]);
    const nw = 1 + ((rd() * (h > 40 ? 5 : 3)) | 0);
    for (let k = 0; k < nw; k++) if (rd() < (N || Q ? 0.85 : 0.6)) {
      const wx = px + 2.5 + rd() * (w - 7), wy = base - 6 - rd() * (h - 12), col = N ? ['#ffd070', '#ffb040', '#ffe6a0', '#ff9a3a'][(rd() * 4) | 0] : ['#ffd080', '#ffb850', '#ffe8a8'][(rd() * 3) | 0];
      if (N || Q) { x.fillStyle = 'rgba(255,150,50,0.2)'; x.fillRect(wx - 2.5, wy - 2.5, 8, 9.5); }
      x.fillStyle = col; x.fillRect(wx, wy, 3 + rd() * 1.2, 4 + rd() * 1.8);
    }
  };
  for (let row = 0; row < 16; row++) for (let i = 0; i < 44; i++) {
    const u = (i + rd()) / 44, base = hill(u) + 8 + row * 22 - 8 * rd(); if (base > H + 30) continue;
    house(u * W, base, 13 + rd() * 15, 16 + rd() * 24);
  }
  for (const [u, h, w] of [[0.62, 96, 17], [0.48, 64, 20], [0.78, 80, 15]]) { const base = hill(u) + 14; house(u * W, base, w, h); poly([[u * W - 2, base - h], [u * W + w + 2, base - h], [u * W + w / 2, base - h - 20]], ROOFS[0]); }      // bell towers
  if (!N) for (let i = 0; i < 26; i++) { const u = rd(), b = hill(u) + 16 + rd() * 190, s = 9 + rd() * 11; poly([[u * W - s * 0.3, b], [u * W + s * 0.3, b], [u * W, b - s * 3]], (Q ? ['#121c3c', '#0f1834', '#182444'] : ['#2c3c56', '#26324c', '#36465a'])[i % 3]); }       // cypresses
  if (N) { const g = x.createLinearGradient(0, H * 0.5, 0, H); g.addColorStop(0, 'rgba(255,160,80,0)'); g.addColorStop(1, 'rgba(255,150,70,0.14)'); x.fillStyle = g; x.fillRect(0, H * 0.5, W, H * 0.5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export function backdrop(M, WIN) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(64, 66.7), new THREE.MeshBasicMaterial({ map: backdropTex(M), fog: false, toneMapped: false }));
  m.material.color.setScalar(M.skyGain); m.position.set(WIN.uc - 3, 42, WIN.z - 11);
  return m;
}
/** the town on the hill (tools/kit/town.py: modelled and rendered in Blender), at sunset and at night */
const TOWN = {};
/** 'hill': the night town alone, cut out (for the sky over the roofs) */
export const townImage = (n) => TOWN[n]?.image || null;
export const townTexture = (n) => TOWN[n] || null;
export async function loadTown(url) { await Promise.all(['gold', 'night', 'art', 'hill'].map(async (n) => { try { const t = await new THREE.TextureLoader().loadAsync(url.replace('*', n)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.MirroredRepeatWrapping; t.anisotropy = 4; TOWN[n] = t; } catch { /* the canvas painting stands in */ } })); }
/** what the floors' mirror sees of every flame and lamp: a bright upright card (nobody else sees it). A flame itself is a thread two pixels wide in the small mirror; in the pictures every candle draws a long
 *  yellow streak on the glazed floor. list = [{ x, y, z, w, h, c }] (y: the foot of the light) */
export function lampCards(list) {
  const P = [], C = [], I = []; let n = 0; for (const q of list) { const w = (q.w ?? 0.9) / 2, h = q.h ?? 2.6, c = q.c || [9, 4.3, 1.15]; for (const [dx, dz] of [[w, 0], [0, w]]) { P.push(q.x - dx, q.y, q.z - dz, q.x + dx, q.y, q.z + dz, q.x + dx, q.y + h, q.z + dz, q.x - dx, q.y + h, q.z - dz); for (let i = 0; i < 4; i++) C.push(...c); I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide })); m.layers.set(MIRROR_LAYER); m.name = 'lampCards'; m.userData.mirrorOnly = true; return m;
}
/** THE GOLD IN THE FLOOR. In the pictures (art/targets/p1, p2) every candle, near and far, draws its own thin column of golden dashes on the glazed tiles, right to the far end of the hall. That is not left to chance: the
 *  lights are written into the fourth channel of the mirror (nobody else uses it), and the tiles' shader draws the columns from it (src/look/floor.js: uL1..uL3). list = [{ x, y, z, k, w, lo }]: a flame at y; k: how strong; w: how wide; lo: how far down its
 *  strip reaches (default 2: a dull floor draws a light out towards its foot). past: what is nearer than this part of the way hides a light from the floor, a table's edge beyond it does not */
export const GOLD = { size: { value: new THREE.Vector4(0.9, 0.003, 2.0, 0.5) } };          // half a strip's width, what it grows by with the distance; how far it reaches over the flame (in widths); how strong it is at its foot
if (typeof window !== 'undefined') window.__GOLD = GOLD;
const ALPHA = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor };
export function goldCards(list, past = 0.42) {
  const P = [], O = [], K = [], I = []; let n = 0; for (const q of list) { const lo = Math.min(q.y - 1, q.lo ?? 2); O.push(-1, 0, 1, 0, 1, 1, -1, 1); for (let i = 0; i < 4; i++) { P.push(q.x, i < 2 ? lo : q.y, q.z); K.push(q.k ?? 1, q.w ?? 1); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aOff', new THREE.Float32BufferAttribute(O, 2)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...ALPHA, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide, uniforms: { uPast: { value: past }, uSize: GOLD.size },
    vertexShader: 'attribute vec2 aOff; attribute vec2 aK; uniform float uPast; uniform vec4 uSize; varying vec2 vO; varying float vK; void main(){ vO = aOff; vK = aK.x; vec4 v = modelViewMatrix * vec4(position, 1.0); float w = (uSize.x - v.z * uSize.y) * aK.y; v.x += aOff.x * w; v.y += (modelViewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).y * aOff.y * w * uSize.z; gl_Position = projectionMatrix * v; vec4 q = projectionMatrix * vec4(v.xyz * uPast, 1.0); gl_Position.z = q.z / q.w * gl_Position.w; }',
    fragmentShader: 'varying vec2 vO; varying float vK; uniform vec4 uSize; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, vK * (1.0 - vO.x * vO.x) * mix(uSize.w, 1.0, vO.y * vO.y) * smoothstep(0.0, 0.12, vO.y) * smoothstep(1.0, 0.9, vO.y)); }' }));
  m.layers.set(MIRROR_LAYER); m.name = 'goldCards'; m.userData.mirrorOnly = true; m.renderOrder = 1001;
  // (before them, the channel is wiped: whatever is solid has written a one into it)
  const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const wipe = new THREE.Mesh(w, new THREE.ShaderMaterial({ ...ALPHA, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.ZeroFactor, depthTest: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'void main(){ gl_FragColor = vec4(0.0); }' }));
  wipe.frustumCulled = false; wipe.layers.set(MIRROR_LAYER); wipe.name = 'goldWipe'; wipe.userData.mirrorOnly = true; wipe.renderOrder = 1000; wipe.onBeforeRender = () => { FLOOR.uGold.value = 1; }; m.add(wipe);
  return m;
}
/** the paintings on the walls (tools/kit/art.py), as one mesh: list = [{ p: four corners from the bottom left, k: which of the three }]; light: how brightly they hang */
export function paintings(list, light = [0.62, 0.5, 0.42]) {
  const P = [], U = [], I = []; list.forEach((q, i) => { for (const c of q.p) P.push(...c); U.push(q.k / 3 + 0.004, 0, (q.k + 1) / 3 - 0.004, 0, (q.k + 1) / 3 - 0.004, 1, q.k / 3 + 0.004, 1); I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: TOWN.art || null, side: THREE.DoubleSide })); m.material.color.setRGB(...(TOWN.art ? light : [0.12, 0.08, 0.06])); m.name = 'paintings'; return m;
}
/** the same view behind several walls of windows, as ONE mesh: list = [{ a: [x, y, z] bottom left, b: [x, y, z] bottom right, h, lo, at }]: the town keeps its proportions, its foot is at height `lo` and its picture `th` high (default h);
 *  above it the sky goes on, a long wall repeats it mirrored; at = where along the picture the wall begins */
export function backdrops(M, list, which = M.night ? 'night' : 'gold') {
  const t = TOWN[which] || backdropTex(M); const asp = TOWN[which] ? 16 / 7 : 0.96; if (!TOWN[which]) { t.wrapS = THREE.MirroredRepeatWrapping; t.needsUpdate = true; }
  const P = [], U = [], I = [];
  list.forEach((q, i) => {
    const { a, b, h, th = h, lo = a[1], at = 0 } = q, w = Math.hypot(b[0] - a[0], b[2] - a[2]), rep = w / (th * asp), v0 = (a[1] - lo) / th, v1 = (a[1] + h - lo) / th;
    P.push(a[0], a[1], a[2], b[0], b[1], b[2], b[0], b[1] + h, b[2], a[0], a[1] + h, a[2]); U.push(at, v0, at + rep, v0, at + rep, v1, at, v1); I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, fog: false, toneMapped: false, side: THREE.DoubleSide }));
  m.material.color.setScalar(M.skyGain); m.name = 'backdrop'; return m;
}
