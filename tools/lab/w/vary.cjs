// vary.cjs <docs> "<query>" <t> <out prefix> "<js 1>;;<js 2>;;..." : plays to the moment t, then draws that same frame again and again, each time after one more piece of js (a = app, g = game, L = look). VW, VH: size; TITLE=1: the title picture instead of a run
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, q, t, out, js] = process.argv.slice(2), root = path.resolve(docs);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: +(process.env.VW || 412), height: +(process.env.VH || 915) }, deviceScaleFactor: 1 })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=high&pr=1${/seed=/.test(q) ? '' : '&seed=1'}${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await p.evaluate(([t, title]) => { if (window.__LENS) window.__LENS.all = true; const a = window.__app, g = a.game; if (title) { g.showTitle(); document.querySelector('#ui')?.style.setProperty('display', 'none'); } else g.startRun(false); for (let i = 0; i < t * 60 - 1; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); } if (!title) a.bot(); a.frame(1 / 60); }, [+t, !!process.env.TITLE]);
  let i = 0; for (const c of js.split(';;')) { const r = await p.evaluate((c) => { const a = window.__app, g = a.game, L = a.gfx.look; let r; try { r = eval(c); } catch (e) { r = String(e); } a.gfx.render(a.scene, a.camera, 1 / 60); return typeof r === 'object' ? JSON.stringify(r) : String(r); }, c); await p.screenshot({ path: `${out}_${i}.png` }); console.log(i++, (r || "").slice(0, +(process.env.LONG || 700))); }
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
