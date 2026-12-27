// lens.cjs <docs> <seed> <W> <H> : plays the whole game (autopilot, no picture) and says 1) how high the chase rig wants the lens, 2) when something stands between the lens and the rat, or the lens is inside something
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const root = path.resolve(process.argv[2]), seed = process.argv[3] || '1', W = +(process.argv[4] || 901), H = +(process.argv[5] || 508), q = process.argv[6] || '';
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
  const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const page = await (await b.newContext({ viewport: { width: W, height: H } })).newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${srv.address().port}/?sim=0,0&shot=1&seed=${seed}${q}`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const out = await page.evaluate(() => {
    const app = window.__app, g = app.game, cam = app.camera, V = cam.position.constructor, R = new V(), D = new V(), C = new V(), hs = {}, res = []; g.startRun(false);
    let Ray = null; const find = () => { for (const k of ['raycaster']) if (app[k]) return app[k].constructor; return window.__THREE_RAY || null; }; Ray = find();
    const vis = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    let cur = null, boxes = [];
    for (let i = 0; i < 60 * 260; i++) {
      if (g.state === 'results') break; app.bot(); g.update(1 / 60); if (g.state !== 'play') continue; const d = g.director, m = g.mouse.root; if (!m.visible) continue; m.getWorldPosition(R); const c = g.clip.name;
      if (d.chase && d.foot && i % 6 === 0) { const h = d.pos.y - d.foot.y; (hs[c] ||= []).push(+h.toFixed(1)); }
      if (i % 4) continue;
      // movable things (not the sets): the box of every visible mesh of the scene's props, sampled along the line from the lens to the rat
      if (i % 60 === 0) { boxes = []; app.scene.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.geometry?.attributes?.position) return; if (o.geometry.attributes.position.count > 30000) return; let me = false; for (let q = o; q; q = q.parent) if (q === m) me = true; if (me || !o.castShadow && !o.receiveShadow) return; o.geometry.boundingBox || o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox, s = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z); if (s > 40 || s < 1.5) return; boxes.push(o); }); }
      C.copy(cam.position); let hit = null;
      for (const o of boxes) { if (!vis(o)) continue; o.updateWorldMatrix(true, false); const inv = o.matrixWorld.clone().invert(), a = C.clone().applyMatrix4(inv), bb = o.geometry.boundingBox; const pad = 0.15 / Math.max(0.2, o.matrixWorld.getMaxScaleOnAxis());
        if (a.x > bb.min.x - pad && a.x < bb.max.x + pad && a.y > bb.min.y - pad && a.y < bb.max.y + pad && a.z > bb.min.z - pad && a.z < bb.max.z + pad) { let n = o.name; for (let q = o.parent; q && !n; q = q.parent) n = q.name; hit = 'lens inside ' + (n || o.material?.name || '?'); break; } }
      if (hit) { if (cur && cur.w === hit && i - cur.b < 20) cur.b = i; else { cur = { w: hit, a: i, b: i, c, at: +(g.clip.s ?? g.clip.t).toFixed(1), t: +(g.clip.t ?? 0).toFixed(1) }; res.push(cur); } }
    }
    const pc = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) * p)]; };
    return Object.entries(hs).map(([k, a]) => `${k}: rig height min ${pc(a, 0)} 10% ${pc(a, .1)} mid ${pc(a, .5)} 90% ${pc(a, .9)} max ${pc(a, 1)}`).concat(res.map((r) => `${(r.a / 60).toFixed(1)}s ${r.c} at ${r.at}: ${r.w} for ${((r.b - r.a) / 60 + 0.07).toFixed(2)}s`)).concat([`state ${g.state} fails ${g.fails}`]);
  });
  console.log(out.join('\n')); await b.close(); srv.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
