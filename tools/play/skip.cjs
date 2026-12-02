// node tools/play/skip.cjs <outDir> : (1) the opening skipped with a tap at t=1.1: frames at +0.3/+0.6/+0.9 s (no bot);
// (2) AGAIN from the results card (startRun(true)) on the autopilot: fails, errors, cheese/total.
const { open } = require('./serve.cjs'); const path = require('node:path'); const fs = require('node:fs');
(async () => {
  const out = process.argv[2] || '/tmp/skip'; fs.mkdirSync(out, { recursive: true });
  const S = await open(); const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } }); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(S.url('?shot=1&q=high&pr=1&seed=1&nobot=1&immortal=1'));
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  const step = (n) => p.evaluate((n) => { const a = window.__app, g = a.game; for (let i = 0; i < n; i++) { const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); } a.frame(1 / 60); return { clip: g.clip.name, s: g.clip.s, t: g.clip.t }; }, n);
  await p.evaluate(() => window.__app.game.startRun(false));
  await step(66); await p.evaluate(() => window.__app.game.onInput('tap'));
  for (const [k, n] of [['0.0', 1], ['0.3', 17], ['0.6', 18], ['0.9', 18]]) { const st = await step(n); await p.screenshot({ path: path.join(out, `skip_${k}.png`) }); console.log(`skip +${k}s: ${st.clip} s=${st.s?.toFixed(1)}`); }
  await p.close();
  const q = await S.browser.newPage({ viewport: { width: 412, height: 915 } }); q.on('pageerror', (e) => errs.push(e.message));
  await q.goto(S.url('?shot=1&q=low&pr=0.4&seed=2&nobot=1'));
  await q.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  const r = await q.evaluate(() => { const a = window.__app, g = a.game, R = [];
    const play = () => { for (let i = 0; i < 60 * 60; i++) { if (g.state === 'results') break; if (g.state === 'play' && g.clip.type === 'run' && g.clip.lastHint?.length) g.player.input(g.clip.lastHint[0]); g.update(1 / 60); a.particles.update(1 / 60); } return `${g.state} fails=${g.fails} cheese=${g.cheese}/${g.pickups.total} time=${g.playTime.toFixed(1)}`; };
    g.startRun(false); R.push('first: ' + play()); g.startRun(true); R.push('AGAIN: ' + play()); g.startRun(true); R.push('AGAIN 2: ' + play()); return R; });
  console.log(r.join('\n')); console.log(errs.length ? errs.join('\n') : 'no page errors'); await S.close();
})();
