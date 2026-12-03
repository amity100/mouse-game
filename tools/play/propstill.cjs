// node tools/play/propstill.cjs <outDir> [tag=now] : the tutorial's props, each set down in the pass aisle the way a run lays it out
// (the first lesson slot, s 26, no yaw), shot at q=high from two lenses: the PLAY lens a second before he reaches it (what the
// player sees) and a CLOSE three-quarter lens (the detail). For before / after stills of the props' look.
const { open } = require('./serve.cjs'); const path = require('node:path'); const fs = require('node:fs');
(async () => {
  const out = process.argv[2] || 'preview/props', tag = process.argv[3] || 'now'; fs.mkdirSync(out, { recursive: true });
  const S = await open();
  const props = [['tomatoes', 'step'], ['onions', 'step'], ['sack', 'jump'], ['leeks', 'jump'], ['trolley', 'slide', 0], ['trolley', 'slide', 1], ['trolley', 'slide', 2]];
  for (const [prop, what, load] of props) {
    for (const lens of ['play', 'close']) {
      const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } });
      await p.goto(S.url('?shot=1&q=high&pr=1&seed=1&nobot=1')); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
      await p.evaluate(([prop, what, load, lens]) => {
        const a = window.__app, g = a.game; g.startRun(true);
        const ti = g.clips.findIndex((c) => c.name === 'tutorial'), tut = g.clips[ti], Ls = tut.hazards;
        g.state = 'play'; g.ci = ti; g.clip = tut;
        tut.enter(40 - (lens === 'play' ? 16 * 1.0 : 16 * 0.55)); g.director.cut();
        for (const L of Ls) L.set(null);
        const o = { what, prop, load, s: 40, off: what === 'slide' ? 0.8 : 0, yaw: what === 'slide' ? 0.12 : 0.05, flip: false };
        Ls[0].set(o); Ls[0].root.visible = true; Ls[0].reset(tut.s, g);
        for (let i = 0; i < 30; i++) { const dt = g.update(1 / 60) ?? 0; a.ambient.update(dt, a.camera.position); a.particles.update(dt); a.lights.update(a.focus, dt); }
        if (lens === 'close') {
          const r = Ls[0].root.position, f = tut.path.at(40, {});
          g.mouse.root.visible = false;
          const k = what === 'step' ? 0 : what === 'jump' ? 1 : 1.4, D = 15 + 14 * k, cx = r.x + f.fx * D + f.rx * 3.5, cz = r.z + f.fz * D + f.rz * 3.5;
          a.camera.position.set(cx, 6 + 5 * k, cz); a.camera.lookAt(r.x, 1.4, r.z); a.camera.fov = 50; a.camera.updateProjectionMatrix(); a.camera.updateMatrixWorld();
          a.gfx.look.dof = 0;
        }
        a.lights.update(a.focus, 0); a.gfx.render(a.scene, a.camera, 1 / 60); a.gfx.render(a.scene, a.camera, 1 / 60);
        for (const e of document.querySelectorAll('.title, .hud')) e.style.display = 'none';
      }, [prop, what, load, lens]);
      const name = `${tag}_${prop}${load ?? ''}_${lens}.png`;
      await p.screenshot({ path: path.join(out, name) }); console.log(name);
      await p.close();
    }
  }
  await S.close();
})();
