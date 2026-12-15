import * as T from 'three';
import { HP, HQ, hMix, hPose } from '../world/human.js';
import { lerp } from '../engine/util.js';
import { between, pulse, S } from './route.js';
import { stand, touch, Steps } from './motion.js';

// Interrupt a task where the worker actually was in their cycle, including
// both hand contacts. This keeps the transition independent of title-screen time.
export function directBrigade(workers, glance) {
  const [prep, pastry, sauce, fry, dishes, porter, , expo] = workers;
  mopCorner(porter, glance);
  // The dishwasher backs away from the sink, turning with the plate.
  const turn = new Steps(
    [
      [72, 74.2, -24, Math.PI / 2],
      [90, 71.9, -23.7, 0.68],
      [109, 70.9, -24.6, -0.71],
      [131, 70.8, -24.7, -1.92],
      [155, 71.4, -24.5, -2.36],
      [179, 73.6, -24.4, -1.69],
    ],
    3.55,
  );
  const localGrip = new T.Vector3();
  for (const [w, cue, side, style] of [
    [prep, 60, 1, 1],
    [sauce, 63.8, -1, 2],
    [pastry, 66.3, -1, 0],
    [fry, 68.1, 1, 1],
    [dishes, 73, -1, 0],
    [expo, 80, -1, 1],
  ]) {
    const work = w.update,
      h = w.h,
      before = hPose();
    const left = new T.Vector3(),
      right = new T.Vector3();
    const bag = w === pastry ? h.root.children.at(-1) : null;
    const start = new T.Vector3();
    let stopped = false;
    w.update = (dt, g) => {
      const { s, t, mouse } = g;
      const d = s - cue;
      if (d < 0 || !stopped) {
        if (w === dishes) {
          h.root.position.set(74.2, 0, -24);
          h.root.rotation.y = w.home;
        }
        w.alarm = 0;
        work(dt, g);
        stopped = d >= 0;
        if (!stopped) return;
        Object.assign(before, h.pose);
        h.handPos(1, left);
        h.handPos(-1, right);
        if (w === dishes) h.root.worldToLocal(left);
        if (bag) start.copy(bag.position);
      }
      const p = w === dishes ? turn.move(h, s, t) : stand(h, t);
      const recoil = pulse(d, 0, 2.15, 4.25, 10.5);
      const shout = pulse(d, 1, 5, 9, 16);
      const notice = between(d, 0, 2.6);
      const look = 1 - 0.65 * between(s, S.edge + 15, S.cart);
      const back = w === sauce || w === fry;
      HP.guard(p, t, 0.65, w.ph);
      HQ.startle(p, recoil, pulse(d, 0, 2, 2.2, 4), side, style);
      HP.shout(p, t, shout);
      p.eye += 0.32 * notice;
      p.brow -= 0.84 * shout;
      p.mouth = Math.max(p.mouth, 0.18 + 0.13 * Math.sin(t * 6 + w.ph));
      if (back) {
        // Those at the stoves turn over one shoulder toward the commotion.
        p.turn += 0.45 * side;
        p.twist += 0.38 * side;
        p.headY += 0.97 * side;
        p.headP += 0.27;
        p.lookX += side * 0.75;
      } else glance(h, mouse.root.position, look);
      const reach = pulse(s, S.spill + 4, S.spill + 9.4, S.spill + 11.5, S.plates - 2.1);
      if (w === pastry) {
        const fall = between(d, 1, 9);
        bag.position.copy(start);
        bag.position.y = lerp(start.y, 15.1, fall);
        bag.rotation.z = lerp(0.12 - start.x * 0.019, start.x > 0 ? 1.54 : -1.54, fall);
        p.lean += 0.26 * reach;
        p.bend += 0.45 * reach;
        p.aRe += 0.63 * pulse(s, 115, 121, 137, 142) + 0.16 * pulse(s, 73, 76, 80, 85);
        p.aLp += 0.85 * reach;
        p.aLa += 0.42 * reach;
        p.mouth += 0.47 * reach;
      }
      if (w === prep) {
        const warn = pulse(s, 67, 75, 90, 98) + pulse(s, 101, 108, 115, 133);
        p.aLp += 0.92 * warn;
        p.aLe = lerp(p.aLe, 0.2, warn);
        p.aLa += 0.31 * warn;
        p.gripR = 1;
        p.mouth += 0.49 * warn;
      }
      hMix(p, before, p, notice);
      if (w === dishes) {
        const fear = pulse(s, 137, 149, 158, 177);
        HQ.startle(p, fear, pulse(s, 144, 150, 151, 156), -1, 1);
        HP.shout(p, t, 0.82 * fear);
        p.aRp += 0.64 * fear;
        turn.apply(h, dt);
      } else h.apply(dt);
      const letGo = 1 - between(d, 0.2, 4.25);
      const hold = w === dishes ? h.root.localToWorld(localGrip.copy(left)) : left;
      touch(h, 1, hold.x, hold.y, hold.z, w === expo || w === dishes ? 1 : letGo);
      if (w === prep) {
        // Pull back as the chef winds up. The camera passes under the
        // open hand before the cook points down the counter again.
        const flinch = pulse(s, S.bite - 1, S.bite + 5, S.bite + 12, S.bite + 18);
        touch(h, 1, -6.9, 20.8, -50.85, flinch, 'in');
      }
      if (w === prep || w === fry) {
        touch(h, -1, right.x, w === prep ? lerp(right.y, 15.21, notice) : right.y, right.z);
      } else touch(h, -1, right.x, right.y, right.z, letGo);
      if (w === pastry) touch(h, -1, 22.7 + 3.9 * between(s, 121, 133), 13.73 + 3.2 * (1 - reach), -44.48, reach);
    };
  }
}

