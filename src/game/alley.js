// ACT 3 - "Vico del Forno": out of the trattoria's back door into a night alley (the owner's picture: pink and ochre walls,
// bougainvillea, lanterns, a scaffold up the left-hand house, the moon). The head chef bursts out after him, out of his mind, a pan
// in his fist: MI HAI DISTRUTTO IL RISTORANTE! The rat goes UP - the scaffold's switchback decks, three storeys, the chef pounding up
// behind and swinging at him - onto the roof, and over the gap to the next roof, where the alley's rats are waiting for him.
//   alley  (cine) the door, the chef's rant (Italian, and in Hebrew under it), the alley and the scaffold
//   climb  (run)  the street, three decks up the scaffold (pots off the sills, a sheet on a line, crates, the chef's pan), roof A
//   leap   (run)  roof A's last stretch and THE GAP: the later he jumps, the further he flies - too late and he is over nothing
//   cheer  (cine) roof B: the rats cheer him; the chef, who leapt after him, is down in the awning below
import * as THREE from 'three';
import { RunClip, CineClip } from './game.js';
import { Path } from './path.js';
import { Hazard } from './hazards.js';
import { Chaser } from './actors.js';
import { L } from '../world/layout.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, smooth, ease } from '../engine/util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const OX = 1400, OZ = 0;                         // (far from the other sets: a cut takes him there)
const TOP = 48, DECK_W = 11, GAP = 12;           // (the roof's height; the scaffold deck's width; the gap between the roofs)

