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

// ---- old hand-made terracotta, 8 x 8 tiles: worn dark ones, pale ones, a few cracked, damp patches that mirror the lamps ----
export function floorTiles() {
  const n = makeNoise(11), N = 8;
  const A = hex(0x7a4c3a), B = hex(0x8a5a40), Cc = hex(0x9a7050), Dk = hex(0x5c3a30), GR = hex(0x3a2c23);
  const g = generate(1024, 1024, (u, v, o) => {
    const wob = (fbm(n, u, v, 8, 2) - 0.5) * 0.005;                      // hand-cut: the joints wander a little
    const uu = u + wob, vv = v - wob;
    const tx = Math.floor(uu * N), ty = Math.floor(vv * N);
    const lx = uu * N - tx, ly = vv * N - ty;
    const edge = Math.min(lx, 1 - lx, ly, 1 - ly);
    const tile = smooth((edge - 0.008) / 0.022);
    const h1 = hash2(tx, ty), h2 = hash2(tx + 13.3, ty + 7.1), h3 = hash2(tx + 3.7, ty + 9.2);
    const speck = fbm(n, u, v, 16, 3);                                   // (the lattice is 64 wide: never ask for a period above 64)
    const stain = fbm(n, u + 0.37, v + 0.11, 8, 3);
    const blot = smooth((fbm(n, u + 0.19, v + 0.83, 4, 3) - 0.42) * 4);   // firing marks: paler, sandier clouds across several tiles
    const fine = n(u * 64, v * 64, 64);
    const pore = hash2(Math.floor(u * 1024), Math.floor(v * 1024)) > 0.965 ? 1 : 0;                                  // pores in the clay (colour only)
    const pit = 0.5 * pore + 0.3 * smooth((n(u * 64 + 3.3, v * 64 + 7.7, 64) - 0.86) * 14);
    const damp = smooth((fbm(n, u + 0.7, v + 0.2, 2, 3) - 0.47) * 7);     // big puddled areas
    // every tile its own clay: red-brown, brown, a few sandy replacements and some almost black with age
    const c1 = h1 < 0.5 ? A : B, mixT = h3 > 0.86 ? 0.75 : 0.3 * blot;
    let br = lerp(c1[0], Cc[0], mixT), bg = lerp(c1[1], Cc[1], mixT), bb = lerp(c1[2], Cc[2], mixT);
    if (h2 < 0.18) { br = lerp(br, Dk[0], 0.7); bg = lerp(bg, Dk[1], 0.7); bb = lerp(bb, Dk[2], 0.7); }
    let crack = 0;
    if (h2 > 0.4 && h2 < 0.53) {
      const w = fbm(n, u, v, 16, 2) - 0.5, sl = (h1 - 0.5) * 2.2;
      crack = 1 - smooth(Math.abs((lx - 0.5) * sl + (ly - 0.5) + w * 0.22 + (h1 - 0.5) * 0.3) / 0.018);
    }
    const chip = smooth((speck - 0.7) * 9) * (1 - smooth(edge / 0.13));   // chipped corners
    const worn = smooth(edge / 0.2);                                      // edges rubbed pale, the middle darker with grease
    const wear = (0.84 + 0.3 * speck - 0.18 * smooth((stain - 0.52) * 5) + 0.2 * (fine - 0.5)) * (1 - 0.3 * pit);
    const k = (0.88 + h1 * 0.22) * wear * (1.08 - 0.12 * worn) * (1 - 0.18 * damp) * (1 - 0.6 * crack) * (1 - 0.35 * chip);
    const gk = 0.8 + 0.4 * speck;
    o.r = lerp(GR[0] * gk, br * k, tile); o.g = lerp(GR[1] * gk, bg * k, tile); o.b = lerp(GR[2] * gk, bb * k, tile);
    o.rough = lerp(0.9 - 0.45 * damp, clamp(0.22 - 0.16 * damp + 0.34 * (stain - 0.5) + 0.14 * speck + 0.5 * crack + 0.3 * chip + 0.35 * pit + (h2 < 0.18 ? 0.08 : 0), 0.07, 0.8), tile);
    o.h = tile * (0.88 + 0.1 * speck + 0.02 * smooth(edge / 0.06) - 0.1 * (pit - 0.5 * pore)) * (1 - 0.6 * crack) * (1 - 0.5 * chip) + (h1 - 0.5) * 0.05 * tile;
  });
  return pack(g, { normal: 2.6 });
}

