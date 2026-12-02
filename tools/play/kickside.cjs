// node tools/play/kickside.cjs <outDir> [seed=1] [view=side|front] [step=0.1] : the startled waiter's kick seen from the SIDE (square to
// the way he faces) or from the FRONT, frame by frame from the moment he sees the rat to his hop back - for checking every joint
// (broken knees, elbows, a foot through the floor). The run plays on the autopilot; only the picture is taken from the other lens.
const { open } = require('./serve.cjs'); const path = require('node:path'); const fs = require('node:fs');
(async () => {
  const [out = '/tmp/kickside', seed = '1', view = 'side', step = '0.1'] = process.argv.slice(2); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  const S = await open(); const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } });
  await p.goto(S.url(`?shot=1&q=high&pr=1&seed=${seed}`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  await p.evaluate(() => { window.__app.game.startRun(false); });
  // run on to the moment he sees the rat (tti 2.1)
  const tti = await p.evaluate(() => { const a = window.__app, g = a.game, k = g.level.hazards.find((h) => h.type === 'kick');
    for (let i = 0; i < 60 * 60; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt);
      const c = g.clip; const s = c.name === 'traffic' ? c.s : c.name === 'bowl' ? -17 * (1.42 - c.t) : -999; if ((k.sHit - s) / 17 <= 2.1) return (k.sHit - s) / 17; } return null; });
  const n = Math.round(+step * 60); let k = 0;
  for (let i = 0; i < 2.9 / +step; i++) {
    const info = await p.evaluate(([n, view]) => { const a = window.__app, g = a.game, kk = g.level.hazards.find((h) => h.type === 'kick'), cam = a.camera;
      for (let j = 0; j < n; j++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, cam.position); a.particles.update(dt); a.lights.update(a.focus, dt); }
      const r = kk.w.root, y = r.rotation.y, fx = Math.sin(y), fz = Math.cos(y), D = 52;
      const dx = view === 'side' ? fz : fx, dz = view === 'side' ? -fx : fz;      // (side: from his left - the open floor of the rat's path; front: in front of him)
      cam.position.set(r.position.x + dx * D, 12, r.position.z + dz * D); cam.lookAt(r.position.x, 11.5, r.position.z); cam.fov = 40; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      // (a studio for the check: only he and a plain floor - the set and everything else are put away for this picture, then back)
      const keep = new Set([kk.w.root]); const hid = []; for (const o of a.scene.children) if (!keep.has(o) && o.visible && !o.isLight && o !== window.__floor) { o.visible = false; hid.push(o); }
      a.gfx.look.dof = 0; kk.w.skin.visible = true; kk.w.root.visible = true; a.lights.update(r.position, 0);
      const bg = a.scene.background && a.scene.background.clone(); if (a.scene.background) a.scene.background.set(0x6f6a66); const fog = a.scene.fog; a.scene.fog = null;
      a.gfx.render(a.scene, cam, 1 / 60);
      for (const o of hid) o.visible = true; if (bg) a.scene.background.copy(bg); a.scene.fog = fog;
      const c = g.clip, s = c.name === 'traffic' ? c.s : -999; return { tti: +((kk.sHit - s) / 17).toFixed(2), clip: c.name };
    }, [n, view]);
    await p.screenshot({ path: path.join(out, `f${String(k++).padStart(5, '0')}.png`) });
    if (i === 0) console.log('first frame tti', info.tti, info.clip);
  }
  console.log(`${k} frames (${view}, every ${step} s from tti ${tti && tti.toFixed(2)}) in ${out}`); await S.close();
})();
