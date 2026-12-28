// loadtree.cjs <unminified docs> "<query>" [least ms] [depth] : the loading as a tree of calls (main thread): what takes how long
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, q = '', top = '40'] = process.argv.slice(2), root = path.resolve(docs);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage(); p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  const cdp = await p.context().newCDPSession(p); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start'); const t0 = Date.now();
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&warm=1&pr=0.05&seed=1${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 200000 }); const T = (Date.now() - t0) / 1000;
  const { profile } = await cdp.send('Profiler.stop'); const by = new Map(profile.nodes.map((n) => [n.id, n])), par = new Map(); for (const n of profile.nodes) for (const c of n.children || []) par.set(c, n.id);
  const least = +(process.argv[4] || 250), deep = +(process.argv[5] || 12), nodes = new Map(profile.nodes.map((n) => [n.id, { name: `${n.callFrame.functionName || '(anon)'}:${n.callFrame.lineNumber + 1}`, kids: n.children || [], self: 0 }]));
  profile.samples.forEach((id, i) => { nodes.get(id).self += profile.timeDeltas[i] / 1000; });
  const sum = (id) => { const n = nodes.get(id); return n.all ?? (n.all = n.self + n.kids.reduce((s, k) => s + sum(k), 0)); };
  console.log('ready after', T.toFixed(1), 's'); const rootId = profile.nodes[0].id; sum(rootId);
  const show = (id, d) => { const n = nodes.get(id); if (n.all < least || d > deep || /idle/.test(n.name)) return; console.log(' '.repeat(d * 2) + n.name + ' ' + Math.round(n.all) + (n.self > least / 3 ? ' (self ' + Math.round(n.self) + ')' : '')); n.kids.slice().sort((a, b) => sum(b) - sum(a)).forEach((k) => show(k, d + 1)); }; show(rootId, 0);
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
