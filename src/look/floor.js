// THE FLOORS. A floor is two triangles; everything that makes it a floor happens in its shader:
//   * big worn tiles (or the setts of an alley): each its own tone, its own tilt, its own polish, a softened edge that catches the light, a dark joint;
//     every tile is cut into two planes, as everything else in this world
//   * the light of the place on it, from the light map baked offline (the pools under the lamps, the shade under the tables, the sun through the windows)
//   * THE MIRROR: the room and everybody in it, rendered upside down at a low resolution, drawn out into long soft streaks and broken up tile by tile
import * as THREE from 'three';
import { LF, LIGHT, GLSL_DEC, GLSL_CURVE, GLSL_FRAG_PARS, noSceneLights } from '../engine/lightfield.js';
import { rng } from './facet.js';
import { PAINT } from '../engine/paint.js';

export const MIRROR_LAYER = 3;
/** show this in the floors' mirror */
export const mirrored = (o, on = true) => { o.traverse((q) => { if (q.isMesh || q.isLight) { if (on) q.layers.enable(MIRROR_LAYER); else q.layers.disable(MIRROR_LAYER); } }); return o; };

const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
export const FLOOR = {
  uMir: { value: blank }, uMirOn: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uMirK: { value: 1 }, uMirLod: { value: 0 }, uMirVP: { value: new THREE.Matrix4() },      // uMirVP: the lens the mirror was last drawn for (a phone draws it for every second picture: a point of the floor finds its own place in it). uMirLod: log2(mirror height / 512)
  uF10: { value: new THREE.Vector4(0.3, 2.4, 0.08, 0.7) },          // what is dark in the mirror sinks into the clay (x), its lights burn (y); from ... to
  uLamp: { value: new THREE.Vector3(1.2, 0.9, 2.5) },          // how much brighter a lamp is in the mirror than in the picture, and what counts as one
  uF11: { value: new THREE.Vector4(0.7, 0.32, 0.8, 0.9) },          // a warm lamp's streak: pale in its middle, fire orange where it runs out (how much); how soon a lamp's light fills the grains
  uF5: { value: new THREE.Vector4(0.03, 2.8, 0.9, 3.0) }, uF6: { value: new THREE.Vector4(0.38, 1.2, 1.0, 0.22) }, uF7: { value: new THREE.Vector4(0.05, 0.16, 0.8, 0.45) }, uF8: { value: new THREE.Vector4(0.42, 4.5, 0.4, 0.3) }, uF9: { value: new THREE.Color(1.0, 0.8, 0.9) },          // the glaze (art/targets/p2): how much its slow waves bend a reflection, how soft that is; then a lamp's streak is not a line but thousands of grains that catch it, dense in its middle, single sparks at its edge: how bright a reflection must be, how strong the grain; F6: left between the grains, on them; the range of the grain, how soft each is; F7: how long a streak is (on a shiny tile, on a dull one more), how much grain is left in its brightest middle; how much one tile differs from the next; F8, F9: the sheen, the whole room without any shapes in it: how strong, how blurred, how much of its colour is left, how strong it is even where the eye looks down on the floor; its tint
  // the gold (fx.js goldCards): uL1: how far apart the three looks along a streak are, how soft (mip) it is, on a dull tile more, how much a tile's own polish counts; uL2: how strong, the range of the grain, how soft a grain's edge is, how far the wide orange glow reaches; uL3: from ... to: fire orange to pale gold, how bright, how bright the glow
  uGold: { value: 0 }, uL1: { value: new THREE.Vector4(0.02, 0.4, 1.0, 0.6) }, uL2: { value: new THREE.Vector4(1.7, 1.5, 0.35, 1.0) }, uL3: { value: new THREE.Vector4(0.6, 2.0, 0.8, 0.45) }, uL4: { value: new THREE.Vector4(0.5, 0.3, 1.5, 1.6) },          // uL4: how much of the tiles' tilt bends a column; the least light that shows at all; how rough the grain; the most (a column is never quite filled)
  // uL5: how far a column takes the place of the rest of the mirror (so that it stays gold); from ... to: how much light it takes until the glaze sparks. uL6: how much the grain breaks up a column's pale core; the sparks round a column, the sparks under a lamp; how much more of them there are near the light (uF11.z: how bright they are, w: how few)
  uL5: { value: new THREE.Vector4(0.85, 0.5, 1.3, 0) }, uL6: { value: new THREE.Vector4(1.0, 5.0, 0.3, 0.45) },
  uF4: { value: new THREE.Vector2(0.25, 0.4) },          // the brightest a reflection may get: bent over above x, up to x + y
  uF3: { value: new THREE.Vector4(1.0, 2.0, 0.9, 0.55) },          // the clay tiles' mirror: how much of its colour is left, how strong it is; a gain on the clay; how wide the worn lips are and how chipped
  uF1: { value: new THREE.Vector4(0.85, 2.0, 1, 1.1) },          // the clay tiles: how wide the gaps are, how bright the worn lips, how crumbly the lights in the glaze, how much every tile goes from light to dark
  planeY: 0,          // the height of the floor that mirrors (the roofs of the alley lie high up)
};

if (typeof window !== 'undefined') window.__FLOOR = FLOOR;

