// The finger and the body together, without a browser: strokes as a phone sends them -> what he does.   node tools/touchtest.mjs
globalThis.window = { addEventListener() {} };
const { Input } = await import('../src/engine/input.js');
const { Player } = await import('../src/game/player.js');
const { L } = await import('../src/world/layout.js');
const H = {}; const el = { addEventListener: (t, f) => (H[t] = f), setPointerCapture() {} };
let ok = 0, bad = 0;
/** pts: [t ms, x, y] corner points of the stroke (straight between them, a sample every 8 ms) ; null = the finger leaves the glass there. Returns the log and the player's path */
function run(name, strokes, check, T = 1200) {
  const pl = new Player(), input = new Input(el), ev = [];
  input.on((type, a, b) => {
    if (type === 'steer') pl.steer(a, b); else if (type === 'release') pl.letGo(a); else if (type === 'upEnd') pl.upHeld = false; else if (type === 'downEnd') pl.downHeld = false;
    else if (type === 'tap') ev.push([now, 'tap']); else { if (type === 'up') pl.upHeld = true; if (type === 'down') pl.downHeld = true; pl.input(type); }
  });
  pl.on((t, a) => ev.push([now, t + (a === undefined || t === 'land' ? '' : a > 0 ? '+' : '-')]));
  const q = []; let id = 0;
  for (const pts of strokes) { id++; const [t0, x0, y0] = pts[0]; q.push([t0, 'pointerdown', x0, y0, id]); for (let i = 1; i < pts.length; i++) { const [a, xa, ya] = pts[i - 1], [b, xb, yb] = pts[i]; for (let t = a + 8; t < b; t += 8) { const k = (t - a) / (b - a); q.push([t, 'pointermove', xa + (xb - xa) * k, ya + (yb - ya) * k, id]); } q.push([b, 'pointermove', xb, yb, id]); } const e = pts[pts.length - 1]; q.push([e[0] + 1, 'pointerup', e[1], e[2], id]); }
  q.sort((a, b) => a[0] - b[0]); let now = 0, k = 0, maxY = 0; const path = [];
  for (let t = 0; t < T; t += 1000 / 60) { now = Math.round(t); while (k < q.length && q[k][0] <= t) { const [tt, type, x, y, pid] = q[k++]; H[type]({ pointerId: pid, clientX: x, clientY: y, timeStamp: tt, target: {}, preventDefault() {} }); } pl.update(1 / 60); maxY = Math.max(maxY, pl.y); path.push([now, +(pl.x / L.lane).toFixed(2), +pl.y.toFixed(2), pl.sliding]); }
  const r = { ev: ev.map((e) => e.join(':')), lane: pl.lane, x: pl.x / L.lane, maxY, path, at: (ms) => path[Math.min(path.length - 1, Math.round(ms / (1000 / 60)))], first: (n) => ev.find((e) => e[1].startsWith(n))?.[0] ?? null };
  const res = check(r); if (res === true) ok++; else bad++; console.log(`${res === true ? 'ok  ' : 'BAD '} ${name.padEnd(46)} ${r.ev.join(' ')}   x=${r.x.toFixed(2)}${res === true ? '' : '   <- ' + res}`); return r;
}
const is = (c, m) => (c ? true : m);
run('a quick short flick right (28 px, 60 ms)', [[[0, 200, 600], [60, 228, 604]]], (r) => is(r.lane === 1 && Math.abs(r.x - 1) < 0.02, 'one step right'));
run('a long fast flick right (170 px, 140 ms)', [[[0, 120, 600], [140, 290, 590]]], (r) => is(r.lane === 1, 'one step, not two'));
run('... from the left line: still one step', [[[0, 200, 600], [80, 130, 600]], [[300, 120, 600], [440, 290, 590]]], (r) => is(r.lane === 0, 'one step'));
run('a flick left, very quick (down+up only)', [[[0, 200, 600], [20, 176, 601]]], (r) => is(r.lane === -1, 'one step left'));
run('a long pull right, 2 lines (from the left line)', [[[0, 200, 600], [80, 130, 600]], [[300, 100, 600], [700, 230, 600]]], (r) => is(r.lane === 1, 'both steps in one pull'));
run('weave under the finger: right, left, right', [[[0, 200, 600], [120, 262, 600], [400, 262, 600], [560, 160, 600], [760, 160, 600], [900, 262, 600]]], (r) => is(r.at(380)[1] > 0.9 && r.at(740)[1] < -0.5 && r.lane === 1, 'follows'));
run('a slow lean: 26 px, held, let go -> back to a line', [[[0, 200, 600], [400, 229, 600], [700, 229, 600]]], (r) => is(r.at(600)[1] > 0.3 && r.at(600)[1] < 0.9 && [0, 1].includes(r.lane) && Math.abs(r.x - r.lane) < 0.02, 'leans, then settles'), 1400);
run('up (40 px, 70 ms)', [[[0, 200, 600], [70, 204, 560]]], (r) => is(r.first('jump') <= 50 && Math.abs(r.maxY - 3) < 0.25 && r.lane === 0, 'leaps at once, normal height'));
run('up and hold: higher', [[[0, 200, 600], [70, 204, 560], [600, 204, 558]]], (r) => is(r.maxY > 3.5 && r.maxY < 5, 'a higher leap, not ' + r.maxY.toFixed(2)));
run('up, a slanted thumb (20 deg): no step', [[[0, 200, 600], [80, 222, 540]]], (r) => is(r.first('jump') !== null && r.lane === 0, 'jump only'));
run('a true diagonal up-right (45 deg): both', [[[0, 200, 600], [90, 250, 550]]], (r) => is(r.first('jump') !== null && r.lane === 1, 'jump and step'));
run('down: a short slide', [[[0, 200, 560], [70, 200, 600]]], (r) => is(r.first('slide') <= 50 && r.first('slideEnd') < 760, 'slides'));
run('down and hold: he stays down', [[[0, 200, 560], [70, 200, 600], [1000, 201, 601]]], (r) => is(r.at(950)[3] && r.first('slideEnd') > 1000, 'stays flat'), 1500);
run('jump, then down in the air: dive and slide', [[[0, 200, 600], [60, 200, 560]], [[200, 200, 500], [260, 200, 540]]], (r) => is(r.first('dive') !== null && r.first('slide') !== null && r.first('slide') < 420, 'dives into a slide'));
run('slide, then up: pops out', [[[0, 200, 560], [60, 200, 600]], [[200, 200, 600], [250, 200, 560]]], (r) => is(r.first('jump') !== null && r.first('jump') < 270, 'pops'));
run('one touch: right, then up without lifting', [[[0, 200, 600], [90, 256, 600], [260, 258, 600], [330, 260, 555]]], (r) => is(r.lane === 1 && r.first('jump') !== null && r.first('jump') < 350, 'both'));
run('one touch: down, then right while sliding', [[[0, 200, 560], [70, 200, 605], [300, 202, 606], [400, 262, 606], [700, 262, 606]]], (r) => is(r.lane === 1 && r.first('slide') !== null && r.at(650)[3], 'steers on his belly'));
run('at the edge: pushes, comes straight back', [[[0, 200, 600], [80, 262, 600]], [[300, 200, 600], [420, 300, 600], [600, 340, 600], [760, 270, 600], [900, 250, 600]]], (r) => is(r.ev.some((e) => e.includes('bump')) && r.lane < 1, 'bump, and back'));
run('a tap', [[[0, 200, 600], [60, 202, 601]]], (r) => is(r.ev.some((e) => e.includes('tap')) && !r.ev.some((e) => /jump|lane|slide/.test(e)), 'only a tap'));
run('jump in the air (a moment early): done as he lands', [[[0, 200, 600], [60, 200, 560]], [[430, 200, 600], [480, 200, 560]]], (r) => is(r.ev.filter((e) => e.includes('jump')).length === 2, 'two leaps'));
{ const pl = new Player(); pl.input('right'); let t = 0; while (Math.abs(pl.x - L.lane * 0.5) > 0.02 && pl.x < L.lane * 0.5) { pl.update(1 / 240); t += 1 / 240; } let t9 = t; while (pl.x < L.lane * 0.9) { pl.update(1 / 240); t9 += 1 / 240; } console.log(`a step: half way in ${(t * 1000).toFixed(0)} ms, 90 % in ${(t9 * 1000).toFixed(0)} ms`); }
console.log(`${ok} ok, ${bad} bad`); process.exit(bad ? 1 : 0);
