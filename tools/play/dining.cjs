// node tools/play/dining.cjs <seed> <outDir> [times: seconds after the hall is entered, e.g. 0.5,1.5,3] [extraQuery] [mode: bot|none]
// dining18: plays to the storeroom's gap on the autopilot (nothing rendered), then the hall: a still at each of the times, and a
// line per clip change / fail with the draw calls and triangles of every still. Run from the repo root (flock the render lock).
const { open } = require('./serve.cjs'); const path = require('node:path'); const fs = require('node:fs');
(async () => {
  const [seed = '1', outDir = 'tmp/shots', timesArg = '0.4,1.2,2.2,3.5,5,6.5,8,9.5,11,13,15,17,19,21,23,25,27', extra = '', mode = 'bot'] = process.argv.slice(2);
  const times = timesArg.split(',').map(Number); fs.mkdirSync(outDir, { recursive: true });
  const S = await open(), p = await (await S.browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 600))); p.on('console', (m) => { if (m.type() === 'error') console.log('console: ' + m.text().slice(0, 300)); });
  await p.goto(S.url(`?shot=1${/[?&]q=/.test(extra) ? '' : '&q=high'}&pr=1&seed=${seed}${extra}`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  await p.evaluate(() => window.__app.game.startRun(false));
  const pre = await p.evaluate(() => { const a = window.__app, g = a.game; let i = 0; for (; i < 60 * 150 && g.clip?.name !== 'emerge' && g.state !== 'results'; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); } return { t: i / 60, clip: g.clip?.name, state: g.state, fails: g.fails, pick: g.diningPick }; });
  console.log('at the hall:', JSON.stringify(pre)); if (process.env.DN_BREAK) await p.evaluate(() => { window.__brk = true; });
  let t = 0, last = '';
  for (const T of times) {
    const info = await p.evaluate(([n, mode]) => { const a = window.__app, g = a.game, log = []; let last = g.clip.name;
      for (let i = 0; i < n; i++) { if (g.state === 'play' && mode === 'bot') a.bot(); const f0 = g.fails; const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); if (g.fails > f0) log.push('FAIL ' + JSON.stringify(g.dnHit) + ' in ' + g.clip.name + ' s=' + g.clip.s?.toFixed(1)); if (g.clip.name !== last) { last = g.clip.name; log.push('-> ' + last); } }
      a.frame(1 / 60); const st = a.gfx.stats; let brk = ''; if (window.__brk) { const by = {}; a.scene.traverseVisible((o) => { if (!o.isMesh && !o.isSkinnedMesh) return; const g2 = o.geometry, n = ((g2.index ? g2.index.count : g2.attributes.position.count) / 3) | 0; let k = o.name || (o.isSkinnedMesh ? 'skinned' : 'mesh'); k = k.replace(/[0-9]+$/, ''); by[k] = by[k] || [0, 0]; by[k][0]++; by[k][1] += n; }); brk = Object.entries(by).sort((x, y) => y[1][1] - x[1][1]).slice(0, 16).map(([k, v]) => `${k}:${v[0]}/${(v[1] / 1000).toFixed(1)}k`).join(' '); } return { brk, clip: g.clip.name, s: +(g.clip.s ?? g.clip.t).toFixed(1), state: g.state, calls: st.calls, tris: st.tris, log }; }, [Math.max(1, Math.round((T - t) * 60)), mode]);
    t = T; const f = path.join(outDir, `d${seed}_${String(Math.round(T * 10)).padStart(3, '0')}.png`); await p.screenshot({ path: f });
    if (process.env.DN_EVAL) console.log('   eval: ' + JSON.stringify(await p.evaluate(process.env.DN_EVAL)));
    console.log(`${T.toFixed(1)}s ${info.clip} s=${info.s} ${info.state} calls=${info.calls} tris=${(info.tris / 1000).toFixed(0)}k ${info.log.join(' | ')}${info.brk ? '\n   ' + info.brk : ''}`);
  }
  await S.close();
})();
