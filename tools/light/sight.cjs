// sight.cjs <docs dir> <out dir> <label> <W> <H> "<query>" [every] [wild] [frames]: WHICH TRIANGLES OF THE SETS DOES ANY LENS EVER SEE?
// Plays the built game (autopilot; wild: with that chance per second it also jumps, slides and changes lanes for no reason) and looks, every few pictures, through the game's own lens - shifted, turned and
// widened a little at random - at the bare sets, every triangle painted in a colour of its own: nothing that moves stands in the way. The same through the floor's mirror.
//   <out>/<label>.<zone>.view.u8, .mirror.u8: how many pixels of every triangle were seen in that part of the game (src/look/sight.js, ZONES); <out>/meshes.json + geo.f32: the meshes in their order and their corners. Then: sightpack.mjs
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, outDir, label, W, H, q = '', every = '4', wild = '0', frames = '99999'] = process.argv.slice(2), root = path.resolve(docs);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
  const server = http.createServer((q, r) => {
    if (q.method === 'POST') { const f = path.join(outDir, decodeURIComponent(q.url.slice(1)).replace(/[^\w./-]/g, '').replace(/\.\./g, '')); fs.mkdirSync(path.dirname(f), { recursive: true }); q.pipe(fs.createWriteStream(f)).on('finish', () => { r.writeHead(200); r.end('ok'); }); return; }
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((r) => server.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const page = await (await b.newContext({ viewport: { width: +W, height: +H }, isMobile: +W < +H, hasTouch: +W < +H })).newPage();
  page.on('pageerror', (e) => console.log('[pageerror]', (e.stack || e.message).slice(0, 700)));
  await page.goto(`http://localhost:${server.address().port}/?shot=1&oven=1&q=high&pr=0.1&immortal=1${q}`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const n = await page.evaluate(async ({ W, H, wild }) => {
    const a = window.__app, T = window.__three, r = a.gfx.renderer, sc = new T.Scene(), list = window.__oven.meshes.filter((m) => m.mesh.parent); a.scene.updateMatrixWorld(true); let at = 0; const items = [];
    for (const { mesh: o, set, kind } of list) {
      const n = o.geometry.attributes.position.count / 3, m = new T.Mesh(o.geometry, new T.RawShaderMaterial({ glslVersion: T.GLSL3, side: o.material.side, uniforms: { uBase: { value: at + 1 } },
        vertexShader: 'in vec3 position; uniform mat4 modelViewMatrix, projectionMatrix; uniform highp int uBase; flat out highp int vId; void main(){ vId = uBase + gl_VertexID / 3; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'precision highp float; precision highp int; flat in highp int vId; out vec4 o; void main(){ o = vec4(float(vId & 255), float((vId >> 8) & 255), float((vId >> 16) & 255), 255.0) / 255.0; }' }));
      m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.matrixWorld.copy(o.matrixWorld); m.frustumCulled = true; sc.add(m); items.push({ o, m, n, at, set, kind, name: o.name }); at += n;
    }
    const big = Math.round(Math.sqrt(640000 * W / H)), hh = Math.round(big * H / W), rt = new T.WebGLRenderTarget(big, hh, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: true }), mw = Math.round(big * 0.55), mh = Math.round(hh * 0.55), rm = new T.WebGLRenderTarget(mw, mh, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: true });
    const ZN = window.__zone, V = Array.from({ length: ZN.n }, () => new Uint8Array(at)), M = Array.from({ length: ZN.n }, () => new Uint8Array(at)), px = new Uint8Array(big * hh * 4), cam = new T.PerspectiveCamera(), mc = new T.PerspectiveCamera(), rnd = () => Math.random() * 2 - 1, up = new T.Vector3(), e = new T.Euler(); for (const c of [cam, mc]) { c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; }
    sc.matrixWorldAutoUpdate = false; r.autoClear = true; const col = new T.Color(0);
    const count = (t, w, h, into) => { r.readRenderTargetPixels(t, 0, 0, w, h, px); const u = new Uint32Array(px.buffer, 0, w * h); for (let i = 0; i < u.length; i++) { const k = u[i] & 0xffffff; if (k && into[k - 1] < 255) into[k - 1]++; } };
    window.__sight = { V, M, items, look() {
      const c = a.camera, zn = Math.max(0, ZN.of(a.game.clip?.name)); c.updateMatrixWorld(); for (const q of items) { let v = q.o.visible; for (let p = q.o.parent; p && v; p = p.parent) v = p.visible; q.m.visible = v; }
      cam.position.setFromMatrixPosition(c.matrixWorld); cam.quaternion.setFromRotationMatrix(c.matrixWorld); const k = Math.random() < 0.25 ? 0 : 1; e.set(rnd() * 0.035 * k, rnd() * 0.045 * k, 0, 'YXZ'); cam.quaternion.multiply(new T.Quaternion().setFromEuler(e)); up.set(rnd() * 0.7 * k, rnd() * 0.35 * k, rnd() * 0.7 * k).applyQuaternion(cam.quaternion); cam.position.add(up);
      cam.fov = Math.min(100, c.fov * (1 + 0.1 * Math.random() * k)); cam.aspect = c.aspect; cam.near = c.near; cam.far = c.far; cam.view = c.view; cam.updateProjectionMatrix(); cam.matrixWorld.compose(cam.position, cam.quaternion, new T.Vector3(1, 1, 1)); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      const cc = r.getClearColor(new T.Color()), ca = r.getClearAlpha(), sm = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setClearColor(col, 0); r.setRenderTarget(rt); r.render(sc, cam); count(rt, big, hh, V[zn]);
      const mir = a.gfx.mirror; if (mir) { const Y = (mir.y || 0) * 2, E = cam.matrixWorld.elements, m = mc.matrixWorld.elements; if (E[13] > Y / 2 + 0.05 && E[13] < Y / 2 + 60) {
        m[0] = -E[0]; m[1] = E[1]; m[2] = -E[2]; m[3] = 0; m[4] = E[4]; m[5] = -E[5]; m[6] = E[6]; m[7] = 0; m[8] = E[8]; m[9] = -E[9]; m[10] = E[10]; m[11] = 0; m[12] = E[12]; m[13] = Y - E[13]; m[14] = E[14]; m[15] = 1;
        mc.matrixWorldInverse.copy(mc.matrixWorld).invert(); mc.projectionMatrix.copy(cam.projectionMatrix); mc.projectionMatrixInverse.copy(cam.projectionMatrixInverse); r.setRenderTarget(rm); r.render(sc, mc); count(rm, mw, mh, M[zn]); } }
      r.setRenderTarget(null); r.setClearColor(cc, ca); r.shadowMap.autoUpdate = sm;
    },
    step() { const g = a.game; if (g.state === 'play') { a.bot(); if (wild && g.clip?.type === 'run' && Math.random() < wild / 60) try { g.player.input(['left', 'right', 'up', 'down', 'left', 'right'][Math.random() * 6 | 0]); } catch (e) {} } const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.lights.update(a.focus, dt); if (a.gfx.mirror) a.gfx.mirror.y = window.__FLOOR.planeY; } };
    return at;
  }, { W: +W, H: +H, wild: +wild });
  let done = 0, looks = 0; const t0 = Date.now(); const st = await page.evaluate(() => { const g = window.__app.game; g.showTitle(); return g.state; }); console.log(label, 'triangles', n, st);
  // the title, then the whole run and what comes after it
  for (let i = 0; i < 6; i++) { await page.evaluate(() => { for (let i = 0; i < 40; i++) { __sight.step(); if (i % 5 === 0) __sight.look(); } }); looks += 8; }
  await page.evaluate(() => { const g = window.__app.game; g.startRun(false); }); let after = 0, clip = '';
  while (done < +frames && after < 5) {
    const s = await page.evaluate(({ every }) => { const g = window.__app.game; for (let i = 0; i < 10 * every; i++) { __sight.step(); if (i % every === 0) __sight.look(); } return [g.state, g.clip?.name, +(g.clip?.t || 0).toFixed(1)]; }, { every: +every });
    done += 10 * +every; looks += 10; if (s[0] === 'results') after++; if (s[1] !== clip) { clip = s[1]; console.log(label, (done / 60).toFixed(1), s.join(' '), looks, ((Date.now() - t0) / 1000).toFixed(0) + 's'); } if (Date.now() - t0 > (+process.env.MAXS || 1500) * 1000) { console.log(label, 'time is up at', clip); break; }
  }
  await page.evaluate(async (label) => {
    const S = window.__sight, send = (n, arr) => fetch('/' + n, { method: 'POST', body: new Blob([arr]) }); for (let z = 0; z < S.V.length; z++) { if (S.V[z].some((x) => x)) await send(label + '.' + z + '.view.u8', S.V[z]); if (S.M[z].some((x) => x)) await send(label + '.' + z + '.mirror.u8', S.M[z]); }
    let n = 0; for (const q of S.items) n += q.n; const P = new Float32Array(n * 9); let at = 0; for (const q of S.items) { P.set(q.o.geometry.attributes.position.array, at * 9); at += q.n; } await send('geo.f32', P); await send('meshes.json', JSON.stringify(S.items.map((q) => ({ key: q.set + ':' + q.name, n: q.n, at: q.at }))));
  }, label);
  console.log(label, 'done', looks, 'looks', ((Date.now() - t0) / 1000).toFixed(0) + 's'); await b.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
