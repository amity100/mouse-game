// node tools/face/track.cjs <head> [q] : where that head is over the run (clip, s, distance, screen pos, lod)
const { open } = require('../play/serve.cjs');
(async () => {
  const head = process.argv[2], q = process.argv[3] || 'med'; const S = await open();
  const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } });
  await p.goto(S.url(`?shot=1&q=${q}&pr=0.4&seed=${process.argv[4] || 1}`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const r = await p.evaluate((head) => {
    const a = window.__app, g = a.game, cam = a.camera; g.startRun(false); const out = [];
    for (let i = 0; i < 60 * 240; i++) {
      if (g.state === 'results') break; a.bot(); g.update(1 / 60); cam.updateMatrixWorld(true);
      if (i % 6) continue;
      for (const h of g.people) { if (h.opt.head !== head || !h.root.visible || !h.skin.visible || !h.root.parent) continue; let vis = true; for (let o = h.root.parent; o; o = o.parent) if (!o.visible) vis = false; if (!vis) continue;
        const hp = h.headPos(); const d = hp.distanceTo(cam.position); const sp = hp.clone().project(cam); if (sp.z > 1 || Math.abs(sp.x) > 1 || Math.abs(sp.y) > 1) continue;
        // is he facing the lens? head forward (+z of head bone) vs direction to camera
        const m = h.j.head.matrixWorld.elements, fx = m[8], fy = m[9], fz = m[10], l = Math.hypot(fx, fy, fz), dx = cam.position.x - hp.x, dy = cam.position.y - hp.y, dz = cam.position.z - hp.z;
        out.push(`${(i / 60).toFixed(1)}s ${g.clip.name}(${g.ci}) s=${(g.clip.s ?? g.clip.t ?? 0).toFixed(1)} d=${d.toFixed(0)} facing=${((fx * dx + fy * dy + fz * dz) / l / d).toFixed(2)} lod=${h.lod ? 'lo' : 'hi'} xy=${((sp.x * .5 + .5) * 412).toFixed(0)},${((1 - (sp.y * .5 + .5)) * 915).toFixed(0)} skin=${h.opt.skin.toString(16)} body=${h.opt.body}`); } }
    return out;
  }, head);
  console.log(r.join('\n')); await S.close();
})();
