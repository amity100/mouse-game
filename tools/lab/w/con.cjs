// con.cjs <docs> "<query>" [wait ms]: what the page says to the console
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [,, docs, query, wait = '6000'] = process.argv, T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.json': 'application/json' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(docs, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); console.log('404', q.url); } else { r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 640, height: 480 } });
  p.on('console', (m) => { const t = m.text(); if (!/GL Driver|GPU stall/.test(t)) console.log(m.type(), t.slice(0, 600)); }); p.on('pageerror', (e) => console.log('PAGEERROR', String(e.stack || e).slice(0, 900)));
  await p.goto(`http://localhost:${srv.address().port}/?${query}`); await p.waitForTimeout(+wait); console.log('tris', await p.evaluate('JSON.stringify(window.__kit||null)').catch((e) => String(e))); await b.close(); srv.close();
})();
