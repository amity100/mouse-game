// dump.cjs <docs dir> <out dir> [bake,...]: opens the built game with ?oven=1 and writes, for every bake (kitchen, dining, alley), the triangles of its
// sets with their BARE colours (before any painted light), what glows, and the lamps that were registered while the set was built (src/look/facet.js OVEN).
//   <out>/<bake>/tri.pos tri.col tri.emi tri.fl + meshes.json (the order and the vertex count of every mesh) + lights.json
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, outDir, only] = process.argv.slice(2), root = path.resolve(docs);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const server = http.createServer((q, r) => {
    if (q.method === 'POST') { const f = path.join(outDir, decodeURIComponent(q.url.slice(1)).replace(/[^\w./]/g, '').replace(/\.\./g, '')); fs.mkdirSync(path.dirname(f), { recursive: true }); q.pipe(fs.createWriteStream(f)).on('finish', () => { r.writeHead(200); r.end('ok'); }); return; }
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((r) => server.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const page = await (await b.newContext({ viewport: { width: 120, height: 200 } })).newPage();
  page.on('pageerror', (e) => console.log('[pageerror]', (e.stack || e.message).slice(0, 700))); page.on('console', (m) => { if (m.type() === 'error') console.log('[console]', m.text().slice(0, 300)); });
  await page.goto(`http://localhost:${server.address().port}/?shot=1&oven=1&q=low&pr=1`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const info = await page.evaluate(async (only) => {
    const O = window.__oven, sc = window.__app.scene; sc.updateMatrixWorld(true); const res = {};
    const send = (n, arr) => fetch('/' + n, { method: 'POST', body: new Blob([arr]) });
    for (const [bake, sets] of Object.entries(O.bakes)) {
      if (only && !only.split(',').includes(bake)) continue;
      const list = O.meshes.filter((m) => sets.includes(m.set)); let n = 0; for (const { mesh } of list) n += mesh.geometry.attributes.position.count;
      const P = new Float32Array(n * 3), C = new Float32Array(n), E = new Float32Array(n), F = new Uint32Array(n / 3), meshes = []; let at = 0; const e0 = [0, 0, 0];
      for (const { mesh: o, set, kind } of list) {
        const g = o.geometry, a = g.attributes.position.array, raw = g.userData.raw, pb = g.userData.pbr, m = o.matrixWorld.elements, k = g.attributes.position.count; meshes.push({ name: o.name, set, n: k, at, kind }); const two = o.material.side === 2, leaf = kind === 'leaf';
        for (let i = 0; i < k; i++) { const x = a[i * 3], y = a[i * 3 + 1], z = a[i * 3 + 2]; P[(at + i) * 3] = m[0] * x + m[4] * y + m[8] * z + m[12]; P[(at + i) * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; P[(at + i) * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]; }
        for (let t = 0; t < k / 3; t++) { const c = [0, 1, 2].map((q) => (raw[t * 9 + q] + raw[t * 9 + 3 + q] + raw[t * 9 + 6 + q]) / 3), gl = pb[t * 9 + 2], me = pb[t * 9 + 1], T = at / 3 + t;
          for (let q = 0; q < 3; q++) { C[T * 3 + q] = me > 0.5 ? c[q] * 0.8 : c[q]; E[T * 3 + q] = c[q] * gl; }          // (metal throws its reflection back, coloured: treated as a coloured wall)
          F[T] = (gl > 0.95 ? 1 : 0) | (two ? 2 : 0) | (leaf ? 4 : 0) | (Math.abs(pb[t * 9] - 0.949) < 2e-4 ? 8 : 0); }          // (8: mortar - it takes the light that falls before the stones, not the dark behind them: room.js)
        at += k;
      }
      await send(bake + '/tri.pos', P); await send(bake + '/tri.col', C); await send(bake + '/tri.emi', E); await send(bake + '/tri.fl', F);
      const L = O.lights.filter((l) => sets.includes(l.set)); await send(bake + '/meshes.json', JSON.stringify(meshes)); await send(bake + '/lights.json', JSON.stringify({ lights: L, portals: O.portals.filter((l) => sets.includes(l.set)) }));
      res[bake] = { tris: n / 3, lights: L.length, meshes: meshes.map((m) => `${m.set}:${m.name}:${m.n / 3}`) };
    }
    return res;
  }, only || null);
  console.log(JSON.stringify(info, null, 1)); await b.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
