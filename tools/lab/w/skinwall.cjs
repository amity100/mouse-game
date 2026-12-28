// skinwall.cjs <docs> <seed> <W> <H> [from] [seconds] [query] : plays (autopilot, no picture) and measures the chef's whole skin against the solid things of the alley: the red house's wall, the air-conditioner, the
// gutter and the eave, the downpipe he climbs, the builders' deck, the terrace. Prints how deep he is in what, when, and which part of him (the bone that moves that point most)
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const root = path.resolve(process.argv[2]), seed = process.argv[3] || '1', W = +(process.argv[4] || 384), H = +(process.argv[5] || 684), from = process.argv[6] || 'alley', secs = +(process.argv[7] || 45), q = process.argv[8] || '';
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
  const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const page = await (await b.newContext({ viewport: { width: W, height: H } })).newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${srv.address().port}/?sim=0,0&shot=1&see=all&seed=${seed}&from=${from}${q}`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const out = await page.evaluate(({ secs }) => {
    const app = window.__app, g = app.game, cam = app.camera; g.startRun(false); const chef = window.__al.chef, h = chef.h; const M4 = cam.matrixWorld.constructor, V3 = cam.position.constructor;
    // solids: name, x0 x1 y0 y1 z0 z1 (x from the alley's middle, 1400), and the side he should be on
    const BOX = [['wall', -60, -35, 0, 142, -100, 110], ['ac', -33.8, -29.6, 89.9, 98.1, 73.2, 84.8], ['gutter', -28, -26.6, 139.3, 140.5, -100, 110], ['eave', -35, -28, 141.0, 142.6, -100, 110], ['deck', 12.3, 33.7, 133.6, 134.9, 46, 192], ['terrace', 35, 100, 120, 134.9, 46, 194], ['roofB', -36, 100, 110, 125.9, 219, 262], ['ground', -35, 35, -5, -0.05, -100, 219]];
    const mesh = [...h.skin.children].filter((m) => m.isSkinnedMesh); const m = mesh[1] || mesh[0], G = m.geometry, P = G.attributes.position, I = G.attributes.skinIndex, Wt = G.attributes.skinWeight, N = P.count, name = m.skeleton.bones.map((x) => x.name), v = new V3(), res = [], best = {};
    const step = Math.max(1, Math.floor(N / 2600)); let play = 0;
    for (let i = 0; i < 60 * secs; i++) {
      if (g.state === 'results') break; app.bot(); const dt = g.update(1 / 60) ?? 0; app.lights.update?.(app.focus, dt, cam); if (g.state !== 'play') continue; play++; if (play % 3) continue; let on = h.root.visible; for (let q = h.root.parent; on && q; q = q.parent) on = q.visible; if (!on) continue;
      app.scene.updateMatrixWorld(); m.skeleton.update(); const B = m.skeleton.boneMatrices, bm = m.bindMatrix.elements; const seen = {};
      for (let k = 0; k < N; k += step) {
        const x = P.getX(k), y = P.getY(k), z = P.getZ(k), bx = bm[0] * x + bm[4] * y + bm[8] * z + bm[12], by = bm[1] * x + bm[5] * y + bm[9] * z + bm[13], bz = bm[2] * x + bm[6] * y + bm[10] * z + bm[14]; let X = 0, Y = 0, Z = 0, mw = 0, mb = 0;
        for (let c = 0; c < 4; c++) { const w = Wt.getComponent(k, c); if (!w) continue; const o = I.getComponent(k, c) * 16; X += w * (B[o] * bx + B[o + 4] * by + B[o + 8] * bz + B[o + 12]); Y += w * (B[o + 1] * bx + B[o + 5] * by + B[o + 9] * bz + B[o + 13]); Z += w * (B[o + 2] * bx + B[o + 6] * by + B[o + 10] * bz + B[o + 14]); if (w > mw) { mw = w; mb = I.getComponent(k, c); } }
        X -= 1400; for (const [n, x0, x1, y0, y1, z0, z1] of BOX) { const d = Math.min(X - x0, x1 - X, Y - y0, y1 - Y, Z - z0, z1 - Z); if (d > 0.15) { const s = seen[n] || (seen[n] = [0, '', 0]); s[2]++; if (d > s[0]) { s[0] = d; s[1] = name[mb]; } } }
      }
      for (const n in seen) res.push([+(play / 60).toFixed(2), g.clip?.name, chef.mode, n, +seen[n][0].toFixed(2), seen[n][1], seen[n][2]]);
    }
    return { N, res, play: play / 60 };
  }, { secs });
  // runs of the same thing are one line: from - to, the deepest
  const runs = []; for (const r of out.res) { const l = runs.find((x) => x.n === r[3] && x.c === r[1] && r[0] - x.t1 < 0.16); if (l) { l.t1 = r[0]; if (r[4] > l.d) { l.d = r[4]; l.b = r[5]; l.at = r[0]; l.k = r[6]; } } else runs.push({ n: r[3], c: r[1], m: r[2], t0: r[0], t1: r[0], d: r[4], b: r[5], at: r[0], k: r[6] }); }
  for (const r of runs) console.log(`${r.t0.toFixed(2).padStart(6)}-${r.t1.toFixed(2).padEnd(6)} ${r.c.padEnd(8)} ${String(r.m).padEnd(7)} in ${r.n.padEnd(8)} up to ${r.d.toFixed(2)} (${r.b}, ${r.k} points, at ${r.at})`);
  console.log('skinwall: played', out.play.toFixed(1), 's,', out.N, 'points,', runs.length, 'touches'); await b.close(); srv.close();
})();
