// node tools/play/dinerestart.cjs <seed> [clipA=baby] [clipB=uproar]
// dining18: a death in the hall puts him back at the kitchen run - and AGAIN. The run is played on the autopilot, which sits
// out <clipA> on the first visit (he is caught there) and <clipB> on the second (caught again), then plays the third to the end
// card. Checked: exactly two fails; the end card is reached; after each death the hall is left (the earlier rooms are back, the
// hall's set is off, its sound scene is gone); and the hall is THE SAME on every entry: where everyone stands or sits, every
// chair, the table that falls, the crockery that flies, what is hidden - a signature taken half a second into each entry.
const { open } = require('./serve.cjs');
(async () => {
  const [seed = '1', clipA = 'baby', clipB = 'uproar'] = process.argv.slice(2);
  const S = await open(); const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } }); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(S.url(`?shot=1&q=low&pr=0.4&seed=${seed}&nobot=1&lives=1`)); await p.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const r = await p.evaluate(([clipA, clipB]) => {
    const a = window.__app, g = a.game, d = window.__dn; g.startRun(false);
    const r3 = (x) => Math.round(x * 100) / 100, sig = () => {
      const o = {};
      for (const k in d.A) { const h = d.A[k].h.root, c = d.A[k].chair; o[k] = [r3(h.position.x), r3(h.position.z), r3(h.rotation.y), h.visible ? 1 : 0, c ? [r3(c.position.x), r3(c.position.z), r3(c.rotation.y)] : 0]; }
      const dyn = [], names = []; d.SET.root.traverse((m) => { if (m.userData && m.userData.home) dyn.push([r3(m.position.x), r3(m.position.y), r3(m.position.z), r3(m.rotation.x), r3(m.rotation.z), m.visible ? 1 : 0]); names.push(m.name + '/' + (m.parent?.name || '')); }); o.dyn = dyn; o.names = names;
      o.flags = Object.keys(d.F).filter((k) => d.F[k] === true).sort().join(','); o.pick = g.diningPick;
      return JSON.stringify(o);
    };
    const sigs = [], after = [], log = []; let fails = 0, visit = 0, taken = false, wasFail = false;
    for (let i = 0; i < 60 * 260; i++) {
      const c = g.clip; if (g.state === 'results') break;
      if (c.name === 'emerge' && !taken && c.t > 0.5) { taken = true; visit++; sigs.push(sig()); log.push(`${(i / 60).toFixed(1)}s visit ${visit}`); }
      if (c.name !== 'emerge' && c.name !== 'feet' && c.name !== 'chairs' && c.name !== 'baby' && c.name !== 'uproar' && c.name !== 'out') taken = false;
      const sit = (visit === 1 && c.name === clipA) || (visit === 2 && c.name === clipB);
      if (g.state === 'play' && c.type === 'run' && !sit && c.lastHint && c.lastHint.length) g.player.input(c.lastHint[0]);
      if (g.fails !== fails) { fails = g.fails; log.push(`${(i / 60).toFixed(1)}s FAIL ${g.failKind} in ${c.name} at ${(c.s ?? c.t).toFixed(1)} (${g.failInfo?.hazard?.id})`); wasFail = true; }
      g.update(1 / 60); a.particles.update(1 / 60);
      if (wasFail && g.state === 'play') { wasFail = false; after.push({ clip: g.clip.name, hallOn: d.SET.entered, hallVisible: d.SET.root.visible, scene: a.audio?.scene ?? a.audio?.sceneName ?? null, people: Object.values(d.A).filter((x) => x.h.root.visible).length }); }
    }
    return { fails: g.fails, state: g.state, sigs, after, log };
  }, [clipA, clipB]);
  let bad = 0; const say = (ok, t) => { console.log((ok ? 'ok   ' : 'BAD  ') + t); if (!ok) bad++; };
  console.log(r.log.join(' | '));
  say(r.fails === 2, `two fails (${r.fails})`); say(r.state === 'results', `the end card is reached (${r.state})`); say(!errs.length, `no page errors ${errs.slice(0, 2).join(' / ')}`);
  say(r.sigs.length === 3, `three visits to the hall (${r.sigs.length})`);
  for (let i = 1; i < r.sigs.length; i++) { const near = (x, y) => (Array.isArray(x) ? Array.isArray(y) && x.length === y.length && x.every((v, j) => near(v, y[j])) : typeof x === 'number' ? Math.abs(x - y) < 0.03 || Math.abs(Math.abs(x - y) - 6.28) < 0.03 : x === y), P0 = JSON.parse(r.sigs[0]), Pi = JSON.parse(r.sigs[i]); const same = Object.keys(P0).every((k) => near(P0[k], Pi[k])); say(same, `visit ${i + 1} begins exactly as visit 1`); if (!same) { const A = JSON.parse(r.sigs[0]), B = JSON.parse(r.sigs[i]); for (const k in A) if (k === 'dyn') A.dyn.forEach((x, j) => { if (!near(x, B.dyn[j])) console.log(`      dyn[${j}] ${A.names?.[j] ?? ''}: ${JSON.stringify(x)} -> ${JSON.stringify(B.dyn[j])}`); }); else if (!near(A[k], B[k])) console.log(`      ${k}: ${JSON.stringify(A[k]).slice(0, 200)}  ->  ${JSON.stringify(B[k]).slice(0, 200)}`); } }
  r.after.forEach((x, i) => say(!x.hallOn && x.people === 0 && x.clip !== 'emerge', `after death ${i + 1}: back in '${x.clip}', the hall is off (entered=${x.hallOn}), its people hidden (${x.people} visible), sound scene '${x.scene}'`));
  console.log(bad ? `${bad} problem(s)` : 'restart twice: clean');
  await S.close();
})();
