// profone.cjs <docs> "<query>" <t0> <t1> [top] : profile of everything between two moments of the run (drawing every picture), heaviest call paths first
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, q, T0, T1, TOP = '40'] = process.argv.slice(2), root = path.resolve(docs);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  const cdp = await p.context().newCDPSession(p); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=high&pr=0.12&seed=1${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await p.evaluate(() => { window.__app.game.startRun(false); });
  const run = (n, draw) => p.evaluate(({ n, draw }) => { const a = window.__app, g = a.game; for (let i = 0; i < n; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt, a.camera); if (draw) a.gfx.render(a.scene, a.camera, 1 / 60); } }, { n, draw });
  await run(Math.round(+T0 * 60), false); await run(2, true);
  await cdp.send('Profiler.start'); await run(Math.round((+T1 - +T0) * 60), true); const { profile } = await cdp.send('Profiler.stop');
  const dt = profile.timeDeltas, by = new Map(profile.nodes.map((n) => [n.id, n])), par = new Map(); for (const n of profile.nodes) for (const c of n.children || []) par.set(c, n.id);
  const key = (n) => `${n.callFrame.functionName || '(anon)'}:${n.callFrame.lineNumber + 1}`, tot = new Map(), self = new Map(); let all = 0;
  profile.samples.forEach((id, i) => { const d = dt[i] / 1000; all += d; const k0 = key(by.get(id)); self.set(k0, (self.get(k0) || 0) + d); const seen = new Set(); for (let q = id; q; q = par.get(q)) { const k = key(by.get(q)); if (!seen.has(k)) { seen.add(k); tot.set(k, (tot.get(k) || 0) + d); } } });
  const L = (m) => [...m].sort((a, b) => b[1] - a[1]).slice(0, +TOP).map(([k, v]) => `${v.toFixed(1)} ${k}`), A = L(self), B = L(tot);
  for (let i = 0; i < A.length; i++) console.log(('self ' + A[i]).padEnd(58) + 'total ' + (B[i] || ''));
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
