// Every texture in the game is painted here at load time (no image downloads).
import * as THREE from 'three';
import { mulberry32, clamp, lerp, smooth } from './util.js';

export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

let maxAniso = 4;
export function setMaxAnisotropy(a) { maxAniso = Math.min(8, a || 1); }

export function tex(c, { srgb = true, repeat = [1, 1], wrap = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = maxAniso;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// tileable value noise on a 64x64 lattice
function makeNoise(seed) {
  const r = mulberry32(seed), P = 64, lat = new Float32Array(P * P);
  for (let i = 0; i < lat.length; i++) lat[i] = r();
  return (x, y, period) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const x0 = ((xi % period) + period) % period, x1 = (x0 + 1) % period;
    const y0 = ((yi % period) + period) % period, y1 = (y0 + 1) % period;
    const a = lat[y0 * P + x0], b = lat[y0 * P + x1], c = lat[y1 * P + x0], d = lat[y1 * P + x1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
function fbm(n, u, v, base, oct) {
  let s = 0, a = 0.5, f = base, norm = 0;
  for (let i = 0; i < oct; i++) { s += a * n(u * f, v * f, f); norm += a; a *= 0.5; f *= 2; }
  return s / norm;
}

// fn(u, v, o) fills o.r,o.g,o.b (sRGB 0..1), o.rough (0..1), o.h (height 0..1)
function generate(w, h, fn) {
  const cA = canvas(w, h), cR = canvas(w, h);
  const xa = cA.getContext('2d'), xr = cR.getContext('2d');
  const dA = xa.createImageData(w, h), dR = xr.createImageData(w, h);
  const H = new Float32Array(w * h);
  const o = { r: 0, g: 0, b: 0, rough: 0.5, h: 0 };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      fn((x + 0.5) / w, (y + 0.5) / h, o);
      const i = (y * w + x) * 4;
      dA.data[i] = clamp(o.r) * 255; dA.data[i + 1] = clamp(o.g) * 255; dA.data[i + 2] = clamp(o.b) * 255; dA.data[i + 3] = 255;
      const rr = clamp(o.rough) * 255;
      dR.data[i] = rr; dR.data[i + 1] = rr; dR.data[i + 2] = rr; dR.data[i + 3] = 255;
      H[y * w + x] = o.h;
    }
  }
  xa.putImageData(dA, 0, 0); xr.putImageData(dR, 0, 0);
  return { cA, cR, H, w, h };
}
function normalCanvas(H, w, h, strength) {
  const c = canvas(w, h), x2 = c.getContext('2d'), d = x2.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    const yu = (y + h - 1) % h, yd = (y + 1) % h;
    for (let x = 0; x < w; x++) {
      const xl = (x + w - 1) % w, xr = (x + 1) % w;
      const dx = (H[y * w + xr] - H[y * w + xl]) * strength;
      const dy = (H[yd * w + x] - H[yu * w + x]) * strength;
      const il = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const i = (y * w + x) * 4;
      d.data[i] = (-dx * il * 0.5 + 0.5) * 255;
      d.data[i + 1] = (dy * il * 0.5 + 0.5) * 255;
      d.data[i + 2] = (il * 0.5 + 0.5) * 255;
      d.data[i + 3] = 255;
    }
  }
  x2.putImageData(d, 0, 0);
  return c;
}
function pack(gen, { repeat = [1, 1], normal = 2.5 } = {}) {
  return {
    map: tex(gen.cA, { repeat }),
    roughnessMap: tex(gen.cR, { srgb: false, repeat }),
    normalMap: normal ? tex(normalCanvas(gen.H, gen.w, gen.h, normal), { srgb: false, repeat }) : null,
  };
}
const hex = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
const hash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---- checkerboard quarry tiles (terracotta + cream), laid diagonally in the world ----
export function floorTiles() {
  const n = makeNoise(11), N = 4;
  const A = hex(0x7c3824), B = hex(0x94492e), GR = hex(0x2a1e18);       // old terracotta in two close shades, dark grout (was terracotta + cream: too cartoon)
  const g = generate(512, 512, (u, v, o) => {
    const tx = Math.floor(u * N), ty = Math.floor(v * N);
    const lx = u * N - tx, ly = v * N - ty;
    const edge = Math.min(lx, 1 - lx, ly, 1 - ly);
    const tile = smooth((edge - 0.018) / 0.035);
    const base = (tx + ty) % 2 === 0 ? A : B;
    const jit = 0.88 + hash2(tx, ty) * 0.2;
    const speck = fbm(n, u, v, 16, 3);
    const stain = fbm(n, u + 0.37, v + 0.11, 4, 3);
    const wear = 0.9 + 0.2 * speck - 0.14 * smooth((stain - 0.52) * 5);
    const k = jit * wear * (0.8 + 0.2 * smooth(edge / 0.16));
    o.r = lerp(GR[0], base[0] * k, tile); o.g = lerp(GR[1], base[1] * k, tile); o.b = lerp(GR[2], base[2] * k, tile);
    o.rough = lerp(0.95, clamp(0.07 + 0.36 * stain + 0.1 * speck, 0.05, 0.5), tile);      // freshly mopped: wet patches mirror the lamps
    o.h = tile * (0.92 + 0.08 * speck);
  });
  return pack(g, { normal: 3.0 });
}

// ---- glossy white subway tiles ----
export function wallTiles() {
  const n = makeNoise(23), NX = 4, NY = 8;
  const W = hex(0xf0e8da), GR = hex(0xa89d8c);
  const g = generate(512, 512, (u, v, o) => {
    const row = Math.floor(v * NY);
    const uu = u * NX + (row % 2) * 0.5;
    const tx = Math.floor(uu), lx = uu - tx, ly = v * NY - row;
    const edge = Math.min(lx * 2, (1 - lx) * 2, ly, 1 - ly);
    const tile = smooth((edge - 0.03) / 0.06);
    const jit = 0.92 + hash2(tx % NX, row) * 0.1;
    const grime = fbm(n, u, v, 4, 4);
    const k = jit * (0.93 + 0.1 * grime);
    o.r = lerp(GR[0], W[0] * k, tile); o.g = lerp(GR[1], W[1] * k, tile); o.b = lerp(GR[2], W[2] * k * 0.99, tile);
    o.rough = lerp(0.9, 0.12 + 0.2 * grime, tile);
    o.h = tile * (0.85 + 0.15 * smooth(edge / 0.3));
  });
  return pack(g, { normal: 2.2 });
}

// ---- brushed stainless steel ----
export function brushedSteel() {
  const n = makeNoise(37);
  const g = generate(256, 256, (u, v, o) => {
    const fine = n(u * 2, v * 64, 64) * 0.5 + n(u * 4 + 7, v * 64 + 9, 64) * 0.5;
    const blot = fbm(n, u, v, 2, 4);
    const scratch = Math.pow(n(u * 16 + 3, v * 16, 16), 6);
    const k = 0.92 + 0.05 * fine + 0.04 * (blot - 0.5);
    o.r = k * 0.98; o.g = k * 0.99; o.b = k * 1.0;
    o.rough = clamp(0.3 + 0.16 * fine + 0.2 * (blot - 0.5) + 0.25 * scratch, 0.18, 0.62);
    o.h = fine * 0.6 + scratch;
  });
  return pack(g, { normal: 0.5 });
}

// ---- white marble with warm veins ----
export function marble() {
  const n = makeNoise(51);
  const g = generate(512, 512, (u, v, o) => {
    const w1 = fbm(n, u, v, 2, 4), w2 = fbm(n, u + 0.5, v + 0.2, 4, 4);
    const x = u * 3 + w1 * 2.2, y = v * 3 + w2 * 2.2;
    let vein = Math.abs(Math.sin((x + y * 0.6) * Math.PI));
    vein = Math.pow(1 - vein, 9);
    let vein2 = Math.pow(1 - Math.abs(Math.sin((x * 0.7 - y * 1.3 + w1 * 3) * Math.PI)), 14) * 0.6;
    const cloud = 0.92 + 0.08 * w2;
    const k = cloud - vein * 0.4 - vein2 * 0.25;
    o.r = 0.95 * k + vein * 0.03; o.g = 0.93 * k; o.b = 0.89 * k - vein * 0.03;
    o.rough = 0.12 + 0.12 * w1;
    o.h = 0.5;
  });
  return pack(g, { normal: 0 });
}

// ---- warm wood (cutting boards, crates, cabinets) ----
export function wood() {
  const n = makeNoise(67);
  const g = generate(256, 512, (u, v, o) => {
    const plank = Math.floor(u * 4), lu = u * 4 - plank;
    const off = hash2(plank, 7) * 10;
    const warp = fbm(n, u, v + off, 2, 3);
    const grain = n(u * 32 + warp * 6, (v + off) * 4, 4) * 0.6 + n(u * 64, (v + off) * 8, 8) * 0.4;
    const seam = smooth(Math.min(lu, 1 - lu) / 0.03);
    const tone = 0.82 + hash2(plank, 3) * 0.3;
    const k = tone * (0.78 + 0.34 * grain) * (0.55 + 0.45 * seam);
    o.r = 0.66 * k; o.g = 0.43 * k; o.b = 0.24 * k;
    o.rough = 0.5 + 0.3 * grain;
    o.h = seam * (0.7 + 0.3 * grain);
  });
  return pack(g, { normal: 1.6 });
}

// ---- soft plaster mottling (multiplied by the wall colour) ----
export function plaster() {
  const n = makeNoise(83);
  const g = generate(256, 256, (u, v, o) => {
    const a = fbm(n, u, v, 2, 5), b = fbm(n, u + 0.3, v + 0.6, 16, 2);
    const k = 0.86 + 0.16 * a + 0.05 * b;
    o.r = k; o.g = k; o.b = k; o.rough = 0.8 + 0.15 * b; o.h = a * 0.6 + b * 0.4;
  });
  return pack(g, { normal: 0.8 });
}

// ---- tiny black & white check (chef trousers) ----
export function checkCloth(c1 = '#16161a', c2 = '#e9e6df', cells = 8) {
  const c = canvas(64, 64), x = c.getContext('2d'), s = 64 / cells;
  for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
    x.fillStyle = (i + j) % 2 ? c1 : c2; x.fillRect(i * s, j * s, s, s);
  }
  return tex(c);
}

