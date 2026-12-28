// One draw call for every spark, puff of steam, crumb and flour cloud in the game.
import * as THREE from 'three';
import { particleAtlas } from './textures.js';
import { LF, GLSL_DEC } from './lightfield.js';

const VERT = /* glsl */`
precision highp float; precision highp sampler3D;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform sampler3D uLfA; uniform vec3 uLfLo; uniform vec3 uLfInv; uniform vec3 uLfN; uniform float uLfGain; ${GLSL_DEC}
in vec3 position; in vec2 uv;
in vec3 iPos; in vec4 iSRT; in vec4 iCol;
out vec2 vUv; out vec4 vCol; out vec3 vTo;
void main(){
  vec4 mv = viewMatrix * vec4(iPos, 1.0);
  float s = sin(iSRT.y), c = cos(iSRT.y);
  vec2 p = position.xy * vec2(1.0 + iSRT.w, 1.0);
  p = vec2(p.x * c - p.y * s, p.x * s + p.y * c) * iSRT.x;
  if (abs(iSRT.z - 3.0) < 0.5) mv = viewMatrix * vec4(iPos + vec3(p.x, 0.0, p.y), 1.0); else mv.xy += p;      // (a ring of dust lies on the floor it rolls over)
  gl_Position = projectionMatrix * mv;
  float ti = iSRT.z;
  vec2 cell = vec2(mod(ti, 4.0), floor(ti / 4.0));
  vUv = vec2((cell.x + uv.x) * 0.25, 1.0 - (cell.y + 1.0 - uv.y) * 0.5);
  vCol = iCol * (ti > 6.5 ? smoothstep(1.5, 6.0, -mv.z) : 1.0);          // (a mote that drifts past the very lens would be a blot of light on somebody's face)
  vTo = vec3(-0.34 * c + 0.94 * s, 0.34 * s + 0.94 * c, (ti < 0.5 || abs(ti - 6.0) < 0.5) ? 1.0 : abs(ti - 2.0) < 0.5 ? 2.0 : 0.0);      // where the light is, as the turned picture sees it
  // dust, steam and crumbs show the light they float in (sparks and flames - additive, alpha 0 - are light themselves)
  if (iCol.a > 1e-5) vCol.rgb *= clamp(lfDec(texture(uLfA, (clamp((iPos - uLfLo) * uLfInv, 0.0, 1.0) * (uLfN - 1.0) + 0.5) / uLfN).rgb) * uLfGain * 1.7, 0.02, 2.4);
}`;
const FRAG = /* glsl */`
precision highp float;
uniform sampler2D tAtlas;
in vec2 vUv; in vec4 vCol; in vec3 vTo; out vec4 o;
void main(){ vec4 t = texture(tAtlas, vUv); vec3 c = vCol.rgb;
  if (vTo.z > 1.5) c *= mix(vec3(0.36, 0.27, 0.36), vec3(1.2, 1.06, 0.92), smoothstep(-0.55, 0.65, dot(t.rg * 2.0 - 1.0, vTo.xy)));      // crumbs and bits of crockery: every plane its own tone
  else if (vTo.z > 0.5 && vCol.a > 1e-5) { float d = dot(t.rg * 2.0 - 1.0, vTo.xy); c *= mix(vec3(0.42, 0.38, 0.56), vec3(1.22, 1.14, 1.02), smoothstep(-0.75, 0.8, d)); }      // smoke and dust: lit from above, violet underneath
  o = vec4(c * t.a, vCol.a * t.a); }`;

export const P = { PUFF: 0, GLINT: 1, CRUMB: 2, RING: 3, STREAK: 4, STAR: 5, SMOKE: 6, GLOW: 7 };

