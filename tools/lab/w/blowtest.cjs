// blowtest.cjs <docs> <seed> [blows 0123] [times .9,.6,.4,.25] : the storeroom's four blows met every way a player might meet them, no picture.
// For every blow (0 pan, 1 pin, 2 low swing, 3 dive), every lane he comes in and every answer: x = hit, . = got away, for each time of the swipe;
// and for the ones that got away, what of the two men (or of what they hold) came nearest to his body, and how near.
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const root = path.resolve(process.argv[2]), seed = process.argv[3] || '1', blows = (process.argv[4] || '0123').split('').map(Number), times = (process.argv[5] || '.9,.6,.4,.25').split(',').map(Number);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
  const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const page = await (await b.newContext({ viewport: { width: 200, height: 420 } })).newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${srv.address().port}/?sim=0,0&shot=1&seed=${seed}&nobot=1&from=storeroom`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const out = await page.evaluate(([blows, times, WHY]) => {
    const a = window.__app, g = a.game, V = a.camera.position.constructor, sr = window.__sr, SR = sr.SR, H = sr.hazards, SP = 17, si = g.clips.findIndex((c) => c.name === 'storeroom'), clip = g.clips[si];
    const pin = g.scene.getObjectByName('storePin') || null, res = [], names = ['pan', 'pin', 'swing', 'dive'], hb = g.people.find((h) => h.tag === 'screamer'), ca = g.people.find((h) => h.tag === 'shoutsBack');
    const P = new V(), Q = new V(), W = new V(); const at = (o, v) => { o.updateWorldMatrix(true, false); return v.setFromMatrixPosition(o.matrixWorld); };
    const parts = []; for (const [n, h] of [['cook', ca], ['yellow', hb]]) { const s = h.opt.scale; for (const i of [0, 1]) { const A = h.j.arms[i], L = h.j.legs[i], sd = i ? 'R' : 'L'; parts.push([n + ' forearm' + sd, () => { at(A.el, P); at(A.hand, Q); return 0.6 * s; }], [n + ' hand' + sd, () => { at(A.hand, P); Q.set(0, -1.7 * s * 0.8, 0).applyQuaternion(A.hand.getWorldQuaternion(new a.camera.quaternion.constructor())).add(P); return 0.75 * s; }], [n + ' shin' + sd, () => { at(L.knee, P); at(L.ankle, Q); return 0.8 * s; }], [n + ' foot' + sd, () => { at(L.ankle, P); Q.set(0, -0.3, 2.4 * s).applyQuaternion(L.ankle.getWorldQuaternion(new a.camera.quaternion.constructor())).add(P); return 0.7 * s; }]); } parts.push([n + ' head', () => { at(h.B?.head || h.j.head, P); Q.copy(P); Q.y += 2 * s; return 2 * s; }]); }
    const obj = (name, p, q, r) => parts.push([name, () => { let o = null; g.scene.traverse((m) => { if (m.name === (name === 'the pan' ? 'storePan' : 'storePin')) o = m; }); if (!o || !o.visible) return -1; o.updateWorldMatrix(true, false); P.set(...p).applyMatrix4(o.matrixWorld); Q.set(...q).applyMatrix4(o.matrixWorld); return r * 1.6; }]);
    const panO = []; g.scene.traverse((m) => { if (m.name === 'storePan' || m.name === 'storePin') panO.push(m); });
    for (const o of panO) parts.push([o.name, () => { let q = o; while (q.parent) q = q.parent; if (q !== g.scene) return -1; o.updateWorldMatrix(true, false); if (o.name === 'storePin') { P.set(-1.5, 0, 0).applyMatrix4(o.matrixWorld); Q.set(1.5, 0, 0).applyMatrix4(o.matrixWorld); return 0.5 * 1.6; } P.set(0, 0.4, 0).applyMatrix4(o.matrixWorld); Q.copy(P); return 1.45 * o.scale.x; }]);
    const seg = (c) => { const dx = Q.x - P.x, dy = Q.y - P.y, dz = Q.z - P.z, l = dx * dx + dy * dy + dz * dz; let t = l > 1e-6 ? ((c.x - P.x) * dx + (c.y - P.y) * dy + (c.z - P.z) * dz) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(c.x - P.x - dx * t, c.y - P.y - dy * t, c.z - P.z - dz * t); };
    const real = g.fail; g.startRun(false);
    const trial = (i, lane, resp, when) => {
      const hz = H[i]; for (const o of H) o.off = o !== hz; g.state = 'play'; g.ci = si; g.clip = clip; g.fails = 0; clip.enter(hz.sHit - 1.75 * SP); g.player.reset(lane); g.director.cut();
      let dead = null, done = resp === 'none', best = 99, who = '', tw = 0; g.fail = (k, info) => { if (dead === null) dead = (hz.sHit - clip.s) / SP; };
      for (let f = 0; f < 60 * 3; f++) {
        const t = (hz.sHit - clip.s) / SP; if (t < -0.75 || g.clip !== clip) break; if (!done && t <= when) { done = true; g.player.input(resp); } g.update(1 / 60); g.state = 'play'; if (dead !== null) break;
        if (t < 0.7) { const d = sr.landedDbg(g, clip, i), bs = sr.CT.bs; for (const [n, fn] of parts) { const r = fn(); if (r < 0) continue; for (const c of bs) { const e = seg(c) - r - d.rb; if (e < best) { best = e; who = n; tw = t; } } } }
      }
      return { dead, best, who, tw };
    };
    for (const i of blows) for (const lane of [-1, 0, 1]) {
      const row = [`${names[i]} lane ${lane}`], why = []; const n = trial(i, lane, 'none', 0); row.push('nothing ' + (n.dead !== null ? 'x' + n.dead.toFixed(2) : `. (${n.who} ${n.best.toFixed(2)})`));
      for (const r of ['left', 'right', 'up', 'down']) { let s = '', b = null; for (const t of times) { const q = trial(i, lane, r, t); s += q.dead !== null ? 'x' : '.'; if (q.dead === null && (!b || q.best < b.best)) b = q; if (q.dead !== null && WHY) why.push(`${lane}${r}${t}:${q.who} ${q.best.toFixed(2)} @${q.dead.toFixed(2)}`); } row.push(`${r} ${s}${b ? ` (${b.who} ${b.best.toFixed(2)} @${b.tw.toFixed(2)})` : ''}`); }
      res.push(row.join(' | ') + (why.length ? '\n      hit by: ' + why.join('; ') : ''));
    }
    g.fail = real; return res;
  }, [blows, times, !!process.env.WHY]);
  console.log(out.join('\n')); await b.close(); srv.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
