// node probe.cjs "<query>" "<t1,t2,..>" "<js expr using a (app), g (game)>"  -> prints the value at each time (run from a dir holding docs)
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const root = path.resolve('docs'), [q, ts, ex] = process.argv.slice(2);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: +(process.env.VW || 200), height: +(process.env.VH || 440) } })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 900)));
  await p.goto(`http://localhost:${srv.address().port}/?shot=1${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await p.evaluate(() => { window.__app.game.startRun(false); window.__tt = 0; });
  for (const t of ts.split(',').map(Number)) { const v = await p.evaluate(([t, ex]) => { const a = window.__app, g = a.game; while (window.__tt < t - 1e-6) { if (g.state === 'play') a.bot(); g.update(1 / 60); window.__tt += 1 / 60; } return JSON.stringify((new Function('a', 'g', 'return ' + ex))(a, g)); }, [t, ex]); console.log(t + ': ' + v); }
  await b.close(); srv.close();
})();
