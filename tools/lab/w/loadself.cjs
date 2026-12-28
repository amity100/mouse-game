// loadself.cjs <unminified docs> "<query>" <function> [top] : inside one function of the loading (slices, Game, warm …): which functions take the time themselves, with the line of the bundle
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, q = '', inside = 'slices', top = '45'] = process.argv.slice(2), root = path.resolve(docs);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 200, height: 420 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage(); p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  const cdp = await p.context().newCDPSession(p); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&cold=1&pr=0.05&seed=1${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 200000 });
  const { profile } = await cdp.send('Profiler.stop'), src = fs.readFileSync(path.join(root, 'assets', fs.readdirSync(path.join(root, 'assets')).find((f) => /^index-.*js$/.test(f))), 'utf8').split('\n');
  const N = new Map(profile.nodes.map((n) => [n.id, n])), par = new Map(); for (const n of profile.nodes) for (const c of n.children || []) par.set(c, n.id);
  const self = new Map(); let all = 0; profile.samples.forEach((id, i) => { let q = id, ok = false; for (; q; q = par.get(q)) if (N.get(q).callFrame.functionName === inside) { ok = true; break; } if (!ok) return; const d = profile.timeDeltas[i] / 1000, c = N.get(id).callFrame, k = (c.functionName || '(anon)') + ':' + (c.lineNumber + 1); all += d; self.set(k, (self.get(k) || 0) + d); });
  console.log(inside, Math.round(all), 'ms'); for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, +top)) console.log(String(Math.round(v)).padStart(5), k.padEnd(34), (src[+k.split(':').pop() - 1] || '').trim().slice(0, 130));
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
