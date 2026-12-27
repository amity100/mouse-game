// phonelook.cjs <docs> "<query>" <t> <out prefix> "<k1,k2,...>" [dpr] : the picture exactly as a phone gets it (two points to the pixel, its own settings), at several drawn sizes (k: share of the biggest one). k "x" = as it is (for older builds)
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, q, t, out, ks = '1', dpr = '2'] = process.argv.slice(2), root = path.resolve(docs);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: +(process.env.VW || 412), height: +(process.env.VH || 883) }, deviceScaleFactor: +dpr, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=high&pr=${dpr}&seed=1${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 170000 });
  await p.evaluate(() => { if (window.__LENS) window.__LENS.all = true; window.__app.game.startRun(false); });
  if (process.env.LEAN) await p.evaluate((n) => { const Q = window.__app.quality; Q.locked = false; for (let i = 0; i < n; i++) Q.lighten(); }, +process.env.LEAN);
  const H = (process.env.HH || '').split(',').filter(Boolean).map(Number);
  let i = 0, done = 0; for (const t1 of t.split(',').map(Number)) {
    const n = Math.round(t1 * 60) - done; done += n; await p.evaluate((n) => { const a = window.__app, g = a.game; for (let i = 0; i < n - 1; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); } if (g.state === 'play') a.bot(); a.frame(1 / 60); }, n);
    if (H.length) await p.evaluate((h) => { const a = window.__app; a.quality.set(h / innerHeight); }, H[Math.min(H.length - 1, i)]);
    for (const k of (H.length ? 'x' : ks).split(',')) { await p.evaluate((k) => { const a = window.__app; if (k !== 'x') a.gfx.scale(+k); a.gfx.render(a.scene, a.camera, 0); a.gfx.render(a.scene, a.camera, 0); }, k); await p.screenshot({ path: `${out}_${i++}.png` }); }
  }
  console.log(t, JSON.stringify(await p.evaluate(() => { const a = window.__app, g = a.gfx; return { clip: a.game.clip?.name, w: g.w, h: g.h, cfg: g.cfg, mirror: g.mirror?.rt?.width }; })));
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