// ---- old ochre plaster that has fallen away in patches from the brick underneath ----
export function rusticWall(bareAt = 0.405) {
  const n = makeNoise(29), NX = 12, NY = 32;
  const PL = hex(0xd9b88a), PL2 = hex(0xb89260), BR = hex(0x94583c), BR2 = hex(0x6a4030), MO = hex(0x8f7f6a);
  const g = generate(512, 512, (u, v, o) => {
    const big = fbm(n, u, v, 2, 4), med = fbm(n, u + 0.21, v + 0.63, 8, 3), fine = fbm(n, u + 0.5, v + 0.1, 32, 2);
    const m = big + (med - 0.5) * 0.3 + (fine - 0.5) * 0.06;
    const bare = smooth((bareAt - m) / 0.03);
    const lip = smooth((bareAt + 0.045 - m) / 0.045) * (1 - bare);
    const row = Math.floor(v * NY), uu = u * NX + (row % 2) * 0.5, bx = Math.floor(uu), lx = uu - bx, ly = v * NY - row;
    const e = Math.min(Math.min(lx, 1 - lx) * (NY / NX), Math.min(ly, 1 - ly));
    const brick = smooth((e - 0.07) / 0.1);
    const hb = hash2(bx % NX, row), kb = (0.8 + 0.3 * fine) * (hb > 0.86 ? 0.6 : 1);
    const br = lerp(BR2[0], BR[0], hb) * kb, bg = lerp(BR2[1], BR[1], hb) * kb, bb = lerp(BR2[2], BR[2], hb) * kb;
    const cr = lerp(MO[0], br, brick), cg = lerp(MO[1], bg, brick), cb = lerp(MO[2], bb, brick);
    const t = smooth((big - 0.35) * 3), kp = (0.86 + 0.18 * med + 0.08 * fine) * (1 - 0.3 * lip);
    const pr = lerp(PL2[0], PL[0], t) * kp, pg = lerp(PL2[1], PL[1], t) * kp, pb = lerp(PL2[2], PL[2], t) * kp;
    o.r = lerp(pr, cr, bare); o.g = lerp(pg, cg, bare); o.b = lerp(pb, cb, bare);
    o.rough = lerp(0.9, 0.82 + 0.1 * (1 - brick), bare);
    o.h = lerp(0.9 + 0.08 * med + 0.03 * fine - 0.25 * lip, 0.3 + 0.22 * brick + 0.05 * fine, bare);
  });
  return pack(g, { normal: 3.0 });
}

// ---- rough warm limestone blocks (arches, the base of the walls, the oven) ----
export function stoneBlocks() {
  const n = makeNoise(41), NY = 8, NX = 4;
  const S1 = hex(0xb39c7c), S2 = hex(0x8e7a62), MO = hex(0x4e4236);
  const g = generate(512, 512, (u, v, o) => {
    const wob = fbm(n, u, v, 8, 2) - 0.5;
    const vv = v * NY + wob * 0.12, row = Math.floor(vv);
    const uu = u * NX + hash2(row, 3) + wob * 0.06, bx = Math.floor(uu), lx = uu - bx, ly = vv - row;
    const split = hash2(bx % NX, row + 5) > 0.55 ? 0.5 : 0;               // some blocks are two short ones
    const lx2 = split ? (lx < 0.5 ? lx * 2 : (lx - 0.5) * 2) : lx, wx = split ? 0.5 : 1;
    const e = Math.min(Math.min(lx2, 1 - lx2) * wx * (NY / NX), Math.min(ly, 1 - ly));
    const blk = smooth((e - 0.05) / 0.09);
    const hb = hash2((bx % NX) + (split && lx > 0.5 ? 9 : 0), row), grain = fbm(n, u + 0.3, v + 0.7, 16, 3), pit = smooth((fbm(n, u, v + 0.4, 32, 2) - 0.66) * 10);
    const k = (0.78 + 0.3 * hb) * (0.85 + 0.25 * grain) * (1 - 0.3 * pit);
    o.r = lerp(MO[0], lerp(S2[0], S1[0], hb) * k, blk); o.g = lerp(MO[1], lerp(S2[1], S1[1], hb) * k, blk); o.b = lerp(MO[2], lerp(S2[2], S1[2], hb) * k, blk);
    o.rough = lerp(0.95, 0.78 + 0.15 * grain, blk);
    o.h = blk * (0.75 + 0.2 * grain - 0.3 * pit + 0.1 * hb);
  });
  return pack(g, { normal: 3.0 });
}

