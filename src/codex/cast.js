import * as T from 'three';
import { makeCast } from '../world/cast.js';
import { HP, HQ } from '../world/human.js';
import { buildCrowd } from '../world/crowd.js';
import { lookAt } from '../game/actors.js';
import { lerp, noise1, clamp } from '../engine/util.js';
import { S, between, pulse } from './route.js';
import { stand, touch, Steps } from './motion.js';

const PI = Math.PI;
const hand = new T.Vector3();
// Original lookAt couples head, chest and eyes. Limit it to a glance once the
// mouse is behind a worker, keeping their upper body over the work surface.
function glance(h, m, k) {
  const p = h.pose,
    b = p.bend,
    a = p.twist,
    head = p.headP;
  lookAt(h, m, k);
  p.bend = b + (p.bend - b) * 0.32;
  p.twist = a + (p.twist - a) * 0.48;
  p.headP = lerp(p.headP, head, 0.14);
  p.lookX += clamp(p.headY * 0.64, -0.55, 0.55);
}
export class Company {
  constructor(g) {
    this.g = g;
    this.crowd = buildCrowd(g);
    this.crowd.workers.forEach((w) => {
      w.alarm = 0;
      w.lines = null;
    });
    const porter = this.crowd.workers[5];
    porter.h.root.position.set(-63.6, 0, -9);
    porter.h.root.rotation.y = porter.home = -PI / 2;
    porter.short = true;
    const cast = makeCast(g.app.models, g.people);
    const at = (type, x = 0, z = 0, yaw = 0) => {
      const h = cast[type]();
      g.scene.add(h.root);
      h.root.position.set(x, 0, z);
      h.root.rotation.y = yaw;
      return h;
    };
    this.baker = at('cookD', -31, -54.3);
    this.chef = at('chef');
    this.runner = at('waiterA');
    this.waiter = at('waiterR');
    this.helper = at('cookF');
    this.busboy = at('handA');
    this.server = at('waiterS');
    this.boy = at('handC', -80, -68.45);
    // Each row is a cue along the scene, a position on the tiles and a heading.
    // The cook backs off, follows along the counter, then circles the cart.
    this.chase = new Steps(
      [
        [S.bite, -5.25, -29.85, PI],
        [S.bite + 7, -4.8, -30, 2.95],
        [S.bite + 19, -2.6, -27.8, 2.42],
        [S.plates, 6, -28, 1.94],
        [S.edge, 15, -27, 1.54],
        [S.land, 18.5, -24, 0.68],
        [S.lid - 5, 16.3, -20.3, -1.13],
        [S.lid + 8, 12, -20.1, -1.52],
        [S.cart - 12, 6.7, -20.3, -1.61],
        [S.cart, 2.4, -20.4, -1.6],
        [S.cart + 14, -4.5, -20.6, -1.66],
        [S.cart + 25, -11, -22.1, -1.89],
        [S.cart + 47, -28, -24.7, -1.54],
        [S.turn, -43, -25.3, -1.56],
        [S.turn + 23, -61, -23.5, -0.79],
        [S.turn + 40, -72, -12, 0],
      ],
      4.5,
    );
    this.push = new Steps(
      [
        [S.cart - 81, -39, -28, 1.52],
        [S.cart - 39, -25.6, -27.5, 1.46],
        [S.cart - 14, -15.4, -25.65, 1.44],
        [S.cart - 6, -12.75, -25.72, 1.28],
        [S.cart + 2, -12.3, -28.6, 0.81],
        [S.cart + 12, -11.7, -30.5, 0.2],
      ],
      4.15,
    );
    this.unload = new Steps(
      [
        [S.lid - 49, 19, -30.6, 1.64],
        [S.lid - 29, 26.5, -30.7, 1.54],
        [S.lid - 20, 30.45, -30.5, 1.44],
        [S.lid - 10, 29.7, -31.85, 1.45],
        [S.lid + 4, 29, -31.91, 1.29],
      ],
      3.45,
    );
    this.serve = new Steps(
      [
        [S.waiter - 72, -14, 10, -1.56],
        [S.waiter - 35, -23.4, 9.84, -1.65],
        [S.waiter - 17, -26.4, 10, -1.83],
        [S.waiter - 9, -26.9, 10.82, -1.93],
        [S.waiter + 5, -25.5, 11.2, -2.45],
      ],
      3.2,
    );
    this.lift = new Steps(
      [
        [S.pot - 25, 10, 0.65, PI],
        [S.pot - 18, 10.5, 1.1, 2.91],
        [S.pot - 9, 13.2, 1.35, 3.16],
        [S.pot + 3, 15.7, 0.26, 3.98],
      ],
      2.8,
    );
    this.enter = new Steps([
      [S.doors - 77, 62, 41, PI],
      [S.doors - 50, 62, 28.8, PI],
      [S.doors - 41, 62, 23.6, PI],
      [S.doors - 29, 62.85, 16.1, 2.77],
      [S.doors - 20, 66.8, 12.15, 1.96],
      [S.doors + 3, 78, 10.6, 1.57],
    ]);
  }
  update(dt) {
    const { g } = this,
      { s, t, set } = g,
      m = g.mouse.root.position;
    this.crowd.workers.forEach((w, i) => {
      w.alarm = s > S.bite + 2 + i * 1.7 ? [23, 27, 20, 21, 25, 17, 21, 15, 0, 0][i] : 0;
      w.h.setShadows(w.h.root.position.distanceTo(m) < 35);
    });
    this.crowd.update(dt, g);
    const active = (h, on) => {
      h.root.visible = on;
      h.setLod(h.root.position.distanceTo(m) > 39);
      h.setShadows(on && h.root.position.distanceTo(m) < 30);
      return on;
    };
    if (active(this.boy, s < 85)) {
      const h = this.boy,
        p = stand(h, t);
      const shift = pulse(s, 1, 6, 8, 16),
        pick = pulse(s, 9, 14, 18, 26);
      HQ.squat(p, 0.86 - 0.17 * pick, 0.44, 1);
      p.twist = 0.13 * shift - 0.18 * pick;
      p.headP += 0.63 - 0.2 * pick;
      p.lookY = -0.38;
      p.gripL = 0.65;
      p.gripR = 0.54;
      h.apply(dt);
      touch(h, 1, -76, 4.1, -63.05);
      touch(h, -1, -82 + 2.45 * shift, 4.44 + pick * 2.2, -63.9 + shift * 1.82);
    }
    if (active(this.baker, s < 145)) {
      const h = this.baker,
        p = stand(h, t),
        pin = set.pin.position;
      const listen = pulse(s, S.bite + 2, S.bite + 11, S.bite + 19, S.bite + 34);
      const press = clamp((pin.z + 47.5) / 5);
      p.lean = 0.065 + 0.12 * press;
      p.bend = 0.2 + 0.23 * press - 0.1 * listen;
      p.headP = 0.38 - 0.16 * press;
      p.lookY = -0.37;
      p.y -= 0.35 * press;
      p.lLk += 0.17 * press;
      p.lRk += 0.1 * press;
      p.headR += 0.04 * noise1(t * 1.3);
      p.gripL = p.gripR = 0.89;
      glance(h, m, listen * 0.74);
      h.apply(dt);
      for (const side of [1, -1]) touch(h, side, pin.x + 3.65 * side, pin.y + 0.35, pin.z);
    }
    if (active(this.chef, s > S.crate - 6 && s < S.turn + 32)) this.headCook(dt);
    if (active(this.runner, s > S.edge - 10 && s < S.cart + 51)) {
      const h = this.runner,
        p = this.push.move(h, s, t, 0, 0.05);
      const brake = between(s, S.cart - 20, S.cart - 7);
      const clear = between(s, S.cart - 8, S.cart + 5);
      p.bend = 0.31 - 0.22 * brake + 0.08 * clear;
      p.lean += 0.14 - 0.25 * brake + 0.12 * clear;
      p.headP = 0.1;
      p.eye += 0.49 * brake;
      p.brow -= 0.36 * brake;
      p.mouth = 0.4 * brake;
      p.aLp = p.aRp = 0.48;
      p.aLe = 1.1;
      p.aRe = 1.53;
      p.gripL = p.gripR = 0.81 * (1 - clear);
      glance(h, m, pulse(s, S.cart - 24, S.cart - 11, S.cart + 4, S.cart + 13));
      this.push.apply(h, dt);
      for (const side of [-1, 1]) {
        hand
          .set(-4.85, 12.75, -side * 1.68)
          .applyQuaternion(set.cart.quaternion)
          .add(set.cart.position);
        const release = between(s, S.cart - 8 + side * 1.8, S.cart + 3 + side * 1.8);
        touch(h, side, hand.x, hand.y, hand.z, 1 - release);
      }
    }
    if (active(this.busboy, s > S.plates && s < S.cart)) {
      const h = this.busboy,
        p = this.unload.move(h, s, t);
      const recoil = pulse(s, S.lid - 23, S.lid - 15, S.lid - 14, S.lid + 1);
      glance(h, m, pulse(s, S.lid - 36, S.lid - 22, S.lid - 14, S.lid + 1));
      HQ.startle(p, recoil, recoil * (1 - recoil), -1, 0, 0.58);
      this.unload.apply(h, dt);
    }
    if (active(this.server, s > S.pot - 7 && s < S.doors + 7)) {
      const h = this.server,
        p = this.enter.move(h, s, t);
      const d = s - S.doors;
      glance(h, m, pulse(d, -35, -26, -20, -9) * 0.62);
      this.enter.apply(h, dt);
      set.doors.forEach((door, i) => {
        const side = i ? -1 : 1;
        const k = pulse(d - i * 1.5, -56, -47, -42, -34);
        hand
          .set(side * 4.9, 14, 0.56)
          .applyQuaternion(door.quaternion)
          .add(door.position);
        touch(h, side, hand.x, hand.y, hand.z, k);
      });
    }
    if (active(this.waiter, s > S.turn - 7 && s < S.waiter + 80)) {
      const h = this.waiter,
        p = this.serve.move(h, s, t, 0, 0.1);
      const d = s - S.waiter;
      const see = pulse(d, -28, -21, -7, 6),
        jolt = pulse(d, -22, -16, -14, -6);
      p.bend = 0.09 - 0.1 * jolt;
      p.lean -= 0.11 * jolt;
      p.eye += 0.49 * see;
      p.brow -= 0.65 * see;
      p.mouth += 0.73 * pulse(d, -24, -18, -12, -4);
      p.headP = 0.14;
      p.headR += 0.08 * jolt;
      p.gripR = p.gripL = 0;
      p.aLp = 0.52 + 0.32 * jolt;
      p.aLe = 1.18;
      p.aLa = 0.3 + 0.36 * jolt;
      glance(h, m, see * 0.88);
      // His eyes follow the slipping pile before his hand lets go.
      p.lookY -= 0.5 * pulse(d, -18, -14, -8, -3);
      this.serve.apply(h, dt);
      const dish = set.dish.position,
        plates = set.plates;
      touch(h, -1, dish.x, dish.y - 0.55, dish.z, 1, true);
      touch(h, 1, plates.x, plates.y - 0.56, plates.z, 1 - between(d, -14, -5), true);
    }
    if (active(this.helper, s > S.waiter - 15)) {
      const h = this.helper,
        p = this.lift.move(h, s, t);
      const d = s - S.pot,
        alarm = pulse(d, -28, -20, -15, 3);
      p.bend = 0.26 - 0.14 * alarm;
      p.headP = 0.31;
      p.lookY = -0.21;
      HP.flinch(p, t, 0.53 * alarm, 0, 1.7);
      glance(h, m, alarm * 0.84);
      p.gripL = p.gripR = 0.7 * (1 - alarm);
      this.lift.apply(h, dt);
      for (const side of [1, -1]) {
        hand
          .set(-side * 2.13, 1.76, 0)
          .applyQuaternion(set.pot.quaternion)
          .add(set.pot.position);
        touch(h, side, hand.x, hand.y, hand.z, 1 - between(d, -21 + side, -15 + side));
      }
    }
  }

