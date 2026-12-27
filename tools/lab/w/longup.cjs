// longup.cjs <docs> "<query>" <seconds> [ms] : plays without drawing; every update that takes longer than [ms] is found again and its heaviest functions are listed
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, q, secs, TH = '8'] = process.argv.slice(2), root = path.resolve(docs);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  const cdp = await p.context().newCDPSession(p); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 300 });
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=low&pr=0.05&seed=1${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await p.evaluate(() => { window.__app.game.startRun(false); window.__long = []; }); await cdp.send('Profiler.start');
  await p.evaluate(({ N, TH }) => { const a = window.__app, g = a.game; for (let i = 0; i < N; i++) { const c = g.clip?.name, t = performance.now(); if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt, a.camera); a.scene.updateMatrixWorld(); const d = performance.now() - t; if (d > TH) window.__long.push([i / 60, d, c, g.clip?.name, t]); } }, { N: Math.round(+secs * 60), TH: +TH });
  const base = await p.evaluate(() => [performance.now(), window.__long]), { profile } = await cdp.send('Profiler.stop');
  const by = new Map(profile.nodes.map((n) => [n.id, n])), par = new Map(); for (const n of profile.nodes) for (const c of n.children || []) par.set(c, n.id);
  let us = profile.startTime; const T = profile.timeDeltas.map((d) => (us += d)), end = profile.endTime; const off = end / 1000 - base[0];      // (page clock -> profiler clock, to about a millisecond)
  const key = (n) => `${n.callFrame.functionName || '(anon)'}:${n.callFrame.lineNumber + 1}`;
  for (const [t, d, c0, c1, at] of base[1]) { const tot = new Map(), lo = (at + off) * 1000, hi = (at + d + off) * 1000; profile.samples.forEach((id, i) => { if (T[i] < lo || T[i] > hi) return; const dd = profile.timeDeltas[i] / 1000, seen = new Set(); for (let q = id; q; q = par.get(q)) { const k = key(by.get(q)); if (!seen.has(k)) { seen.add(k); tot.set(k, (tot.get(k) || 0) + dd); } } }); console.log(`${t.toFixed(2)} ${d.toFixed(1)} ms ${c0}${c1 !== c0 ? '>' + c1 : ''}: ` + [...tot].filter(([k]) => !/^\(root|^\(anon\):1$|^evaluate/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => k + ' ' + v.toFixed(1)).join(', ')); }
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
