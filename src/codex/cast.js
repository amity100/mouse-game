import * as T from 'three';
import { makeCast } from '../world/cast.js';
import { HP, HQ } from '../world/human.js';
import { buildCrowd } from '../world/crowd.js';
import { lookAt } from '../game/actors.js';
import { smooth, lerp } from '../engine/util.js';
import { S, point, between, pulse } from './route.js';

const PI = Math.PI;
const hand = new T.Vector3();
function reach(h, side, x, y, z, strength = 1) {
  if (strength < 0.005) {
    h.ikOff(side);
    return;
  }
  const from = h.handPos(side);
  h.reach(side, from.lerp(hand.set(x, y, z), strength));
}
function working(h, t) {
  const p = h.pose;
  HP.stand(p, t);
  p.bend = 0.24 + 0.038 * Math.sin(t * 2.3);
  p.headP = 0.41 + 0.05 * Math.cos(t * 1.72);
  p.headY = 0.15 * Math.sin(t * 1.3);
  p.twist += 0.055 * Math.sin(t * 2.1);
  p.aLp = 0.8;
  p.aRp = 0.9;
  p.aLe = 1.12;
  p.aRe = 1.21;
  return p;
}
export class Company {
  constructor(g) {
    this.g = g;
    this.crowd = buildCrowd(g);
    // The room stays oblivious until the head cook reacts. Others notice in different directions.
    this.crowd.workers.forEach((w) => {
      w.alarm = 0;
      w.lines = null;
    });
    const porter = this.crowd.workers[5];
    porter.h.root.position.set(-63.6, 0, -9);
    porter.h.root.rotation.y = porter.home = -PI / 2;
    porter.short = true;
    const cast = makeCast(g.app.models, g.people);
    const at = (type, x, z, yaw) => {
      const h = cast[type]();
      g.scene.add(h.root);
      h.root.position.set(x, 0, z);
      h.root.rotation.y = yaw;
      return h;
    };
    this.baker = at('cookD', -31, -55, 0);
    this.chef = at('chef', -4, -29, PI);
    this.runner = at('waiterA', -8, -31, PI / 2);
    this.waiter = at('waiterR', -29, 10, PI);
    this.helper = at('cookF', 11, 1, PI);
    this.busboy = at('handA', 29, -31, 1.57);
    this.server = at('waiterS', 62, 34, PI);
    this.boy = at('handC', -80, -68, 0);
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
        p = working(h, t);
      const dip = 0.5 + 0.5 * Math.sin(t * 2.5);
      p.y -= dip * 3;
      p.lLk += 0.8 * dip;
      p.lRk += 0.65 * dip;
      p.bend += 0.56 * dip;
      h.apply(dt);
      reach(h, 1, -78, 6.1 - 2 * dip, -63);
      reach(h, -1, -82, 6.1 - 2 * dip, -63);
    }
    if (active(this.baker, s < 145)) {
      const h = this.baker,
        p = working(h, t),
        a = between(s, S.bite + 2, S.bite + 13);
      const pin = set.pin.position;
      p.bend += 0.38 + 0.08 * (pin.z + 46);
      p.lean = 0.14;
      p.gripL = p.gripR = 1;
      lookAt(h, m, a);
      h.apply(dt);
      for (const side of [1, -1]) reach(h, side, pin.x + side * 2.97, pin.y + 0.5, pin.z);
    }
    this.headCook(dt);
    if (active(this.runner, s > S.edge - 10 && s < S.cart + 51)) {
      const h = this.runner,
        p = h.pose,
        v = set.cart.position;
      const brake = between(s, S.cart - 18, S.cart - 3);
      const clear = between(s, S.cart - 7, S.cart + 7);
      h.root.position.set(v.x - 6.9 + 2 * clear, 0, v.z - 2 - 4.6 * clear);
      h.root.rotation.y = PI * 0.45 - 0.65 * clear;
      HP.stand(p, t);
      HP.walk(p, v.x * 0.47, 0.8 * (1 - brake), 0.1);
      p.bend = 0.34 + 0.32 * brake - 0.39 * clear;
      p.gripL = p.gripR = 1 - clear;
      lookAt(h, m, brake);
      h.apply(dt);
      reach(h, 1, v.x - 4.3, 9, v.z - 1.8, 1 - clear);
      reach(h, -1, v.x - 4.3, 9, v.z + 1.8, 1 - clear);
    }
    if (active(this.busboy, s > S.plates && s < S.cart)) {
      const h = this.busboy,
        p = h.pose;
      const step = between(s, S.lid - 40, S.lid - 20),
        pull = between(s, S.lid - 20, S.lid - 7);
      h.root.position.set(23 + 7.8 * step - 3.2 * pull, 0, -31.1 - 1 * pull);
      h.root.rotation.y = 1.57 - 0.9 * step;
      HP.stand(p, t);
      HP.walk(p, step * 4.4 + pull * 2.5, 0.69 * (1 - pull));
      p.lRp += 0.41 * step * (1 - pull);
      p.bend += 0.18 - 0.34 * pull;
      lookAt(h, m, step);
      HQ.startle(p, pull, 4 * pull * (1 - pull), 1, 1, 0.61);
      h.apply(dt);
    }
    if (active(this.server, s > S.pot - 7 && s < S.doors + 7)) {
      const h = this.server,
        p = h.pose,
        d = s - S.doors;
      const enter = between(d, -65, -25),
        turn = between(d, -39, -6);
      h.root.position.set(62 + 14 * turn, 0, 36 - 24 * enter);
      h.root.rotation.y = PI - 1.57 * between(d, -38, -24);
      HP.stand(p, t);
      HP.walk(p, enter * 10 + turn * 6, 0.83 * (1 - turn * turn), 0.6);
      p.aRp += 0.83 * pulse(d, -54, -46, -43, -34);
      lookAt(h, m, pulse(d, -35, -25, -13, -6));
      h.apply(dt);
    }
    if (active(this.waiter, s > S.turn - 7 && s < S.waiter + 80)) {
      const h = this.waiter,
        p = h.pose;
      const arrive = between(s, S.waiter - 48, S.waiter - 16),
        alarm = between(s, S.waiter - 24, S.waiter - 8);
      h.root.position.set(-23 - 5 * arrive, 0, 10.7 - 0.75 * arrive + 1.6 * alarm);
      h.root.rotation.y = -PI * 0.53 - 0.46 * alarm;
      HP.stand(p, t);
      HP.walk(p, arrive * 3.4, 0.58 * (1 - alarm), 0.21);
      const f = set.dish.position;
      p.bend = 0.11 - 0.28 * alarm;
      p.aRa = 0.26 + alarm;
      p.aRp = 0.5 + alarm;
      lookAt(h, m, alarm);
      HQ.startle(p, alarm, alarm * (1 - alarm) * 4, -1, 1, 0.53);
      h.apply(dt);
      reach(h, -1, f.x, f.y - 0.52, f.z);
      reach(h, 1, f.x, 14.45, 11.6, 1 - between(s, S.waiter - 16, S.waiter - 8));
    }
    if (active(this.helper, s > S.waiter - 15)) {
      const h = this.helper,
        p = working(h, t),
        a = between(s, S.pot - 28, S.pot - 15);
      h.root.position.z = 0.4 - 1.1 * a;
      h.root.position.x = 11 + 5 * a;
      p.bend += 0.15 - 0.38 * a;
      p.aLa += 0.82 * a;
      lookAt(h, m, a);
      h.apply(dt);
      reach(h, -1, 10, 14, -3 + 2 * a, 1 - between(s, S.pot - 19, S.pot - 12));
    }
  }
  headCook(dt) {
    const h = this.chef,
      r = h.root,
      { g } = this,
      { s, t } = g,
      m = g.mouse.root.position;
    r.visible = s > S.crate - 6 && s < S.turn + 32;
    if (!r.visible) return;
    // A few beats of recognition: eyes move first, the hand hesitates, the body follows.
    const time = g.s < S.bite ? -1 : g.s === S.bite ? g.biteTime : 0.98 + (s - S.bite) / 15;
    const notice = smooth((time - 0.18) / 0.42),
      flinch = smooth((time - 0.45) / 0.3) * (1 - smooth((time - 0.78) / 0.46));
    const swat = smooth((time - 0.75) / 0.46) * (1 - smooth((time - 1.22) / 0.64));
    const p = working(h, t);
    if (s < S.edge + 3) {
      const step = between(s, S.bite + 8, S.bite + 38);
      r.position.set(-4 + 7.4 * step, 0, -29 + 2.1 * step);
      r.rotation.y = PI - 0.62 * step;
      p.bend += 0.15 - 0.37 * flinch + 0.12 * swat;
      p.headP -= 0.31 * notice + 0.21 * swat;
      p.lean -= 0.18 * flinch;
      p.eye += 0.42 * notice;
      p.brow -= 0.7 * flinch;
      p.mouth += 0.69 * notice * (0.7 + 0.26 * Math.sin(t * 14));
      p.y -= 1.2 * swat;
      p.aRa += flinch * 0.83;
      p.headR += 0.1 * flinch;
      lookAt(h, m, notice);
      h.apply(dt);
      reach(h, 1, -6.1 + Math.sin(t * 4) * 0.52, 15.2 + 0.32 * Math.cos(t * 3), -38.5, 1 - notice);
      reach(h, -1, -2.2 + 3.1 * swat, 15.3 + 2 * flinch, -38.2 - 3.1 * swat, 1 - between(s, S.bite + 5, S.bite + 13));
    } else {
      h.ikOff(1);
      h.ikOff(-1);
      // Halfway down the return aisle the cart cuts him off. He has to round it.
      const k = between(s, S.land, S.lid + 5),
        step = between(s, S.lid + 3, S.cart + 12);
      const f = point(s - 21);
      const join = between(s, S.cart + 6, S.cart + 26);
      r.position.set(lerp(3.4 + 9 * k - 26 * step, f.x, join), 0, lerp(-27 + 8.8 * k + 0.4 * step, f.z, join));
      r.rotation.y = lerp(PI * 0.63, -PI * 0.5, step);
      HP.run(p, s * 0.38, 0.52 + 0.34 * step);
      p.bend += 0.05;
      lookAt(h, m, 0.72);
      h.apply(dt);
    }
    h.setLod(r.position.distanceTo(m) > 42);
    h.setShadows(true);
  }
}
