// parts.cjs <docs> "<query>" "<t1,t2,...>" [top=24] : what one frame draws, by pass (main, mirror, shadow, other) and by mesh name; triangles / calls
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [,, docs, query = '', times, top = 24] = process.argv, T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(docs, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }); await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +(process.env.VW || 206), height: +(process.env.VH || 457) } });
  p.on('pageerror', (e) => console.log('PAGEERROR', String(e.stack || e).slice(0, 600)));
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=${process.env.Q || 'high'}&pr=1&seed=1&${query}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 100000 });
  await p.evaluate(() => { const a = window.__app, r = a.gfx.renderer, o = r.renderBufferDirect.bind(r); a.game.startRun(false); window.__c = {};
    r.renderBufferDirect = (cam, sc, geo, mat, obj, group) => { const pass = sc === null || mat.isMeshDepthMaterial || mat.type === 'MeshDepthMaterial' ? 'shadow' : cam === a.gfx.mirror?.cam ? 'mirror' : cam === a.camera ? 'main' : 'other';
      const n0 = r.info.render.triangles; o(cam, sc, geo, mat, obj, group); let q = obj, nm = obj.name; while (!nm && q.parent) { q = q.parent; nm = q.name ? q.name + '>' : ''; } let own = ''; q = obj; while (q) { if (q.name && q !== obj) { own = q.name; break; } q = q.parent; }
      const k = pass + ' ' + (own && !nm.endsWith('>') ? own + '/' : '') + (nm || '?'), c = (window.__c[k] ||= [0, 0]); c[0] += r.info.render.triangles - n0; c[1]++; }; });
  let done = 0; for (const t of times.split(',').map(Number)) { const n = Math.round(t * 60) - done; done += Math.max(0, n);
    const c = await p.evaluate((n) => { const a = window.__app, g = a.game; for (let i = 0; i < n - 1; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); } if (g.state === 'play') a.bot(); a.frame(1 / 60); window.__c = {}; a.frame(1 / 60); return { clip: g.clip?.name, c: window.__c }; }, n); done++;
    const L = Object.entries(c.c), S = {}; for (const [k, v] of L) { const q = k.split(' ')[0]; (S[q] ||= [0, 0]); S[q][0] += v[0]; S[q][1] += v[1]; }
    console.log(`== ${t} ${c.clip}  all ${L.reduce((a, q) => a + q[1][0], 0)} tris ${L.reduce((a, q) => a + q[1][1], 0)} calls |`, Object.entries(S).map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join('  '));
    console.log(L.sort((a, b) => b[1][0] - a[1][0]).slice(0, +top).map(([k, v]) => `   ${v[0]}/${v[1]} ${k}`).join('\n')); }
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
