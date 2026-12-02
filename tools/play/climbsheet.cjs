// node tools/play/climbsheet.cjs <framesDir> [t0=4.6] [t1=7.2] [fps=10] : the kitchen climb and the scream on the autopilot, with the
// optional jumps made (s 37.8 off the floor, 47.4 off the stool, 62.6 on the table): frames for a contact sheet
const { open } = require('./serve.cjs'); const path = require('node:path'); const fs = require('node:fs');
(async () => {
  const [dir, t0 = '4.6', t1 = '7.2', fps = '10'] = process.argv.slice(2); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const S = await open(); const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } });
  await p.goto(S.url('?shot=1&q=high&pr=1&seed=1&nobot=1')); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  await p.evaluate(() => { const a = window.__app; a.game.startRun(false); window.__J = new Set(); });
  const step = (n, render) => p.evaluate(([n, render]) => { const a = window.__app, g = a.game, pl = g.player;
    for (let i = 0; i < n; i++) { const c = g.clip; if (g.state === 'play' && c.type === 'run') { if (c.lastHint?.length) pl.input(c.lastHint[0]); if (c.name === 'kitchen') for (const j of [37.8, 47.4, 62.6]) if (!window.__J.has(j) && c.s >= j) { window.__J.add(j); pl.input('up'); } }
      const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); }
    if (render) a.frame(1 / 60); return a.game.cheese; }, [n, render]);
  await step(Math.round(+t0 * 60), false); const n = Math.round(60 / +fps); let k = 0;
  for (let t = +t0; t < +t1; t += 1 / +fps, k++) { await step(n, true); await p.screenshot({ path: path.join(dir, `f${String(k).padStart(5, '0')}.png`) }); }
  console.log(`${k} frames in ${dir}`); await S.close();
})();
