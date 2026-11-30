// "La Sala": the dining room north of the swing doors. Parquet, white cloths that hang low enough to make tunnels for a
// mouse, bentwood chairs, candles, tall windows at dusk and the front door at the far end.
import * as THREE from 'three';
import { Builder, TBuilder, G, VPBR, VPBR_DS, patchEnv } from '../engine/pbr.js';
import * as TX from '../engine/textures.js';
import * as PR from './props.js';
import { Human, HP } from './human.js';

export const DR = { x0: 19.4, x1: 104.6, z0: 138.35, z1: 492, h: 46, doorX: 68, doorW: 13, doorH: 30 };
const H = Math.PI / 2, PI = Math.PI;
export const TABLE_H = 10.9, HEM = 5.0, SEAT_H = 6.4;

// ---------------------------------------------------------------- drapery
const drapeCache = new Map();
/** a round cloth skirt with real folds: top ring radius R at y = 0, hem at y = -drop */
function drapeGeo(R, drop, folds = 11, seg = 48) {
  const key = `${R},${drop},${folds}`; if (drapeCache.has(key)) return drapeCache.get(key);
  const rows = 5, pos = [], idx = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * PI * 2, w = Math.sin(a * folds) * 0.6 + Math.sin(a * folds * 2 + 1.3) * 0.25;
      const r = R + t * 0.5 + w * 0.55 * Math.sqrt(t);
      pos.push(Math.cos(a) * r, -t * drop + (j === rows ? Math.sin(a * folds + 0.6) * 0.18 : 0), Math.sin(a) * r);
    }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  drapeCache.set(key, g); return g;
}
/** a straight hanging side of a cloth: along x (length len), hanging from y = 0 to -drop, folds bulging along z */
function stripGeo(len, drop, folds = 9) {
  const key = `s${len},${drop},${folds}`; if (drapeCache.has(key)) return drapeCache.get(key);
  const rows = 4, seg = Math.max(12, Math.round(len * 1.6)), pos = [], idx = [];
  for (let j = 0; j <= rows; j++) { const t = j / rows; for (let i = 0; i <= seg; i++) { const u = i / seg; const w = Math.sin(u * folds * PI * 2) * 0.6 + Math.sin(u * folds * 4.3 + 1) * 0.25; pos.push((u - 0.5) * len, -t * drop + (j === rows ? Math.sin(u * folds * 6.3) * 0.15 : 0), t * 0.35 + w * 0.5 * Math.sqrt(t)); } }
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  drapeCache.set(key, g); return g;
}
const LINEN = { color: 0xd9d2c4, color2: 0xf6f2ea, rough: 0.9 }, UNDER = { color: 0x4a0f16, color2: 0x7c1c24, rough: 0.92 };
const WALNUT = 0x4a2c1a, WALNUT2 = 0x6a4126;

