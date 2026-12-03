// node tools/play/peak.cjs <seeds> [extraQuery] : the whole run on the autopilot at q=high, a frame rendered every 0.1 s: the most draw calls
// and triangles anywhere in the run (perf.cjs samples eight fixed points; this finds the peak), and where they happen
const { open } = require('./serve.cjs');
(async () => {
  const seeds = (process.argv[2] || '1').split(',').flatMap((x) => { const m = x.match(/^(\d+)-(\d+)$/); if (m) { const a = []; for (let i = +m[1]; i <= +m[2]; i++) a.push(i); return a; } return [+x]; });
  const extra = process.argv[3] || ''; const S = await open();
  for (const seed of seeds) {
    const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } });
    await p.goto(S.url(`?shot=1${/[?&]q=/.test(extra) ? '' : '&q=high'}&pr=0.3&seed=${seed}${extra}`));      // (extraQuery '&q=med' / '&q=low': the same run at that quality)
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
    const r = await p.evaluate(() => {
      const a = window.__app, g = a.game; g.startRun(false); const top = [], per = {};
      for (let i = 0; i < 60 * 100; i++) {      // (100 s of sim: the whole run with its 7 s opening and the dining room, up to the end card)
        if (g.state === 'results') break;
        if (g.state === 'play') a.bot();
        const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt);
        if (i % 6 === 0) { a.frame(1 / 60); const st = a.gfx.stats, c = g.clip.name; top.push({ t: +(i / 60).toFixed(1), c, calls: st.calls, tris: st.tris }); per[c] = per[c] || { calls: 0, tris: 0 }; per[c].calls = Math.max(per[c].calls, st.calls); per[c].tris = Math.max(per[c].tris, st.tris); }
      }
      top.sort((x, y) => y.calls - x.calls);
      const tt = top.slice().sort((x, y) => y.tris - x.tris)[0]; return { top: top.slice(0, 5), maxTris: tt.tris, maxAt: `${tt.t}s ${tt.c}`, per };
    });
    console.log(`seed ${seed}: peak calls ${r.top[0].calls} (${r.top.map((x) => `${x.calls}@${x.t}s ${x.c}`).join(', ')}) | peak tris ${r.maxTris} (${r.maxAt}) | per clip ${Object.entries(r.per).map(([k, v]) => `${k} ${v.calls}/${(v.tris / 1000).toFixed(0)}k`).join(', ')}`);
    await p.close();
  }
  await S.close();
})();
