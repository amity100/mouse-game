// Run with node tools/check-codex-motion.mjs. Exercise the actual rigs and
// prop transforms without a GPU. One kitchen unit is 7 cm.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as T from 'three';
import { Models } from '../src/engine/models.js';
import { L } from '../src/world/layout.js';
import { Company } from '../src/codex/cast.js';
import { SetPieces } from '../src/codex/set.js';
import { point, S } from '../src/codex/route.js';

const data = await readFile(new URL('../public/models.pack', import.meta.url));
const models = await new Models().load('data:application/octet-stream;base64,' + data.toString('base64'));
const noop = () => {};
const g = {
  app: { models, camera: new T.PerspectiveCamera() },
  scene: new T.Scene(),
  people: [],
  mouse: { root: new T.Group() },
  player: { vx: 0 },
  say: noop,
  audio: { voice: noop, sfx: noop },
  fx: { steam: noop, shards: noop, chunks: noop },
};
g.set = new SetPieces(g, () => new T.Mesh());
const cast = new Company(g);
// Both hands point down in bind space, with their palms facing +Z.
for (const h of g.people) {
  for (const [i, side] of [
    [0, 1],
    [1, -1],
  ]) {
    const f = h.fingers[i];
    assert.ok(f.thumb.position.x * side > 0);
    assert.ok(f.index.position.x * side > 0 && f.little.position.x * side < 0);
    assert.equal(new Set([f.index, f.f1, f.ring, f.little]).size, 4);
  }
}
assert.ok(models.get('hand').bonesDef.find((b) => b.name === 'thumb').pos[0] < 0);
const roles = ['chef', 'catcher', 'baker', 'boy', 'runner', 'helper', 'busboy', 'waiter', 'server'];
const vec = new T.Vector3(),
  quat = new T.Quaternion();
