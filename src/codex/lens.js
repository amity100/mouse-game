import * as T from 'three';
import { damp, clamp, smooth, lerp } from '../engine/util.js';
import { S, point, flight } from './route.js';

const PI = Math.PI;
const windowAt = (s, a, b, k) => smooth((s - a) / k) * (1 - smooth((s - b) / k));
export class Lens {
  constructor(game) {
    this.game = game;
    this.eye = new T.Vector3();
    this.aim = new T.Vector3();
    this.kick = 0;
    this.look = 0;
  }
  update(dt) {
    const { game: g, eye, aim } = this,
      { s, t, app, mouse, player: p } = g;
    const c = app.camera,
      f = point(s),
      m = mouse.root.position;
    const landscape = c.aspect > 1.05;
    const u = flight(s);
    const turn = windowAt(s, S.chef - 18, S.chef - 5, 9);
    const dive = windowAt(s, S.opening - 17, S.out + 6, 12);
    const rush = clamp(g.boost * 1.5);

    const start = g.state === 'title',
      win = g.state === 'win',
      caught = g.state === 'caught';
    const back = landscape ? 13.5 : 10.6;
    const dist = back + 1.1 * rush + 1.5 * turn - 3.3 * dive;
    const raised = windowAt(s, S.table - 52, S.table - 7, 12);
    const rail = point(s - dist);
    const behind = point(s - dist, p.x * 0.46);
    const ahead = point(Math.min(S.end, s + 7), p.x * 0.65);
    const floor = lerp(f.y, rail.y, raised);
    const lift = (landscape ? 6.25 : 5.6) + 0.9 * turn + raised * 0.22;
    eye.set(behind.x, floor + lift + p.y * 0.26 - 3.13 * dive, behind.z);
    if (s < dist) eye.x += dist - s;
    aim.set(ahead.x, f.y + 1.3 + p.y * 0.25 + turn * 5.4 + raised * 3 - dive * 0.63, ahead.z);
    // Keep the mouse within thumb's reach on the inside of hairpin turns.
    aim.x = lerp(m.x + (m.x - eye.x) * 0.5, aim.x, 0.38);
    aim.z = lerp(m.z + (m.z - eye.z) * 0.5, aim.z, 0.38);
    aim.z += 3.6 * turn;
    const bob = Math.sin(mouse.phase) * 0.032;
    eye.y += bob;
    if (s > S.bowl - 12 && s < S.landing + 12) {
      // Hold the lens outside the U turn. An aerial arc keeps the landing in view.
      const a = smooth((s - S.bowl + 12) / 18) * (1 - smooth((s - S.landing + 6) / 18));
      const angle = PI * smooth((s - S.bowl + 4) / (S.landing - S.bowl + 8));
      const k = Math.sin(u * PI);
      const x = -Math.cos(angle),
        z = -Math.sin(angle);
      eye.x = lerp(eye.x, f.x + x * (back + 1.3 * k), a);
      eye.z = lerp(eye.z, f.z + z * (back + 1.5 * k), a);
      eye.y = lerp(eye.y, m.y + lift + k * 5, a);
      aim.x = lerp(aim.x, f.x - x * 2, a);
      aim.z = lerp(aim.z, f.z - z * 2, a);
      aim.y = lerp(aim.y, m.y + 1.6, a);
    }
    // Crossing the hatch: keep a clear view of the floor under the wooden crossbar.
    const low = windowAt(s, S.final - 15, S.final + 8, 7);
    eye.y -= low * 2.6;
    aim.y -= low * 0.6;
    let field = landscape ? 52 : 68;
    field += rush * 4 + 5 * turn;
    const intro = start ? 1 : g.state === 'bite' ? 1 - smooth((g.act - 0.2) / 0.75) : 0;
    if (intro > 0 || win || caught) {
      const a = win || caught ? 1 : intro;
      const dolly = g.state === 'bite' ? smooth((g.act - 0.2) / 0.75) : 0;
      const theta = win ? -0.4 : caught ? f.heading - 0.18 : PI / 2 - 0.11 + 0.11 * dolly;
      const radius = (landscape ? 6.5 : 5.45) + 4 * dolly + (caught ? 5 : 0);
      eye.lerp(
        new T.Vector3(
          m.x + radius * Math.sin(theta),
          m.y + (caught ? 4.4 : 1.36) + 0.055 * Math.cos(t) + 4 * dolly,
          m.z + radius * Math.cos(theta),
        ),
        a,
      );
      aim.lerp(new T.Vector3(m.x, m.y + (caught ? 2.4 : 1.08), m.z), a);
      field = lerp(field, landscape ? 46 : 55, a);
    }
    // Cut through on the slide: we see the chef skid past the other end of the bay.
    const reverse = g.state === 'play' && s > S.beam + 1.75 && s < S.beam + 16.5;
    if (reverse !== this.reverse) {
      this.ready = false;
      this.reverse = reverse;
    }
    if (reverse) {
      const k = smooth((s - S.out) / 10);
      eye.set(m.x + 0.5 + k * 2.5, 1.48 + k * 0.46, m.z + (landscape ? 7.6 : 5.65));
      aim.set(m.x, 1.46 + k * 0.38, m.z);
      field = landscape ? 48 : 59;
    }
    this.kick = damp(this.kick, 0, 12, dt);
    eye.y += this.kick * 0.33 * Math.sin(t * 83);
    const snap = !this.ready || dt === 0;
    if (snap) {
      c.position.copy(eye);
      this.target = aim.clone();
      this.ready = true;
    }
    const k = 1 - Math.exp(-dt * 19);
    c.position.lerp(eye, k);
    this.target.lerp(aim, k);
    c.lookAt(this.target);
    c.rotateZ(-g.lean * 0.038 + this.kick * 0.007 * Math.sin(t * 63));
    c.fov = field;
    c.updateProjectionMatrix();
    const look = app.gfx.look;
    look.dof = start || win ? 0.8 : 0;
    look.dofFocus = m.distanceTo(c.position);
    look.dofRange = Math.max(2.8, look.dofFocus * 0.82);
    look.speed = damp(look.speed || 0, 0.035 + 0.34 * rush, 6, dt);
    look.flash = g.flash * 0.38;
    look.sat = 1.09;
    app.focus.copy(m);
  }
}