// ---- stencilled label (crates, sacks, signs) ----
export function label(text, { w = 256, h = 96, color = '#3a2414', bg = null, font = '900 60px Georgia, serif', border = false } = {}) {
  const c = canvas(w, h), x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
  x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font;
  let size = parseInt(font.match(/(\d+)px/)[1], 10);
  while (x.measureText(text).width > w * 0.88 && size > 8) { size -= 2; x.font = font.replace(/\d+px/, size + 'px'); }
  x.fillText(text, w / 2, h / 2 + 2);
  if (border) { x.strokeStyle = color; x.lineWidth = 5; x.strokeRect(6, 6, w - 12, h - 12); }
  const t = tex(c, { wrap: false });
  return t;
}

// ---- soft round blob (contact shadows, danger markers, glows) ----
export function blob(inner = 0.0, power = 1.6) {
  const s = 128, c = canvas(s, s), x = c.getContext('2d'), d = x.createImageData(s, s);
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
    const r = Math.hypot(i - s / 2 + 0.5, j - s / 2 + 0.5) / (s / 2);
    const a = Math.pow(clamp(1 - (r - inner) / (1 - inner)), power);
    const k = (j * s + i) * 4;
    d.data[k] = 255; d.data[k + 1] = 255; d.data[k + 2] = 255; d.data[k + 3] = a * 255;
  }
  x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

