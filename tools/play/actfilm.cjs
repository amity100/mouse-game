// node tools/play/actfilm.cjs <outDir> <test: walk|walkslow|stand|turn> [seed=1] [actor] [frames=90] [step=2]
// The hall's actors ON THEIR OWN, filmed side-on by a witness camera (the game is frozen at the start of the feet clip): for judging
// the walk, the turn and the getting up from a chair before a beat is built on them. One still per `step` game frames (1/60 s).
const { open } = require('./serve.cjs'); const path = require('node:path'); const fs = require('node:fs');
(async () => {
  const [outDir = 'tmp/act', test = 'walk', seed = '1', actor = '', nA = '90', stepA = '2'] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const S = await open(), p = await (await S.browser.newContext({ viewport: { width: 560, height: 420 }, deviceScaleFactor: 1 })).newPage();
  p.on('pageerror', (e) => console.log('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  await p.goto(S.url(`?shot=1&q=high&pr=1&seed=${seed}`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  await p.evaluate(([test, actor]) => {
    const a = window.__app, g = a.game; g.startRun(false);
    for (let i = 0; i < 60 * 150 && g.clip?.name !== 'feet' && g.state !== 'results'; i++) { if (g.state === 'play') a.bot(); const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); }
    for (let i = 0; i < 20; i++) a.frame(1 / 60);
    const D = window.__dn, T = D.THREE, cam = a.camera; const W = window.__af = { t: 0, log: [] };
    const A = D.A[actor || (test === 'stand' ? 'push1' : 'cplM')], act = A.act, h = A.h; W.A = A;
    const keep = new Set(); A.h.root.traverse((o) => keep.add(o)); if (A.chair) A.chair.traverse((o) => keep.add(o)); if (A.seat) { /* his table stays */ }
    a.scene.traverse((o) => { if ((o.isMesh || o.isPoints || o.isInstancedMesh) && !keep.has(o)) o.visible = false; });
    for (const k in D.A) D.A[k].h.root.visible = D.A[k] === A; h.setLod(false);
    const grid = new T.GridHelper(200, 100, 0xffffff, 0x8899aa); grid.position.set(30, 0.03, 340); a.scene.add(grid); a.scene.background = new T.Color(0x25303a); a.scene.add(new T.AmbientLight(0xffffff, 2.5));
    const ui = document.querySelector('.ui, #ui, .hud'); document.querySelectorAll('body > *:not(canvas)').forEach((e) => { if (e.tagName !== 'CANVAS' && !e.querySelector('canvas')) e.style.display = 'none'; });
    const X0 = 30, Z0 = 330;
    if (test === 'walk' || test === 'walkslow' || test === 'turn') {
      act.standAt(X0, Z0, 0); act.mode = 'idle'; act.face = 'travel';
      W.tick = (dt) => {
        W.t += dt; const sp = test === 'walkslow' ? 6 : 9.5;
        if (test === 'turn') { if (W.t > 0.3 && !W.g1) { W.g1 = 1; act.goTo(X0, Z0 + 12, sp); } if (W.t > 1.9 && !W.g2) { W.g2 = 1; act.goTo(X0 - 10, Z0 + 14, sp); } }
        else if (W.t > 0.3 && !W.g1) { W.g1 = 1; act.goTo(X0, Z0 + 26, sp); }
        act.update(dt, {}); for (const e of act.events) W.log.push(`${W.t.toFixed(2)} ${e.type} ${e.pos ? e.pos.x.toFixed(2) + ',' + e.pos.z.toFixed(2) : ''} root ${h.root.position.x.toFixed(2)},${h.root.position.z.toFixed(2)} ph ${(act.ph / 6.2832).toFixed(2)}`);
        const r = h.root.position; cam.position.set(X0 + 110, 12, Z0 + 12); cam.lookAt(X0, 9, Z0 + 12); 
      };
    } else if (test.startsWith('stroll')) {
      const st = W.st = new D.Stroller(h, { seed: 3, carry: test === 'strollglass' ? { hand: -1 } : null });
      if (test === 'strollturn') st.route([{ x: X0, z: Z0 }, { x: X0, z: Z0 + 12, stop: 0.8 }, { x: X0 - 4, z: Z0 + 20 }, { x: X0 - 4, z: Z0 + 30 }], { t0: 0.3 });
      else st.route([{ x: X0, z: Z0 }, { x: X0, z: Z0 + 30 }], { t0: 0.3 });
      W.log.push('prints ' + st.prints.map((q) => `${q.side > 0 ? 'L' : 'R'}@${q.t.toFixed(2)}(${q.x.toFixed(1)},${q.z.toFixed(1)})`).join(' '));
      W.tick = (dt) => { W.t += dt; st.pose(W.t, dt, {}); const r = h.root.position;
        if (Math.round(W.t * 60) % 6 === 0) W.log.push(`${W.t.toFixed(2)} k${st.k} root ${r.z.toFixed(2)} L ${st.T[0].z.toFixed(2)},${st.up[0].toFixed(2)} R ${st.T[1].z.toFixed(2)},${st.up[1].toFixed(2)} y ${h.pose.y.toFixed(2)} dip ${st.dip.toFixed(2)}`);
        if (test === 'strollturn') { cam.position.set(X0 + 60, 40, Z0 + 15 + 70); cam.lookAt(X0 - 2, 6, Z0 + 15); } else { cam.position.set(X0 + 110, 12, Z0 + 15); cam.lookAt(X0, 9, Z0 + 15); } };
    } else if (test === 'stand') {
      const yw = h.root.rotation.y, r = h.root.position;
      W.tick = (dt) => {
        W.t += dt; if (W.t > 0.3 && !W.g1) { W.g1 = 1; act.standUp(); }
        act.update(dt, {}); if (A.chair) { A.chair.position.set(act.chair.x, 0, act.chair.z); A.chair.rotation.y = act.chair.yaw; A.chair.visible = true; }
        for (const e of act.events) W.log.push(`${W.t.toFixed(2)} ${e.type}`);
        cam.position.set(r.x + Math.cos(yw) * 70, 10, r.z - Math.sin(yw) * 70); cam.lookAt(r.x, 8.5, r.z);
      };
    }
    cam.fov = 20; cam.updateProjectionMatrix();
    W.shot = (n) => { for (let i = 0; i < n; i++) W.tick(1 / 60); cam.updateMatrixWorld(); g.dofScale = 0; a.gfx.render(a.scene, cam, 1 / 60); };
  }, [test, actor]);
  for (let k = 0; k < +nA; k++) { await p.evaluate((n) => window.__af.shot(n), +stepA); await p.screenshot({ path: path.join(outDir, `f${String(k).padStart(4, '0')}.png`) }); }
  console.log((await p.evaluate(() => window.__af.log)).join('\n'));
  await S.close();
})();
