// node tools/play/blowshots.cjs <outDir> [seed=1] [ttis=1.3,0.8,0.3,0] [blows=swat,pin,bat,grab] [--plan=grab:up@0.5,...] : the storeroom on the
// autopilot (or a plan: type:answer@tti as dodgevid.cjs), q=high, portrait - a frame of each blow at each tti (s before it lands):
// is the man (the cause) in the picture at the warning, and what does the moment of the blow look like
const { open } = require('./serve.cjs'); const path = require('node:path'); const fs = require('node:fs');
(async () => {
  const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
  const [out = 'preview/blowshots', seed = '1', ttiA = '1.3,0.8,0.3,0', blowA = 'swat,pin,bat,grab'] = args.filter((a) => !a.startsWith('--'));
  fs.mkdirSync(out, { recursive: true });
  const ttis = ttiA.split(',').map(Number), blows = blowA.split(','), plan = (opt.plan || '').split(',').filter(Boolean).map((x) => { const [t, r] = x.split(':'); const [ans, at] = r.split('@'); return { t, ans, at: +(at ?? 0) }; });
  const S = await open(); const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(S.url(`?shot=1&q=high&pr=1&seed=${seed}&nobot=1`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  await p.evaluate((plan) => {
    const a = window.__app, g = a.game; g.startRun(false); g.state = 'play'; g.ci = g.clips.findIndex((c) => c.name === 'escape'); g.clip = g.clips[g.ci]; g.clip.enter(g.clip.s0); g.director.cut();
    for (const e of document.querySelectorAll('.title')) e.style.display = 'none';
    window.__plan = plan.map((x) => ({ ...x, done: false }));
  }, plan);
  const want = []; for (const b of blows) for (const t of ttis) want.push({ b, t });
  while (want.length) {
    const r = await p.evaluate((want) => {
      const a = window.__app, g = a.game, st = g.clips.find((c) => c.name === 'storeroom');
      for (let i = 0; i < 60 * 30; i++) {
        if (g.state === 'results' || (g.state !== 'play' && g.state !== 'fail')) return { end: true };
        const c = g.clip;
        if (g.state === 'play' && c.type === 'run') {
          let planned = false;
          for (const pl of window.__plan) { const hz = c.hazards.find((h) => h.type === pl.t); if (!hz) continue; const tti = (hz.sHit - c.s) / c.speed; if (tti < 1.6 && tti > -0.3) planned = true; if (!pl.done && pl.ans !== 'none' && tti <= pl.at) { pl.done = true; g.player.input(pl.ans); } }
          if (!planned && c.lastHint && c.lastHint.length) g.player.input(c.lastHint[0]);
        }
        const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt);
        if (g.clip === st) for (const w of want) { const hz = st.hazards.find((h) => h.type === w.b); const tti = (hz.sHit - st.s) / st.speed; if (tti <= w.t + 1e-6) { a.frame(1 / 60); return { hit: w, tti: +tti.toFixed(2), state: g.state }; } }
      }
      return { end: true };
    }, want);
    if (r.end) { console.log('ended before', want.map((w) => w.b + '@' + w.t).join(' ')); break; }
    const f = `${r.hit.b}_${String(r.hit.t).replace('.', 'p')}.png`; await p.screenshot({ path: path.join(out, f) }); console.log(f, 'tti', r.tti, r.state);
    want.splice(want.findIndex((w) => w.b === r.hit.b && w.t === r.hit.t), 1);
  }
  await S.close();
})();
