// fair.cjs <docs> <seed> <blow 0..3> <trials> : the storeroom played on from its door, without a rewind, again and again with other dice, other lanes and answers at any moment
// (1.35 .. 0.2 s before the blow): prints every hit on somebody who was out of its lane (or down) by the rule, and how deep it was; and how many of the others were hit as they should be.
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const root = path.resolve(process.argv[2]), seed = process.argv[3] || '1', blow = +(process.argv[4] || 0), N = +(process.argv[5] || 40);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
  const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const page = await (await b.newContext({ viewport: { width: 200, height: 420 } })).newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${srv.address().port}/?sim=0,0&shot=1&seed=${seed}&nobot=1&from=storeroom`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const out = await page.evaluate(([blow, N]) => {
    const a = window.__app, g = a.game, V = a.camera.position.constructor, sr = window.__sr, SR = sr.SR, H = sr.hazards, SP = 17, si = g.clips.findIndex((c) => c.name === 'storeroom'), clip = g.clips[si];
    const pin = g.scene.getObjectByName('storePin') || null, res = [], names = ['pan', 'pin', 'swing', 'dive'], hb = g.people.find((h) => h.tag === 'screamer'), ca = g.people.find((h) => h.tag === 'shoutsBack');
    const P = new V(), Q = new V(), W = new V(); const at = (o, v) => { o.updateWorldMatrix(true, false); return v.setFromMatrixPosition(o.matrixWorld); };
    const parts = []; for (const [n, h] of [['cook', ca], ['yellow', hb]]) { const s = h.opt.scale; for (const i of [0, 1]) { const A = h.j.arms[i], L = h.j.legs[i], sd = i ? 'R' : 'L'; parts.push([n + ' forearm' + sd, () => { at(A.el, P); at(A.hand, Q); return 0.6 * s; }], [n + ' hand' + sd, () => { at(A.hand, P); Q.set(0, -1.7 * s * 0.8, 0).applyQuaternion(A.hand.getWorldQuaternion(new a.camera.quaternion.constructor())).add(P); return 0.75 * s; }], [n + ' shin' + sd, () => { at(L.knee, P); at(L.ankle, Q); return 0.8 * s; }], [n + ' foot' + sd, () => { at(L.ankle, P); Q.set(0, -0.3, 2.4 * s).applyQuaternion(L.ankle.getWorldQuaternion(new a.camera.quaternion.constructor())).add(P); return 0.7 * s; }]); } parts.push([n + ' head', () => { at(h.B?.head || h.j.head, P); Q.copy(P); Q.y += 2 * s; return 2 * s; }]); }
    const obj = (name, p, q, r) => parts.push([name, () => { let o = null; g.scene.traverse((m) => { if (m.name === (name === 'the pan' ? 'storePan' : 'storePin')) o = m; }); if (!o || !o.visible) return -1; o.updateWorldMatrix(true, false); P.set(...p).applyMatrix4(o.matrixWorld); Q.set(...q).applyMatrix4(o.matrixWorld); return r * 1.6; }]);
    const panO = []; g.scene.traverse((m) => { if (m.name === 'storePan' || m.name === 'storePin') panO.push(m); });
    for (const o of panO) parts.push([o.name, () => { let q = o; while (q.parent) q = q.parent; if (q !== g.scene) return -1; o.updateWorldMatrix(true, false); if (o.name === 'storePin') { P.set(-1.5, 0, 0).applyMatrix4(o.matrixWorld); Q.set(1.5, 0, 0).applyMatrix4(o.matrixWorld); return 0.5 * 1.6; } P.set(0, 0.4, 0).applyMatrix4(o.matrixWorld); Q.copy(P); return 1.45 * o.scale.x; }]);
    const seg = (c) => { const dx = Q.x - P.x, dy = Q.y - P.y, dz = Q.z - P.z, l = dx * dx + dy * dy + dz * dz; let t = l > 1e-6 ? ((c.x - P.x) * dx + (c.y - P.y) * dy + (c.z - P.z) * dz) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(c.x - P.x - dx * t, c.y - P.y - dy * t, c.z - P.z - dz * t); };
    const real = g.fail; let seed = 1; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const hz = H[blow]; let right = 0, wrong = 0, free = 0;
    for (let n = 0; n < N; n++) {
      a.params.set('seed', String(1000 + n * 7 + seed % 97)); g.startRun(false); for (const o of H) o.off = o !== hz; g.state = 'play'; g.ci = si; g.clip = clip; g.fails = 0; clip.enter(clip.s0 ?? 90); const lane = Math.floor(R() * 3) - 1, resp = blow === 3 ? ['up', 'none'][R() < 0.8 ? 0 : 1] : ['left', 'right', 'left', 'right', 'up', 'down'][Math.floor(R() * 6)], when = blow === 3 ? 0.2 + 0.32 * R() : 0.2 + 1.15 * R();
      g.player.reset(lane); g.director.cut(); let dead = null, done = resp === 'none', best = 99, who = '', tw = 0, dl = 0, own = 0; g.fail = () => { if (dead === null) { dead = (hz.sHit - clip.s) / SP; dl = g.player.lane; own = [g.player.x, g.player.y, g.player.sliding ? 1 : 0]; } };
      for (let f = 0; f < 60 * 14; f++) {
        const t = (hz.sHit - clip.s) / SP; if (t < -0.6 || g.clip !== clip) break; if (!done && t <= when) { done = true; g.player.input(resp); } g.update(1 / 60); g.state = 'play';
        if (t < 0.5 && dead === null) { const d = sr.landedDbg(g, clip, blow), bs = sr.CT.bs; for (const [nm, fn] of parts) { const r = fn(); if (r < 0) continue; for (const c of bs) { const e = seg(c) - r - d.rb; if (e < best) { best = e; who = nm; tw = t; } } } }
        if (dead !== null) break;
      }
      const at = dead !== null ? dl : g.player.lane, safe = hz.kind === 'lane' ? !hz.lanes.includes(at) || own[2] : resp !== 'none';
      if (dead === null) free++; else if (safe) { wrong++; res.push(`HIT though out of it: lane ${lane} ${resp} at ${when.toFixed(2)} -> lane ${at} x ${own[0].toFixed(1)} y ${own[1].toFixed(1)}${own[2] ? ' down' : ''}, it covers ${hz.lanes}, ${dead.toFixed(2)} s, ${who} ${best.toFixed(2)}, T ${SR.T.map((v) => v.toFixed(2))}`); } else right++;
    }
    res.push(`${names[blow]}: ${N} times: got away ${free}, hit as he should be ${right}, hit though out of it ${wrong}`); g.fail = real; return res;
  }, [blow, N]);
  console.log(out.join('\n')); await b.close(); srv.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
