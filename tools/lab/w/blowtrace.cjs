// blowtrace.cjs <docs> <seed> <blow 0..3> <lane> [answer when] [from to step] : where hands, elbows, feet, head and what they hold are around one blow of the storeroom
// (lat = to the rat's right of the middle, y, ahead = in front of the place where it lands), no picture
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, seed, blow, lane, resp = 'none', when = '0', t0 = '1.2', t1 = '-0.6', dt = '0.1'] = process.argv.slice(2), root = path.resolve(docs);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
  const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const page = await (await b.newContext({ viewport: { width: 200, height: 420 } })).newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${srv.address().port}/?sim=0,0&shot=1&seed=${seed}&nobot=1&from=storeroom`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const out = await page.evaluate(([i, lane, resp, when, t0, t1, dt]) => {
    const a = window.__app, g = a.game, V = a.camera.position.constructor, sr = window.__sr, SR = sr.SR, H = sr.hazards, SP = 17, si = g.clips.findIndex((c) => c.name === 'storeroom'), clip = g.clips[si], hz = H[i], res = [];
    const hb = g.people.find((h) => h.tag === 'screamer'), ca = g.people.find((h) => h.tag === 'shoutsBack'), P = new V(), at = (o) => { o.updateWorldMatrix(true, false); return P.setFromMatrixPosition(o.matrixWorld); };
    const f = (p) => `${(62 - p.x).toFixed(1)},${p.y.toFixed(1)},${(p.z - SR.B[i]).toFixed(1)}`.padStart(15), obj = (n) => { let o = null; g.scene.traverse((m) => { if (m.name === n) o = m; }); return o && o.visible ? f(at(o)) : '-'.padStart(15); };
    const real = g.fail; g.fail = () => {}; g.startRun(false); for (const o of H) o.off = o !== hz; g.state = 'play'; g.ci = si; g.clip = clip; clip.enter(hz.sHit - 1.95 * SP); g.player.reset(lane); g.director.cut(); let done = resp === 'none', next = t0;
    res.push('  t     ' + ['cook root', 'handR', 'handL', 'elR', 'elL', 'shL', 'head', 'ankR', 'ankL', 'pan', 'tip'].map((x) => x.padStart(15)).join('') + '\n        ' + ['yellow root', 'handR', 'handL', 'elR', 'elL', 'shL', 'head', 'ankR', 'ankL', 'pin', 'tip'].map((x) => x.padStart(15)).join('') + '   rat');
    for (let k = 0; k < 400; k++) {
      const t = (hz.sHit - clip.s) / SP; if (t < t1 || g.clip !== clip) break; if (!done && t <= when) { done = true; g.player.input(resp); }
      if (t <= next) { next -= dt; const tipOf = (n, x, y) => { let o = null; g.scene.traverse((m) => { if (m.name === n) o = m; }); if (!o || !o.visible) return '-'.padStart(15); o.updateWorldMatrix(true, false); return f(P.set(x, y, 0).applyMatrix4(o.matrixWorld)); }; const row = (h, o) => f(h.root.position) + f(h.handPos(-1, P)) + f(h.handPos(1, P)) + f(at(h.j.arms[1].el)) + f(at(h.j.arms[0].el)) + f(at(h.B.shL)) + f(at(h.B.head)) + f(at(h.j.legs[1].ankle)) + f(at(h.j.legs[0].ankle)) + obj(o) + (o === 'storePan' ? tipOf(o, 0, 0.4) : tipOf(o, -1.2, 0)); res.push(t.toFixed(2).padStart(6) + '  ' + row(ca, 'storePan') + '  yaw ' + sr.men.A.m.yaw.toFixed(2) + ' v ' + Math.hypot(sr.men.A.m.vx, sr.men.A.m.vz).toFixed(0) + '\n        ' + row(hb, 'storePin') + '  yaw ' + sr.men.B.m.yaw.toFixed(2) + ' v ' + Math.hypot(sr.men.B.m.vx, sr.men.B.m.vz).toFixed(0) + '  ' + f(g.mouse.root.position)); }
      g.update(1 / 60); g.state = 'play';
    }
    g.fail = real; return res;
  }, [+blow, +lane, resp, +when, +t0, +t1, +dt]);
  console.log(out.join('\n')); await b.close(); srv.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
