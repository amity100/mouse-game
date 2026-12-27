// seecmp.cjs <docs dir> <out dir> <label> <W> <H> "<query>" [every, steps] [wild] [seconds]: DOES ANYBODY MISS THE TRIANGLES THAT sight.bin LEAVES OUT?
// Plays the same run twice, side by side - once as it is, once with &see=all (nothing left out) - with the same dice, and compares the finished pictures. Prints every picture that differs
// and keeps the worst of them (<out>/<label>_<seconds>_a.png / _b.png). NOMIRROR=1: without the floor's reflections (its coarse copies are cut differently: they never agree to the last pixel).
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const [docs, outDir, label, W, H, q = '', every = '45', wild = '0', secs = '170'] = process.argv.slice(2), root = path.resolve(docs); fs.mkdirSync(outDir, { recursive: true });
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' }, got = {};
  const server = http.createServer((q, r) => {
    if (q.method === 'POST') { const c = []; q.on('data', (d) => c.push(d)).on('end', () => { got[q.url.slice(1)] = Buffer.concat(c); r.writeHead(200); r.end('ok'); }); return; }
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((r) => server.listen(0, r));
  const open = async (more) => {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), page = await (await b.newContext({ viewport: { width: +W, height: +H }, isMobile: +W < +H, hasTouch: +W < +H, deviceScaleFactor: 1 })).newPage();
    await page.addInitScript(() => { let s = -1; window.__seed = (k) => { s = k; }; Math.random = () => { if (s < 0) return 0.37;          // (while loading: always the same number - the two load different things)
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; });
    page.on('pageerror', (e) => console.log('[pageerror]', (e.stack || e.message).slice(0, 500)));
    await page.goto(`http://localhost:${server.address().port}/?shot=1&q=high&pr=1&immortal=1${q}${more}`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
    await page.evaluate(([wild, nomirror]) => { let s = 777; window.__wild = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; }; window.__wk = wild; if (nomirror) window.__app.gfx.mirror = null; if (window.__LENS) window.__LENS.all = true; __seed(99); window.__app.game.startRun(false); }, [+wild, !!process.env.NOMIRROR]); return { b, page };
  };
  const [A, B] = await Promise.all([open(''), open('&see=all')]), n = +every, worst = []; let pics = 0, bad = 0;
  const step = (P, k) => P.page.evaluate(async ({ n, k }) => {
    const a = window.__app, g = a.game; for (let i = 0; i < n; i++) { __seed(1000 + (window.__n = (window.__n || 0) + 1) * 7919); if (g.state === 'play') { a.bot(); if (__wk && __wild() < __wk / 60 && g.clip?.type === 'run') try { g.player.input(['left', 'right', 'up', 'down', 'left', 'right'][__wild() * 6 | 0]); } catch (e) {} } const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); }
    a.gfx.render(a.scene, a.camera, 1 / 60); const gl = a.gfx.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); await fetch('/' + k, { method: 'POST', body: px }); return [g.state, g.clip?.name, +(g.clip?.t || 0).toFixed(2), w, h];
  }, { n, k });
  const png = (buf, w, h, f) => { const z = require('node:zlib'), raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = ((h - 1 - y) * w + x) * 4, d = y * (w * 3 + 1) + 1 + x * 3; raw[d] = buf[s]; raw[d + 1] = buf[s + 1]; raw[d + 2] = buf[s + 2]; }
    const crc = (b) => { let c, r = ~0; for (let i = 0; i < b.length; i++) { c = (r ^ b[i]) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; r = (r >>> 8) ^ c; } return ~r >>> 0; }, ch = (t, d) => { const l = Buffer.alloc(4), e = Buffer.alloc(4), b = Buffer.concat([Buffer.from(t), d]); l.writeUInt32BE(d.length); e.writeUInt32BE(crc(b)); return Buffer.concat([l, b, e]); }, ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
    fs.writeFileSync(f, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', ih), ch('IDAT', z.deflateSync(raw, { level: 1 })), ch('IEND', Buffer.alloc(0))])); };
  for (let t = 0; t < +secs * 60; t += n) {
    const [s, s2] = await Promise.all([step(A, 'a'), step(B, 'b')]), a = got.a, b = got.b, w = s[3], h = s[4]; pics++; let m = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; if (JSON.stringify(s) !== JSON.stringify(s2)) { console.log('the runs part at', s.join(' '), '|', s2.join(' ')); break; }
    for (let i = 0; i < a.length; i += 4) { const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); if (d > 36) { m++; const p = i >> 2, x = p % w, y = h - 1 - (p / w | 0); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    if (m > 6) { bad++; console.log(((t + n) / 60).toFixed(2), s.slice(0, 3).join(' '), m, 'px', `${x0},${y0} - ${x1},${y1}`); worst.push([m, ((t + n) / 60).toFixed(2), Buffer.from(a), Buffer.from(b), w, h]); worst.sort((p, q) => q[0] - p[0]); worst.length = Math.min(worst.length, 6); }
    if (s[0] === 'results') break;
  }
  for (const [, t, a, b, w, h] of worst) { png(a, w, h, path.join(outDir, `${label}_${t}_a.png`)); png(b, w, h, path.join(outDir, `${label}_${t}_b.png`)); }
  console.log(label, pics, 'pictures compared,', bad, 'differ'); await A.b.close(); await B.b.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
