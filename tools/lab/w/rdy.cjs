const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const root = path.resolve(process.argv[2]), q = process.argv[3] || '';
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
  const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { console.log('404', p); res.writeHead(404); res.end(); return; } res.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const page = await (await b.newContext({ viewport: { width: 200, height: 420 } })).newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.stack.slice(0, 600))); page.on('console', (m) => console.log('[' + m.type() + ']', m.text().slice(0, 300)));
  await page.goto(`http://localhost:${srv.address().port}/?${q}`); for (let i = 0; i < 8; i++) { await new Promise((r) => setTimeout(r, 4000)); console.log(i, await Promise.race([page.evaluate(() => [window.__ready, !!window.__app, document.body.innerText.slice(0, 80)]), new Promise((r) => setTimeout(() => r('busy'), 3000))])); }
  await b.close(); srv.close();
})();
