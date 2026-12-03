// diningvid.cjs <out.mp4> [preset=fly] [fps=30] [extraQuery] [--w=412] [--h=915] [--from=0] [--to=end] [--speed=17]
// PREVIEW ONLY (the new dining hall, src/look/diningpreview.js): the rat runs his provisional route from the hole to the front door
// and every frame is captured (a phone-shaped mp4, no sound). Run from the repo root after `npx vite build`.
const { chromium } = require('playwright');
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const { execFileSync } = require('node:child_process');
(async () => {
  const args = process.argv.slice(2), flags = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('='))), rest = args.filter((a) => !a.startsWith('--'));
  const [out, preset = 'fly', fpsArg = '30', extra = ''] = rest, fps = +fpsArg, W = +(flags.w || 412), H = +(flags.h || 915);
  const root = path.resolve('docs'), frames = out.replace(/\.mp4$/, '') + '_frames';
  fs.rmSync(frames, { recursive: true, force: true }); fs.mkdirSync(frames, { recursive: true });
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json' };
  const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => server.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < H, deviceScaleFactor: 1 })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 400)));
  await p.goto(`http://localhost:${server.address().port}/?dining=${preset}&nogame=1&shot=1&q=high&pr=1&s=${flags.from || 0}${extra}`);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const info = await p.evaluate(() => window.__info); console.log(JSON.stringify(info));
  const len = await p.evaluate(() => window.__dining.path.length), to = flags.to ? +flags.to : len - 1, sp = +(flags.speed || 17);
  const total = Math.round((to - +(flags.from || 0)) / sp * fps); let k = 0;
  for (; k < total; k++) {
    const st = await p.evaluate(([dt, sp]) => { const D = window.__dining; D.running = false; D.place(D.s + sp * dt); D.step(dt); D.render(dt); return { s: D.s, calls: window.__app.gfx.stats.calls, tris: window.__app.gfx.stats.tris }; }, [1 / fps, sp]);
    await p.screenshot({ path: path.join(frames, `f${String(k).padStart(5, '0')}.png`) });
    if (k % 30 === 0) console.log(`frame ${k}/${total} s=${st.s.toFixed(1)} calls=${st.calls} tris=${st.tris}`);
  }
  await b.close(); server.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', path.join(frames, 'f%05d.png'), '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-movflags', '+faststart', out]);
  console.log(`video: ${out} (${k} frames, ${(k / fps).toFixed(1)} s at ${fps} fps)`);
})();
