const { chromium } = require('playwright');
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path');
(async () => {
  const root = path.resolve('docs');
  const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => server.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 412, height: 915 } });
  p.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); });
  await p.goto(`http://localhost:${server.address().port}/${process.argv[2]}`);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  const info = await p.evaluate(() => {
    const a = window.__app, g = a.game, r = (v) => v.toArray().map((x) => +x.toFixed(1));
    return { cam: r(a.camera.position), fov: +a.camera.fov.toFixed(1), mouse: r(g.mouse.root.position), people: g.people.map((h) => ({ head: h.opt.head, pos: r(h.root.position), rot: +h.root.rotation.y.toFixed(2), vis: h.root.visible && h.skin.visible })) };
  });
  console.log(JSON.stringify(info));
  await b.close(); server.close();
})();