// The porter hears the approaching chase and jerks his mop off the tiles.
// The wet head catches the flour sack on its way up. Both hands follow the shaft.
function mopCorner(w, glance) {
  const { h, prop: mop, update: work } = w;
  const origin = new T.Vector3(),
    startQ = new T.Quaternion(),
    before = hPose();
  const axis = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    target = new T.Vector3();
  let lifted = false;
  w.update = (dt, g) => {
    const d = g.s - S.sack;
    if (d < -31 || !lifted) {
      if (d < -31) lifted = false;
      if (d > -47) w.alarm = 0;
      work(dt, g);
      if (d < -31) return;
      lifted = true;
      Object.assign(before, h.pose);
      origin.copy(mop.position);
      startQ.copy(mop.quaternion);
    }
    const notice = between(d, -31, -22),
      pull = between(d, -20.8, -16.7),
      recoil = between(d, -16, -10.7),
      check = between(d, 1, 15);
    const p = stand(h, g.t);
    p.bend += 0.24 - 0.33 * recoil + 0.29 * check;
    p.lean += 0.14 * pull - 0.26 * recoil;
    p.headP += 0.23;
    p.eye += 0.56 * pull - 0.21 * check;
    p.brow -= 0.67 * pull;
    p.mouth += 0.83 * pulse(d, -19, -12, -7, 2);
    p.gripL = p.gripR = 0.94;
    glance(h, g.mouse.root.position, 0.9);
    hMix(p, before, p, notice);
    h.apply(dt);
    target.set(
      -67.5 - 0.93 * pull + 1.22 * recoil,
      0.11 + 3.01 * pull + 2.1 * recoil - 1.3 * check,
      -12.6 + 3.6 * pull + 1.4 * recoil,
    );
    mop.position.lerpVectors(origin, target, notice);
    axis.set(2.28 - 1.5 * recoil, 16, -0.68 - 1.1 * recoil).normalize();
    mop.quaternion.setFromUnitVectors(up, axis).slerp(startQ, 1 - notice);
    for (const side of [-1, 1]) {
      const height = (side === 1 ? 11.61 : 15.95) - 3.65 * recoil;
      target.set(0, height, 0).applyQuaternion(mop.quaternion).add(mop.position);
      touch(h, side, target.x, target.y, target.z, 1, 'in');
    }
  };
}