// ---------------------------------------------------------------- furniture
function chair(b, x, z, ry, tint = WALNUT) {
  b.push([x, 0, z], [0, ry, 0]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(G.cyl(0.36, 0.26, SEAT_H, 8), { pos: [sx * 2.6, SEAT_H / 2, sz * 2.5], rot: [sz * -0.05, 0, sx * 0.05], color: tint, rough: 0.45 });
  b.add(G.rbox(6.4, 0.7, 6.2, 0.3, 1), { pos: [0, SEAT_H, 0], color: tint, color2: WALNUT2, rough: 0.5 });
  b.add(G.rbox(5.6, 0.5, 5.4, 0.25, 1), { pos: [0, SEAT_H + 0.5, 0.1], color: 0x7a1f1c, color2: 0x9a2b25, rough: 0.85 });
  for (const sx of [-1, 1]) b.add(G.cyl(0.3, 0.34, 9.2, 8), { pos: [sx * 2.7, SEAT_H + 4.5, -2.9], rot: [-0.1, 0, 0], color: tint, rough: 0.45 });
  b.add(G.rbox(6.2, 1.5, 0.6, 0.25, 1), { pos: [0, SEAT_H + 8.6, -3.35], color: tint, color2: WALNUT2, rough: 0.45 });
  b.add(G.rbox(5.4, 0.9, 0.5, 0.2, 1), { pos: [0, SEAT_H + 5.2, -3.05], color: tint, rough: 0.45 });
  for (const sx of [-1.4, 0, 1.4]) b.add(G.box(0.5, 3.0, 0.3), { pos: [sx, SEAT_H + 6.9, -3.2], rot: [-0.1, 0, 0], color: tint, rough: 0.5 });
  b.pop();
}
function wineGlass(b, x, y, z, wine = true) {
  b.add(G.cyl(0.42, 0.5, 0.06, 10), { pos: [x, y + 0.03, z], color: 0xdfe9ee, rough: 0.08, metal: 0.6 });
  b.add(G.cyl(0.05, 0.05, 0.95, 6), { pos: [x, y + 0.5, z], color: 0xdfe9ee, rough: 0.08, metal: 0.6 });
  b.add(G.cyl(0.46, 0.2, 0.95, 12), { pos: [x, y + 1.42, z], color: wine ? 0x5a0d16 : 0xdfe9ee, color2: 0xe6eff3, rough: 0.06, metal: 0.55 });
}
function candle(b, x, y, z) {
  b.add(G.cyl(0.5, 0.62, 0.3, 10), { pos: [x, y + 0.15, z], color: 0xc9a14a, rough: 0.3, metal: 1 });
  b.add(G.cyl(0.2, 0.2, 1.7, 8), { pos: [x, y + 1.1, z], color: 0xf3ead6, rough: 0.6 });
  b.add(G.sphere(0.2, 8, 6), { pos: [x, y + 2.2, z], scale: [0.8, 1.9, 0.8], color: 0xffc070, rough: 1, emit: 14 });
}
function setting(b, cx, cz, r, n, seed, a0 = 0, plain = false) {
  const y = TABLE_H + 0.42;
  candle(b, cx + 0.3, y, cz - 0.2);
  PR.bottle(b, cx - 1.3, y, cz + 0.9, { h: 4.3, color: seed % 2 ? PR.C.wine : PR.C.glassG });
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * PI * 2, px = cx + Math.sin(a) * r * 0.62, pz = cz + Math.cos(a) * r * 0.62;
    if (plain) PR.plate(b, px, y, pz, { r: 1.7 }); else if ((i + seed) % 3 === 0) PR.pizza(b, px, y, pz, 0.8, seed + i); else if ((i + seed) % 3 === 1) PR.pastaDish(b, px, y, pz, 0.85, seed + i); else PR.plate(b, px, y, pz, { r: 1.7 });
    wineGlass(b, cx + Math.sin(a + 0.55) * r * 0.5, y, cz + Math.cos(a + 0.55) * r * 0.5, (i + seed) % 2 === 0);
  }
}
/** round pedestal table with a floor-skimming cloth */
function roundTable(b, cl, x, z, R = 8, seed = 0) {
  b.add(G.cyl(0.5, 0.5, TABLE_H, 10), { pos: [x, TABLE_H / 2, z], color: 0x2a211c, rough: 0.4, metal: 0.6 });
  b.add(G.cyl(0.55, 0.95, 0.5, 14), { pos: [x, 0.25, z], color: 0x2a211c, rough: 0.4, metal: 0.6 });
  b.add(G.cyl(R, R, 0.5, 30), { pos: [x, TABLE_H, z], color: 0x3a2618, rough: 0.6 });
  cl.add(G.cyl(R + 0.28, R + 0.28, 0.16, 30), { pos: [x, TABLE_H + 0.33, z], ...LINEN, color: 0xf6f2ea });
  cl.add(drapeGeo(R + 0.2, TABLE_H + 0.3 - HEM, 9 + (seed % 4)), { pos: [x, TABLE_H + 0.3, z], rot: [0, seed * 1.7, 0], ...UNDER });
  cl.add(drapeGeo(R + 0.34, 3.3, 7 + (seed % 3), 40), { pos: [x, TABLE_H + 0.4, z], rot: [0, seed * 0.9, 0], ...LINEN });
}
/** rectangular table (w along x, d along z) on four corner legs, cloth hanging on all sides */
function rectTable(b, cl, x, z, w, d, { hem = HEM, bars = false } = {}) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(G.cyl(0.42, 0.32, TABLE_H, 8), { pos: [x + sx * (w / 2 - 0.9), TABLE_H / 2, z + sz * (d / 2 - 0.9)], color: WALNUT, rough: 0.45 });
  b.add(G.box(w, 0.5, d), { pos: [x, TABLE_H, z], color: 0x3a2618, rough: 0.6 });
  b.add(G.box(w - 1.2, 1.1, d - 1.2), { pos: [x, TABLE_H - 0.8, z], color: WALNUT, rough: 0.5 });
  cl.add(G.box(w + 0.5, 0.16, d + 0.5), { pos: [x, TABLE_H + 0.33, z], ...LINEN, color: 0xf6f2ea });
  const drop = TABLE_H + 0.4 - hem;
  for (const [dr, off, col] of [[drop, 0.2, UNDER], [3.2, 0.3, LINEN]]) {
    cl.add(stripGeo(w + 0.5, dr, Math.round(w / 3.2)), { pos: [x, TABLE_H + 0.4, z + d / 2 + off], ...col });
    cl.add(stripGeo(w + 0.5, dr, Math.round(w / 3.2)), { pos: [x, TABLE_H + 0.4, z - d / 2 - off], rot: [0, PI, 0], ...col });
    cl.add(stripGeo(d + 0.5, dr, Math.round(d / 3.2)), { pos: [x + w / 2 + off, TABLE_H + 0.4, z], rot: [0, H, 0], ...col });
    cl.add(stripGeo(d + 0.5, dr, Math.round(d / 3.2)), { pos: [x - w / 2 - off, TABLE_H + 0.4, z], rot: [0, -H, 0], ...col });
  }
}