export function buildAlley(game, X = {}) {
  const scene = game.scene, mouse = game.mouse, dir = game.director, SP = X.speed ?? 17, CAM = X.cam || {};
  const au = () => game.audio;
  const root = new THREE.Group(); root.name = 'alley'; root.visible = false; scene.add(root);
  const P = (x, z, r = 0) => ({ x: OX + x, z: OZ + z, r });

  // ================================================================== the route: street, three switchback decks, roof A, the gap, roof B
  const pts = [P(-4, -9), P(-4, 100, 6), P(-16, 100, 6), P(-16, 40, 6), P(-4, 40, 6), P(-4, 100, 6), P(-60 - GAP - 40, 100)];
  let sC0 = 0, sTop = 1, sEdge = 0;
  const yFn = (s) => (s <= sC0 ? 0 : s >= sTop ? TOP : TOP * ((s - sC0) / (sTop - sC0)));
  const PATH = new Path(pts, yFn);
  // (marks along the route: scan forward from a start, so the decks that lie over each other in plan are told apart)
  const sNear = (x, z, from = 0) => { let best = from, bd = 1e9; for (let i = Math.floor(from / 0.2); i < PATH.n; i++) { const d = (PATH.xs[i] - OX - x) ** 2 + (PATH.zs[i] - OZ - z) ** 2; if (d < bd) { bd = d; best = i * 0.2; } if (bd < 0.05 && d > 4) break; } return best; };
  sC0 = sNear(-4, 40); const sTurn1 = sNear(-10, 100, sC0); const sL2 = sNear(-16, 70, sTurn1); const sTurn2 = sNear(-10, 40, sL2); const sL3 = sNear(-4, 70, sTurn2);
  sTop = sNear(-4, 97, sL3); const sRoofA = sNear(-22, 100, sTop); sEdge = sNear(-60, 100, sRoofA); const sLand = sEdge + GAP, S_END = sNear(-60 - GAP - 30, 100, sEdge);
  const _f = {}, _g = {};
  const W = (s, lat, out = V()) => { const f = PATH.at(s, _g); return out.set(f.x + f.rx * lat, f.y, f.z + f.rz * lat); };

  // ================================================================== the set
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0, flatShading: true, ...o });
  const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const BK = new Map(), _bm = new THREE.Matrix4(), _be = new THREE.Euler(), _bq = new THREE.Quaternion(), _bs = new THREE.Vector3(1, 1, 1), _bp = new THREE.Vector3();
  const put = (geo, m, x, y, z, ry = 0, rz = 0) => { _be.set(0, ry, rz); _bq.setFromEuler(_be); _bp.set(OX + x, y, OZ + z); _bm.compose(_bp, _bq, _bs); geo.applyMatrix4(_bm); for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') geo.deleteAttribute(k); if (!BK.has(m)) BK.set(m, []); BK.get(m).push(geo.index ? geo.toNonIndexed() : geo); };
  const box = (w, h, d, m, x, y, z, ry = 0, rz = 0) => put(new THREE.BoxGeometry(w, h, d), m, x, y, z, ry, rz);
  const ico = (r, m, x, y, z) => put(new THREE.IcosahedronGeometry(r, 0), m, x, y, z);
  const M = {
    pink: mat(0xc9737a), ochre: mat(0xd59a52), rose: mat(0xb8545e), peach: mat(0xe0a77c), stone: mat(0x6e5a52), cobble: mat(0x4a3c3a, { roughness: 0.6 }),
    wood: mat(0x7a5634), pole: mat(0x8d8a86, { metalness: 0.5, roughness: 0.5 }), tile: mat(0x9a4a32), shutter: mat(0x2f5e3e), awn: mat(0xd23a3a),
    win: glow(0xffc46a), winDim: glow(0xc98a3e), moon: glow(0xfff4d8), bulb: glow(0xffd27a), flower: mat(0xd62f8a, { emissive: 0x3a0820 }), leaf: mat(0x2f6a32),
    sky: new THREE.MeshBasicMaterial({ color: 0x141d44, side: THREE.BackSide, fog: false }), pot: mat(0xb8603a), sheet: mat(0xf1ece2, { side: THREE.DoubleSide }), crate: mat(0x8a6236),
    rat: mat(0x8a8590), ratB: mat(0x5c5866), ear: mat(0xd79aa0),
  };
  // the sky, the moon, the hill town far off
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 24, 12), M.sky); sky.position.set(OX - 30, 0, OZ + 60); root.add(sky);
  ico(9, M.moon, -150, 190, 330);
  for (let i = 0; i < 40; i++) { const a = (i / 40) * 1.6 - 0.2; box(3 + (i % 3), 2, 3, M.win, -140 + Math.cos(a) * 260, 60 + 18 * Math.sin(i * 1.7), 260 + Math.sin(a) * 120); }
  // the alley floor
  box(140, 1, 260, M.cobble, -30, -0.5, 60);
  // the houses: [x0, x1, z0, z1, height, material]
  const houses = [
    [-60, -22, 30, 112, TOP, M.pink],                    // A: the scaffold's house - its roof is the way across
    [-60 - GAP - 40, -60 - GAP, 64, 136, TOP, M.ochre],  // B: the rats' roof
    [12, 44, -20, 40, 62, M.rose], [12, 40, 40, 90, 70, M.peach], [12, 46, 90, 150, 56, M.pink],
    [-60, -22, -40, 30, 40, M.ochre], [-50, 30, 150, 175, 80, M.rose], [-130, -112, 30, 140, 60, M.peach],
    [-30, 12, -40, -12, 34, M.stone],                    // the trattoria's back wall (the door)
  ];
  for (const [x0, x1, z0, z1, h, m] of houses) {
    box(x1 - x0, h, z1 - z0, m, (x0 + x1) / 2, h / 2, (z0 + z1) / 2);
    box(x1 - x0 + 1.2, 1.2, z1 - z0 + 1.2, M.tile, (x0 + x1) / 2, h - 0.65, (z0 + z1) / 2);      // (the cornice)
    // windows (lit, a few dark), shutters, sills with flowers on the faces that look into the alley
    for (const face of [x0 > 0 ? x0 : null, x1 < 0 ? x1 : null]) {
      if (face === null) continue; const out = face === x0 ? -1 : 1;
      for (let y = 9; y < h - 6; y += 14) for (let z = z0 + 7; z < z1 - 5; z += 13) {
        const lit = ((y * 7 + z * 13) % 5) > 1;
        box(0.3, 5.2, 3.2, lit ? M.win : M.winDim, face + out * 0.2, y, z);
        box(0.4, 5.6, 1.5, M.shutter, face + out * 0.3, y, z - 2.5); box(0.4, 5.6, 1.5, M.shutter, face + out * 0.3, y, z + 2.5);
        box(1.6, 0.5, 4.2, M.stone, face + out * 0.8, y - 3, z);
        if ((y + z) % 3 < 2) for (let k = -1; k <= 1; k++) ico(0.75, k ? M.flower : M.leaf, face + out * 1.2, y - 2.1, z + k * 1.3);
      }
    }
  }
  // the trattoria's door: warm light inside, an awning over it
  box(7, 11, 0.4, M.win, -4, 5.5, -11.6); box(12, 0.5, 5, M.awn, -4, 13, -9.5);
  // bougainvillea over the walls
  for (let i = 0; i < 70; i++) ico(1.2 + (i % 3) * 0.5, i % 4 ? M.flower : M.leaf, 12.5, 14 + ((i * 37) % 40), -20 + ((i * 53) % 170));
  // an awning down the alley (the chef comes down in it), barrels, a table with the checked cloth
  box(10, 0.6, 14, M.awn, 6, 16, 100, 0, -0.25);
  box(3, 4, 3, M.wood, 8, 2, 60); box(3, 4, 3, M.wood, 8, 2, 66); box(6, 3.4, 6, mat(0xd8d0c6), 4, 1.7, 80);
  // string lights across the alley and lanterns on the walls
  for (let j = 0; j < 4; j++) { const z = 15 + j * 32; for (let i = 0; i <= 14; i++) { const u = i / 14; ico(0.35, M.bulb, lerp(-21, 11, u), 30 + j * 4 - 6 * Math.sin(Math.PI * u), z); } }
  for (const [x, z] of [[-21, 10], [11, 30], [11, 120], [-21, 60]]) { box(1.2, 2.2, 1.2, M.bulb, x, 18, z); }
  const lights = [];
  const hemi = new THREE.HemisphereLight(0x5a6ab8, 0x3a2418, 1.1); root.add(hemi);
  const moonL = new THREE.DirectionalLight(0x9fb2ff, 0.9); moonL.position.set(OX - 150, 190, OZ + 330); moonL.target.position.set(OX, 0, OZ + 60); root.add(moonL, moonL.target);
  for (const [x, y, z, i] of [[-4, 10, -6, 60], [-10, 24, 40, 90], [-10, 40, 100, 90], [-60, 56, 100, 110], [0, 30, 120, 70]]) { const p = new THREE.PointLight(0xffb060, i, 70, 1.6); p.position.set(OX + x, y, OZ + z); root.add(p); lights.push(p); }

  // the scaffold: a deck of planks along the climb (steps), poles and a rail on the open side
  const deckIM = new THREE.InstancedMesh(new THREE.BoxGeometry(DECK_W, 0.5, 2.1), M.wood, 400), poleIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.25, 1, 5), M.pole, 260);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V(), _p = V(), _e = new THREE.Euler();
  let nd = 0, np = 0;
  for (let s = sC0 - 2; s < sRoofA + 2 && nd < 400; s += 2) {
    const f = PATH.at(s, _f); _e.set(0, f.heading, 0); _q.setFromEuler(_e); _p.set(f.x, f.y - 0.25, f.z); _s.set(1, 1, 1); _m.compose(_p, _q, _s); deckIM.setMatrixAt(nd++, _m);
    if (Math.round(s / 2) % 4 === 0 && np < 258) for (const sd of [-1, 1]) { const x = f.x + f.rx * sd * (DECK_W / 2 - 0.3), z = f.z + f.rz * sd * (DECK_W / 2 - 0.3), hh = f.y + 3.2; _p.set(x, hh / 2, z); _s.set(1, hh, 1); _q.identity(); _m.compose(_p, _q, _s); poleIM.setMatrixAt(np++, _m); }
  }
  deckIM.count = nd; poleIM.count = np; deckIM.instanceMatrix.needsUpdate = poleIM.instanceMatrix.needsUpdate = true; root.add(deckIM, poleIM);
  // roof A's top (from the scaffold over onto it) and roof B: a flat roof with chimneys and a skylight
  box(18, 0.5, DECK_W, M.wood, -13, TOP - 0.25, 100);
  for (const [x, z] of [[-30, 60], [-44, 84], [-52, 46], [-90, 120], [-104, 80]]) { box(3, 6, 3, M.stone, x, TOP + 3, z); }
  for (const [m, gs] of BK) { const mesh = new THREE.Mesh(mergeGeometries(gs, false), m); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; root.add(mesh); }

  // ================================================================== the rats on roof B
  const rats = [];
  for (let i = 0; i < 11; i++) {
    const g = new THREE.Group(), sc = 0.9 + 0.25 * ((i * 7) % 3) / 2;
    const body = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), i % 3 ? M.rat : M.ratB); body.scale.set(0.9, 1.25, 0.9); body.position.y = 1.3; g.add(body);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.5, 6), i % 3 ? M.rat : M.ratB); head.rotation.x = Math.PI / 2; head.position.set(0, 2.6, 0.55); g.add(head);
    for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.5, 6), M.ear); e.position.set(sd * 0.5, 3.15, 0.25); g.add(e); const a = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 1.3, 4), M.rat); a.position.set(sd * 0.85, 2.1, 0.2); a.rotation.z = sd * 2.5; a.name = 'arm' + sd; g.add(a); }
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.04, 2.6, 4), M.ear); tail.position.set(0, 0.5, -1.4); tail.rotation.x = 1.2; g.add(tail);
    g.scale.setScalar(sc); const p = W(sLand + 6 + i * 2.3, (i % 2 ? 1 : -1) * (6.5 + (i * 3) % 5)); g.position.set(p.x, TOP, p.z); g.userData = { ph: i * 1.3, x: p.x, z: p.z };
    root.add(g); rats.push(g);
  }
  const cheerRats = (t, k) => { for (const r of rats) { const u = r.userData, j = Math.abs(Math.sin(t * 7 + u.ph)) * 1.6 * k; r.position.y = TOP + j; r.lookAt(mouse.root.position.x, TOP + 1.5, mouse.root.position.z); for (const sd of [-1, 1]) { const a = r.getObjectByName('arm' + sd); a.rotation.z = sd * lerp(2.5, 0.4 + 0.5 * Math.sin(t * 14 + u.ph), k); } } };

  // ================================================================== the chef (a pan in his fist)
  const BACK = 27;      // (behind the lens: he is heard, and his pans come over it - he is seen whole at the door and at the gap)
  const chef = new Chaser(game, 'chef', 1); chef.h.root.visible = false; chef.pan.visible = false; chef.back = BACK;
  const CF = { dy: 0, leap: 0, fallV: 0, swing: null };
  const chefPlace = (g, dt, heroS) => {
    chef.h.root.visible = true; chef.pan.visible = true;
    chef.update(dt, heroS);
    const f = PATH.at(Math.max(0, chef.s), _f); let dy = f.y;
    if (CF.leap > 0) {      // over the edge after him: up, out over the gap - and down
      CF.leap += dt; const t = CF.leap; dy = TOP + 9 * t - 26 * t * t; chef.s = Math.min(chef.s, sEdge + 9);
      chef.h.root.rotation.x = clamp(t * 1.4, 0, 1.3);
      if (dy < 18 && !CF.splat) { CF.splat = true; au()?.sfx('crash', 1.2); au()?.sfx('smash', 1); }
      if (dy < -20) { chef.h.root.visible = false; chef.pan.visible = false; }
    } else chef.h.root.rotation.x = 0;
    chef.h.root.position.y += dy; chef.pan.position.y += dy;
    const cp = game.app.camera.position, near = Math.hypot(chef.h.root.position.x - cp.x, chef.h.root.position.z - cp.z) < 7.5 && CF.leap === 0;
    if (near) { chef.h.root.visible = false; chef.pan.visible = false; }      // (nobody swells in front of the lens)
  };
  // the swing: the pan up over his head, then down onto the lane he has picked (he lunges up beside the rat for it)
  const swingAt = (hz, tti, low = false) => {
    if (tti > 1.6 || tti < -0.5) { if (CF.swing === hz) { CF.swing = null; chef.swing = null; chef.back = BACK; } return; }
    CF.swing = hz; chef.back = BACK;
    const lane = hz.lanes.length === 1 ? hz.lanes[0] : 0, Hp = W(hz.sHit, lane * L.lane), f = PATH.at(Math.max(0, chef.s), _f);
    Hp.y -= f.y; if (low) Hp.y += 2.2;      // (in chef space: Chaser works at floor 0 - his feet's height is added after)
    const k = tti > 0.22 ? 0 : smooth((0.22 - tti) / 0.2) * (1 - smooth((-0.25 - tti) / 0.25));
    chef.swing = { k, raise: smooth((1.4 - tti) / 0.6), H: Hp };
    if (tti < 0.05 && !hz.slammed) { hz.slammed = true; au()?.sfx(low ? 'swish' : 'clang', 1.1); const p = W(hz.sHit, lane * L.lane); game.fx.dust(p.x, p.y, p.z, 6, 3, 0.5); }
  };

  // ================================================================== the threats
  const mk = (o) => new Hazard({ lead: 70, linger: 20, slowScale: 1, marker: false, ...o });
  // pots knocked off the sills above: they come down on his lane (the shadow says where)
  const potMesh = () => { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.75, 1.6, 7), M.pot); g.add(p); for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), k % 2 ? M.flower : M.leaf); f.position.set(Math.cos(k * 1.6) * 0.5, 1.1, Math.sin(k * 1.6) * 0.5); g.add(f); } g.visible = false; root.add(g); return g; };
  const pot = (s) => {
    const h = mk({ type: 'pot', kind: 'lane', aim: 'player', lockAt: 1.0, tele: 1.15, zone: [1.6, 1.2], marker: true, markerSize: [2.2, 2.2], fail: 'squash', sHit: s, noTrail: true });
    h.pickLanes = (lane) => [lane];
    h.mesh = potMesh();
    h.anim = (tti) => {
      const m = h.mesh, k = clamp(1 - tti / 1.0); m.visible = tti < 1.0 && tti > -0.3 && !h.broke;
      const lane = h.lanes[0] ?? 0, p = W(h.sHit, lane * L.lane); m.position.set(p.x, p.y + 0.8 + 30 * (1 - k * k), p.z); m.rotation.set(tti * 3, 0, tti * 2);
      if (tti <= 0 && !h.broke) { h.broke = true; m.visible = false; au()?.sfx('smash', 0.9); game.fx.dust(p.x, p.y, p.z, 8, 3, 0.5); }
    };
    h.onReset = () => { h.broke = false; };
    return h;
  };
  // a sheet on a line strung across the deck: under it (slide)
  const sheet = (s) => {
    const h = mk({ type: 'sheet', kind: 'high', lanes: [-1, 0, 1], tele: 1.1, zone: [1.4, 1.0], fail: 'bonk', sHit: s, h: 1.1 });
    const f = PATH.at(s, _f), g = new THREE.Group(); g.position.set(f.x, f.y, f.z); g.rotation.y = f.heading; root.add(g);
    const cl = new THREE.Mesh(new THREE.PlaneGeometry(DECK_W - 1, 4.2, 6, 2), M.sheet); cl.position.y = 4.0; g.add(cl);
    const ln = new THREE.Mesh(new THREE.BoxGeometry(DECK_W + 1, 0.12, 0.12), M.pole); ln.position.y = 6.1; g.add(ln);
    for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 6.4, 5), M.pole); p.position.set(sd * (DECK_W / 2 + 0.3), 3.2, 0); g.add(p); }
    h.anim = (tti, dt) => { cl.rotation.x = 0.12 * Math.sin(game.playTime * 3 + s); };
    return h;
  };
  // a crate (or a chimney pot on the roof) right across the way: over it (jump)
  const crate = (s, m = M.crate) => {
    const h = mk({ type: 'crate', kind: 'low', lanes: [-1, 0, 1], tele: 1.1, zone: [1.0, 1.2], fail: 'trip', sHit: s, h: 1.1 });
    const f = PATH.at(s, _f), g = new THREE.Group(); g.position.set(f.x, f.y, f.z); g.rotation.y = f.heading; root.add(g);
    for (let k = -1; k <= 1; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.5 + 0.25 * (k & 1), 1.8), m); b.position.set(k * 3.05, 0.78, 0); b.rotation.y = 0.08 * k; g.add(b); }
    return h;
  };
  // the chef's pan: down onto his lane (move) - or swept flat across the deck at his height (slide)
  const panMesh = () => { const g = new THREE.Group(); const d = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.2, 0.35, 9), M.pole); g.add(d); const hd = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, 2.6), M.wood); hd.position.z = 2.6; g.add(hd); g.visible = false; root.add(g); return g; };
  const slam = (s) => {      // a pan he hurls after him: over the lens, spinning, down onto his lane (the shadow says where)
    const h = mk({ type: 'chefpan', kind: 'lane', aim: 'player', lockAt: 0.95, tele: 1.1, zone: [1.5, 1.2], fail: 'squash', sHit: s, noTrail: true, marker: true, markerSize: [2.4, 2.4] });
    h.pickLanes = (lane) => [lane]; h.mesh = panMesh();
    h.anim = (tti) => {
      const m = h.mesh, F = 1.1; m.visible = tti < F && tti > -0.25 && !h.slammed;
      if (tti < F && tti > 0) { const u = 1 - tti / F, lane = h.lanes[0] ?? 0, a = W(h.sHit - 34, 0), b = W(h.sHit, lane * L.lane); m.position.set(lerp(a.x, b.x, u), lerp(a.y + 15, b.y + 0.4, u) + 9 * Math.sin(Math.PI * u), lerp(a.z, b.z, u)); m.rotation.set(0, tti * 14, 0.3); }
      if (tti < 1.15 && !h.yelled) { h.yelled = true; au()?.voice?.('chef', 'TOPO!', 1.5); }
      if (tti <= 0 && !h.slammed) { h.slammed = true; m.visible = false; au()?.sfx('clang', 1.1); const p = W(h.sHit, (h.lanes[0] ?? 0) * L.lane); game.fx.dust(p.x, p.y, p.z, 6, 3, 0.5); }
    };
    h.onReset = () => { h.slammed = false; h.yelled = false; }; return h;
  };
  const sweep = (s) => { const h = mk({ type: 'chefsweep', kind: 'high', lanes: [-1, 0, 1], tele: 1.1, zone: [1.3, 1.0], fail: 'bonk', sHit: s }); h.anim = (tti) => swingAt(h, tti, true); h.onReset = () => { h.slammed = false; }; return h; };
  const HZ = [
    pot(sC0 - 14), slam(sC0 + 26), pot(sC0 + 46),                     // the street and the first deck
    sheet(sL2 - 14), crate(sL2 + 12), pot(sL2 + 34),                  // the second deck
    slam(sL3 - 10), crate(sL3 + 16, M.stone), sheet(sL3 + 34),        // the third deck
    crate(sRoofA + 14, M.stone), slam(sRoofA + 28),                   // roof A
  ];
  for (const h of HZ) { const r0 = h.reset.bind(h); h.reset = (s, g) => { r0(s, g); h.onReset?.(); }; }
  // THE GAP. A jump off the edge: the later he takes off, the further he flies (he has his whole run-up in it). Too early, and he
  // comes down in the gap; too late, he is over nothing. Over the gap the only safe place is the air.
  const GJ = { took: false, T: 0, d: 99 };
  const gap = mk({ type: 'gap', kind: 'low', lanes: [-1, 0, 1], tele: 1.25, zone: [0, GAP], fail: 'squash', sHit: sEdge, slowScale: 1 });
  gap.hits = (pl) => !pl.air;
  gap.inDanger = (pl) => !pl.air && GJ.d < 3.2 && GJ.d > -0.5;      // (the tools' hint: the right moment)
  gap.anim = (tti, dt, g, c) => {
    const pl = g.player, d = (sEdge - c.s); GJ.d = d;
    if (pl.air && !GJ.took && d >= -0.2 && d < 14) { GJ.took = true; GJ.T = lerp(0.6, 1.18, clamp(1 - d / 8.5)); pl._jump(GJ.T); au()?.sfx('whoosh', 1); }
    if (!pl.air && tti > 0.05) GJ.took = false;
    // the last moment: the world holds its breath
    if (tti < 0.1 && CF.leap === 0 && g.state === 'play') { CF.leap = 0.001; au()?.voice?.('chef', 'TI PRENDO!', 1.6); }
  };
  gap.onReset = () => { GJ.took = false; };
  { const r0 = gap.reset.bind(gap); gap.reset = (s, g) => { r0(s, g); gap.onReset(); }; }
  const hazards = [...HZ, gap];

  // ================================================================== the clips
  let saved = null, on = false;
  const enter = (g) => {
    if (on) return; on = true; root.visible = true;
    au()?.scene?.('chase'); au()?.music?.(true, 0.6);
  };
  const leave = () => {
    if (!on) return; on = false; root.visible = false; chef.h.root.visible = false; chef.pan.visible = false;
    if (saved) { if (saved.bg?.isColor && scene.background?.isColor) scene.background.copy(saved.bg); else scene.background = saved.bg; if (saved.fog && scene.fog) { scene.fog.color.copy(saved.fog[0]); scene.fog.density = saved.fog[1]; } saved = null; }
  };
  const ITA = 'MI HAI DISTRUTTO IL RISTORANTE, TOPO MALEDETTO!', HEB = '!הרסת לי את המסעדה, עכבר מטומטם';
  const doorZ = OZ - 11, S0 = (doorZ + 24.8) - (OZ - 9);
  const alley = new CineClip(game, {
    name: 'alley', dur: 4.6, bars: true, held: 0.4, dof: 0.6,
    onEnter(g) {
      enter(g); g.player.reset(0); mouse.override = null; mouse.root.visible = true; g.groundY = 0; this.said = 0;
      chef.startChase(PATH, -16, 0, 0); chef.back = BACK; CF.leap = 0; CF.splat = false; chef.h.root.rotation.x = 0; dir.cut();
    },
    onUpdate(g, c, t) {
      // the rat: out of the door, a few strides, a look back over his shoulder; then off up the alley
      const z = doorZ + 2 + 5 * Math.min(t, 1.2) + (t > 3.4 ? (t - 3.4) * 14 : 0);
      mouse.root.position.set(OX - 4, 0, z); mouse.root.rotation.set(0, t > 1.2 && t < 3.4 ? Math.PI * 0.85 : 0, 0); mouse.setState('run', 0.1); g.mparams.runRate = t > 1.2 && t < 3.4 ? 4 : 24;
      // the chef: bursts out of the door at 0.9 s, stops, the pan up - THE RANT - and goes for him
      const cz = t < 0.9 ? doorZ - 6 : t < 3.6 ? lerp(doorZ - 6, doorZ + 3, smooth((t - 0.9) / 0.5)) : doorZ + 3 + (t - 3.6) * 12;
      chef.s = cz - (OZ - 9); chef.mode = 'chase'; chef.h.root.visible = t > 0.85; chef.pan.visible = t > 0.85;
      chef.update(1 / 60, chef.s + chef.back); chef.swing = { k: 0, raise: t > 1.3 && t < 3.6 ? 1 : 0.5, H: null };
      if (t > 1.5 && !this.said) { this.said = 1; au()?.voice?.('chef', ITA, 1.8); const hp = chef.h.headPos(); g.say(ITA, hp.x, hp.y + 3, hp.z, { life: 2.3, size: 1.0, kind: 'shout', lead: true }); g.say(HEB, hp.x, hp.y - 4, hp.z, { life: 2.3, size: 0.8, kind: 'shout', lead: true, tilt: 0 }); }
      // the lens: low in the alley, ahead of the rat, looking back at the door (the rant) - then up at the house and its scaffold
      if (t < 3.2) { const k = smooth(t / 3.2); dir.free(OX + 3, 5 + 1.5 * k, doorZ + 36 - 5 * k, OX - 4, 9.5 + 1 * k, doorZ, 50 - 6 * k, 0, 80); g.focusAt(OX - 4, 7, doorZ + 3); }
      else { const k = smooth((t - 3.2) / 1.4); dir.free(OX + 6, 3 + 6 * k, OZ + 2, OX - 10, 10 + 22 * k, OZ + 70, 54, 0, 80); g.focusAt(OX - 4, 2, z); }
    },
  });
  const CK = { ...CAM, dist: 21, height: 11.5, lookY: 1.2, fovH: (CAM.fovH ?? 50) + 4 };      // (high and back: the chef behind him in the picture, never over the lens)
  const climb = new RunClip(game, {
    name: 'climb', path: PATH, speed: SP, s0: S0, s1: sRoofA + 36, hazards: HZ,
    camKeys: [{ s: S0, ...CK }, { s: sC0, ...CK }, { s: sTop, ...CK, height: CK.height + 3 }, { s: sRoofA + 36, ...CK }],
    onEnter(g, c) { enter(g); chef.startChase(PATH, c.s - BACK, 0, 0); chef.back = BACK; CF.leap = 0; chef.h.root.rotation.x = 0; dir.cut(); },
  });
  const leap = new RunClip(game, {
    name: 'leap', path: PATH, speed: SP, s0: sRoofA + 36, s1: S_END, hazards: [gap], noArrow: true,
    camKeys: [{ s: sRoofA + 36, ...CK }, { s: sEdge - 4, ...CK, dist: CK.dist + 3, height: CK.height + 1, fovH: CK.fovH + 6 }, { s: S_END, ...CK, dist: CK.dist + 5, height: CK.height + 4 }],
    onEnter(g, c) {
      enter(g); CF.leap = 0; CF.splat = false; chef.h.root.rotation.x = 0; chef.startChase(PATH, c.s - BACK, 0, 0); chef.back = 5; GJ.took = false;      // (on the roof he closes in on him: the leap is his too)
      if (!this.told) { this.told = true; const p = mouse.root.position; g.say('!קפוץ ברגע האחרון', p.x, p.y + 5, p.z, { life: 1.8, size: 0.9, kind: 'shout', lead: true, tilt: 0 }); }
    },
    onUpdate(g, c) { const tti = (sEdge - c.s) / c.speed, k = smooth((1.0 - tti) / 0.6) * (1 - smooth((-0.75 - tti) / 0.3)); if (k > 0 && g.state === 'play') g.slowTarget = Math.min(g.slowTarget, 1 - 0.5 * k); },
  });
  const cheer = new CineClip(game, {
    name: 'cheer', dur: 4.2, bars: true, held: 1.2, dof: 0.6,
    onEnter(g) { enter(g); this.p0 = mouse.root.position.clone(); g.player.reset(0); au()?.sfx('cheer', 1.2); au()?.music?.(false, 2.5); this.said = 0; },
    onUpdate(g, c, t) {
      const f = PATH.at(S_END + Math.min(t, 0.6) * 8, _f); mouse.root.position.set(f.x, TOP, f.z); mouse.root.rotation.set(0, f.heading + (t > 0.6 ? Math.PI : 0), 0);
      mouse.setState('run', 0.1); g.mparams.runRate = t > 0.6 ? 3 : 20;
      cheerRats(g.playTime, smooth(t / 0.4));
      if (t > 0.8 && !this.said) { this.said = 1; const p = mouse.root.position; g.say('BRAVO TOPO!', p.x + 4, TOP + 7, p.z + 4, { life: 2.2, size: 1.1, kind: 'shout' }); au()?.sfx('squeak', 1); }
      // the lens: round in front of him, the rats about him, the gap and roof A behind - and the chef? down in the awning
      const a = 0.4 + 0.5 * smooth(t / 4.2), cx = f.x + Math.cos(a) * 16, cz = f.z + Math.sin(a) * 16;
      dir.free(cx, TOP + 6 - 2 * smooth(t / 3), cz, f.x, TOP + 2.5, f.z, 52, 0, 80); g.focusAt(f.x, TOP + 2, f.z);
    },
  });
  const clips = [alley, climb, leap, cheer];
  const owns = (c) => clips.includes(c);
  const update = (g, dt) => {
    const c = g.clip; if (!owns(c)) { leave(); return; }
    enter(g);
    if (!saved) saved = { bg: scene.background?.clone?.() ?? scene.background, fog: scene.fog ? [scene.fog.color.clone(), scene.fog.density] : null };
    if (scene.background?.isColor) scene.background.set(0x141d44); else scene.background = new THREE.Color(0x141d44);
    if (scene.fog) { scene.fog.color.set(0x2a2440); scene.fog.density = Math.min(saved.fog ? saved.fog[1] : 0.004, 0.0035); }
    if (c.type === 'run') chefPlace(g, dt, c.s);
    if (c === cheer) { /* the chef is gone */ chef.h.root.visible = false; chef.pan.visible = false; }
    else cheerRats(g.playTime, c === leap ? 0.6 : 0.3);
  };
  const reset = () => { leave(); CF.leap = 0; CF.splat = false; GJ.took = false; for (const h of hazards) h.onReset?.(); };
  return { clips, hazards, update, reset, owns, marks: { sC0, sTop, sRoofA, sEdge, S_END } };
}
