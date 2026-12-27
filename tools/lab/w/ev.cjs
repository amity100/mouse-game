// ev.cjs <docs> "<query>" "<js>": build the game, print the value of an expression in the page
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [,, docs, query = '', js] = process.argv, T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(docs, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }); await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 120, height: 200 } });
  p.on('pageerror', (e) => console.log('PAGEERROR', String(e.stack || e).slice(0, 600)));
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=low&pr=1&${query}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 100000 });
  console.log(JSON.stringify(await p.evaluate(js), null, 0)); await b.close(); srv.close();
})();
