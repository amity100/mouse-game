// who is seen how close for how long over the whole run (autopilot): node tools/face/seen.cjs [q] [seed]
const { open } = require('../play/serve.cjs');
(async () => {
  const q = process.argv[2] || 'med', seed = process.argv[3] || '1'; const S = await open();
  const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(S.url(`?shot=1&q=${q}&pr=0.4&seed=${seed}`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const r = await p.evaluate(() => {
    const a = window.__app, g = a.game, cam = a.camera; g.startRun(false); const st = {}; let frames = 0;
    for (let i = 0; i < 60 * 240; i++) {
      if (g.state === 'results') break; a.bot(); g.update(1 / 60); frames++; cam.updateMatrixWorld(true);
      const cn = (g.clip && g.clip.name) || '?';
      for (const h of g.people) { if (!h.root.visible || !h.skin.visible) continue; let vis = true; for (let o = h.root.parent; o; o = o.parent) if (!o.visible) vis = false; if (!vis || !h.root.parent) continue;
        const hp = h.headPos(); const d = hp.distanceTo(cam.position); const sp = hp.clone().project(cam); if (sp.z > 1 || Math.abs(sp.x) > 1 || Math.abs(sp.y) > 1) continue;
        const key = h.opt.head; const e = st[key] || (st[key] = { on: 0, hi: 0, d40: 0, d25: 0, d15: 0, min: 1e9, minClip: '', px: 0, maxpx: 0, big: 0, clips: {} });
        const hpx = (3.6 * h.opt.scale * h.opt.headScale / (d * Math.tan(cam.fov * Math.PI / 360))) * 915 / 2;
        e.on++; if (!h.lod) e.hi++; if (d < 40) e.d40++; if (d < 25) e.d25++; if (d < 15) e.d15++; if (hpx > 40) { e.big++; e.clips[cn] = (e.clips[cn] || 0) + 1; } if (d < e.min) { e.min = d; e.minClip = cn; } e.px += hpx; if (hpx > e.maxpx) e.maxpx = hpx;
      } }
    return { frames, st, state: g.state };
  });
  console.log('frames', r.frames, r.state); const rows = Object.entries(r.st).sort((a, b) => b[1].big - a[1].big);
  for (const [k, e] of rows) console.log(k.padEnd(8), `on ${(e.on / 60).toFixed(1)}s hi ${(e.hi / 60).toFixed(1)}s <40 ${(e.d40 / 60).toFixed(1)}s <25 ${(e.d25 / 60).toFixed(1)}s <15 ${(e.d15 / 60).toFixed(1)}s min ${e.min.toFixed(1)} (${e.minClip}) avg ${(e.px / e.on).toFixed(0)}px max ${e.maxpx.toFixed(0)}px  head>40px ${(e.big / 60).toFixed(1)}s ` + JSON.stringify(Object.fromEntries(Object.entries(e.clips).map(([k, v]) => [k, +(v / 60).toFixed(1)]))));
  await S.close();
})();
