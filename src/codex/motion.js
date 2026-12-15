import { restWrist, facePalm } from './hands.js';
import * as T from 'three';
import { HP, hPose, hMix } from '../world/human.js';
import { clamp, lerp, smooth } from '../engine/util.js';

const V = () => new T.Vector3();
const goal = V(),
  pole = V(),
  adjusted = V();
const wrist = new T.Quaternion(),
  turn = new T.Euler();
const shoulder = new T.Quaternion(),
  elbow = shoulder.clone(),
  collar = shoulder.clone();

// Solve a fresh unrestrained pose each frame. Reusing the last frame's IK as the
// starting pose makes a hand stick to its target until the very last frame.
export function stand(h, t) {
  for (const side of [1, -1]) {
    h.ikOff(side);
    const arm = h.j.arms[side > 0 ? 0 : 1];
    arm.roll = null;
    arm.hand.quaternion.identity();
  }
  const p = h.pose;
  HP.stand(p, t);
  p.gripL = p.gripR = 0.12;
  return p;
}

// Ease the entire arm, including the collar, from free motion into contact.
// The pole is outside the rib cage, below and slightly behind the shoulder.
export function touch(h, side, x, y, z, k = 1, surface = 'down') {
  if (k <= 0) return;
  const a = h.j.arms[side > 0 ? 0 : 1],
    clav = a.sh.parent;
  const r = h.root,
    yaw = r.rotation.y,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  pole.set(r.position.x + side * 8 * c - s, 11 + h.pose.y, r.position.z - side * 8 * s - c);
  if (surface?.isQuaternion) pole.y += 8.7 * clamp(-surface.z * 2.62);
  if (surface === 'in') pole.y += 1.8;
  if (surface === 'bar')
    pole.set(r.position.x + side * 3.65 * c - 4.5 * s, 10 + h.pose.y, r.position.z - side * 3.65 * s - 4.5 * c);
  shoulder.copy(a.sh.quaternion);
  elbow.copy(a.el.quaternion);
  collar.copy(clav.quaternion);
  goal.set(x, y, z);
  h.reach(side, goal, pole);
  if (a.roll == null) restWrist(a, h.pose);
  // The two-bone solver reaches along a straight forearm. Bending the
  // wrist displaces the palm. Resolve once around the actual contact pad.
  const relaxed = a.roll,
    flex = a.flex;
  facePalm(h, a, surface, 1);
  wrist.setFromEuler(turn.set(a.flex, a.roll, 0, 'YXZ'));
  adjusted.set(0, -1.6, 0.3).applyQuaternion(wrist);
  adjusted.y += 1.6;
  adjusted
    .multiplyScalar(-h.opt.handScale * h.opt.scale)
    .applyQuaternion(a.el.getWorldQuaternion(wrist))
    .add(goal);
  h.reach(side, adjusted, pole);
  a.roll = relaxed;
  a.flex = flex;
  facePalm(h, a, surface, k);
  if (k < 1) {
    clav.quaternion.slerp(collar, 1 - k);
    a.sh.quaternion.slerp(shoulder, 1 - k);
    a.el.quaternion.slerp(elbow, 1 - k);
    const suffix = side > 0 ? 'L' : 'R';
    for (const [key, joint] of [
      ['shH', a.sh],
      ['elH', a.el],
    ]) {
      const b = h.B[key + suffix];
      b.quaternion.copy(b.userData.rest).slerp(joint.quaternion, 0.5);
    }
  }
}

// Interpolate measured positions and unwrapped headings, slowing into changes
// of direction. A repeated position means the person actually stops.
function poseAt(keys, d) {
  if (d <= keys[0][0]) return keys[0].slice(1);
  const i = keys.findIndex((p) => p[0] > d);
  if (i < 0) return keys.at(-1).slice(1);
  const a = keys[i - 1],
    b = keys[i],
    span = b[0] - a[0],
    u = (d - a[0]) / span;
  return [1, 2, 3].map((k) => {
    const slope = (p, q) => (q[k] - p[k]) / (q[0] - p[0]);
    const blend = (p, q) => (p * q > 0 ? (2 * p * q) / (p + q) : 0);
    const v = slope(a, b),
      m = i > 1 ? blend(slope(keys[i - 2], a), v) : 0,
      n = i + 1 < keys.length ? blend(v, slope(b, keys[i + 1])) : 0;
    return lerp(a[k], b[k], smooth(u)) + u * (1 - u) * span * ((1 - u) * m - u * n);
  });
}
const walk = hPose(),
  run = hPose(),
  toe = V(),
  knee = V(),
  target = V(),
  up = new T.Vector3(0, 1, 0);

