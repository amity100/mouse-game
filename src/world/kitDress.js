// The dressing that turns the room into a rustic trattoria: stencilled flour sacks, tomato crates, parmesan wheels,
// hams / garlic / chillies hanging from the beams, kitchen cloths, a chalkboard menu, stone arches and arched windows.
// Everything is static and merged into three meshes (vertex-painted, vertex-painted double-sided, atlas-textured).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Builder, G, VPBR, VPBR_DS, xform, patchEnv } from '../engine/pbr.js';
import * as TX from '../engine/textures.js';
import { mulberry32 } from '../engine/util.js';
import { L } from './layout.js';
import * as PR from './props.js';
const { C } = PR;
const PI = Math.PI, H = PI / 2;

// merges primitives whose UVs are remapped into one cell of the atlas
class ABuilder {
  constructor() { this.geos = []; this.stack = [new THREE.Matrix4()]; }
  push(pos, rot, scale) { this.stack.push(this.stack[this.stack.length - 1].clone().multiply(xform(pos, rot, scale))); return this; }
  pop() { this.stack.pop(); return this; }
  add(geo, cell, o = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', geo.attributes.position.clone());
    g.setAttribute('normal', geo.attributes.normal.clone());
    const uv = geo.attributes.uv.clone(), S = TX.ATLAS.size, [cx, cy, cw, ch] = TX.ATLAS[cell];
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (cx + 3 + uv.getX(i) * (cw - 6)) / S, 1 - (cy + 3 + (1 - uv.getY(i)) * (ch - 6)) / S);
    g.setAttribute('uv', uv); g.setIndex(geo.index.clone());
    g.applyMatrix4(this.stack[this.stack.length - 1].clone().multiply(xform(o.pos, o.rot, o.scale)));
    this.geos.push(g); return this;
  }
  mesh(mat) { const g = mergeGeometries(this.geos, false); g.computeBoundingSphere(); g.computeBoundingBox(); this.geos = []; return new THREE.Mesh(g, mat); }
}

// a full, slumped 25 kg sack; the print is projected on from the front
let _sack = null;
function sackGeo() {
  if (_sack) return _sack;
  const g = new THREE.SphereGeometry(1, 18, 12), p = g.attributes.position, uv = g.attributes.uv;
  const pw = (a, e) => Math.sign(a) * Math.pow(Math.abs(a), e);
  for (let i = 0; i < p.count; i++) {
    let x = pw(p.getX(i), 0.6), y = pw(p.getY(i), 0.72), z = p.getZ(i);
    const low = Math.max(0, -y), hi = Math.max(0, y);
    x *= 2.2 * (1 + 0.13 * low - 0.06 * hi) + 0.12 * Math.sin(y * 5 + z * 3);
    z *= 1.3 * (1 + 0.3 * low) * (1 - 0.3 * hi);
    y = Math.max(-2.55, y * 2.9);
    p.setXYZ(i, x, y + 2.55, z);
    uv.setXY(i, Math.min(1, Math.max(0, x / 5 + 0.5)), (y + 2.9) / 5.8);
  }
  g.computeVertexNormals(); _sack = g; return g;
}
let _archCache = new Map();
function archGeo(w, spring, ry, t, depth) {
  const k = [w, spring, ry, t, depth].join(); if (_archCache.has(k)) return _archCache.get(k);
  const s = new THREE.Shape(), r = w / 2;
  s.moveTo(-r - t, 0); s.lineTo(-r - t, spring); s.absellipse(0, spring, r + t, ry + t, PI, 0, true); s.lineTo(r + t, 0); s.lineTo(r, 0); s.lineTo(r, spring); s.absellipse(0, spring, r, ry, 0, PI, false); s.lineTo(-r, 0); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 16 }); g.translate(0, 0, -depth / 2);
  _archCache.set(k, g); return g;
}
function spandrelGeo(w, spring, ry, top, depth) {
  const s = new THREE.Shape(), r = w / 2;
  s.moveTo(-r, spring); s.lineTo(-r, top); s.lineTo(r, top); s.lineTo(r, spring); s.absellipse(0, spring, r, ry, 0, PI, false); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 16 }); g.translate(0, 0, -depth / 2); return g;
}
function paneGeo(w, spring, ry) {
  const s = new THREE.Shape(), r = w / 2;
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, spring); s.absellipse(0, spring, r, ry, 0, PI, false); s.closePath();
  return new THREE.ShapeGeometry(s, 16);
}

