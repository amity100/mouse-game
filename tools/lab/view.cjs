// view.cjs <docs folder> <out.png> <w> <h> <query> [wait ms] : a still of a viewer page (?people= / ?rat= / ?look=)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [dir, out, w, h, q, wait] = process.argv.slice(2); const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((r, s) => { const p = path.join(dir, decodeURIComponent(r.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); } else { s.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); s.end(d); } }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await (await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 })).newPage();
  pg.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300))); pg.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.text().slice(0, 300)); });
  await pg.goto(`http://localhost:${srv.address().port}/?${q}`); await pg.waitForTimeout(+(wait || 9000)); await pg.screenshot({ path: out, timeout: 120000 }); await b.close(); srv.close(); process.exit(0); });
