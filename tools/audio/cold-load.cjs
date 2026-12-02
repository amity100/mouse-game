// Cold-load check: what does the player hear in the first seconds after the first tap, on a fresh load?
// Watches the AudioSys instance from outside (wraps its low-level players before the tap), so it does not trust the
// engine's own counters: a generated clip = _play / _setBed, synthesis = _speak (formant voice), _sfx (synth sfx),
// _ambEv (synth room events) and the synthesised room beds (fan / sizzle / murmur gains, sampled every 100 ms).
//   npx vite build && node tools/audio/cold-load.cjs [--net=fast|4g|slow|stall] [--cpu=N] [--secs=5] [--root=docs] [--autoplay] [--nobot] [--query=synthfb=1]
//   fast  : no throttling                       4g    : 9 Mbit/s, 60 ms + CPU x2 (a phone on 4G; the default)
//   slow  : 1.6 Mbit/s, 150 ms + CPU x2 (DevTools 'slow 4G / fast 3G')
//   stall : the audio/ files never arrive (the boot gate must time out to silence, never to synthesis)
//   --hang=voices_crew.mp3 : that one sprite never arrives (the manifest and the others do)
//   --stub=no-offline | offline-reject | offline-hang : no OfflineAudioContext / its decode fails / its decode never settles
//     (the early decoder's fallbacks: the sprites must then be decoded by the tap's context)
// Exit code 0 = zero synthesised voice / sfx / ambience in the window, the first tap unlocked the AudioContext, no page errors.
const { chromium } = require('playwright');
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path');
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const i = a.indexOf('='); return i < 0 ? [a.slice(2), '1'] : [a.slice(2, i), a.slice(i + 1)]; }));
const NET = { fast: null, '4g': { latency: 60, down: 9e6 / 8, up: 4e6 / 8 }, slow: { latency: 150, down: 1.6e6 / 8, up: 0.75e6 / 8 }, stall: null };
const net = opt.net || '4g', cpu = +(opt.cpu || (net === 'fast' || net === 'stall' ? 1 : 2)), secs = +(opt.secs || 5);
(async () => {
  const root = path.resolve(opt.root || 'docs');
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const held = [];
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p);
    if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
    const send = () => { res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(res); };
    if (net === 'stall' && /^\/audio\//.test(p)) { held.push(res); return; }       // never answered while the test runs
    if (opt.hang && p === '/audio/' + opt.hang) { held.push(res); return; }
    send();
  });
  await new Promise((r) => server.listen(0, r));
  const args = ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'];
  const b = await chromium.launch({ args });
  const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage(), errs = [];
  // the phone's policy, emulated (headless Chromium never enforces one, and Playwright's evaluate() counts as a gesture): an
  // AudioContext made or resumed outside a trusted pointerup / touchend / click / keydown dispatch is held suspended (as strict
  // as iOS: only inside the handler). OfflineAudioContext is not affected, as on every browser.
  if (opt.stub) await p.addInitScript((stub) => {
    const O = window.OfflineAudioContext;
    if (stub === 'no-offline') { window.OfflineAudioContext = undefined; window.webkitOfflineAudioContext = undefined; }
    else if (stub === 'offline-reject') O.prototype.decodeAudioData = function (ab, ok, err) { const e = new DOMException('stub', 'EncodingError'); if (err) setTimeout(() => err(e)); const r = Promise.reject(e); r.catch(() => {}); return r; };
    else if (stub === 'offline-hang') O.prototype.decodeAudioData = function () { return new Promise(() => {}); };
  }, opt.stub);
  if (!opt.autoplay) await p.addInitScript(() => {
    const AC = window.AudioContext; if (!AC) return; let inG = false;
    for (const e of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(e, (ev) => { if (ev.isTrusted) { inG = true; setTimeout(() => { inG = false; }, 0); } }, { capture: true });
    window.AudioContext = class extends AC {
      constructor(...a) { super(...a); this.__held = !inG; if (this.__held) { const hold = () => { if (this.__held && this.state === 'running') super.suspend(); }; this.addEventListener('statechange', hold); hold(); } }
      resume() { if (!inG) return new Promise(() => {}); this.__held = false; return super.resume(); }
    };
  });
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
  p.on('pageerror', (e) => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 400)));
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const N = NET[net]; if (N) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: N.latency, downloadThroughput: N.down, uploadThroughput: N.up });
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  const tNav = Date.now();
  await p.goto(`http://localhost:${server.address().port}/?q=low&pr=0.4${opt.query ? '&' + opt.query : ''}`, { timeout: 300000 });
  await p.waitForFunction(() => window.__app?.game?.state === 'title', null, { timeout: 300000, polling: 100 });
  const bootMs = Date.now() - tNav;
  // install the observers on the instance (title screen, before the tap)
  // the page's autoplay policy: a context made without a gesture must come up suspended (else 'running' after the tap proves nothing)
  const policy = await p.evaluate(async () => { const AC = window.AudioContext || window.webkitAudioContext, c = new AC(); await new Promise((r) => setTimeout(r, 100)); c.resume(); await new Promise((r) => setTimeout(r, 100)); const s = c.state; try { await c.close(); } catch {} return s; });
  const pre = await p.evaluate(() => {
    const A = window.__app.audio, log = (window.__clog = []), st = (window.__cst = { depth: 0, where: [] });
    let T0 = performance.now(); window.__ctap = () => { T0 = performance.now(); log.length = 0; };
    const at = () => Math.round(performance.now() - T0);
    const add = (e) => { e.t = at(); log.push(e); if (st.where.length) st.where[st.where.length - 1].push(e); return e; };
    const wrap = (name, fn) => { const o = A[name]; if (typeof o !== 'function') return; A[name] = function (...a) { return fn.call(this, o, a); }; };
    let inAmb = 0, inSfx = 0;
    // low level: what actually makes a sound
    wrap('_play', function (o, a) { const r = o.apply(this, a); if (r > 0) add({ k: a[4] ? 'voice' : 'sfx', by: 'clip', id: a[0].text || a[0].name }); return r; });
    wrap('_setBed', function (o, a) { add({ k: 'amb', by: 'clip', id: 'bed ' + a[0] }); return o.apply(this, a); });
    wrap('_speak', function (o, a) { const r = o.apply(this, a); if (r > 0) add({ k: inAmb ? 'amb' : inSfx ? 'sfx' : 'voice', by: 'synth', id: 'formant ' + a[0] + ': ' + a[1] }); return r; });
    wrap('_sfx', function (o, a) { inSfx++; try { add({ k: 'sfx', by: 'synth', id: a[0] }); return o.apply(this, a); } finally { inSfx--; } });
    wrap('_ambEv', function (o, a) { inAmb++; try { add({ k: 'amb', by: 'synth', id: 'event ' + a[0] }); return o.apply(this, a); } finally { inAmb--; } });
    // the game's calls: how each one was served (clip / synth / silent)
    const call = (kind) => function (o, a) {
      const mine = []; st.where.push(mine);
      try { return o.apply(this, a); } finally {
        st.where.pop(); const by = mine.some((e) => e.by === 'synth') ? 'synth' : mine.some((e) => e.by === 'clip') ? 'clip' : 'silent';
        add({ k: 'call', kind, by, id: kind === 'voice' ? a[0] + ': ' + a[1] : String(a[0]) });
      }
    };
    wrap('voice', call('voice')); wrap('sfx', call('sfx'));
    wrap('scene', function (o, a) { const r = o.apply(this, a); add({ k: 'call', kind: 'scene', by: this.bed ? 'clip' : 'none', id: a[0] }); return r; });
    // the synthesised room beds and the generated bed, sampled
    window.__csamp = []; setInterval(() => {
      const g = (n) => (n ? n.gain.value : 0), syn = g(A.fanG) + g(A.sizG) + g(A.murG);
      window.__csamp.push({ t: at(), synthBed: +syn.toFixed(4), bed: A.bed ? A.bed.name : null, busB: A.busB ? +A.busB.gain.value.toFixed(3) : 0, music: !!A.musicSrc, ctx: A.ctx ? A.ctx.state : 'none' });
    }, 100);
    const ci = A.clipInfo ? A.clipInfo() : {};
    return { ctx: A.ctx ? A.ctx.state : 'none', loaded: (ci.loaded || []).length, files: ci.files, synthFlag: A.synth ?? '(no flag: old build)', gate: A.gate || null };
  });
  await p.evaluate(() => window.__ctap());
  await p.touchscreen.tap(206, 500);
  // the autopilot plays the run (lane changes, jumps, crumbs: the player's own sfx) unless --nobot
  if (!opt.nobot) await p.evaluate(() => { setInterval(() => { try { window.__app.bot(); } catch {} }, 30); });
  await p.waitForTimeout(secs * 1000);
  const r = await p.evaluate((secs) => {
    const A = window.__app.audio, lim = secs * 1000, L = window.__clog.filter((e) => e.t <= lim), S = window.__csamp.filter((s) => s.t >= 0 && s.t <= lim);
    const ci = A.clipInfo ? A.clipInfo() : {};
    return { log: L, samples: S, ctx: A.ctx ? A.ctx.state : 'none', loaded: (ci.loaded || []).length, files: ci.files, loadMs: A.loadMs, decodedBy: ci.decodedBy, clip: window.__app.game.clip?.name, state: window.__app.game.state, stats: A.stats, own: A.callLog ? A.callLog().filter((e) => e.t <= lim) : null };
  }, secs);
  const lowSynth = r.log.filter((e) => e.k !== 'call' && e.by === 'synth');
  const n = (k, by) => r.log.filter((e) => e.k === 'call' && e.kind === k && e.by === by).length;
  const bedSynth = r.samples.filter((s) => s.synthBed > 1e-3).length, music = r.samples.some((s) => s.music);
  console.log(`COLD LOAD [net=${net} cpu=x${cpu}${opt.root ? ' root=' + opt.root : ''}${opt.query ? ' ?' + opt.query : ''}]: boot to title ${bootMs} ms; a context made + resumed outside a gesture is '${policy}'; at the tap: game ctx ${pre.ctx}, clips decoded ${pre.loaded}/${pre.files ?? '?'}, synth fallback ${pre.synthFlag}${pre.gate ? ', boot gate ' + JSON.stringify(pre.gate) : ''}`);
  console.log(`  after the tap: game ctx ${r.ctx}, clips decoded ${r.loaded}/${r.files ?? '?'}, now in ${r.state}/${r.clip}; decoded at (ms after the preload started): ${JSON.stringify(r.loadMs)} by ${JSON.stringify(r.decodedBy || {})}`);
  console.log(`  audio-call log, first ${secs} s after the tap (t = ms after the tap):`);
  for (const e of r.log) if (e.k === 'call' || e.by === 'synth' || e.k === 'amb') console.log(`    ${String(e.t).padStart(5)}  ${e.k === 'call' ? (e.kind + ' ' + JSON.stringify(e.id)).padEnd(34) + ' -> ' + e.by : '  [' + e.by + ' ' + e.k + '] ' + e.id}`);
  const bedLine = []; let last = ''; for (const s of r.samples) { const k = `${s.bed ? 'generated bed ' + s.bed + ' (bus ' + s.busB + ')' : 'no generated bed'}, synth beds ${s.synthBed > 1e-3 ? 'AUDIBLE ' + s.synthBed : 'off'}, ctx ${s.ctx}${s.music ? ', music' : ''}`; if (k !== last) { bedLine.push(`${String(s.t).padStart(5)}  ${k}`); last = k; } }
  console.log('  room (sampled every 100 ms, changes only):\n    ' + bedLine.join('\n    '));
  const cnt = { voice: { clip: n('voice', 'clip'), synth: n('voice', 'synth'), silent: n('voice', 'silent') }, sfx: { clip: n('sfx', 'clip'), synth: n('sfx', 'synth'), silent: n('sfx', 'silent') },
    synthVoice: lowSynth.filter((e) => e.k === 'voice').length, synthSfx: lowSynth.filter((e) => e.k === 'sfx').length, synthAmbience: lowSynth.filter((e) => e.k === 'amb').length, synthBedSamples: bedSynth, musicPlaying: music };
  console.log('  totals:', JSON.stringify(cnt));
  if (r.own) {
    const by = {}; for (const e of r.own) { const k = e.k + ' ' + e.by.replace(/ \(as .*/, ' (substitute)'); by[k] = (by[k] || 0) + 1; }
    console.log(`  the engine's own call log (${r.own.length}, t = ms after the context was made in the tap): ` + (opt.full ? r.own.map((e) => `${e.t} ${e.k} ${e.id} -> ${e.by}`).join(' | ') : r.own.slice(0, 14).map((e) => `${e.t} ${e.k} ${e.id} -> ${e.by}`).join(' | ') + (r.own.length > 14 ? ' | ...' : '')));
    console.log('  engine log by outcome:', JSON.stringify(by), '| engine counters:', JSON.stringify(r.stats));
  }
  console.log('  ' + (errs.length ? errs.join('\n  ') : 'no page errors'));
  const ok = !errs.length && r.ctx === 'running' && (opt.autoplay || policy === 'suspended') && cnt.synthVoice === 0 && cnt.synthSfx === 0 && cnt.synthAmbience === 0 && bedSynth === 0;
  console.log(ok ? 'COLD LOAD OK: zero synthesised voice / sfx / ambience in the first ' + secs + ' s' : 'COLD LOAD FAILED');
  for (const res of held) { try { res.destroy(); } catch {} }
  await b.close(); server.close();
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
