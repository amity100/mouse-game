// clash.cjs <docs> <seed> [extra query] : plays the whole game with the autopilot, no picture, and says when the rat runs through somebody's shoe or shin
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const root = path.resolve(process.argv[2]), seed = process.argv[3] || '1', q = process.argv[4] || '';
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
  const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const page = await (await b.newContext({ viewport: { width: 200, height: 420 } })).newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${srv.address().port}/?sim=0,0&shot=1&seed=${seed}${q}`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const out = await page.evaluate(() => {
    const app = window.__app, g = app.game, V = app.camera.position.constructor, A = new V(), T = new V(), R = new V(), res = [], open = new Map(); g.startRun(false);
    const vis = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, nameOf = (o) => { for (; o; o = o.parent) if (o.userData?.who || (o.name && !/^(ankle|knee|hip|side)/.test(o.name) && o.name !== 'hips')) return o.userData?.who || o.name; return '?'; };
    let feet = [], shot = null;
    for (let i = 0; i < 60 * 260; i++) {
      if (i % 30 === 0) { feet = []; app.scene.traverse((o) => { if (o.isBone && /^(ankle|knee)[LR]$/.test(o.name)) feet.push(o); }); }
      if (g.state === 'results') break; app.bot(); g.update(1 / 60); if (g.state !== 'play') continue; const m = g.mouse.root; if (!m.visible) continue; m.getWorldPosition(R);
      for (const f of feet) {
        if (!vis(f)) continue; { let q = f, me = false; for (; q; q = q.parent) if (q === m) { me = true; break; } if (me) continue; } f.getWorldPosition(A); if (Math.abs(A.x - R.x) + Math.abs(A.z - R.z) > 12) continue; const knee = f.name[0] === 'k';
        // the shoe: from the ankle forward; the shin: from the knee down to its ankle
        if (knee) { const an = f.children.find((c) => /^ankle/.test(c.name)) || null; if (!an) continue; an.getWorldPosition(T); } else { T.set(0, 0, 2.6).applyQuaternion(f.getWorldQuaternion(f.quaternion.clone())).add(A); T.y = Math.min(T.y, A.y); }
        let best = 9; for (let k = 0; k <= 6; k++) { const t = k / 6, x = A.x + (T.x - A.x) * t, y = A.y + (T.y - A.y) * t, z = A.z + (T.z - A.z) * t; if (y - R.y > 2.6 || y - R.y < -1.2) continue; best = Math.min(best, Math.hypot(x - R.x, z - R.z)); }
        const id = f.uuid; if (best < 1.05) { const c = g.clip, o = open.get(id); if (!o || i - o.b > 8) { const n = { a: i, b: i, d: best, clip: c.name, at: +(c.s ?? c.t).toFixed(1), bone: f.name, who: nameOf(f), from: +((i / 60).toFixed(1)) }; open.set(id, n); res.push(n); } else { o.b = i; o.d = Math.min(o.d, best); } }
      }
    }
    return res.map((r) => `${r.from}s ${r.clip} at ${r.at}: ${r.who} ${r.bone} ${((r.b - r.a) / 60).toFixed(2)}s, nearest ${r.d.toFixed(2)}`).concat([`state ${g.state} fails ${g.fails}`]);
  });
  console.log(out.join('\n')); await b.close(); srv.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
