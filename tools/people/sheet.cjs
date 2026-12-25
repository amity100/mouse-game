// node sheet.cjs <folder of the built game> <out.png> <spec.json | -> : contact sheets of the people through the viewer (?people=..., src/world/peopleview.js)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
(async () => {
  const [dir, out, spec] = process.argv.slice(2), S = JSON.parse(spec === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(spec, 'utf8'));
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }, srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 480, height: 640 } }), log = [];
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') log.push(m.text().slice(0, 900)); }); p.on('pageerror', (e) => log.push('ERROR ' + e.stack.slice(0, 900)));
  try {
    await p.goto(`http://localhost:${srv.address().port}/?people=${S.first || 'waiterA'}&nogame=1&shot=1&q=high&pr=1${S.query || ''}`); await p.waitForFunction('window.__ready', null, { timeout: 180000 });
    const u = await p.evaluate((s) => window.sheet(s), S); fs.writeFileSync(out, Buffer.from(u.split(',')[1], 'base64')); console.log('wrote', out, JSON.stringify(await p.evaluate('window.__tris')));
  } catch (e) { console.log('FAILED', e.message.slice(0, 500)); process.exitCode = 1; }
  if (log.length) console.log([...new Set(log)].slice(0, 12).join('\n')); await b.close(); srv.close();
})();
