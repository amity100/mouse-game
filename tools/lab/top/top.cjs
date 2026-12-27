// plan views: node top.cjs <out> <t> "x,y,z,tx,ty,tz,fov;..." [w] [h]
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const root = path.resolve('docs'), [out, t, cams, w = 1100, h = 620, q = ''] = process.argv.slice(2);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=high&pr=1&seed=1${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await p.evaluate((t) => { const a = window.__app, g = a.game; g.startRun(false); for (let i = 0; i < t * 60; i++) { if (g.state === 'play') a.bot(); g.update(1 / 60); } document.querySelectorAll('#ui > *').forEach((e) => { e.style.display = 'none'; }); }, +t);
  let i = 0; for (const c of cams.split(';')) { await p.evaluate((c) => { const a = window.__app, k = a.camera, v = c.split(',').map(Number); k.near = 1; k.far = 900; k.position.set(v[0], v[1], v[2]); k.up.set(0, v[3] === v[0] && v[5] === v[2] ? 0 : 1, v[3] === v[0] && v[5] === v[2] ? -1 : 0); k.lookAt(v[3], v[4], v[5]); k.fov = v[6]; if (v[7] !== undefined) { k.near = v[7]; } k.updateProjectionMatrix(); k.updateMatrixWorld(); a.gfx.look.dof = 0; a.gfx.look.speed = 0; a.gfx.look.vig = 0; a.gfx.look.exposure = 1.7; for (const h of a.game.people) if (h.skin) h.skin.visible = true; const f = a.scene.fog; if (f) { f.density = 0; } a.gfx.render(a.scene, a.camera, 1 / 60); a.gfx.render(a.scene, a.camera, 1 / 60); }, c); await p.waitForTimeout(100); await p.screenshot({ path: `${out}_${i++}.png` }); }
  await b.close(); srv.close();
})();
