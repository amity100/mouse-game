// Filmstrips, stills and short films of the hero, without a phone:  (build first: vite build --outDir <somewhere>/docs)
//   node tools/rat/film.cjs --docs=<folder with the build> --out=<folder> "run:zoom,side" "dart:zoom" ...   one contact sheet per scene (one row per view)
//     --n=12 frames, --from=0 --to=<length of the scene>, --w=240 --h=300 per frame, --stage=golden|night|grey|kitchen, --cols=12, --q="&lo=1" (more of the query), --fps=60 (steps)
//   --mp4   a film of every scene and view instead (30 fps);   --one   a single picture per scene and view at --at=<seconds>
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const args = process.argv.slice(2), F = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const i = a.indexOf('='); return i < 0 ? [a.slice(2), true] : [a.slice(2, i), a.slice(i + 1)]; })), specs = args.filter((a) => !a.startsWith('--'));
(async () => {
  const root = path.resolve(F.docs || 'docs'), out = path.resolve(F.out || '.'), W = +(F.w || 240), H = +(F.h || 300), N = +(F.n || 12); fs.mkdirSync(out, { recursive: true });
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
  const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => server.listen(0, r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const pg = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage(); pg.on('pageerror', (e) => console.log('pageerror ' + (e.stack || e.message).slice(0, 900))); pg.on('console', (m) => { if (m.type() === 'error' || (F.log && m.type() !== 'debug')) console.log('[' + m.type() + '] ' + m.text().slice(0, 900)); });
  const t0 = Date.now(); await pg.goto(`http://localhost:${server.address().port}/?rat=idle&nogame=1&shot=1&q=high&pr=${F.pr || 1}&stage=${F.stage || 'golden'}${F.q || ''}`); await pg.waitForFunction(() => window.__ready === true, null, { timeout: 180000 }); console.log(`ready ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  const save = (file, url) => fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
  for (const spec of specs) {
    const [scene, vs = 'zoom', a, z] = spec.split(':'), views = vs.split(','), t1 = Date.now();
    if (F.mp4) for (const v of views) {
      const dir = path.join(out, `${scene}_${v}_frames`); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); const len = z ? +z - +(a || 0) : await pg.evaluate((s) => window.__rat.scenes[s]?.len || 3, scene), n = Math.round(len * 30); await pg.evaluate(([s, w, f]) => { const R = window.__rat; R.reset(s); R.lens(w); for (let i = 0; i < f; i++) R.tick(1 / 60); }, [scene, v, Math.round(+(a || 0) * 60)]);
      for (let i = 0; i < n; i++) save(path.join(dir, `f${String(i).padStart(4, '0')}.jpg`), await pg.evaluate(() => { const R = window.__rat; R.tick(1 / 60); R.tick(1 / 60); R.render(1 / 30); return document.getElementById('gl').toDataURL('image/jpeg', 0.92); }));
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '30', '-i', path.join(dir, 'f%04d.jpg'), '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', path.join(out, `${scene}_${v}.mp4`)]); fs.rmSync(dir, { recursive: true, force: true }); console.log(`${scene}_${v}.mp4 ${n} frames ${((Date.now() - t1) / 1000).toFixed(1)}s`);
    } else {
      const cols = F.one ? views.length : Math.min(N, +(F.cols || N)), fps = +(F.fps || 60);
      const url = await pg.evaluate(([scene, views, N, cols, W, H, a, z, one, fps]) => {
        const R = window.__rat, len = R.scenes[scene]?.len || 3, t0 = a !== undefined ? +a : 0, t1 = z !== undefined ? +z : len, rows = one ? 1 : views.length * Math.ceil(N / cols), c = document.createElement('canvas'); c.width = cols * W; c.height = rows * H; const g = c.getContext('2d'), gl = document.getElementById('gl');
        g.font = '11px sans-serif'; if (one) { R.reset(scene); let k = 0; for (; k < Math.round(+one * fps); k++) R.tick(1 / fps); views.forEach((v, i) => { R.lens(v); R.render(1 / 60); g.drawImage(gl, i * W, 0, W, H); }); return c.toDataURL('image/png'); }
        views.forEach((v, j) => { R.reset(scene); R.lens(v); let k = 0; for (let i = 0; i < N; i++) { const to = Math.round((t0 + (t1 - t0) * i / N) * fps); for (; k < to; k++) R.tick(1 / fps); R.render(1 / 60); const x = (i % cols) * W, y = (j * Math.ceil(N / cols) + Math.floor(i / cols)) * H; g.drawImage(gl, x, y, W, H); g.fillStyle = '#fff'; g.fillText(`${(k / fps).toFixed(2)} ${R.mouse.state}`, x + 5, y + 13); } }); return c.toDataURL('image/png');
      }, [scene, views, N, cols, W, H, a || undefined, z || undefined, F.one ? +(F.at || 0.5) || 0.001 : 0, fps]);
      save(path.join(out, `${F.name || scene}.png`), url); console.log(`${scene}.png  ${((Date.now() - t1) / 1000).toFixed(1)}s`);
    }
  }
  await b.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
