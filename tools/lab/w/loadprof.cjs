// prof.cjs <docs built with --minify false> "<query>" "<t1,t2,...>" [frames] [top] : which functions take the main thread's time (self time per frame), at those moments
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, q, times, N = '120', TOP = '28'] = process.argv.slice(2), root = path.resolve(docs);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  const cdp = await p.context().newCDPSession(p); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  await cdp.send("Profiler.start"); await p.goto(`http://localhost:${srv.address().port}/?q=high&pr=0.12&seed=1${q}`); await p.waitForFunction(() => window.__ready === true || window.__app?.game && document.getElementById("boot")?.dataset.off, null, { timeout: 200000 }); const { profile } = await cdp.send("Profiler.stop"); { const self = new Map(), tot = new Map(), dt = profile.timeDeltas, by = new Map(profile.nodes.map((n) => [n.id, n])), par = new Map(); for (const n of profile.nodes) for (const c of n.children || []) par.set(c, n.id); const key = (n) => `${n.callFrame.functionName || "(anon)"}:${n.callFrame.lineNumber + 1}`; profile.samples.forEach((id, i) => { const d = dt[i] / 1000, n = by.get(id); self.set(key(n), (self.get(key(n)) || 0) + d); const seen = new Set(); for (let q = id; q; q = par.get(q)) { const k = key(by.get(q)); if (!seen.has(k)) { seen.add(k); tot.set(k, (tot.get(k) || 0) + d); } } }); const L = (m) => [...m].sort((a, b) => b[1] - a[1]).slice(0, 60).map(([k, v]) => `${v.toFixed(0)} ${k}`), A = L(self), B = L(tot); for (let i = 0; i < 60; i++) console.log((A[i] || "").padEnd(50) + (B[i] || "")); console.log(await p.evaluate(() => JSON.stringify(window.__app.diary?.marks || window.__app.warmed || null))); } await b.close(); srv.close(); return;
  await p.evaluate(() => { if (window.__LENS) window.__LENS.all = true; window.__app.game.startRun(false); }); let done = 0;
  const run = (n, draw) => p.evaluate(({ n, draw }) => { const a = window.__app, g = a.game; const t0 = performance.now(); for (let i = 0; i < n; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt, a.camera); if (draw) a.gfx.render(a.scene, a.camera, 1 / 60); } return performance.now() - t0; }, { n, draw });
  for (const t of times.split(',').map(Number)) {
    const n = Math.max(0, Math.round(t * 60) - done); await run(n, false); await run(20, true); done += n + 20;
    await cdp.send('Profiler.start'); const ms = await run(+N, true); done += +N; const { profile } = await cdp.send('Profiler.stop');
    const self = new Map(), dt = profile.timeDeltas, by = new Map(profile.nodes.map((n) => [n.id, n])), par = new Map(); for (const n of profile.nodes) for (const c of n.children || []) par.set(c, n.id);
    const key = (n) => `${n.callFrame.functionName || '(anon)'}:${n.callFrame.lineNumber + 1}`, tot = new Map(); let all = 0;
    profile.samples.forEach((id, i) => { const n = by.get(id), d = dt[i] / 1000; all += d; self.set(key(n), (self.get(key(n)) || 0) + d); const seen = new Set(); for (let q = id; q; q = par.get(q)) { const k = key(by.get(q)); if (!seen.has(k)) { seen.add(k); tot.set(k, (tot.get(k) || 0) + d); } } });
    console.log(`== t ${t} clip ${await p.evaluate(() => window.__app.game.clip?.name)}: ${(ms / N).toFixed(2)} ms per frame`);
    const L = (m) => [...m].sort((a, b) => b[1] - a[1]).slice(0, +TOP).map(([k, v]) => `${(v / N).toFixed(3)} ${k}`);
    const A = L(self), B = L(tot); for (let i = 0; i < A.length; i++) console.log(('self ' + A[i]).padEnd(58) + 'total ' + (B[i] || ''));
  }
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