// ---- dark, dry old timber: wide boards with knots and splits (beams, table frames, counters) ----
export function timber() {
  const n = makeNoise(73);
  const g = generate(256, 512, (u, v, o) => {
    const plank = Math.floor(u * 2), lu = u * 2 - plank;
    const off = hash2(plank, 7) * 10;
    const warp = fbm(n, u, v + off, 2, 3);
    // a knot or two per board
    const kx = 0.3 + hash2(plank, 21) * 0.4, ky = hash2(plank, 33);
    let dv = v - ky; dv -= Math.round(dv);
    const kd = Math.hypot((lu - kx) * 0.5 * 2.2, dv * 2.2), knot = Math.exp(-kd * kd * 160);
    const grain = n(u * 48 + warp * 8 + knot * 6, (v + off) * 4, 4) * 0.6 + n(u * 96, (v + off) * 8, 8) * 0.4;
    const split = Math.pow(n(u * 24 + 5, (v + off) * 2, 2), 9) * 3;
    const seam = smooth(Math.min(lu, 1 - lu) / 0.035);
    const tone = 0.8 + hash2(plank, 3) * 0.3;
    const k = tone * (0.7 + 0.5 * grain) * (0.4 + 0.6 * seam) * (1 - 0.55 * knot) * (1 - clamp(split) * 0.6);
    o.r = 0.56 * k; o.g = 0.455 * k; o.b = 0.36 * k;
    o.rough = 0.62 + 0.25 * grain;
    o.h = seam * (0.6 + 0.4 * grain) * (1 - clamp(split) * 0.7);
  });
  return pack(g, { normal: 2.4 });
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

// ---- an old honed marble work top: grey veins, yellowed stains, knife scratches, flour in the pores, a joint between the slabs ----
export function wornMarble() {
  const n = makeNoise(57), r = mulberry32(571), W = 512;
  // knife scratches and scuffs: drawn as thin lines on a scratch canvas (wrapped at the edges), read back as a field
  const sc = canvas(W, W), sx = sc.getContext('2d'); sx.fillStyle = '#000'; sx.fillRect(0, 0, W, W); sx.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const x0 = r() * W, y0 = r() * W, a = (r() < 0.7 ? (r() - 0.5) * 0.5 : r() * Math.PI), len = 14 + r() * r() * 150, bend = (r() - 0.5) * 16;
    sx.strokeStyle = `rgba(255,255,255,${0.16 + r() * 0.5})`; sx.lineWidth = 0.6 + r() * 1.1;
    for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) { sx.beginPath(); sx.moveTo(x0 + ox, y0 + oy); sx.quadraticCurveTo(x0 + ox + Math.cos(a) * len / 2 - Math.sin(a) * bend, y0 + oy + Math.sin(a) * len / 2 + Math.cos(a) * bend, x0 + ox + Math.cos(a) * len, y0 + oy + Math.sin(a) * len); sx.stroke(); }
  }
  for (let i = 0; i < 26; i++) {      // ring marks left by pots and bowls
    const x0 = r() * W, y0 = r() * W, rr = 9 + r() * 20; sx.strokeStyle = `rgba(255,255,255,${0.1 + r() * 0.16})`; sx.lineWidth = 1.5 + r() * 1.5;
    for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) { sx.beginPath(); sx.arc(x0 + ox, y0 + oy, rr, r() * 3, 3.5 + r() * 2.8); sx.stroke(); }
  }
  const sd = sx.getImageData(0, 0, W, W).data;
  const g = generate(W, W, (u, v, o) => {
    const w1 = fbm(n, u, v, 2, 4), w2 = fbm(n, u + 0.5, v + 0.2, 4, 4), fine = fbm(n, u + 0.3, v + 0.8, 32, 2);
    const x = u * 2 + w1 * 1.9, y = v * 2 + w2 * 1.9;
    const vein = Math.pow(1 - Math.abs(Math.sin((x + y * 0.6) * Math.PI)), 10);
    const vein2 = Math.pow(1 - Math.abs(Math.sin((x * 0.7 - y * 1.3 + w1 * 3) * Math.PI)), 16) * 0.6;
    const stain = smooth((fbm(n, u + 0.11, v + 0.47, 4, 3) - 0.5) * 5);
    const flour = smooth((fbm(n, u + 0.71, v + 0.13, 8, 3) - 0.57) * 7);
    const s = sd[(Math.min(W - 1, Math.floor(v * W)) * W + Math.min(W - 1, Math.floor(u * W))) * 4] / 255;
    const joint = 1 - smooth(Math.min(u, 1 - u) / 0.005);
    const k = (0.9 + 0.1 * w2 - vein * 0.3 - vein2 * 0.18 - 0.1 * stain + 0.05 * (fine - 0.5)) * (1 - 0.6 * joint);
    let cr = 0.80 * k + 0.02 * stain, cg = 0.775 * k, cb = 0.725 * k - 0.045 * stain + vein * 0.02;
    const f = 0.55 * flour * (0.6 + 0.8 * fine);
    cr = lerp(cr, 0.90, f); cg = lerp(cg, 0.885, f); cb = lerp(cb, 0.85, f);
    o.r = cr + s * 0.1; o.g = cg + s * 0.1; o.b = cb + s * 0.1;
    o.rough = clamp(0.3 + 0.22 * w1 + 0.3 * flour + 0.14 * stain + 0.4 * s + 0.4 * joint, 0.22, 0.95);
    o.h = 0.6 + 0.06 * fine - 0.35 * s - 0.6 * joint - 0.08 * vein + 0.05 * flour;
  });
  return pack(g, { normal: 1.8 });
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
/** 8 little pictures, 128 px each. alpha: the shape; red, green: which way its surface leans (smoke only: the shader lights it from above, however it is turned) */
export function particleAtlas() {
  const S = 128, W = S * 4, H = S * 2, D = new Uint8Array(W * H * 4), n = makeNoise(5);
  const put = (i, j, k, a, nx = 0, ny = 0) => { const p = ((H - 1 - (Math.floor(i / 4) * S + j)) * W + (i % 4) * S + k) * 4; D[p] = 127.5 + 127 * nx; D[p + 1] = 127.5 + 127 * ny; D[p + 2] = 255; D[p + 3] = clamp(a) * 255; };
  const cell = (i, fn) => { for (let j = 0; j < S; j++) for (let k = 0; k < S; k++) { const u = (k + 0.5) / S * 2 - 1, v = (j + 0.5) / S * 2 - 1; put(i, j, k, fn(u, v, Math.hypot(u, v), (k + 0.5) / S, (j + 0.5) / S)); } };
  /** a billow: many round heads grown together, soft at the edge */
  const billow = (i, seed, count, spread, soft) => {
    let q = seed; const rnd = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }, B = [[0, 0.04, 0.5]], h = new Float32Array(S * S);
    for (let b = 0; b < count; b++) { const a = b / count * 6.283 + rnd() * 0.8, d = spread * (0.55 + 0.45 * rnd()); B.push([Math.cos(a) * d, Math.sin(a) * d, 0.2 + 0.2 * rnd()]); }
    for (let j = 0; j < S; j++) for (let k = 0; k < S; k++) {
      const a = (k + 0.5) / S, b = (j + 0.5) / S, w = fbm(n, a, b, 4, 4) - 0.5, u = a * 2 - 1 + w * 0.22, v = b * 2 - 1 + (fbm(n, b, a, 4, 4) - 0.5) * 0.22; let s = 0;
      for (const [x, y, r] of B) { const d2 = (u - x) ** 2 + (v - y) ** 2, z = r * r - d2; if (z > 0) s += Math.pow(z, 0.75) * 1.5; }      // (summed, not the tallest: the heads melt into one another)
      h[j * S + k] = s;
    }
    const at = (j, k) => h[Math.min(S - 1, Math.max(0, j)) * S + Math.min(S - 1, Math.max(0, k))];
    for (let j = 0; j < S; j++) for (let k = 0; k < S; k++) {
      const gx = (at(j, k + 2) - at(j, k - 2)) * S / 9, gy = (at(j + 2, k) - at(j - 2, k)) * S / 9, l = Math.hypot(gx, gy, 1), z = at(j, k), e = clamp((1 - Math.hypot((k + 0.5) / S * 2 - 1, (j + 0.5) / S * 2 - 1)) * 5);
      put(i, j, k, (1 - Math.exp(-z * soft)) * e * (0.8 + 0.2 * fbm(n, k / S, j / S, 8, 3)), -gx / l, gy / l);
    }
  };
  billow(0, 4711, 7, 0.4, 3.2);
  cell(1, (u, v, r) => {
    const core = Math.pow(clamp(1 - r), 6);
    const ray = Math.pow(clamp(1 - Math.abs(u) * 9), 2) * clamp(1 - Math.abs(v)) + Math.pow(clamp(1 - Math.abs(v) * 9), 2) * clamp(1 - Math.abs(u));
    return core + ray * 0.9;
  });
  // a crumb, a bit of crockery: a chip with corners and four planes, each turned another way (rg: where the plane looks)
  { const C = [[-0.82, -0.2], [-0.3, -0.78], [0.42, -0.6], [0.86, 0.06], [0.36, 0.5], [-0.38, 0.72]], m = [0.08, -0.02], N = [[-0.75, -0.35], [-0.05, -0.85], [0.7, -0.3], [0.62, 0.45], [0.05, 0.8], [-0.7, 0.4]];
    for (let j = 0; j < S; j++) for (let k = 0; k < S; k++) {
      const u = (k + 0.5) / S * 2 - 1, v = (j + 0.5) / S * 2 - 1; let e = 9, f = 0, best = -9;
      for (let q = 0; q < 6; q++) {
        const A = C[q], B = C[(q + 1) % 6], L = Math.hypot(B[0] - A[0], B[1] - A[1]); e = Math.min(e, ((B[0] - A[0]) * (v - A[1]) - (B[1] - A[1]) * (u - A[0])) / L);
        const mx = (A[0] + B[0]) / 2 - m[0], my = (A[1] + B[1]) / 2 - m[1], l = Math.hypot(mx, my), w = ((u - m[0]) * mx + (v - m[1]) * my) / (l * l); if (w > best) { best = w; f = q; }
      }
      const top = best < 0.42 ? 0.18 : 1, nn = N[f]; put(2, j, k, clamp(e * 26 + 0.5), nn[0] * top, -nn[1] * top);
    } }
  cell(3, (u, v, r) => Math.pow(clamp(1 - Math.abs(r - 0.78) / 0.16), 2));
  cell(4, (u, v) => Math.pow(clamp(1 - Math.abs(v) * 5), 2) * Math.pow(clamp(1 - Math.abs(u)), 0.6));
  cell(5, (u, v, r) => {
    const ang = Math.atan2(v, u), k = 0.55 + 0.4 * Math.pow(Math.abs(Math.cos(ang * 2.5)), 6);
    return clamp((k * 0.95 - r) * 14);
  });
  billow(6, 90210, 11, 0.5, 2.0);
  cell(7, (u, v, r) => Math.pow(clamp(1 - r), 1.8));          // a soft round glow (light: it has no surface)
  const t = new THREE.DataTexture(D, W, H, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  return t;
}