// ---- particle atlas: 4 x 2 cells ----
// 0 soft puff, 1 four-point glint, 2 chunky crumb, 3 ring, 4 streak, 5 comic star, 6 wispy smoke, 7 droplet
export function particleAtlas() {
  const S = 128, c = canvas(S * 4, S * 2), x = c.getContext('2d');
  const n = makeNoise(5);
  const cell = (i, fn) => {
    const ox = (i % 4) * S, oy = Math.floor(i / 4) * S;
    const d = x.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let k = 0; k < S; k++) {
      const u = (k + 0.5) / S * 2 - 1, v = (j + 0.5) / S * 2 - 1;
      const a = clamp(fn(u, v, Math.hypot(u, v), (k + 0.5) / S, (j + 0.5) / S));
      const p = (j * S + k) * 4;
      d.data[p] = 255; d.data[p + 1] = 255; d.data[p + 2] = 255; d.data[p + 3] = a * 255;
    }
    x.putImageData(d, ox, oy);
  };
  cell(0, (u, v, r) => Math.pow(clamp(1 - r), 1.8));
  cell(1, (u, v, r) => {
    const core = Math.pow(clamp(1 - r), 6);
    const ray = Math.pow(clamp(1 - Math.abs(u) * 9), 2) * clamp(1 - Math.abs(v)) + Math.pow(clamp(1 - Math.abs(v) * 9), 2) * clamp(1 - Math.abs(u));
    return core + ray * 0.9;
  });
  cell(2, (u, v, r, a, b) => {
    const wob = 0.72 + 0.2 * n(a * 6, b * 6, 6);
    return clamp((wob - r) * 9);
  });
  cell(3, (u, v, r) => Math.pow(clamp(1 - Math.abs(r - 0.78) / 0.16), 2));
  cell(4, (u, v) => Math.pow(clamp(1 - Math.abs(v) * 5), 2) * Math.pow(clamp(1 - Math.abs(u)), 0.6));
  cell(5, (u, v, r) => {
    const ang = Math.atan2(v, u), k = 0.55 + 0.4 * Math.pow(Math.abs(Math.cos(ang * 2.5)), 6);
    return clamp((k * 0.95 - r) * 14);
  });
  cell(6, (u, v, r, a, b) => {
    const w = fbm(n, a, b, 4, 4);
    return Math.pow(clamp(1 - r), 1.3) * clamp(w * 2.2 - 0.35);
  });
  cell(7, (u, v, r) => clamp((0.62 - Math.hypot(u, v * 1.0 + Math.max(0, -v) * 0.5)) * 8));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
