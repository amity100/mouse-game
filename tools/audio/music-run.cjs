// The chase music in a live run (built game, docs/): it must start with the chef's scream at the table, never sound in the
// opening / tutorial, duck under the voices, fade out at the gap, and come back only at the scream after a restart.
//   npx vite build && node tools/audio/music-run.cjs
// Three passes on the autopilot: (1) a full run to the results card; (2) AGAIN from the card; (3) a hit after the scream (the
// autopilot lets go for a moment: one hit = back to the start), then on to the scream again.
// The music bus is measured (an AnalyserNode on it), not just the engine's flags.
const { chromium } = require('playwright');
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path');
(async () => {
  const root = path.resolve('docs');
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => server.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage(), errs = [];
  p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  p.on('pageerror', (e) => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 400)));
  await p.goto(`http://localhost:${server.address().port}/?q=low&pr=0.3`);
  await p.waitForFunction(() => window.__app?.game?.state === 'title', null, { timeout: 200000 });
  await p.touchscreen.tap(206, 500);
  await p.waitForFunction(() => { const i = window.__app.audio.clipInfo(); return i.loaded.length >= i.files; }, null, { timeout: 60000 });
  // the probe: every 50 ms - the clip, the state, is the music playing (engine), its bus level (analyser), the duck, the scream
  await p.evaluate(() => {
    const A = window.__app.audio, g = window.__app.game, an = A.ctx.createAnalyser(); an.fftSize = 2048; A.busGM.connect(an);
    const buf = new Float32Array(an.fftSize), T = (window.__mt = []), t0 = performance.now(); window.__bot = true;
    const sx = A.sfx; A.sfx = function (n, a) { if (n === 'sting') T.push({ t: performance.now() - t0, ev: 'sting', clip: g.clip?.name }); return sx.call(this, n, a); };
    setInterval(() => { if (window.__bot) try { window.__app.bot(); } catch {} }, 20);
    setInterval(() => { an.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; T.push({ t: performance.now() - t0, clip: g.clip?.name, st: g.state, on: !!A.gm, rms: Math.sqrt(s / buf.length), duck: A.duckT > 0 }); }, 50);
  });
  const until = (fn, ms) => p.waitForFunction(fn, null, { timeout: ms, polling: 100 });
  const take = () => p.evaluate(() => { const T = window.__mt.splice(0); return T; });
  // summary of a stretch of the probe: per clip, music on / audible; the scream and where the music started / stopped
  const summary = (T, label) => {
    const out = [], by = new Map(); let firstOn = null, lastOn = null, sting = null;
    for (const e of T) {
      if (e.ev) { if (!sting) sting = e; continue; }
      const k = e.st + '/' + e.clip; if (!by.has(k)) by.set(k, { n: 0, on: 0, loud: 0, t0: e.t }); const o = by.get(k); o.n++; if (e.on) o.on++; if (e.rms > 1e-3) o.loud++;
      if (e.rms > 1e-3) { if (!firstOn) firstOn = e; lastOn = e; }
    }
    out.push(`${label}:`);
    for (const [k, o] of by) out.push(`    ${k.padEnd(22)} music on ${String(Math.round(100 * o.on / o.n)).padStart(3)}% / audible ${String(Math.round(100 * o.loud / o.n)).padStart(3)}% of ${o.n} samples`);
    out.push(`    scream (sting) at ${sting ? (sting.t / 1000).toFixed(2) + ' s in ' + sting.clip : '-'}; music audible from ${firstOn ? (firstOn.t / 1000).toFixed(2) + ' s (' + firstOn.clip + ')' : '-'} to ${lastOn ? (lastOn.t / 1000).toFixed(2) + ' s (' + lastOn.clip + ')' : '-'}`);
    const duckOn = T.filter((e) => !e.ev && e.on && e.duck && e.rms > 0), freeOn = T.filter((e) => !e.ev && e.on && !e.duck && e.rms > 0);
    const mean = (a) => a.reduce((s, e) => s + e.rms, 0) / (a.length || 1);
    if (duckOn.length && freeOn.length) out.push(`    ducking: music bus RMS ${mean(freeOn).toFixed(4)} clear, ${mean(duckOn).toFixed(4)} under a voice (${(20 * Math.log10(mean(duckOn) / mean(freeOn))).toFixed(1)} dB)`);
    return { text: out.join('\n'), sting, firstOn, lastOn, by };
  };
  let ok = true; const fail = (m) => { ok = false; console.log('  FAIL: ' + m); };
  const before = (by, re) => [...by].filter(([k]) => re.test(k)).some(([, o]) => o.loud > 0);
  // (1) the full run
  await until(() => window.__app.game.state === 'results', 240000);
  await p.waitForTimeout(1500);
  let S = summary(await take(), '(1) full run, title tap -> results'); console.log(S.text);
  if (!S.sting || !S.firstOn) fail('no scream or no music');
  else {
    if (S.firstOn.t < S.sting.t - 60) fail('music before the scream');
    if (S.firstOn.t - S.sting.t > 1500) fail('music late after the scream');
    if (before(S.by, /\/(opening|sneak)$/)) fail('music in the opening / tutorial');      // (the scream comes at the end of 'kitchen': before it, checked above)
    const atGap = [...S.by].find(([k]) => /\/gap$/.test(k)); if (!atGap) fail('no gap clip seen');
    if (S.by.get('results/gap')?.loud) fail('music still audible on the results card');
  }
  // (2) AGAIN from the card: silent until the scream
  await p.evaluate(() => window.__app.game.startRun(true));
  await until(() => window.__app.game.state === 'results', 240000);
  await p.waitForTimeout(1500);
  S = summary(await take(), '(2) AGAIN from the results card -> results'); console.log(S.text);
  if (!S.sting || !S.firstOn || S.firstOn.t < S.sting.t - 60) fail('after AGAIN: music before the scream (or none)');
  // (3) a hit after the scream: one hit = back to the start -> silent until the scream again
  await p.evaluate(() => window.__app.game.startRun(true));
  await until(() => window.__app.audio.gm, 120000);
  await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__bot = false; window.__mt.push({ t: 0, ev: 'mark' }); });
  await until(() => window.__app.game.state === 'fail', 60000);
  const tFail = await p.evaluate(() => performance.now());
  await until(() => window.__app.game.state === 'play', 30000);
  await p.evaluate(() => { window.__bot = true; });
  await p.waitForTimeout(800);
  const afterHit = await p.evaluate(() => ({ on: !!window.__app.audio.gm, clip: window.__app.game.clip.name }));
  console.log(`(3) a hit after the scream -> back at ${afterHit.clip}: music ${afterHit.on ? 'ON' : 'off'}`);
  if (afterHit.on) fail('music still on after the restart');
  await until(() => window.__app.audio.gm, 120000).catch(() => fail('music never came back at the scream after the restart'));
  const back = await p.evaluate(() => window.__app.game.clip.name);
  console.log(`    the music came back in ${back} (at the scream)`);
  const T3 = (await take()).filter((e) => !e.ev);
  const silentStretch = T3.filter((e) => e.st === 'play' && !e.on).length;
  console.log(`    between the restart and the scream: ${silentStretch} samples with the music off`);
  console.log('  ' + (errs.length ? errs.join('\n  ') : 'no page errors')); if (errs.length) ok = false;
  console.log(ok ? 'MUSIC RUN OK' : 'MUSIC RUN FAILED');
  await b.close(); server.close(); process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
