// hitch.cjs <docs> "<query>" <seconds> [threshold ms] : plays the whole run with drawing (tiny picture) and lists every picture whose main-thread work took long, with what was new in it
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, q, secs, TH = '14'] = process.argv.slice(2), root = path.resolve(docs);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const p = await (await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=high&pr=0.1&seed=1${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await p.evaluate(() => { const a = window.__app; window.__H = { list: [], n: 0, up: 0, gfx: 0, fr: 0 }; const gl = a.gfx.renderer.getContext(); const o = gl.bufferData.bind(gl); window.__buf = 0; gl.bufferData = (t, d, u) => { window.__buf += typeof d === 'number' ? d : d?.byteLength || 0; return o(t, d, u); }; const L = gl.linkProgram.bind(gl); window.__link = 0; gl.linkProgram = (x) => { window.__link++; return L(x); }; window.__tex = 0; for (const k of ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'texStorage2D', 'texStorage3D']) { const f = gl[k].bind(gl); gl[k] = (...x) => { window.__tex++; return f(...x); }; } a.game.startRun(false); });
  const N = Math.round(+secs * 60); let done = 0;
  while (done < N) {
    const n = Math.min(120, N - done); await p.evaluate(({ n, TH, t0 }) => {
      const a = window.__app, g = a.game, H = window.__H, now = () => performance.now(), R = a.gfx.renderer.info;
      for (let i = 0; i < n; i++) {
        const m = [window.__buf, window.__link, window.__tex, R.memory.geometries, R.memory.textures], c0 = g.clip?.name, t = now(); if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; const t1 = now(); a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt, a.camera); if ((t0 + i) % 3 === 0 || g.clip?.name !== window.__lc) a.gfx.render(a.scene, a.camera, 1 / 60); window.__lc = g.clip?.name; const t2 = now();
        H.n++; H.up += t1 - t; H.gfx += t2 - t1; if (t2 - t > TH) H.list.push({ t: ((t0 + i) / 60).toFixed(2), clip: c0 + (g.clip?.name !== c0 ? '>' + g.clip?.name : ''), up: +(t1 - t).toFixed(1), gfx: +(t2 - t1).toFixed(1), kb: Math.round((window.__buf - m[0]) / 1024), link: window.__link - m[1], tex: window.__tex - m[2], geo: R.memory.geometries - m[3], tx: R.memory.textures - m[4] });
      }
    }, { n, TH: +TH, t0: done }); done += n;
    if (await p.evaluate(() => window.__app.game.state !== 'play' && window.__app.game.state !== 'clip' && !window.__app.game.clip)) break;
  }
  const H = await p.evaluate(() => ({ ...window.__H, mem: performance.memory?.usedJSHeapSize / 1e6 }));
  console.log(`frames ${H.n}, mean update ${(H.up / H.n).toFixed(2)} draw ${(H.gfx / H.n).toFixed(2)} ms; heap ${H.mem.toFixed(0)} MB; ${H.list.length} pictures over ${TH} ms`); for (const x of H.list) console.log(JSON.stringify(x).replace(/"/g, ''));
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
