// Dev tool: serve docs/ and take phone-sized screenshots of the game at given debug URLs.
//   node tools/shot.cjs out_dir "name=?query" ...   [--dpr=1] [--w=412] [--h=915]
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
(async () => {
const args = process.argv.slice(2);
const flags = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const rest = args.filter((a) => !a.startsWith('--'));
const outDir = rest.shift();
const root = path.resolve('docs');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
  await new Promise((r) => server.listen(0, r));
const port = server.address().port;
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({
  viewport: { width: +(flags.w || 412), height: +(flags.h || 915) },
  deviceScaleFactor: +(flags.dpr || 1), hasTouch: true, isMobile: true,
});
let failed = false;
for (const spec of rest) {
  const eq = spec.indexOf('=');
  const name = spec.slice(0, eq), query = spec.slice(eq + 1);
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning' || flags.log) logs.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => { logs.push('[pageerror] ' + (e.stack || e.message)); });
  const t0 = Date.now();
  await page.goto(`http://localhost:${port}/${query}`);
  try {
    await page.waitForFunction(() => window.__ready === true, null, { timeout: +(flags.timeout || 120000) });
  } catch (e) { logs.push('[timeout] page never became ready'); failed = true; }
  const info = await page.evaluate(() => window.__info || null);
  await page.screenshot({ path: path.join(outDir, name + '.png') });
  console.log(`${name}: ${Date.now() - t0}ms ${info ? JSON.stringify(info) : ''}`);
  for (const l of logs.slice(0, 12)) console.log('   ' + l.slice(0, 600));
  if (logs.some((l) => l.startsWith('[pageerror]'))) failed = true;
  await page.close();
}
await browser.close(); server.close();
process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
