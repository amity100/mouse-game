// Live check of the generated audio in the built game (docs/): manifest + sprites load (during the boot), every bank
// line / sfx / scene is served by a clip, the lines the script speaks map onto clips, nothing is synthesised (the old
// fallback is off: SYNTH_FALLBACK in src/engine/audio.js), and offline the game runs on, silent, without errors.
//   npx vite build && node tools/audio/live-audio.cjs
const { chromium } = require('playwright');
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path');
(async () => {
  const root = path.resolve('docs');
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => server.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  let allOk = true;
  for (const offline of [false, true]) {
    const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });
    const p = await ctx.newPage(), errs = [], reqs = [];
    if (offline) await p.route('**/audio/**', (r) => r.abort());
    p.on('console', (m) => { if (m.type() === 'error' && !(offline && /Failed to load resource/.test(m.text()))) errs.push('console: ' + m.text().slice(0, 300)); });
    p.on('pageerror', (e) => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 400)));
    p.on('request', (r) => { if (/\/audio\//.test(r.url())) reqs.push(r.url().split('/audio/')[1]); });
    await p.goto(`http://localhost:${server.address().port}/?q=low&pr=0.4`);
    await p.waitForFunction(() => window.__app?.game?.state === 'title', null, { timeout: 120000 });
    const t0 = Date.now(); await p.touchscreen.tap(206, 500);
    let info = null;
    // what the opening itself played in its first 8 s (before any call of ours): clips or synthesis fallbacks
    await p.waitForTimeout(8000);
    const early = await p.evaluate(() => ({ ...window.__app.audio.stats, loadMs: window.__app.audio.loadMs, gate: window.__app.audio.gate, synth: window.__app.audio.synth, room: !!window.__app.audio.fanG }));
    console.log(`${offline ? 'OFFLINE' : 'ONLINE'}: first 8 s of the game served by: voice clips ${early.voiceClips}, voice synth ${early.voiceSynth}, voice silent ${early.voiceMissed}, sfx clips ${early.sfxClips}, sfx synth ${early.sfxSynth}, sfx silent ${early.sfxMissed}, synth room events ${early.ambSynth}, synth room built ${early.room} (fallback switch ${early.synth}; last missed voice: ${early.lastMissed || '-'}); boot gate ${JSON.stringify(early.gate)}; decoded at (ms after the preload started):`, JSON.stringify(early.loadMs));
    if (early.voiceSynth || early.sfxSynth || early.ambSynth || early.room) allOk = false;
    if (!offline) {
      await p.waitForFunction(() => { const i = window.__app.audio.clipInfo?.(); return i && i.manifest && i.loaded.length >= i.files; }, null, { timeout: 60000 }).catch(() => {});
      // decoder alignment in THIS browser: measured shift per sprite, bed loop points and the seam in the decoded buffer
      const al = await p.evaluate(() => {
        const A = window.__app.audio, o = { shift: {}, beds: {} };
        for (const [f, v] of Object.entries(A.shift)) o.shift[f] = +(v * 1000).toFixed(1);
        for (const [name, bd] of Object.entries(A.man.beds)) {
          const buf = A.bufs[bd.file], d = buf.getChannelData(0), sr = buf.sampleRate, lead = Math.max(0, A.shift[bd.file] || 0);
          const ls = Math.round(lead * sr), le = Math.min(d.length, Math.round((lead + bd.samples / A.man.sr) * sr)); let st = 0; for (let i = ls + 1; i < le; i++) st += Math.abs(d[i] - d[i - 1]); st /= (le - ls);
          o.beds[name] = { leadMs: +(lead * 1000).toFixed(1), excessMs: +((buf.duration - bd.samples / A.man.sr) * 1000).toFixed(1), seam: +(Math.abs(d[le - 1] - d[ls]) / st).toFixed(2) };
        }
        return o;
      });
      console.log('  decoder offset vs ffmpeg (ms):', JSON.stringify(al.shift));
      console.log('  beds in this decoder (lead / extra length ms, seam jump in mean steps):', JSON.stringify(al.beds));
      if (Object.values(al.beds).some((b) => b.seam > 8)) allOk = false;
    } else await p.waitForTimeout(1000);
    info = await p.evaluate(() => window.__app.audio.clipInfo());
    console.log(`  ${offline ? '(audio/ blocked)' : ''} loaded ->`, JSON.stringify({ manifest: info.manifest, files: info.files, loaded: info.loaded.length, bed: info.bed }));
    console.log('  request order:', reqs.join(', '));
    const r = await p.evaluate(async () => {
      const A = window.__app.audio, out = {}, s0 = { ...A.stats };
      const man = A.man; const lines = man ? [...new Map(man.clips.filter((c) => c.kind === 'voice').map((c) => [c.role + '|' + c.text, c])).values()] : [];
      let miss = [];
      for (const c of lines) { const k = A._pickVoice(c.role, c.text); if (!k || k.text !== c.text) miss.push(c.role + ' ' + c.text); }
      out.bankLines = lines.length; out.bankMiss = miss;
      // rotation: the same line three times -> three different takes
      const tk = []; for (let i = 0; i < 3; i++) { const k = A._pickVoice('chef', 'TOPO!!!'); tk.push(k && k.take); } out.rotation = tk.join(',');
      // what the script (as it is in this copy) speaks, with roles not in the cast
      const legacy = [['chef', 'DUE RISOTTI!'], ['waiter', 'SI CHEF!'], ['chef', 'PRESO! HA HA!'], ['chef', 'TI HO!'], ['waiter', 'LARGO!'], ['waiter', 'PISTA!!'], ['handB', 'FERMO!'], ['handA', 'topo.'], ['cook', 'TAVOLO SEI!'], ['cookA', 'SUBITO, CHEF!'], ['waiterB', 'PERMESSO!'], ['woman', 'OH!'], ['nobody', 'CIAO!']];
      out.legacy = legacy.map(([w, t]) => { const k = A._pickVoice(w, t); return `${w} "${t}" -> ${k ? `${k.role} "${k.text}" t${k.take} (${k.voice})` : 'no clip (silent)'}`; });
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      out.sfxMissing = []; for (const n of ['squeak', 'scurry', 'jump', 'land', 'slide', 'skid', 'gulp', 'bump', 'fall', 'cheese', 'whoosh', 'swish', 'throw', 'thunk', 'clang', 'pan', 'pot', 'clatter', 'crash', 'splat', 'thud', 'hit', 'chop', 'glass', 'plates', 'stomp', 'bowl', 'veg', 'chair', 'cratecreak', 'cartPass', 'cartRoll', 'door', 'doors', 'bell', 'gasp', 'murmur', 'sizzle', 'sting', 'win', 'cork']) if (!A.sIdx[n]) out.sfxMissing.push(n);
      for (const [w, t] of [['chef', 'UN TOPO!!!'], ['waiter', 'PERMESSO!'], ['cookB', 'MAMMA MIA!'], ['handA', 'PRENDILO!!!']]) { A.voice(w, t, 1.2); await sleep(150); }
      const names = ['squeak', 'scurry', 'jump', 'land', 'slide', 'skid', 'gulp', 'bump', 'fall', 'cheese', 'whoosh', 'swish', 'throw', 'thunk', 'clang', 'pan', 'pot', 'clatter', 'crash', 'splat', 'thud', 'hit', 'chop', 'glass', 'plates', 'stomp', 'bowl', 'veg', 'chair', 'cratecreak', 'cartPass', 'cartRoll', 'door', 'doors', 'bell', 'gasp', 'murmur', 'sizzle', 'sting', 'win', 'cork', 'notInBank'];
      for (const n of names) { A.sfx(n, 1); await sleep(40); } A.sfx('hit', 'flat'); A.sfx('cheese', 5);
      const beds = []; for (const s of ['intro', 'chase', 'silence', 'chase2', 'corridor', 'dining', 'diningChase', 'finale', 'kitchen']) { A.scene(s); A.update(0.016, 1); beds.push(s + '>' + (A.bed ? A.bed.name : 'none')); }
      out.beds = beds.join(' ');
      // the generated music: decoded, a seamless loop, music(true) plays it, music(false) stops it, scene('intro') too
      const mi = man && man.music && man.music.chase; out.music = !mi ? 'NO MUSIC IN THE MANIFEST' : !A.bufs[mi.file] ? 'not decoded' : (() => {
        const bf = A.bufs[mi.file]; A.music(true); const on = A.musicPlaying(); A.music(false, 0); const off = !A.musicPlaying(); A.music(true); A.scene('intro'); const off2 = !A.musicPlaying();
        return `${bf.numberOfChannels} ch, loop ${(mi.samples / man.sr).toFixed(2)} s (from ${mi.from} s of the piece), on ${on}, off ${off}, off at scene intro ${off2}`; })();
      const up = A.update; A.update = (dt) => up.call(A, dt, 0.2);           // hold slow motion (the game calls update every frame)
      await sleep(600); out.slowLP = Math.round(A.lp.frequency.value); out.slowBed = +A.busB.gain.value.toFixed(3);
      A.update = up; await sleep(600); out.normBed = +A.busB.gain.value.toFixed(3); out.normLP = Math.round(A.lp.frequency.value);
      const s1 = A.stats; out.calls = { voiceClips: s1.voiceClips - s0.voiceClips, voiceSynth: s1.voiceSynth - s0.voiceSynth, voiceSilent: s1.voiceMissed - s0.voiceMissed, sfxClips: s1.sfxClips - s0.sfxClips, sfxSynth: s1.sfxSynth - s0.sfxSynth, sfxSilent: s1.sfxMissed - s0.sfxMissed, synthRoomEvents: s1.ambSynth - s0.ambSynth, loadErrors: s1.loadErrors };
      return out;
    });
    console.log('  bank lines matched:', r.bankLines - r.bankMiss.length, '/', r.bankLines, r.bankMiss.length ? 'MISS: ' + r.bankMiss.join(' | ') : '');
    console.log('  take rotation (chef TOPO!!! x3):', r.rotation);
    console.log('  script lines ->\n    ' + r.legacy.join('\n    '));
    console.log('  scenes -> beds:', r.beds);
    console.log('  music:', r.music);
    if (!offline && !/on true, off true, off at scene intro true/.test(r.music)) allOk = false;
    console.log('  slow motion: master low-pass', r.slowLP, 'Hz, bed gain', r.slowBed, '-> normal', r.normLP, 'Hz', r.normBed, '| sfx names without a clip:', r.sfxMissing.join(',') || 'none');
    console.log('  calls served:', JSON.stringify(r.calls));
    await p.waitForTimeout(2000);
    const st = await p.evaluate(() => ({ state: window.__app.game.state, clip: window.__app.game.clip?.name }));
    console.log('  game still running:', JSON.stringify(st));
    console.log('  ' + (errs.length ? errs.join('\n  ') : 'no errors'));
    if (errs.length) allOk = false;
    if (!offline && (r.bankMiss.length || info.loaded.length < info.files)) allOk = false;
    // nothing is synthesised any more: offline every call is silent (and counted as such), online only what is not in the bank
    if (r.calls.voiceSynth || r.calls.sfxSynth || r.calls.synthRoomEvents) allOk = false;
    if (offline && (r.calls.voiceSilent === 0 || r.calls.sfxSilent === 0)) allOk = false;
    await ctx.close();
  }
  await b.close(); server.close();
  console.log(allOk ? 'AUDIO CHECK OK' : 'AUDIO CHECK FAILED');
  process.exit(allOk ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
