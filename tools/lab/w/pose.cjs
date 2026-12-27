// pose.cjs <docs> <outprefix> "<query>" <t0> <t1> "<js body with p>" ... : plays to t0, adds the js to the rat's override (p = pose), plays on to t1, one picture per js (one page each, 3 at a time)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [,, docs, out, query, t0, t1, ...js] = process.argv, T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(docs, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }); await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const one = async (code, i) => {
    const p = await b.newPage({ viewport: { width: +(process.env.VW || 412), height: +(process.env.VH || 915) } }); p.on('pageerror', (e) => console.log('PAGEERROR', String(e.stack || e).slice(0, 400)));
    await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=high&pr=1${query}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 }); await p.evaluate(() => window.__app.game.startRun(false));
    await p.evaluate(([n0, n1, code]) => { const a = window.__app, g = a.game, step = () => { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); }; for (let i = 0; i < n0; i++) step(); const o = g.mouse.override, f = new Function('p', 'g', code); g.mouse.override = (p) => { o && o(p); f(p, g); }; for (let i = n0; i < n1 - 1; i++) step(); if (g.state === 'play') a.bot(); a.frame(1 / 60); }, [Math.round(t0 * 60), Math.round(t1 * 60), code]);
    await p.screenshot({ path: `${out}_${i}.png` }); await p.close();
  };
  for (let i = 0; i < js.length; i += 3) await Promise.all(js.slice(i, i + 3).map((c, k) => one(c, i + k))); await b.close(); srv.close();
})();
