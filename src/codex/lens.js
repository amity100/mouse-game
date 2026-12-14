import * as T from 'three';
import { damp, lerp, smooth } from '../engine/util.js';
import { S, point, pulse, between } from './route.js';

export class Lens {
  constructor(g) {
    this.g = g;
    this.eye = new T.Vector3();
    this.aim = new T.Vector3();
    this.target = new T.Vector3();
  }
  update(dt) {
    const { g, eye, aim } = this,
      { s, t, app, player: p, state } = g;
    const m = g.mouse.root.position,
      c = app.camera,
      wide = c.aspect > 1.1;
    const f = point(s),
      back = wide ? 10.3 : 8.35;
    const enter = state === 'title' ? 1 : state === 'enter' ? 1 - smooth(g.act / 0.8) : 0;
    const climb = pulse(s, S.crate - 17, S.crate - 7, S.table, S.table + 9);
    const bake = pulse(s, S.table - 2, S.dough - 15, S.dough - 10, S.dough - 1);
    const cook = pulse(s, S.bite - 15, S.bite - 3, S.bite + 0.6, S.bite + 10);
    const wait = pulse(s, S.waiter - 32, S.waiter - 23, S.waiter - 13, S.waiter - 5);
    const duck = Math.max(
      pulse(s, S.cart - 16, S.cart - 5, S.cart + 10, S.cart + 19),
      pulse(s, S.doors - 13, S.doors - 5, S.doors + 8, S.doors + 15),
    );
    const escape = pulse(s, S.edge - 9, S.edge, S.land, S.land + 10);
    const dist = back + 1.9 * climb + wait - 1.8 * duck;
    const rail = point(s - dist),
      next = point(s + 5.8);
    const side = 0.53 * Math.sin(s * 0.094) + 0.28 * Math.sin(s * 0.211);
    const lift = (wide ? 3.55 : 3.08) + 1.8 * climb + 2.24 * escape - 1.97 * duck + 0.22 * Math.sin(s * 0.14);
    eye.set(rail.x + rail.rx * (side + 0.52 * p.x), f.y + lift + 0.24 * p.y, rail.z + rail.rz * (side + 0.52 * p.x));
    if (s < dist) {
      eye.x -= (dist - s) * f.fx;
      eye.z -= (dist - s) * f.fz;
    }
    aim.set(
      lerp(m.x + (m.x - eye.x) * 0.64, next.x, 0.34),
      f.y + 1.28 + 0.34 * p.y + 0.83 * climb - 0.48 * duck,
      lerp(m.z + (m.z - eye.z) * 0.64, next.z, 0.34),
    );
    const height = wide ? 0.59 : 1;
    aim.y += height * 4.75 * wait;
    aim.z += wait * 1.95;
    aim.y += height * (2.78 * bake + 3.55 * pulse(s, S.pot - 38, S.pot - 27, S.pot - 22, S.pot - 9));
    aim.z -= 1.56 * bake;
    // Keep the near edge of the counter clear when swerving past the pin.
    const clear = pulse(s, S.dough - 9, S.dough - 2, S.dough + 6, S.dough + 12);
    eye.z -= 1.15 * clear;
    eye.y += clear * 1.55;
    if (cook) {
      // Side track across the counter to frame both the cook's face and the thief.
      const scale = wide ? 1.46 : 1;
      eye.lerp(new T.Vector3(m.x - 5.05 * scale, 14.7, -48), cook);
      aim.lerp(new T.Vector3(m.x + 1.42, 18.67, m.z + 3.02), cook);
    }
    const peer = pulse(s, S.sack - 24, S.sack - 12, S.sack + 5, S.sack + 13);
    eye.y += 2.75 * peer;
    aim.y += peer * 0.36;
    if (escape) {
      const angle = Math.PI * between(s, S.edge - 5, S.land + 4);
      eye.x = lerp(eye.x, m.x - Math.cos(angle) * back, escape);
      eye.z = lerp(eye.z, m.z - Math.sin(angle) * back, escape);
      eye.y += escape * 3.8;
      aim.x = lerp(aim.x, m.x + Math.cos(angle) * 2, escape);
      aim.z = lerp(aim.z, m.z + Math.sin(angle) * 2, escape);
    }
    // A glance over his shoulder after the trolley, from just above the tiles.
    const reverse = s > S.cart + 22 && s < S.cart + 41;
    const end = state === 'win';
    if (reverse || end) {
      const r = reverse ? 7.38 : 5.65;
      eye.set(m.x + f.fx * r + f.rx * 1.72, 1.45, m.z + f.fz * r + f.rz * 1.72);
      aim.set(m.x, reverse ? (wide ? 3.2 : 4.04) : 1.15, m.z);
    }
    if (enter) {
      const theta = -1.05 - 0.55 * (1 - enter);
      eye.lerp(new T.Vector3(m.x + 5.35 * Math.sin(theta), 1.45, m.z + 5.35 * Math.cos(theta)), enter);
      aim.lerp(new T.Vector3(m.x, 1.02, m.z), enter);
    }
    const cut = reverse || end;
    if (cut !== this.cut) {
      this.ready = false;
      this.cut = cut;
    }
    this.kick = damp(this.kick, 0, 11, dt);
    eye.y += this.kick * 0.24 * Math.sin(t * 57) + 0.021 * Math.sin(t * 9);
    const k = this.ready ? 1 - Math.exp(-dt * 18) : 1;
    c.position.lerp(eye, k);
    this.target.lerp(aim, k);
    this.ready = true;
    c.lookAt(this.target);
    c.rotateZ(-g.lean * 0.042 + 0.005 * Math.sin(3.6 * t));
    c.fov = lerp((wide ? 51 : 68) + cook * 13 + escape * 3, wide ? 44 : 53, enter || Number(end));
    c.updateProjectionMatrix();
    const look = app.gfx.look;
    look.dof = enter || end ? 0.72 : 0.09;
    look.dofFocus = m.distanceTo(c.position);
    look.dofRange = Math.max(3, look.dofFocus);
    look.speed = 0.013;
    look.sat = 0.94;
    app.focus.copy(m);
  }
}
