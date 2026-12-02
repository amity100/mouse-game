// node tools/play/touch.cjs [extraQuery] : REAL touch swipes (CDP touch events -> pointer events on the canvas -> input.js) in the
// live game loop. For each case: did it register, and how many frames from the event that crossed the threshold (the emit) to the
// rat starting to move (lane offset / height / slide). Cases: left, right, up, down; a lane swipe mid-jump; up 0.15 s before
// landing (buffered re-jump); down mid-jump (dive); fast short flicks (one move event, or none before the finger lifts).
const { open } = require('./serve.cjs');
(async () => {
  const extra = process.argv[2] || '';
  const S = await open();
  const ctx = await S.browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(S.url(`?q=low&pr=0.4&seed=1&immortal=1${extra}`));
  await p.waitForFunction(() => window.__app?.game?.state === 'title', null, { timeout: 120000 });
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  // in-page monitor: frame counter (runs after the game's own frame), emits, and the first frame the rat responds
  await p.evaluate(() => {
    const a = window.__app, g = a.game, pl = g.player; const M = window.__M = { frame: 0, emits: [], watch: null, log: [], ms: [] };
    const orig = a.input._emit.bind(a.input);
    a.input._emit = (type, e) => { M.emits.push({ type, frame: M.frame, t: performance.now() }); if (M.watch && !M.watch.emit) { M.watch.emit = { type, frame: M.frame, t: performance.now(), x: pl.x, y: pl.y, sl: pl.sliding, air: pl.air, coil: pl.coil, lane: pl.lane }; } return orig(type, e); };
    let last = performance.now();
    const mon = (now) => {
      M.frame++; M.ms.push(now - last); if (M.ms.length > 120) M.ms.shift(); last = now;
      const w = M.watch;
      if (w && w.emit && !w.done) {
        const e = w.emit; let moved = null;
        if (w.kind === 'lane' && Math.abs(pl.x - e.x) > 1e-3) moved = 'x';
        if (w.kind === 'up' && (pl.y > e.y + 1e-3 && (!e.air || pl.airT < 0.1) || pl.coil)) moved = pl.coil ? 'coil' : 'y';
        if (w.kind === 'down' && (pl.sliding || (e.air && pl.vy < -20))) moved = pl.sliding ? 'slide' : 'dive';
        if (w.kind === 'rejump' && pl.air && pl.airT < 0.1 && pl.vy > 0) moved = 'rejump';
        if (moved) { const tn = performance.now(); w.done = { frame: M.frame, t: tn, moved, frames: M.frame - e.frame, ms: +(tn - e.t).toFixed(1) }; }
      }
      requestAnimationFrame(mon);
    };
    requestAnimationFrame(mon);
  });
  // start: tap, skip the opening, wait for a run
  await touch('touchStart', [{ x: 206, y: 500 }]); await touch('touchEnd', []);
  await p.waitForTimeout(1300); await touch('touchStart', [{ x: 206, y: 500 }]); await touch('touchEnd', []);
  await p.waitForFunction(() => { const g = window.__app.game; return g.state === 'play' && g.clip.type === 'run'; }, null, { timeout: 60000 });
  await p.waitForTimeout(300);
  // hold the run still (the world does not advance: no threat, no climb lock) so every case starts from the same footing
  await p.evaluate(() => { const g = window.__app.game, c = g.clip; c.speed = 1e-4; c.s = Math.min(c.s, 3); const f = c.onUpdate; if (f) c.onUpdate = (g2, c2, dt) => { f.call(c2, g2, c2, dt); c2.speed = 1e-4; }; });      // (a clip that sets its own pace every frame: held here too)
  const fps = await p.evaluate(() => { const m = window.__M.ms.slice(-30); return +(1000 / (m.reduce((a, b) => a + b, 0) / m.length)).toFixed(1); });
  console.log(`live loop ~${fps} fps (headless swiftshader); clip ${await p.evaluate(() => window.__app.game.clip.name)}`);
  const swipe = async (dx, dy, moves = 4, x0 = 206, y0 = 640) => { await touch('touchStart', [{ x: x0, y: y0 }]); for (let i = 1; i <= moves; i++) await touch('touchMove', [{ x: x0 + dx * i / moves, y: y0 + dy * i / moves }]); await touch('touchEnd', moves ? [] : []); };
  const flickNoMove = async (dx, dy, x0 = 206, y0 = 640) => { await touch('touchStart', [{ x: x0, y: y0 }]); await touch('touchEnd', [{ x: x0 + dx, y: y0 + dy }]); };
  const run = async (name, kind, fn, pre) => {
    await p.evaluate(() => { const g = window.__app.game; g.player.reset(0); });
    await p.waitForTimeout(120);
    if (pre) await pre();
    await p.evaluate((kind) => { window.__M.watch = { kind }; }, kind);
    await fn();
    await p.waitForTimeout(500);
    const w = await p.evaluate(() => { const w = window.__M.watch; window.__M.watch = null; return w; });
    const st = await p.evaluate(() => { const g = window.__app.game; return `${g.state}/${g.clip.name}`; });
    console.log(`${name.padEnd(34)} ${w.emit ? `emit=${w.emit.type}` : 'NO EMIT'} ${w.done ? `-> moved (${w.done.moved}) after ${w.done.frames} frame(s), ${w.done.ms} ms` : 'NO MOVE'}  [${st}]`);
    return w;
  };
  const waitAir = (k) => p.waitForFunction((k) => { const pl = window.__app.game.player; return pl.air && pl.airT >= k; }, k, { timeout: 5000, polling: 'raf' });
  await run('swipe right (4 moves, 80px)', 'lane', () => swipe(80, 0));
  await run('swipe left (4 moves, 80px)', 'lane', () => swipe(-80, 0));
  await run('swipe up (4 moves, 80px)', 'up', () => swipe(0, -80));
  await p.waitForTimeout(500);
  await run('swipe down (4 moves, 80px)', 'down', () => swipe(0, 80));
  await p.waitForTimeout(400);
  await run('lane swipe mid-jump (airT 0.25)', 'lane', () => swipe(80, 0), async () => { await swipe(0, -80); await waitAir(0.25); });
  await p.waitForTimeout(500);
  await run('up 0.15 s before landing (re-jump)', 'rejump', () => swipe(0, -80), async () => { await swipe(0, -80); await waitAir(0.45); });
  await p.waitForTimeout(900);
  await run('down mid-jump (dive)', 'down', () => swipe(0, 80), async () => { await swipe(0, -80); await waitAir(0.2); });
  await p.waitForTimeout(600);
  await run('flick right 30px, 1 move', 'lane', () => swipe(30, 0, 1));
  await run('flick left 30px, 1 move', 'lane', () => swipe(-30, 0, 1));
  await run('flick up 30px, 1 move', 'up', () => swipe(0, -30, 1));
  await p.waitForTimeout(700);
  await run('flick right 40px, NO move (lift only)', 'lane', () => flickNoMove(40, 0));
  await run('flick up 40px, NO move (lift only)', 'up', () => flickNoMove(0, -40));
  await p.waitForTimeout(700);
  await run('slow drag right 24px over 6 moves', 'lane', () => swipe(24, 0, 6));
  await run('diagonal 30 right / 20 down, 2 moves', 'lane', () => swipe(30, 20, 2));
  console.log(errs.length ? errs.join('\n') : 'no page errors');
  await S.close();
})().catch((e) => { console.error(e); process.exit(1); });
