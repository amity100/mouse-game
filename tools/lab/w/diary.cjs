// diary.cjs <docs> "<query>" <seconds> : a page with a make-believe store: what the game would write down about its own speed
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const root = path.resolve(process.argv[2]), q = process.argv[3] || '', secs = +(process.argv[4] || 40);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.mp3': 'audio/mpeg', '.txt': 'text/plain', '.webp': 'image/webp' };
  const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await (await b.newContext({ viewport: { width: 412, height: 883 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
  await page.addInitScript(() => { window.__docs = []; window.claude = { use: async (n) => { await new Promise((r) => setTimeout(r, 1200)); return n === 'db' ? { collection: () => ({ limit: () => ({ get: async () => ({ docs: [] }) }) }), doc: (p) => ({ set: async (d) => { await new Promise((r) => setTimeout(r, 150)); window.__docs.push([p, JSON.parse(JSON.stringify(d))]); } }) } : null; } }; });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message)); page.on('console', (m) => { const t = m.text(); if (m.type() === 'error') console.log('[' + m.type() + ']', t.slice(0, 300)); });
  await page.goto(`http://localhost:${srv.address().port}/${q}`); await page.waitForFunction(() => window.__app?.game && getComputedStyle(document.getElementById('boot')).display === 'none', null, { timeout: 200000 }); await page.waitForTimeout(1500);
  await page.mouse.click(206, 600); await page.waitForTimeout(secs * 1000); await page.evaluate(() => window.__app.game.setPause(true)); await page.waitForTimeout(4000);
  const d = await page.evaluate(() => window.__docs); console.log('writes ' + d.length + ': ' + d.map((x) => x[0] + ' ' + x[1].why).join(', ')); console.log(JSON.stringify(d.at(-1)?.[1], null, 1)); await b.close(); srv.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
