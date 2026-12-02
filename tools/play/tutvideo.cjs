// node tools/play/tutvideo.cjs <out.mp4> [seed=1] [until=table:2] [fps=30] [lag=0] : the first run as a player sees it - the title, the tap,
// the opening, the tutorial with the hand performing each swipe (the player swipes `lag` s after the hand's stroke ends: 0 = right
// with it), into the kitchen run (the broom, the climb) until <clip>:<s>. q=high, portrait. (round 3: the hand is driven by the game's
// own clock - ui.js finger - so every frame shows it exactly where a player would see it.)
const { open } = require('./serve.cjs'); const path = require('node:path'); const fs = require('node:fs'); const { execFileSync } = require('node:child_process');
(async () => {
  const [out, seed = '1', until = 'table:2', fpsA = '30', lag = '0'] = process.argv.slice(2); const fps = +fpsA, n = Math.round(60 / fps), [uc, us] = until.split(':');
  const frames = out.replace(/\.mp4$/, '') + '_frames'; fs.rmSync(frames, { recursive: true, force: true }); fs.mkdirSync(frames, { recursive: true });
  const S = await open(); const p = await (await S.browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true })).newPage();
  p.on('pageerror', (e) => console.log('pageerror', e.message));
  await p.goto(S.url(`?shot=1&q=high&pr=1&seed=${seed}`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  await p.evaluate(() => { const a = window.__app, g = a.game; g.showTitle(); window.__T = { t: 0, end: null, shown: null, did: false, tapAt: 0.8, log: [] }; });
  let k = 0, st;
  for (;;) {
    st = await p.evaluate(([n, lag]) => {
      const a = window.__app, g = a.game, T = window.__T, ui = g.ui;
      for (let j = 0; j < n; j++) {      // (the last of the n steps is a.frame's own update, below)
        T.t += 1 / 60; if (j === n - 1) break;
        if (g.state === 'title' && T.t >= T.tapAt) g.onInput('tap');
        if (ui.fingerDir !== T.shown) { T.shown = ui.fingerDir; T.end = null; T.did = false; if (T.shown) T.log.push(`${T.t.toFixed(2)} hand ${T.shown}`); }
        if (T.shown && T.end === null && ui.fingerU >= 1) T.end = T.t;
        const c = g.clip;
        if (T.shown && !T.did && T.end !== null && T.t - T.end >= lag) { T.did = true; g.onInput(T.shown); T.log.push(`${T.t.toFixed(2)} swipe ${T.shown}`); }
        else if (g.state === 'play' && c && c.name !== 'tutorial' && !T.shown) a.bot();
        const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt);
      }
      a.frame(1 / 60);
      const c = g.clip; return { clip: g.state === 'title' ? 'title' : c.name, s: c?.s ?? c?.t, t: T.t, fails: g.fails };
    }, [n, +lag]);
    await p.screenshot({ path: path.join(frames, `f${String(k++).padStart(5, '0')}.png`) });
    if (st.clip === uc && st.s >= +us) break;
    if (k > fps * 40) break;
  }
  const log = await p.evaluate(() => window.__T.log); await S.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', path.join(frames, 'f%05d.png'), '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-movflags', '+faststart', out]);
  console.log(`${out}: ${k} frames (${(k / fps).toFixed(1)} s), fails ${st.fails}; frames in ${frames}\n  ${log.join(' | ')}`);
})();
