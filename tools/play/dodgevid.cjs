// node tools/play/dodgevid.cjs <out.mp4> <seed> <plan> [fromClip=storeroom] [toSec after start=14] [--fps=30] [--sim=60] [--after=1.6] [--lane=-1|0|1: he starts the filmed clip in that lane]
// Film a scripted pass (the autopilot's videos only ever play the hint's answer): the run is played by the autopilot up to
// `fromClip` without rendering, then filmed. In that clip each threat named in the plan is met the plan's way, everything else
// by the hint. plan: comma list of  type:answer@tti  (answer: none / left / right / up / down / hint; tti: when the swipe is made,
// seconds before the blow) e.g.  swat:right@0.6,pin:left@0.8,bat:down@0.5,grab:up@0.6   or   bat:none  (let it land).
// Stops --after s after a fail (the gag and the iris) or at toSec. Frames are 412x915 (portrait), q=high.
// --sim: the game's own step rate (60: a 60 Hz phone; 30: every frame a 1/30 s step, as a slow phone plays it)
const { chromium } = require('playwright');
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path'); const { execFileSync } = require('node:child_process');
(async () => {
  const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
  const [out, seedA = '1', planA = '', fromClip = 'storeroom', toA = '14', extra = ''] = args.filter((a) => !a.startsWith('--'));
  const fps = +(opt.fps || 30), sim = +(opt.sim || 60), after = +(opt.after || 1.6), n = Math.max(1, Math.round(sim / fps));
  const plan = Object.fromEntries(planA.split(',').filter(Boolean).map((x) => { const [k, v] = x.split(':'); const [d, t] = v.split('@'); return [k, { d, t: +(t || 0) }]; }));
  const root = path.resolve('docs'), frames = out.replace(/\.mp4$/, '') + '_frames';
  fs.rmSync(frames, { recursive: true, force: true }); fs.mkdirSync(frames, { recursive: true });
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => server.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 400)));
  await p.goto(`http://localhost:${server.address().port}/?shot=1&q=high&pr=1&nobot=1&seed=${seedA}${extra}`);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await p.evaluate(([plan, fromClip, LANE]) => {
    const a = window.__app, g = a.game; g.startRun(false);
    const done = new Set(); window.__log = [];
    // the player: the hint, except for a planned threat (the nearest one not yet behind him)
    window.__drive = () => {
      const c = g.clip; if (!c || c.type !== 'run' || g.state !== 'play') return;
      if (LANE !== null && c.name === fromClip && c.s < c.s0 + 14 && g.player.lane !== LANE && !g.player.air) { g.player.input(g.player.lane < LANE ? 'right' : 'left'); return; }
      let near = null, nt = 1e9; if (c.name === fromClip) for (const h of c.hazards) { if (h.off) continue; const tti = (h.sHit - c.s) / c.speed; if (tti > -0.3 && tti < nt && plan[h.type]) { near = h; nt = tti; } }
      const P = near && nt < 1.9 ? plan[near.type] : null;
      if (P) { if (P.d === 'hint') { if (c.lastHint && c.lastHint.length) g.player.input(c.lastHint[0]); } else if (P.d !== 'none' && !done.has(near) && nt <= P.t) { done.add(near); g.player.input(P.d); window.__log.push(`${near.type}: ${P.d} at tti ${nt.toFixed(2)} (lane ${g.player.lane})`); } return; }
      if (c.lastHint && c.lastHint.length) g.player.input(c.lastHint[0]);
    };
    const step = (dt) => { window.__drive(); const d = g.update(dt) ?? 0; a.ambient.update(d, a.camera.position); a.particles.update(d); a.lights.update(a.focus, d); };
    for (let i = 0; i < 60 * 120 && g.state !== 'results'; i++) { if (g.clip && g.clip.name === fromClip && g.state === 'play') break; step(1 / 60); }
    window.__step = step;
  }, [plan, fromClip, opt.lane === undefined ? null : +opt.lane]);
  const total = Math.round(+toA * fps); let k = 0, failAt = -1, last = '';
  for (; k < total; k++) {
    const info = await p.evaluate(([n, sim]) => { const a = window.__app, g = a.game; for (let i = 0; i < n - 1; i++) window.__step(1 / sim); window.__drive(); a.frame(1 / sim); return { clip: g.clip?.name, state: g.state, fails: g.fails, kind: g.failKind, hz: g.failInfo?.hazard?.type }; }, [n, sim]);
    await p.screenshot({ path: path.join(frames, `f${String(k).padStart(5, '0')}.png`) });
    if (info.clip !== last) { console.log(`${(k / fps).toFixed(2)}s -> ${info.clip}`); last = info.clip; }
    if (info.fails && failAt < 0) { failAt = k; console.log(`${(k / fps).toFixed(2)}s FAIL ${info.kind} (${info.hz})`); }
    if (failAt >= 0 && k - failAt > after * fps) { k++; break; }
    if (info.state === 'results') { k++; break; }
  }
  console.log((await p.evaluate(() => window.__log)).join('\n'));
  await b.close(); server.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', path.join(frames, 'f%05d.png'), '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-movflags', '+faststart', out]);
  console.log(`video: ${out} (${k} frames, ${(k / fps).toFixed(1)} s at ${fps} fps; frames kept in ${frames})`);
})();
