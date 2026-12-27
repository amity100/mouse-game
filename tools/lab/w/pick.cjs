// pick.cjs <docs> "<query>" <t> "x,y;x,y..." (pixels of a VW x VH picture): the meshes under those pixels, nearest first
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [,, docs, query, t, pts] = process.argv, T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(docs, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }); await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +(process.env.VW || 412), height: +(process.env.VH || 915) } });
  p.on('pageerror', (e) => console.log('PAGEERROR', String(e.stack || e).slice(0, 600)));
  await p.goto(`http://localhost:${srv.address().port}/?shot=1&q=high&pr=1${query}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 }); await p.evaluate(() => window.__app.game.startRun(false));
  const res = await p.evaluate(([n, pts]) => {
    const a = window.__app, g = a.game; for (let i = 0; i < n; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); } a.frame(1 / 60);
    const c = a.camera, W = innerWidth, H = innerHeight; c.updateMatrixWorld(); const V3 = c.position.constructor, out = [];
    for (const [x, y] of pts) {
      const o = c.position.clone(), d = new V3(x / W * 2 - 1, 1 - y / H * 2, 0.5).unproject(c).sub(o).normalize(), hits = [];
      a.scene.traverseVisible((m) => {
        if (!m.isMesh || !m.geometry?.attributes?.position) return; const mats = [].concat(m.material); if (mats.every((k) => k && k.visible === false)) return;
        const P = m.geometry.attributes.position, I = m.geometry.index, e = m.matrixWorld.elements, n = I ? I.count : P.count, A = new V3(), B = new V3(), C = new V3(), E1 = new V3(), E2 = new V3(), H1 = new V3(), S = new V3(), Q = new V3(); let best = 1e9; if (m.isSkinnedMesh || n > 1.2e6) return; const inst = m.isInstancedMesh ? m.count : 1; if (inst > 1) return;
        for (let i = 0; i + 2 < n; i += 3) { const a0 = I ? I.getX(i) : i, b0 = I ? I.getX(i + 1) : i + 1, c0 = I ? I.getX(i + 2) : i + 2; A.fromBufferAttribute(P, a0).applyMatrix4(m.matrixWorld); B.fromBufferAttribute(P, b0).applyMatrix4(m.matrixWorld); C.fromBufferAttribute(P, c0).applyMatrix4(m.matrixWorld); E1.subVectors(B, A); E2.subVectors(C, A); H1.crossVectors(d, E2); const det = E1.dot(H1); if (Math.abs(det) < 1e-9) continue; const f = 1 / det; S.subVectors(o, A); const u = f * S.dot(H1); if (u < 0 || u > 1) continue; Q.crossVectors(S, E1); const v = f * d.dot(Q); if (v < 0 || u + v > 1) continue; const t = f * E2.dot(Q); if (t > 0.05 && t < best) best = t; }
        if (best < 1e8) { let q = m, nm = []; while (q && nm.length < 5) { if (q.name) nm.push(q.name); q = q.parent; } const q2 = o.clone().addScaledVector(d, best); hits.push([+best.toFixed(2), nm.join('<') || m.type, mats.map((k) => k.type + (k.name ? ':' + k.name : '') + (k.transparent ? ' see-through' : '')).join(), q2.toArray().map((v) => +v.toFixed(1)).join(' '), 'order ' + m.renderOrder]); }
      });
      hits.sort((p, q) => p[0] - q[0]); out.push([x + ',' + y, hits.slice(0, 6)]);
    }
    return out;
  }, [Math.round(+t * 60), pts.split(';').map((q) => q.split(',').map(Number))]);
  for (const [k, h] of res) { console.log(k); for (const q of h) console.log('   ' + q.join(' | ')); } await b.close(); srv.close();
})();
