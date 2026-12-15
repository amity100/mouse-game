// Run with node --test tools/play/flow.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Input } from '../../src/engine/input.js';
import { Player, JUMP_H, JUMP_T } from '../../src/game/player.js';
import { Hazard } from '../../src/game/hazards.js';
import { L } from '../../src/world/layout.js';

test('a stroke extends once, including when no move event arrives', (t) => {
  const events = {};
  const canvas = {
    clientWidth: 360,
    addEventListener(type, fn) { events[type] = fn; },
    setPointerCapture() {},
  };
  globalThis.window = { addEventListener() {} };
  t.after(() => { delete globalThis.window; });
  const input = new Input(canvas);
  const seen = [];
  input.on((type) => seen.push(type));
  function drag(...positions) {
    for (const [i, clientX] of positions.entries()) {
      const event = i === 0 ? 'pointerdown' : i === positions.length - 1 ? 'pointerup' : 'pointermove';
      events[event]({ target: canvas, pointerId: 1, clientX, clientY: 300 });
    }
    return seen.splice(0);
  }
  assert.deepEqual(drag(140, 140), ['tap']);
  assert.deepEqual(drag(140, 97), ['left']);
  assert.deepEqual(drag(140, 280), ['right', 'extend']);
  assert.deepEqual(drag(140, 110, 67, 48, 20, 10), ['left', 'extend']);
  assert.deepEqual(drag(140, 180, 115, 30), ['right', 'left']);
});

test('only the latest recent turn survives a locked landing or climb', () => {
  const p = new Player();
  p.setLaneLock(true, 0);
  p.input('left');
  p.input('right');
  p.setLaneLock(false, 0.2);
  assert.equal(p.lane, 1);
  p.setLaneLock(true, 0);
  p.input('left');
  p.setLaneLock(false, 0.3);
  assert.equal(p.lane, 0);
  p.setLaneLock(true, 0);
  p.input('left');
  p.reset();
  p.setLaneLock(false, 0);
  assert.equal(p.lane, 0);
});

test('the awning dodge can be given once while the pan is already in flight', () => {
  const p = new Player();
  p.setLaneLock(true, 0);
  p.input('left', 0.68);
  for (let i = 0; i < 30; i++) p.setLaneLock(true, 1 / 60);
  assert.equal(p.lane, 0);
  p.setLaneLock(false, 1 / 60);
  assert.equal(p.lane, -1);
});

test('a near miss only gets extra clearance while leaving a blocked lane', () => {
  const h = new Hazard({ lanes: [0] });
  const p = new Player();
  p.x = L.lane * 0.31;
  assert.ok(h.hits(p, true));
  p.input('right');
  assert.ok(!h.hits(p, true));
  assert.ok(h.hits(p, false));
  p.input('left');
  assert.ok(h.hits(p, true));
});

for (const hz of [30, 60, 120]) {
  test(`jump height, landing and follow-up input at ${hz} Hz`, () => {
    const p = new Player();
    const frames = JUMP_T * hz;
    p.input('up');
    for (let i = 0; i < frames; i++) {
      p.update(1 / hz);
      if (i + 1 === frames / 2) assert.ok(Math.abs(p.y - JUMP_H) < 1e-6);
    }
    assert.equal(p.air, false);
    p.input('up');
    for (let i = 0; i < frames; i++) {
      if (i === frames - 3) p.input('up');
      p.update(1 / hz);
    }
    assert.ok(p.air);
    assert.equal(p.airT, 0);
  });

  test(`an early slide clears the cart and ends on open ground at ${hz} Hz`, () => {
    const p = new Player();
    const cart = new Hazard({ kind: 'high', lanes: [-1, 0, 1], sHit: 16, zone: [3, 3], tele: 1.25, marker: false });
    const game = { player: p, seen: {}, fail: () => assert.fail('hit the cart') };
    const clip = { speed: 16 };
    cart.reset(0, game);
    p.input('down');
    for (let i = 1; i <= 2 * hz; i++) {
      p.update(1 / hz);
      cart.update(i * clip.speed / hz, 1 / hz, game, clip);
    }
    assert.ok(cart.passed);
    assert.ok(!p.sliding);
  });
}
