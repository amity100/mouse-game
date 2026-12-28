// alloc.cjs <unminified docs> "<query>" "<t1,t2,…>" [pictures] : who makes garbage while the game runs (kB per picture, by function) - what the phone has to stop for
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, q, times, F = '120'] = process.argv.slice(2), root = path.resolve(docs), mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), p = await (await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true })).newPage();
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=high&pr=0.1&seed=1${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 150000 }); const c = await p.context().newCDPSession(p); let at = 0;
  const run = (n, draw) => p.evaluate(({ n, draw }) => { const a = window.__app, g = a.game; for (let i = 0; i < n; i++) { if (g.state === 'play') a.bot(); a.step(1 / 60); if (draw) a.gfx.render(a.scene, a.camera, 1 / 60); } return g.clip?.name; }, { n, draw });
  for (const t of times.split(',').map(Number)) {
    await run(Math.max(0, Math.round((t - at) * 60) - 10), false); await run(10, true); await c.send('HeapProfiler.startSampling', { samplingInterval: 2048, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); const name = await run(+F, true); const { profile } = await c.send('HeapProfiler.stopSampling'); at = t + F / 60;
    const by = {}; let all = 0; (function walk(n) { const k = (n.callFrame.functionName || '(anon)') + ':' + n.callFrame.lineNumber; by[k] = (by[k] || 0) + n.selfSize; all += n.selfSize; n.children.forEach(walk); })(profile.head);
    console.log(`== t ${t} ${name}: ${(all / F / 1024).toFixed(1)} kB per picture`); for (const [k, v] of Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 16)) console.log('  ' + (v / F / 1024).toFixed(2).padStart(7), k);
  }
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
