// perf.cjs <docs> "<query>" "<t1,t2,...>" [samples] : where the main thread's time goes and how much is drawn, at those moments of the autopilot's run (the phone's size and settings; the drawing itself is not timed)
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, q, times, N = '40'] = process.argv.slice(2), root = path.resolve(docs);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--js-flags=--expose-gc'] });
  const p = await (await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=high&pr=0.12&seed=1${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  const step = (n) => p.evaluate((n) => { const a = window.__app, g = a.game; for (let i = 0; i < n; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); } }, n);
  await p.evaluate(() => window.__app.game.startRun(false)); let done = 0;
  for (const t of times.split(',').map(Number)) {
    await step(Math.max(0, Math.round(t * 60) - done)); done = Math.round(t * 60) + +N;
    const r = await p.evaluate((N) => {
      const a = window.__app, g = a.game, R = a.gfx.renderer, now = () => performance.now(), T = { bot: 0, game: 0, amb: 0, parts: 0, lights: 0, gfx: 0, mirror: 0, shadow: 0 }; const C = { mirror: [0, 0], shadow: [0, 0], main: [0, 0] };
      const mr = a.gfx.mirror, mo = mr && mr.render.bind(mr), sm = R.shadowMap, so = sm.render.bind(sm), I = R.info.render; let inMirror = false, before = null;
      if (mr) mr.render = (...x) => { const t = now(), c = [I.calls, I.triangles]; mo(...x); T.mirror += now() - t; C.mirror[0] += I.calls - c[0]; C.mirror[1] += I.triangles - c[1]; };
      sm.render = (...x) => { const t = now(), c = [I.calls, I.triangles]; so(...x); T.shadow += now() - t; C.shadow[0] += I.calls - c[0]; C.shadow[1] += I.triangles - c[1]; };
      let worst = 0;
      for (let i = 0; i < N; i++) { let t = now(); const t00 = t; if (g.state === 'play') a.bot(); T.bot += now() - t; t = now(); const dt = g.update(1 / 60) ?? 0; T.game += now() - t; t = now(); a.ambient.update(dt, a.camera.position); T.amb += now() - t; t = now(); a.particles.update(dt); T.parts += now() - t; t = now(); a.lights.update(a.focus, dt, a.camera); T.lights += now() - t; t = now(); a.gfx.render(a.scene, a.camera, 1 / 60); T.gfx += now() - t; C.main[0] += I.calls; C.main[1] += I.triangles; worst = Math.max(worst, now() - t00); }
      if (mr) mr.render = mo; sm.render = so; const o = {}; for (const k in T) o[k] = +(T[k] / N).toFixed(2); o.worst = +worst.toFixed(1); for (const k in C) o['n_' + k] = C[k].map((v) => Math.round(v / N)).join('/'); o.clip = g.clip?.name; o.prog = R.info.programs.length; o.tex = R.info.memory.textures; o.geo = R.info.memory.geometries; return o;
    }, +N);
    console.log(t.toFixed(1).padStart(5), JSON.stringify(r).replace(/"/g, ''));
  }
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
