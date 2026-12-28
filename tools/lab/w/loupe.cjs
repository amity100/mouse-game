// loupe.cjs <docs> "<query>" "<t1,t2,…>" <out.png> [what: hands|faces|both] [least size in px of a 412 wide screen: 13] : every hand / face the player sees at these moments, cut out of the very same view and drawn large
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, q, t, out, what = 'both', least = '13'] = process.argv.slice(2), root = path.resolve(docs), W = 412, H = 883, C = +(process.env.CELL || 360), COLS = +(process.env.COLS || 7);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=high&pr=1&seed=1&see=all${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 170000 });
  await p.evaluate(() => { if (window.__LENS) window.__LENS.all = true; window.__app.game.startRun(false); });
  let done = 0; const cells = [];
  for (const t1 of t.split(',').map(Number)) {
    const n = Math.round(t1 * 60) - done; done += n;
    const list = await p.evaluate(({ n, W, H, what, least }) => {
      const a = window.__app, g = a.game; for (let i = 0; i < n - 1; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); } if (g.state === 'play') a.bot(); a.frame(1 / 60);
      document.querySelectorAll('#ui > *').forEach((e) => { e.style.display = 'none'; });
      const seen = new Set(), L = [], V = a.camera.position.constructor, cam = a.camera, R = [];
      a.scene.traverseVisible((o) => { if (!o.isSkinnedMesh || o.name === 'rat' || seen.has(o.skeleton)) return; let q = o; while (q) { if (!q.visible) return; q = q.parent; } seen.add(o.skeleton); const by = {}; for (const b of o.skeleton.bones) by[b.name] = b; const name = (o.name || '') + ':' + (o.parent?.name || '');
        for (const [k, bone, dy, r] of [['face', 'head', 1.1, 2.6], ['handL', 'handL', -1.4, 1.9], ['handR', 'handR', -1.4, 1.9]]) { if ((what === 'hands' && k === 'face') || (what === 'faces' && k !== 'face')) continue; const B = by[bone]; if (!B) continue; const c = new V(0, dy, k === 'face' ? .4 : 0).applyMatrix4(B.matrixWorld), v = c.clone().applyMatrix4(cam.matrixWorldInverse); if (v.z > -1.2) continue;
          const s = r / (-v.z * Math.tan(cam.fov * Math.PI / 360)) * H / 2, w = c.clone().project(cam), x = (w.x + 1) / 2 * W, y = (1 - w.y) / 2 * H; if (s * 2 < least || x < -s * .3 || x > W + s * .3 || y < -s * .3 || y > H + s * .3) continue;
          R.push({ name, k, x, y, s, d: -v.z }); } });
      R.sort((p, q) => q.s - p.s); return R; }, { n, W, H, what, least: +least });
    for (const c of list.slice(0, +(process.env.MOST || 14))) {
      await p.evaluate(({ c, W, H, C }) => { const a = window.__app, cam = a.camera, s = Math.min(c.s * 1.15, W * .6), h = 2 * s * H / W; // (a crop as wide as the thing, drawn over the whole screen)
        cam.setViewOffset(W, H, c.x - s, c.y - h / 2, 2 * s, h); cam.updateProjectionMatrix(); const L = a.gfx.look, k = [L.dof, L.speed, L.vig, L.grain]; L.speed = 0; L.vig = 0; L.grain = 0; a.gfx.render(a.scene, cam, 0); a.gfx.render(a.scene, cam, 0); [L.dof, L.speed, L.vig, L.grain] = k; cam.clearViewOffset(); cam.updateProjectionMatrix(); }, { c, W, H, C });
      const buf = await p.screenshot({ clip: { x: 0, y: (H - W) / 2, width: W, height: W } }); cells.push({ buf: buf.toString('base64'), t: `${t1}s ${c.k} ${Math.round(c.s * 2)}px d${Math.round(c.d)} ${c.name.slice(0, 26)}` });
    }
  }
  await b.close(); srv.close();
  if (!cells.length) { console.log('nothing seen'); return; }
  const b2 = await chromium.launch(), rows = Math.ceil(cells.length / COLS), pg = await (await b2.newContext({ viewport: { width: COLS * C, height: rows * C }, deviceScaleFactor: 1 })).newPage();
  await pg.setContent(`<body style="margin:0;background:#000;font:13px sans-serif;color:#fff"><div style="display:grid;grid-template-columns:repeat(${COLS},${C}px)">${cells.map((c) => `<div style="position:relative;width:${C}px;height:${C}px"><img width=${C} height=${C} src="data:image/png;base64,${c.buf}"><span style="position:absolute;left:5px;top:4px;text-shadow:0 0 3px #000,0 0 3px #000">${c.t}</span></div>`).join('')}</div>`);
  await pg.screenshot({ path: out }); await b2.close(); console.log(cells.length, 'cells');
})().catch((e) => { console.error(e); process.exit(1); });
