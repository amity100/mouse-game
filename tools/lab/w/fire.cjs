// fire.cjs <docs> "<query>" <t,...> <out prefix|-> (env T: least brightness) : lone, much too bright pixels (they become glowing stars). From phonelook.cjs <docs> "<query>" <t> <out prefix> "<k1,k2,...>" [dpr] : the picture exactly as a phone gets it (two points to the pixel, its own settings), at several drawn sizes (k: share of the biggest one). k "x" = as it is (for older builds)
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, q, t, out, ks = '1', dpr = '2'] = process.argv.slice(2), root = path.resolve(docs);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: +(process.env.VW || 412), height: +(process.env.VH || 883) }, deviceScaleFactor: +dpr, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=high&pr=${dpr}${/seed=/.test(q) ? '' : '&seed=1'}${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 170000 });
  await p.evaluate(() => { if (window.__LENS) window.__LENS.all = true; window.__app.game.startRun(false); });
  let i = 0, done = 0; for (const t1 of t.split(',').map(Number)) {
    const n = Math.round(t1 * 60) - done; done += n; await p.evaluate((n) => { const a = window.__app, g = a.game; for (let i = 0; i < n - 1; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); } if (g.state === 'play') a.bot(); a.frame(1 / 60); }, n);
    const r = await p.evaluate((T) => { const a = window.__app, G = a.gfx; G.scale(1); G.render(a.scene, a.camera, 0); G.render(a.scene, a.camera, 0); const rt = G.rtScene, w = rt.width, h = rt.height, B = new Uint16Array(w * h * 4); G.r ? 0 : 0; const R = G.renderer || G.r || a.renderer; R.readRenderTargetPixels(rt, 0, 0, w, h, B);
      const half = (x) => { const e = (x >> 10) & 31, m = x & 1023, s = x & 32768 ? -1 : 1; return e === 0 ? s * m * 2 ** -24 : e === 31 ? (m ? NaN : s * Infinity) : s * (1 + m / 1024) * 2 ** (e - 15); }; const L = new Float32Array(w * h); let bad = 0; for (let i = 0; i < w * h; i++) { const x = half(B[i * 4]), y = half(B[i * 4 + 1]), z = half(B[i * 4 + 2]); L[i] = Math.max(x, y, z); if (!Number.isFinite(x + y + z)) { bad++; L[i] = 9999; } }
      const out = []; for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const v = L[y * w + x]; if (v < T) continue; let n = 0, m = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (L[(y + j) * w + x + i] > v * 0.25) n++; if (n <= 6) out.push([Math.round(v), +(x / w).toFixed(4), +(1 - y / h).toFixed(4), n]); }
      out.sort((p, q) => q[0] - p[0]); return { t: a.game.clip?.name + ' ' + (a.game.clip?.t ?? 0).toFixed(2), w, h, bad, n: out.length, top: out.slice(0, 14) }; }, +(process.env.T || 12)); console.log(JSON.stringify(r)); if (out !== '-') await p.screenshot({ path: out + '_' + (i++) + '.png' });
  }
  console.log(t, JSON.stringify(await p.evaluate(() => { const a = window.__app, g = a.gfx; return { clip: a.game.clip?.name, w: g.w, h: g.h, cfg: g.cfg, mirror: g.mirror?.rt?.width }; })));
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
