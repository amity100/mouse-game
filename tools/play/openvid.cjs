// node tools/play/openvid.cjs <out.mp4> [titleSecs=1.5] [afterSecs=1.5] [--skip=t] [--fps=30] [--seed=1] [--sheet=out.jpg] [--sfps=4] [--rows=auto]
// The opening on film (story.js OPX / GO): the title poster for titleSecs, the tap (a "TAP" tag top left), the opening, and the
// tutorial's first afterSecs on the autopilot. --skip=t: a second tap that far into the opening (it is tapped away: the tutorial
// must start on the play frame, the cheese in his teeth, no wedge left on the tiles). q=high, 412x915, the game's own clock.
const { open } = require('./serve.cjs'); const path = require('node:path'); const fs = require('node:fs'); const { execFileSync } = require('node:child_process');
(async () => {
  const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
  const [out, titleS = '1.5', afterS = '1.5'] = args.filter((a) => !a.startsWith('--'));
  const fps = +(opt.fps || 30), n = Math.round(60 / fps), frames = out.replace(/\.mp4$/, '') + '_frames';
  fs.rmSync(frames, { recursive: true, force: true }); fs.mkdirSync(frames, { recursive: true });
  const S = await open(), p = await S.browser.newPage({ viewport: { width: 412, height: 915 } }), errs = [];
  p.on('pageerror', (e) => errs.push((e.stack || e.message).slice(0, 300)));
  await p.goto(S.url(`?shot=1&q=high&pr=1&nobot=1&seed=${opt.seed || 1}`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  await p.evaluate(() => {
    const a = window.__app, g = a.game; window.__tag = 0;
    const tag = document.createElement('div'); tag.id = 'tptag'; tag.textContent = 'TAP'; Object.assign(tag.style, { position: 'fixed', left: '10px', top: '58px', font: 'bold 15px sans-serif', color: '#fff', background: 'rgba(0,0,0,.55)', padding: '3px 7px', borderRadius: '6px', zIndex: 99, display: 'none' }); document.body.append(tag);
    window.__frame = (n) => { for (let i = 0; i < n - 1; i++) { if (g.state === 'play') a.bot(); const d = g.update(1 / 60) ?? 0; a.ambient.update(d, a.camera.position); a.particles.update(d); a.lights.update(a.focus, d); } if (g.state === 'play') a.bot(); a.frame(1 / 60); window.__tag = Math.max(0, window.__tag - n / 60); tag.style.display = window.__tag > 0 ? 'block' : 'none'; };
    window.__tap = () => { window.__tag = 0.5; g.onInput('tap'); };
  });
  const tTitle = Math.round(+titleS * fps); let k = 0, last = '', tutAt = -1, skipped = false, log = [];
  for (;; k++) {
    if (k === tTitle) { await p.evaluate(() => window.__tap()); log.push(`${(k / fps).toFixed(2)}s TAP (start)`); }
    const info = await p.evaluate((n) => { window.__frame(n); const g = window.__app.game, m = g.mouse; return { clip: g.clip?.name, state: g.state, ct: g.clip?.t, cheese: m.cheeseVisible, wedge: g.opDbg?.wedge.visible }; }, n);
    await p.screenshot({ path: path.join(frames, `f${String(k).padStart(5, '0')}.png`) });
    const name = info.state === 'title' ? 'title' : info.clip;
    if (name !== last) { log.push(`${(k / fps).toFixed(2)}s -> ${name}${info.state === 'play' && info.clip === 'tutorial' ? ` (cheese in teeth: ${info.cheese}, wedge on the tiles: ${info.wedge})` : ''}`); last = name; }
    if (opt.skip && !skipped && info.clip === 'opening' && info.ct >= +opt.skip) { skipped = true; await p.evaluate(() => window.__tap()); log.push(`${(k / fps).toFixed(2)}s TAP (skip, ${info.ct.toFixed(2)} s into the opening)`); }
    if (info.clip === 'tutorial' && tutAt < 0) tutAt = k;
    if (tutAt >= 0 && k - tutAt >= +afterS * fps) { k++; break; }
    if (k > 60 * fps) break;
  }
  console.log(log.join('\n')); if (errs.length) console.log('ERRORS: ' + errs.join(' ; '));
  await S.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', path.join(frames, 'f%05d.png'), '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', out]);
  if (opt.sheet) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', out, '-vf', `fps=${opt.sfps || 4},scale=206:-1,tile=8x${opt.rows || Math.ceil(k / fps * (opt.sfps || 4) / 8)}`, '-frames:v', '1', opt.sheet]);
  fs.rmSync(frames, { recursive: true, force: true });
  console.log(`video: ${out} (${k} frames, ${(k / fps).toFixed(1)} s at ${fps} fps)`);
})();
