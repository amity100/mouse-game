// tracks.cjs <docs> <seed> <W> <H> <seconds> <out.json>: the rat's and the lens's way through the game, ten times a second (no pictures)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [,, docs, seed, W, H, secs, out] = process.argv, T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(docs, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }); await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +W, height: +H } });
  p.on('pageerror', (e) => console.log('PAGEERROR', String(e.stack || e).slice(0, 600)));
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=low&pr=1&seed=${seed}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const res = await p.evaluate((secs) => {
    const a = window.__app, g = a.game, R = []; g.startRun(false);
    for (let i = 0; i < secs * 60 && g.state !== 'results'; i++) { if (g.state === 'play') a.bot(); a.step(1 / 60); if (i % 6 === 0) { a.camera.updateMatrixWorld(); const m = g.mouse.root.position, c = a.camera.position, d = new c.constructor(); a.camera.getWorldDirection(d); R.push([+(i / 60).toFixed(2), g.clip?.name, m.x, m.y, m.z, c.x, c.y, c.z, d.x, d.y, d.z].map((v) => typeof v === 'number' ? +v.toFixed(2) : v)); } }
    return R;
  }, +secs);
  fs.writeFileSync(out, JSON.stringify(res)); console.log(res.length, 'samples'); await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
