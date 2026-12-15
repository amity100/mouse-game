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
    const bake = pulse(s, S.table - 3, S.table + 5, S.dough - 7, S.dough + 1);
    const grab = pulse(s, S.trap - 18, S.trap - 13, S.trap - 9, S.trap - 2);
    const rush = pulse(s, S.spill - 10, S.spill - 1, S.spill + 7, S.plates + 2);
    const hands = pulse(s, S.spill + 5, S.spill + 12, S.plates - 6, S.plates + 5);
    const cook = pulse(s, S.bite - 15, S.bite - 3, S.bite + 4.4, S.bite + 14.5);
    const wait = pulse(s, S.waiter - 32, S.waiter - 23, S.waiter - 13, S.waiter - 5);
    const duck = Math.max(
      pulse(s, S.cart - 16, S.cart - 5, S.cart + 10, S.cart + 19),
      pulse(s, S.doors - 13, S.doors - 5, S.doors + 8, S.doors + 15),
    );
    const escape = pulse(s, S.edge - 9, S.edge, S.land, S.land + 10);
    const dist = back + 1.9 * climb + wait - 1.8 * duck + 4 * rush;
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
    aim.z -= 3.86 * bake + 0.74 * rush;
    aim.y += height * (1.05 * bake + 3.61 * rush + 5.25 * grab);
    eye.z += 5.72 * bake + 0.25 * rush - 4.9 * hands;
    aim.z += 2.74 * hands;
    eye.y += 1.21 * rush;
    aim.y += 1.85 * height * hands;
    eye.z -= 1.73 * grab * g.trapSide;
    aim.z += 1.24 * grab * g.trapSide;
    eye.y += 1.32 * pulse(s, S.trap - 10, S.trap - 3, S.trap + 2, S.trap + 8);
    // Keep the near edge of the counter clear when swerving past the pin.
    const clear = pulse(s, S.dough - 9, S.dough - 2, S.dough + 6, S.dough + 12);
    eye.z -= 1.15 * clear;
    eye.y += clear * 1.55;
    if (cook) {
      // Side track across the counter to frame both the cook's face and the thief.
      const scale = wide ? 1.46 : 1;
      const step = between(s, S.bite - 1, S.bite + 7);
      eye.lerp(new T.Vector3(m.x - (5.85 + 1.45 * step) * scale, 15.85 + 2.6 * step, -49.5), cook);
      aim.lerp(new T.Vector3(m.x + 1.04, 18.99, m.z + 3.33), cook);
    }
    const peer = pulse(s, S.sack - 24, S.sack - 12, S.sack + 5, S.sack + 13);
    eye.y += 2.75 * peer;
    aim.y += peer * 0.36;
    // Round the corner slightly before Topo so the mop and sack are
    // visible together. Keep the mouse on the line of sight through the turn.
    const mop = pulse(s, S.sack - 27, S.sack - 17, S.sack - 10, S.sack - 2);
    eye.x = lerp(eye.x, m.x + 1.45, mop);
    eye.z = lerp(eye.z, m.z - back, mop);
    aim.x = lerp(aim.x, m.x + 0.82, mop);
    aim.z = lerp(aim.z, m.z + 7, mop);
    aim.y += 4.26 * height * mop;
    if (escape) {
      const angle = Math.PI * between(s, S.edge - 7, S.land - 2);
      eye.x = lerp(eye.x, m.x - Math.cos(angle) * back, escape);
      eye.z = lerp(eye.z, m.z - Math.sin(angle) * back, escape);
      eye.y += escape * 0.6;
      aim.y += escape * height * 3.16;
      aim.x = lerp(aim.x, m.x + Math.cos(angle) * 2, escape);
      aim.z = lerp(aim.z, m.z + Math.sin(angle) * 2, escape);
    }
    // A glance over his shoulder after the trolley, from just above the tiles.
    const reverse = (s > S.cart + 21 && s < S.cart + 34) || (s > S.pot + 11 && s < S.pot + 27);
    const end = state === 'win';
    if (reverse || end) {
      const r = reverse ? 8.45 : 5.65;
      eye.set(m.x + f.fx * r + f.rx * 1.72, 1.45, m.z + f.fz * r + f.rz * (s > S.pot ? -0.6 : 1.72));
      aim.set(m.x, reverse ? (wide ? 3.2 : 4.28) : 1.15, m.z);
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
    // The rail swings around the end of the counter faster than the
    // camera can follow. Keep Topo in frame on narrow phone screens.
    const corner = pulse(s, S.sack - 26, S.sack - 21, S.sack - 15, S.sack - 7);
    aim.copy(this.target);
    aim.x = lerp(aim.x, m.x, 0.68 * corner);
    aim.z = lerp(aim.z, m.z, 0.68 * corner);
    aim.y = lerp(aim.y, c.position.y, 0.52 * corner);
    c.lookAt(aim);
    c.rotateZ(-g.lean * 0.042 + 0.005 * Math.sin(3.6 * t));
    c.fov = lerp(
      (wide ? 51 : 68) + cook * 10 + escape * 12 + 8 * bake + 11 * grab + 17 * rush + 5 * hands + 8 * mop,
      wide ? 44 : 53,
      enter || Number(end),
    );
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