export function dressTrattoria({ root, fx, std, slab, tStone, tTimber, tPlaster, BEAMS, mats }) {
  const rng = mulberry32(4711), R = L.room, A = L.A, B = L.B, P = L.pass, D = L.door, K = L.corr;
  const vb = new Builder(), vn = new Builder(), ds = new Builder(), ab = new ABuilder(), vc = new Builder();      // vc: the corridor's own bits      // vn: small things that need not cast shadows
  const tom = (x, y, z, s = 1.5) => { vn.add(G.sphere(0.5, 8, 5), { pos: [x, y + 0.42 * s, z], scale: [s, 0.84 * s, s], color: 0xa8281c, color2: 0xc23a28, rough: 0.28 }); vn.add(G.cone(0.2, 0.07, 5), { pos: [x, y + 0.82 * s, z], scale: s, color: 0x3c6b22, rough: 0.8 }); };
  const lem = (x, y, z, s = 1.6, ry = 0) => vn.add(G.sphere(0.42, 7, 5), { pos: [x, y + 0.4 * s, z], rot: [0, ry, 0], scale: [1.35 * s, 0.95 * s, 0.95 * s], color: 0xc9a82c, color2: 0xdcc048, rough: 0.5 });
  const mAtlas = std({ map: TX.trattoriaAtlas() }, { roughness: 0.9, envMapIntensity: 0.25, side: THREE.DoubleSide });

  let cur = vb;      // the builder the prop helpers add to: vb casts shadows, vn does not (used for things under the table top and up in the roof)
  // ------------------------------------------------------------------ props
  const sack = (x, y, z, { ry = 0, s = 1.4, cell = 'farina', lean = 0, lie = false } = {}) => {
    if (lie) ab.add(sackGeo(), cell, { pos: [x, y + 1.25 * s, z], rot: [-H + 0.08, ry, 0], scale: s });
    else ab.add(sackGeo(), cell, { pos: [x, y, z], rot: [lean, ry, (rng() - 0.5) * 0.08], scale: [s, s * (0.94 + rng() * 0.1), s] });
  };
  const crate = (x, y, z, { w = 8.5, h = 4.6, d = 6.2, ry = 0, cell = 'pomodori', fill = 'tomato' } = {}) => {
    ab.push([x, y, z], [0, ry, 0]); cur.push([x, y, z], [0, ry, 0]);
    const t = 0.34;
    ab.add(G.box(w, h, t), cell, { pos: [0, h / 2 + 0.2, d / 2 - t / 2] });
    ab.add(G.box(w, h, t), 'planks', { pos: [0, h / 2 + 0.2, -d / 2 + t / 2] });
    for (const sx of [-1, 1]) ab.add(G.box(t, h, d - 2 * t), 'planks', { pos: [sx * (w / 2 - t / 2), h / 2 + 0.2, 0] });
    cur.add(G.box(w - 0.2, 0.3, d - 0.2), { pos: [0, 0.35, 0], color: 0x5e3f22, rough: 0.85 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cur.add(G.box(0.7, h + 0.5, 0.7), { pos: [sx * (w / 2 - 0.2), h / 2 + 0.2, sz * (d / 2 - 0.2)], color: 0x8a6c4a, color2: 0xa58460, rough: 0.85 });
    const top = h - 0.5;
    if (fill) cur.add(G.box(w - 0.8, 0.3, d - 0.8), { pos: [0, top - 0.5, 0], color: fill === 'tomato' ? 0x5a140e : fill === 'lemon' ? 0x7a6414 : 0x2c3a18, rough: 0.9 });
    if (fill === 'tomato') for (let i = 0; i < 12; i++) tom(-w / 2 + 1.3 + (i % 4) * ((w - 2.6) / 3) + (rng() - 0.5) * 0.5, top - 0.5 + (i > 7 ? 0.9 : 0), -d / 2 + 1.3 + Math.floor(i / 4 % 2) * (d - 2.6) * 0.9 * (i > 7 ? 0.5 : 1) + (rng() - 0.5) * 0.6, 1.5 + rng() * 0.3);
    else if (fill === 'lemon') for (let i = 0; i < 11; i++) lem(-w / 2 + 1.4 + (i % 4) * ((w - 2.8) / 3) + (rng() - 0.5) * 0.6, top - 0.4 + (i > 7 ? 0.8 : 0), -d / 2 + 1.4 + (Math.floor(i / 4) % 2) * (d - 2.8) + (rng() - 0.5) * 0.6, 1.6, rng() * 3);
    else if (fill === 'bottle') for (let i = 0; i < 6; i++) PR.bottle(vn, -w / 2 + 1.5 + (i % 3) * ((w - 3) / 2), 0.5, -d / 2 + 1.7 + Math.floor(i / 3) * (d - 3.4), { h: 6.2, r: 0.8, color: i % 2 ? C.oil : 0x3a4a14, cap: 0x2f5a1c, labelColor: 0xe6dcc0 });
    ab.pop(); cur.pop();
  };
  const wheel = (x, y, z, { r = 2.9, h = 1.9, ry = 0 } = {}) => {
    ab.add(G.cyl(r, r, h, 24, true), 'rind', { pos: [x, y + h / 2, z], rot: [0, ry, 0] });
    cur.add(G.cyl(r * 0.99, r * 0.99, h + 0.06, 24), { pos: [x, y + h / 2, z], color: 0xc9a258, rough: 0.6 });
    cur.add(G.torus(r * 0.985, 0.16, 4, 18), { pos: [x, y + h - 0.08, z], rot: [H, 0, 0], color: 0xb98f48, rough: 0.6 });
    cur.add(G.torus(r * 0.985, 0.16, 4, 18), { pos: [x, y + 0.1, z], rot: [H, 0, 0], color: 0xa67c3c, rough: 0.6 });
  };
  const wedgeG = (() => { const sh = new THREE.Shape(); sh.moveTo(-1.3, -1.6); sh.lineTo(1.3, -1.6); sh.lineTo(0.1, 1.6); sh.lineTo(-0.1, 1.6); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 1.9, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 1, steps: 1 }); g.rotateX(-H); return g; })();
  const wedge = (x, y, z, ry = 0, s = 1) => cur.add(wedgeG, { pos: [x, y, z], rot: [0, ry, 0], scale: s, color: 0xe9d48e, color2: 0xf2dfa0, rough: 0.6, paint: (px, py, pz, nx, ny, nz, c) => { if (pz < -1.5 || ny > 0.9 || ny < -0.9) c.setRGB(0.73, 0.56, 0.27); else c.multiplyScalar(0.9 + 0.2 * Math.abs(Math.sin(px * 31 + py * 17 + pz * 23))); } });
  const amphG = G.lathe([[0, 0], [1.0, 0], [1.9, 1.6], [2.2, 3.4], [1.8, 5.0], [1.0, 5.9], [0.95, 6.6], [1.3, 6.9], [1.1, 7.0], [0.8, 6.6], [0, 6.5]], 14);
  const amphora = (x, y, z, s = 1, col = 0xa8532f) => { cur.add(amphG, { pos: [x, y, z], scale: s, color: col, color2: 0xc4703f, rough: 0.75, ao: 0.3 }); for (const sx of [-1, 1]) cur.add(G.torus(0.8, 0.16, 5, 10, PI), { pos: [x + sx * 1.35 * s, y + 5.6 * s, z], rot: [0, 0, sx > 0 ? -H : H], scale: s, color: col, rough: 0.75 }); };
  const crockG = G.lathe([[0, 0], [1.3, 0], [1.75, 1.2], [1.8, 2.8], [1.4, 3.7], [1.5, 4.0], [1.3, 4.0], [0, 3.9]], 14);
  const crock = (x, y, z, s = 1) => cur.add(crockG, { pos: [x, y, z], scale: s, color: 0xe6dcc4, color2: 0xf0e8d4, rough: 0.3, paint: (px, py, pz, nx, ny, nz, c) => { if (py > 1.6 && py < 2.6 && Math.sin(Math.atan2(pz, px) * 5 + py * 2) > 0.3) c.setRGB(0.25, 0.4, 0.2); if (py > 3.5) c.setRGB(0.3, 0.38, 0.5); } });
  const basketG = G.lathe([[0, 0], [2.2, 0], [3.0, 1.2], [3.3, 2.6], [3.45, 2.7], [3.1, 2.7], [2.8, 1.3], [2.0, 0.3], [0, 0.3]], 18);
  const basket = (x, y, z, s = 1, what = 'lemon') => {
    cur.add(basketG, { pos: [x, y, z], scale: s, color: 0x8a5f30, color2: 0xb98a4c, rough: 0.85, paint: (px, py, pz, nx, ny, nz, c) => { const a = Math.atan2(pz, px); if (Math.sin(a * 22 + Math.floor(py * 3.2) * PI) > 0.2) c.multiplyScalar(0.62); } });
    cur.add(G.sphere(1, 12, 5), { pos: [x, y + 1.6 * s, z], scale: [2.8 * s, 0.9 * s, 2.8 * s], color: what === 'lemon' ? 0x8a7416 : 0x5a140e, rough: 0.9 });
    for (let i = 0; i < 13; i++) { const a = i * 2.4, rr = (i < 8 ? 2.0 : 0.9) * s, yy = y + (i < 8 ? 2.2 : 3.1) * s; if (what === 'lemon') lem(x + Math.cos(a) * rr, yy, z + Math.sin(a) * rr, 1.7 * s, a); else tom(x + Math.cos(a) * rr, yy, z + Math.sin(a) * rr, 1.6 * s); }
    if (what === 'lemon') for (let i = 0; i < 4; i++) PR.leaf(vb, x + Math.cos(i * 1.9) * 2.4 * s, y + 3.3 * s, z + Math.sin(i * 1.9) * 2.4 * s, 1.8 * s, i * 1.9, 0.5, 0x2f6a24);
  };
  const towel = (x, y, z, ry = 0, w = 2.6, h = 5.2) => {      // hangs down from (x,y,z), facing ry
    ab.push([x, y, z], [0, ry, 0]);
    ab.add(G.plane(w, h), 'towel', { pos: [0, -h / 2, 0.12], rot: [0.05, 0, (rng() - 0.5) * 0.08] });
    ab.add(G.plane(w, h * 0.55), 'towel', { pos: [0, -h * 0.27, -0.1], rot: [-0.05, PI, 0] });
    ab.pop();
  };
  const garlicBraid = (x, y, z, n = 9) => {
    cur.add(G.cyl(0.03, 0.03, 2.4, 4), { pos: [x, y - 1.2, z], color: 0x8b6b3d, rough: 0.9 });
    for (let i = 0; i < n; i++) { const a = i * 2.4; vn.add(G.sphere(0.55, 6, 4), { pos: [x + Math.cos(a) * 0.45, y - 2.6 - i * 0.6, z + Math.sin(a) * 0.45], scale: [1, 0.86, 1], color: 0xd9cdb2, color2: 0xf2ebd8, rough: 0.7 }); }
    cur.add(G.cyl(0.14, 0.2, n * 0.6 + 1, 5), { pos: [x, y - 2.3 - n * 0.3, z], color: 0xb9a57a, rough: 0.9 });
  };
  const chilliString = (x, y, z, n = 26) => {
    cur.add(G.cyl(0.03, 0.03, 2.0, 4), { pos: [x, y - 1.0, z], color: 0x8b6b3d, rough: 0.9 });
    for (let i = 0; i < n; i++) { const a = i * 2.1; vn.add(G.cone(0.2, 1.5, 4), { pos: [x + Math.cos(a) * 0.4, y - 2.4 - i * 0.26, z + Math.sin(a) * 0.4], rot: [PI + Math.cos(a) * 0.75, 0, Math.sin(a) * 0.75], color: i % 5 ? 0xa3160f : 0x6e0d0a, rough: 0.28 }); }
  };
  const ham = (x, y, z, ry = 0, s = 1) => {
    cur.push([x, y, z], [0, ry, 0], s);
    cur.add(G.cyl(0.05, 0.05, 2.2, 4), { pos: [0, -1.1, 0], color: 0x8b6b3d, rough: 0.9 });
    cur.add(G.cyl(0.28, 0.34, 0.9, 6), { pos: [0, -2.3, 0], color: 0xe6dcc6, rough: 0.5 });
    cur.add(G.cyl(0.5, 1.1, 2.8, 9), { pos: [0, -3.9, 0], color: 0x9a6a40, color2: 0xa87848, rough: 0.72 });
    cur.add(G.sphere(1, 14, 10), { pos: [0, -7.6, 0], scale: [2.2, 3.3, 1.25], color: 0x7a4a2a, color2: 0xa87848, rough: 0.72, paint: (px, py, pz, nx, ny, nz, c) => { if (pz > 0.66 && py < 0.45) c.setRGB(0.5, 0.17, 0.13); else if (pz > 0.54 && py < 0.55) c.setRGB(0.82, 0.72, 0.58); else c.multiplyScalar(0.85 + 0.25 * Math.abs(Math.sin(px * 9 + py * 7))); } });
    cur.pop();
  };
  let LB = vb;      // which mesh the lanterns go into
  const lantern = (x, y, z, ry = 0, lit = 220) => {      // lit = 0: glow only (in the corridor a light at head height would burn out the faces passing it)
    LB.push([x, y, z], [0, ry, 0]);
    LB.add(G.box(0.3, 3, 0.3), { pos: [0, 1.2, 0.2], color: 0x1c1a19, rough: 0.5, metal: 0.6 }); LB.add(G.box(0.25, 0.25, 2.4), { pos: [0, 2.6, 1.3], color: 0x1c1a19, rough: 0.5, metal: 0.6 });
    LB.add(G.cone(1.3, 1.0, 4), { pos: [0, 2.0, 2.3], rot: [0, PI / 4, 0], color: 0x1c1a19, rough: 0.5, metal: 0.6 });
    LB.add(G.box(1.3, 2.2, 1.3), { pos: [0, 0.4, 2.3], color: 0xffc070, rough: 1, emit: 5.5 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) LB.add(G.box(0.14, 2.3, 0.14), { pos: [sx * 0.68, 0.4, 2.3 + sz * 0.68], color: 0x1c1a19, rough: 0.5, metal: 0.6 });
    LB.add(G.box(1.5, 0.2, 1.5), { pos: [0, -0.75, 2.3], color: 0x1c1a19, rough: 0.5, metal: 0.6 });
    LB.pop();
    if (lit) fx.practicals.push({ x: x + Math.sin(ry) * 4, y: y + 3, z: z + Math.cos(ry) * 4, color: 0xffa858, intensity: lit, flicker: 0.08 });
  };
  const ivy = (pts, n = 40, spread = 1.2) => {      // leaves scattered along a polyline
    for (let i = 0; i < n; i++) {
      const f = rng() * (pts.length - 1), k = Math.floor(f), u = f - k, a = pts[k], b = pts[Math.min(pts.length - 1, k + 1)];
      PR.leaf(ds, a[0] + (b[0] - a[0]) * u + (rng() - 0.5) * spread, a[1] + (b[1] - a[1]) * u + (rng() - 0.5) * spread - rng() * spread, a[2] + (b[2] - a[2]) * u + (rng() - 0.5) * 0.8, 0.9 + rng() * 0.8, rng() * 6, 0.6 + rng() * 1.2, rng() < 0.5 ? 0x346824 : 0x487c30);
    }
  };
  const flour = (x, z, s = 1) => { cur.add(G.sphere(1, 12, 4), { pos: [x, 0.02, z], rot: [0, rng() * 3, 0], scale: [2.6 * s, 0.03, 1.7 * s], color: 0xb9b2a4, rough: 0.98 }); cur.add(G.sphere(1, 10, 5), { pos: [x + 0.4 * s, 0.04, z], scale: [1.3 * s, 0.05, 1.0 * s], color: 0xcfc9bc, rough: 0.98 }); cur.add(G.sphere(1, 10, 5), { pos: [x + 0.5 * s, 0.05, z + 0.1 * s], scale: [0.8 * s, 0.24 * s, 0.7 * s], color: 0xddd8cc, rough: 0.98 }); };

  // ------------------------------------------------------------------ the long table's lower shelf, seen from both floor aisles
  {
    let i = 0; cur = vn;
    for (let x = A.x0 + 6.2; x < A.x1 - 5; x += 9.3, i++) for (const [z, ry, k0] of [[A.z1 - 3.2, 0, 0], [A.z0 + 3.2, PI, 3]]) {
      const k = (i + k0) % 7, y = 3.8, xx = x + (rng() - 0.5);
      if (k === 0) sack(xx, y, z, { ry, s: 1.05, cell: 'farina', lean: -0.05 });
      else if (k === 1) crate(xx, y, z, { ry, w: 7.4, h: 3.9, d: 5.4 });
      else if (k === 2) { wheel(xx, y, z, { r: 2.7, h: 1.8, ry: rng() * 6 }); wheel(xx + 0.2, y + 1.86, z - 0.1, { r: 2.6, h: 1.8, ry: rng() * 6 }); wedge(xx + 3.6, y, z + (ry ? -1 : 1), ry + 0.6, 1.0); }
      else if (k === 3) { amphora(xx - 1.4, y, z, 0.72); crock(xx + 1.6, y, z + (ry ? -0.8 : 0.8), 0.95); crock(xx + 3.6, y, z, 0.75); }
      else if (k === 4) sack(xx, y, z, { ry, s: 1.05, cell: 'semola' });
      else if (k === 5) crate(xx, y, z, { ry, w: 7.4, h: 3.9, d: 5.4, cell: 'limoni', fill: 'lemon' });
      else { PR.pot(cur, xx - 1.5, y, z, { r: 2.3, h: 3.4, color: C.copper, rough: 0.3, lid: true, seg: 14 }); crock(xx + 2.4, y, z, 0.9); }
      if (rng() < 0.5) towel(xx + 4.4, A.top - 0.75, ry ? A.z0 - 0.06 : A.z1 + 0.06, ry);
    }
    cur = vb;
  }
  // ------------------------------------------------------------------ floor-level clusters (never closer than 6 units to a route)
  { // north-west: where the film starts (the route runs along z = aisleN: everything here stays 6.5 units north or south of it)
    const x = R.x0 + 6;
    sack(x, 0, -50.2, { ry: 0.3, s: 1.5, lean: -0.12 }); sack(x + 6.4, 0, -49.8, { ry: -0.25, s: 1.4, cell: 'semola', lean: -0.1 }); sack(x + 1.5, 0, -40.5, { ry: 0.5, s: 1.35, cell: 'burlap', lie: true });
    flour(x + 6, -46.2, 1.2);
    crate(-86.5, 0, -71.8, { ry: 0.12 }); sack(-79.5, 0, -72.6, { ry: -0.15, s: 1.5, lean: -0.14 }); basket(-80, 0, -48.6, 1.0);
    wheel(-91, 0, -48.6, { r: 3.4, h: 2.3, ry: 1 }); wheel(-90.7, 2.36, -48.4, { r: 3.3, h: 2.3, ry: 3 }); wedge(-86.2, 0, -46.9, 0.8, 1.25);
  }
  { // west floor: the delivery waiting in the bend of the south aisle
    const x = -90, z = 5.5;
    crate(x, 0, z, { ry: 0.3, w: 9, h: 5, d: 6.6 }); crate(x + 0.4, 5.1, z + 0.2, { ry: 0.1, w: 8.4, h: 4.4, d: 6.2, cell: 'limoni', fill: 'lemon' });
    sack(x + 7.2, 0, z + 1.6, { ry: 0.9, s: 1.6, lean: -0.1 }); sack(x + 7.6, 0, z - 3.2, { ry: 1.5, s: 1.5, cell: 'semola', lean: -0.08 }); sack(x - 7.2, 0, z - 1.6, { ry: 1.2, s: 1.4, cell: 'burlap', lie: true });
    wheel(x + 1, 0, z - 6.4, { r: 3.5, h: 2.4 }); wedge(x + 5.2, 0, z - 7.4, 2.2, 1.3); basket(x + 2.5, 0, z + 8.2, 1.05, 'tomato'); amphora(x - 12.6, 0, z + 5.5, 1.25);
    flour(x + 6.5, z + 6.4, 1.3);
    for (let i = 0; i < 3; i++) tom(x + 3 + i * 1.7 + rng(), 0, z + 11.8 + rng() * 1.4, 1.5);
  }
  // against the pass and both faces of the pasta counter. Everything hugs the furniture: nothing reaches more than 3 units into an aisle
  // (the routes run 8.5 - 9 units out from these faces, so about 6 units stay clear on either side of the hero)
  const strip = (face, dir, xs, kinds) => xs.forEach((x, i) => {      // face = z of the furniture front, dir = +1 when the aisle lies towards +z
    const k = kinds[i % kinds.length], ry = dir > 0 ? 0 : PI, zz = (d) => face + dir * d;
    if (k === 'sack') { sack(x, 0, zz(1.15), { ry: ry + (rng() - 0.5) * 0.3, s: 1.05, lean: dir > 0 ? -0.1 : 0.1, cell: rng() < 0.5 ? 'farina' : 'semola' }); if (rng() < 0.6) flour(x + 3.7, zz(1.5), 0.7); }
    else if (k === 'crate') crate(x, 0, zz(1.5), { ry: ry + (rng() - 0.5) * 0.06, w: 7.6, h: 3.5, d: 2.8, cell: rng() < 0.6 ? 'pomodori' : 'olio', fill: 'tomato' });
    else if (k === 'jars') { amphora(x - 1.6, 0, zz(1.45), 0.68); crock(x + 1.7, 0, zz(1.5), 0.85); }
    else if (k === 'basket') basket(x, 0, zz(1.75), 0.5, rng() < 0.5 ? 'lemon' : 'tomato');
    else if (k === 'cheese') { wheel(x, 0, zz(1.7), { r: 1.65, h: 1.5, ry: rng() * 6 }); wheel(x + 0.1, 1.54, zz(1.65), { r: 1.6, h: 1.5, ry: rng() * 6 }); wedge(x + 3.0, 0, zz(1.4), rng() * 6, 0.8); }
  });
  strip(P.z0, -1, [-90, -66, -41, -16, 9, 31], ['sack', 'jars', 'crate', 'cheese', 'sack', 'basket']);
  strip(B.z0, -1, [-47, -22, 6, 34], ['jars', 'sack', 'basket', 'crate']);
  strip(B.z1, 1, [-44, -14, 14, 42], ['crate', 'sack', 'cheese', 'jars']);
  for (let x = B.x0 + 9; x < B.x1 - 4; x += 16.5) { towel(x, B.top - 0.95, B.z0 - 0.7, PI, 2.8, 5.6); towel(x + 8, B.top - 0.95, B.z1 + 0.7, 0, 2.8, 5.6); }
  for (let x = P.x0 + 12; x < P.x1 - 4; x += 21) towel(x, P.top - 0.65, P.z0 - 0.06, PI, 2.8, 5.4);
  // gingham cloth over the west end of the pass
  ab.add(G.box(16, 0.12, 9.6), 'gingham', { pos: [P.x0 + 30, P.top + 0.07, P.z0 + 5.4] }); ab.add(G.plane(16, 3.4), 'gingham', { pos: [P.x0 + 30, P.top - 1.6, P.z0 - 0.1], rot: [0, PI, 0] });

  // ------------------------------------------------------------------ hanging from the beams: hams, garlic, chillies, more copper
  const rail = (x0, x1, y, z) => {
    cur.add(G.cyl(0.2, 0.2, x1 - x0, 6), { pos: [(x0 + x1) / 2, y, z], rot: [0, 0, H], color: 0x1c1a19, rough: 0.5, metal: 0.7 });
    for (const bx of BEAMS) if (bx > x0 && bx < x1) cur.add(G.cyl(0.1, 0.1, R.h - 5 - y, 4), { pos: [bx, (R.h - 5 + y) / 2, z], color: 0x1c1a19, rough: 0.5, metal: 0.7 });
    let i = Math.floor(rng() * 4);
    for (let x = x0 + 2; x < x1 - 1.5; i++) {
      const k = i % 5;
      if (k === 0) { ham(x + 1.2, y, z, rng() * 6, 0.95 + rng() * 0.2); x += 6.4; }
      else if (k === 1 || k === 3) { garlicBraid(x, y, z, 7 + Math.floor(rng() * 4)); x += 3.2; }
      else if (k === 2) { chilliString(x, y, z, 20 + Math.floor(rng() * 10)); chilliString(x + 1.6, y, z + 0.3, 16); x += 4.6; }
      else { cur.push([x + 1.5, y - 0.5, z], [0, H + (rng() - 0.5) * 0.5, -H]); PR.fryingPan(cur, -6.6, -0.6, 0, { r: 2.2, color: C.copper, metal: 1, rough: 0.25 }); cur.pop(); x += 5.4; }
    }
  };
  cur = vn;
  rail(B.x0 + 4, B.x1 - 4, 37, (B.z0 + B.z1) / 2);
  rail(P.x0 + 20, P.x1 - 6, 37.5, P.z0 - 3.5);
  rail(-106, -70, 37, -47);
  rail(40, 84, 37.5, 12);
  cur = vb;

  // ------------------------------------------------------------------ architecture: door arch, arched windows, lanterns, the menu
  { // stone arch round the corridor door, both sides of the wall, with ivy trailing over the kitchen side
    const cx = (D.x0 + D.x1) / 2, w = D.x1 - D.x0;
    tStone.add(archGeo(w, 24, 6, 3.2, 3.4), { pos: [cx, 0, R.z1] });
    tStone.add(spandrelGeo(w, 24, 6, D.h + 1.4, 2.0), { pos: [cx, 0, R.z1] });
    tStone.add(G.box(2.6, 4.2, 4.0), { pos: [cx, 31.6, R.z1] });
    ivy([[cx - 10.5, 14, R.z1 - 2.2], [cx - 10, 26, R.z1 - 2.2], [cx - 6, 33, R.z1 - 2.2], [cx, 35, R.z1 - 2.2], [cx + 6, 33, R.z1 - 2.2], [cx + 10, 27, R.z1 - 2.2]], 120, 2.0);
    lantern(cx - 12.5, 32.5, R.z1 - 0.3, PI); lantern(cx + 12.5, 32.5, R.z1 - 0.3, PI);      // above the menu board, clear of its lettering
    for (const sx of [-1, 1]) { const px = cx + sx * 11.4, pz = R.z1 - 3.4; vb.add(G.lathe([[0, 0], [1.6, 0], [2.2, 3.4], [2.4, 3.4], [2.4, 3.9], [2.0, 3.9], [0, 3.6]], 12), { pos: [px, 0, pz], color: 0xa8532f, color2: 0xc06a3c, rough: 0.8, ao: 0.3 }); for (let i = 0; i < 22; i++) { const a = i * 2.4; PR.leaf(ds, px + Math.cos(a) * (0.6 + rng() * 1.6), 4.4 + rng() * 4.2, pz + Math.sin(a) * (0.6 + rng() * 1.6), 1.9 + rng(), a, 0.3 + rng() * 0.9, i % 3 ? C.basil : C.leaf); } }
    // corridor side
    tStone.add(archGeo(K.x1 - K.x0 - 6, 22, 8, 2.9, 2.6), { pos: [(K.x0 + K.x1) / 2, 0, K.z1 - 0.2] });
    LB = vc; for (const z of [K.z0 + 30, K.z0 + 62, K.z0 + 94]) { lantern(K.x0 + 0.3, 23, z, H, 0); lantern(K.x1 - 0.3, 23, z + 12, -H, 0); } LB = vb;
  }
  { // the pass becomes an arcade: three low stone arches on piers, the dining room glowing through them
    const piers = [P.x0, -52.5, -11.5, P.x1], spring = 21.5, ryA = 5.2;
    for (let i = 0; i < 3; i++) { const x0 = piers[i] + (i ? 1.5 : 0), x1 = piers[i + 1] - (i < 2 ? 1.5 : 0); tStone.add(spandrelGeo(x1 - x0, spring, ryA, 27, 2.4), { pos: [(x0 + x1) / 2, 0, R.z1] }); }
    for (const px of [-52.5, -11.5]) { slab(tStone, px - 1.5, px + 1.5, 0, spring + 0.6, R.z1 - 1.3, R.z1 + 1.3); slab(tStone, px - 2.1, px + 2.1, spring - 1.2, spring, R.z1 - 1.6, R.z1 + 1.6); lantern(px, 22.5, R.z1 - 1.4, PI); }
  }
  { // greenery, as in every trattoria: vines trailing over the arcade of the pass and round the big north window
    const zz = R.z1 - 1.7;
    ivy([[P.x0 + 4, 27.5, zz], [-76, 24.5, zz], [-52.5, 28.5, zz], [-32, 25, zz], [-11.5, 28.5, zz], [14, 25, zz], [P.x1 - 2, 28, zz]], 110, 2.4);
    ivy([[-52.5, 27, zz], [-52.5, 17, zz - 0.2]], 16, 1.4); ivy([[-11.5, 27, zz], [-11.5, 18, zz - 0.2]], 14, 1.4);
    const wz = R.z0 + 1.6;
    ivy([[-80.5, 22, wz], [-80, 31, wz], [-76, 36.5, wz], [-72, 38, wz], [-68, 36.5, wz], [-64, 31, wz], [-63.5, 26, wz]], 60, 1.8);
  }
  { // a brass serving trolley parked by the menu board
    const x = 46.6, z = 18.6, br = { color: C.brass, rough: 0.3, metal: 1 };
    vb.push([x, 0, z], [0, 0.12, 0]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { vb.add(G.cyl(0.22, 0.22, 10.6, 8), { pos: [sx * 4.2, 6.5, sz * 2.4], ...br }); vb.add(G.cyl(0.75, 0.75, 0.5, 12), { pos: [sx * 4.2, 0.75, sz * 2.4], rot: [H, 0, 0], color: 0x1a1a1c, rough: 0.6 }); vb.add(G.cyl(0.3, 0.3, 0.56, 8), { pos: [sx * 4.2, 0.75, sz * 2.4], rot: [H, 0, 0], ...br }); }
    for (const y of [3.2, 7.4, 11.4]) { vb.add(G.box(8.8, 0.3, 5.2), { pos: [0, y, 0], color: 0x5a3d26, color2: 0x6a482c, rough: 0.6 }); for (const sz of [-1, 1]) vb.add(G.cyl(0.16, 0.16, 8.6, 6), { pos: [0, y + 0.8, sz * 2.4], rot: [0, 0, H], ...br }); for (const sx of [-1, 1]) vb.add(G.cyl(0.16, 0.16, 4.8, 6), { pos: [sx * 4.2, y + 0.8, 0], rot: [H, 0, 0], ...br }); }
    vb.add(G.torus(2.4, 0.2, 6, 14, PI), { pos: [4.9, 11.4, 0], rot: [H, 0, -H], ...br });
    PR.plateStack(vb, -2.4, 3.35, 0.2, 9, 1.8); PR.plateStack(vb, 1.6, 3.35, -0.3, 6, 1.8); PR.pot(vb, -2.2, 7.55, 0, { r: 1.7, h: 1.9, color: C.copper, rough: 0.28, seg: 14 }); PR.saucepan(vb, 1.9, 7.55, 0.3, { r: 1.3, h: 1.4, color: C.copper, ry: 0.6 });
    for (let i = 0; i < 3; i++) PR.bottle(vn, -3 + i * 1.3, 11.55, -1.2 + (i % 2) * 0.7, { h: 4.6, r: 0.6, color: i === 1 ? 0x3a4a14 : C.oil, cap: 0x2f5a1c, labelColor: 0xe6dcc0 });
    PR.basilPot(vn, 2.2, 11.55, 0.4, 1.3, 5); tom(-0.4, 11.55, 1.2, 1.4); tom(0.8, 11.55, 1.6, 1.3);
    vb.pop();
    towel(x - 1.5, 8.3, z - 2.62, PI + 0.12, 2.6, 4.6);
  }
  const win = (x, z, ry, w, sill, spring, ryA) => {
    vb.push([x, sill, z], [0, ry, 0]);
    vb.add(paneGeo(w, spring, ryA), { pos: [0, 0, 0.12], color: 0xbfd4ea, color2: 0xe6f0fa, rough: 1, emit: 1.9 });
    for (let i = 1; i < 4; i++) vb.add(G.box(0.3, spring + ryA, 0.3), { pos: [-w / 2 + i * w / 4, (spring + ryA) / 2 - (i === 2 ? 0 : ryA * 0.07), 0.25], color: 0x241a12, rough: 0.7 });
    for (let yy = spring / 4; yy <= spring + 0.1; yy += spring / 4) vb.add(G.box(w, 0.3, 0.3), { pos: [0, yy, 0.25], color: 0x241a12, rough: 0.7 });
    vb.pop();
    const m = xform([x, sill, z], [0, ry, 0]);
    tStone.add(archGeo(w, spring, ryA, 2.0, 1.6), { matrix: m.clone().multiply(xform([0, 0, 0.5])) });
    tStone.add(G.box(w + 6, 1.2, 2.6), { matrix: m.clone().multiply(xform([0, -0.6, 0.9])) });
    fx.practicals.push({ x: x + Math.sin(ry) * 7, y: sill + spring * 0.6, z: z + Math.cos(ry) * 7, color: 0xc2d6f4, intensity: 300, flicker: 0, keep: true });
    PR.basilPot(vn, x + Math.cos(ry) * (w / 2 - 2) + Math.sin(ry) * 1.2, sill, z - Math.sin(ry) * (w / 2 - 2) + Math.cos(ry) * 1.2, 1.5, x);
  };
  win(-72, R.z0 + 0.05, 0, 12, 13, 17, 6);
  win(R.x1 - 0.05, -14, -H, 14, 18, 13, 7);
  win(R.x0 + 0.05, -26, H, 9, 30.5, 5, 4.5);
  { // the menu on the wall between the pass and the door
    const x = (P.x1 + D.x0) / 2 - 1.2, z = R.z1 - 0.5;
    ab.add(G.plane(9.6, 12.8), 'chalk', { pos: [x, 21.5, z], rot: [0, PI, 0] });
    for (const sx of [-1, 1]) vb.add(G.box(0.8, 14.4, 0.6), { pos: [x + sx * 5.1, 21.5, z + 0.1], color: 0x4a2f1a, color2: 0x5e3d22, rough: 0.7 });
    for (const sy of [-1, 1]) vb.add(G.box(11, 0.8, 0.6), { pos: [x, 21.5 + sy * 6.8, z + 0.1], color: 0x4a2f1a, rough: 0.7 });
    lantern(R.x1 - 0.3, 24, 4, -H); lantern(R.x0 + 0.3, 24, -62, H); lantern(R.x0 + 0.3, 24, 6, H); lantern(-98, 24, R.z0 + 0.3, 0);
  }
  { // shelf of oil and wine along the west half of the north wall, potted herbs on the pass shelf
    for (let x = P.x0 + 6; x < P.x1 - 6; x += 27) { PR.basilPot(vn, x, 24.8, P.z0 + 3.4, 1.4, x); for (let i = 0; i < 3; i++) PR.bottle(vn, x + 4 + i * 1.6, 24.8, P.z0 + 3 + (i % 2) * 0.8, { h: 5.4, r: 0.7, color: i % 2 ? C.oil : 0x3a4a14, cap: 0x2f5a1c, labelColor: 0xe6dcc0 }); crock(x + 10.5, 24.8, P.z0 + 3.4, 0.8); }
  }

  const m1 = vb.mesh(VPBR); m1.name = 'trattoria'; root.add(m1);
  root.add(vc.mesh(VPBR, { cast: false }));
  const m0 = vn.mesh(VPBR, { cast: false }); m0.name = 'trattoriaSmall'; root.add(m0);
  const m2 = ds.mesh(VPBR_DS, { cast: false }); m2.name = 'trattoriaLeaves'; root.add(m2);
  const m3 = ab.mesh(mAtlas); m3.castShadow = true; m3.receiveShadow = true; m3.name = 'trattoriaAtlas'; root.add(m3);
  if (location.search.includes('dresslog')) console.log('DRESS tris', [m1, m0, m2, m3].map((m) => (m.geometry.index.count / 3) | 0).join(' / '));
  return { mAtlas };
}
