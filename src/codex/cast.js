import * as T from 'three';
import { makeCast } from '../world/cast.js';
import { HP, HQ } from '../world/human.js';
import { buildCrowd } from '../world/crowd.js';
import { lookAt } from '../game/actors.js';
import { lerp, noise1, clamp } from '../engine/util.js';
import { S, between, pulse } from './route.js';
import { directBrigade } from './panic.js';
import { castModels, fingers } from './hands.js';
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
    const models = castModels(g.app.models);
    this.crowd = buildCrowd({ app: { models }, people: g.people, scene: g.scene });
    this.crowd.workers.forEach((w) => {
      w.alarm = 0;
      w.lines = null;
    });
    const porter = this.crowd.workers[5];
    porter.h.root.position.set(-63.6, 0, -9);
    porter.h.root.rotation.y = porter.home = -PI / 2;
    porter.short = true;
    directBrigade(this.crowd.workers, glance);
    // Some background actors skip a frame. Apply wrist roll only once
    // per fresh arm pose, including during a paused camera redraw.
    for (const w of this.crowd.workers) {
      const update = w.update;
      w.update = (dt, scene) => {
        for (const arm of w.h.j.arms) arm.roll = null;
        update(dt, scene);
        fingers(w.h, scene.t);
      };
    }
    this.leads = [];
    const cast = makeCast(models, g.people);
    const at = (type, x = 0, z = 0, yaw = 0) => {
      const h = cast[type]();
      this.leads.push(h);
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
    this.catcher = at('cookE', -58.1, -16.8, 2.81);
    this.boy = at('handC', -80, -68.45);
    // Each row is a cue along the scene, a position on the tiles and a heading.
    // The cook backs off, follows along the counter, then circles the cart.
    this.chase = new Steps(
      [
        [S.bite, -5.25, -29.85, PI],
        [S.bite + 7, -4.8, -30, 2.95],
        [S.bite + 14, -1.6, -29.55, 2.72],
        [S.spill + 6, 9.2, -29.62, 2.68],
        [S.plates - 6, 19.7, -29.5, 2.44],
        [S.plates + 4, 25, -26.65, 1.84],
        [S.edge, 39, -24.9, 1.99],
        [S.land - 3, 46, -21.6, 1.41],
        [S.land + 6, 45.5, -19.6, 0.18],
        [S.lid - 5, 36.1, -19.6, -1.13],
        [S.lid + 8, 24, -20.1, -1.52],
        [S.cart - 12, 10.7, -20.3, -1.61],
        [S.cart, 2.4, -20.4, -1.6],
        [S.cart + 14, -4.5, -20.6, -1.66],
        [S.cart + 25, -11, -22.1, -1.89],
        [S.cart + 47, -28, -24.7, -1.54],
        [S.turn, -43, -25.3, -1.56],
        [S.turn + 23, -61, -23.5, -0.79],
        [S.turn + 40, -72, -12, 0],
        [S.waiter - 3, -67, 4, 1.03],
        [S.waiter + 13, -51, 5, 1.55],
        [S.pot - 20, -41, 3.9, 1.67],
        [S.pot, -20, 3.8, 1.49],
        [S.pot + 18, 0.3, 5.9, 1.47],
        [S.doors - 25, 20.5, 6.3, 1.68],
        [S.doors - 7, 41, 5.2, 1.54],
        [S.end - 7, 56, 7, 1.1],
        [S.end, 60.6, 13.5, 0.23],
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
        [S.plates - 34, 26.7, -28.45, 3.64],
        [S.plates - 11, 30.3, -29.6, 3.11],
        [S.plates + 3, 30.8, -30.8, 2.95],
        [S.plates + 15, 28.3, -25.55, 2.42],
        [S.lid - 29, 26.5, -26.85, 1.54],
        [S.lid - 20, 30.45, -27.65, 1.44],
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
        [S.pot + 13, 16.5, -0.42, 4.99],
        [S.pot + 27, 20.3, -0.52, 6.6],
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
      // The people farther out first hear the cry, then react again at close range.
      const cue = 61 + i * 1.36;
      w.alarm = s < cue ? 0 : s < cue + 19 ? 260 : i === 5 ? 22 : 47;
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
      const pull = between(s, 10.3, 14.35);
      const recoil = pulse(s, 10.8, 13.5, 15, 21);
      HQ.squat(p, 0.86 - 0.17 * pick - 0.52 * pull, 0.44 - 0.31 * pull, 1);
      p.twist = 0.13 * shift - 0.18 * pick;
      p.headP += 0.63 - 0.2 * pick;
      p.lookY = -0.38;
      p.gripL = 0.65;
      p.gripR = 0.54;
      HP.guard(p, t, pull, 4);
      HQ.startle(p, recoil, recoil * (1 - recoil), 1, 1);
      p.mouth = 0.67 * recoil;
      glance(h, m, pull);
      h.apply(dt);
      touch(h, 1, -76, 4.1, -63.05, 1 - pull);
      touch(h, -1, -82 + 2.45 * shift, 4.44 + pick * 2.2, -63.9 + shift * 1.82, 1 - between(s, 12.2, 16.45));
    }

    if (active(this.baker, s < 145)) this.atDough(dt);
    if (active(this.chef, s > S.crate - 6)) this.headCook(dt);
    if (active(this.catcher, set.cover.visible)) this.trap(dt);
    if (active(this.runner, s > S.edge - 10 && s < S.cart + 51)) {
      const h = this.runner,
        p = this.push.move(h, s, t, 0, 0.05);
      const brake = between(s, S.cart - 17, S.cart - 10);
      const commotion = pulse(s, S.cart - 59, S.cart - 48, S.cart - 41, S.cart - 26);
      const clear = between(s, S.cart - 6, S.cart - 1);
      p.bend = 0.31 - 0.22 * brake + 0.08 * clear;
      p.lean += 0.14 - 0.25 * brake + 0.12 * clear;
      p.headP = 0.1;
      p.eye += 0.49 * brake;
      p.brow -= 0.36 * brake;
      p.mouth = 0.4 * brake;
      p.headY += 0.6 * commotion;
      p.lookX += 0.62 * commotion;
      p.eye += 0.27 * commotion;
      p.brow -= 0.59 * commotion;
      p.mouth += 0.48 * commotion;
      p.lean -= 0.17 * commotion;
      p.aLp = p.aRp = 0.48;
      p.aLe = 1.1;
      p.aRe = 1.53;
      p.gripL = p.gripR = 0.81 * (1 - clear);
      glance(h, m, pulse(s, S.cart - 24, S.cart - 11, S.cart + 4, S.cart + 13));
      const stumble = pulse(s, S.cart - 6, S.cart - 0.6, S.cart + 2, S.cart + 13);
      HQ.startle(p, stumble, 0.37 * stumble, 1, 1);
      p.mouth += 0.45 * stumble;
      this.push.apply(h, dt);
      for (const side of [-1, 1]) {
        hand
          .set(-4.85, 12.75, -side * 1.68)
          .applyQuaternion(set.cart.quaternion)
          .add(set.cart.position);
        const release = between(s, S.cart - 8 + side * 1.25, S.cart - 0.7 + side * 1.25);
        touch(h, side, hand.x, hand.y, hand.z, 1 - release, 'bar');
      }
    }
    if (active(this.busboy, s > S.plates - 34 && s < S.cart)) {
      const h = this.busboy,
        p = this.unload.move(h, s, t);
      const d = s - S.plates;
      const reach = pulse(d, -9.45, -4, -2, 4.2);
      const recover = pulse(d, -2.8, 1.8, 4, 13);
      const load = pulse(d, -18, -13, -11, -6);
      // He pulls his elbow back first, then lunges over the counter.
      const brace = 1 - between(d, 16, 24);
      p.aRp += 0.72 * brace + 0.35 * load;
      p.aRa += 0.46 * load;
      p.aRe += 0.98 * brace + 0.14 * load;
      p.aLe += 0.88 * brace;
      p.aLp += 0.46 * brace;
      p.twist += 0.2 * load - 0.11 * reach;
      glance(h, m, pulse(d, -33, -25, 6, 20));
      p.bend += 0.52 * reach;
      p.lean += 0.19 * reach;
      p.mouth += 0.72 * pulse(d, -17, -12, -5, 3);
      p.eye += 0.35 * reach;
      p.aLp += 1.26 * reach;
      p.aLa += 0.62 * reach;
      HQ.startle(p, recover, 0.28 * recover, 1, 1);
      const recoil = pulse(s, S.lid - 22, S.lid - 18, S.lid - 16, S.lid - 7);
      glance(h, m, pulse(s, S.lid - 36, S.lid - 22, S.lid - 14, S.lid + 1));
      HQ.startle(p, recoil, recoil * (1 - recoil), -1, 0, 0.58);
      this.unload.apply(h, dt);
      // Plant one hand at the edge before sweeping past the stack with the other.
      const plant = pulse(d, -13, -7, -1, 6);
      touch(h, 1, 26.35, 13.78 + 2.8 * (1 - plant), -36.25, plant, 'brace');
      touch(h, -1, 29.4 + 1.75 * between(d, -6, 1), 13.55 + 4.3 * (1 - reach), -40.85, reach);
    }
    if (active(this.server, s > S.pot - 7 && s < S.doors + 7)) {
      const h = this.server,
        p = this.enter.move(h, s, t);
      const d = s - S.doors;
      const surprise = pulse(d, -37, -32.5, -30, -19);
      glance(h, m, pulse(d, -42, -34, -21, -8));
      HQ.startle(p, surprise, 0.21 * surprise, 1, 1);
      HP.shout(p, t, 0.9 * surprise);
      this.enter.apply(h, dt);
      set.doors.forEach((door, i) => {
        const side = i ? -1 : 1;
        const k = pulse(d - i * 1.5, -56, -47, -42, -34);
        hand
          .set(side * 4.9, 14, 0.56)
          .applyQuaternion(door.quaternion)
          .add(door.position);
        touch(h, side, hand.x, hand.y, hand.z, k, 'push');
      });
    }
    if (active(this.waiter, s > S.turn - 7 && s < S.waiter + 80)) {
      const h = this.waiter,
        p = this.serve.move(h, s, t, 0, 0.1);
      const d = s - S.waiter;
      const see = pulse(d, -27, -23.5, -8, 1),
        jolt = pulse(d, -21, -17.1, -15, -9.6);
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
      const spill = pulse(d, -13, -7.5, -5.8, 3);
      p.headR -= 0.13 * pulse(d, -23, -20, -18, -15);
      p.twist -= 0.1 * jolt - 0.12 * spill;
      p.aLp += 0.93 * spill;
      p.aLe -= 0.4 * spill;
      p.aLa += 0.71 * spill;
      p.tilt += 0.12 * spill;
      p.brow -= 0.59 * spill;
      p.mouth += 0.53 * spill;
      glance(h, m, see * 0.88);
      // His eyes follow the slipping pile before his hand lets go.
      p.lookY -= 0.5 * pulse(d, -18, -14, -8, -3);
      this.serve.apply(h, dt);
      const dish = set.dish.position,
        plates = set.plates;
      touch(h, -1, dish.x, dish.y - 0.55, dish.z, 1, 'up');
      touch(h, 1, plates.x, plates.y - 0.56, plates.z, 1 - between(d, -14, -8.9), 'up');
    }
    if (active(this.helper, s > S.waiter - 15)) {
      const h = this.helper,
        p = this.lift.move(h, s, t);
      const d = s - S.pot,
        alarm = pulse(d, -25, -21, -18, -8);
      p.bend = 0.26 - 0.14 * alarm;
      p.headP = 0.31;
      p.lookY = -0.21;
      HP.flinch(p, t, 0.53 * alarm, 0, 1.7);
      glance(h, m, alarm * 0.84);
      p.gripL = p.gripR = 0.7 * (1 - alarm);
      const save = pulse(d, -15.3, -10.1, -8, 0);
      p.aRp += 0.75 * save;
      p.aRa += 0.63 * save;
      p.mouth += 0.51 * save;
      const miss = pulse(d, -2, 2, 6, 18);
      HQ.startle(p, miss, 0.15 * miss, 1, 1);
      HP.shout(p, t, miss * 0.82);
      this.lift.apply(h, dt);
      for (const side of [1, -1]) {
        hand
          .set(-side * 2.13, 1.76, 0)
          .applyQuaternion(set.pot.quaternion)
          .add(set.pot.position);
        touch(h, side, hand.x, hand.y, hand.z, 1 - between(d, -21 + side, -15 + side), 'in');
      }
    }
    for (const h of this.leads) if (h.root.visible) fingers(h, t);
  }

  atDough(dt) {
    const { s, t, set, mouse } = this.g,
      h = this.baker,
      p = stand(h, t);
    const check = pulse(s, 54, 55.8, 57.2, 59);
    const jump = pulse(s, 57.2, 59.6, 60.35, 64.5);
    const watch = between(s, 54.4, 56.4);
    const flail = pulse(s, 57.2, 60.95, 62.1, 68);
    const strike = pulse(s, 69.4, 73.55, 74.4, 80.2);
    const call = pulse(s, 79.2, 83, 84.6, 91);
    const grip = 1 - between(s, 74.25, 78);
    const press = clamp((set.pin.position.z + 47.5) / 5) * grip;
    const load = pulse(s, 60, 64.6, 68.9, 72.8);
    const settle = pulse(s, 73.55, 74.55, 74.95, 77.4);
    p.twist += 0.14 * load - 0.15 * strike;
    p.tilt += 0.045 * jump - 0.052 * load + 0.049 * strike;
    p.side += 0.068 * settle;
    p.headY -= 0.16 * pulse(s, 55, 57, 59, 62);
    p.lean = 0.065 + 0.09 * press - 0.19 * jump + 0.086 * strike;
    p.bend = 0.2 + 0.13 * press + 0.19 * check - 0.34 * jump + 0.17 * strike + 0.056 * settle;
    p.headP = 0.38 - 0.16 * press - 0.16 * watch;
    p.lookY = -0.37 + 0.24 * watch;
    p.y -= 0.35 * press + 0.47 * check - 0.57 * jump + 0.56 * strike;
    p.lLk += 0.17 * press + 0.28 * strike;
    p.lRk += 0.1 * press + 0.18 * check;
    p.lRp += 0.67 * jump;
    p.lRk += 0.93 * jump;
    p.headR += 0.04 * noise1(t * 1.3) - 0.14 * jump;
    HP.guard(p, t, watch, 3);
    // Her right arm flies up as the other one sends the pin spinning.
    p.aRp += 0.28 * flail;
    p.aRa += 0.45 * flail;
    p.aRe -= 0.49 * flail;
    p.aRa += 0.55 * strike;
    p.aRe -= 0.74 * strike;
    p.aLp += 0.93 * call;
    p.aLe -= 1.42 * call;
    p.aLa += 0.59 * call;
    p.aLe += 1.27 * pulse(s, 72, 75, 77, 82);
    p.gripL = 0.89 * grip;
    const free = between(s, 56.5, 60.1);
    p.gripR = 0.89 * (1 - free);
    const cry = pulse(s, 58.4, 60.8, 66, 72);
    HP.shout(p, t, cry + 0.72 * call);
    p.mouth = Math.max(p.mouth, 0.23 * watch + 0.56 * jump);
    p.eye += 0.22 * watch - 0.31 * check + 0.55 * jump;
    p.brow -= 0.42 * watch + 0.96 * cry;
    glance(h, mouse.root.position, watch);
    h.apply(dt);
    for (const side of [-1, 1]) {
      hand
        .set(3.65 * side, 0, 0)
        .applyQuaternion(set.pin.quaternion)
        .add(set.pin.position);
      touch(h, side, hand.x, hand.y + 0.35, hand.z, side === 1 ? grip : 1 - free, set.pin.quaternion);
    }
    // The other palm braces her against the pastry board.
    touch(h, -1, -34.55, 13.66, -46.7, pulse(s, 67.3, 71.45, 77, 82.5));
  }

  trap(dt) {
    const { s, t, set, mouse } = this.g,
      h = this.catcher,
      p = stand(h, t);
    const approach = this.g.trapSide ?? 1;
    h.root.position.z = -25.3 + approach * 8.5;
    h.root.rotation.y = approach > 0 ? 2.81 : PI - 2.81;
    const d = s - S.trap;
    const { crouch, lunge, peek } = set;
    p.headR += 0.14 * pulse(d, -13, -10, -7, -4);
    p.tilt -= 0.048 * pulse(d, -9, -6, -4, -1);
    HQ.squat(p, 0.76 * crouch + 0.29 * lunge - 0.12 * peek, 0.16 * crouch + 0.25 * lunge - 0.09 * peek, -1);
    p.y -= 0.66 * lunge;
    p.bend += 0.09 + 0.09 * lunge;
    p.headP += 0.28 - 0.29 * lunge;
    p.eye += 0.34 * crouch + 0.3 * peek;
    p.brow += 0.54 * crouch - 1.2 * peek;
    p.mouth += 0.46 * pulse(d, -20, -14, -9, -1) + 0.76 * peek;
    p.gripL = p.gripR = 0.85;
    glance(h, mouse.root.position, 0.74 - 0.52 * lunge + 0.61 * peek);
    h.apply(dt);
    for (const side of [-1, 1]) {
      hand
        .set(-2.54 * side * approach, 1.21, 0)
        .applyQuaternion(set.cover.quaternion)
        .add(set.cover.position);
      touch(h, side, hand.x, hand.y, hand.z, 1, 'in');
    }
  }

  headCook(dt) {
    const { g, chef: h } = this,
      { s, t, set } = g,
      m = g.mouse.root.position;
    const d = s - S.bite;
    const u = d < 0 ? -1 : d === 0 ? g.biteTime : 0.98 + d / 11;
    const pursuit = between(s, S.plates - 9, S.edge + 7);
    const p = this.chase.move(h, s, t, pursuit);
    const glanceAt = pulse(u, 0.01, 0.13, 0.18, 0.33);
    const snap = between(u, 0.31, 0.49),
      guard = between(u, 0.76, 1.08);
    const cry = pulse(u, 0.55, 0.68, 0.9, 1.29);
    const press = pulse(d, -0.01, 1.65, 3.2, 8.8) * guard;
    // Plant first, load the shoulder as the fruit comes up, then let
    // the fingers follow through rather than freezing at release.
    const gatherFruit = pulse(d, 3.1, 7.4, 7.95, 10.1);
    const throwFruit = pulse(d, 8.1, 10.8, 11.4, 15.8);
    p.turn -= 0.095 * gatherFruit - 0.094 * throwFruit;
    p.twist -= 0.14 * gatherFruit - 0.18 * throwFruit;
    p.lean += 0.14 * throwFruit - 0.065 * gatherFruit;
    p.tilt += 0.061 * gatherFruit - 0.046 * throwFruit;
    p.headY += 0.17 * gatherFruit - 0.15 * throwFruit;
    const hear = between(s, 64, 66.9);
    const search = hear * (1 - snap);
    const work = 1 - hear;
    // Follow the original chef's business at the stove. The free hand calls
    // the order while his right hand stirs. The eyes register the theft first.
    const order = pulse(s, 45, 49, 58, 65);
    const doubt = pulse(s, 85, 91, 94, 97.4);
    const intent = search * (0.87 - 0.58 * doubt) + glanceAt * 0.13 + snap;
    p.bend += work * (0.13 + 0.027 * Math.cos(t * 4.2));
    p.headP += work * 0.24;
    p.lookY -= 0.33 * work;
    p.aLp += work * (0.26 + 0.71 * order);
    p.aLe += work * (0.46 + 0.6 * order);
    p.aLa += work * 0.18;
    p.aRp += work * 0.44;
    p.aRe += work * 0.52;
    HP.shout(p, t, 0.57 * order);
    HP.guard(p, t, search, 1, 0.22);
    const scan = pulse(s, 67, 70, 74.7, 80);
    p.headY += 0.38 * scan;
    p.bend += search * (0.18 + 0.11 * scan) + 0.14 * doubt;
    p.headP += 0.23 * doubt;
    p.lookY -= 0.31 * doubt;
    p.headY -= 0.26 * doubt;
    p.eye += 0.41 * search - 0.58 * doubt;
    p.mouth += 0.31 * search;
    p.brow -= 0.5 * search;
    const jolt = snap * Math.exp(-Math.max(0, u - 0.5) * 6);
    // One continuous lift. The startled pose already contains a guard.
    HP.flinch(p, u, snap * (1 - pursuit), jolt, 2.2);

    // His left forearm stays at his chest so he can see past the open hand.
    const defend = snap * (1 - pursuit);
    const wave = pulse(u, 0.39, 0.61, 0.74, 1.19);
    p.aLp += 1.2 * wave - 0.39 * defend;
    p.aLa += 0.96 * wave;
    p.aLe -= 0.61 * wave;
    p.aLe -= 0.31 * defend;
    p.aRp -= 0.17 * defend;
    p.aRe -= 0.22 * defend;
    // Keep his wrists below his sightline on the run.
    for (const arm of ['aR', 'aL']) {
      p[arm + 'p'] *= 1 - 0.34 * pursuit;
      p[arm + 'e'] -= 0.27 * pursuit;
    }
    const point = pulse(s, 123, 127, 129, 134) + pulse(s, 259, 264, 266, 274) + pulse(s, 415, 421, 424, 431);
    p.aLp = lerp(p.aLp, 1.32, point);
    p.aLe = lerp(p.aLe, 0.24, point);
    p.aLa = lerp(p.aLa, 0.33, point);
    p.headY += 0.19 * pulse(s, 114, 120, 122, 128);
    HP.shout(p, t, point * 0.92);
    p.headP += 0.19 * defend;
    HP.reachDown(p, press, 0.7);
    p.gripR = 0.88 * (1 - between(s, 68, 71)) + 0.65 * pursuit + 0.81 * pulse(d, 2.5, 4.4, 9.6, 10.85);
    p.gripL = (0.16 + 0.49 * pursuit) * (1 - point);
    p.mouth = Math.max(
      p.mouth,
      0.84 * cry,
      0.31 * snap,
      0.55 * pulse(s, S.cart + 23, S.cart + 27, S.cart + 31, S.cart + 37),
    );
    p.eye = Math.max(p.eye, 1 + 0.45 * snap + 0.14 * cry);
    p.brow += 0.68 * guard - 0.23 * cry - 0.21 * pursuit;
    p.headR += 0.06 * glanceAt + 0.035 * noise1(t * 2) * snap;
    const warning = pulse(s, S.doors - 16, S.doors - 11, S.doors - 5, S.doors + 8);
    HP.shout(p, t, 0.87 * warning);
    const pathLook = pulse(s, S.lid - 11, S.lid + 5, S.cart - 1, S.cart + 26);
    glance(h, m, intent * (1 - 0.77 * pathLook) * (0.89 - 0.39 * pursuit));
    const swipe = pulse(s, S.edge + 0.15, S.edge + 5.7, S.edge + 7.25, S.land - 0.7);
    const gather = pulse(s, S.edge - 8, S.edge - 3, S.edge - 0.5, S.edge + 3.3);
    p.twist += 0.15 * gather - 0.17 * swipe;
    p.lean += 0.12 * swipe - 0.09 * gather;
    p.headP -= 0.11 * gather;
    p.aRa += 0.48 * gather;
    p.aRe += 0.46 * gather;
    HP.shout(p, t, 0.87 * swipe);
    p.aRp = lerp(p.aRp, 1.36, swipe);
    p.aRe = lerp(p.aRe, 0.33, swipe);
    const closeHand = pulse(s, S.edge + 5.9, S.edge + 9, S.edge + 11, S.land + 3);
    p.gripR = lerp(p.gripR * (1 - swipe), 0.88, closeHand);
    p.gripL = lerp(p.gripL, 0.09, swipe);
    this.chase.apply(h, dt);
    // Widen the gesture away from his face, then shield his chest.
    const startled = pulse(s, 59.2, 67, 104, 111);
    const shield = pulse(s, 70, 79, 83, 92);
    touch(
      h,
      1,
      h.root.position.x - 5.9 - 2.15 * wave + 0.6 * shield,
      16.45 + 5.62 * wave + 1.25 * shield - 0.88 * press + 0.72 * throwFruit,
      h.root.position.z - 4.65 + wave - 0.74 * shield,
      startled,
      'in',
    );
    // Tuck the pointing arm back as he squeezes past the younger cook.
    touch(h, 1, h.root.position.x + 3.15, 20.3, h.root.position.z - 1.55, pulse(s, 128.7, 135, 144, 150), 'in');
    // He lets the ladle fall against the rim instead of dragging it along.
    const ladle = set.ladle.position;
    touch(h, -1, ladle.x, ladle.y, ladle.z, 1 - between(s, 68, 72.2), 'in');
    // A short reach over the board clips the left rim of the tomato bowl.
    const contact = pulse(u, 0.848, 1.1, 1.43, 1.98);
    if (d >= 10.6) {
      // Keep following the release as the tomato starts its flight.
      const follow = between(d, 10.6, 15.7);
      touch(h, -1, 2.7 + 2.7 * follow, 19.83 - 3.8 * follow, -37.78 - 0.43 * follow, 1 - follow);
    } else if (contact || d >= 5) {
      hand.set(-2.3, 1.86, 0.6).applyQuaternion(set.bowl.quaternion).add(set.bowl.position);
      // His knuckles catch the bowl. He comes away with one tomato.
      const take = between(d, 3, 5);
      hand.y += 0.24;
      hand.lerp(set.fruit[4].position, take);
      hand.y += 0.4 * take;
      touch(h, -1, hand.x, hand.y, hand.z, Math.max(contact, take));
    }
  }
}
