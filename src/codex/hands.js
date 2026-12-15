import * as T from 'three';
import { clamp, lerp } from '../engine/util.js';

// In the hand's bind space the fingers point down (-Y), and the palm
// faces +Z. The source sculpt's thumb is on -X, so it is a RIGHT hand.
// Adapt the local copy of the model. Nothing in the shared pack is mutated.
export function castModels(models) {
  const original = models.get('hand');
  const hand = Object.create(original);
  hand.geometry = (palette, { mirror = false } = {}) => original.geometry.call(hand, palette, { mirror: !mirror });
  hand.bonesDef = original.bonesDef.map((b) => ({
    ...b,
    pos: [-b.pos[0], b.pos[1], b.pos[2]],
    rot: [b.rot[0], -b.rot[1], -b.rot[2]],
  }));

  // The pack bends four fingers on one hinge. Keep the existing middle
  // finger and give each of the other three its own pair of knuckles.
  const defs = hand.bonesDef;
  const base = defs.findIndex((b) => b.name === 'f1'),
    tip = defs.findIndex((b) => b.name === 'f2');
  const joint = [base];
  for (const [name, x, dy, length] of [
    ['index', 0.78, 0.05, 0.76],
    ['ring', -0.27, 0, 0.78],
    ['little', -0.77, 0.18, 0.61],
  ]) {
    joint.push(defs.length);
    defs.push(
      { ...defs[base], name, pos: [x, -2.05 + dy, 0.02] },
      { ...defs[tip], name: name + 'Tip', parent: name, pos: [0, -length, 0] },
    );
  }
  hand.skinIndex = original.skinIndex.clone();
  const indices = hand.skinIndex.array;
  for (let i = 0; i < hand.nv; i++) {
    const x = -original.position.getX(i);
    const root = joint[x > 0.53 ? 1 : x > 0 ? 0 : x > -0.54 ? 2 : 3];
    for (let k = i * 4; k < i * 4 + 4; k++) {
      if (indices[k] === base) indices[k] = root;
      else if (indices[k] === tip) indices[k] = root + 1;
    }
  }
  return { get: (n) => (n === 'hand' ? hand : models.get(n)), has: (n) => models.has(n) };
}

const inv = new T.Quaternion(),
  local = new T.Vector3();

export function restWrist(arm, p) {
  const lift = arm.s > 0 ? p.aLp : p.aRp;
  // Hands hanging at the sides face the thighs. An extended arm
  // pronates further, while bent arms stay in a loose runner's grip.
  const bent = arm.s > 0 ? p.aLe : p.aRe;
  const reach = clamp((lift - 0.66) * 1.6) * clamp(1.32 - bent);
  arm.roll = -arm.s * (1.35 + 1.21 * reach);
  arm.flex = 0.07 * reach - 0.04;
  arm.contact = 0;
}

// Project the desired surface normal into the plane of forearm rotation.
// Choose the branch nearest the thumb-up pose, not a full spin through zero.
// Flexion is kept separate from the twist to avoid bending the wrist sideways.
export function facePalm(h, a, surface, weight) {
  const s = a.s;
  a.el.getWorldQuaternion(inv).invert();
  let angle,
    bend = 0;
  if (surface?.isQuaternion) {
    // The pin runs through the fist, across the knuckles.
    local.set(-1, 0, 0).applyQuaternion(surface).applyQuaternion(inv);
    angle = Math.atan2(-local.z, local.x);
    bend = -0.07;
  } else {
    if (surface === 'in') local.set(-s, 0, 0).applyQuaternion(h.root.quaternion);
    else if (surface === 'push') local.set(0, -0.13, 1).applyQuaternion(h.root.quaternion);
    else if (surface === 'bar') local.set(-0.11 * s, -0.98, 0.12).applyQuaternion(h.root.quaternion);
    else local.set(0, surface === 'up' ? 1 : -1, 0);
    local.applyQuaternion(inv);
    angle = Math.atan2(local.x, local.z);
    // A serving hand stays horizontal. A pressing hand can extend
    // slightly so that the heel and fingertips rest on the board.
    const limit = surface === 'up' ? 0.48 : surface === 'brace' ? 0.68 : surface === 'down' ? 0.37 : 0.14;
    bend = clamp(-Math.asin(clamp(local.y, -1, 1)), -limit, limit);
  }
  const neutral = -s * 1.45;
  angle = neutral + Math.atan2(Math.sin(angle - neutral), Math.cos(angle - neutral));
  a.roll = lerp(a.roll, angle, weight);
  a.flex = lerp(a.flex, bend, weight);
  a.contact = weight;
}

export function fingers(h, t) {
  for (let i = 0; i < 2; i++) {
    const a = h.j.arms[i],
      f = h.fingers[i],
      s = a.s;
    const held = h.gripHold?.[i ? 'gripR' : 'gripL'] || 0;
    const grip = clamp(Math.max(i ? h.pose.gripR : h.pose.gripL, held));
    const air = 1 - grip;
    const spread = air * (0.08 + 0.065 * clamp(h.pose.mouth));
    const relax = air * (1 - (a.contact || 0));
    const idle = 0.035 * relax * Math.sin(8 * t + s);
    const curl = 0.09 + 1.24 * grip + 0.095 * relax + idle;
    const tip = 0.13 + 1.42 * grip + 0.085 * relax;
    f.index.rotation.set(-curl * 0.85, 0, spread * s);
    f.indexTip.rotation.x = -tip * 0.93;
    f.f1.rotation.set(-curl, 0, spread * 0.19 * s);
    f.f2.rotation.x = -tip;
    f.ring.rotation.set(-curl - 0.063 * air, 0, -spread * 0.35 * s);
    f.ringTip.rotation.x = -tip - 0.05 * air;
    f.little.rotation.set(-curl - 0.14 * air, 0, -spread * 1.18 * s);
    f.littleTip.rotation.x = -tip - 0.065 * air;
    // Oppose the thumb against the index as the fingers wrap around a handle.
    f.thumb.rotation.set(-0.29 - grip * 0.69, -s * grip * 0.59, s * (0.65 - 0.41 * grip), 'YXZ');
    f.thumb2.rotation.set(-0.18 - 0.85 * grip, 0, -s * grip * 0.2);
    if (held) continue; // Mounted utensils carry their own orientation.
    if (a.roll == null) restWrist(a, h.pose);
    // Let the sleeve follow part of the forearm rotation. Keeping the
    // same combined orientation preserves the grip around the prop.
    const twist = clamp(a.roll * 0.34, -0.86, 0.86);
    a.el.rotateY(twist);
    a.hand.rotation.set(a.flex + idle, a.roll - twist, 0, 'YXZ');
  }
}
