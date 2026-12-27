// frameat.cjs "<query>" "<t1,t2,...>" <outPrefix> [scale=1]   : plays the film on the autopilot (as video.cjs does) and saves one frame at each time (s)
// run from the repo root; serves ./docs. Prints LAP/SIM console lines.
const { chromium } = require('playwright');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [q, times, out, pre] = process.argv.slice(2);      // pre: 'mess' = the lap's mess shown from the first picture
  const root = path.resolve('docs');
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.woff': 'font/woff' };
  const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const page = await (await browser.newContext({ viewport: { width: +(process.env.VW||412), height: +(process.env.VH||915) }, isMobile: !process.env.VW, hasTouch: true, deviceScaleFactor: 1 })).newPage();
  page.on('pageerror', (e) => console.log('[pageerror]', (e.stack || e.message).slice(0, 600)));
  page.on('console', (m) => { const t = m.text(); if (m.type() === 'error' || t.startsWith('LAP')) console.log(t.slice(0, 400)); });
  await page.goto(`http://localhost:${server.address().port}/?shot=1&q=high&pr=1${q}`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  await page.evaluate(() => { if (window.__LENS) window.__LENS.all = true; window.__app.game.startRun(false); });
  if (pre === 'mess') await page.evaluate(() => { const M = window.__lap?.MESS; if (M) { M.tall.visible = M.flat.visible = true; } });
  let done = 0;
  for (const t of times.split(',').map(Number)) {
    const n = Math.round(t * 60) - done; done += Math.max(0, n);
    const info = await page.evaluate((n) => { const a = window.__app, g = a.game; for (let i = 0; i < n - 1; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); } if (g.state === 'play') a.bot(); a.frame(1 / 60); return { clip: g.clip?.name, s: +(g.clip?.s ?? 0).toFixed(1), state: g.state }; }, Math.max(1, n));
    await page.screenshot({ path: `${out}_${t.toFixed(2)}.png` });
    const ex = process.argv[6] ? await page.evaluate((e) => { try { return JSON.stringify(eval(e)); } catch (x) { return String(x); } }, process.argv[6]) : '';
    console.log(t.toFixed(2), JSON.stringify(info), ex);
  }
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