// ---- the trattoria atlas: everything with lettering or a printed pattern lives on one 1024 canvas ----
// cells are [x, y, w, h] in canvas pixels (y down)
export const ATLAS = {
  size: 1024,
  farina: [0, 0, 256, 320], semola: [256, 0, 256, 320], pomodori: [512, 0, 512, 192], limoni: [512, 192, 512, 192],
  chalk: [0, 320, 384, 512], towel: [384, 320, 128, 256], burlap: [512, 384, 256, 256], gingham: [768, 384, 256, 256],
  planks: [512, 640, 512, 192], rind: [0, 832, 512, 96], paste: [512, 832, 256, 192], olio: [768, 832, 256, 192], wicker: [384, 576, 128, 256],
};
export function trattoriaAtlas() {
  const S = ATLAS.size, c = canvas(S, S), x = c.getContext('2d'), r = mulberry32(977);
  const serif = 'Georgia, "Times New Roman", serif';
  const speckle = (cx, cy, w, h, count, cols, a = 0.25, sz = 2) => { for (let i = 0; i < count; i++) { x.fillStyle = cols[(r() * cols.length) | 0]; x.globalAlpha = a * r(); x.fillRect(cx + r() * w, cy + r() * h, 1 + r() * sz, 1 + r() * sz); } x.globalAlpha = 1; };
  const burlap = ([cx, cy, w, h], base = '#b8976a') => {
    x.fillStyle = base; x.fillRect(cx, cy, w, h);
    for (let i = 0; i < w; i += 3) { x.fillStyle = r() < 0.5 ? 'rgba(70,48,24,0.32)' : 'rgba(235,215,170,0.2)'; x.fillRect(cx + i + (r() < 0.3 ? 1 : 0), cy, 1, h); }
    for (let j = 0; j < h; j += 3) { x.fillStyle = r() < 0.5 ? 'rgba(60,40,20,0.34)' : 'rgba(240,222,180,0.2)'; x.fillRect(cx, cy + j + (r() < 0.3 ? 1 : 0), w, 1); }
    speckle(cx, cy, w, h, 900, ['#5a4024', '#e0c890', '#8a6a40'], 0.4);
    const g = x.createRadialGradient(cx + w / 2, cy + h / 2, h * 0.2, cx + w / 2, cy + h / 2, h * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(40,24,10,0.45)'); x.fillStyle = g; x.fillRect(cx, cy, w, h);
  };
  const stencil = (lines, cx, cy, col = 'rgba(38,26,16,0.88)') => {
    x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const [t, dy, font] of lines) { x.font = font; x.fillText(t, cx, cy + dy); }
  };
  const wheat = (cx, cy, s, col = 'rgba(38,26,16,0.8)') => {
    x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 2 * s; x.beginPath(); x.moveTo(cx - 34 * s, cy + 16 * s); x.quadraticCurveTo(cx, cy + 4 * s, cx + 36 * s, cy - 14 * s); x.stroke();
    for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) { x.save(); x.translate(cx - 6 * s + i * 8 * s, cy + 3 * s - i * 3.2 * s); x.rotate(-0.4 + sd * 0.75); x.beginPath(); x.ellipse(5 * s, 0, 7 * s, 2.6 * s, 0, 0, 7); x.fill(); x.restore(); }
  };
  { // FARINA TIPO "00"
    const C = ATLAS.farina; burlap(C);
    x.strokeStyle = 'rgba(150,40,28,0.7)'; x.lineWidth = 5; x.beginPath(); x.moveTo(C[0] + 24, C[1] + 66); x.lineTo(C[0] + C[2] - 24, C[1] + 66); x.moveTo(C[0] + 24, C[1] + 262); x.lineTo(C[0] + C[2] - 24, C[1] + 262); x.stroke();
    stencil([['FARINA', -48, `900 50px ${serif}`], ['TIPO “00”', 6, `900 44px ${serif}`]], C[0] + C[2] / 2, C[1] + 160);
    wheat(C[0] + C[2] / 2, C[1] + 218, 1.1);
  }
  { // SEMOLA DI GRANO DURO
    const C = ATLAS.semola; burlap(C, '#c0a074');
    stencil([['SEMOLA', -56, `900 46px ${serif}`], ['di GRANO DURO', -10, `900 26px ${serif}`], ['rimacinata', 26, `italic 700 24px ${serif}`], ['25 kg', 84, `900 30px ${serif}`]], C[0] + C[2] / 2, C[1] + 160);
    x.strokeStyle = 'rgba(38,26,16,0.75)'; x.lineWidth = 3; x.strokeRect(C[0] + 30, C[1] + 60, C[2] - 60, 150);
  }
  burlap(ATLAS.burlap, '#b08c5e');
  const planks = ([cx, cy, w, h], n = 3, base = [168, 122, 74]) => {
    const ph = h / n;
    for (let i = 0; i < n; i++) {
      const k = 0.82 + r() * 0.3; x.fillStyle = `rgb(${base[0] * k | 0},${base[1] * k | 0},${base[2] * k | 0})`; x.fillRect(cx, cy + i * ph, w, ph);
      for (let j = 0; j < 46; j++) { x.fillStyle = r() < 0.6 ? 'rgba(70,40,16,0.16)' : 'rgba(255,230,180,0.1)'; x.fillRect(cx, cy + i * ph + r() * ph, w, 1 + r() * 1.5); }
      x.fillStyle = 'rgba(30,16,6,0.75)'; x.fillRect(cx, cy + (i + 1) * ph - 5, w, 5);
      x.fillStyle = 'rgba(255,235,190,0.14)'; x.fillRect(cx, cy + i * ph, w, 2);
      for (const nx of [10, w - 14]) { x.fillStyle = 'rgba(30,24,20,0.8)'; x.beginPath(); x.arc(cx + nx, cy + i * ph + ph / 2 - 2, 2.6, 0, 7); x.fill(); }
    }
    speckle(cx, cy, w, h, 500, ['#4a2c12', '#e2c08a'], 0.3, 3);
  };
  const tomatoArt = (cx, cy, s) => {
    for (const [dx, dy, rr] of [[-16, 6, 18], [14, 8, 17], [0, -10, 16]]) { x.fillStyle = 'rgba(176,36,22,0.9)'; x.beginPath(); x.arc(cx + dx * s, cy + dy * s, rr * s, 0, 7); x.fill(); x.fillStyle = 'rgba(40,90,30,0.9)'; x.beginPath(); x.ellipse(cx + dx * s, cy + (dy - rr * 0.8) * s, 7 * s, 3 * s, 0, 0, 7); x.fill(); }
  };
  { const C = ATLAS.pomodori; planks(C); tomatoArt(C[0] + 78, C[1] + 100, 1.25);
    stencil([['Pomodori', -30, `italic 900 62px ${serif}`], ['di Sicilia', 34, `italic 900 54px ${serif}`]], C[0] + 308, C[1] + 96, 'rgba(120,26,16,0.9)'); }
  { const C = ATLAS.limoni; planks(C, 3, [176, 134, 84]);
    for (const [dx, dy] of [[0, 0], [30, 14]]) { x.fillStyle = 'rgba(214,170,30,0.92)'; x.beginPath(); x.ellipse(C[0] + 62 + dx, C[1] + 86 + dy, 26, 18, -0.4, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(50,100,36,0.9)'; x.beginPath(); x.ellipse(C[0] + 100, C[1] + 66, 20, 8, -0.7, 0, 7); x.fill();
    stencil([['LIMONI', -30, `900 58px ${serif}`], ['di Sorrento', 32, `italic 900 46px ${serif}`]], C[0] + 318, C[1] + 96, 'rgba(34,60,28,0.9)'); }
  { const C = ATLAS.olio; planks(C, 3, [160, 116, 70]);
    stencil([['Olio', -44, `italic 900 54px ${serif}`], ["d'Oliva", 6, `italic 900 46px ${serif}`], ['EXTRA VERGINE', 56, `900 22px ${serif}`]], C[0] + C[2] / 2, C[1] + 92, 'rgba(40,58,22,0.9)'); }
  planks(ATLAS.planks, 3, [150, 108, 66]);
  { // chalkboard menu
    const C = ATLAS.chalk; x.fillStyle = '#1c2320'; x.fillRect(C[0], C[1], C[2], C[3]);
    for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(230,235,225,${0.02 + r() * 0.035})`; x.lineWidth = 6 + r() * 26; x.beginPath(); const yy = C[1] + r() * C[3]; x.moveTo(C[0] + r() * 80, yy); x.lineTo(C[0] + C[2] - r() * 80, yy + (r() - 0.5) * 60); x.stroke(); }
    const script = '"Segoe Script", "Brush Script MT", "Snell Roundhand", "Apple Chancery", cursive';
    stencil([['Trattoria', -196, `italic 700 62px ${script}`], ['da Luigi', -138, `italic 700 54px ${script}`]], C[0] + C[2] / 2, C[1] + C[3] / 2, 'rgba(244,240,226,0.95)');
    x.strokeStyle = 'rgba(244,240,226,0.8)'; x.lineWidth = 3; x.beginPath(); x.moveTo(C[0] + 70, C[1] + 158); x.quadraticCurveTo(C[0] + C[2] / 2, C[1] + 146, C[0] + C[2] - 70, C[1] + 158); x.stroke();
    const menu = ['Pasta Fresca', 'Ragù di Cinghiale', 'Ossobuco', 'Saltimbocca', 'Parmigiana', 'Cacio e Pepe', 'Tiramisù'];
    menu.forEach((m, i) => stencil([[m, 0, `italic 600 34px ${script}`]], C[0] + C[2] / 2 + (r() - 0.5) * 14, C[1] + 198 + i * 43, i === 6 ? 'rgba(248,214,150,0.92)' : 'rgba(238,236,224,0.9)'));
    speckle(C[0], C[1], C[2], C[3], 1400, ['#e8ece4'], 0.22, 1.5);
  }
  { // kitchen towel: cream linen with red stripes
    const C = ATLAS.towel; x.fillStyle = '#e9dfc8'; x.fillRect(C[0], C[1], C[2], C[3]);
    for (let i = 0; i < C[2]; i += 2) { x.fillStyle = `rgba(120,100,70,${0.05 + r() * 0.08})`; x.fillRect(C[0] + i, C[1], 1, C[3]); }
    for (let j = 0; j < C[3]; j += 2) { x.fillStyle = `rgba(255,250,235,${0.05 + r() * 0.1})`; x.fillRect(C[0], C[1] + j, C[2], 1); }
    for (const [u0, w] of [[0.14, 0.05], [0.22, 0.02], [0.76, 0.02], [0.81, 0.05]]) { x.fillStyle = 'rgba(176,34,28,0.86)'; x.fillRect(C[0] + u0 * C[2], C[1], w * C[2], C[3]); }
    for (const [v0, w] of [[0.08, 0.02], [0.9, 0.02]]) { x.fillStyle = 'rgba(176,34,28,0.6)'; x.fillRect(C[0], C[1] + v0 * C[3], C[2], w * C[3]); }
  }
  { // red and white gingham
    const C = ATLAS.gingham, n = 8, s = C[2] / n; x.fillStyle = '#efe7d6'; x.fillRect(C[0], C[1], C[2], C[3]);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (i % 2) + (j % 2); if (k) { x.fillStyle = k === 2 ? 'rgba(170,30,26,0.92)' : 'rgba(196,60,50,0.55)'; x.fillRect(C[0] + i * s, C[1] + j * s, s, s); } }
    speckle(C[0], C[1], C[2], C[3], 600, ['#fff8e6', '#5a1a14'], 0.2);
  }
  { // parmesan rind with the pin-dot lettering, and the crumbly straw-coloured paste
    const C = ATLAS.rind; x.fillStyle = '#c59a4c'; x.fillRect(C[0], C[1], C[2], C[3]);
    const g = x.createLinearGradient(0, C[1], 0, C[1] + C[3]); g.addColorStop(0, 'rgba(90,56,16,0.35)'); g.addColorStop(0.2, 'rgba(0,0,0,0)'); g.addColorStop(0.8, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(70,40,10,0.5)'); x.fillStyle = g; x.fillRect(C[0], C[1], C[2], C[3]);
    x.fillStyle = 'rgba(96,62,20,0.6)'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 19px ${serif}`;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) x.fillText(j % 2 ? 'REGGIANO · PARMIGIANO' : 'PARMIGIANO · REGGIANO', C[0] + 86 + i * 172 + (j % 2) * 20, C[1] + 22 + j * 27);
    speckle(C[0], C[1], C[2], C[3], 700, ['#7a5218', '#f0d090'], 0.3);
    const D = ATLAS.paste; x.fillStyle = '#e6cf86'; x.fillRect(D[0], D[1], D[2], D[3]);
    speckle(D[0], D[1], D[2], D[3], 2600, ['#fff3c0', '#c9a850', '#f4e3a4', '#b8963c'], 0.5, 4);
  }
  { // wicker
    const C = ATLAS.wicker; x.fillStyle = '#8a5f30'; x.fillRect(C[0], C[1], C[2], C[3]);
    for (let j = 0; j < C[3]; j += 8) for (let i = 0; i < C[2]; i += 16) { const o2 = (j / 8) % 2 ? 8 : 0; x.fillStyle = r() < 0.5 ? '#b98a4c' : '#a67840'; x.fillRect(C[0] + i + o2, C[1] + j, 9, 6); x.fillStyle = 'rgba(40,22,8,0.55)'; x.fillRect(C[0] + i + o2, C[1] + j + 6, 16, 2); }
  }
  const t = tex(c, { wrap: false });
  return t;
}