// Bake footprints once. Movement on a bend includes the outside foot's travel.
// Until the next stride, the support foot stays at a world-space point.
export class Steps {
  constructor(keys, stride = 4.6) {
    this.keys = keys;
    this.start = keys[0][0];
    const count = Math.ceil((keys.at(-1)[0] - this.start) * 4);
    const poses = [],
      lengths = [0];
    for (let i = 0; i <= count; i++) {
      const b = poseAt(keys, this.start + i * 0.25);
      if (i) {
        const a = poses[i - 1];
        lengths.push(lengths.at(-1) + Math.hypot(b[0] - a[0], b[1] - a[1], 2.1 * (b[2] - a[2])));
      }
      poses.push(b);
    }
    this.lengths = lengths;
    this.num = Math.max(2, 1 + Math.round(lengths.at(-1) / stride));
    this.size = lengths.at(-1) / this.num;
    this.plants = Array.from({ length: this.num + 2 }, (_, i) => {
      const d = clamp((i - 0.5) / this.num) * lengths.at(-1);
      const index = lengths.findIndex((n) => n >= d);
      const [x, z, yaw] = poses[index < 0 ? count : index],
        side = i % 2 === 1 ? 1 : -1;
      return [x + Math.cos(yaw) * 1.95 * side, z - Math.sin(yaw) * 1.95 * side, yaw];
    });
  }
  move(h, s, t, jog = 0, arms = 0.6) {
    const p = stand(h, t),
      [x, z, yaw] = poseAt(this.keys, s);
    const l = this.lengths,
      u = clamp((s - this.start) * 4, 0, l.length - 1),
      i = Math.floor(u);
    const phase = lerp(l[i], l[i + 1] ?? l[i], u - i) / this.size;
    const step = Math.min(Math.floor(phase), this.num - 1),
      f = phase - step;
    const strength = smooth(Math.min(phase, this.num - phase) * 1.6);
    h.root.position.set(x, 0, z);
    h.root.rotation.y = yaw;
    this.phase = phase;
    // The left foot is supporting on even steps. The opposite arm
    // leads at foot strike and the hand follows the shoulder.
    const angle = Math.PI * phase;
    HP.stand(walk, t);
    HP.walk(walk, angle + Math.PI / 2, 0.66, arms);
    HP.stand(run, t);
    HP.run(run, angle - 0.12, 0.83);
    run.aLe += 0.14 * Math.sin(angle - 0.27);
    run.aRe -= 0.14 * Math.sin(angle - 0.27);
    run.headP -= 0.035 * Math.sin(angle * 2);
    run.headY -= run.twist * 0.21;
    hMix(walk, walk, run, jog);
    hMix(p, p, walk, strength);
    p.y -= strength * (0.28 + 0.18 * Math.cos(f * 2 * Math.PI));
    // Weight moves over the supporting leg before the next heel lifts.
    p.tilt += 0.027 * Math.sin(angle - 0.21) * strength;
    p.side -= 0.034 * Math.sin(angle - 0.48) * strength;
    p.headR -= 0.5 * p.tilt;
    p.gripL = p.gripR = 0.14 + 0.35 * jog;
    return p;
  }
  apply(h, dt) {
    const step = Math.min(Math.floor(this.phase), this.num - 1),
      u = clamp(this.phase - step);
    h.apply(dt);
    for (let i = 0; i < 2; i++) {
      const j = step + i,
        side = j % 2 ? 1 : -1;
      const [x, z, yaw] = this.plants[j],
        [xx, zz, yy] = this.plants[j + 2] || this.plants[j];
      const k = i ? 0 : smooth(u),
        a = lerp(yaw, yy, k);
      const lift = i ? 0 : Math.sin(u * Math.PI) ** 2 * Math.min(1.44, 0.13 * Math.hypot(xx - x, zz - z));
      target.set(lerp(x, xx, k), 0.7 * h.opt.scale + lift, lerp(z, zz, k));
      toe.set(Math.sin(a), -lift * Math.cos(Math.PI * u) * 0.4, Math.cos(a));
      knee.set(target.x + 6 * toe.x + 0.5 * side * toe.z, 6, target.z + 6 * toe.z - 0.5 * side * toe.x);
      h.step(side, target, knee, toe, up, 0.23);
    }
  }
}
