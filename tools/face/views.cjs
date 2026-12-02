// node tools/face/views.cjs <castName> <outDir> [altCast,...] : plain studio light - neutral, shout, profile, panic, back, blink (hi + .lo),
// a 5-step jaw sweep on the .lo head, and the other wearers of the same head
const { open } = require('../play/serve.cjs'); const path = require('node:path'); const fs = require('node:fs');
const cast = (() => { const t = fs.readFileSync('src/world/cast.js', 'utf8'), W = 0xf4f1ea, o = {}; for (const m of t.matchAll(/^\s+(\w+): \(\) => H\((\{.*?\})\),/gm)) o[m[1]] = eval('(' + m[2] + ')'); return o; })();
const extra = { handA_dark: { body: 'cookStout', head: 'handA', scale: 0.99, skin: 0x6f4630, iris: 0x2e1c10, palette: { jacket: 0x9fb2bd, apron: 0x2f3a44, trousers: 0x3a3f48, hair: 0x15100d, hat: 0x2f3a44 }, buttons: null },
  cookB_dark: { body: 'cookStout', head: 'cookB', scale: 1.03, skin: 0x8a5a3c, iris: 0x2e1c10, palette: { jacket: 0xf4f1ea, apron: 0xe9e4d8, trousers: 0x1f2126, hair: 0x15100d, hat: 0xb8261b }, buttons: null } };
(async () => { const [name, out, alts = ''] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true }); const S = await open();
  const p = await S.browser.newPage({ viewport: { width: 600, height: 600 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(S.url(`?human=${name},0,0,0&studio=1&shot=1&q=high&nogame=1&cam=0,20,30,0,20,0,30`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const shot = async (file, o) => { await p.evaluate((o) => { const a = window.__app; a._all = a._all || { '': a.human }; const base = a.human;
      if (o.opt && !a._all[o.key]) { a._all[o.key] = new base.constructor(a.models, o.opt); a.scene.add(a._all[o.key].root); }
      const h = a._all[o.key || '']; for (const k in a._all) a._all[k].root.visible = a._all[k] === h;
      for (const k in h.pose) if (typeof h.pose[k] === 'number') h.pose[k] = 0; Object.assign(h.pose, { eye: 1 }, o.pose); h.blink = 0; h.blinkT = 99; h.dartT = 99; h.apply(0.016); h.apply(0.016); h.setLod(!!o.lo); h.root.updateMatrixWorld(true);
      const cam = a.camera, hp = h.headPos(), sc = h.opt.scale * h.opt.headScale, D = (o.D || 15) * sc, yaw = o.yaw ?? -0.6, pitch = o.pitch ?? -0.1;
      cam.position.set(hp.x + Math.sin(yaw) * Math.cos(pitch) * D, hp.y + (o.ty ?? 0.5) * sc + Math.sin(pitch) * D, hp.z + Math.cos(yaw) * Math.cos(pitch) * D); cam.fov = 30; cam.lookAt(hp.x, hp.y + (o.ty ?? 0.5) * sc, hp.z); cam.updateProjectionMatrix(); a.gfx.look.dof = 0; a.frame(1 / 60); a.frame(1 / 60); }, o);
    await p.screenshot({ path: path.join(out, file + '.png') }); };
  const SH = { mouth: 1.1, brow: 1, eye: 1.25 }, PA = { mouth: 0.5, brow: -0.9, eye: 1.7 };
  await shot('neutral', {}); await shot('shout', { pose: SH, yaw: 0.5 }); await shot('profile', { yaw: -1.5708, pitch: 0 }); await shot('front', { yaw: 0, pitch: -0.05 }); await shot('panic', { pose: PA, yaw: 0.25, pitch: -0.45 }); await shot('back', { yaw: 2.5, pitch: 0.05 });
  await shot('blink', { pose: { eye: 0 }, D: 10, yaw: -0.4 }); await shot('blink_lo', { pose: { eye: 0 }, lo: 1, D: 10, yaw: -0.4 });
  for (let i = 0; i < 5; i++) await shot('jaw' + i, { pose: { mouth: i * 0.3, brow: i * 0.25, eye: 1 + i * 0.06 }, lo: 1, D: 10, yaw: -0.5, pitch: -0.12, ty: -0.5 });
  for (const a of alts.split(',').filter(Boolean)) { const opt = cast[a] || extra[a]; await shot('alt_' + a, { key: a, opt, lo: 1 }); await shot('alt_' + a + '_shout', { key: a, opt, pose: SH, yaw: 0.5 }); }
  await S.close(); })();
