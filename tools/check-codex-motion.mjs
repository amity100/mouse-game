// Run with node tools/check-codex-motion.mjs. Exercise the actual rigs and
// prop transforms without a GPU. One kitchen unit is 7 cm.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as T from 'three';
import { Models } from '../src/engine/models.js';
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
const roles = ['chef', 'baker', 'boy', 'runner', 'helper', 'busboy', 'waiter', 'server'];
const vec = new T.Vector3(),
  quat = new T.Quaternion();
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
    if (s > S.table && s < S.bite) contact('chef', -1, g.set.ladle, 0, 0, 0, 0.48);
    if (s > S.bite + 1.5 && s < S.bite + 3) contact('chef', -1, g.set.bowl, -2.3, 1.86, 0.6, 0.54, 0.24);
    if (s > S.turn && s < S.waiter + 5) contact('waiter', -1, g.set.dish, 0, -0.55, 0, 0.36);
    for (const side of [-1, 1]) {
      if (s < S.bite) contact('baker', side, g.set.pin, 3.65 * side, 0, 0, 0.36, 0.35);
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
