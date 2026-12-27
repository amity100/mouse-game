// Atmosphere of the look: volumetric light rays and glow halos (one instanced draw call), faceted flames, soft blob shadows
// and the painted view through the window. Everything is additive cards + a few shader lines: cheap enough for a phone.
import * as THREE from 'three';
import { rng } from './facet.js';
import { MIRROR_LAYER } from './floor.js';

const NOISE = /* glsl */`
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }`;

/** Rays + glows. A ray is a quad that turns about its own axis to face the camera (a light shaft seen from the side); a glow faces the camera outright. */
export class Rays {
  constructor(max = 96) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new Float32Array(max * 3); this.b = new Float32Array(max * 4); this.c = new Float32Array(max * 4); this.d = new Float32Array(max * 2); this.n = 0; this.max = max;
    g.setAttribute('iA', new THREE.InstancedBufferAttribute(this.a, 3)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(this.b, 4));
    g.setAttribute('iC', new THREE.InstancedBufferAttribute(this.c, 4)); g.setAttribute('iD', new THREE.InstancedBufferAttribute(this.d, 2));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, gain: { value: 1 } },
      vertexShader: /* glsl */`
        attribute vec3 iA; attribute vec4 iB; attribute vec4 iC; attribute vec2 iD;
        varying vec2 vUv; varying vec3 vCol; varying vec2 vK;
        void main(){
          vUv = position.xy; vCol = iC.rgb; vK = iD; vec3 p;
          { float t = clamp(dot(cameraPosition - iA, iB.xyz) / max(dot(iB.xyz, iB.xyz), 1e-3), 0.0, 1.0), w = max(iB.w, 1.0) * (iD.y > 0.5 ? 0.5 : 1.0); if (iD.y < 0.5) w = mix(iB.w, iC.a, t); vCol *= 0.12 + 0.88 * smoothstep(0.3, 1.25, length(cameraPosition - iA - (iD.y > 0.5 ? vec3(0.0) : iB.xyz * t)) / w); }      // (the lens inside a shaft sees the room, not a white-out)
          if (iD.y > 0.5) { vec4 mv = viewMatrix * vec4(iA, 1.0); mv.xy += (position.xy - 0.5) * iB.w; gl_Position = projectionMatrix * mv; return; }
          vec3 c = iA + iB.xyz * position.y, side = normalize(cross(iB.xyz, cameraPosition - c));
          p = c + side * (position.x - 0.5) * mix(iB.w, iC.a, position.y);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */`
        uniform float time, gain; varying vec2 vUv; varying vec3 vCol; varying vec2 vK;
        ${NOISE}
        void main(){
          float a;
          if (vK.y > 0.5) { float r = length(vUv - 0.5) * 2.0; a = pow(max(0.0, 1.0 - r), 2.6); }
          else {
            float e = sin(vUv.x * 3.14159); e *= e;                                       // soft edges
            float streak = 0.3 + 0.7 * vn(vec2(vUv.x * 7.0 + vK.x * 31.0, vK.x * 9.0 + time * 0.07));      // dusty bands that drift
            float breathe = 0.7 + 0.3 * vn(vec2(vUv.y * 2.5 - time * 0.11 + vK.x * 5.0, vUv.x * 2.0 + time * 0.05));
            a = e * streak * breathe * pow(1.0 - vUv.y, 1.15) * smoothstep(0.0, vK.y < -0.5 ? 0.3 : 0.05, vUv.y);
          }
          gl_FragColor = vec4(vCol * a * gain, 1.0);
        }`,
      blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide,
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
  glow(p, size, col, k = 1) { this._put(p, [0, 0, 0], size, size, col, k, 1); }
}

/** faceted flames: a few 5-sided spikes that lick and flicker */
export class Flames {
  constructor(list) {          // [{x, y, z, s}]
    const fg = new THREE.CylinderGeometry(0.03, 0.34, 1, 5, 3, true).toNonIndexed(); fg.translate(0, 0.5, 0); fg.computeVertexNormals();
    this.mat = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      vertexShader: /* glsl */`
        uniform float time; varying float vH; varying float vSeed; varying float vF;
        void main(){
          vH = position.y; vec3 p = position;
          vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          vSeed = fract(ip.x * 0.37 + ip.z * 0.71 + ip.y * 0.13);
          p.x += (sin(time * 9.0 + vSeed * 40.0 + p.y * 5.0) * 0.12 + sin(time * 17.0 + vSeed * 17.0) * 0.05) * p.y;
          p.z += cos(time * 12.0 + vSeed * 29.0 + p.y * 4.0) * 0.1 * p.y;
          p.y *= 1.0 + 0.3 * sin(time * 14.0 + vSeed * 60.0);
          vF = 0.82 + 0.18 * dot(normal, vec3(0.6, 0.3, 0.74));                             // a tone per facet
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */`
        varying float vH; varying float vSeed; varying float vF;
        void main(){
          vec3 c = mix(vec3(7.0, 4.2, 1.2), vec3(5.0, 1.1, 0.12), smoothstep(0.05, 0.75, vH));
          gl_FragColor = vec4(c * vF * pow(1.0 - vH, 0.8), 1.0);
        }`,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, transparent: true,
    });
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
    this.mesh = new THREE.InstancedMesh(fg, this.mat, list.length);
    list.forEach((f, i) => { m4.compose(p.set(f.x, f.y, f.z), q.setFromEuler(e.set(f.tx || 0, i * 1.7, f.tz || 0)), s.set(f.s, f.s * (f.h || 1.6), f.s)); this.mesh.setMatrixAt(i, m4); });
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 20;
  }
}

/** soft dark discs on the floor under characters and props (contact shadows that cost one draw call) */
export class Blobs {
  constructor(list) {          // [{x, y, z, rx, rz, k}]
    const g = new THREE.CircleGeometry(1, 12); g.rotateX(-Math.PI / 2);
    const mat = new THREE.ShaderMaterial({
      vertexShader: /* glsl */`varying vec2 vP; varying float vK; void main(){ vP = position.xz; vK = instanceColor.r; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */`varying vec2 vP; varying float vK; void main(){ float a = pow(max(0.0, 1.0 - length(vP)), 1.6) * vK; gl_FragColor = vec4(0.012, 0.008, 0.03, a); }`,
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
