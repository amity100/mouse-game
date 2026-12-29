// culled.cjs <docs> <seed> <W> <H> [from] : plays the whole game; every tenth of a second: is there anybody whose room (boundingSphere) is outside the picture though a point of his body is inside it?
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, seed = '1', W = '384', H = '684', from = ''] = process.argv.slice(2), root = path.resolve(docs), mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), p = await (await b.newContext({ viewport: { width: +W, height: +H } })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 500)));
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&pr=0.05&seed=${seed}${from ? '&from=' + from : ''}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await p.evaluate(() => { const a = __app; a.game.startRun(false); window.__bad = {}; window.__ALLP = true; window.__sum = [0, 0]; });
  let done = false; for (let k = 0; k < 400 && !done; k++) done = await p.evaluate(() => {
    const a = __app, g = a.game, cam = a.camera; for (let j = 0; j < 10; j++) {
      for (let i = 0; i < 6; i++) { if (g.state === 'play') a.bot(); g.update(1 / 60); } if (g.state === 'results') return true; if (window.__log === undefined) window.__log = {}; const nm = g.clip?.name; (__log[nm] ||= [0, 0, 0])[0]++;
      a.scene.updateMatrixWorld(); cam.updateMatrixWorld(); a.scene.onBeforeRender(a.gfx.renderer, a.scene, cam, null); const m = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse), V = cam.position.clone(), hum = [];
      a.scene.traverseVisible((o) => { if (o.isSkinnedMesh && o.userData.level !== undefined && o.geometry.attributes.position?.count > 50) hum.push(o); }); const seen = new Set();
      for (const o of hum) {
        if (seen.has(o.skeleton)) continue; seen.add(o.skeleton); const e = m.elements, c = o.boundingSphere.center.clone().applyMatrix4(o.matrixWorld), r = o.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis();
        const pl = [[3, 0, 1], [3, 0, -1], [3, 1, 1], [3, 1, -1], [3, 2, 1]].map(([w, x, s]) => { const v = [0, 1, 2, 3].map((q) => e[w + q * 4] + s * e[x + q * 4]), l = Math.hypot(v[0], v[1], v[2]); return v.map((z) => z / l); }); __sum[0]++; __log[nm][1]++;
        const F = pl.flat(), out = o.userData.body.outside(F); if (out) { __sum[1]++; __log[nm][2]++; } { const fy = window.__floorY ?? 0; window.__mir = window.__mir || [0, 0]; var gone = o.userData.body.outside(F, fy); if (gone) __mir[0]++; }
        const P = o.geometry.attributes.position, st = Math.max(1, Math.floor(P.count / 500)); let n = 0, nm2 = 0; o.skeleton.bones.forEach((x) => x.updateWorldMatrix?.(false, false));
        for (let i = 0; i < P.count; i += st) { V.fromBufferAttribute(P, i); o.applyBoneTransform(i, V); V.applyMatrix4(o.matrixWorld); if (pl.every((v) => v[0] * V.x + v[1] * V.y + v[2] * V.z + v[3] > 0)) n++; if (gone && pl.every((v) => v[0] * V.x + v[1] * (-V.y) + v[2] * V.z + v[3] > 0)) nm2++; } if (nm2) __mir[1]++;
        if (!n) __log[nm][3] = (__log[nm][3] || 0) + 1; if (n && out) { const h = a.game && o.parent?.parent, key = `${g.clip?.name} ${h?.name || h?.userData?.name || '?'}`; const w = __bad[key] ||= [g.playTime.toFixed(2), 0, 0]; w[1]++; w[2] = Math.max(w[2], n); }
      }
    } return false; });
  console.log(await p.evaluate(() => 'people ' + __sum[0] + ' outside ' + __sum[1] + ' missed ' + JSON.stringify(__bad) + JSON.stringify(__log) + ' mirror ' + __mir)); await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
