// whoseen.cjs <docs> <seed> <W> <H> [extra query] [least share of the picture's height, 0.08] : plays the whole game (autopilot, no picture) and lists the PEOPLE who stand inside the picture (what hides them is not looked at): who, when, how
// tall (share of the picture's height, 1 = as tall as the picture), how near, and whether he moves by formulas ("sums") or from a recording ("rec")
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const root = path.resolve(process.argv[2]), seed = process.argv[3] || '1', W = +(process.argv[4] || 384), H = +(process.argv[5] || 684), q = process.argv[6] || '', least = +(process.argv[7] || 0.08);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
  const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const page = await (await b.newContext({ viewport: { width: W, height: H } })).newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${srv.address().port}/?sim=0,0&shot=1&see=all&seed=${seed}${q}`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const out = await page.evaluate((least) => {
    const app = window.__app, g = app.game, cam = app.camera, V3 = cam.position.constructor, A = new V3(), B = new V3(), C = new V3(), cur = {}, res = []; g.startRun(false); const all = g.people || [], id = new Map(); let play = 0;
    for (let i = 0; i < 60 * 260; i++) {
      if (g.state === 'results') break; app.bot(); const dt = g.update(1 / 60) ?? 0; app.lights.update?.(app.focus, dt, cam); if (g.state !== 'play') continue; play++; if (i % 6) continue; cam.updateMatrixWorld(); app.scene.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      for (const h of g.people || []) {
        let v = h.root.visible && (h.skin?.visible ?? true); for (let q = h.root.parent; v && q; q = q.parent) if (!q.visible) v = false; if (!v || !h.B?.hips) continue; if (!id.has(h)) id.set(h, id.size);
        h.B.head.getWorldPosition(A); h.B.ankleL.getWorldPosition(B); C.copy(A).add(B).multiplyScalar(0.5); const d = cam.position.distanceTo(C); if (d > 130) continue;
        let x0 = 9, x1 = -9, y0 = 9, y1 = -9, n = 0; for (const k of ['head', 'chest', 'hips', 'handL', 'handR', 'kneeL', 'kneeR', 'ankleL', 'ankleR']) { h.B[k].getWorldPosition(A); if (k === 'head') A.y += 3.5; A.applyMatrix4(cam.matrixWorldInverse); if (A.z > -0.5) continue; A.applyMatrix4(cam.projectionMatrix); n++; x0 = Math.min(x0, A.x); x1 = Math.max(x1, A.x); y0 = Math.min(y0, A.y); y1 = Math.max(y1, A.y); }
        if (n < 3 || x1 < -1 || x0 > 1 || y1 < -1 || y0 > 1) continue; const tall = (y1 - y0) / 2; if (tall < least) continue; const P = h.pose, sums = Math.abs(h.B.spine.rotation.x - P.bend * 0.5) < 1e-4 && Math.abs(h.B.spine.rotation.y - P.twist * 0.45) < 1e-4 && Math.abs(h.B.spine.rotation.z - P.side * 0.5) < 1e-4;
        const key = id.get(h) + '|' + sums, r = cur[key]; if (r && play - r.p1 <= 14) { r.p1 = play; if (tall > r.tall) { r.tall = tall; r.at = play; } r.d = Math.min(r.d, d); } else { if (r) res.push(r); cur[key] = { p0: play, p1: play, tall, at: play, d, who: `${h.opt?.body || h.opt?.name || '?'}${h.tag ? '/' + h.tag : ''}`, n: id.get(h), sums, clip: g.clip?.name, x: h.root.position.x, z: h.root.position.z }; }
      }
    }
    for (const k in cur) res.push(cur[k]); res.sort((a, b) => a.p0 - b.p0); return res.filter((r) => r.p1 - r.p0 > 6).map((r) => `${(r.p0 / 60).toFixed(1).padStart(6)}-${(r.p1 / 60).toFixed(1).padEnd(6)} ${(r.sums ? 'SUMS' : 'rec').padEnd(5)}${(r.clip || '').padEnd(11)}#${String(r.n).padEnd(3)} ${r.who.padEnd(20)} tall ${r.tall.toFixed(2)} at ${(r.at / 60).toFixed(1)}  near ${r.d.toFixed(0)}  (${r.x.toFixed(0)}, ${r.z.toFixed(0)})`);
  }, least);
  console.log(out.join('\n')); console.log('whoseen: done', out.length); await b.close(); srv.close();
})();
