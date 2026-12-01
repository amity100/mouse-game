// sidevid.cjs <out.mp4> <fromSec> <toSec> <fps> <extraQuery> <ox,oy,oz,tx,ty,tz,vfov> [w=640] [h=480] [step=1] :
// like video.cjs (the film on the autopilot, true pacing) but filmed by a witness camera that travels with the chef:
// position = chef + (ox,oy,oz), aim = chef + (tx,ty,tz). For judging his acting and the grip / release / flight of what he throws.
// step: game frames (1/60 s) per captured frame (1 = every frame: slow motion on playback at 30 fps).
const { chromium } = require('playwright');
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const { execFileSync } = require('node:child_process');
(async () => {
  const [out, from = '0', to = '30', fpsArg = '30', extra = '', camArg = '-14,20,16,0,16,-6,50', wArg = '640', hArg = '480', stepArg = ''] = process.argv.slice(2);
  const fps = +fpsArg, t0 = +from, t1 = +to, n = +stepArg || Math.max(1, Math.round(60 / fps)), cam = camArg.split(',').map(Number);
  const root = path.resolve('docs'), frames = out.replace(/\.mp4$/, '') + '_frames';
  fs.rmSync(frames, { recursive: true, force: true }); fs.mkdirSync(frames, { recursive: true });
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => server.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: +wArg, height: +hArg }, deviceScaleFactor: 1 })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 400)));
  await p.goto(`http://localhost:${server.address().port}/?shot=1&q=high&pr=1${extra}`);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await p.evaluate(() => window.__app.game.startRun(false));
  await p.evaluate((skip) => { const a = window.__app, g = a.game; for (let i = 0; i < skip && g.state !== 'results'; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); } }, Math.round(t0 * 60));
  const total = Math.round((t1 - t0) * 60 / n); let k = 0;
  for (; k < total; k++) {
    const info = await p.evaluate(([n, c]) => {
      const a = window.__app, g = a.game; for (let i = 0; i < n - 1; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); }
      if (g.state === 'play') a.bot(); a.frame(1 / 60);
      const ch = g.people.find((h) => h.opt.head === 'chef'), q = ch.root.position; for (const h of g.people) h.skin.visible = true; ch.root.visible = true;
      a.camera.position.set(q.x + c[0], c[1], q.z + c[2]); a.camera.lookAt(q.x + c[3], c[4], q.z + c[5]); a.camera.fov = c[6] || 50; a.camera.aspect = innerWidth / innerHeight; a.camera.updateProjectionMatrix(); a.camera.updateMatrixWorld(); a.gfx.look.dof = 0;
      a.gfx.render(a.scene, a.camera, 1 / 60);
      return { clip: g.clip?.name, state: g.state, s: g.clip?.s };
    }, [n, cam]);
    await p.screenshot({ path: path.join(frames, `f${String(k).padStart(5, '0')}.png`) });
    if (info.state === 'results') { k++; break; }
  }
  await b.close(); server.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', path.join(frames, 'f%05d.png'), '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-movflags', '+faststart', out]);
  console.log(`video: ${out} (${k} frames; frames kept in ${frames})`);
})();
