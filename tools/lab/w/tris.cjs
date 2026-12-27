// tris.cjs <docs> "<query>" "<t1,t2,...>" [top] : how many triangles each thing costs, per pass (picture / mirror / shadow), at those moments of the autopilot's run on a phone
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, q, times, top = '16'] = process.argv.slice(2), root = path.resolve(docs);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=high&pr=0.12&seed=1${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  const step = (n) => p.evaluate((n) => { const a = window.__app, g = a.game; for (let i = 0; i < n; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); } }, n);
  await p.evaluate(() => window.__app.game.startRun(false)); let done = 0;
  for (const t of times.split(',').map(Number)) {
    await step(Math.max(0, Math.round(t * 60) - done)); done = Math.round(t * 60);
    const r = await p.evaluate((top) => {
      const a = window.__app, g = a.game, R = a.gfx.renderer, gl = R.getContext(), LF = window.__LF; const by = { picture: new Map(), mirror: new Map(), shadow: new Map() }, sum = { picture: 0, mirror: 0, shadow: 0 }, calls = { picture: 0, mirror: 0, shadow: 0 };
      const o0 = R.renderBufferDirect; let n = 0; const keep = {}; for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) { keep[k] = gl[k]; gl[k] = function (...x) { n += k === 'drawArrays' ? x[2] / 3 : k === 'drawElements' ? x[1] / 3 : k === 'drawArraysInstanced' ? x[2] / 3 * x[3] : x[1] / 3 * x[4]; return keep[k].apply(gl, x); }; }
      R.renderBufferDirect = function (cam, sc, geo, mat, ob, gr) { n = 0; o0.call(R, cam, sc, geo, mat, ob, gr); const pass = cam.isOrthographicCamera ? (cam === a.gfx.qc || !sc ? 'shadow' : 'shadow') : LF.uPass.value > 0.5 ? 'mirror' : 'picture'; let nm = ob.name || ''; for (let q = ob.parent; q && !nm; q = q.parent) nm = q.name ? q.name + '/' : ''; nm = (ob.isSkinnedMesh ? 'S:' : ob.isInstancedMesh ? 'I:' : '') + (nm || ob.type); if (n > 2) { sum[pass] += n; calls[pass]++; const e = by[pass].get(nm) || [0, 0]; e[0] += n; e[1]++; by[pass].set(nm, e); } };
      a.gfx.render(a.scene, a.camera, 1 / 60); R.renderBufferDirect = o0; for (const k in keep) delete gl[k];
      const f = (m) => [...m].sort((a, b) => b[1][0] - a[1][0]).slice(0, top).map(([k, v]) => k + ' ' + (v[0] / 1000).toFixed(1) + 'k' + (v[1] > 1 ? 'x' + v[1] : '')).join(', ');
      return g.clip?.name + '\n' + Object.keys(by).map((k) => '   ' + k.padEnd(8) + (sum[k] / 1000).toFixed(0) + 'k in ' + calls[k] + ': ' + f(by[k])).join('\n');
    }, +top);
    console.log(t.toFixed(1).padStart(5) + ' ' + r);
  }
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