// ---------------------------------------------------------------- the diners
const SKINS = [0xf0c9b0, 0xe6b494, 0xcc9773, 0xf5d0b6, 0xb9805c, 0xedc2a2], HAIRS = [0x15100d, 0x4a2c16, 0x8a8782, 0x6b3a1a, 0x23150e, 0xb08a4a, 0x2a1a12];
const SUITS = [[0x7a1f24, 0x1c1c20], [0x23324f, 0x1b1d24], [0x3f5a45, 0x2a2622], [0xd9d2c4, 0x3a3f4a], [0x5a2f52, 0x1c1a20], [0x8a5a2e, 0x2b2622], [0x1f4f5a, 0x1b1d24], [0xb8a27a, 0x4a3a2c]];
export function makeDiner(game, i, o = {}) {
  const suit = SUITS[i % SUITS.length], body = ['waiter', 'cookSlim', 'cookStout'][(i * 7 + 1) % 3];
  const h = new Human(game.app.models, {
    body, head: 'waiter', scale: 0.93 + ((i * 37) % 9) * 0.011, skin: SKINS[i % SKINS.length], iris: [0x4a2d16, 0x3a5a36, 0x3d6f8f][i % 3], buttons: null,
    palette: { jacket: suit[0], trim: suit[0], apron: suit[1], trousers: suit[1], hair: HAIRS[(i * 3) % HAIRS.length], hat: HAIRS[(i * 3) % HAIRS.length] }, ...o,
  });
  h.setLod(true); h.setShadows(false); game.scene.add(h.root);
  h.seat = { t0: i * 1.7, talk: 0.4 + ((i * 13) % 5) * 0.12, headY: 0, k: 1.5, mood: i % 3 };
  return h;
}
/** the sitting pose: hips on the seat, thighs forward, shins down, forearms on the table, idle chatter */
export function sitPose(h, t) {
  const p = h.pose, s = h.seat, sc = h.opt.scale, tt = t + s.t0;
  HP.stand(p, tt, 0);
  p.y = (SEAT_H + 2.0) / sc - h.HIP; p.lean = -0.04; p.bend = 0.14 + 0.03 * Math.sin(tt * 0.7);
  p.lLp = 1.47; p.lRp = 1.47; p.lLk = s.k; p.lRk = s.k + 0.08; p.lLa = s.k - 1.47; p.lRa = s.k - 1.39; p.lLs = 0.1; p.lRs = 0.1;
  const g = Math.max(0, Math.sin(tt * 0.9)) * Math.max(0, Math.sin(tt * 0.23 + s.mood));
  p.aLp = 0.72; p.aLe = 1.28; p.aLa = 0.12; p.aRp = 0.72 + 0.5 * g; p.aRe = 1.28 + 0.5 * g; p.aRa = 0.12 + 0.2 * g; p.gripR = 0.5; p.gripL = 0.3;
  p.headY = s.headY + 0.22 * Math.sin(tt * 0.5); p.headP = 0.08 + 0.05 * Math.sin(tt * 0.8 + 1); p.headR = 0.05 * Math.sin(tt * 0.6);
  p.mouth = s.talk * Math.max(0, Math.sin(tt * 7.3)) * Math.max(0, Math.sin(tt * 0.8)) * 0.8 + 0.05; p.brow = -0.15 + 0.2 * Math.sin(tt * 0.4); p.twist = 0.1 * Math.sin(tt * 0.33);
  return p;
}

