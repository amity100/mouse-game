// warmcheck.cjs <docs> "<query>" : what the preparation while loading takes, and errors
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, q = '', out] = process.argv.slice(2), root = path.resolve(docs);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const p = await (await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 600))); p.on('console', (m) => { const t = m.text(); if (!/GL Driver|no baked light/.test(t)) console.log(m.type() + ': ' + t.slice(0, 700)); });
  const t0 = Date.now(); await p.goto(`http://localhost:${srv.address().port}/?shot=1&warm=1&pr=0.1&seed=1${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 200000 });
  console.log('ready after', ((Date.now() - t0) / 1000).toFixed(1), 's', JSON.stringify(await p.evaluate(() => { const a = window.__app, r = a.gfx.renderer.info; globalThis.gc?.(); globalThis.gc?.(); return { warmed: a.warmed, programs: r.programs.length, geo: r.memory.geometries, tex: r.memory.textures, heap: Math.round(performance.memory.usedJSHeapSize / 1e6) + 'MB' }; })));
  if (out) await p.screenshot({ path: out }); await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
