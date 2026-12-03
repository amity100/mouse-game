// node tools/play/flatscan.cjs <seeds=1-8> [until=escape] : single-frame full-screen occluders, from the tap to the end of the traffic. Plays as
// tutvideo.cjs does (the player follows the hand, then the autopilot) at q=high, and after every video frame (30 fps) reads the finished
// picture back from the canvas (in the page, the same task as the render: no capture race). Flags a frame where one flat colour
// (quantised to 12 levels) covers > 40% of the picture and neither neighbour has it over 20%, and a frame that differs from both
// neighbours far more than they differ from each other (a pop of anything big).
const { open } = require('./serve.cjs');
(async () => {
  const seeds = (process.argv[2] || '1-8').split(',').flatMap((x) => { const m = x.match(/^(\d+)-(\d+)$/); if (m) { const a = []; for (let i = +m[1]; i <= +m[2]; i++) a.push(i); return a; } return [+x]; });
  const until = process.argv[3] || 'escape'; const S = await open(); let bad = 0;
  for (const seed of seeds) {
    const p = await (await S.browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true })).newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(S.url(`?shot=1&q=high&pr=1&seed=${seed}`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
    const r = await p.evaluate((until) => {
      const a = window.__app, g = a.game, ui = g.ui, gl = a.gfx.renderer.getContext(); g.showTitle();
      const T = { t: 0, end: null, shown: null, did: false, tapAt: 0.8 }, W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, buf = new Uint8Array(W * H * 4);
      const frames = []; let prev = null;
      for (let k = 0; k < 60 * 100; k++) {
        for (let j = 0; j < 2; j++) {
          T.t += 1 / 60; if (j === 1) break;
          if (g.state === 'title' && T.t >= T.tapAt) g.onInput('tap');
          if (ui.fingerDir !== T.shown) { T.shown = ui.fingerDir; T.end = null; T.did = false; }
          if (T.shown && T.end === null && ui.fingerU >= 1) T.end = T.t;
          const c = g.clip;
          if (T.shown && !T.did && T.end !== null && T.t - T.end >= 0) { T.did = true; g.onInput(T.shown); }
          else if (g.state === 'play' && c && c.name !== 'tutorial' && !T.shown) a.bot();
          const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt);
        }
        a.frame(1 / 60);
        gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf);
        const hist = new Map(); const small = []; let n = 0;
        for (let y = 0; y < H; y += 6) for (let x = 0; x < W; x += 6) { const i = (y * W + x) * 4, key = ((buf[i] / 12) | 0) * 1e6 + ((buf[i + 1] / 12) | 0) * 1e3 + ((buf[i + 2] / 12) | 0); hist.set(key, (hist.get(key) || 0) + 1); small.push(buf[i], buf[i + 1], buf[i + 2]); n++; }
        let top = 0, tk = 0; for (const [kk, v] of hist) if (v > top) { top = v; tk = kk; }
        frames.push({ k, t: +(T.t).toFixed(2), clip: g.state === 'title' ? 'title' : g.clip.name, s: +((g.clip?.s ?? g.clip?.t ?? 0)).toFixed(1), flat: top / n, key: tk, px: Uint8Array.from(small) });
        if (g.clip?.name === until) break;
      }
      const diff = (A, B) => { let s = 0; for (let i = 0; i < A.length; i++) s += Math.abs(A[i] - B[i]); return s / A.length; };
      const flags = [];
      for (let i = 1; i < frames.length - 1; i++) {
        const f = frames[i], a0 = frames[i - 1], b0 = frames[i + 1];
        if (f.clip === 'title' || a0.clip !== f.clip || b0.clip !== f.clip) continue;      // (a cut is not a pop)
        const flat = f.flat > 0.4 && a0.flat < 0.2 && b0.flat < 0.2;
        const dPrev = diff(f.px, a0.px), dNext = diff(f.px, b0.px), dAround = diff(a0.px, b0.px), pop = Math.min(dPrev, dNext) > 3 * Math.max(dAround, 6) && Math.min(dPrev, dNext) > 25;
        if (flat || pop) flags.push(`f${f.k} ${f.t}s ${f.clip} s=${f.s} flat=${f.flat.toFixed(2)} dPrev=${dPrev.toFixed(0)} dNext=${dNext.toFixed(0)} around=${dAround.toFixed(0)}${flat ? ' FLAT' : ''}${pop ? ' POP' : ''}`);
      }
      return { n: frames.length, last: `${frames[frames.length - 1].clip} ${frames[frames.length - 1].t}s`, flags, maxFlat: Math.max(...frames.filter((f) => f.clip !== 'title').map((f) => f.flat)).toFixed(2) };
    }, until);
    if (r.flags.length || errs.length) bad++;
    console.log(`seed ${seed}: ${r.n} frames to ${r.last}, max flat share ${r.maxFlat} | ${r.flags.length ? 'FLAGGED: ' + r.flags.join(' ; ') : 'clean'}${errs.length ? ' | ERRORS ' + errs.join('; ') : ''}`);
    await p.close();
  }
  console.log(bad ? `${bad} seed(s) flagged` : 'flatscan: all clean');
  await S.close();
})();
