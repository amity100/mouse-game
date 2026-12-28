// cams.cjs <docs> "<query>" <t> <out prefix> "x,y,z,tx,ty,tz,fov;..." "<js 1>;;<js 2>;;...": plays to the moment t, then looks at it through fixed cameras in the game's own light, once per piece of js (changes add up)
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, q, t, out, cams, js = '0'] = process.argv.slice(2), root = path.resolve(docs);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: +(process.env.VW || 640), height: +(process.env.VH || 480) }, deviceScaleFactor: 1 })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=high&pr=1${/seed=/.test(q) ? '' : '&seed=1'}${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await p.evaluate((t) => { if (window.__LENS) window.__LENS.all = true; const a = window.__app, g = a.game; g.startRun(false); for (let i = 0; i < t * 60 - 1; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); } a.bot(); a.frame(1 / 60); document.querySelectorAll('#ui > *').forEach((e) => { e.style.display = 'none'; }); }, +t);
  let i = 0; for (const c of js.split(';;')) { const r = await p.evaluate((c) => { const a = window.__app, g = a.game, L = a.gfx.look; try { const r = eval(c); return typeof r === 'object' ? JSON.stringify(r) : String(r); } catch (e) { return String(e); } }, c); console.log(i, (r || '').slice(0, 600));
    let k = 0; for (const m of cams.split(';')) { await p.evaluate((m) => { const a = window.__app, k = a.camera, v = m.split(',').map(Number); k.near = 0.6; k.far = 900; k.position.set(v[0], v[1], v[2]); k.up.set(0, 1, 0); k.lookAt(v[3], v[4], v[5]); k.fov = v[6]; k.updateProjectionMatrix(); k.updateMatrixWorld(); a.gfx.look.dof = 0; a.gfx.look.speed = 0; a.gfx.look.vig = 0;
        for (const h of a.game.people) if (h.skin) h.skin.visible = true; for (let j = 0; j < 3; j++) { a.lights.update(a.focus, 1); } for (const h of a.game.people) if (h.update) { try { h.pickLod && h.pickLod(k); } catch (e) {} } a.gfx.render(a.scene, a.camera, 1 / 60); a.gfx.render(a.scene, a.camera, 1 / 60); }, m); await p.screenshot({ path: `${out}_${i}_${k++}.png` }); } i++; }
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
