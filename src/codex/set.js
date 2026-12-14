import * as T from 'three';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET, F } from '../world/facetprops.js';
import * as P from '../world/props.js';
import { blob } from '../engine/textures.js';
import { clamp, smooth } from '../engine/util.js';
import { S, point, between, pulse } from './route.js';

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
    box(b, 0, y, 0, 9.6, 0.46, 4.65, 0x526867);
    box(b, 0, y + 0.33, 0, 9.65, 0.24, 4.7, 0xa19a87, undefined, 0.72);
  }
  P.plateStack(b, -2.2, 7.55, 0, 9, 1.78);
  P.pot(b, 2.04, 7.55, 0, { r: 1.73, h: 2.65, color: 0xbe4b23 });
  P.plateStack(b, -2.3, 2.65, 0, 13, 1.6);
  P.bowl(b, 1.2, 2.65, 0, { r: 1.6 });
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

// Items move only when the person working with them is interrupted.
export class SetPieces {
  constructor(g) {
    this.g = g;
    const prop = (fn) => {
      const m = faceted(fn);
      g.scene.add(m);
      return m;
    };
    prop((b) => {
      // A delivery left by the pantry and a pair of covered fruit boxes beside the bench.
      P.crate(b, -95, 0, -65, { ry: 0.35, w: 7, d: 6 });
      P.sack(b, -92, 0, -53, { ry: 0.43 });
      P.crate(b, -82, 0, -51.4, { ry: -0.35, w: 8, d: 5 });
      P.crate(b, -79, 0, -64.1, { ry: 0.22, w: 9, d: 6, h: 3.5 });
      for (let i = 0; i < 13; i++)
        P.lemon(b, -82 + (i % 5) * 1.37, 3.6 + Math.sin(i) * 0.28, -65 + Math.floor(i / 5) * 1.3, 0.9, i);
      for (const [x, y, z, w, h, d, r] of [
        [-65, 0, -42.3, 7, 4, 8, 0.14],
        [-57.6, 0, -43.4, 7, 4.4, 9, 0.04],
        [-57.4, 4.4, -43.2, 6.8, 3.8, 8, -0.08],
        [-60, 0, -52.5, 9, 4.7, 6, -0.17],
      ]) {
        P.crate(b, x, y, z, { w, h, d, ry: r });
        for (let j = -2; j <= 2; j++)
          box(
            b,
            x + (Math.cos(r) * j * w) / 5,
            y + h - 0.08,
            z - (Math.sin(r) * j * w) / 5,
            w / 5 - 0.04,
            0.16,
            d,
            0xa77141,
            [0, r, 0],
          );
      }
      P.sack(b, -65, 0, -49, { s: 1.3 });
      P.sack(b, -61.5, 0, -35, { s: 1.35 });
      P.loaf(b, -39, 13, -46, { ry: 0.45 });
      P.baguette(b, -42, 13.2, -46, { ry: -0.35 });
      b.fadd(F.cyl(3.5, 3.6, 0.24, 15), { pos: [-31, 13.13, -45], color: 0xe0ad74 });
      P.flourPile(b, -36, 13, -46, 0.82);
      box(b, -4.6, 13.15, -38.8, 11, 0.33, 5.5, 0x945436, [0, 0.13, 0]);
      P.cheeseWheel(b, -5, 13.32, -38.4, { cut: true, r: 2.26 });
      P.plateStack(b, -11, 13, -36.4, 4, 1.85);
      P.basilPot(b, 15, 13, -37.3, 1.18);
      P.plateStack(b, 34.1, 13, -39.25, 6, 2.65);
      P.plateStack(b, 38, 13, -38.4, 9, 2.2);
      P.bottle(b, 42, 13, -47);
      P.bottle(b, 44, 13, -46.7, { color: 0x752a21 });
      P.sack(b, 49, 0, -19, { s: 1.18, ry: -1 });
      P.crate(b, 40, 0, -31.4, { w: 8, h: 4, d: 4, ry: 0.11 });

      P.sack(b, -66, 0, -12, { s: 1.36 });
      P.sack(b, -67, 0, -5, { s: 1.1, ry: 0.45 });
      P.crate(b, -78, 0, -5, { w: 5, h: 5, d: 8, ry: -0.25 });
      P.flourPile(b, -69, 0, -8, 1.2);
      P.crate(b, -43, 0, 11, { w: 7, d: 4, ry: 0.1 });
      P.sack(b, -39, 0, 10, { s: 0.84 });
      P.basilPot(b, 48, 0, -0.4, 1.8);
      // Metal kick plates and two portholes on the swinging service doors.
      for (const x of [55, 69]) box(b, x, 12, 23, 0.4, 24, 1, 0x533526);
    });
    this.doors = [-1, 1].map((i) => {
      const d = prop((b) => {
        box(b, -i * 3.48, 12.2, 0, 6.87, 21.3, 0.52, 0x235057);
        box(b, -i * 3.48, 3.7, -0.3, 6.72, 4.16, 0.18, 0xa38b64, undefined, 0.78);
        box(b, -i * 4.97, 11, -0.33, 0.96, 5, 0.25, 0xe2b778, undefined, 0.7);
        for (let j = 0; j < 2; j++)
          b.fadd(F.cyl(2.38 - j * 0.36, 2.38 - j * 0.36, 0.18, 20), {
            pos: [-3.48 * i, 17, -0.32 - j * 0.2],
            rot: [PI / 2, 0, 0],
            color: j ? 0x648791 : 0xccab72,
          });
      });
      d.position.set(62 + i * 6.93, 0, 23);
      return d;
    });
    this.stack = prop((b) => P.plateStack(b, 0, 0, 0, 8, 2.65));
    this.piece = prop((b) => P.cheeseWedge(b, { len: 1.14, h: 0.7, w: 1 }));
    this.piece.position.set(-7.7, 13, -42.48);
    this.pin = prop((b) => P.rollingPin(b, { len: 6.2, r: 0.54 }));
    this.bowl = prop((b) => P.bowl(b, 0, 0, 0, { r: 2.55, h: 1.95, color: 0x8e392a, metal: 0.34 }));
    this.cart = prop(trolley);
    this.stockpot = prop((b) => P.pot(b, 0, 0, 0, { r: 2.1, h: 3.6 }));
    this.lid = prop((b) => P.potLid(b, { r: 2.18 }));
    this.sack = prop((b) => P.sack(b, 0, 0, 0, { s: 0.86 }));
    this.dish = prop((b) => P.pastaDish(b, 0, 0, 0, 1.08, 31));
    this.pot = prop((b) => P.pot(b, 0, 0, 0, { r: 1.78, h: 2.2, color: 0xa15c39 }));
    this.fruit = Array.from({ length: 18 }, (_, i) =>
      prop((b) => (i < 4 ? P.lemon : P.tomato)(b, 0, -0.4, 0, 1.02 + 0.13 * Math.sin(i))),
    );
    this.shadows = this.fruit.map(() => shadow(g.scene));
    this.china = Array.from({ length: 5 }, () => prop((b) => P.plate(b, 0, 0, 0, { r: 1.85, rim: 0x32837b })));
  }
  reset(s) {
    this.rattle = -10;
    this.fruit.forEach((m) => (m.userData.roll = null));
    this.china.forEach((m) => (m.broken = s > S.waiter));
  }
  update(s, t, dt) {
    const { g } = this;
    this.piece.visible = !g.mouse.cheeseVisible;
    const age = t - this.rattle,
      tilt = 0.19 * Math.sin(age * 23) * Math.exp(-age * 4);
    this.stack.rotation.z = tilt;
    this.stack.position.set(34.1 + tilt, 14.02 + Math.abs(tilt) * 2.45, -39.25);
    const paws = g.mouse.root.position;
    const roll = pulse(s, S.dough - 18, S.dough - 4, S.dough + 1, S.dough + 11);
    const z = -46 + 3.15 * roll + Math.sin(5.1 * t) * (0.8 - 0.62 * roll);
    this.pin.position.set(-31, 13.85, z);
    this.pin.rotation.x = z / 0.54;
    const spill = between(s, S.bite + 1, S.bite + 12);
    this.bowl.position.set(0.2 + 2.5 * spill, 13 + 2.37 * spill, -39.4 + 1 * spill);
    this.bowl.rotation.set(-0.38 * spill, 0, -1.58 * spill);
    this.fruit.forEach((m, i) => {
      const lemon = i < 4,
        j = lemon ? i : i - 4;
      const d = lemon ? s - 5 - j * 2 : s - S.bite - 3 - j * 0.36;
      const u = clamp(d / (lemon ? 17 : 17 + j * 0.35)),
        a = j * 2.4;
      const ease = 1 - (1 - u) ** 1.4;
      const x0 = lemon ? -80 + j : 0.2 + Math.cos(a) * 1.85;
      const z0 = lemon ? -62 : -39.8 + Math.sin(a) * 1.85;
      const endX = lemon ? -77 + j * 1.44 : 11 + Math.sin(a) * 3.1 + j * 0.74;
      const endZ = lemon ? -56.9 + Math.sin(a) * 2.7 : -42 + Math.sin(a * 3) * 2.65;
      const y = lemon ? 0.44 : 13.45;
      const fall = clamp(u * 1.93);
      const bounce = u > 0.52 ? Math.abs(Math.sin((u - 0.52) * 14)) * (1 - u) * 1.8 : 0;
      m.position.set(
        x0 + (endX - x0) * ease,
        y + (lemon ? 3.46 : 1.75) * (1 - fall * fall) + Math.sin(PI * fall) * (lemon ? 0.2 : 1.8) + bounce,
        z0 + (endZ - z0) * ease,
      );
      // After contact, each piece rolls independently from its point of impact.
      const v = m.position,
        dx = v.x - paws.x,
        dz = v.z - paws.z;
      if (!m.userData.roll && u > 0.39 && Math.abs(v.y - paws.y - 0.49) < 0.85 && dx * dx + dz * dz < 1.2) {
        m.userData.roll = {
          x: v.x,
          z: v.z,
          vx: 4 + Math.max(0, dx) * 6,
          vz: 5 * dz + g.player.vx * 0.26,
          vy: 2.55,
          y: v.y,
        };
        if (!lemon) g.fx.chunks(v.x, v.y, v.z, 3, [0.67, 0.08, 0.03], 2, 0.14);
        if (!this.lastKnock || t - this.lastKnock > 0.21) {
          g.audio.sfx('veg', 0.33);
          this.lastKnock = t;
        }
      }
      const b = m.userData.roll;
      if (b) {
        const drag = Math.exp(-2.15 * dt);
        b.vx *= drag;
        b.vz *= drag;
        b.vy -= 23 * dt;
        b.x += b.vx * dt;
        b.z += b.vz * dt;
        b.y += b.vy * dt;
        if (b.y < y) {
          b.y = y;
          b.vy = Math.abs(b.vy) * 0.26;
        }
        v.set(b.x, b.y, b.z);
      }
      m.rotation.set((v.z - z0) * 2.24, a, -(v.x - x0) * 2.24);
      m.visible = Math.abs(d) < 62;
      const sh = this.shadows[i];
      sh.visible = m.visible;
      sh.position.set(m.position.x, y - 0.4, m.position.z);
      sh.scale.set(2.9, 2.65, 1);
      sh.material.opacity = 0.53 / (1 + m.position.y - y);
    });
    const tip = pulse(s, S.lid - 22, S.lid - 18, S.lid - 16, S.lid - 11);
    this.stockpot.rotation.x = 0.36 * tip;
    this.stockpot.position.set(34.1, 0.5 * tip, -31 + 0.85 * between(s, S.lid - 22, S.lid - 14));
    const lid = between(s, S.lid - 19, S.lid + 7);
    this.lid.position.set(34 - 4.9 * lid, 3.65 - 3.39 * lid + 2.1 * Math.sin(PI * lid), -31 + 8.9 * lid);
    this.lid.rotation.set(1.28 * Math.sin(PI * lid), -5 * lid, 0.3 * lid);
    const brake = between(s, S.cart - 39, S.cart - 1);
    this.cart.position.set(-17 + 13 * brake, 0, -27.8 + 2.8 * brake);
    this.cart.rotation.y = -0.18 + 0.24 * brake;
    this.cart.rotation.z = 0.044 * Math.sin(PI * between(s, S.cart - 10, S.cart + 1));
    const drop = between(s, S.sack - 17, S.sack - 4);
    this.sack.position.set(-68.5 - drop * 0.34, 0.08 + 1.18 * drop, -9);
    this.sack.scale.set(0.69, 1.05, 1);
    this.sack.rotation.z = 1.56 * drop;
    const alarm = between(s, S.waiter - 24, S.waiter - 8);
    const f = this.dish.position;
    const arrive = between(s, S.waiter - 48, S.waiter - 16);
    f.set(-26 - 5 * arrive, 16.3 + Math.sin(t * 4) * 0.16 + 1.5 * alarm, 7.8 + alarm);
    this.dish.rotation.z = 0.06 + 0.38 * alarm;
    this.china.forEach((m, i) => {
      const d = s - S.waiter + 15 - i * 1.63,
        u = clamp(d / 13);
      // The pile slips off the other arm as he saves the pasta.
      const y = 14.7 + i * 0.21 + Math.sin(t * 4) * 0.08;
      m.position.set(
        -26 - 5 * arrive + (i - 2) * u * 0.83,
        y - u * u * (y - 0.19),
        11.6 - 4.95 * u + u * 0.72 * Math.sin(i * 4),
      );
      m.rotation.set(0.73 * u, i * 0.26, 2 * u + 0.26 * alarm);
      if (d >= 13 && !m.broken) {
        g.fx.shards(...m.position.toArray(), 12, 7);
        g.audio.sfx(i === 0 ? 'plateSmash' : 'plates', 0.62);
        m.broken = true;
      }
      if (d < 0) m.broken = false;
      m.visible = d < 13;
    });
    const fall = clamp((s - S.pot + 19) / 16),
      skid = between(s, S.pot - 6, S.pot + 7);
    this.pot.position.set(10 + fall + 2 * skid, 13.2 - 11.46 * fall * fall, -3 + 6.8 * fall + 2.4 * skid);
    this.pot.rotation.x = 1.57 * fall + 1.8 * skid;
    this.doors.forEach((m, i) => {
      const a = s - S.doors + 47 - i * 1.5;
      m.rotation.y =
        (i ? -1 : 1) *
        (a > 0
          ? 1.48 * between(a, 0, 9) * Math.cos(Math.max(0, a - 13) * 0.076) * Math.exp(-Math.max(0, a - 13) * 0.044)
          : 0);
    });
  }
}