export class Particles {
  constructor(capacity = 700) {
    const N = this.N = capacity;
    this.count = 0;
    this.scale = 1;               // quality multiplier for emission counts
    const f = (n) => new Float32Array(N * n);
    this.p = f(3); this.v = f(3); this.life = f(1); this.max = f(1);
    this.size = f(2); this.rot = f(2); this.c0 = f(3); this.c1 = f(3);
    this.misc = f(8); // alpha, add, tex, grav, drag, fadeIn, floorY, stretch
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.aPos = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.aSRT = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iPos', this.aPos); g.setAttribute('iSRT', this.aSRT); g.setAttribute('iCol', this.aCol);
    g.instanceCount = 0;
    const m = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG,
      uniforms: { tAtlas: { value: particleAtlas() }, uLfA: LF.uLfA, uLfLo: LF.uLfLo, uLfInv: LF.uLfInv, uLfN: LF.uLfN, uLfGain: LF.uLfGain },
      transparent: true, depthWrite: false, depthTest: true,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 50;
    this.geo = g;
  }
  clear() { this.count = 0; this.geo.instanceCount = 0; }
  /**
   * o: { x,y,z, vx,vy,vz, life, size:[from,to], rot, spin, color (THREE.Color or [r,g,b] linear), color2,
   *      alpha, add (0..1 additive), tex, grav, drag, fadeIn (fraction), floor, stretch }
   */
  emit(o) {
    let i;
    if (this.count < this.N) i = this.count++;
    else i = (Math.random() * this.N) | 0;
    const i3 = i * 3, i2 = i * 2, i8 = i * 8;
    this.p[i3] = o.x; this.p[i3 + 1] = o.y; this.p[i3 + 2] = o.z;
    this.v[i3] = o.vx || 0; this.v[i3 + 1] = o.vy || 0; this.v[i3 + 2] = o.vz || 0;
    this.life[i] = 0; this.max[i] = o.life || 1;
    const s = o.size || [1, 1];
    this.size[i2] = s[0]; this.size[i2 + 1] = s[1];
    this.rot[i2] = o.rot ?? Math.random() * 6.283; this.rot[i2 + 1] = o.spin || 0;
    const c = o.color, d = o.color2 || c;
    this.c0[i3] = c[0]; this.c0[i3 + 1] = c[1]; this.c0[i3 + 2] = c[2];
    this.c1[i3] = d[0]; this.c1[i3 + 1] = d[1]; this.c1[i3 + 2] = d[2];
    this.misc[i8] = o.alpha ?? 1; this.misc[i8 + 1] = o.add || 0; this.misc[i8 + 2] = o.tex || 0;
    this.misc[i8 + 3] = o.grav || 0; this.misc[i8 + 4] = o.drag || 0; this.misc[i8 + 5] = o.fadeIn ?? 0.12;
    this.misc[i8 + 6] = o.floor ?? -1e9; this.misc[i8 + 7] = o.stretch || 0;
  }
  _kill(i) {
    const j = --this.count; if (i === j) return;
    const cp = (a, n) => { for (let k = 0; k < n; k++) a[i * n + k] = a[j * n + k]; };
    cp(this.p, 3); cp(this.v, 3); cp(this.life, 1); cp(this.max, 1); cp(this.size, 2); cp(this.rot, 2);
    cp(this.c0, 3); cp(this.c1, 3); cp(this.misc, 8);
  }
  update(dt) {
    const P_ = this.aPos.array, S = this.aSRT.array, C = this.aCol.array;
    for (let i = 0; i < this.count; i++) {
      this.life[i] += dt;
      if (this.life[i] >= this.max[i]) { this._kill(i); i--; continue; }
      const i3 = i * 3, i2 = i * 2, i8 = i * 8, i4 = i * 4;
      const drag = Math.exp(-this.misc[i8 + 4] * dt);
      this.v[i3] *= drag; this.v[i3 + 1] = this.v[i3 + 1] * drag - this.misc[i8 + 3] * dt; this.v[i3 + 2] *= drag;
      this.p[i3] += this.v[i3] * dt; this.p[i3 + 1] += this.v[i3 + 1] * dt; this.p[i3 + 2] += this.v[i3 + 2] * dt;
      const fl = this.misc[i8 + 6];
      if (this.p[i3 + 1] < fl) { this.p[i3 + 1] = fl; this.v[i3 + 1] *= -0.4; this.v[i3] *= 0.6; this.v[i3 + 2] *= 0.6; this.rot[i2 + 1] *= 0.5; }
      this.rot[i2] += this.rot[i2 + 1] * dt;
      const t = this.life[i] / this.max[i];
      const e = 1 - (1 - t) * (1 - t);
      const a = this.misc[i8] * Math.min(1, t / Math.max(1e-4, this.misc[i8 + 5])) * (1 - t * t);
      P_[i3] = this.p[i3]; P_[i3 + 1] = this.p[i3 + 1]; P_[i3 + 2] = this.p[i3 + 2];
      S[i4] = this.size[i2] + (this.size[i2 + 1] - this.size[i2]) * e; S[i4 + 1] = this.rot[i2]; S[i4 + 2] = this.misc[i8 + 2]; S[i4 + 3] = this.misc[i8 + 7];
      C[i4] = (this.c0[i3] + (this.c1[i3] - this.c0[i3]) * t) * a;
      C[i4 + 1] = (this.c0[i3 + 1] + (this.c1[i3 + 1] - this.c0[i3 + 1]) * t) * a;
      C[i4 + 2] = (this.c0[i3 + 2] + (this.c1[i3 + 2] - this.c0[i3 + 2]) * t) * a;
      C[i4 + 3] = a * (1 - this.misc[i8 + 1]);
    }
    this.geo.instanceCount = this.count;
    this.aPos.needsUpdate = true; this.aSRT.needsUpdate = true; this.aCol.needsUpdate = true;
  }
}
