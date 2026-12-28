// says.cjs <docs> <seed> <W> <H> <seconds> [extra query] : every line somebody says (bubble) and every voice, with its time, for the first so many seconds; and what each of the kitchen's people is doing (phase changes)
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const root = path.resolve(process.argv[2]), seed = process.argv[3] || '1', W = +(process.argv[4] || 384), H = +(process.argv[5] || 684), T = +(process.argv[6] || 40), q = process.argv[7] || '';
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
  const srv = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const page = await (await b.newContext({ viewport: { width: W, height: H } })).newPage(); page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${srv.address().port}/?sim=0,0&shot=1&see=all&seed=${seed}${q}`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const out = await page.evaluate((T) => {
    const app = window.__app, g = app.game, res = [], last = {}; let play = 0; const say = g.say.bind(g), voice = g.audio && g.audio.voice ? g.audio.voice.bind(g.audio) : null; g.startRun(false);
    g.say = (...a) => { const r = say(...a); res.push(`${(play / 60).toFixed(2).padStart(6)} say   ${a[0]} ${r === undefined ? '' : r} (${a.slice(1, 4).map((v) => +(+v).toFixed(0)).join(',')})`); return r; }; if (voice) g.audio.voice = (...a) => { res.push(`${(play / 60).toFixed(2).padStart(6)} voice ${a[0]}: ${a[1]}`); return voice(...a); };
    for (let i = 0; i < 60 * (T + 20); i++) { if (g.state === 'results' || play > T * 60) break; app.bot(); const dt = g.update(1 / 60) ?? 0; app.lights.update?.(app.focus, dt, app.camera); if (g.state !== 'play') continue; play++;
      for (const w of (window.__crowd || { workers: [] }).workers) { const k = w.role + (w.spot ? w.spot.x : ''), v = (w.h._film ? 'FILM' : w.phase) + (w.h.root.visible ? '' : ' (off)'); if (last[k] !== v) { last[k] = v; res.push(`${(play / 60).toFixed(2).padStart(6)}   ${k.padEnd(14)} ${v} d ${(w.d || 0).toFixed(0)} alarm ${w.alarm}`); } } }
    return res;
  }, T); console.log(out.join('\n')); await b.close(); srv.close();
})();
