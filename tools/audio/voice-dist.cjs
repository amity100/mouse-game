// Lines from a distance, checked live (built game, docs/): audio.js voice(who, text, power, at). A real page, a real tap (the
// AudioContext runs), then the run picks up at the escape (the kitchen's shouts behind him, the corridor, the storeroom's row and
// the attack) on the autopilot, in real time. For every line that was given a source: its distance from the rat, the gain and the
// low-pass cut-off the graph REALLY has (read back from the nodes, not the targets), the duck depth - at the start, the middle and
// the end of the line. Also: the duck the room / music really got (busGM gain) while each line played.
//   npx vite build && node tools/audio/voice-dist.cjs [seed=1] [--json=out.json]
const { chromium } = require('playwright');
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path');
(async () => {
  const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
  const seed = +(args.find((a) => !a.startsWith('--')) || 1);
  const root = path.resolve('docs');
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.pack': 'application/octet-stream' };
  const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => server.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 400)));
  await p.goto(`http://localhost:${server.address().port}/?q=low&pr=0.3&seed=${seed}`);
  await p.waitForFunction(() => window.__app?.game?.state === 'title', null, { timeout: 200000 });
  await p.touchscreen.tap(206, 500);
  await p.waitForFunction(() => { const i = window.__app.audio.clipInfo(); return i.loaded.length >= i.files; }, null, { timeout: 60000 });
  await p.evaluate(() => {
    const a = window.__app, g = a.game, A = a.audio;
    // the music on (it is in the storeroom: the chef's scream started it), so the duck can be seen on its bus
    A.music(true);
    g.state = 'play'; g.ci = g.clips.findIndex((c) => c.name === 'escape'); g.clip = g.clips[g.ci]; g.clip.enter(g.clip.s0); g.director.cut();
    window.__duck = [];
    setInterval(() => { try { a.bot(); } catch {} }, 16);
    setInterval(() => { window.__duck.push({ t: A.ctx.currentTime, gm: A.busGM.gain.value, dk: A._dk, clip: g.clip?.name }); }, 50);
  });
  await p.waitForFunction(() => { const g = window.__app.game; return g.state === 'results' || g.clip?.name === 'gap' || g.fails > 0; }, null, { timeout: 240000, polling: 200 });
  await p.waitForTimeout(1500);
  const r = await p.evaluate(() => ({ lines: window.__app.audio.vxDist, log: window.__app.audio.callLog().filter((e) => e.k === 'voice'), fails: window.__app.game.fails, duck: window.__duck }));
  console.log(`seed ${seed}: ${r.lines.length} lines from a distance (fails in the pass: ${r.fails})`);
  console.log('line                                  |  start: dist   gain cutoff  duck | middle: dist   gain cutoff  duck |    end: dist   gain cutoff  duck');
  const f = (o) => o ? `${String(o.d).padStart(6)} ${o.g.toFixed(3).padStart(6)} ${String(o.fc).padStart(6)} ${o.dk.toFixed(2).padStart(5)}` : '     -      -      -     -';
  // the music bus under each line: its lowest gain while the line played, against the music's level (0.42) and a near line's duck (x0.4 = 0.168)
  const gmUnder = (l) => { const D = r.duck.filter((e) => e.t >= l.t0 && e.t <= l.t1 + 0.1); return D.length ? Math.min(...D.map((e) => e.gm)) : null; };
  console.log('(music bus under the line: lowest gain while it played; the music sits at 0.420, a near line ducks it to 0.168)');
  for (const l of r.lines) { const gm = gmUnder(l); console.log(`${(l.who + ': ' + l.text).slice(0, 37).padEnd(37)} | ${f(l.start)} | ${f(l.mid)} | ${f(l.end)} | music ${gm === null ? '-' : gm.toFixed(3)}${l.cut ? '  (cut by his next line)' : ''}`); }
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(r, null, 1));
  console.log(errs.length ? 'ERRORS: ' + errs.join(' ; ') : 'no page errors');
  await b.close(); server.close();
})();
