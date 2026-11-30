// film.cjs <outDir> [step=0.3] [query extra] : play the WHOLE film on the autopilot at true pacing and save a frame every <step> seconds of viewing time
const { chromium } = require('playwright');
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path');
(async () => {
  const out = process.argv[2], step = +(process.argv[3] || 0.3), extra = process.argv[4] || '';
  const root = path.resolve('docs');
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff' };
  const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => server.listen(0, r));
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 400)));
  await p.goto(`http://localhost:${server.address().port}/?shot=1&q=high&pr=1${extra}`);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await p.screenshot({ path: path.join(out, 'f000_title.png') });
  await p.evaluate(() => { const a = window.__app; a.game.startRun(false); });
  const n = Math.round(step * 60); const list = [];
  for (let i = 1; i < 400; i++) {
    const info = await p.evaluate((n) => {
      const a = window.__app, g = a.game;
      for (let k = 0; k < n - 1; k++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); }
      if (g.state === 'play') a.bot(); a.frame(1 / 60);
      return { state: g.state, clip: g.clip?.name, v: g.clip ? +(g.clip.s ?? g.clip.t).toFixed(1) : 0, ts: +g.timeScale.toFixed(2), fails: g.fails };
    }, n);
    const name = `f${String(i).padStart(3, '0')}_${info.clip}`;
    await p.screenshot({ path: path.join(out, name + '.png') });
    list.push(`${(i * step).toFixed(1)}s ${info.clip} ${info.v} ts=${info.ts} ${info.state}`);
    if (info.state === 'results') break;
  }
  fs.writeFileSync(path.join(out, 'list.txt'), list.join('\n'));
  console.log('frames', list.length, 'last', list[list.length - 1]);
  await b.close(); server.close();
})();
