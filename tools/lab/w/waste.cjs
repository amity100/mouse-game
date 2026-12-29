// waste.cjs <docs> <seed> <W> <H> [from] [every n-th picture] : plays the game and finds what is drawn although not one point of it is ever seen in a scene (behind a wall, a counter, somebody's back)
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, seed = '1', W = '384', H = '684', from = '', EV = '12'] = process.argv.slice(2), root = path.resolve(docs);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: 1, isMobile: +W < 600, hasTouch: +W < 600 })).newPage(); p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 400)));
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=high&pr=0.12&lives=99&seed=${seed}${from ? '&from=' + from : ''}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await p.evaluate(({ EV }) => {
    const a = window.__app, g = a.game, R = a.gfx.renderer, sc = a.scene; if (window.__LENS) window.__LENS.all = true; let RT = null, BM = null; const T = window.__W = { by: {}, n: 0, names: new Map() };
    const find = (t) => { let m = null; sc.traverse((o) => { if (!m && o.isMesh && o.material?.isMeshBasicMaterial) m = o; }); return m; };
    const any = find(), Basic = any.material.constructor, RTC = a.gfx.rtScene.constructor, w = 256, h = Math.round(256 * innerHeight / innerWidth), px = new Uint8Array(w * h * 4); RT = new RTC(w, h); const pool = []; const black = new Basic({ color: 0 }); black.side = 2; black.fog = false;
    const id = (i) => { if (!pool[i]) { const m = new Basic(); m.side = 2; m.fog = false; m.toneMapped = false; m.color.setRGB(((i >> 8) & 15) / 15, ((i >> 4) & 15) / 15, (i & 15) / 15); pool[i] = m; } return pool[i]; };
    const name = (o) => { const h = g.people.find((x) => { for (let q = o; q; q = q.parent) if (q === x.root) return true; return false; }); let s = o.name || ''; const c = []; for (let q = o.parent; q && q.parent && c.length < 3; q = q.parent) c.push((q.name || '-') + (q.parent.parent ? '' : '@' + q.position.toArray().map(Math.round))); return (h ? '[' + (h.tag || h.opt?.body || 'person') + '] ' : '') + (h && o.isSkinnedMesh ? 'body' : (s || 'mesh' + Math.round(o.geometry.attributes.position.count / 3)) + '<' + c.join('<') + (h ? '' : ' #' + sc.children.indexOf((() => { let q = o; while (q.parent && q.parent !== sc) q = q.parent; return q; })()))); };
    window.__look = () => {
      const cam = a.camera, VS = new Set(window.__SPARE.view), list = [], was = [], hid = [], own = []; sc.traverseVisible((o) => {
        if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return; if (!(o.layers.mask & 1)) return; const m = o.material; was.push([o, m]);
        if (!o.isMesh || m.transparent || m.isShaderMaterial || m.isRawShaderMaterial || m.alphaTest > 0) { if (o.isMesh && m.alphaTest > 0 && !m.transparent && !m.isShaderMaterial) { hid.push(o); } else hid.push(o); return; }
        if (o.userData.set || o.name.startsWith('debris')) { o.material = black; return; } if (!VS.has(o)) o.material = black; else list.push(o); });
      for (const o of hid) o.layers.mask &= ~1; list.forEach((o, i) => { o.material = id(i + 1); });
      const cl = sc.background, ff = sc.fog, ob = sc.onBeforeRender, sh = R.shadowMap.enabled, cc = R.getClearColor(new any.material.color.constructor()), ca = R.getClearAlpha(); sc.background = null; sc.fog = null; sc.onBeforeRender = () => {}; R.shadowMap.enabled = false; R.setRenderTarget(RT); R.setClearColor(0, 1); R.clear(); R.render(sc, cam); R.readRenderTargetPixels(RT, 0, 0, w, h, px); R.setRenderTarget(null); R.setClearColor(cc, ca);
      sc.background = cl; sc.fog = ff; sc.onBeforeRender = ob; R.shadowMap.enabled = sh; for (const o of hid) o.layers.mask |= 1; for (const [o, m] of was) o.material = m;
      const cnt = new Map(); for (let i = 0; i < px.length; i += 4) { const k = (Math.round(px[i] / 17) << 8) | (Math.round(px[i + 1] / 17) << 4) | Math.round(px[i + 2] / 17); if (k) cnt.set(k, (cnt.get(k) || 0) + 1); }
      const c = g.clip?.name || '', B = T.by[c] || (T.by[c] = { n: 0, m: {} }); B.n++; const fr = new cam.__F(); fr.setFromProjectionMatrix(new cam.matrix.constructor().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      list.forEach((o, i) => { let inF = true; try { inF = !o.frustumCulled || fr.intersectsObject(o); } catch { /* */ } if (!inF) return; let nm = T.names.get(o); if (!nm) T.names.set(o, nm = name(o)); const e = B.m[nm] || (B.m[nm] = [0, 0, 0, 0]); e[0]++; const q = cnt.get(i + 1) || 0; if (q) e[1]++; e[2] = Math.max(e[2], q); e[3] += o.geometry.drawRange.count < 1e8 ? o.geometry.drawRange.count / 3 : (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    };
    // three's Frustum by way of the shadow light's camera
    let F = null; sc.traverse((o) => { if (!F && o.isDirectionalLight) F = o.shadow.getFrustum().constructor; }); a.camera.__F = F; g.startRun(false);
  }, { EV: +EV });
  const t0 = Date.now(); let end = false; while (!end && Date.now() - t0 < 560000) end = await p.evaluate((EV) => { const a = window.__app, g = a.game; for (let k = 0; k < 4; k++) { for (let i = 0; i < EV; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt, a.camera); if (g.state === 'results') return true; } a.camera.updateMatrixWorld(); a.gfx.render(a.scene, a.camera, 1 / 60); window.__look(); } return false; }, +EV);
  const by = await p.evaluate(() => window.__W.by);
  for (const [c, B] of Object.entries(by)) { const L = Object.entries(B.m).map(([n, e]) => [n, e[0], e[1], e[2], Math.round(e[3] / e[0])]).filter((x) => (x[1] - x[2]) / B.n >= 0.5).sort((x, y) => (y[1] - y[2]) - (x[1] - x[2])); const all = Object.values(B.m).reduce((s, e) => s + e[0], 0), bad = Object.values(B.m).reduce((s, e) => s + e[0] - e[1], 0);
    console.log(`== ${c}: ${B.n} pictures, ${(all / B.n).toFixed(1)} loose things drawn in each, ${(bad / B.n).toFixed(1)} of them not seen`); for (const x of L.slice(0, 60)) console.log(`   drawn ${x[1]} seen ${x[2]} (most ${x[3]} points) ${x[4]} tris  ${x[0]}`); }
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