  headCook(dt) {
    const { g, chef: h } = this,
      { s, t, set } = g,
      m = g.mouse.root.position;
    const d = s - S.bite;
    const u = d < 0 ? -1 : d === 0 ? g.biteTime : 0.98 + d / 11;
    const pursuit = between(s, S.plates - 8, S.edge + 6);
    const p = this.chase.move(h, s, t, pursuit);
    const glanceAt = pulse(u, 0.01, 0.17, 0.23, 0.38);
    const snap = between(u, 0.31, 0.61),
      guard = between(u, 0.68, 1.12);
    const cry = pulse(u, 0.58, 0.74, 0.98, 1.45);
    const press = pulse(d, -0.01, 2.3, 4.2, 13) * guard;
    const work = 1 - snap;
    // Follow the original chef's business at the stove. The free hand calls
    // the order while his right hand stirs. The eyes register the theft first.
    const order = pulse(s, 53, 58, 65, 72);
    const intent = glanceAt * 0.78 + snap;
    p.bend += work * (0.13 + 0.027 * Math.cos(t * 4.2));
    p.headP += work * 0.24;
    p.lookY -= 0.33 * work;
    p.aLp += work * (0.26 + 0.71 * order);
    p.aLe += work * (0.46 + 0.6 * order);
    p.aLa += work * 0.18;
    p.aRp += work * 0.44;
    p.aRe += work * 0.52;
    HP.shout(p, t, 0.57 * order);
    const jolt = snap * Math.exp(-Math.max(0, u - 0.5) * 6);
    // One continuous lift. The startled pose already contains a guard.
    HP.flinch(p, u, snap * (1 - pursuit), jolt, 2.2);

    // His left forearm stays at his chest so he can see past the open hand.
    const defend = snap * (1 - pursuit);
    p.aLp -= 0.39 * defend;
    p.aLe -= 0.31 * defend;
    p.aRp -= 0.17 * defend;
    p.aRe -= 0.22 * defend;
    // Keep his wrists below his sightline on the run.
    for (const arm of ['aR', 'aL']) {
      p[arm + 'p'] *= 1 - 0.34 * pursuit;
      p[arm + 'e'] -= 0.27 * pursuit;
    }
    p.headP += 0.19 * defend;
    HP.reachDown(p, press, 0.7);
    p.gripR = 0.88 * (1 - between(u, 0.31, 0.49)) + 0.65 * pursuit;
    p.gripL = 0.16 + 0.49 * pursuit;
    p.mouth = Math.max(
      p.mouth,
      0.84 * cry,
      0.31 * snap,
      0.55 * pulse(s, S.cart + 23, S.cart + 27, S.cart + 31, S.cart + 37),
    );
    p.eye = Math.max(p.eye, 1 + 0.45 * snap + 0.14 * cry);
    p.brow += 0.68 * guard - 0.23 * cry - 0.21 * pursuit;
    p.headR += 0.06 * glanceAt + 0.035 * noise1(t * 2) * snap;
    const pathLook = pulse(s, S.lid - 11, S.lid + 5, S.cart - 1, S.cart + 26);
    glance(h, m, intent * (1 - 0.77 * pathLook) * (0.89 - 0.39 * pursuit));
    this.chase.apply(h, dt);
    // He lets the ladle fall against the rim instead of dragging it along.
    const ladle = set.ladle.position;
    touch(h, -1, ladle.x, ladle.y, ladle.z, 1 - between(u, 0.33, 0.65));
    // A short reach over the board clips the left rim of the tomato bowl.
    const contact = pulse(u, 0.74, 1.1, 1.28, 1.91);
    if (contact) {
      hand.set(-2.3, 1.86, 0.6).applyQuaternion(set.bowl.quaternion).add(set.bowl.position);
      touch(h, -1, hand.x, hand.y + 0.24, hand.z, contact);
    }
  }
}
