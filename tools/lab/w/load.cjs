// load.cjs <docs> "<query>" [parallel] : how long each part of the loading takes here; with "parallel" the early shader translation is forced, and it is told how many programs were made early and how many of them were really used
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, q = '', par] = process.argv.slice(2), root = path.resolve(docs);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg', '.txt': 'text/plain' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 384, height: 684 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 600))); p.on('console', (m) => { if (/error|warm:|shaders:|fallback/i.test(m.text())) console.log(m.text().slice(0, 300)); });
  if (par) await p.addInitScript(() => { const g = WebGL2RenderingContext.prototype.getExtension; WebGL2RenderingContext.prototype.getExtension = function (n) { return g.call(this, n) || (n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x8B82 } : null); }; });
  await p.goto(`http://localhost:${srv.address().port}/?pr=0.3${q}`);
  await p.waitForFunction(() => window.__app?.warmed && document.getElementById('boot')?.dataset.off, null, { timeout: 250000 });
  console.log(await p.evaluate(() => { const a = __app, i = a.gfx.renderer.info; return JSON.stringify({ marks: a.diary?.marks, warm: a.warmed, programs: i.programs.length, unused: i.programs.filter((x) => x.usedTimes === 0).length, early: a._early }); }));
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
