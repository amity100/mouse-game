// video.cjs <out.mp4> [fromSec=0] [toSec=30] [fps=30] [extraQuery] [holdSec=0] : (holdSec: keep filming the end card that long)
// play the film on the autopilot at true pacing,
// skip ahead to fromSec without rendering, then capture every frame until toSec and encode a phone-shaped mp4 (no sound:
// audio needs a real tap and speakers). DPR=1.7 in the environment: a sharper picture. Same conditions as film.cjs (portrait 412x915, q=high). Run from the repo root.
const { chromium } = require('playwright');
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const { execFileSync } = require('node:child_process');
(async () => {
  const [out, from = '0', to = '30', fpsArg = '30', extra = '', holdArg = '0'] = process.argv.slice(2);
  let hold = Math.round(+holdArg * +fpsArg);
  const fps = +fpsArg, t0 = +from, t1 = +to, n = Math.max(1, Math.round(60 / fps));
  const root = path.resolve('docs'), frames = out.replace(/\.mp4$/, '') + '_frames';
  fs.rmSync(frames, { recursive: true, force: true }); fs.mkdirSync(frames, { recursive: true });
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => server.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, deviceScaleFactor: +(process.env.DPR || 1) })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 400)));
  await p.goto(`http://localhost:${server.address().port}/?shot=1&q=high&pr=${process.env.DPR || 1}${extra}`);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await p.evaluate(() => window.__app.game.startRun(false));
  // skip ahead without rendering (the autopilot plays; the world, particles and lights keep stepping)
  await p.evaluate((skip) => { const a = window.__app, g = a.game; for (let i = 0; i < skip && g.state !== 'results'; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); } }, Math.round(t0 * 60));
  const total = Math.round((t1 - t0) * fps); let k = 0, last = '';
  for (; k < total; k++) {
    const info = await p.evaluate((n) => { const a = window.__app, g = a.game; for (let i = 0; i < n - 1; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); } if (g.state === 'play') a.bot(); a.frame(1 / 60); return { clip: g.clip?.name, state: g.state }; }, n);
    await p.screenshot({ path: path.join(frames, `f${String(k).padStart(5, '0')}.png`) });
    if (info.clip !== last) { console.log(`${(t0 + k / fps).toFixed(2)}s -> ${info.clip}`); last = info.clip; }
    if (info.state === 'results' && hold-- <= 0) { k++; break; }
  }
  await b.close(); server.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', path.join(frames, 'f%05d.png'), '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-movflags', '+faststart', out]);
  console.log(`video: ${out} (${k} frames, ${(k / fps).toFixed(1)} s at ${fps} fps; frames kept in ${frames})`);
})();
