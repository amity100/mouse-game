// pops.cjs <docs> <seed> <W> <H> [extra query] : plays the whole game (autopilot, no picture) and lists every PERSON who appears or disappears while he is inside the picture without a cut (his figure on or off from one step
// to the next, the lens not jumping): when, who, how tall (share of the picture's height), where in the picture, and whether the rule that keeps people from standing before the lens did it (story.js: _lensHid)
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const root = path.resolve(process.argv[2]), seed = process.argv[3] || '1', W = +(process.argv[4] || 384), H = +(process.argv[5] || 684), q = process.argv[6] || '', least = +(process.argv[7] || 0.08);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
  const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const page = await (await b.newContext({ viewport: { width: W, height: H } })).newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${srv.address().port}/?sim=0,0&shot=1&see=all&seed=${seed}${q}`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const out = await page.evaluate(() => {
    const app = window.__app, g = app.game, cam = app.camera, V3 = cam.position.constructor, A = new V3(), res = [], was = new Map(), lp = new V3(), ld = new V3(), d2 = new V3(); g.startRun(false); let play = 0;
    const on = (h) => { let v = h.root.visible; for (let q = h.root.parent; v && q; q = q.parent) if (!q.visible) v = false; return v; };
    const box = (h) => { let x0 = 9, x1 = -9, y0 = 9, y1 = -9, n = 0; for (const k of ['head', 'chest', 'hips', 'handL', 'handR', 'kneeL', 'kneeR', 'ankleL', 'ankleR']) { h.B[k].getWorldPosition(A); if (k === 'head') A.y += 3.5; A.applyMatrix4(cam.matrixWorldInverse); if (A.z > -0.5) continue; A.applyMatrix4(cam.projectionMatrix); n++; x0 = Math.min(x0, A.x); x1 = Math.max(x1, A.x); y0 = Math.min(y0, A.y); y1 = Math.max(y1, A.y); } return n < 3 || x1 < -1 || x0 > 1 || y1 < -1 || y0 > 1 ? null : [(y1 - y0) / 2, x0, x1]; };
    for (let i = 0; i < 60 * 260; i++) {
      if (g.state === 'results') break; app.bot(); const dt = g.update(1 / 60) ?? 0; app.lights.update?.(app.focus, dt, cam); if (g.state !== 'play') continue; play++; cam.updateMatrixWorld(); app.scene.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      cam.getWorldDirection(d2); const cut = lp.distanceTo(cam.position) > 4 || d2.dot(ld) < 0.93; lp.copy(cam.position); ld.copy(d2);
      for (const h of g.people || []) { if (!h.B?.hips) continue; const v = on(h), p = was.get(h); was.set(h, { v, x: h.root.position.x, z: h.root.position.z }); if (!p || cut) continue; const jump = Math.hypot(h.root.position.x - p.x, h.root.position.z - p.z) > 3 && v && p.v; if (v === p.v && !jump) continue; const b = box(h); if (!b || b[0] < 0.08) continue;
        res.push(`${(play / 60).toFixed(2).padStart(7)} ${(jump ? 'JUMPS' : v ? 'APPEARS' : 'GONE').padEnd(8)}${(g.clip?.name || '').padEnd(11)}${(h.opt?.body || h.opt?.name || '?')}${h.tag ? '/' + h.tag : ''} tall ${b[0].toFixed(2)} x ${b[1].toFixed(2)}..${b[2].toFixed(2)} away ${cam.position.distanceTo(h.root.position).toFixed(0)} ${h._lensHid ? 'lens rule' : ''}${h._film ? ' film' : ''}`); }
    }
    return res;
  });
  console.log(out.join('\n')); console.log('pops: done', out.length); await b.close(); srv.close();
})();
