import * as T from 'three';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET, F } from '../world/facetprops.js';
import * as P from '../world/props.js';
import { blob } from '../engine/textures.js';
import { clamp, smooth } from '../engine/util.js';
import { S, point, gates, flight } from './route.js';

const PI = Math.PI;
const box = (b, x, y, z, w, h, d, color, rot = [0, 0, 0], metal = 0) =>
  b.fadd(F.box(w, h, d), { pos: [x, y, z], rot, color, rough: metal ? 0.32 : 0.76, metal, tone: 0.17 });
function faceted(fn) {
  const b = new FacetBuilder();
  fn(b);
  const m = b.mesh(VFACET);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function trolley(b) {
  for (const x of [-4.3, 4.3])
    for (const z of [-1.8, 1.8]) {
      b.fadd(F.cyl(0.68, 0.68, 0.49, 10), { pos: [x, 0.7, z], rot: [PI / 2, 0, 0], color: 0x28253a });
      box(b, x, 5, z, 0.32, 8, 0.32, 0xffcc79, undefined, 0.78);
    }
  for (const y of [2.2, 7.1]) {
    box(b, 0, y, 0, 9.6, 0.46, 4.65, 0x17686a);
    box(b, 0, y + 0.33, 0, 9.65, 0.24, 4.7, 0xf5b94b, undefined, 0.72);
  }
  P.plateStack(b, -2.2, 7.55, 0, 9, 1.78);
  P.pot(b, 2.04, 7.55, 0, { r: 1.73, h: 2.65, color: 0xbe4b23 });
  P.crate(b, 0, 2.65, 0, { w: 7.9, h: 3.75, d: 4 });
}
function gateMesh(key, b) {
  if (key === 'broom') {
    // The toe stays on the tiles while the handle falls across the path.
    box(b, 0, 0.66, 0, 2.5, 1.22, 1.8, 0xeab454);
    box(b, 0, 1.37, 0, 2.58, 0.36, 1.82, 0xa52725);
    box(b, 0, 5.47, 0, 0.5, 8.3, 0.54, 0xe33324);
    for (let i = 0; i < 3; i++) box(b, 0, 9.51 - 0.49 * i, 0, 0.55, 0.24, 0.6, 0xfff9ce);
  }
  if (key === 'crates' || key === 'oranges') {
    P.crate(b, 0, 0, 0, { w: 4.75, h: 3.1, d: 3.7, ry: -0.07 });
    for (let i = 0; i < 8; i++) {
      const x = ((i % 3) - 1) * 1.23,
        z = Math.floor(i / 3) * 1.02 - 1;
      if (key === 'oranges') P.lemon(b, x, 3.28, z, 1.07, i);
      else P.tomato(b, x, 3.2 + Math.sin(i) * 0.24, z, 1.1);
    }
    P.basilPot(b, key === 'crates' ? 3.4 : -3.4, 0, 0.4, 1.22);
  }
  if (key === 'wheels') {
    for (let i = 0; i < 3; i++) P.cheeseWheel(b, 0.13 * i, 1.23 * i, 0, { r: 2.05, h: 1.26 });
    P.plateStack(b, -3.5, 0, -0.4, 8, 1.22);
  }
  if (key === 'pin' || key === 'mill') P.rollingPin(b, { len: 6.4, r: 0.75 });
  if (key === 'cart') trolley(b);
  if (key === 'beam' || key === 'final') {
    const end = key === 'final';
    box(b, 0, end ? 5.35 : 4.4, 0, 19, end ? 7.34 : 5.44, 1.36, 0x225b5f);
    box(b, 0, 1.88, 0, 19.1, 0.39, 1.49, 0xf3a33a);
    for (let i = -2; i <= 2; i++) {
      box(b, i * 3.65, 4.65, 0, 3.48, 4.62, 1.48, 0x2b7672);
      box(b, i * 3.65, 4.65, 0, 3.12, 4.2, 1.59, 0x205458);
    }
    for (const x of [-6, 6]) P.plateStack(b, x, end ? 9 : 7.12, 0, 5, 1.43);
  }
  if (key === 'flour') {
    P.flourPile(b, 0, 0, 0, 1.45);
    for (const side of [-1, 1]) P.sack(b, side * 5.6, 0, -0.7, { s: 1.12, ry: -side * 0.45 });
    P.baguette(b, 0, 0.12, -0.55, { len: 8.2 });
    P.baguette(b, 0, 0.48, 0.18, { len: 7.44 });
  }
  if (key === 'bottles') {
    P.crate(b, 0, 0, 0, { w: 4.3, h: 2.45, d: 3.6 });
    for (let j = -1; j < 2; j++)
      for (let i = 0; i < 2; i++)
        P.bottle(b, j * 1.27, 1.15, i * 1.36 - 0.71, { h: 4.1 + j * 0.22, color: i ? 0x52984c : 0x792438 });
  }
}
export function shadow(scene) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: blob(0, 1.55),
      color: 0x190c21,
      depthWrite: false,
      transparent: true,
      opacity: 0.64,
    }),
  );
  mesh.rotation.x = -PI / 2;
  mesh.renderOrder = 1;
  scene.add(mesh);
  return mesh;
}
export class SetPieces {
  constructor(game) {
    this.game = game;
    const { scene } = game;
    this.obstacles = gates.map((g) => {
      const parent = new T.Group(),
        m = faceted((b) => gateMesh(g.key, b)),
        f = point(g.s);
      parent.position.set(f.x, f.y, f.z);
      parent.rotation.y = f.heading;
      parent.add(m);
      scene.add(parent);
      const sh = shadow(scene);
      sh.rotation.z = f.heading;
      return { g, m, parent, sh };
    });
    const scenery = faceted((b) => {
      // Stone hearth under the copper pot at the far window.
      b.fadd(F.cyl(5.4, 6.45, 2.72, 14), { pos: [-99, 1.18, 1.5], color: 0x5e3a36 });
      b.fadd(F.cyl(5.8, 5.8, 0.44, 14), { pos: [-99, 2.15, 1.5], color: 0x37202b });
      // A wooden board rests on the lip of the marble counter.
      const pitch = Math.atan2(13, 28),
        len = Math.hypot(13, 28);
      for (let j = -2; j <= 2; j++) {
        box(
          b,
          -65.88,
          6.15,
          -42.5 + j * 1.55,
          len + 0.5,
          0.74,
          1.53,
          [0xb76232, 0xd88742, 0xe39a50, 0xbc682d, 0xe59951][j + 2],
          [0, 0, pitch],
        );
      }
      for (const x of [-76, -70, -61, -55])
        for (const side of [-1, 1])
          box(b, x, ((x + 80) * 13) / 28, -42.5 + side * 3.53, 0.35, 0.14, 0.28, 0x56281e, [0, 0, pitch]);
      P.crate(b, -62, 0, -42.6, { w: 8, h: 6, d: 7.55 });
      P.crate(b, -58, 0, -49.6, { w: 7, h: 4, d: 5 });
      for (let i = 0; i < 5; i++) P.tomato(b, -58 + Math.sin(2 * i) * 2, 4.3, -49.5 + Math.cos(2 * i), 1);
      for (const [x, z] of [
        [-53, 11],
        [-100, -9],
        [-100, -34],
        [-84, -49],
        [9, -32],
        [48, -19],
        [68, 37],
        [55, 92],
      ]) {
        P.crate(b, x, 0, z, { w: 4.3, h: 3.55, d: 3.8, ry: x * 0.12 });
        P.basilPot(b, x, 3.55, z, 1.4);
      }
      for (const x of [-30, -17]) {
        box(b, x, 5.8, -9.5, 1.1, 11.6, 12.75, 0x225b5f);
        P.sack(b, x, 0, -18, { s: 0.85 });
      }
      for (const x of [-33, -36, -39]) P.flourPile(b, x, 0, -25, 1.8);
      // The service hatch is the finish line, with a warm pantry beyond.
      for (const x of [54, 70]) {
        box(b, x, 12, 116, 8.1, 24, 1.85, 0x295659);
        for (const y of [2, 8, 14, 20]) box(b, x, y + 1, 116, 7.3, 5.55, 2, 0x307673);
        box(b, x, 12, 114.8, 0.4, 24, 0.3, 0xffb74b);
      }
      box(b, 62, 15.2, 116, 8, 17.6, 1.85, 0x215054);
      box(b, 62, 6.28, 115.2, 8.4, 0.48, 0.86, 0xffae3c);
      for (const side of [-1, 1])
        for (let j = 0; j < 3; j++) P.cheeseWheel(b, 62 + side * 5.4, 0.02 + 1.37 * j, 125, { r: 2.12, h: 1.38 });
      for (const z of [39, 55, 81, 106])
        for (const side of [-1, 1]) {
          P.sack(b, 62 + side * 7, 0, z, { s: 0.9, ry: z });
          P.loaf(b, 62 + side * 5.5, 0, z + 2.45, { ry: z });
        }
    });
    scene.add(scenery);
    this.halos = game.golds.map((s) => {
      const f = point(s);
      const m = new T.Mesh(
        new T.TorusGeometry(1.18, 0.055, 5, 24),
        new T.MeshBasicMaterial({ color: 0xffad29, toneMapped: false, transparent: true, opacity: 0.9 }),
      );
      m.position.set(f.x, f.y + 3.42, f.z);
      m.rotation.y = f.heading;
      scene.add(m);
      return { s, m };
    });
    this.bowl = faceted((b) => {
      P.bowl(b, 0, 0, 0, { r: 3.45, h: 2.4, color: 0xa74022, metal: 0.48 });
      for (let i = 0; i < 9; i++) P.tomato(b, 2.52 * Math.cos(0.7 * i), 2.3, 2.52 * Math.sin(0.7 * i), 0.86);
    });
    scene.add(this.bowl);
    this.fruit = Array.from({ length: 12 }, (_, i) => {
      const m = faceted((b) => (i % 2 ? P.tomato : P.lemon)(b, 0, 0, 0, 0.9 + 0.16 * Math.sin(i)));
      m.castShadow = false;
      scene.add(m);
      return m;
    });
    this.exitLamp = new T.PointLight(0xffad45, 88, 20);
    this.exitLamp.position.set(62, 4, 122);
    scene.add(this.exitLamp);
  }
  update(s, t) {
    const u = flight(s);
    this.halos.forEach(({ s: at, m }) => {
      m.visible = at - s > 1.1 && at - s < 42 && !this.game.pickups.items.find((i) => i.big && i.s === at).taken;
      if (m.visible) {
        m.scale.setScalar(1 + 0.095 * Math.sin(6 * t));
        m.material.opacity = 0.7 + 0.27 * Math.cos(t * 6);
      }
    });
    for (const { g, m, parent, sh } of this.obstacles) {
      const d = g.s - s,
        k = g.key;
      parent.visible = d > -14 && d < 84;
      sh.visible = parent.visible;
      if (!parent.visible) continue;
      // Local +x is the runner's left.
      m.position.x = g.lane * (k === 'cart' ? 4.01 : 1.19);
      if (k === 'cart') m.position.x -= 7.2 * smooth((d - 14) / 15);
      if (k === 'oranges') m.position.x -= 5.3 * smooth((d - 14) / 12);
      if (k === 'broom') {
        m.position.set(4.9, 0, 0);
        m.rotation.z = 0.13 + 1.44 * (1 - smooth((d - 14) / 9)) + 0.07 * Math.sin(21 * t) * smooth((d - 18) / 6);
      }
      if (k === 'pin' || k === 'mill') {
        m.position.y = 0.76;
        m.position.z = clamp(d * 0.38, -3, 7);
        m.rotation.x = d * 0.48;
      }
      const f = point(g.s + m.position.z, -m.position.x);
      sh.position.set(f.x, f.y + 0.035, f.z);
      sh.scale.set(g.lane ? 8 : 11, 5, 1);
      // Remove the backs of overhead props once they cover the chase lens.
      if ((d < -1.6 && g.dir === 'down') || (this.game.state === 'caught' && Math.abs(d) < 1))
        parent.visible = sh.visible = false;
    }
    this.bowl.visible = s > S.table && s < S.landing;
    const flip = smooth((s - S.bowl + 5) / 16);
    this.bowl.position.set(40 + 10 * flip, 13 + 2.4 * Math.sin(PI * flip) + 2.05 * flip, -42.5 - 2 * flip);
    this.bowl.rotation.z = -1.48 * flip;
    this.fruit.forEach((m, i) => {
      m.visible = u > 0 && u < 0.98;
      if (m.visible) {
        const h = 13 * (1 - u) + 4 * u * (1 - u) * (6 + 7 * Math.sin(i * 2));
        m.position.set(40 + (14 + 14 * Math.sin(i)) * u, Math.max(0.5, h + 2), -42.5 + (19 + 11 * Math.cos(i * 3)) * u);
        m.rotation.set(u * 11, i + u * 5, 0);
      }
    });
  }
}
