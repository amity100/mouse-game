// gpu.cjs <docs> "<query>" "<t1,t2,...>" [pr] : what each part of the picture costs to draw (software drawing: only the proportions mean something), at those moments
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, q, times, PR = '1'] = process.argv.slice(2), root = path.resolve(docs);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=high&pr=${PR}&seed=1${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await p.evaluate(() => { if (window.__LENS) window.__LENS.all = true; window.__app.game.startRun(false); }); let done = 0;
  for (const t of times.split(',').map(Number)) {
    await p.evaluate((n) => { const a = window.__app, g = a.game; for (let i = 0; i < n; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt, a.camera); } }, Math.max(1, Math.round(t * 60) - done)); done = Math.round(t * 60);
    const r = await p.evaluate(async () => {
      const a = window.__app, G = a.gfx, R = G.renderer, gl = R.getContext(), px = new Uint8Array(4), one = () => { const t = performance.now(); G.render(a.scene, a.camera, 0); gl.readPixels(5, 5, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; }, med = (n = 4) => { one(); const v = []; for (let i = 0; i < n; i++) v.push(one()); return v.sort((x, y) => x - y)[n >> 1]; };
      const list = []; a.scene.traverse((o) => { let v = true; for (let q = o; q; q = q.parent) v = v && q.visible; if (v && (o.isMesh || o.isPoints)) list.push(o); });
      const hide = (f) => { const h = list.filter(f); for (const o of h) o.visible = false; return () => { for (const o of h) o.visible = true; }; }, mats = (o) => (Array.isArray(o.material) ? o.material : [o.material]), out = {};
      const top = (o) => { let q = o; while (q.parent && q.parent !== a.scene) q = q.parent; return q; };
      out.base = med(5); const test = (n, f) => { const u = f(); const t = med(); u && u(); out[n] = +(out.base - t).toFixed(0); };
      test('mirror', () => { const was = G.mirror.on; G.mirror.on = false; return () => { G.mirror.on = was; }; });
      test('shadowPass', () => { R.shadowMap.autoUpdate = false; return () => { R.shadowMap.autoUpdate = true; }; });
      test('msaa4>2', () => { G.configure({ samples: 2 }); return () => G.configure({ samples: 4 }); });
      test('msaa4>0', () => { G.configure({ samples: 0 }); return () => G.configure({ samples: 4 }); });
      test('bloom', () => { G.configure({ bloom: false }); return () => G.configure({ bloom: true }); });
      test('dof', () => { const d = G.look.dof; G.look.dof = 0; return () => { G.look.dof = d; }; });
      const blend = (o) => mats(o).some((m) => m && m.transparent);
      test('glows', () => hide(blend)); test('people', () => hide((o) => o.isSkinnedMesh)); test('floor', () => hide((o) => /floor/i.test(o.name)));
      test('set', () => hide((o) => { let q = o; while (q) { if (/^(kitchen|corridor|storeroom|dining|alley|hall)/i.test(q.name || '')) return !blend(o) && !/floor/i.test(o.name); q = q.parent; } return false; }));
      test('all', () => hide(() => true)); let L = 0; a.scene.traverse((o) => { if (o.isLight && o.visible) L++; }); out.lights = L; out.base = +out.base.toFixed(0); out.clip = a.game.clip?.name;
      const nb = list.filter(blend); out.cards = nb.map((o) => o.name || o.type).join(',').slice(0, 140); return out;
    });
    console.log(t.toFixed(1).padStart(5), JSON.stringify(r).replace(/"/g, ''));
  }
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
