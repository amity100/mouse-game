// node tools/play/tutvideo.cjs <out.mp4> [seed=1] [untilKitchenS=22] [fps=30] [react=0.6] : the first run as a player sees it - the title,
// the tap, the opening, the sneak with the hand drawing each swipe (the player does it `react` s after the hand appears), into the
// kitchen run until the broom has come down. q=high, portrait. The hand's CSS loop is driven from the game clock, frame by frame.
const { open } = require('./serve.cjs'); const path = require('node:path'); const fs = require('node:fs'); const { execFileSync } = require('node:child_process');
(async () => {
  const [out, seed = '1', until = '22', fpsA = '30', react = '0.6'] = process.argv.slice(2); const fps = +fpsA, n = Math.round(60 / fps);
  const frames = out.replace(/\.mp4$/, '') + '_frames'; fs.rmSync(frames, { recursive: true, force: true }); fs.mkdirSync(frames, { recursive: true });
  const S = await open(); const p = await (await S.browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true })).newPage();
  p.on('pageerror', (e) => console.log('pageerror', e.message));
  await p.goto(S.url(`?shot=1&q=high&pr=1&seed=${seed}`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  await p.evaluate(() => { const a = window.__app, g = a.game; g.showTitle(); window.__T = { t: 0, since: 0, shown: null, did: false, tapAt: 0.8 }; });
  let k = 0;
  for (;;) {
    const st = await p.evaluate(([n, react]) => {
      const a = window.__app, g = a.game, T = window.__T, ui = g.ui;
      for (let j = 0; j < n; j++) {      // (the last of the n steps is a.frame's own update, below)
        T.t += 1 / 60; if (j === n - 1) break;
        if (g.state === 'title' && T.t >= T.tapAt) g.onInput('tap');
        if (ui.fingerDir !== T.shown) { T.shown = ui.fingerDir; T.since = T.t; T.did = false; }
        const c = g.clip;
        if (g.state === 'play' && c && c.name === 'sneak') { if (T.shown && !T.did && T.t - T.since >= react) { T.did = true; g.onInput(T.shown); } }
        else if (g.state === 'play') a.bot();
        const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt);
      }
      a.frame(1 / 60);
      for (const an of document.getAnimations()) { an.pause(); an.currentTime = ((T.t - T.since) * 1000) % 1250; }      // (the hand's loop on the game's clock)
      const c = g.clip; return { clip: g.state === 'title' ? 'title' : c.name, s: c?.s, t: T.t };
    }, [n, +react]);
    await p.screenshot({ path: path.join(frames, `f${String(k++).padStart(5, '0')}.png`) });
    if (st.clip === 'kitchen' && st.s >= +until) break;
    if (k > fps * 40) break;
  }
  await S.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', path.join(frames, 'f%05d.png'), '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-movflags', '+faststart', out]);
  console.log(`${out}: ${k} frames (${(k / fps).toFixed(1)} s); frames in ${frames}`);
})();