const toward = new T.Vector3();
const palm = (h, side) => {
  const hand = h.B[side > 0 ? 'handL' : 'handR'];
  return vec.set(0, 0, 1).applyQuaternion(hand.getWorldQuaternion(quat));
};
const contact = (actor, side, obj, x, y, z, maxGap, lift = 0) => {
  const grip = vec.set(x, y, z).applyQuaternion(obj.quaternion).add(obj.position);
  grip.y += lift;
  const gap = cast[actor].handPos(side).distanceTo(grip);
  assert.ok(gap < maxGap, actor + ' lost contact at ' + g.s + ' (gap ' + gap + ')');
};
for (const hz of [30, 60, 90]) {
  const dt = 1 / hz,
    prev = new Map();
  let peak = 0,
    turn = 0;
  g.trapSide = hz === 60 ? -1 : 1;
  g.set.reset(0);
  g.s = 0;
  g.biteTime = 0;
  g.t = 0.31;
  while (g.s < S.end) {
    const { s } = g;
    g.t += dt;
    g.state = s === S.bite && g.biteTime < 0.98 ? 'bite' : 'play';
    if (g.state === 'bite') g.biteTime += dt;
    const f = point(s);
    g.mouse.root.position.set(f.x, f.y, f.z);
    g.app.camera.position.copy(g.mouse.root.position);
    g.set.update(s, g.t, dt);
    cast.update(dt);
    if (s > 52 && s < 56) for (const side of [1, -1]) assert.ok(palm(cast.baker, side).y < -0.92);
    if (s > 72 && s < 74) assert.ok(palm(cast.baker, -1).y < -0.89);
    if (s > S.bite + 5 && s < S.bite + 10.6) assert.ok(palm(cast.chef, -1).y < -0.82);
    if (s > S.bite + 6 && s < S.bite + 11) {
      const prep = cast.crowd.workers[0].h;
      assert.ok(prep.handPos(1).z < -49, 'hand in the path of the camera');
    }
    if (s > S.plates - 3.9 && s < S.plates - 2.2) assert.ok(palm(cast.busboy, -1).y < -0.88);
    if (s > S.waiter - 25 && s < S.waiter - 16) for (const side of [1, -1]) assert.ok(palm(cast.waiter, side).y > 0.92);
    if (s > S.plates - 11 && s < S.plates + 5) {
      for (const side of [1, -1]) {
        const f = cast.busboy.fingers[side === 1 ? 0 : 1];
        for (const tip of [f.f2, f.indexTip]) {
          tip.localToWorld(vec.set(0, -0.9, 0.1));
          if (vec.z < L.A.z1) assert.ok(vec.y >= L.A.top, 'fingertip below the counter at ' + s);
        }
      }
    }
    // Hold the anticipation pose until the last few units of each strike.
    if (s > 70 && s < 70.8) assert.ok(g.set.pin.position.y > 23);
    if (s > 73.65 && s < 74.1) assert.ok(g.set.pin.position.y < 13.9);
    if (s > S.trap - 7.6 && s < S.trap - 6.9) assert.ok(g.set.cover.position.y > 7);
    if (s > S.table && s < 68) contact('chef', -1, g.set.ladle, 0, 0, 0, 0.48);
    if (s > S.bite + 1.5 && s < S.bite + 3) contact('chef', -1, g.set.bowl, -2.3, 1.86, 0.6, 0.54, 0.24);
    if (s > S.turn && s < S.waiter + 5) contact('waiter', -1, g.set.dish, 0, -0.55, 0, 0.36);
    if (s > S.bite + 5 && s < S.bite + 10.6) contact('chef', -1, g.set.fruit[4], 0, 0, 0, 0.55);
    // The rolling pin is up before the player dodges, down before contact
    // and completely at rest even as the baker continues to react.
    if (s > 65.2 && s < 68) assert.ok(g.set.pin.position.y > 24);
    if (s > S.dough && s < S.dough + 8) assert.ok(g.set.pin.position.y < 13.7);
    if (s > S.trap - 2.5 && s < S.trap) {
      const bowl = g.set.cover.position;
      for (const side of [1, -1]) {
        toward.subVectors(bowl, cast.catcher.handPos(side)).normalize();
        assert.ok(palm(cast.catcher, side).dot(toward) > 0.72);
      }
      assert.ok(bowl.y < 2.26 && (bowl.z - f.z) * g.trapSide > 1.2);
    }
    if (s > S.land && s < S.end) assert.ok(cast.chef.root.visible);
    for (const side of [-1, 1]) {
      if (s < (side === 1 ? 74 : 56.5)) contact('baker', side, g.set.pin, 3.65 * side, 0, 0, 0.36, 0.35);
      if (cast.catcher.root.visible) contact('catcher', side, g.set.cover, -2.54 * side * g.trapSide, 1.21, 0, 0.51);
      if (s > S.land && s < S.cart - 10) contact('runner', side, g.set.cart, -4.85, 12.75, -side * 1.68, 0.42);
      if (s > S.waiter && s < S.pot - 23) contact('helper', side, g.set.pot, -side * 2.13, 1.76, 0, 0.42);
    }
    for (const name of roles) {
      const h = cast[name];
      if (!h.root.visible) continue;
      for (const joint of ['head', 'elL', 'elR', 'handL', 'handR', 'ankleL', 'ankleR']) {
        const bone = h.B[joint],
          old = prev.get(bone);
        bone.getWorldPosition(vec);
        bone.getWorldQuaternion(quat);
        if (old) {
          // Bound individual jumps, normalized to the same 60 Hz comparison.
          const delta = (vec.distanceTo(old.pos) * hz) / 60,
            angle = (quat.angleTo(old.q) * hz) / 60;
          const context = name + ' ' + joint + ' at ' + s.toFixed(2) + ' (' + hz + ' Hz)';
          assert.ok(delta < 2.5, context + ' jumped ' + delta);
          assert.ok(angle < 0.5, context + ' rotated ' + angle);
          peak = Math.max(peak, delta);
          turn = Math.max(turn, angle);
          old.pos.copy(vec);
          old.q.copy(quat);
        } else prev.set(bone, { pos: vec.clone(), q: quat.clone() });
      }
    }
    if (g.state === 'play') g.s = Math.min(s < S.bite ? S.bite : S.end, s + dt * (s < S.bite ? 10 : 14));
  }
  console.log(
    hz +
      ' Hz passed. Peak displacement ' +
      peak.toFixed(2) +
      ' units, rotation ' +
      ((turn * 180) / Math.PI).toFixed(1) +
      '° per 1/60 s.',
  );
}