const STREAK_V = `in vec3 position; out vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const STREAK_F = `precision highp float; uniform sampler2D tSrc; uniform vec2 px; uniform vec3 uLamp; in vec2 vUv; out vec4 o;
vec4 g(float i){ vec4 c = textureLod(tSrc, vUv + vec2(0.0, i * px.y), 0.0); c = min(mix(vec4(0.0), c, lessThan(abs(c), vec4(1.0e3))), vec4(9.0)); return vec4(c.rgb * (1.0 + uLamp.x * smoothstep(uLamp.y, uLamp.z, dot(c.rgb, vec3(0.3, 0.5, 0.2)))), c.a); }          // (a flame is many times as bright as the picture can show: its streak on the floor says so)
void main(){ vec4 a = g(0.0); float w = 1.0;
  for (int i = 1; i < 9; i++) { float t = float(i) * 1.9, k = exp(-t * t * 0.0085); a += (g(t) + g(-t)) * k; w += 2.0 * k; } o = a / w; }`;          // (rgb: the room; a: the flames alone, for the gold)
/** renders the room upside down, small; draws it out into upright streaks; the floors read it by screen position */
export class Mirror {
  constructor(renderer, float) { this.r = renderer; this.float = float; this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = false; this.cam.matrixWorldAutoUpdate = false; this.cam.layers.set(MIRROR_LAYER); this.scale = 0.4; this.rt = null; this.on = true; this.y = 0; this._m = new THREE.Matrix4();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: STREAK_V, fragmentShader: STREAK_F, uniforms: { tSrc: { value: null }, px: { value: new THREE.Vector2() }, uLamp: FLOOR.uLamp }, depthTest: false, depthWrite: false });
    this.quad = new THREE.Mesh(g, this.mat); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera(); }
  /** the part of the picture that is drawn at the moment (src/engine/gfx.js: scale) */
  view(w, h) { FLOOR.uRes.value.set(w, h); }
  setSize(w, h) {
    FLOOR.uRes.value.set(w, h); const ww = Math.max(2, Math.round(w * this.scale)), hh = Math.max(2, Math.round(h * this.scale)); if (this.rt && this.rt.width === ww && this.rt.height === hh) return;
    this.rt?.dispose(); this.out?.dispose(); const o = { type: this.float ? THREE.HalfFloatType : THREE.UnsignedByteType, format: THREE.RGBAFormat, samples: 0, magFilter: THREE.LinearFilter, colorSpace: THREE.LinearSRGBColorSpace };
    this.rt = new THREE.WebGLRenderTarget(ww, hh, { ...o, depthBuffer: true, minFilter: THREE.LinearFilter, generateMipmaps: false });
    this.out = new THREE.WebGLRenderTarget(ww, hh >> 1, { ...o, depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true });
    this.mat.uniforms.tSrc.value = this.rt.texture; this.mat.uniforms.px.value.set(1 / ww, 1 / hh); FLOOR.uMir.value = this.out.texture; FLOOR.uMirLod.value = Math.log2(hh / 512);
  }
  render(scene, camera) {
    this.y = FLOOR.planeY; const ok = this.on && this.rt && camera.matrixWorld.elements[13] > this.y + 0.05 && camera.matrixWorld.elements[13] < this.y + 60; FLOOR.uMirOn.value = ok ? 1 : 0; if (!ok) { this.fresh = false; return; } if (this._again(camera)) return;
    const c = this.cam, e = camera.matrixWorld.elements, m = this._m.elements, Y = this.y * 2, r = this.r;
    // the camera under the floor: x axis turned round, so that it stays a proper camera (the picture comes out mirrored left to right: the shader reads it so)
    m[0] = -e[0]; m[1] = e[1]; m[2] = -e[2]; m[3] = 0; m[4] = e[4]; m[5] = -e[5]; m[6] = e[6]; m[7] = 0; m[8] = e[8]; m[9] = -e[9]; m[10] = e[10]; m[11] = 0; m[12] = e[12]; m[13] = Y - e[13]; m[14] = e[14]; m[15] = 1;
    c.matrixWorld.copy(this._m); c.matrixWorldInverse.copy(this._m).invert(); c.projectionMatrix.copy(camera.projectionMatrix); c.projectionMatrixInverse.copy(camera.projectionMatrixInverse); c.near = camera.near; c.far = camera.far;
    if (camera.view?.enabled) { c.projectionMatrix.elements[8] *= -1; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); }
    const au = r.shadowMap.autoUpdate, bg = scene.background; r.shadowMap.autoUpdate = false; FLOOR.uMirOn.value = 0; FLOOR.uGold.value = 0; LF.uPass.value = 1;
    r.setRenderTarget(this.rt); r.render(scene, c); LF.uPass.value = 0; r.setRenderTarget(this.out); r.render(this.qs, this.qc); r.shadowMap.autoUpdate = au; scene.background = bg; FLOOR.uMirOn.value = 1;
  }
  /** may this picture live with the mirror of the last one? (half: a phone; never after a cut or a fast turn, never twice running) */
  _again(camera) {
    const a = camera.matrixWorld.elements, b = this.last || (this.last = new Float64Array(17)), f = camera.projectionMatrix.elements[5], near = this.fresh && this.half && (a[12] - b[12]) ** 2 + (a[13] - b[13]) ** 2 + (a[14] - b[14]) ** 2 < 4 && a[8] * b[8] + a[9] * b[9] + a[10] * b[10] > 0.9985 && Math.abs(f / b[16] - 1) < 0.03;
    if (near) { this.fresh = false; return true; }
    this.fresh = true; for (let i = 0; i < 16; i++) b[i] = a[i]; b[16] = f; FLOOR.uMirVP.value.copy(camera.matrixWorld).invert().premultiply(camera.projectionMatrix); return false;
  }
}

// ------------------------------------------------------------------ the two little textures every floor shares: four random bytes per tile; soft noise for wear and stains
let RND = null, NOI = null;
function textures() {
  if (RND) return; const r = rng(77), a = new Uint8Array(64 * 64 * 4); for (let i = 0; i < a.length; i++) a[i] = (r() * 256) | 0;
  RND = new THREE.DataTexture(a, 64, 64); RND.wrapS = RND.wrapT = THREE.RepeatWrapping; RND.minFilter = RND.magFilter = THREE.NearestFilter; RND.needsUpdate = true;
  const N = 128, n = new Uint8Array(N * N * 4), lat = (seed) => { const q = rng(seed), g = {}; return (f) => (g[f] || (g[f] = Float32Array.from({ length: f * f }, () => q()))); };
  for (let c = 0; c < 4; c++) { const L = lat(5 + c * 13); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0, w = 0; for (const [f, k] of [[4, 1], [8, 0.6], [16, 0.4], [32, 0.22]]) { const G = L(f), u = x / N * f, t = y / N * f, i = u | 0, j = t | 0, fu = u - i, ft = t - j, s = (q) => q * q * (3 - 2 * q), at = (p, o) => G[((p + f) % f) + ((o + f) % f) * f]; v += k * ((at(i, j) * (1 - s(fu)) + at(i + 1, j) * s(fu)) * (1 - s(ft)) + (at(i, j + 1) * (1 - s(fu)) + at(i + 1, j + 1) * s(fu)) * s(ft)); w += k; } n[(y * N + x) * 4 + c] = Math.max(0, Math.min(255, ((v / w - 0.5) * 1.9 + 0.5) * 255)); } }
  NOI = new THREE.DataTexture(n, N, N); NOI.wrapS = NOI.wrapT = THREE.RepeatWrapping; NOI.minFilter = THREE.LinearMipmapLinearFilter; NOI.magFilter = THREE.LinearFilter; NOI.generateMipmaps = true; NOI.needsUpdate = true;
}

/** irregular slabs over the rectangle [x0, z0, x1, z1]: the cells round points that stand a little out of their rows */
function slabs([x0, z0, x1, z1], s, r, out) {
  const nx = Math.max(1, Math.round((x1 - x0) / s)), nz = Math.max(1, Math.round((z1 - z0) / s)), sx = (x1 - x0) / nx, sz = (z1 - z0) / nz, at = (i, j) => (i < 0 || j < 0 || i >= nx || j >= nz ? null : S[i * nz + j]), S = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) S.push([Math.min(x1 - 0.15 * sx, Math.max(x0 + 0.15 * sx, x0 + (i + 0.5 + (nx > 1 ? (j % 2 ? 0.24 : -0.24) + (r() - 0.5) * 0.62 : (r() - 0.5) * 0.3)) * sx)), z0 + (j + 0.5 + (r() - 0.5) * 0.66) * sz]);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const c = at(i, j); let P = [[x0, z0], [x0, z1], [x1, z1], [x1, z0]];
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const q = (a || b) && at(i + a, j + b); if (!q) continue; const nxx = q[0] - c[0], nzz = q[1] - c[1], k = (q[0] * q[0] + q[1] * q[1] - c[0] * c[0] - c[1] * c[1]) / 2, O = [];
      for (let v = 0; v < P.length; v++) { const A = P[v], B = P[(v + 1) % P.length], da = A[0] * nxx + A[1] * nzz - k, db = B[0] * nxx + B[1] * nzz - k; if (da <= 0) O.push(A); if ((da < 0) !== (db < 0) && da !== db) { const t = da / (da - db); O.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); } } P = O; if (P.length < 3) break; }
    if (P.length > 2) out.push(P);
  }
}
/** the inlaid strip: thin pieces of cut stone, as in the user's picture of the hall: a cream band of rings that cross each other on slate blue, a terracotta heart in every ring, small leaves between, a cream border.
 *  One repeat is as wide as the strip and 1.25 times as long. */
let MOS = null;
function mosaic() {
  if (MOS) return MOS; const W = 256, H = 320, a = new Uint8Array(W * H * 4), n = 24, rnd = rng(4242), J = Float32Array.from({ length: n * n }, () => rnd()), sm = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  const vn = (x, y, k) => { x *= k; y *= k * 1.25; const m = k, m2 = Math.round(k * 1.25), i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, g = (p, q) => J[(((p % m) + m) % m % n) * n + (((q % m2) + m2) % m2 % n)]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
  const CR = [216, 184, 152], SL = [72, 78, 116], TE = [170, 86, 60], DK = [44, 36, 52], GO = [196, 142, 84];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x + 0.5) / W * 2 - 1, v = (y + 0.5) / H * 2.5, wob = (vn(x / W, y / H, 12) - 0.5) * 0.02, au = Math.abs(u) + wob; let C = SL, seam = 1, tone = 1;          // u -1..1 across, v 0..2.5 along, in half widths
    const cut = (d) => { seam = Math.min(seam, sm(0.004, 0.02, Math.abs(d))); };
    if (au > 0.80) { C = au > 0.955 ? DK : CR; cut(au - 0.955); cut(au - 0.80); const p = Math.floor(v / 0.3125), q = v - (p + 0.5) * 0.3125; if (au < 0.955) { cut(0.15625 - Math.abs(q)); tone = 0.86 + 0.28 * J[(p * 7 + (u > 0 ? 91 : 0)) % J.length]; } }
    else if (au > 0.735) { C = DK; cut(au - 0.735); }
    else {
      // two rings to a repeat, one crossing into the next
      let best = 9, ring = 0, hx = 0, hy = 0; for (let k = -1; k < 4; k++) { const cy = 0.625 + (k - 0) * 1.25, dx = u / 0.60, dy = (v - cy) / 0.74, r = Math.hypot(dx, dy) + wob; if (Math.abs(r - 0.86) < best) { best = Math.abs(r - 0.86); ring = r; } if (Math.abs(v - cy) < Math.abs(hy) || k === -1) { hy = v - cy; hx = u; } }
      const loz = Math.abs(hx) / 0.27 + Math.abs(hy) / 0.38 + wob, eye = Math.hypot(hx / 0.09, hy / 0.12), lf = (sx, sy, an) => { const c = Math.cos(an), s = Math.sin(an), px = (Math.abs(u) - sx) * c + (((v % 1.25) + 1.25) % 1.25 - sy) * s, py = -(Math.abs(u) - sx) * s + (((v % 1.25) + 1.25) % 1.25 - sy) * c; return Math.abs(py) / 0.07 + (px * px) / 0.032 - 1; };
      const l1 = Math.min(lf(0.52, 0.17, 0.9), lf(0.52, 1.08, -0.9), lf(0.62, 0.02, 1.57), lf(0.62, 1.23, 1.57));
      if (best < 0.115) { C = CR; cut((best - 0.115) * 0.7); const an = Math.atan2(hy, hx), p = Math.floor(an / 0.52); cut((an / 0.52 - p) * 0.3); tone = 0.88 + 0.24 * J[(p + 40 + (y > H / 2 ? 13 : 0)) % J.length]; }
      else if (ring < 0.76 && loz < 1) { C = eye < 1 ? GO : TE; cut((loz - 1) * 0.25); cut((eye - 1) * 0.1); tone = hx * hy > 0 ? 1.1 : 0.9; }
      else if (ring > 0.95 && l1 < 0) { C = CR; cut(l1 * 0.06); tone = 0.95; }
      else { cut((best - 0.115) * 0.7); cut((loz - 1) * 0.25); if (l1 < 0.5) cut(l1 * 0.06); tone = 0.86 + 0.3 * J[(Math.floor(u * 3 + 6) * 5 + Math.floor(v * 4) * 11) % J.length]; }
    }
    const g = tone * (0.86 + 0.28 * vn(x / W, y / H, 8)) * (0.92 + 0.16 * vn(x / W + 0.37, y / H, 20)), i = (y * W + x) * 4; for (let c = 0; c < 3; c++) a[i + c] = Math.max(0, Math.min(255, (DK[c] * 0.6 * (1 - seam) + C[c] * seam) * g)); a[i + 3] = 255;
  }
  MOS = new THREE.DataTexture(a, W, H); MOS.colorSpace = THREE.SRGBColorSpace; MOS.wrapS = MOS.wrapT = THREE.RepeatWrapping; MOS.magFilter = THREE.LinearFilter; MOS.minFilter = THREE.LinearMipmapLinearFilter; MOS.generateMipmaps = true; MOS.anisotropy = 8; MOS.needsUpdate = true; return MOS;
}

/**
 * o: { rects: [[x0, z0, x1, z1]...], y, place: which light file, map: which of its light maps, tile: size of a tile, org: [x, z] a corner of the grid, kind: 'tile' | 'sett' | 'slab' (irregular; regions: rectangles that are cut up separately, size) | 'mosaic',
 *      pal: [four colours], clay: [r, g, b, worn] a gain on the colour of the clay and how pale its worn patches are, joint: colour, vary (0..1), tilt, polish (0..1), wet (0..1: puddles), worn, bend: how little a strong light shows on the clay (a glazed tile throws it back as a glint: 1.8; in the kitchen the pools of light burn orange: 0.3) }
 */
export function makeFloor(o) {
  textures(); const y = o.y ?? 0, P = [], I = [], slab = o.kind === 'slab', mos = o.kind === 'mosaic', g = new THREE.BufferGeometry();
  if (slab) {
    const r = rng(o.seed ?? 901), cells = [], C = [], R = [], D = []; for (const q of o.regions || o.rects) slabs(q, o.size ?? 7.4, r, cells);
    for (const c of cells) {
      let cx = 0, cz = 0; for (const p of c) { cx += p[0] / c.length; cz += p[1] / c.length; } const rn = [r() * 255, r() * 255, r() * 255, r() * 255];
      for (let i = 0; i < c.length; i++) { const A = c[i], B = c[(i + 1) % c.length], l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l < 1e-4) continue; let nx = (B[1] - A[1]) / l, nz = -(B[0] - A[0]) / l, h = (A[0] - cx) * nx + (A[1] - cz) * nz; if (h < 0) { nx = -nx; nz = -nz; h = -h; }
        const up = (A[1] - cz) * (B[0] - cx) - (A[0] - cx) * (B[1] - cz) > 0, [p, q] = up ? [A, B] : [B, A]; P.push(cx, y, cz, p[0], y, p[1], q[0], y, q[1]); D.push(h, 0, 0); for (let v = 0; v < 3; v++) { C.push(cx, cz, nx, nz); R.push(...rn); } }
    }
    g.setAttribute('aCe', new THREE.Float32BufferAttribute(C, 4)); g.setAttribute('aRn', new THREE.BufferAttribute(new Uint8Array(R), 4, true)); g.setAttribute('aEd', new THREE.Float32BufferAttribute(D, 1));
  } else { o.rects.forEach((r, i) => { P.push(r[0], y, r[1], r[0], y, r[3], r[2], y, r[3], r[2], y, r[1]); I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }); g.setIndex(I); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const lm = LIGHT.places[o.place]?.maps[o.map ?? 0], pal = o.pal.map((c) => new THREE.Color(c)), sett = o.kind === 'sett', deep = o.deep ?? (sett ? 1 : mos ? 0.62 : 0.7), shine = sett ? 1 : mos ? 2 : 2.4;      // deep: the clay itself is dark, waxed and wet: most of what one sees of it are the lamps (the light oven still takes the plain clay)
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  const uni = m.userData.uniforms = {
    uTile: { value: new THREE.Vector2(...(sett ? o.sett || [2.5, 1.9] : mos ? [o.tile ?? 5.76, (o.tile ?? 5.76) * 1.25] : [o.tile ?? 4.6, o.tile ?? 4.6])) }, uOrg: { value: new THREE.Vector2(...(o.org || [0, 0])) }, uPal: { value: pal.map((c) => new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(deep)) }, uDeep: { value: deep }, uJoint: { value: new THREE.Color(o.joint ?? 0x1a120e) },
    uVary: { value: o.vary ?? 0.3 }, uTilt: { value: o.tilt ?? 1 }, uPolish: { value: o.polish ?? 0.8 }, uWet: { value: o.wet ?? 0 }, uRnd: { value: RND }, uNoi: { value: NOI },
    uLm: { value: lm?.tex || blank }, uLmR: { value: lm ? new THREE.Vector4(lm.x0, lm.z0, 1 / (lm.x1 - lm.x0), 1 / (lm.z1 - lm.z0)) : new THREE.Vector4(0, 0, 1, 1) }, uLmOn: { value: lm ? 1 : 0 }, uSetGain: LF.uSetGain, uSetCurve: LF.uSetCurve, uPat: { value: mos ? mosaic() : null }, uMirG: { value: (o.mirror ?? 1) * shine }, uPa: PAINT.uPa, uPb: PAINT.uPb, uPOn: PAINT.uPOn, uRel: { value: o.relief ?? 1 }, uBend: { value: o.bend ?? 1.8 }, uF2: { value: new THREE.Vector4(...(o.clay || [1, 1.34, 1.8, 1.1])) }, uPT: { value: o.pt ?? (sett ? 9 : 15) },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, LF, FLOOR, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;${slab ? ' attribute vec4 aCe; attribute vec4 aRn; attribute float aEd; flat varying vec4 vCe; flat varying vec4 vRn; varying float vD;' : ''}`).replace('#include <project_vertex>', `#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;${slab ? ' vCe = aCe; vRn = aRn; vD = aEd;' : ''}`);
    sh.fragmentShader = noSceneLights(sh.fragmentShader)
      .replace('#include <common>', `#include <common>
varying vec3 vW; ${slab ? 'flat varying vec4 vCe; flat varying vec4 vRn; varying float vD;' : ''}${mos ? 'uniform sampler2D uPat;' : ''} ${GLSL_DEC} ${GLSL_CURVE}
uniform vec2 uTile; uniform vec2 uOrg; uniform vec3 uPal[4]; uniform vec3 uJoint; uniform float uDeep; uniform float uVary; uniform float uTilt; uniform float uPolish; uniform float uWet; uniform sampler2D uRnd; uniform sampler2D uNoi;
uniform sampler2D uLm; uniform vec4 uLmR; uniform float uLmOn; uniform vec3 uSetGain; uniform sampler2D uMir; uniform float uMirOn; uniform float uMirG; uniform mat4 uMirVP; uniform vec4 uF1; uniform vec4 uF2; uniform vec4 uF3; uniform vec2 uF4; uniform vec4 uF5; uniform vec4 uF6; uniform vec4 uF7; uniform vec4 uF10; uniform vec4 uF11; uniform float uGold; uniform vec4 uL1; uniform vec4 uL2; uniform vec4 uL3; uniform vec4 uL4; uniform vec4 uL5; uniform vec4 uL6; uniform vec4 uF8; uniform vec3 uF9; uniform float uMirK; uniform float uMirLod; uniform highp sampler2DArray uPa; uniform highp sampler2DArray uPb; uniform float uPOn; uniform float uRel; uniform float uPT; uniform float uBend;
vec3 fN; vec3 fM; vec2 fW; float jM; float fGl; float fWet; float fRim; vec2 fCr; vec4 fNo;`)
      .replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\n${GLSL_FRAG_PARS}`)
      .replace('#include <color_fragment>', `{
  vec2 g = (vW.xz - uOrg) / uTile; ${sett ? 'float row = floor(g.y); g.x += 0.5 * mod(row, 2.0) + 0.23 * texture2D(uRnd, vec2(0.5, row + 0.5) / 64.0).r;' : ''}
  ${slab ? 'vec4 r = vRn, q = fract(vRn.wxzy * vec4(7.31, 5.17, 9.73, 6.41) + vRn.yzwx * 3.3); vec2 f = vec2(0.5);' : 'vec2 id = floor(g), f = g - id; vec4 r = texture2D(uRnd, (id + 0.5) / 64.0), q = texture2D(uRnd, (id + vec2(23.5, 41.5)) / 64.0);'}
  vec4 n1 = texture2D(uNoi, vW.xz * 0.021), n2 = texture2D(uNoi, vW.xz * 0.13 + 0.37);
  float px = length(fwidth(vW.xz));
  ${sett ? 'f += (n2.xy - 0.5) * 0.16; ' : ''}vec2 e = ${slab ? 'vec2(vD, 9.0)' : 'min(f, 1.0 - f) * uTile'}; float d = min(e.x, e.y);
  ${sett ? 'd = min(d, (length(e) - 0.0) * 0.9 + 0.02); float gw = 0.12 + 0.1 * q.w, bw = 0.62;' : mos ? 'float gw = 0.02, bw = 0.06;' : slab ? 'float gw = 0.028 + 0.03 * n2.z, bw = 0.17;' : 'float ts = clamp(uTile.x / 4.75, 0.5, 1.0), gw = (0.062 + 0.03 * n2.z) * uF1.x * ts, bw = 0.13 * ts;'}
  vec4 n3 = texture2D(uNoi, vW.xz * 0.83); fNo = n3; { vec2 cx = dFdx(vW.xz) / 8.0, cy = dFdy(vW.xz) / 8.0; float ck = min(1.0, 0.35 * length(cx) / max(length(cy), 1e-6) + 0.2); fCr = (textureGrad(uPb, vec3(vW.xz / 8.0, 7.0), cx * 0.5, cy * ck).xy * 2.0 - 1.0) * uPOn; }          // two finer grains: chips; the crumbs of light in the glaze
  // the painted surface of this one: its own part of the picture, turned its own way
  vec2 tv = ${slab ? 'vW.xz - vCe.xy' : 'f * uTile'}, rt = r.y < 0.25 ? tv : r.y < 0.5 ? vec2(-tv.y, tv.x) : r.y < 0.75 ? -tv : vec2(tv.y, -tv.x), gx = dFdx(vW.xz) / uPT, gy = dFdy(vW.xz) / uPT; vec3 pu = vec3(rt / uPT + q.xy + r.zw, ${sett ? '1.0' : '8.0'});
  vec4 pa = textureGrad(uPa, pu, gx, gy), pb = textureGrad(uPb, pu, gx, gy); vec2 ps = (pb.xy * 2.0 - 1.0) * uPOn * uRel * 0.5; ps = r.y < 0.25 ? ps : r.y < 0.5 ? vec2(ps.y, -ps.x) : r.y < 0.75 ? -ps : vec2(-ps.y, ps.x);
  float chip = uPOn * smoothstep(0.42, 0.18, pb.z) * ${sett ? '0.1' : mos ? '0.0' : slab ? '0.13 * smoothstep(0.45, 0.8, n2.y)' : '(0.09 * smoothstep(0.45, 0.8, n2.y) + 0.10 * smoothstep(0.56, 0.86, n3.x)) * uF3.w'}; d -= chip;                                  // bites out of the edges
  float jt = 1.0 - smoothstep(gw - px * 0.5, gw + 0.03 + px * 0.7, d), far = smoothstep(0.25, 1.1, px); jM = jt;          // the joint
  ${slab ? 'vec2 s = vCe.zw, b = (1.0 - smoothstep(gw, gw + bw, d)) * vCe.zw;' : 'vec2 s = vec2(f.x < 0.5 ? -1.0 : 1.0, f.y < 0.5 ? -1.0 : 1.0), b = (1.0 - smoothstep(gw, gw + bw, e)) * s;'}            // the softened edge
  // the tile's own tilt, and the fold across it
  ${slab ? 'vec2 fo = normalize(q.xy - 0.48); float side = step(0.0, dot(tv, fo) + (q.z - 0.5) * 1.6), dg = 1.0; vec2 tl = (r.xy - 0.5) * 0.04 * uTilt + (side - 0.5) * fo * 0.018 * uTilt * (0.4 + q.w);' : `float side = q.x < 0.5 ? step(f.x, f.y) : step(1.0 - f.x, f.y), dg = q.x < 0.5 ? 1.0 : -1.0;
  vec2 tl = (r.xy - 0.5) * ${mos ? '0.012' : '0.05'} * uTilt + (side - 0.5) * vec2(-dg, 1.0) * 0.012 * uTilt * (0.4 + q.y);`}
  ${sett ? 'tl = (r.xy - 0.5) * 0.16 * uTilt; vec2 dome = (f - 0.5) * 0.34; tl += dome;' : ''}
  tl += (n2.xy - 0.5) * 0.02 * uTilt; tl *= 1.0 - 0.75 * far;
  vec2 lo = textureLod(uPb, vec3(pu.xy * 0.5 + 0.31, pu.z), ${sett ? '5.0' : '4.6'}).xy * 2.0 - 1.0; fW = lo * 0.10 * uPOn * (1.0 - far); fM = vec3(tl${sett || slab || mos ? ' + ps * 0.05' : ''}, 0.0);          // what the mirror sees: only the slow waves of the glaze
  tl += ps * (1.0 - jt);
  fN = normalize(vec3(tl.x + b.x * ${sett ? '0.75' : '0.2'} * (1.0 - far), 1.0, tl.y + b.y * ${sett ? '0.75' : '0.2'} * (1.0 - far)));
  // colour: one of four clays, lighter or darker, a stain, the wear of a thousand shoes
  float pk = r.z * 3.999; vec3 c = pk < 1.0 ? uPal[0] : pk < 2.0 ? uPal[1] : pk < 3.0 ? uPal[2] : uPal[3];${sett || slab || mos ? '' : ' c = mix((uPal[0] + uPal[1] + uPal[2] + uPal[3]) * 0.25, c, uF7.w);'}
  c *= 1.0 + uVary * (r.w - 0.5) * 1.6; c *= 1.0 + 0.05 * (side - 0.5) * (0.5 + q.z); c *= 0.8 + 0.42 * n1.x; c *= 0.93 + 0.14 * n2.w;
  ${mos ? 'c = texture2D(uPat, (vW.xz - uOrg) / uTile).rgb * uDeep * (0.80 + 0.36 * n1.x) * (0.92 + 0.16 * n2.w);' : ''}
  ${sett || slab || mos ? '' : `c *= uF2.rgb * uF3.z; { vec2 gd = normalize(q.zw - 0.5 + 1e-3); c *= 1.0 + uF1.w * (0.62 * dot(f - 0.5, gd) + 0.30 * (n3.y - 0.5));          // every tile goes from light to dark, and is painted in patches: peach, brick, a plum shade
    c = mix(c, c * vec3(1.28, 1.62, 1.7) + vec3(0.012, 0.008, 0.006), smoothstep(0.50, 0.78, n2.x * 0.7 + n3.z * 0.3) * 0.62 * uF2.w); c = mix(c, c * vec3(0.62, 0.52, 0.72), smoothstep(0.56, 0.80, n2.y * 0.65 + r.x * 0.35) * 0.55); }`}
  c = mix(c, c * vec3(0.72, 0.66, 0.6), smoothstep(0.62, 0.86, n1.y) * 0.7);
  c *= mix(vec3(1.0), pa.rgb * pa.rgb * 4.0, uPOn); c = mix(c, c * 1.5 + vec3(0.035, 0.018, 0.01), pa.a * 0.5 * uPOn);
  ${sett || slab || mos ? `float rimw = (1.0 - smoothstep(gw + 0.02, gw + 0.03 + 0.09 * pb.z, d)) * (1.0 - jt) * clamp(0.12 / px, 0.0, 1.0) * uPOn; c *= 1.0 + 0.35 * rimw;          // the worn, paler edge
  { vec2 ve = normalize(cameraPosition.xz - vW.xz), kl = normalize(uKeyW.xz + 1e-4), en = ${slab ? 's' : 'e.x < e.y ? vec2(s.x, 0.0) : vec2(0.0, s.y)'}; fRim = rimw * (0.25 + max(0.0, dot(en, ve)) * 0.9 + max(0.0, dot(en, kl)) * 0.7) * smoothstep(0.42, 0.72, n2.x * 0.7 + pb.z * 0.45); }          // ...and the light on it`
  : `float lw = (0.035 + 0.10 * smoothstep(0.30, 0.75, n3.w * 0.6 + n2.x * 0.4)) * ts * uF3.w, rimw = (1.0 - smoothstep(gw + 0.02 + lw * 0.55, gw + 0.03 + lw, d)) * (1.0 - jt) * clamp(0.16 / px, 0.0, 1.0) * uPOn; c = mix(c, c * 1.45 + vec3(0.03, 0.02, 0.014), 0.42 * rimw);          // the worn lip: paler, broken, of uneven width
  { vec2 en = e.x < e.y ? vec2(s.x, 0.0) : vec2(0.0, s.y), lu = (vW.xz - uLmR.xy) * uLmR.zw; vec3 W3 = vec3(0.4, 0.45, 0.15); float l0 = dot(lfDec(texture2D(uLm, lu).rgb), W3), lx = dot(lfDec(texture2D(uLm, lu + vec2(2.5 * uLmR.z, 0.0)).rgb), W3), lz = dot(lfDec(texture2D(uLm, lu + vec2(0.0, 2.5 * uLmR.w)).rgb), W3);
    vec2 kl = vec2(lx - l0, lz - l0) / (l0 + 0.05) * 6.0 + uKeyW.xz * 0.25; kl /= max(1.0, length(kl)); fRim = rimw * (0.05 + 1.6 * max(0.0, dot(en, kl)) + 0.35 * max(0.0, dot(en, normalize(vW.xz - cameraPosition.xz)))) * smoothstep(0.30, 0.52, n3.x * 0.55 + n2.z * 0.45) * uF1.y; }`}          // ...and the light on it: on the side the light comes from
  c = mix(c, uJoint, jt * (1.0 - 0.55 * far)); c *= 1.0 - ${sett || slab || mos ? '0.35 * uPOn * (1.0 - smoothstep(gw, gw + 0.5, d))' : '0.3 * uPOn * (1.0 - smoothstep(gw, gw + 0.26, d))'} * (1.0 - rimw) * (1.0 - far); diffuseColor.rgb = c;
  fWet = uWet * smoothstep(0.42, 0.66, n1.z * 0.75 + n2.x * 0.25); fN = normalize(mix(fN, vec3(0.0, 1.0, 0.0), fWet * 0.9)); fM *= 1.0 - fWet * 0.85; fW *= 1.0 - fWet * 0.85;
  fGl = uPolish * ${sett || slab || mos ? '(0.62 + 0.5 * q.w)' : '(0.46 + 0.82 * q.w)'} * (0.75 + 0.5 * n1.w) * mix(1.0, 1.2 - 0.4 * textureLod(uPb, vec3(pu.xy, pu.z), 3.0).w, uPOn) * (1.0 - 0.75 * jt * (1.0 - far)); fGl = mix(fGl, 1.15, fWet);
}`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(fN, 0.0)).xyz);')
      .replace('#include <aomap_fragment>', `{
  vec3 vd = normalize(vViewPosition), alb = diffuseColor.rgb; float ndv = clamp(dot(normal, vd), 0.0, 1.0), sh = lfShadow();
  vec4 lm = texture2D(uLm, (vW.xz - uLmR.xy) * uLmR.zw); vec3 E = uLmOn > 0.5 ? lfCurve(lfDec(lm.rgb) * uSetGain) : vec3(0.4); float kf = uLmOn > 0.5 ? lm.a : 0.7;
  // the light map is for a flat floor: an edge that turns towards the light takes more of it, one that turns away less
  E *= 1.0 + clamp(dot(fN - vec3(0.0, 1.0, 0.0), uKeyW), -0.5, 0.6) * 1.1;
  E *= 1.0 - uShK * mix(0.55, 1.0, kf) * (1.0 - sh); E += uAmb + lfFlare(-vViewPosition, normal);
  reflectedLight.indirectDiffuse += alb * mix(1.0, 0.45, fWet) * E${sett || slab || mos ? '' : ' / (1.0 + uBend * dot(E, vec3(0.3, 0.59, 0.11)))'}; reflectedLight.indirectSpecular += E * ${sett || slab || mos ? 'vec3(1.0, 0.86, 0.68)' : 'vec3(1.0, 0.72, 0.56)'} * fRim * 0.4;
  // the mirror
  float up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).y; vec3 fl = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); vec2 dn = (normalize((viewMatrix * vec4(fM.x, 1.0, fM.y, 0.0)).xyz) - fl).xy + (viewMatrix * vec4(fW.x, 0.0, fW.y, 0.0)).xy * ${sett || slab || mos ? '1.0' : 'uF5.x'}; float cs = clamp(dot(fl, vd), 0.0, 1.0);
  float F = (0.1 + 0.9 * pow(1.0 - cs, 2.7)) * fGl;
  if (uMirOn > 0.5) {
    vec4 mq = uMirVP * vec4(vW, 1.0); vec2 uv = mq.xy / mq.w * 0.5 + 0.5; uv.x = 1.0 - uv.x; vec2 mo = vec2(-dn.x, dn.y) * 0.62; ${sett ? 'mo.x *= 0.45; mo /= 1.0 + length(mo) * 7.0;' : ''} uv += mo; float rough = 1.0 - clamp(fGl, 0.0, 1.0) * 0.75;
    float gn = 0.5, sp = ${sett || slab || mos ? '0.012 + 0.075 * rough' : 'uF7.x + uF7.y * rough'}, lod = uMirLod + ${sett || slab || mos ? '0.6' : 'uF5.y'} + 2.0 * rough; vec3 a = vec3(0.0);
    for (int i = -2; i <= 2; i++) { float t = float(i) * 0.5, w = 1.0 - t * t * 0.8; a += textureLod(uMir, uv + vec2(0.0, t * sp), lod).rgb * w; } a /= 3.0;          // (already drawn out into streaks: Mirror) longer where the tile is duller
    { float lb = dot(a, vec3(0.3, 0.5, 0.2)); a *= ${sett || slab || mos ? 'mix(0.26, 1.45, smoothstep(0.12, 0.85, lb))' : 'mix(uF10.x, uF10.y, smoothstep(uF10.z, uF10.w, lb))'}; }          // the mirror's darks sink into the clay, its lights burn
    { vec3 g1 = texture2D(uNoi, vW.xz * 0.83).xyz, g2 = texture2D(uNoi, vW.zx * 0.31 + 0.2).xyz; float gr = smoothstep(0.28, 0.78, g1.x * 0.6 + g2.y * 0.4), la = dot(a, vec3(0.3, 0.5, 0.2)); a *= mix(1.0, 0.5 + 1.15 * gr, clamp(la * 1.6, 0.25, 0.85) * (1.0 - smoothstep(0.02, 0.09, length(fwidth(vW.xz)))));
      ${sett || slab || mos ? '' : `vec2 ve = normalize(cameraPosition.xz - vW.xz); float px = length(fwidth(vW.xz)), nz = gn = mix(0.5, clamp(0.5 + dot(fCr, ve) * uF5.w, 0.0, 1.0), (1.0 - smoothstep(0.1, 0.4, px)) * (1.0 - fWet)), lr = uF5.z * (1.0 - exp(-la * F * uMirG * uF11.y)); a *= mix(uF6.x, uF6.y, smoothstep(nz * uF6.z - uF6.w, nz * uF6.z + uF6.w * 1.5, lr)); a = mix(vec3(dot(a, vec3(0.36, 0.44, 0.2))), a, uF3.x) * uF3.y;`} }
    a *= F * uMirK * uMirG * (1.0 - 0.3 * (1.0 - sh)); { float rl = dot(a, vec3(0.3, 0.5, 0.2)); if (rl > uF4.x) a *= (uF4.x + uF4.y * (1.0 - exp((uF4.x - rl) / uF4.y))) / rl; ${sett || slab || mos ? '' : 'a = mix(a, min(rl, uF4.x + uF4.y) * vec3(1.9, 0.78, 0.2), clamp((a.r - a.b) / max(a.r, 1e-3), 0.0, 1.0) * (1.0 - smoothstep(0.2, 0.75, rl)) * uF11.x); '}a *= 1.0 + uF7.z * (gn - 0.5) * 2.0 * smoothstep(0.0, 0.15, rl); }${sett || slab || mos ? '' : `
    { vec3 w0 = textureLod(uMir, uv, uMirLod + uF8.y).rgb; float wl = dot(w0, vec3(0.3, 0.5, 0.2)); w0 = mix(vec3(wl), w0, uF8.z) * uF9 * (0.35 / (0.35 + wl)); a += w0 * uF8.x * (uF8.w + F) * (0.6 + 0.8 * gn) * (1.0 - 0.8 * jM); }`}          // (a lamp in the floor is a streak of gold, never a white hole)
    float gw = 0.0, gc = 0.0; if (uGold > 0.5) { vec2 ug = uv - mo * (1.0 - uL4.x), dv = vec2(0.0, uL1.x); float gd = uMirLod + uL1.y + uL1.z * rough, g0 = (textureLod(uMir, ug, gd).a * 2.0 + textureLod(uMir, ug + dv, gd).a + textureLod(uMir, ug - dv, gd).a) * 0.25, gm = textureLod(uMir, ug, uMirLod + 3.5).a;
      float q = g0 * uL2.x * mix(1.0, clamp(fGl, 0.0, 1.4), uL1.w); q = uL4.w * (1.0 - exp(-q / uL4.w)); float gz = ${sett || slab || mos ? 'clamp(texture2D(uNoi, vW.xz * 0.83).x * 0.6 + texture2D(uNoi, vW.zx * 0.31 + 0.2).y * 0.4, 0.0, 1.0)' : 'clamp((gn - 0.5) * uL4.z + 0.5, 0.0, 1.0)'}, th = uL4.y + gz * uL2.y, on = smoothstep(th - uL2.z, th + uL2.z, q);
      gw = textureLod(uMir, ug, uMirLod + 5.0).a; gc = on; a *= 1.0 - uL5.x * on; a += (mix(vec3(1.0, 0.38, 0.12), vec3(1.0, 0.72, 0.36), smoothstep(uL3.x, uL3.y, q - uL6.x * (gz - 0.5))) * on * uL3.z + vec3(1.0, 0.32, 0.13) * (1.0 - exp(-gm * uL2.w * 4.0)) * uL3.w * (0.6 + 0.8 * (1.0 - gz))) * (1.0 - 0.9 * jM) * (1.0 - 0.4 * (1.0 - sh)) * uMirK; }
    ${sett || slab || mos ? '' : `{ float A = clamp(gw * uL6.y + uL6.z * smoothstep(uL5.y, uL5.z, dot(E, vec3(0.3, 0.59, 0.11))) * smoothstep(0.35, 0.7, texture2D(uNoi, vW.xz * 0.11 + 0.37).x), 0.0, 1.0), th = uF11.w - uL6.w * A, gl = smoothstep(th, th + 0.18, gn) * A * (1.0 - 0.6 * gc);
      a += mix(vec3(1.0, 0.28, 0.06), vec3(1.0, 0.54, 0.19), A * smoothstep(th, 1.0, gn + 0.15)) * uF11.z * gl * (1.0 - 0.9 * jM) * (1.0 - 0.6 * (1.0 - sh)); }`}          // (round the foot of every column, and wherever a lamp stands over the tiles, their glaze is full of its sparks: many and pale near the light, few and orange further out: art/targets/p4, p5)
    reflectedLight.indirectSpecular += a;
  }
  #if defined( USE_ENVMAP )
  else reflectedLight.indirectSpecular += getIBLRadiance(vd, normal, 0.3) * F * clamp(dot(E, vec3(0.33)) * 1.6, 0.05, 1.2);
  #endif
}`);
  };
  m.customProgramCacheKey = () => 'floor' + (sett ? 's' : slab ? 'p' : mos ? 'm' : 't');
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.castShadow = false; mesh.name = o.name || 'floor'; mesh.userData.floor = o; return mesh;
}
/** the bare floor for the light oven: a few quads in its mean colour (it throws warm light back up) */
export function floorStandIn(b, o) { const c = new THREE.Color(0, 0, 0); for (const p of o.pal) c.add(new THREE.Color(p)); c.multiplyScalar(0.92 / o.pal.length); for (const r of o.rects) { const nx = Math.max(1, Math.round((r[2] - r[0]) / 8)), nz = Math.max(1, Math.round((r[3] - r[1]) / 8)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const X = (k) => r[0] + (r[2] - r[0]) * k / nx, Z = (k) => r[1] + (r[3] - r[1]) * k / nz, y = o.y ?? 0; b.quad([X(i), y, Z(j)], [X(i), y, Z(j + 1)], [X(i + 1), y, Z(j + 1)], [X(i + 1), y, Z(j)], { c: c.clone(), tone: 0, split: 0, face: [X(i), 1e4, Z(j)] }); } } }
