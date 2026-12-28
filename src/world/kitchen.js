// The set: a busy Italian restaurant kitchen (static dressing only - actors live elsewhere).
import * as THREE from 'three';
import { Builder, TBuilder, G, VPBR, VPBR_DS, patchEnv } from '../engine/pbr.js';
import * as TX from '../engine/textures.js';
import { mulberry32 } from '../engine/util.js';
import { L } from './layout.js';
import * as PR from './props.js';
import { STATIONS } from './crowd.js';
import { dressTrattoria } from './kitDress.js';
import { buildSet, setSteps } from '../look/set.js';
const { C } = PR;
const PI = Math.PI, H = PI / 2;

/** the set of the game: the faceted kitchen + corridor of the new look (src/look/set.js). ?oldset keeps the previous realistic kitchen reachable for comparison. */
export function buildKitchen() { return new URLSearchParams(location.search).has('oldset') ? buildKitchenOld() : buildSet(); }
/** the same, a slice at a time (the loading bar moves in between) */
export function* kitchenSteps() { return new URLSearchParams(location.search).has('oldset') ? buildKitchenOld() : yield* setSteps(); }

function buildKitchenOld() {
  const root = new THREE.Group(); root.name = 'kitchen';
  const fx = { flames: [], shafts: [], steam: [], practicals: [] };
  const rng = mulberry32(20240);
  const R = L.room;

  // ---------- materials ----------
  const std = (maps, o = {}) => patchEnv(new THREE.MeshStandardMaterial({ ...maps, roughness: 1, metalness: 0, ...o }));
  const mFloor = std(TX.floorTiles(), { envMapIntensity: 1.1, normalScale: new THREE.Vector2(0.85, 0.85) });
  const mTile = std(TX.wallTiles(), { color: 0xe2cfa6, envMapIntensity: 0.55, normalScale: new THREE.Vector2(0.7, 0.7) });       // only the old majolica splash-back behind the stoves
  const mPlaster = std(TX.rusticWall(), { envMapIntensity: 0.22, normalScale: new THREE.Vector2(1.2, 1.2) });
  const timberT = TX.timber();
  const mTimber = std(timberT, { envMapIntensity: 0.3, normalScale: new THREE.Vector2(1.1, 1.1) });
  const mCeil = std(timberT, { color: 0x3c3f3f, envMapIntensity: 0.1 });
  const mBeam = std(timberT, { color: 0x8f8780, envMapIntensity: 0.2, normalScale: new THREE.Vector2(1.2, 1.2) });      // the roof timbers: darker and greyer than the furniture      // smoke-greyed boards (kept neutral: the grade pushes dark browns to red)
  const mStone = std(TX.stoneBlocks(), { envMapIntensity: 0.2, normalScale: new THREE.Vector2(1.2, 1.2) });
  const steelT = TX.brushedSteel();
  const mSteel = std(steelT, { metalness: 1, color: 0x8d8478, envMapIntensity: 0.9, normalScale: new THREE.Vector2(0.3, 0.3) });  // worn zinc
  const marbleT = TX.wornMarble();
  const mMarble = std(marbleT, { color: 0xe4ddd0, envMapIntensity: 0.6 });
  const mTopA = std(marbleT, { color: 0xd2ccc0, envMapIntensity: 0.45, normalScale: new THREE.Vector2(1.2, 1.2) });      // the long table: old honed marble, dull from a century of knives
  const mWood = mTimber;
  const mats = { mFloor, mTile, mPlaster, mSteel, mMarble, mWood, mTimber, mStone };

  const tFloor = new TBuilder(0.05, PI / 4), tPlaster = new TBuilder(1 / 48), tTile = tPlaster, tBack = new TBuilder(1 / 11.2);
  const tCeil = new TBuilder(1 / 14), tBeam = new TBuilder(1 / 9);
  const tSteel = new TBuilder(1 / 9), tMarble = new TBuilder(1 / 40), tTimber = new TBuilder(1 / 9), tWood = tTimber, tStone = new TBuilder(1 / 24), tTopA = new TBuilder(1 / 26);
  const wallN = (tb, x0, x1, y0, y1, z) => tb.add(G.plane(1, 1), { pos: [(x0 + x1) / 2, (y0 + y1) / 2, z], scale: [x1 - x0, y1 - y0, 1] });
  const wallS = (tb, x0, x1, y0, y1, z) => tb.add(G.plane(1, 1), { pos: [(x0 + x1) / 2, (y0 + y1) / 2, z], rot: [0, PI, 0], scale: [x1 - x0, y1 - y0, 1] });
  const wallW = (tb, z0, z1, y0, y1, x) => tb.add(G.plane(1, 1), { pos: [x, (y0 + y1) / 2, (z0 + z1) / 2], rot: [0, H, 0], scale: [z1 - z0, y1 - y0, 1] });
  const wallE = (tb, z0, z1, y0, y1, x) => tb.add(G.plane(1, 1), { pos: [x, (y0 + y1) / 2, (z0 + z1) / 2], rot: [0, -H, 0], scale: [z1 - z0, y1 - y0, 1] });
  const slab = (tb, x0, x1, y0, y1, z0, z1, o = {}) => tb.add(G.box(1, 1, 1), { pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], scale: [x1 - x0, y1 - y0, z1 - z0], ...o });
  const TILE_H = 30;

  // ---------- shell ----------
  const flat = (tb, x0, x1, z0, z1, y = 0) => tb.add(G.plane(1, 1), { pos: [(x0 + x1) / 2, y, (z0 + z1) / 2], rot: [-H, 0, 0], scale: [x1 - x0, z1 - z0, 1] });
  flat(tFloor, R.x0, R.x1, R.z0, R.z1);
  flat(tFloor, L.corr.x0, L.corr.x1, L.corr.z0, L.corr.z1 + 60);
  flat(tFloor, L.pass.x0 - 12, L.pass.x1 + 6, R.z1, R.z1 + 34);

  wallN(tTile, R.x0, R.x1, 0, TILE_H, R.z0); wallN(tPlaster, R.x0, R.x1, TILE_H, R.h, R.z0);
  wallW(tTile, R.z0, R.z1, 0, TILE_H, R.x0); wallW(tPlaster, R.z0, R.z1, TILE_H, R.h, R.x0);
  wallE(tTile, R.z0, R.z1, 0, TILE_H, R.x1); wallE(tPlaster, R.z0, R.z1, TILE_H, R.h, R.x1);
  // south wall: pass-through window on the left, corridor door on the right
  const P = L.pass, D = L.door;
  wallS(tTile, R.x0, P.x0, 0, TILE_H, R.z1); wallS(tTile, P.x1, D.x0, 0, TILE_H, R.z1); wallS(tTile, D.x1, R.x1, 0, TILE_H, R.z1);
  wallS(tTile, P.x0, P.x1, 26.5, TILE_H, R.z1);
  wallS(tPlaster, R.x0, R.x1, TILE_H, R.h, R.z1);
  // ceiling
  tCeil.add(G.plane(1, 1), { pos: [(R.x0 + R.x1) / 2, R.h, (R.z0 + R.z1) / 2], rot: [H, 0, 0], scale: [R.x1 - R.x0, R.z1 - R.z0, 1] });

  const trim = new Builder();       // coving, beams, ducts, the tricolore tile band
  const cove = (x0, x1, z0, z1) => slab(tStone, x0, x1, 0, 5.2, z0, z1);                    // a course of rough stone at the foot of the walls
  cove(R.x0, R.x1, R.z0, R.z0 + 0.7); cove(R.x0, R.x0 + 0.7, R.z0, R.z1); cove(R.x1 - 0.7, R.x1, R.z0, R.z1); cove(R.x0, P.x0, R.z1 - 0.7, R.z1); cove(D.x1, R.x1, R.z1 - 0.7, R.z1); cove(P.x1, D.x0, R.z1 - 0.7, R.z1);
  // the roof: heavy cross beams on two long purlins, boards above
  const BEAMS = []; for (let x = R.x0 + 12; x < R.x1 - 4; x += 19.6) BEAMS.push(x);
  for (const x of BEAMS) slab(tBeam, x - 1.8, x + 1.8, R.h - 5, R.h - 0.6, R.z0, R.z1, { swapUV: false });
  for (const z of [R.z0 + 1.2, -29.5, R.z1 - 1.2]) slab(tBeam, R.x0, R.x1, R.h - 2.4, R.h, z - 1.4, z + 1.4, { swapUV: true });
  for (const x of BEAMS) for (const z of [R.z0 + 0.9, R.z1 - 0.9]) slab(tStone, x - 2.4, x + 2.4, R.h - 9, R.h - 5, z - 0.9, z + 0.9);      // stone corbels under the beam ends
  // door frame to the corridor
  trim.add(G.box(1.2, D.h + 1, 1.6), { pos: [D.x0 - 0.2, (D.h + 1) / 2, R.z1], color: 0x5a3a22, rough: 0.6 });
  trim.add(G.box(1.2, D.h + 1, 1.6), { pos: [D.x1 + 0.2, (D.h + 1) / 2, R.z1], color: 0x5a3a22, rough: 0.6 });
  trim.add(G.box(D.x1 - D.x0 + 2.6, 1.4, 1.6), { pos: [(D.x0 + D.x1) / 2, D.h + 0.7, R.z1], color: 0x5a3a22, rough: 0.6 });
  wallS(tTile, D.x0, D.x1, D.h + 1.2, TILE_H, R.z1);

  // ---------- pendant lamps ----------
  const lamps = new Builder();
  const lampProfile = [[0.0, 2.35], [0.6, 2.35], [2.9, 0.45], [3.1, 0.0], [3.25, 0.0], [3.0, 0.5], [0.75, 2.5], [0.5, 2.9], [0.28, 3.2]];
  const lampGeo = G.lathe(lampProfile, 20);
  const lamp = (x, z, y = 26.5, col = 0x1f5140) => {
    lamps.add(G.cyl(0.07, 0.07, R.h - y - 3, 5), { pos: [x, (R.h + y + 3) / 2, z], color: 0x1a1a1a, rough: 0.6 });
    lamps.add(lampGeo, { pos: [x, y, z], color: col, rough: 0.5, metal: 1, paint: (px, py, pz, nx, ny, nz, c) => { if (ny < -0.15) c.setRGB(0.9, 0.82, 0.62); } });
    lamps.add(G.sphere(0.72, 12, 9), { pos: [x, y + 1.25, z], color: 0xffe0b0, rough: 1, emit: 7 });
    fx.shafts.push({ x, y: y + 0.4, z, r: 10.5, h: y + 0.4, color: [1.0, 0.72, 0.4], a: 0.075 });
    fx.practicals.push({ x, y: y - 1.5, z, color: 0xffb870, intensity: 380, flicker: 0.03 });
  };
  for (const z of [L.aisleN, L.aisleS, L.aisleP]) for (let x = -92; x <= 80; x += 28.5) lamp(x + (z === L.aisleS ? 14 : 0), z, 26.5, z === L.aisleS ? 0x4a4232 : 0x45362c);      // aged brass and copper shades

  // ---------- hot line ----------
  const hot = new Builder(), hotProps = new Builder();
  const HZ0 = L.hot.z0, HZ1 = L.hot.z1, HC = (HZ0 + HZ1) / 2, T = 13;
  const burner = (x, z, lit) => {
    hot.add(G.torus(1.5, 0.13, 5, 16), { pos: [x, T + 0.42, z], rot: [H, 0, 0], color: 0x1b1b1e, rough: 0.6, metal: 0.5 });
    for (let i = 0; i < 4; i++) hot.add(G.box(1.7, 0.2, 0.22), { pos: [x + Math.cos(i * H) * 0.95, T + 0.42, z + Math.sin(i * H) * 0.95], rot: [0, -i * H, 0], color: 0x1b1b1e, rough: 0.6, metal: 0.5 });
    hot.add(G.cyl(0.62, 0.7, 0.24, 10), { pos: [x, T + 0.2, z], color: 0x2c2c30, rough: 0.5, metal: 0.6 });
    if (lit) { for (let i = 0; i < 8; i++) fx.flames.push({ x: x + Math.cos(i * PI / 4) * 0.82, y: T + 0.26, z: z + Math.sin(i * PI / 4) * 0.82, s: 0.55, tilt: i * PI / 4 }); }
  };
  const ovenFront = (x, w = 9.6) => {
    hot.add(G.rbox(w, 6.6, 0.5, 0.2, 2), { pos: [x, 4.9, HZ1 + 0.12], color: 0x2f2a27, rough: 0.5, metal: 0.5 });
    hot.add(G.rbox(w - 3.4, 2.9, 0.2, 0.25, 2), { pos: [x, 5.5, HZ1 + 0.36], color: 0xd8501a, rough: 0.12, emit: 1.0, color2: 0xf08a32 });
    hot.add(G.capsule(0.22, w - 1.6, 8, 3), { pos: [x, 8.55, HZ1 + 0.9], rot: [0, 0, H], color: C.brass, rough: 0.3, metal: 1 });
    for (const sx of [-1, 1]) hot.add(G.cyl(0.14, 0.14, 0.8, 6), { pos: [x + sx * (w / 2 - 1), 8.55, HZ1 + 0.5], rot: [H, 0, 0], color: C.brass, rough: 0.3, metal: 1 });
    fx.practicals.push({ x, y: 5.5, z: HZ1 + 5, color: 0xff7a2a, intensity: 260, flicker: 0.12 });
  };
  const knobs = (x, n = 5, w = 9) => {
    hot.add(G.box(11.7, 2.1, 0.3), { pos: [x, 10.75, HZ1 + 0.05], color: 0x3a332e, rough: 0.5, metal: 0.5 });
    for (let i = 0; i < n; i++) {
      const kx = x - w / 2 + (i + 0.5) * (w / n);
      hot.add(G.cyl(0.46, 0.5, 0.5, 10), { pos: [kx, 10.75, HZ1 + 0.42], rot: [H, 0, 0], color: C.brass, rough: 0.35, metal: 1 });
      hot.add(G.box(0.1, 0.52, 0.12), { pos: [kx, 10.95, HZ1 + 0.68], color: 0xd93a2a, rough: 0.4 });
    }
  };
  const body = (x, w = 11.7) => {
    hot.add(G.rbox(w, 12.2, HZ1 - HZ0 - 0.3, 0.22, 2), { pos: [x, 6.7, HC + 0.1], color: 0x2a2623, rough: 0.52, metal: 0.45 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) hot.add(G.cyl(0.4, 0.5, 0.7, 8), { pos: [x + sx * (w / 2 - 0.8), 0.35, HC + sz * 4.6], color: 0x2a2a2d, rough: 0.5 });
    hot.add(G.box(w + 0.2, 0.45, HZ1 - HZ0 + 0.2), { pos: [x, T - 0.1, HC], color: 0x35353a, rough: 0.5, metal: 0.7 });
  };
  const units = ['range', 'range', 'griddle', 'range', 'boiler', 'range', 'fryer', 'range', 'range', 'fridge', 'range'];
  const potKinds = ['stock', 'pan', 'sauce', 'none', 'pan', 'stock', 'sauce', 'pan'];
  let pk = 0;
  units.forEach((kind, i) => {
    const x = L.hot.x0 + 6 + i * 12.2;
    body(x);
    if (kind === 'range') {
      ovenFront(x); knobs(x);
      for (const [dx, dz] of [[-2.9, -2.8], [2.9, -2.8], [-2.9, 2.9], [2.9, 2.9]]) {
        const what = potKinds[pk++ % potKinds.length], bx = x + dx, bz = HC + dz;
        burner(bx, bz, what !== 'none');
        if (what === 'stock') {
          PR.pot(hotProps, bx, T + 0.5, bz, { r: 2.0, h: 3.2, inside: rng() < 0.5 ? 0xb53a1a : 0xd9c690, color: rng() < 0.4 ? C.copper : C.steel });
          fx.steam.push({ x: bx, y: T + 4, z: bz, rate: 2.4, size: 2.4 });
        } else if (what === 'pan') {
          PR.fryingPan(hotProps, bx, T + 0.5, bz, { ry: -H + (rng() - 0.5) * 0.8, food: rng.pick([0xc8752a, 0xb0301a, 0xd9b04a]) });
          fx.steam.push({ x: bx, y: T + 1.4, z: bz, rate: 1.2, size: 1.5 });
          if (rng() < 0.6) fx.practicals.push({ x: bx, y: T + 4, z: bz + 3, color: 0xff8a30, intensity: 420, flicker: 0.4, flare: true });
        } else if (what === 'sauce') {
          PR.saucepan(hotProps, bx, T + 0.5, bz, { ry: -H + (rng() - 0.5) * 0.9, color: rng() < 0.5 ? C.copper : C.steel, inside: 0xb8200f });
          fx.steam.push({ x: bx, y: T + 2.2, z: bz, rate: 1.4, size: 1.6 });
        }
      }
    } else if (kind === 'griddle') {
      knobs(x, 3, 8);
      hot.add(G.rbox(10.6, 0.5, 9.4, 0.15, 1), { pos: [x, T + 0.3, HC], color: 0x4a4a4f, rough: 0.28, metal: 1 });
      hot.add(G.rbox(9.6, 5.6, 0.4, 0.2, 1), { pos: [x, 5.0, HZ1 + 0.1], color: 0x2f2a27, rough: 0.5, metal: 0.5 });
      for (let k = 0; k < 5; k++) hotProps.add(G.cyl(0.9, 0.9, 0.28, 10), { pos: [x - 3.4 + k * 1.7, T + 0.7, HC - 1 + (k % 2) * 2.4], color: k % 2 ? 0x7a3a1c : 0x8f4a22, rough: 0.6 });
      fx.steam.push({ x, y: T + 1.2, z: HC, rate: 2.2, size: 2.2 });
    } else if (kind === 'boiler') {
      knobs(x, 2, 6);
      hot.add(G.rbox(9.6, 5.6, 0.4, 0.2, 1), { pos: [x, 5.0, HZ1 + 0.1], color: 0x2f2a27, rough: 0.5, metal: 0.5 });
      hot.add(G.box(9.4, 0.3, 8.4), { pos: [x, T + 0.28, HC], color: 0x9fc4c9, rough: 0.05 });
      for (const dx of [-2.4, 2.4]) for (const dz of [-2, 2]) {
        hotProps.add(G.cyl(1.5, 1.3, 1.4, 12, true), { pos: [x + dx, T + 0.9, HC + dz], color: C.steel, rough: 0.3, metal: 1 });
        hotProps.add(G.capsule(0.12, 1.8, 6, 2), { pos: [x + dx, T + 1.9, HC + dz + 1.6], rot: [0.9, 0, 0], color: 0x1b1b1e, rough: 0.5 });
      }
      fx.steam.push({ x: x - 2, y: T + 1.5, z: HC, rate: 3.2, size: 3 }); fx.steam.push({ x: x + 2, y: T + 1.5, z: HC, rate: 3.2, size: 3 });
    } else if (kind === 'fryer') {
      knobs(x, 2, 6);
      hot.add(G.rbox(9.6, 5.6, 0.4, 0.2, 1), { pos: [x, 5.0, HZ1 + 0.1], color: 0x2f2a27, rough: 0.5, metal: 0.5 });
      for (const dx of [-2.6, 2.6]) {
        hot.add(G.box(4.4, 0.3, 8.2), { pos: [x + dx, T + 0.26, HC], color: 0xc98a1c, rough: 0.08 });
        hotProps.add(G.box(3.6, 1.2, 3.6), { pos: [x + dx, T + 0.9, HC - 1.5], color: 0x8d9499, rough: 0.4, metal: 1 });
        hotProps.add(G.capsule(0.13, 3, 6, 2), { pos: [x + dx, T + 1.6, HC + 2.2], rot: [H - 0.3, 0, 0], color: 0x1b1b1e, rough: 0.5 });
      }
      fx.steam.push({ x, y: T + 1.3, z: HC, rate: 1.6, size: 2 });
    } else if (kind === 'fridge') {
      for (const dx of [-2.9, 2.9]) {
        hot.add(G.rbox(5.4, 9.6, 0.4, 0.2, 1), { pos: [x + dx, 6.2, HZ1 + 0.1], color: 0x5a3d28, rough: 0.7 });
        hot.add(G.capsule(0.2, 4, 8, 2), { pos: [x + dx - Math.sign(dx) * 2, 6.4, HZ1 + 0.7], color: C.steel, rough: 0.2, metal: 1 });
      }
      PR.cuttingBoard(hotProps, x, T + 0.15, HC + 1.5, { w: 8, d: 5 });
      PR.tomato(hotProps, x - 2, T + 0.47, HC + 2); PR.tomato(hotProps, x - 0.9, T + 0.47, HC + 1);
      PR.onion(hotProps, x + 1.5, T + 0.47, HC + 2.2); PR.pepper(hotProps, x + 2.8, T + 0.47, HC + 0.8, 1, C.pepperY);
      PR.bowl(hotProps, x, T + 0.15, HC - 3.2, { r: 1.8 });
    }
  });
  const hx0 = L.hot.x0 - 1, hx1 = L.hot.x1 + 1.5, hcx = (hx0 + hx1) / 2, hw = hx1 - hx0;
  wallN(tBack, hx0, hx1, T, 23.4, HZ0 + 0.25);
  slab(tTimber, hx0, hx1, 22.8, 23.6, HZ0 + 0.2, HZ0 + 4.8, { swapUV: true });
  // shelf dressing
  for (let x = hx0 + 3; x < hx1 - 2; x += 3.6) {
    const k = rng();
    if (k < 0.2) PR.plateStack(hotProps, x, 23.6, HZ0 + 2.4, rng.int(4, 9), 1.7);
    else if (k < 0.36) PR.bowl(hotProps, x, 23.6, HZ0 + 2.4, { r: 1.5, h: 1.2, color: C.ceramic, metal: 0, rough: 0.2, seg: 12 });
    else if (k < 0.56) PR.jar(hotProps, x, 23.6, HZ0 + 2.2, { content: rng.pick([C.sauce, C.olive, 0xd9a43a, 0x6a3d1e]) });
    else if (k < 0.72) PR.can(hotProps, x, 23.6, HZ0 + 2.3, { color: rng.pick([C.plasticR, C.plasticY, C.plasticG]) });
    else if (k < 0.86) PR.bottle(hotProps, x, 23.6, HZ0 + 2.2, { h: 3.4, color: rng.pick([C.glassG, C.oil, 0x5a2a12]) });
    else PR.mill(hotProps, x, 23.6, HZ0 + 2.3, 0.9);
  }
  // extraction hood
  slab(tSteel, hx0, hx1, 29.5, 38.5, HZ1 + 3.2, HZ1 + 4.0);                                  // worn zinc canopy, riveted in panels
  slab(tSteel, hx0, hx1, 38.0, 38.8, HZ0 + 0.2, HZ1 + 4.0);
  for (const sx of [hx0, hx1]) slab(tSteel, sx - 0.4, sx + 0.4, 29.5, 38.5, HZ0 + 0.2, HZ1 + 4.0);
  hot.add(G.box(hw + 0.6, 1.0, 1.2), { pos: [hcx, 29.6, HZ1 + 3.7], color: 0x9a7a3e, rough: 0.35, metal: 1 });      // brass lip
  hot.add(G.box(hw + 0.4, 0.5, 1.0), { pos: [hcx, 38.3, HZ1 + 3.75], color: 0x5a554c, rough: 0.5, metal: 1 });
  for (let x = hx0 + 0.2; x <= hx1; x += hw / 9) { hot.add(G.box(0.5, 8.4, 0.16), { pos: [x, 34, HZ1 + 4.05], color: 0x6a655c, rough: 0.5, metal: 1 }); for (const yy of [30.8, 33, 35.2, 37.4]) hot.add(G.sphere(0.2, 6, 4), { pos: [x, yy, HZ1 + 4.14], color: 0x8a857a, rough: 0.4, metal: 1 }); }
  hot.add(G.box(hw - 2, 6, 0.6), { pos: [hcx, 33, HC - 1.5], rot: [0.5, 0, 0], color: 0x55595d, rough: 0.5, metal: 1 });
  for (let x = hx0 + 10; x < hx1 - 6; x += 20) {
    hot.add(G.box(8, 0.25, 0.8), { pos: [x, 30.0, HZ1 + 1.6], color: 0xffe2b8, rough: 1, emit: 4 });
    fx.practicals.push({ x, y: 27, z: HZ1 + 2, color: 0xffd4a0, intensity: 300, flicker: 0.02 });
  }
  // rubber mats in front of the stoves
  for (let x = L.hot.x0 + 4; x < L.hot.x1 - 6; x += 23) trim.add(G.rbox(20, 0.22, 6.5, 0.1, 1), { pos: [x + 9, 0.11, HZ1 + 4.4], color: 0x18181a, rough: 0.9 });

  // ---------- island A: the long steel prep table ----------
  const A = L.A, isA = new Builder(), topA = new Builder();
  slab(tTopA, A.x0, A.x1, A.top - 0.7, A.top, A.z0, A.z1);
  slab(tTimber, A.x0 + 1, A.x1 - 1, 3.2, 3.8, A.z0 + 1, A.z1 - 1, { swapUV: true });
  for (const z of [A.z0 + 0.9, A.z1 - 0.9]) slab(tTimber, A.x0 + 0.6, A.x1 - 0.6, A.top - 3.1, A.top - 0.7, z - 0.3, z + 0.3, { swapUV: true });
  for (const x of [A.x0 + 0.9, A.x1 - 0.9]) slab(tTimber, x - 0.3, x + 0.3, A.top - 3.1, A.top - 0.7, A.z0 + 0.6, A.z1 - 0.6, { swapUV: true });
  for (let i = 0; i <= 6; i++) for (const z of [A.z0 + 1.2, A.z1 - 1.2]) { const x = A.x0 + 1.2 + i * (A.x1 - A.x0 - 2.4) / 6; slab(tTimber, x - 0.85, x + 0.85, 0, A.top - 0.7, z - 0.85, z + 0.85); }
  for (let i = 0; i < 12; i++) for (const [z, s2] of [[A.z0 + 0.5, -1], [A.z1 - 0.5, 1]]) if (i % 2 === 0) isA.add(G.sphere(0.3, 8, 6), { pos: [A.x0 + 6 + i * 9.2, A.top - 1.9, z + s2 * 0.2], scale: [1, 1, 0.5], color: C.brass, rough: 0.3, metal: 1 });
  // table-top dressing along both edges; the middle strip is the runway
  const dress = (b, x, z, facing, seed) => {
    const k = Math.floor(seed * 11), ry = (rng() - 0.5) * 0.5;
    switch (k) {
      case 0: PR.cuttingBoard(b, x, T, z, { w: 4.4, d: 3.0, ry }); PR.tomato(b, x - 1.1, T + 0.32, z + 0.3, 1, true); PR.tomato(b, x + 0.1, T + 0.32, z - 0.5, 0.9, true); PR.tomato(b, x + 1.2, T + 0.32, z + 0.5, 1.05, true); break;
      case 1: PR.bowl(b, x, T, z, { r: 1.9, h: 1.5 }); for (let i = 0; i < 5; i++) PR.lemon(b, x + Math.cos(i * 1.3) * 0.8, T + 0.7 + (i > 2 ? 0.55 : 0), z + Math.sin(i * 1.3) * 0.8, 1, i); break;
      case 2: PR.bottle(b, x - 0.8, T, z, { color: C.oil, h: 4.2, cap: 0x2f5a1c }); PR.bottle(b, x + 0.5, T, z + 0.6, { color: C.glassG, h: 4.6 }); PR.mill(b, x + 1.5, T, z - 0.6); break;
      case 3: PR.basilPot(b, x, T, z, 1.15, seed * 10); PR.garlic(b, x + 1.6, T, z + 0.9, 1); PR.garlic(b, x + 1.9, T, z - 0.2, 0.9); break;
      case 4: PR.cheeseWheel(b, x, T, z, { r: 1.9, h: 1.25, cut: true }); b.push([x + 2.1, T, z + 0.6 * facing], [0, 0.9, 0]); PR.cheeseWedge(b, { len: 1.7, w: 1.3, h: 1.0 }); b.pop(); break;
      case 5: PR.cuttingBoard(b, x, T, z, { w: 5.6, d: 2.6, ry: ry * 0.4, color: C.wood }); PR.salami(b, x, T + 0.32, z, { len: 4.4, ry: ry * 0.4 }); break;
      case 6: PR.loaf(b, x - 0.9, T, z, { ry: 0.3 }); PR.loaf(b, x + 1.4, T, z + 0.5 * facing, { ry: -0.5, s: 0.9 }); break;
      case 7: PR.plateStack(b, x, T, z, 8, 1.8); PR.pepper(b, x + 2.4, T, z, 1, C.pepperR, 1); PR.pepper(b, x + 3.3, T, z + 0.7, 0.9, C.pepperY, 2); break;
      case 8: PR.onion(b, x - 1, T, z); PR.onion(b, x, T, z + 0.8, 0.9); PR.eggplant(b, x + 1.6, T, z - 0.3, 1, 0.5); PR.carrot(b, x + 0.4, T, z - 1.1, 1, 0.2); break;
      case 9: PR.pot(b, x, T, z, { r: 1.7, h: 2.2, color: C.copper, seg: 20 }); PR.ladle(b, x + 0.6, T + 4.6, z, { rz: 0.25 }); break;
      default: PR.flourPile(b, x, T + 0.05, z, 1.2); PR.pastaNest(b, x - 0.7, T + 0.1, z, 1); PR.pastaNest(b, x + 0.8, T + 0.1, z + 0.5, 1); PR.egg(b, x + 1.9, T, z - 0.5); PR.egg(b, x + 2.4, T, z + 0.2); break;
    }
  };
  for (let x = A.x0 + 9; x < A.x1 - 15; x += 6.2) {
    if (Math.abs(x - STATIONS.chop.x) > 8 && Math.abs(x - STATIONS.pastry.x) > 9) dress(topA, x + (rng() - 0.5), A.z0 + 2.4, 1, rng());
    dress(topA, x + 3 + (rng() - 0.5), A.z1 - 2.4, -1, rng());
  }
  for (let x = A.x0 + 4; x < A.x1 - 6; x += 3.1) {
    const z = L.tableZ + (rng() - 0.5) * 7.5, k = rng();
    if (k < 0.45) topA.add(G.sphere(1, 16, 4), { pos: [x, T + 0.004, z], rot: [0, rng() * 3, 0], scale: [0.3 + rng() * 0.5, 0.008, 0.2 + rng() * 0.35], color: 0xbfbfbb, rough: 0.9 });
    else if (k < 0.7) for (let i = 0; i < 4; i++) topA.add(G.sphere(0.09 + rng() * 0.08, 5, 4), { pos: [x + (rng() - 0.5) * 1.6, T + 0.06, z + (rng() - 0.5) * 1.2], color: rng() < 0.5 ? C.bread : C.cheese, rough: 0.8 });
    else if (k < 0.85) PR.leaf(topA, x, T + 0.04, z, 0.3 + rng() * 0.2, rng() * 6, 0.05);
  }
  // pot rack hanging over the table
  for (const z of [L.tableZ - 4.6, L.tableZ + 4.6]) {
    isA.add(G.cyl(0.22, 0.22, 96, 8), { pos: [6, 31, z], rot: [0, 0, H], color: 0x2b2b2e, rough: 0.5, metal: 0.8 });
    for (let x = -40; x <= 52; x += 23) isA.add(G.cyl(0.12, 0.12, R.h - 31, 5), { pos: [x, (R.h + 31) / 2, z], color: 0x2b2b2e, rough: 0.5 });
    for (let x = -38; x <= 50; x += 4.4) {
      const k = rng(), yy = 30.8, xx = x + (rng() - 0.5);
      isA.add(G.torus(0.3, 0.06, 4, 8, PI * 1.4), { pos: [xx, yy - 0.3, z], rot: [0, H, 0.4], color: 0x2b2b2e, rough: 0.5, metal: 0.8 });
      if (k < 0.4) { isA.push([xx, yy - 0.5, z], [0, H + (rng() - 0.5) * 0.4, -H]); PR.fryingPan(isA, -4.3 - 1.9, -0.6, 0, { r: 1.9, color: C.copper, metal: 1, rough: 0.22 }); isA.pop(); }
      else if (k < 0.65) { isA.push([xx, yy - 0.5, z], [0, H + (rng() - 0.5) * 0.4, -H]); PR.saucepan(isA, -3.8 - 1.4, -1.2, 0, { r: 1.4, h: 1.5, color: C.copper }); isA.pop(); }
      else if (k < 0.85) PR.ladle(isA, xx, yy - 0.6, z, { ry: rng() * 3 });
      else PR.whisk(isA, xx, yy - 0.6, z, { ry: rng() * 3 });
    }
  }

  // ---------- island B: marble pasta counter on wooden cabinets ----------
  const B = L.B, isB = new Builder(), topB = new Builder();
  slab(tMarble, B.x0 - 0.6, B.x1 + 0.6, B.top - 0.9, B.top, B.z0 - 0.6, B.z1 + 0.6);
  slab(tWood, B.x0, B.x1, 0.9, B.top - 0.9, B.z0, B.z1);
  isB.add(G.box(B.x1 - B.x0 - 1, 0.9, B.z1 - B.z0 - 1.2), { pos: [(B.x0 + B.x1) / 2, 0.45, (B.z0 + B.z1) / 2], color: 0x1d1512, rough: 0.8 });
  for (let x = B.x0 + 3.75; x < B.x1 - 2; x += 7.5) for (const [z, s] of [[B.z0, -1], [B.z1, 1]]) {
    slab(tWood, x - 3.3, x + 3.3, 1.7, B.top - 1.7, z + (s > 0 ? 0 : -0.3), z + (s > 0 ? 0.3 : 0), { uvScale: 1 / 6.5 });
    isB.add(G.sphere(0.28, 8, 6), { pos: [x + 2.5, 7.4, z + s * 0.5], color: C.brass, rough: 0.25, metal: 1 });
  }
  // top dressing (kept away from the south edge, where the scripted stuff will fall from)
  for (let x = B.x0 + 6; x < B.x1 - 5; x += 8.5) {
    const z = B.z0 + 4 + (rng() - 0.5) * 3, k = rng();
    if (k < 0.2) { PR.flourPile(topB, x, B.top + 0.05, z, 1.8); PR.doughBall(topB, x - 0.5, B.top + 0.1, z, 1.3); PR.doughBall(topB, x + 1.7, B.top + 0.1, z + 0.8, 1); }
    else if (k < 0.4) { for (let i = 0; i < 6; i++) PR.pastaNest(topB, x + (i % 3) * 1.5 - 1.5, B.top, z + Math.floor(i / 3) * 1.5, 1.05); PR.flourPile(topB, x, B.top + 0.02, z + 0.6, 2.3); }
    else if (k < 0.55) { PR.bowl(topB, x, B.top, z, { r: 2.2, h: 1.7, color: C.ceramic, metal: 0, rough: 0.2 }); for (let i = 0; i < 7; i++) PR.egg(topB, x + Math.cos(i) * 0.9, B.top + 0.75, z + Math.sin(i) * 0.9, 1, i % 2 ? C.egg : 0xd9b38a); }
    else if (k < 0.7) { topB.push([x, B.top + 0.45, z], [0, rng() * 3, 0]); PR.rollingPin(topB); topB.pop(); PR.flourPile(topB, x + 1, B.top + 0.02, z - 1, 1.4); }
    else if (k < 0.85) { PR.crate(topB, x, B.top, z, { w: 5, h: 2.6, d: 6, ry: (rng() - 0.5) * 0.4 }); for (let i = 0; i < 5; i++) PR.pastaNest(topB, x - 1.5 + (i % 3) * 1.4, B.top + 2.2, z - 1 + Math.floor(i / 3) * 1.6, 1.1); }
    else { PR.sack(topB, x, B.top, z, { s: 0.75, ry: rng() * 3 }); PR.flourPile(topB, x + 2.4, B.top + 0.02, z + 1.2, 1.3); }
  }
  // pasta drying rack + pasta machine
  {
    const px = -8, pz = B.z0 + 3.5;
    for (const sx of [-3.2, 3.2]) topB.add(G.cyl(0.18, 0.18, 6.4, 6), { pos: [px + sx, B.top + 3.2, pz], color: C.woodLight, rough: 0.6 });
    for (let j = 0; j < 3; j++) {
      topB.add(G.cyl(0.12, 0.12, 6.8, 6), { pos: [px, B.top + 3.2 + j * 1.5, pz], rot: [0, 0, H], color: C.woodLight, rough: 0.6 });
      for (let i = 0; i < 9; i++) topB.add(G.box(0.34, 2.3 + rnd3(i, j) * 0.8, 0.05), { pos: [px - 2.8 + i * 0.7, B.top + 3.2 + j * 1.5 - 1.2, pz], color: C.pasta, rough: 0.6 });
    }
    const mx = 22, mz = B.z0 + 3.4;
    topB.add(G.rbox(4.2, 2.6, 3, 0.25, 2), { pos: [mx, B.top + 1.7, mz], color: 0xcfd4d8, rough: 0.18, metal: 1 });
    topB.add(G.box(4.6, 0.4, 3.4), { pos: [mx, B.top + 0.2, mz], color: 0xb22a20, rough: 0.35 });
    topB.add(G.cyl(0.5, 0.5, 3.6, 12), { pos: [mx, B.top + 2.4, mz + 0.3], rot: [0, 0, H], color: 0xe9edf0, rough: 0.12, metal: 1 });
    topB.add(G.capsule(0.13, 1.6, 6, 2), { pos: [mx + 2.6, B.top + 1.9, mz], rot: [0, 0, 0.5], color: C.steel, rough: 0.2, metal: 1 });
    topB.add(G.sphere(0.34, 8, 6), { pos: [mx + 3.1, B.top + 2.8, mz], color: 0x1d1d20, rough: 0.4 });
    topB.add(G.box(3.2, 0.06, 4.4), { pos: [mx, B.top + 1.4, mz + 2.6], rot: [0.25, 0, 0], color: C.pasta, rough: 0.6 });
  }

  // ---------- the pass (service counter with heat lamps) ----------
  const ps = new Builder(), psTop = new Builder();
  slab(tMarble, P.x0, P.x1, P.top - 0.6, P.top, P.z0, P.z1 + 1.5, { uvScale: 1 / 31 });
  slab(tTimber, P.x0, P.x1, 0.6, P.top - 0.6, P.z0 + 0.05, P.z0 + 0.6);
  ps.add(G.box(P.x1 - P.x0, 0.6, 9.4), { pos: [(P.x0 + P.x1) / 2, 0.3, P.z0 + 4.8], color: 0x25221f, rough: 0.7 });
  for (let x = P.x0 + 7; x < P.x1; x += 14) {
    ps.add(G.box(0.3, P.top - 2, 0.2), { pos: [x, P.top / 2, P.z0 + 0.02], color: 0x2a1a0e, rough: 0.8 });
    ps.add(G.capsule(0.18, 3, 6, 2), { pos: [x - 3, 9.6, P.z0 - 0.2], rot: [0, 0, H], color: C.brass, rough: 0.2, metal: 1 });
  }
  slab(tTimber, P.x0, P.x1, 24.0, 24.8, P.z0 + 1, P.z0 + 7, { swapUV: true });
  for (let x = P.x0 + 2; x <= P.x1 - 1; x += 19.4) ps.add(G.cyl(0.4, 0.4, 11.4, 8), { pos: [x, P.top + 5.7, P.z0 + 1.6], color: C.brass, rough: 0.3, metal: 1 });
  for (let x = P.x0 + 8; x < P.x1 - 4; x += 13.6) {
    ps.add(G.box(10.6, 0.9, 2.4), { pos: [x, 23.7, P.z0 + 4], color: 0x55595d, rough: 0.4, metal: 1 });
    ps.add(G.capsule(0.3, 9, 8, 3), { pos: [x, 23.1, P.z0 + 4], rot: [0, 0, H], color: 0xff9a50, rough: 1, emit: 4.5 });
    fx.shafts.push({ x, y: 23.0, z: P.z0 + 4, r: 5.2, h: 9.8, color: [1.0, 0.5, 0.16], a: 0.11, sx: 1.9 });
    fx.practicals.push({ x, y: 20, z: P.z0 + 1, color: 0xff8a36, intensity: 330, flicker: 0.04 });
    if (rng() < 0.55) PR.pastaDish(psTop, x - 2.6, P.top, P.z0 + 4.6, 1, x); else PR.pizza(psTop, x - 2.6, P.top, P.z0 + 4.6, 0.95, x);
    if (rng() < 0.7) PR.pastaDish(psTop, x + 2.4, P.top, P.z0 + 4.2, 1, x * 2);
    PR.plateStack(psTop, x + 5.6, P.top, P.z0 + 7.2, rng.int(3, 8), 1.8);
  }
  // order tickets
  ps.add(G.box(P.x1 - P.x0 - 8, 0.3, 0.3), { pos: [(P.x0 + P.x1) / 2, 23.9, P.z0 + 0.9], color: C.brass, rough: 0.25, metal: 1 });
  for (let x = P.x0 + 6; x < P.x1 - 5; x += 2.1) if (rng() < 0.65) ps.add(G.box(1.0, 2.2 + rng() * 1.4, 0.03), { pos: [x, 22.7 - rng() * 0.4, P.z0 + 0.9], rot: [(rng() - 0.5) * 0.2, 0, (rng() - 0.5) * 0.08], color: rng() < 0.2 ? 0xf4d77a : C.paper, rough: 0.8 });
  // bright service room beyond the pass (just a glow with silhouettes)
  const glow = new Builder();
  glow.add(G.plane(1, 1), { pos: [(P.x0 + P.x1) / 2, 20, R.z1 + 33], rot: [0, PI, 0], scale: [P.x1 - P.x0 + 40, 40, 1], color: 0xffb060, color2: 0xffe0a8, rough: 1, emit: 1.5 });
  for (let x = P.x0 + 10; x < P.x1; x += 24) {
    glow.add(G.box(13, 22, 3), { pos: [x, 11, R.z1 + 30], color: 0x3a2416, rough: 0.9 });
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) glow.add(G.cyl(0.5, 0.4, 1.8, 6), { pos: [x - 4.4 + i * 2.2, 5.4 + j * 5, R.z1 + 28.4], color: 0x6b3a1e, rough: 0.2 });
  }
  wallW(tPlaster, R.z1, R.z1 + 34, 0, 44, P.x0 - 12); wallE(tPlaster, R.z1, R.z1 + 34, 0, 44, P.x1 + 6);
  tCeil.add(G.plane(1, 1), { pos: [(P.x0 + P.x1) / 2, 30, R.z1 + 17], rot: [H, 0, 0], scale: [P.x1 - P.x0 + 20, 34, 1] });

  // ---------- west end: walk-in cooler, shelving, the cheese delivery ----------
  const west = new Builder();
  west.add(G.rbox(1.4, 30, 15, 0.3, 2), { pos: [R.x0 + 0.5, 15, -42], color: 0x5a3d28, rough: 0.75 }); for (const yy of [6, 15, 24]) west.add(G.box(0.3, 1.3, 14.4), { pos: [R.x0 + 1.25, yy, -42], color: 0x1c1a19, rough: 0.5, metal: 0.6 });
  west.add(G.box(0.5, 31.5, 17), { pos: [R.x0 + 0.3, 15.7, -42], color: 0x33210f, rough: 0.8 });
  west.add(G.capsule(0.35, 4.6, 8, 3), { pos: [R.x0 + 2.2, 14, -36.4], color: C.iron, rough: 0.4, metal: 0.7 });
  const shelving = (b, x0, x1, z, depth, levels = 4, facing = 1) => {
    for (const x of [x0, x1]) for (const dz of [0, depth * facing]) b.add(G.box(0.7, 30, 0.7), { pos: [x, 15, z + dz], color: 0x4a301c, rough: 0.8 });
    for (let j = 0; j < levels; j++) {
      const y = 2.5 + j * 7.5;
      b.add(G.box(x1 - x0, 0.45, depth), { pos: [(x0 + x1) / 2, y - 0.1, z + depth * facing / 2], color: 0x6e4c2e, color2: 0x7c5836, rough: 0.8 });
      for (let x = x0 + 2.4; x < x1 - 1.5;) {
        const k = rng(), zz = z + depth * facing / 2;
        if (k < 0.25) { PR.cardboardBox(b, x + 1.4, y + 0.12, zz, { w: 4.6, h: 3.4 + rng() * 2, d: depth * 0.8, ry: (rng() - 0.5) * 0.15 }); x += 5.4; }
        else if (k < 0.5) { for (let i = 0; i < 2; i++) for (let s2 = 0; s2 < 2; s2++) PR.can(b, x + i * 1.7, y + 0.12 + s2 * 1.75, zz, { color: rng.pick([C.plasticR, C.plasticY, C.plasticG, C.plasticB]) }); x += 4; }
        else if (k < 0.7) { for (let i = 0; i < 3; i++) PR.jar(b, x + i * 1.6, y + 0.12, zz + (rng() - 0.5), { content: rng.pick([C.sauce, C.olive, 0xd9a43a, 0xe8d9a0]) }); x += 5.4; }
        else if (k < 0.85) { for (let i = 0; i < 3; i++) PR.bottle(b, x + i * 1.3, y + 0.12, zz, { h: 3.8, color: rng.pick([C.glassG, C.oil, C.wine]) }); x += 4.6; }
        else { PR.sack(b, x + 2.2, y + 0.12, zz, { s: 0.8, ry: H }); x += 5.6; }
      }
    }
  };
  shelving(west, R.x0 + 3, R.x0 + 30, R.z0 + 0.8, 6, 4, 1);
  shelving(west, R.x0 + 1, R.x0 + 1 + 0.01 + 5.5, -8, 20, 4, 1);
  // delivery pile: crates, sacks, the open FORMAGGIO crate (start of the film) is added by the game
  PR.crate(west, R.x0 + 7, 0, -70, { w: 7, h: 4.5, d: 9, ry: 0.1 }); PR.crate(west, R.x0 + 7.4, 4.5, -70.4, { w: 6.4, h: 4, d: 8, ry: -0.12 });
  PR.sack(west, R.x0 + 17, 0, -72, { ry: 0.3 }); PR.sack(west, R.x0 + 22, 0, -70.5, { ry: -0.4, s: 0.95 }); PR.sack(west, R.x0 + 19, 4.2, -71.5, { ry: 1.2, s: 0.85 });
  PR.mopBucket(west, STATIONS.mop.x - 4.5, 0, STATIONS.mop.z - 8, 0.6);
  PR.trashBin(west, R.x0 + 6, 0, -8, { color: 0x3f4852 }); PR.trashBin(west, R.x0 + 6.5, 0, 0.5, { color: 0x2f6b46 });
  PR.stool(west, -72, 0, -70, { h: 8 });

  // ---------- east end: dish station ----------
  const east = new Builder();
  slab(tMarble, R.x1 - 11, R.x1, 12.4, 13, -34, 6);
  slab(tTimber, R.x1 - 10.6, R.x1 - 0.2, 0.7, 12.4, -33.5, 5.5);
  for (const z of [-26, -14]) east.add(G.box(7, 0.3, 8.5), { pos: [R.x1 - 5.5, 13.02, z], color: 0x3a3d40, rough: 0.2, metal: 1 });
  east.add(G.torus(2.2, 0.28, 6, 14, PI), { pos: [R.x1 - 1.8, 15.5, -20], rot: [0, H, 0], color: C.brass, rough: 0.25, metal: 1 });
  east.add(G.cyl(0.28, 0.28, 2.6, 8), { pos: [R.x1 - 1.8, 14.3, -17.8], color: C.brass, rough: 0.15, metal: 1 });
  for (let i = 0; i < 3; i++) PR.plateStack(east, R.x1 - 6, 13, -4 + i * 4.2, rng.int(6, 14), 1.9);
  PR.pot(east, R.x1 - 5, 13, 3, { r: 2.4, h: 3.4 }); PR.pot(east, R.x1 - 5.4, 16.6, 3.2, { r: 2.0, h: 2.8, color: C.copper });
  shelving(east, R.x1 - 7, R.x1 - 1, -76, 22, 4, 1);
  PR.trashBin(east, R.x1 - 6, 0, 14);
  // chef's corner at the head of the prep table
  trim.add(G.rbox(14, 0.22, 20, 0.1, 1), { pos: [L.chef.x + 4, 0.11, L.chef.z], color: 0x18181a, rough: 0.9 });

  // ---------- back corridor ----------
  const K = L.corr, cor = new Builder(), tGreen = tPlaster;
  wallW(tTile, K.z0, K.z1, 0, 18, K.x0); wallE(tTile, K.z0, K.z1, 0, 18, K.x1);
  wallW(tGreen, K.z0, K.z1, 18, K.h, K.x0); wallE(tGreen, K.z0, K.z1, 18, K.h, K.x1);
  tCeil.add(G.plane(1, 1), { pos: [(K.x0 + K.x1) / 2, K.h, (K.z0 + K.z1) / 2], rot: [H, 0, 0], scale: [K.x1 - K.x0, K.z1 - K.z0, 1] });
  // the wall the swing doors sit in, plus the warm dining-room glow behind them
  wallS(tGreen, K.x0, K.x1, 30, K.h, K.z1); wallS(tGreen, K.x0, K.x0 + 3, 0, 30, K.z1); wallS(tGreen, K.x1 - 3, K.x1, 0, 30, K.z1);
  glow.add(G.plane(1, 1), { pos: [(K.x0 + K.x1) / 2, 18, K.z1 + 58], rot: [0, PI, 0], scale: [90, 50, 1], color: 0xffa24a, color2: 0xffe6b0, rough: 1, emit: 2.2 });
  wallW(tGreen, K.z1, K.z1 + 60, 0, 44, K.x0 - 30); wallE(tGreen, K.z1, K.z1 + 60, 0, 44, K.x1 + 30);
  for (let z = K.z0 + 12; z < K.z1 - 4; z += 23) {
    slab(tBeam, K.x0, K.x1, K.h - 3.2, K.h, z - 7.6, z - 5.2); cor.add(G.cyl(0.08, 0.08, 5, 5), { pos: [(K.x0 + K.x1) / 2, K.h - 2.5, z], color: 0x1a1a1a, rough: 0.6 }); cor.add(G.cone(2.6, 1.6, 14), { pos: [(K.x0 + K.x1) / 2, K.h - 5.2, z], color: 0xb4683a, rough: 0.35, metal: 1 });
    cor.add(G.sphere(0.8, 10, 8), { pos: [(K.x0 + K.x1) / 2, K.h - 6.1, z], color: 0xffd9a0, rough: 1, emit: 10 }); fx.shafts.push({ x: (K.x0 + K.x1) / 2, y: K.h - 5.6, z, r: 10, h: K.h - 5.6, color: [1.0, 0.72, 0.4], a: 0.07 });
    fx.practicals.push({ x: (K.x0 + K.x1) / 2, y: K.h - 4.5, z, color: 0xffc084, intensity: 300, flicker: 0.06, group: 'corr' });
  }
  for (const [x, f] of [[K.x0 + 0.5, 1], [K.x1 - 0.5, -1]]) {
    cor.add(G.cyl(0.4, 0.4, K.z1 - K.z0, 8), { pos: [x + f * 0.4, K.h - 3, (K.z0 + K.z1) / 2], rot: [H, 0, 0], color: 0xa8563a, rough: 0.4, metal: 0.8 });
    slab(tStone, x - 0.6, x + 0.3 * f + (f > 0 ? 0 : 0.3), 0, 5.2, K.z0, K.z1);
  }
  const sideShelf = (z0, z1, left) => {
    const x = left ? K.x0 + 0.6 : K.x1 - 0.6 - 4.6;
    for (const z of [z0, z1]) for (const dx of [0, 4.6]) cor.add(G.box(0.6, 26, 0.6), { pos: [x + dx, 13, z], color: 0x4a301c, rough: 0.8 });
    for (let j = 0; j < 4; j++) {
      const y = 1.6 + j * 6.4;
      cor.add(G.box(4.6, 0.4, z1 - z0), { pos: [x + 2.3, y - 0.08, (z0 + z1) / 2], color: 0x6e4c2e, rough: 0.8 });
      for (let z = z0 + 1.8; z < z1 - 1.4;) {
        const k = rng();
        if (k < 0.3) { PR.cardboardBox(cor, x + 2.3, y + 0.12, z + 1.6, { w: 3.8, h: 3 + rng() * 1.8, d: 4.2, ry: (rng() - 0.5) * 0.2 }); z += 5; }
        else if (k < 0.55) { for (let i = 0; i < 2; i++) for (let s2 = 0; s2 < 2; s2++) PR.can(cor, x + 1.4 + s2 * 1.7, y + 0.12, z + i * 1.7, { color: rng.pick([C.plasticR, C.plasticY, C.plasticG, C.plasticB]) }); z += 4; }
        else if (k < 0.75) { for (let i = 0; i < 3; i++) PR.jar(cor, x + 2.3 + (rng() - 0.5), y + 0.12, z + i * 1.6, { content: rng.pick([C.sauce, C.olive, 0xd9a43a]) }); z += 5.2; }
        else if (k < 0.9) { for (let i = 0; i < 3; i++) PR.bottle(cor, x + 2.3, y + 0.12, z + i * 1.3, { h: 3.6, color: rng.pick([C.glassG, C.wine, C.oil]) }); z += 4.4; }
        else { PR.sack(cor, x + 2.3, y + 0.12, z + 2, { s: 0.7 }); z += 5; }
      }
    }
  };
  sideShelf(K.z0 + 26, K.z0 + 52, true); sideShelf(K.z0 + 34, K.z0 + 58, false); sideShelf(K.z0 + 66, K.z0 + 94, true); sideShelf(K.z0 + 72, K.z0 + 98, false);
  // lockers + a mop near the kitchen door (the two workers argue here)
  for (let i = 0; i < 3; i++) {
    cor.add(G.rbox(4.6, 26, 3.6, 0.2, 1), { pos: [K.x1 - 2.2, 13.4, K.z0 + 5 + i * 4.8], color: [0x5a3d28, 0x64452c, 0x523724][i], rough: 0.75 });
    cor.add(G.box(0.2, 1.4, 0.3), { pos: [K.x1 - 4.6, 14, K.z0 + 6.4 + i * 4.8], color: C.steel, rough: 0.3, metal: 1 });
    for (let j = 0; j < 4; j++) cor.add(G.box(0.12, 0.2, 2.4), { pos: [K.x1 - 4.56, 22 + j * 0.6, K.z0 + 5 + i * 4.8], color: 0x2a3338, rough: 0.6 });
  }
  PR.mopBucket(cor, K.x1 - 3.2, 0, K.z0 + 24, 0.8);
  cor.add(G.cyl(1.9, 1.9, 0.5, 20), { pos: [K.x0 + 0.3, 27, K.z0 + 16], rot: [0, 0, H], color: 0xf2efe6, rough: 0.3 });
  cor.add(G.torus(1.9, 0.18, 5, 20), { pos: [K.x0 + 0.5, 27, K.z0 + 16], rot: [0, H, 0], color: 0x1d1d20, rough: 0.4 });
  cor.add(G.rbox(1.6, 4.4, 1.6, 0.6, 2), { pos: [K.x0 + 1.1, 12, K.z0 + 22], color: 0xc4201a, rough: 0.3 });

  // ---------- floor-level clutter (the mouse's eye level) ----------
  const clutter = new Builder();
  const drain = (x, z) => { clutter.add(G.box(3, 0.08, 3), { pos: [x, 0.04, z], color: 0x3a3d40, rough: 0.4, metal: 1 }); for (let i = 0; i < 5; i++) clutter.add(G.box(2.6, 0.1, 0.22), { pos: [x, 0.07, z - 1 + i * 0.5], color: 0x16171a, rough: 0.6 }); };
  drain(-20, L.aisleN + 5); drain(30, L.aisleS - 7); drain(-30, L.aisleP + 6); drain(40, L.aisleN + 5.5);
  for (let i = 0; i < 26; i++) {
    const x = -95 + rng() * 170, z = rng.pick([L.aisleN, L.aisleS, L.aisleP]) + (rng() < 0.5 ? -1 : 1) * (5 + rng() * 2.6), k = rng();
    if (k < 0.4) PR.leaf(clutter, x, 0.06, z, 0.8 + rng() * 0.6, rng() * 6, 0.05);
    else if (k < 0.6) clutter.add(G.cyl(0.45, 0.45, 0.07, 10), { pos: [x, 0.04, z], color: C.tomato, rough: 0.3 });
    else if (k < 0.8) clutter.add(G.sphere(0.5, 8, 5), { pos: [x, 0.03, z], scale: [1.4, 0.06, 1.0], color: C.flour, rough: 0.95 });
    else PR.garlic(clutter, x, 0, z, 0.8);
  }


  // ---------- the working kitchen: everything a brigade in full service leaves lying about ----------
  const kit = new Builder();
  { // wall clock over the store shelves
    const cx = -90, cy = 37, cz = R.z0 + 0.3;
    kit.add(G.cyl(2.7, 2.7, 0.4, 24), { pos: [cx, cy, cz], rot: [H, 0, 0], color: 0xf4f0e4, rough: 0.35 });
    kit.add(G.torus(2.7, 0.22, 6, 24), { pos: [cx, cy, cz + 0.2], color: 0x1d1d20, rough: 0.4 });
    for (let i = 0; i < 12; i++) kit.add(G.box(0.12, i % 3 ? 0.3 : 0.55, 0.05), { pos: [cx + Math.sin(i * PI / 6) * 2.2, cy + Math.cos(i * PI / 6) * 2.2, cz + 0.22], rot: [0, 0, -i * PI / 6], color: 0x1d1d20, rough: 0.5 });
    kit.add(G.box(0.16, 1.5, 0.05), { pos: [cx + 0.45, cy + 0.55, cz + 0.24], rot: [0, 0, -0.7], color: 0x1d1d20, rough: 0.5 });
    kit.add(G.box(0.1, 2.1, 0.05), { pos: [cx - 0.75, cy + 0.6, cz + 0.26], rot: [0, 0, 0.9], color: 0x1d1d20, rough: 0.5 });
    kit.add(G.box(0.05, 2.2, 0.05), { pos: [cx + 0.2, cy - 0.9, cz + 0.28], rot: [0, 0, 0.2], color: 0xc4201a, rough: 0.5 });
  }
  { // west wall: fire extinguisher, the allergen board, a hand-wash sink with soap and paper towels
    const wx = R.x0;
    kit.add(G.capsule(1.0, 3.6, 12, 5), { pos: [wx + 1.3, 9.5, -31], color: 0xc4201a, rough: 0.28 });
    kit.add(G.cyl(0.32, 0.4, 1.0, 8), { pos: [wx + 1.3, 12.6, -31], color: 0x1d1d20, rough: 0.4 }); kit.add(G.box(0.5, 0.3, 1.6), { pos: [wx + 1.3, 13.2, -30.6], color: 0x1d1d20, rough: 0.4 });
    kit.add(G.torus(1.0, 0.13, 5, 12, PI), { pos: [wx + 1.5, 11.6, -29.9], rot: [0, H, PI], color: 0x18181a, rough: 0.6 });
    kit.add(G.box(0.08, 3.4, 3.4), { pos: [wx + 0.1, 19.5, -31], color: 0xc4201a, rough: 0.5 }); kit.add(G.box(0.1, 1.6, 0.9), { pos: [wx + 0.14, 19.6, -31], color: 0xf4f0e4, rough: 0.5 });
    kit.add(G.box(0.4, 10.4, 14.4), { pos: [wx + 0.2, 21.5, -20], color: 0x6a4424, rough: 0.6 }); kit.add(G.box(0.42, 9.4, 13.4), { pos: [wx + 0.24, 21.5, -20], color: 0x1f2a24, rough: 0.85 });
    for (let i = 0; i < 9; i++) kit.add(G.box(0.03, 0.14, 2.5 + rng() * 6.5), { pos: [wx + 0.47, 25.2 - i * 0.92, -20 - 2 + rng() * 2.5], color: i === 0 ? 0xf4d77a : i % 4 === 3 ? 0xe9a39a : 0xe9e6dc, rough: 0.9 });
    kit.add(G.rbox(4.4, 2.2, 6, 0.4, 2), { pos: [wx + 2.3, 11.6, -20], color: 0xf2f0ea, rough: 0.12 }); kit.add(G.box(3.2, 0.2, 4.6), { pos: [wx + 2.5, 12.66, -20], color: 0x9aa7ad, rough: 0.1 });
    kit.add(G.cyl(0.6, 0.6, 9, 8), { pos: [wx + 1.4, 6, -20], color: C.steel, rough: 0.3, metal: 1 });
    kit.add(G.torus(1.0, 0.16, 6, 12, PI), { pos: [wx + 1.4, 13.6, -20], rot: [0, 0, 0], color: C.steel, rough: 0.15, metal: 1 });
    kit.add(G.rbox(1.2, 2.4, 1.4, 0.2, 1), { pos: [wx + 0.7, 15.6, -16.6], color: 0xe9f0f2, rough: 0.25 }); kit.add(G.box(1.25, 0.9, 1.0), { pos: [wx + 0.72, 15.2, -16.6], color: 0x4fa3c9, rough: 0.2 });
    kit.add(G.rbox(1.6, 3.6, 4.2, 0.2, 1), { pos: [wx + 0.9, 16.4, -24.4], color: 0xdfe3e6, rough: 0.3 }); kit.add(G.box(0.05, 1.5, 2.4), { pos: [wx + 1.2, 14.2, -24.4], rot: [0, 0, 0.1], color: C.paper, rough: 0.9 });
  }
  { // salamander grill over the griddle, a tool rail on the backsplash, side towels on the oven doors
    const sx = L.hot.x0 + 6 + 2 * 12.2;
    kit.add(G.rbox(9.4, 4.2, 4.4, 0.2, 1), { pos: [sx, 20.6, HZ0 + 2.6], color: 0xaab1b6, rough: 0.34, metal: 1 });
    kit.add(G.box(8.2, 1.5, 0.3), { pos: [sx, 20.2, HZ0 + 4.75], color: 0x0c0b0b, rough: 0.6 }); kit.add(G.box(7.8, 0.22, 0.2), { pos: [sx, 20.75, HZ0 + 4.7], color: 0xff6a1e, rough: 1, emit: 7 });
    kit.add(G.box(8.6, 0.16, 4.6), { pos: [sx, 19.3, HZ0 + 5.4], color: 0x55595d, rough: 0.4, metal: 1 }); kit.add(G.capsule(0.16, 5, 6, 2), { pos: [sx, 19.3, HZ0 + 7.9], rot: [0, 0, H], color: 0x1b1b1e, rough: 0.5 });
    for (const [x0, x1] of [[-12, 12], [36, 60]]) {
      kit.add(G.cyl(0.14, 0.14, x1 - x0, 6), { pos: [(x0 + x1) / 2, 21.4, HZ0 + 0.9], rot: [0, 0, H], color: C.steel, rough: 0.25, metal: 1 });
      for (let x = x0 + 1.2; x < x1 - 0.6; x += 2.3) { const k = rng(); if (k < 0.45) PR.ladle(kit, x, 21.0, HZ0 + 1.0, { ry: H + (rng() - 0.5) * 0.3, s: 0.9 }); else if (k < 0.7) PR.whisk(kit, x, 21.0, HZ0 + 1.0, { ry: rng() * 3, s: 0.9 }); else if (k < 0.85) kit.add(G.box(1.5, 3.0, 0.08), { pos: [x, 19.6, HZ0 + 1.0], rot: [0, 0, (rng() - 0.5) * 0.1], color: 0xb9bdc1, rough: 0.3, metal: 1 }); }
    }
    units.forEach((kind, i) => { if (kind !== 'range' || i % 2) return; const x = L.hot.x0 + 6 + i * 12.2 + 2.4; kit.add(G.box(2.3, 3.6, 0.16), { pos: [x, 6.9, HZ1 + 1.12], rot: [0.04, 0, 0.03], color: 0xeee8da, rough: 0.95, paint: (px, py, pz, nx, ny, nz, c) => { if (Math.abs(px) > 0.55 && Math.abs(px) < 0.8) c.setRGB(0.2, 0.32, 0.6); } }); kit.add(G.box(2.4, 0.3, 0.5), { pos: [x, 8.7, HZ1 + 0.95], color: 0xeee8da, rough: 0.95 }); });
  }
  { // mise en place on the pass: a row of steel tubs, squeeze bottles, a stack of side towels
    const z = P.z0 + 1.7, cols = [C.basil, C.tomato, C.cheese, 0xf3ead2, C.olive, C.onion, C.pepperY, 0x8c2a22, C.leaf];
    cols.forEach((c, i) => { const x = -22 + i * 2.3; kit.add(G.box(2.1, 1.5, 2.9), { pos: [x, P.top + 0.75, z], color: 0xb9c0c5, rough: 0.3, metal: 1 }); kit.add(G.box(1.8, 0.2, 2.6), { pos: [x, P.top + 1.5, z], color: c, rough: 0.7 }); });
    for (let i = 0; i < 3; i++) { kit.add(G.cyl(0.42, 0.48, 2.6, 8), { pos: [0.6 + i * 1.2, P.top + 1.3, z], color: [0xd93a2a, 0xe6b32c, 0x3f8f5a][i], rough: 0.4 }); kit.add(G.cone(0.2, 0.9, 6), { pos: [0.6 + i * 1.2, P.top + 3.0, z], color: 0xf2efe6, rough: 0.4 }); }
    for (let i = 0; i < 5; i++) kit.add(G.rbox(2.8, 0.24, 2, 0.08, 1), { pos: [-60 + (i % 2) * 0.1, P.top + 0.12 + i * 0.24, z + 0.2], rot: [0, i * 0.05, 0], color: i % 2 ? 0xe9e2d2 : 0xdcd4c2, rough: 0.95 });
  }
  { // deliveries in the south-west corner: produce crates, flour, a case of wine; a wine rack by the door
    const x = R.x0 + 6, z = 17;
    PR.crate(kit, x, 0, z, { w: 8, h: 4.4, d: 6.4, ry: 0.06 }); PR.crate(kit, x + 0.3, 4.4, z - 0.2, { w: 7.6, h: 4, d: 6, ry: -0.08 });
    for (let i = 0; i < 9; i++) PR.lemon(kit, x - 2.6 + (i % 3) * 2.4 + rng(), 8.4, z - 1.7 + Math.floor(i / 3) * 1.5, 1.5, i);
    PR.crate(kit, x + 1, 0, z - 8, { w: 8, h: 4.2, d: 6.2, ry: -0.12 }); for (let i = 0; i < 8; i++) PR.tomato(kit, x - 1.6 + (i % 4) * 1.8, 4.3, z - 9 + Math.floor(i / 4) * 2 + rng() * 0.4, 1.5);
    PR.sack(kit, x + 9.5, 0, z + 2.5, { ry: 0.4 }); PR.sack(kit, x + 9, 4.2, z + 2.8, { ry: 0.9, s: 0.9 });
    const ex = R.x1 - 1.4;
    kit.add(G.box(2.6, 12.6, 12.6), { pos: [ex, 20.5, 14.5], color: 0x4a2f1a, rough: 0.7 });
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { kit.add(G.box(0.3, 2.1, 2.1), { pos: [ex - 1.25, 15.6 + j * 2.45, 9.6 + i * 2.45], color: 0x120c08, rough: 0.9 }); if (rng() < 0.8) kit.add(G.cyl(0.62, 0.62, 0.5, 8), { pos: [ex - 1.5, 15.6 + j * 2.45, 9.6 + i * 2.45], rot: [0, 0, H], color: rng() < 0.5 ? 0x7a1f2a : C.glassG, rough: 0.2 }); }
  }
  // grime: scuffs, drips and worn patches where the brigade stands all night
  for (let i = 0; i < 46; i++) {
    const line = rng() < 0.6, x = line ? L.hot.x0 + rng() * (L.hot.x1 - L.hot.x0) : -100 + rng() * 180, z = line ? HZ1 + 1.5 + rng() * 9 : rng.pick([A.z0 - 2.5, A.z1 + 2, B.z0 - 2, B.z1 + 2, P.z0 - 2]) + (rng() - 0.5) * 2;
    kit.add(G.sphere(1, 10, 4), { pos: [x, 0.012, z], rot: [0, rng() * 3, 0], scale: [0.7 + rng() * 2.2, 0.006, 0.4 + rng() * 1.2], color: rng() < 0.3 ? 0x6a5a48 : 0x2a211b, rough: rng() < 0.4 ? 0.25 : 0.9 });
  }
  for (let x = hx0 + 4; x < hx1 - 3; x += 5.3) if (rng() < 0.6) kit.add(G.box(0.5 + rng() * 0.6, 1.5 + rng() * 3.5, 0.04), { pos: [x + rng() * 3, 28 - rng() * 1.5, HZ1 + 4.02], color: 0x6f6252, rough: 0.6, metal: 0.4 });
  fx.steam.push({ x: R.x1 - 5.5, y: 13.6, z: -26, rate: 2.4, size: 2.8 });

  // ---------- the trattoria dressing: sacks, crates, cheeses, hanging hams, arches, windows ----------
  if (!new URLSearchParams(location.search).has("nodress")) dressTrattoria({ root, fx, std, slab, tStone, tTimber, tPlaster, BEAMS, mats });

  // ---------- assemble ----------
  const add = (m, cast = true, receive = true) => { m.castShadow = cast; m.receiveShadow = receive; root.add(m); return m; };
  add(tFloor.mesh(mFloor), false, true).name = 'floor';
  add(tBack.mesh(mTile), false, true);
  add(tSteel.mesh(mSteel), true, true);
  add(tStone.mesh(mStone), true, true);
  add(tTimber.mesh(mTimber), true, true);
  add(tBeam.mesh(mBeam), false, true);
  add(tPlaster.mesh(mPlaster), false, true);
  add(tCeil.mesh(mCeil), false, false);
  add(tMarble.mesh(mMarble), true, true);
  add(tTopA.mesh(mTopA), true, true);
  add(trim.mesh(VPBR), false, true);
  add(lamps.mesh(VPBR_DS), false, false);
  add(hot.mesh(VPBR), true, true); add(hotProps.mesh(VPBR), true, true);
  add(isA.mesh(VPBR), true, true); add(topA.mesh(VPBR), true, true);
  add(isB.mesh(VPBR), true, true); add(topB.mesh(VPBR), true, true);
  add(ps.mesh(VPBR), true, true); add(psTop.mesh(VPBR), false, true);
  add(glow.mesh(VPBR), false, false);
  add(west.mesh(VPBR), true, true); add(east.mesh(VPBR), true, true);
  add(cor.mesh(VPBR), true, true);
  add(clutter.mesh(VPBR), false, true);
  add(kit.mesh(VPBR), true, true).name = 'kit';

  return { root, fx, mats };
}
const rnd3 = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
