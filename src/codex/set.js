import * as T from 'three';
import { FacetBuilder } from '../engine/pbr.js';
import { VFACET, F } from '../world/facetprops.js';
import * as P from '../world/props.js';
import { blob } from '../engine/textures.js';
import { clamp, lerp } from '../engine/util.js';
import { S, between, pulse } from './route.js';

const PI = Math.PI;
// Leave the chef a clear line past the pot to reach the tomato bowl.
const stoveX = -5.46,
  stoveZ = -35.93;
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
  // A waist-high push bar and uprights attached to the trolley.
  for (const side of [-1, 1]) box(b, -4.57, 10.79, 1.8 * side, 0.31, 4.17, 0.31, 0xca9655, [0, 0, 0.14], 0.7);
  box(b, -4.85, 12.75, 0, 0.39, 0.39, 4.42, 0xd9b070, undefined, 0.72);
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
  constructor(g, makeShadow = shadow) {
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
      box(b, -7.6, 13.15, -39.4, 6.25, 0.33, 4.8, 0x945436, [0, 0.13, 0]);
      P.cheeseWheel(b, -7.4, 13.32, -39.1, { cut: true, r: 1.96 });
      P.pot(b, stoveX, 13, stoveZ, { r: 1.78, h: 2.76, color: P.C.copper, inside: 0x992b13 });
      P.plateStack(b, -11, 13, -36.4, 4, 1.85);
      P.basilPot(b, 15, 13, -37.3, 1.18);
      P.plateStack(b, 34.1, 13, -39.25, 6, 2.65);
      P.plateStack(b, 38, 13, -38.4, 9, 2.2);
      P.bottle(b, 42, 13, -47);
      P.bottle(b, 44, 13, -46.7, { color: 0x752a21 });
      P.sack(b, 49, 0, -19, { s: 1.18, ry: -1 });
      P.crate(b, 40, 0, -31.4, { w: 8, h: 4, d: 4, ry: 0.11 });

      P.sack(b, -60, 0, -8.1, { s: 1.36 });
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
    this.ladle = prop((b) => P.ladle(b, 0, 0.96, 0, { s: 1.16 }));
    this.plates = new T.Vector3();
    this.pin = prop((b) => P.rollingPin(b, { len: 6.2, r: 0.54 }));
    this.bowl = prop((b) => P.bowl(b, 0, 0, 0, { r: 2.55, h: 1.95, color: 0x8e392a, metal: 0.34 }));
    this.cover = prop((b) => P.bowl(b, 0, 0, 0, { r: 2.66, h: 1.93, color: 0xc47844, metal: 0.72 }));
    this.coverShadow = makeShadow(g.scene);
    this.cart = prop(trolley);
    this.stockpot = prop((b) => P.pot(b, 0, 0, 0, { r: 2.1, h: 3.6 }));
    this.lid = prop((b) => P.potLid(b, { r: 2.18 }));
    this.sack = prop((b) => P.sack(b, 0, 0, 0, { s: 0.86 }));
    this.dish = prop((b) => P.pastaDish(b, 0, 0, 0, 1.08, 31));
    this.pot = prop((b) => P.pot(b, 0, 0, 0, { r: 1.78, h: 2.2, color: 0xa15c39 }));
    this.fruit = Array.from({ length: 18 }, (_, i) =>
      prop((b) => (i < 4 ? P.lemon : P.tomato)(b, 0, -0.4, 0, 1.02 + 0.13 * Math.sin(i))),
    );
    this.shadows = this.fruit.map(() => makeShadow(g.scene));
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
    // Pivot around the handle that remains in the baker's hand. The free
    // end traces a larger arc. A short rebound settles it on the worktop.
    const stop = between(s, 54, 57.5);
    const up = between(s, 58.35, 62.65);
    const down = between(s, 70.85, 73.6);
    const raised = up - down;
    // The elbow leads. The tip continues to rise for a few frames
    // and stays behind the fist until the last part of the stroke.
    const pinTip = between(s, 59.05, 63.6) - between(s, 71.38, 73.7);
    const load = pulse(s, 63.1, 66.7, 68.9, 72.6);
    const rebound = Math.sin(Math.PI * between(s, 73.6, 75.2));
    const drift = between(s, 75, 82);
    const roll = 0.88 * Math.sin(4.6 * t) * (1 - stop);
    this.pin.rotation.set(
      roll / 0.54,
      -0.97 * pinTip + 0.17 * down - 0.24 * drift,
      -0.89 * pinTip - 0.05 * rebound,
      'YXZ',
    );
    this.pin.position.set(-3.65, 0, 0).applyQuaternion(this.pin.quaternion);
    this.pin.position.x += -27.35 + 1.03 * raised - 0.47 * load + 0.36 * drift;
    this.pin.position.y += 13.82 + 7.97 * raised - 0.42 * load - 0.24 * down + 0.09 * rebound;
    this.pin.position.z += -46.8 + roll - 0.64 * raised + 0.56 * load + 3.83 * down - 0.31 * drift;
    const settle = between(s, 66, 70),
      orbit = t * 4.2;
    this.ladle.position.set(
      stoveX + lerp(0.78 * Math.cos(orbit) + 0.26, -1.47, settle),
      17.45 + 0.24 * Math.sin(2 * orbit) * (1 - settle) - 0.78 * settle,
      stoveZ + lerp(0.69 * Math.sin(orbit) + 0.46, 0.47, settle),
    );
    this.ladle.rotation.set(
      0.12 - 0.12 * Math.sin(orbit) * (1 - settle),
      0.4 * (1 - settle),
      0.12 * Math.cos(orbit) * (1 - settle) + 0.5 * settle,
    );
    if (s > S.table && s < S.bite + 19 && dt && Math.floor(t * 2.4) !== Math.floor((t - dt) * 2.4))
      g.fx.steam(stoveX, 15.7, stoveZ, 1, 0.9);
    const spill = between(s, S.bite + 1.4, S.bite + 11);
    this.bowl.position.set(0.55 + 2.25 * spill, 13 + 2.4 * spill, -39.3 + 0.9 * spill);
    this.bowl.rotation.set(-0.38 * spill, 0, -1.58 * spill);
    this.fruit.forEach((m, i) => {
      const lemon = i < 4,
        j = lemon ? i : i - 4;
      const d = lemon ? s - 5 - j * 2 : s - S.bite - 3 - j * 0.36;
      const u = clamp(d / (lemon ? 17 : 17 + j * 0.35)),
        a = j * 2.4;
      const ease = 1 - (1 - u) ** 1.4;
      const x0 = lemon ? -80 + j : 0.55 + Math.cos(a) * (1.35 + 0.51 * Math.sin(j * 5));
      const z0 = lemon ? -62 : -39.3 + Math.sin(a) * (1.35 + 0.51 * Math.sin(j * 5));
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
      // The top tomato follows the rim into the chef's palm. At release,
      // the arc carries forward the horizontal sweep of the hand.
      if (i === 4) {
        const a = s - S.bite;
        const pick = between(a, 0.9, 3.6),
          pull = between(a, 4.5, 8.1);
        const fling = clamp((a - 8.1) / 2.5) ** 2;
        const flight = clamp((a - 10.6) / 6.05);
        const roll = between(a, 16.65, 24);
        m.position.set(
          1.9 - 3.12 * pick + 1.72 * pull + 2.2 * fling + 10.21 * flight + 3.3 * roll,
          15.2 +
            0.11 * pick +
            3.42 * pull +
            0.7 * fling -
            5.98 * flight +
            9.1 * flight * (1 - flight) +
            0.65 * Math.sin(roll * Math.PI),
          -39.3 + 0.31 * pick + 1.88 * pull - 0.67 * fling - 4.57 * flight - 0.63 * roll,
        );
      }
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
    const approach = clamp((s - S.cart + 81) / 81);
    const brake = between(s, S.cart - 17, S.cart - 2);
    const x = -30.6 + 27.85 * approach - 1.25 * brake;
    this.cart.position.set(x, 0, -27.84 + 2.84 * between(s, S.cart - 60, S.cart - 2));
    this.cart.rotation.y = -0.12 + 0.16 * brake;
    this.cart.rotation.z = 0.026 * Math.sin(PI * between(s, S.cart - 10, S.cart + 1));
    // Kitchen hand attempts to trap the mouse under a mixing bowl, loses
    // his grip and checks underneath a moment too late.
    const side = g.trapSide ?? 1;
    const d = s - S.trap;
    // A fast crouch followed by a short weight shift before the catch.
    // Both the performer's feet and the bowl use the same impact time.
    const crouch = (this.crouch = between(d, -22, -13.5));
    const lunge = (this.lunge = between(d, -6.8, -2.6));
    const peek = (this.peek = between(d, 3, 9));
    const draw = pulse(d, -13.5, -9.5, -8, -4.5);
    const bounce = Math.sin(Math.PI * between(d, -2.6, 0));
    this.cover.visible = this.coverShadow.visible = s > S.cart + 22 && d < 53;
    this.cover.position.set(
      -54.1 + 1.65 * (1 - crouch) - 0.75 * lunge,
      14.8 - 7.35 * crouch - 5.48 * lunge + 0.39 * draw + 0.28 * bounce + 1.91 * peek,
      -25.3 + side * (2.4 - 0.28 * crouch - 0.59 * lunge + 1.63 * peek),
    );
    this.cover.rotation.set(
      Math.PI + side * (-0.52 * (1 - lunge) + 0.42 * peek),
      0,
      -0.08 * (1 - crouch) + 0.08 * bounce,
    );
    this.coverShadow.position.set(this.cover.position.x, 0.05, this.cover.position.z);
    this.coverShadow.scale.setScalar(6.8 + (1 - lunge) * 3.2);
    this.coverShadow.material.opacity = 0.09 + 0.55 * lunge - 0.29 * peek;
    const drop = between(s, S.sack - 17, S.sack - 4);
    this.sack.position.set(-68.5 - drop * 0.34, 0.08 + 1.18 * drop, -9);
    this.sack.scale.set(0.69, 1.05, 1);
    this.sack.rotation.z = 1.56 * drop;
    const w = s - S.waiter;
    const alarm = pulse(w, -21, -17.1, -14, -5.5);
    const carry = between(w, -72, -17);
    const bob = 0.083 * Math.sin(carry * 13.4) + 0.045 * Math.sin(t * 3.3);
    this.dish.position.set(
      -18.7 - 12 * carry + 0.75 * between(w, -10, 4),
      15.71 + bob + 1.31 * alarm,
      7.35 + 0.58 * alarm,
    );
    this.dish.rotation.z = 0.022 + 0.087 * alarm;
    this.plates.set(-18.65 - 12.2 * carry, 14.7 + bob - 0.32 * alarm, 11.6 - 1.1 * alarm);
    this.china.forEach((m, i) => {
      // A tilting stack fans out from the waiter's palm, top plate first.
      const d = w + 15 - (4 - i) * 1.35,
        u = clamp(d / 13);
      const y = this.plates.y + i * 0.21;
      m.position.set(
        this.plates.x + (i - 2) * u * 0.83,
        y - u * u * (y - 0.19),
        this.plates.z - 4.33 * u + u * 0.72 * Math.sin(i * 4),
      );
      m.rotation.set(-0.38 * alarm + 0.87 * u, i * 0.26, 2 * u + 0.08 * alarm);
      if (d >= 13 && !m.broken) {
        g.fx.shards(...m.position.toArray(), 12, 7);
        g.audio.sfx(i === 0 ? 'plateSmash' : 'plates', 0.62);
        m.broken = true;
      }
      if (d < 0) m.broken = false;
      m.visible = s > S.turn - 7 && d < 13;
    });
    const fall = clamp((s - S.pot + 19) / 16),
      skid = between(s, S.pot - 6, S.pot + 7);
    const lift = between(s, S.pot - 29, S.pot - 23);
    this.pot.position.set(
      10 + fall + 2 * skid,
      13 + 0.73 * lift - 12 * fall * fall,
      -5.5 + 2.6 * lift + 6.7 * fall + 2.4 * skid,
    );
    this.dish.visible = s > S.turn - 7 && s < S.waiter + 80;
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
