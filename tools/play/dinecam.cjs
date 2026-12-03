// node tools/play/dinecam.cjs <seeds> : what the LENS sees in the dining hall, measured on an autopilot run (every frame of the hall
// is rendered small, so the camera is the real one - flock the render lock):
//   entry   the share of the emerge shot in which the rat is inside the frame
//   baby    the nearest the lens ever comes to her head while she is drawn, and the widest her head ever is in the frame
//           (her head taken as 3 units across - measured on a still; share of the frame's WIDTH), per clip. BAD over 50% or nearer than 6
//   table   while the table goes over (tip start -> flat): is it inside the frame on every frame?
const { open } = require('./serve.cjs');
(async () => {
  const seeds = (process.argv[2] || '1,3').split(',').flatMap((x) => { const m = x.match(/^(\d+)-(\d+)$/); if (m) { const a = []; for (let i = +m[1]; i <= +m[2]; i++) a.push(i); return a; } return [+x]; });
  const S = await open(); let bad = 0;
  for (const seed of seeds) {
    const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } });
    await p.goto(S.url(`?shot=1&q=low&pr=0.25&seed=${seed}`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
    const r = await p.evaluate(() => {
      const a = window.__app, g = a.game, D = window.__dn, T3 = D.THREE, v = new T3.Vector3(), cam = a.camera; g.startRun(false);
      const R = { emerge: [0, 0], baby: {}, tip: [0, 0], tipMin: 9, fails: 0 }; const HR = 1.5;
      for (let i = 0; i < 60 * 150 && g.state !== 'results'; i++) {
        if (g.state === 'play') a.bot();
        const c0 = g.clip, inHall = D.clips.includes(c0) || c0.name === 'gap';
        if (inHall) a.frame(1 / 60); else { const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, cam.position); a.particles.update(dt); a.lights.update(a.focus, dt); }      // (a.frame() steps the game itself)
        const c = g.clip; if (!D.clips.includes(c) || g.state !== 'play') continue;
        cam.updateMatrixWorld();
        const proj = (x, y, z) => { v.set(x, y, z).project(cam); return v; };
        if (c.name === 'emerge') { const m = g.mouse.root.position, q = proj(m.x, 1, m.z); R.emerge[1]++; if (q.z < 1 && Math.abs(q.x) < 0.92 && Math.abs(q.y) < 0.92) R.emerge[0]++; }
        const b = D.A.baby; if (b.h.root.visible) { const hp = b.h.headPos(new T3.Vector3()), d = hp.distanceTo(cam.position), w = HR / (d * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect); const q = proj(hp.x, hp.y, hp.z), inF = q.z < 1 && Math.abs(q.x) < 1.2 && Math.abs(q.y) < 1.2;
          const o = R.baby[c.name] || (R.baby[c.name] = { minD: 99, maxW: 0 }); if (d < o.minD) { o.minD = d; o.at = +((c.s ?? c.t) - (c.s0 ?? 0)).toFixed(1); } if (inF && w > o.maxW) { o.maxW = w; o.atW = +((c.s ?? c.t) - (c.s0 ?? 0)).toFixed(1); } }
        if (D.TIP.t >= 0 && D.TIP.t <= 0.75) { const q = proj(D.R1.x, 6, D.R1.z); R.tip[1]++; const m = Math.max(Math.abs(q.x), Math.abs(q.y)); if (q.z < 1 && m < 1) R.tip[0]++; R.tipMin = Math.min(R.tipMin, q.z < 1 ? 1 - m : -1); }
      }
      R.fails = g.fails; return R;
    });
    const bb = Object.entries(r.baby).map(([k, o]) => `${k}: nearest ${o.minD.toFixed(1)} (at +${o.at}), head at most ${(o.maxW * 100).toFixed(0)}% of the width (at +${o.atW})`).join(' | ');
    const ok = r.emerge[0] / r.emerge[1] > 0.6 && r.tip[1] > 0 && r.tip[0] === r.tip[1] && Object.values(r.baby).every((o) => o.minD > 6 && o.maxW < 0.5); if (!ok) bad++;
    console.log(`seed ${seed}: ${ok ? 'ok ' : 'BAD'} entry: rat in frame ${r.emerge[0]}/${r.emerge[1]} frames | table going over: in frame ${r.tip[0]}/${r.tip[1]} frames (nearest the edge: ${(r.tipMin * 100).toFixed(0)}% of the half-frame inside) | baby ${bb} | fails=${r.fails}`);
    await p.close();
  }
  console.log(bad ? `${bad} seed(s) BAD` : 'dinecam: all ok'); await S.close();
})();
