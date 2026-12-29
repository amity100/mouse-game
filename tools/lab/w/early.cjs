// early.cjs <docs> : how many shader programs are asked for before the first picture, and how many more after it (each of those stops a phone)
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const root = path.resolve(process.argv[2]), mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), p = await (await b.newContext({ viewport: { width: 384, height: 684 }, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 500))); p.on('console', (m) => { if (/warm:|shaders:|fallback|error/i.test(m.text())) console.log(m.text().slice(0, 300)); });
  await p.addInitScript(() => { const P = WebGL2RenderingContext.prototype, L = window.__links = []; const g = P.getExtension; P.getExtension = function (n) { return g.call(this, n) || (n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x8B82 } : null); }; const l = P.linkProgram; P.linkProgram = function (x) { L.push(Math.round(performance.now())); return l.call(this, x); }; const d = P.drawElements; P.drawElements = function (...a) { window.__first ??= Math.round(performance.now()); return d.apply(this, a); }; });
  await p.goto(`http://localhost:${srv.address().port}/?pr=0.3`); await p.waitForFunction(() => window.__app?.warmed && document.getElementById('boot')?.dataset.off, null, { timeout: 250000 });
  console.log(await p.evaluate(() => JSON.stringify({ marks: __app.diary.marks, first: __first, links: __links, n: __links.length, warm: __app.warmed })));
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
