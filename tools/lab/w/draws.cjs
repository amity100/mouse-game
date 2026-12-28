// draws.cjs <docs (unminified is easier to read)> "<query>" "<t1,t2,...>" [top] : every drawing order of one picture, by pass and by thing, with its triangles
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, q, times, TOP = '40'] = process.argv.slice(2), root = path.resolve(docs);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 384, height: 684 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage(); p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 400)));
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=high&pr=0.12&seed=1${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 }); await p.evaluate(() => { if (window.__LENS) window.__LENS.all = true; window.__app.game.startRun(false); }); let done = 0;
  const run = (n, draw) => p.evaluate(({ n, draw }) => { const a = window.__app, g = a.game; for (let i = 0; i < n; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt, a.camera); if (draw) { a.camera.updateMatrixWorld(); a.gfx.render(a.scene, a.camera, 1 / 60); } } }, { n, draw });
  for (const t of times.split(',').map(Number)) {
    await run(Math.max(0, Math.round(t * 60) - done), false); await run(3, true); done = Math.round(t * 60) + 4;
    const r = await p.evaluate(() => {
      const a = window.__app, R = a.gfx.renderer, I = R.info.render, out = []; let pass = 'main'; const rb = R.renderBufferDirect, sm = R.shadowMap, so = sm.render.bind(sm), mr = a.gfx.mirror, mo = mr && mr.render.bind(mr);
      const name = (o) => { let s = o.name || ''; for (let q = o.parent, i = 0; q && i < 5 && s.length < 34; q = q.parent, i++) if (q.name || q.userData?.tag) s += '<' + (q.name || q.userData.tag); const h = a.game.people.find((x) => { for (let q = o; q; q = q.parent) if (q === x.root) return true; return false; }); if (!s && !h) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const e = o.matrixWorld.elements, b = g.boundingSphere, c = b.center.clone().applyMatrix4(o.matrixWorld); s = `(${c.x.toFixed(0)},${c.y.toFixed(0)},${c.z.toFixed(0)}) r${(b.radius * Math.hypot(e[0], e[1], e[2])).toFixed(1)}`; }
        return (h ? '[' + (h.tag || h.opt?.body || 'person') + '] ' : '') + (s || o.type) + ' m' + (o.material?.name || o.material?.type || '') + (o.isInstancedMesh ? ' x' + o.count : ''); };
      R.renderBufferDirect = function (cam, scene, geo, mat, o, grp) { const t0 = I.triangles, c0 = I.calls; rb.call(this, cam, scene, geo, mat, o, grp); out.push([pass, name(o), I.triangles - t0, mat.name || mat.type]); };
      sm.render = (...x) => { const p0 = pass; pass = 'shadow'; so(...x); pass = p0; }; if (mr) mr.render = (...x) => { pass = 'mirror'; mo(...x); pass = 'main'; };
      const g = a.game; if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.lights.update(a.focus, dt, a.camera); a.camera.updateMatrixWorld(); a.gfx.render(a.scene, a.camera, 1 / 60); R.renderBufferDirect = rb; sm.render = so; if (mr) mr.render = mo; return { out, clip: g.clip?.name };
    });
    const by = {}; for (const [ps, n, tr] of r.out) { const k = ps + ' ' + n, e = by[k] || (by[k] = [0, 0]); e[0]++; e[1] += tr; } const P = {}; for (const [ps, , tr] of r.out) { const e = P[ps] || (P[ps] = [0, 0]); e[0]++; e[1] += tr; }
    console.log(`== ${t} ${r.clip}: ` + Object.entries(P).map(([k, v]) => `${k} ${v[0]} draws ${Math.round(v[1] / 1000)}k`).join(', ')); for (const [k, v] of Object.entries(by).sort((x, y) => y[1][1] - x[1][1]).slice(0, +TOP)) console.log(String(v[1]).padStart(8) + ' ' + String(v[0]).padStart(3) + '  ' + k);
  }
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
