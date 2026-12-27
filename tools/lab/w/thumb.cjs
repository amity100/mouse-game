// thumb.cjs <folder> <out.jpg> : the title as a card, 1200x630
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const root = path.resolve(process.argv[2]), out = process.argv[3];
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.mp3': 'audio/mpeg', '.txt': 'text/plain', '.webp': 'image/webp' };
  const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const page = await (await b.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })).newPage();
  await page.goto(`http://localhost:${srv.address().port}/?q=high&pr=1.5&seed=1&cold`); await page.waitForFunction(() => window.__app?.game && getComputedStyle(document.getElementById('boot')).display === 'none', null, { timeout: 200000 }); await page.waitForTimeout(9000);
  await page.screenshot({ path: out, type: 'jpeg', quality: 88 }); await b.close(); srv.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