// ---------------------------------------------------------------- the room
/**
 * plan: { tables: [{ kind: 'round'|'rect', x, z, R | (w, d), seats: [{ a | (x, z, ry), diner: bool|opts }], hem }], keepClear(x, z) -> bool }
 */
export function buildDining(game, plan) {
  const root = new THREE.Group(); root.name = 'dining';
  const D = DR, b = new Builder(), tp = new Builder(), cl = new Builder(), glow = new Builder();
  const std = (maps, o = {}) => patchEnv(new THREE.MeshStandardMaterial({ ...maps, roughness: 1, metalness: 0, ...o }));
  const mFloor = std(TX.wood(), { color: 0x7d5a40, envMapIntensity: 0.6, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6 });
  const mWall = std(TX.plaster(), { color: 0xc98f62, envMapIntensity: 0.25 });
  const mCeil = std(TX.plaster(), { color: 0x4a3324, envMapIntensity: 0.12 });
  const tF = new TBuilder(1 / 7), tW = new TBuilder(1 / 30), tC = new TBuilder(1 / 30);
  const wallN = (tb, x0, x1, y0, y1, z) => tb.add(G.plane(1, 1), { pos: [(x0 + x1) / 2, (y0 + y1) / 2, z], scale: [x1 - x0, y1 - y0, 1] });
  const wallS = (tb, x0, x1, y0, y1, z) => tb.add(G.plane(1, 1), { pos: [(x0 + x1) / 2, (y0 + y1) / 2, z], rot: [0, PI, 0], scale: [x1 - x0, y1 - y0, 1] });
  const wallW = (tb, z0, z1, y0, y1, x) => tb.add(G.plane(1, 1), { pos: [x, (y0 + y1) / 2, (z0 + z1) / 2], rot: [0, H, 0], scale: [z1 - z0, y1 - y0, 1] });
  const wallE = (tb, z0, z1, y0, y1, x) => tb.add(G.plane(1, 1), { pos: [x, (y0 + y1) / 2, (z0 + z1) / 2], rot: [0, -H, 0], scale: [z1 - z0, y1 - y0, 1] });
  tF.add(G.plane(1, 1), { pos: [(D.x0 + D.x1) / 2, 0.012, (D.z0 + D.z1) / 2], rot: [-H, 0, 0], scale: [D.x1 - D.x0, D.z1 - D.z0, 1] });
  tC.add(G.plane(1, 1), { pos: [(D.x0 + D.x1) / 2, D.h, (D.z0 + D.z1) / 2], rot: [H, 0, 0], scale: [D.x1 - D.x0, D.z1 - D.z0, 1] });
  const WAIN = 12.5;
  // kitchen-side wall with the swing-door opening (52..72, 30 high)
  wallN(tW, D.x0, 52, WAIN, D.h, D.z0); wallN(tW, 72, D.x1, WAIN, D.h, D.z0); wallN(tW, 52, 72, 30, D.h, D.z0);
  // street-side wall with the front door
  const dx0 = D.doorX - D.doorW / 2, dx1 = D.doorX + D.doorW / 2;
  wallS(tW, D.x0, dx0, WAIN, D.h, D.z1); wallS(tW, dx1, D.x1, WAIN, D.h, D.z1); wallS(tW, dx0, dx1, D.doorH, D.h, D.z1);
  wallW(tW, D.z0, D.z1, WAIN, D.h, D.x0); wallE(tW, D.z0, D.z1, WAIN, D.h, D.x1);
  // wainscot, skirting and chair rail in dark walnut
  const panel = (x0, x1, z0, z1) => {
    const w = Math.abs(x1 - x0), d = Math.abs(z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    tp.add(G.box(Math.max(w, 0.5), WAIN, Math.max(d, 0.5)), { pos: [cx, WAIN / 2, cz], color: 0x3a2216, color2: 0x56331f, rough: 0.5 });
    tp.add(G.box(Math.max(w, 0.9), 0.7, Math.max(d, 0.9)), { pos: [cx, WAIN, cz], color: 0x5c3822, rough: 0.4 });
    tp.add(G.box(Math.max(w, 0.8), 1.4, Math.max(d, 0.8)), { pos: [cx, 0.7, cz], color: 0x2a1810, rough: 0.5 });
  };
  panel(D.x0, D.x0, D.z0, D.z1); panel(D.x1, D.x1, D.z0, D.z1);
  panel(D.x0, 52, D.z0, D.z0); panel(72, D.x1, D.z0, D.z0); panel(D.x0, dx0, D.z1, D.z1); panel(dx1, D.x1, D.z1, D.z1);
  // door frames
  for (const [x0, x1, z, hh] of [[52, 72, D.z0 + 0.1, 30], [dx0, dx1, D.z1 - 0.1, D.doorH]]) {
    for (const x of [x0 - 0.6, x1 + 0.6]) tp.add(G.box(1.6, hh + 1.2, 1.2), { pos: [x, (hh + 1.2) / 2, z], color: 0x3a2216, color2: 0x5c3822, rough: 0.45 });
    tp.add(G.box(x1 - x0 + 2.8, 1.8, 1.4), { pos: [(x0 + x1) / 2, hh + 0.9, z], color: 0x4a2c1a, rough: 0.45 });
  }
  // ceiling beams + hanging lamps down the middle
  for (let z = D.z0 + 16; z < D.z1; z += 32) tp.add(G.box(D.x1 - D.x0, 2.4, 2.6), { pos: [(D.x0 + D.x1) / 2, D.h - 1.2, z], color: 0x2e1c12, rough: 0.7 });
  for (let z = D.z0 + 32, i = 0; z < D.z1 - 10; z += 44, i++) {
    for (const x of [44, 80]) {
      tp.add(G.cyl(0.12, 0.12, 10, 6), { pos: [x, D.h - 5, z], color: 0x1c1512, rough: 0.5, metal: 0.8 });
      tp.add(G.cone(3.6, 2.6, 20), { pos: [x, D.h - 10.6, z], color: 0x2f6b46, rough: 0.35, metal: 0.3 });
      glow.add(G.sphere(1.25, 14, 10), { pos: [x, D.h - 12, z], color: 0xffd9a0, rough: 1, emit: 9 });
    }
    game.app.lights.addPractical(62, 27, z, 0xffbf80, 780, 0.05);
  }
  // tall windows at dusk, with heavy curtains, and brass wall lamps between them
  for (let z = D.z0 + 30, i = 0; z < D.z1 - 20; z += 44, i++) {
    for (const [x, s] of [[D.x0, 1], [D.x1, -1]]) {
      glow.add(G.box(0.2, 24, 15), { pos: [x + s * 0.12, 27, z], color: 0x1c3766, color2: 0x7a6fae, rough: 0.2, emit: 1.5 });
      for (const dz of [-7.7, 0, 7.7]) tp.add(G.box(0.7, 25, dz ? 0.9 : 0.5), { pos: [x + s * 0.3, 27, z + dz], color: 0x2a1810, rough: 0.5 });
      for (const y of [14.6, 27, 39.4]) tp.add(G.box(0.7, y === 27 ? 0.5 : 1.0, 16.4), { pos: [x + s * 0.3, y, z], color: 0x2a1810, rough: 0.5 });
      for (const dz of [-10.3, 10.3]) tp.add(drapeGeo(1.9, 27.5, 5, 20), { pos: [x + s * 1.3, 41, z + dz], scale: [0.6, 1, 1.35], color: 0x5a1218, color2: 0x8a1f24, rough: 0.9 });
      tp.add(G.cyl(0.3, 0.3, 26, 8), { pos: [x + s * 1.3, 41.2, z], rot: [H, 0, 0], color: 0xc9a14a, rough: 0.3, metal: 1 });
      // wall lamp
      const lz = z + 22;
      if (lz < D.z1 - 8) {
        tp.add(G.cyl(0.25, 0.25, 2.2, 6), { pos: [x + s * 1.1, 24, lz], rot: [0, 0, H], color: 0xc9a14a, rough: 0.3, metal: 1 });
        glow.add(G.cyl(1.5, 1.1, 2.6, 12), { pos: [x + s * 2.3, 24.6, lz], color: 0xffcf96, rough: 1, emit: 4.5 });
        tp.add(G.box(0.3, 7, 5), { pos: [x + s * 0.2, 31, lz + 9], color: 0x2a1810, rough: 0.5 });   // a small framed picture
        glow.add(G.box(0.2, 5.6, 3.8), { pos: [x + s * 0.34, 31, lz + 9], color: i % 2 ? 0x6f8a5a : 0x9a6a3a, color2: 0xd9c08a, rough: 0.8, emit: 0.12 });
      }
    }
  }
  // the evening street beyond the front door (seen through its glass, and when it opens)
  glow.add(G.plane(1, 1), { pos: [D.doorX, 22, D.z1 + 26], rot: [0, PI, 0], scale: [90, 60, 1], color: 0x1b2f5c, color2: 0x6d5a9a, rough: 1, emit: 1.3 });
  glow.add(G.sphere(1.6, 14, 10), { pos: [D.doorX + 9, 30, D.z1 + 20], color: 0xffd9a0, rough: 1, emit: 12 });
  tp.add(G.cyl(0.35, 0.5, 30, 8), { pos: [D.doorX + 9, 14, D.z1 + 20], color: 0x15181c, rough: 0.5, metal: 0.7 });
  tp.add(G.box(60, 0.6, 30), { pos: [D.doorX, -0.3, D.z1 + 15], color: 0x2a2c33, rough: 0.6 });
  // door mat + brass bell over the door
  tp.add(G.rbox(11, 0.22, 6, 0.1, 1), { pos: [D.doorX, 0.12, D.z1 - 4.5], color: 0x5a1a16, color2: 0x7a2a1f, rough: 0.95 });
  tp.add(G.cone(0.9, 1.2, 12), { pos: [D.doorX - 4.5, D.doorH - 1.4, D.z1 - 1.6], color: 0xd9b25a, rough: 0.25, metal: 1 });

  // ---- tables: the scripted ones from the plan, then fill the rest of the room
  const tables = plan.tables.slice();
  const far = (x, z, r) => tables.every((t) => Math.hypot(t.x - x, t.z - z) > r + (t.R || Math.max(t.w, t.d) / 2) + 7);
  let n = 0;
  for (let z = D.z0 + 24; z < D.z1 - 26; z += 31) for (const x of [32.5, 91.5]) {
    const R = 7.4, zz = z + ((n * 7) % 5) - 2;
    if (!far(x, zz, R) || !plan.keepClear(x, zz, R + 9)) { n++; continue; }
    const west = x < 62, a0 = west ? 0 : PI;
    tables.push({ kind: 'round', x, z: zz, R, bg: true, seats: [{ a: 0, diner: n % 3 === 0 }, { a: PI }, { a: west ? -H : H }] }); n++;
  }
  const diners = []; let di = 0;
  tables.forEach((t, i) => {
    if (t.kind === 'round') { roundTable(b, cl, t.x, t.z, t.R, i); setting(tp, t.x, t.z, t.R, t.bg ? 2 : Math.max(2, t.seats.length), i, t.seats[0]?.a ?? 0, t.bg); }
    else { rectTable(b, cl, t.x, t.z, t.w, t.d, t); const nn = Math.max(1, Math.round(Math.max(t.w, t.d) / 14)); for (let k = 0; k < nn; k++) { const u = nn === 1 ? 0 : (k / (nn - 1) - 0.5) * 0.72; setting(tp, t.x + (t.w > t.d ? u * t.w : 0), t.z + (t.d >= t.w ? u * t.d : 0), Math.min(t.w, t.d) * 0.62, 4, i + k, 0.78); } }
    for (const s of t.seats) {
      let x, z, ry;
      if (s.a !== undefined) { const rr = (t.R ?? 6) + (s.out ?? 2.3); x = t.x + Math.sin(s.a) * rr; z = t.z + Math.cos(s.a) * rr; ry = s.a + PI; } else ({ x, z, ry } = s);
      chair(b, x, z, ry + (s.skew ?? 0));
      if (s.diner) {
        const h = makeDiner(game, di++, typeof s.diner === 'object' ? s.diner : {});
        h.root.position.set(x - Math.sin(ry) * 0.4, 0, z - Math.cos(ry) * 0.4); h.root.rotation.y = ry; h.seat.headY = ((di * 5) % 3 - 1) * 0.35;
        sitPose(h, 0); h.apply(); h.root.visible = false; diners.push(h); s.h = h;
      }
    }
  });

  const cloth = cl.mesh(VPBR_DS); cloth.castShadow = true; root.add(cloth); const cloth0 = cloth.geometry.index.count / 3;
  const mesh = b.mesh(VPBR); mesh.castShadow = true; root.add(mesh);
  const top = tp.mesh(VPBR, { cast: false }); root.add(top);
  const gm = glow.mesh(VPBR, { cast: false, receive: false }); root.add(gm);
  const floor = tF.mesh(mFloor, { cast: false }); root.add(floor);
  root.add(tW.mesh(mWall, { cast: false })); root.add(tC.mesh(mCeil, { cast: false, receive: false }));

  // the front door: one glazed leaf that swings in on its west hinge
  const door = new THREE.Group(); door.position.set(dx0, 0, D.z1 - 0.2);
  { const d = new Builder(), W = D.doorW, HH = D.doorH - 0.4;
    for (const x of [0.9, W - 0.9]) d.add(G.box(1.8, HH, 0.9), { pos: [x, HH / 2, 0], color: 0x2f6b46, color2: 0x3b8257, rough: 0.4 });
    for (const y of [1.6, 11, HH - 1]) d.add(G.box(W, y === 1.6 ? 3.2 : 1.8, 0.9), { pos: [W / 2, y, 0], color: 0x2f6b46, rough: 0.4 });
    d.add(G.box(W - 3.4, 9, 0.5), { pos: [W / 2, 6.4, 0], color: 0x285c3c, rough: 0.5 });
    d.add(G.box(W - 3.4, HH - 13.4, 0.16), { pos: [W / 2, (HH + 10.6) / 2, 0], color: 0x263c66, color2: 0x7f73ad, rough: 0.08, metal: 0.3, emit: 0.9 });
    d.add(G.box(0.4, HH - 13.4, 0.5), { pos: [W / 2, (HH + 10.6) / 2, 0], color: 0x2f6b46, rough: 0.4 });
    d.add(G.capsule(0.3, 3.4, 8, 3), { pos: [W - 1.5, 12.6, -0.9], color: 0xd9b25a, rough: 0.25, metal: 1 });
    door.add(d.mesh(VPBR)); }
  root.add(door);
  game.scene.add(root);

  // the kitchen set leaves a placeholder "glow" card where this room now is: fold it away
  const fold = () => {
    let done = false;
    game.scene.traverse((m) => {
      if (!m.isMesh || !m.geometry?.attributes?.aPbr || m.parent === root || m.parent === door) return;
      const p = m.geometry.attributes.position, e = m.geometry.attributes.aPbr; let hit = 0;
      for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i) - 196) < 0.02 && e.getZ(i) > 1.5 && p.getX(i) > 10 && p.getX(i) < 115) { p.setXYZ(i, 62, -50, 196); hit++; }
      if (hit) { p.needsUpdate = true; done = true; }
    });
    return done;
  };
  return { root, door, diners, tables, fold, cloth, mesh };
}
