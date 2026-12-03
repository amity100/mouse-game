// node tools/play/climbvid.cjs <out.mp4> [seed=1] [policy=wait:0.6,0.6] [lead=2.2] [secs=8] [--fps=30] [--after=s] [--sheet=out.jpg]
// The climb on film (story.js CL / MM): the run on the autopilot to `lead` s before the crate, then filmed at q=high, 412x915. The
// climb is played by the policy:  wait:a,b = a swipe a s after he stops on the crate, b s on the stool (none = never: the mop);
// early = a swipe in the air of each bound (he never stops). Everything else: the hint. Filming stops `secs` s in, or (--after)
// that long after the iris has opened again on the restart. --then=policy: how the retry climbs (after a fail). Each swipe is marked on the frame (a small "SWIPE" tag top left).
const { open } = require('./serve.cjs'); const path = require('node:path'); const fs = require('node:fs'); const { execFileSync } = require('node:child_process');
(async () => {
  const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
  const [out, seed = '1', pol = 'wait:0.6,0.6', lead = '2.2', secs = '8'] = args.filter((a) => !a.startsWith('--'));
  const fps = +(opt.fps || 30), n = Math.round(60 / fps), frames = out.replace(/\.mp4$/, '') + '_frames';
  fs.rmSync(frames, { recursive: true, force: true }); fs.mkdirSync(frames, { recursive: true });
  const S = await open(), p = await S.browser.newPage({ viewport: { width: 412, height: 915 } }), errs = [];
  p.on('pageerror', (e) => errs.push((e.stack || e.message).slice(0, 300)));
  await p.goto(S.url(`?shot=1&q=high&pr=1&nobot=1&seed=${seed}`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  await p.evaluate(([pol, lead, then]) => {
    const a = window.__app, g = a.game, D = g.climbDbg, CL = g.climb; g.startRun(false);
    const P = (x) => { const [kind, arg] = x.split(':'); return { kind, W: (arg || '').split(',').map((v) => (v === 'none' ? Infinity : +v)) }; }, P0 = P(pol), P1 = P(then || pol);
    window.__tag = 0; window.__log = [];
    window.__drive = () => {
      const c = g.clip; if (!c || c.type !== 'run' || g.state !== 'play') return;
      const climbing = c.name === 'kitchen' && c.s >= CL.zone[0] && c.s < CL.zone[1];
      if (!climbing) { if (c.lastHint && c.lastHint.length) g.player.input(c.lastHint[0]); return; }
      const { kind, W } = g.fails ? P1 : P0;      // (--then: how the retry climbs)
      const up = (why) => { window.__tag = 0.6; window.__log.push(`swipe up (${why}) at s ${(c.s - D.sC0).toFixed(1)} from the climb's start`); g.player.input('up'); };
      if (kind === 'wait') { if (CL.hold >= 0 && CL.holdT >= W[CL.hold]) up(`after ${W[CL.hold]} s on the ${CL.hold ? 'stool' : 'crate'}`); }
      else if (kind === 'early') { const H = D.PA.yFn.hops; for (const [j, hp] of [[0, H[0]], [1, H[1]]]) if (!CL.given[j] && c.s > hp.a + 0.5 && c.s < hp.b) up('in the air'); }
    };
    const step = (dt) => { window.__drive(); const d = g.update(dt) ?? 0; a.ambient.update(d, a.camera.position); a.particles.update(d); a.lights.update(a.focus, d); window.__tag = Math.max(0, window.__tag - dt); };
    for (let i = 0; i < 60 * 60; i++) { const c = g.clip; if (c.name === 'kitchen' && g.state === 'play' && c.s >= D.sC0 + 1.2 - 16 * lead) break; step(1 / 60); }
    window.__step = step;
    const tag = document.createElement('div'); tag.id = 'swtag'; tag.textContent = 'SWIPE ↑'; Object.assign(tag.style, { position: 'fixed', left: '10px', top: '58px', font: 'bold 15px sans-serif', color: '#fff', background: 'rgba(0,0,0,.55)', padding: '3px 7px', borderRadius: '6px', zIndex: 99, display: 'none' }); document.body.append(tag);
  }, [pol, +lead, opt.then || '']);
  const total = Math.round(+secs * fps); let k = 0, failAt = -1, reopened = -1, last = '';
  for (; k < total; k++) {
    const info = await p.evaluate((n) => { const a = window.__app, g = a.game; for (let i = 0; i < n - 1; i++) window.__step(1 / 60); window.__drive(); a.frame(1 / 60); window.__tag = Math.max(0, window.__tag - 1 / 60); document.getElementById('swtag').style.display = window.__tag > 0 ? 'block' : 'none'; return { clip: g.clip?.name, state: g.state, fails: g.fails, kind: g.failKind, hz: g.failInfo?.hazard?.type }; }, n);
    await p.screenshot({ path: path.join(frames, `f${String(k).padStart(5, '0')}.png`) });
    if (info.clip !== last) { console.log(`${(k / fps).toFixed(2)}s -> ${info.clip}`); last = info.clip; }
    if (info.fails && failAt < 0) { failAt = k; console.log(`${(k / fps).toFixed(2)}s FAIL ${info.kind} (${info.hz})`); }
    if (failAt >= 0 && reopened < 0 && info.state === 'play') reopened = k;
    if (opt.after && reopened >= 0 && k - reopened > +opt.after * fps) { k++; break; }
  }
  console.log((await p.evaluate(() => window.__log)).join('\n'));
  if (errs.length) console.log('ERRORS: ' + errs.join(' ; '));
  await S.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', path.join(frames, 'f%05d.png'), '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-movflags', '+faststart', out]);
  if (opt.sheet) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', out, '-vf', `fps=${opt.sfps || 4},scale=206:-1,tile=8x${opt.rows || 4}`, '-frames:v', '1', opt.sheet]);
  console.log(`video: ${out} (${k} frames, ${(k / fps).toFixed(1)} s at ${fps} fps; frames in ${frames})`);
})();
