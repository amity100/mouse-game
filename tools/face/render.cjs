// node tools/face/render.cjs <castName> <outDir> [what=beauty,phone,studio] [sim=2,24] [lo=0] [views=34|all]   (run from the repo root; reads docs/)
//  env: Q=med,low,high  SEED=1  SLOT=handA (stand this cast member on another's mark)  SKIN=b9805a (crop the wearer with this skin)  CROP=84
//  beauty: ?look=night, the cast member built in the page next to the lookdev chef's spot, low 3/4 close-up, shout + neutral (+ front, side when views=all)
//  phone : the real run at q=med and q=low, 412x915, stopped at ?sim=, crop of that head x6
const { open } = require('../play/serve.cjs'); const path = require('node:path'); const fs = require('node:fs');
const cast = (() => { const t = fs.readFileSync('src/world/cast.js', 'utf8'), W = 0xf4f1ea, o = {}; for (const m of t.matchAll(/^\s+(\w+): \(\) => H\((\{.*?\})\),/gm)) o[m[1]] = eval('(' + m[2] + ')'); return o; })();
(async () => {
  const [name, out, what = 'beauty,phone', sim = '2,24', lo = '0', views = '34'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const opt = cast[name]; if (!opt) throw new Error('no cast member ' + name);
  const S = await open();
  if (what.includes('beauty')) {
    const p = await S.browser.newPage({ viewport: { width: 600, height: 600 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
    await p.goto(S.url('?look=night&shot=1&q=high')); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
    const shots = [['shout', { mouth: 1.1, brow: 1, eye: 1.25 }], ['neutral', { mouth: 0, brow: 0, eye: 1 }]];
    const V = views === 'all' ? [['34', -0.55, -0.2], ['front', 0, -0.05], ['side', -1.45, 0]] : [['34', -0.55, -0.2]];
    for (const [vn, yaw, pitch] of V) for (const [sn, pose] of shots) {
      await p.evaluate(([opt, pose, yaw, pitch, lo]) => {
        const a = window.__app, L = a.lookdev, cam = a.camera;
        if (!L._h) { const Human = L.chef.constructor; const h = L._h = new Human(a.models, opt); a.scene.add(h.root); L.chef.root.updateMatrixWorld(true); const ch = L.chef.headPos(), cm = L.chef.j.head.matrixWorld.elements; h.root.rotation.y = Math.atan2(cm[8], cm[10]); h.root.updateMatrixWorld(true); for (const k in h.pose) if (typeof h.pose[k] === 'number') h.pose[k] = 0; h.pose.headP = -0.05; h.apply(0.016); h.root.updateMatrixWorld(true); const mh = h.headPos(); h.root.position.set(ch.x - mh.x, ch.y - mh.y, ch.z - mh.z); L.chef.root.visible = false; if (L.pan) L.pan.visible = false; }
        const h = L._h; for (const k in h.pose) if (typeof h.pose[k] === 'number') h.pose[k] = 0; h.pose.eye = 1; Object.assign(h.pose, { headP: -0.05, lookX: 0, lookY: 0 }, pose); h.blink = 0; h.blinkT = 99; h.dartT = 99; h.apply(0.016); h.apply(0.016);
        if (+lo) h.setLod(true);
        h.root.updateMatrixWorld(true); const hp = h.headPos(); const m = h.j.head.matrixWorld.elements; const f = [m[8], m[9], m[10]], r = [m[0], m[1], m[2]], u = [m[4], m[5], m[6]]; const n = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
        const F = n(f), R = n(r), U = n(u), sc = h.opt.scale * h.opt.headScale, D = 14.5 * sc, c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        const dir = [0, 1, 2].map((i) => (F[i] * c + R[i] * s) * cp + U[i] * sp);
        const tx = hp.x + U[0] * 0.6 * sc, ty = hp.y + U[1] * 0.6 * sc, tz = hp.z + U[2] * 0.6 * sc;
        cam.position.set(tx + dir[0] * D, ty + dir[1] * D, tz + dir[2] * D); cam.fov = 30; cam.lookAt(tx, ty, tz); cam.updateProjectionMatrix();
        Object.assign(a.gfx.look, { dof: 0 });
        L.frame(1 / 60); L.frame(1 / 60);
      }, [opt, pose, yaw, pitch, lo]);
      await p.screenshot({ path: path.join(out, `beauty_${vn}_${sn}.png`) });
    }
    await p.close();
  }
  if (what.includes('studio')) {
    const p = await S.browser.newPage({ viewport: { width: 600, height: 600 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
    await p.goto(S.url(`?human=${name},0,0,0&studio=1&shot=1&q=high&cam=0,20,30,0,20,0,30`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
    for (const [vn, yaw, pitch, pose] of [['34', -0.6, -0.1, { mouth: 0, brow: 0, eye: 1 }], ['34b', 0.6, 0.15, { mouth: 1.1, brow: 1, eye: 1.25 }], ['back', 2.6, 0.1, { mouth: 0, brow: 0, eye: 1 }], ['under', 0.2, -0.6, { mouth: 0.5, brow: -0.9, eye: 1.6 }]]) {
      await p.evaluate(([pose, yaw, pitch]) => {
        const a = window.__app, h = a.human, cam = a.camera; Object.assign(h.pose, pose); h.blink = 0; h.blinkT = 99; h.apply(0.016); h.apply(0.016); h.root.updateMatrixWorld(true);
        const hp = h.headPos(), sc = h.opt.scale * h.opt.headScale, D = 15 * sc, c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        cam.position.set(hp.x + s * cp * D, hp.y + 0.5 * sc + sp * D, hp.z + c * cp * D); cam.fov = 30; cam.lookAt(hp.x, hp.y + 0.5 * sc, hp.z); cam.updateProjectionMatrix(); a.gfx.look.dof = 0; a.frame(1 / 60); a.frame(1 / 60);
      }, [pose, yaw, pitch]);
      await p.screenshot({ path: path.join(out, `studio_${vn}.png`) });
    }
    await p.close();
  }
  if (what.includes('phone')) for (const q of (process.env.Q || 'med,low').split(',')) {
    const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
    await p.goto(S.url(`?shot=1&q=${q}&pr=1&sim=${sim}&seed=${process.env.SEED || 1}`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
    const slot = process.env.SLOT && process.env.SLOT !== name ? cast[process.env.SLOT] : null;
    if (slot) await p.evaluate(([so, opt]) => {       // stand-in: this cast member takes the slot's place, pose and LOD in the real frame
      const a = window.__app, g = a.game; let sl = null; for (const h of g.people) if (h.opt.head === so.head && h.opt.skin === so.skin && h.root.visible) sl = h; if (!sl) return;
      const n = new sl.constructor(a.models, opt); sl.root.parent.add(n.root); n.root.position.copy(sl.root.position); n.root.rotation.copy(sl.root.rotation); Object.assign(n.pose, sl.pose); n.blinkT = 99; n.apply(0.016); n.apply(0.016); n.setLod(sl.lod); n.setShadows(false); sl.root.visible = false; g.people.push(n);
      a.lights.update(a.focus, 0); a.gfx.render(a.scene, a.camera, 1 / 60); a.gfx.render(a.scene, a.camera, 1 / 60);
    }, [slot, opt]);
    const r = await p.evaluate(([head, skin]) => {
      const a = window.__app, g = a.game, cam = a.camera; let best = null;
      for (const h of g.people) { if (h.opt.head !== head || h.opt.skin !== skin || !h.root.visible || !h.skin.visible) continue; const hp = h.headPos(); const sp = hp.clone().project(cam); if (sp.z > 1 || Math.abs(sp.x) > 1 || Math.abs(sp.y) > 1) continue; const d = hp.distanceTo(cam.position); if (!best || d < best.d) best = { d, lod: h.lod, x: (sp.x * 0.5 + 0.5) * innerWidth, y: (1 - (sp.y * 0.5 + 0.5)) * innerHeight, px: (3.6 * h.opt.scale * h.opt.headScale / (d * Math.tan(cam.fov * Math.PI / 360))) * innerHeight / 2 }; }
      return { best, info: window.__info };
    }, [opt.head, process.env.SKIN ? parseInt(process.env.SKIN, 16) : opt.skin]);
    await p.screenshot({ path: path.join(out, `phone_${q}.png`) });
    if (r.best) { const b = r.best, sz = +(process.env.CROP || 84), cx = Math.max(0, Math.min(412 - sz, b.x - sz / 2)), cy = Math.max(0, Math.min(915 - sz, b.y - sz * 0.55));
      await p.screenshot({ path: path.join(out, `phone_${q}_head.png`), clip: { x: cx, y: cy, width: sz, height: sz } });
      console.log(`phone q=${q}: d=${b.d.toFixed(1)} lod=${b.lod ? '.lo' : 'hi'} head~${b.px.toFixed(0)}px calls=${r.info.calls} tris=${r.info.tris}`); fs.writeFileSync(path.join(out, `phone_${q}.txt`), `d=${b.d.toFixed(0)} ${b.lod ? '.lo' : 'hi'} head`); }
    else console.log(`phone q=${q}: head not on screen`);
    await p.close();
  }
  await S.close();
})();
