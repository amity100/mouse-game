// node tools/play/beatmap.cjs <seeds> [extraQuery] [botReact]
// Plays the whole run (autopilot; or the human-reaction bot with botReact seconds) and lists every REQUIRED action:
// each threat that, at the moment it is set, stands in the rat's way (lane threat in his lane, low/high threat across his lane),
// with the time (real seconds from the run's start), section, verb and cause; then the intervals, gaps > 2 s, pairs < 0.5 s.
// Also: the control-loss windows (cine clips while the hero is on screen, after the opening) and the clip timeline.
const { open } = require('./serve.cjs');
(async () => {
  const seeds = (process.argv[2] || '1,2,3,4,5').split(',').map(Number), extra = process.argv[3] || '', react = process.argv[4] ? +process.argv[4] : -1;
  const S = await open();
  for (const seed of seeds) {
    const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } });
    p.on('pageerror', (e) => console.log('pageerror', e.message));
    await p.goto(S.url(`?shot=1&q=low&pr=0.4&seed=${seed}&nobot=1${extra}`));
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
    const out = await p.evaluate((react) => {
      const a = window.__app, g = a.game; g.startRun(false);
      const tl = [], req = [], acts = [], fails = []; let lastCi = -1, t = 0, key = '', since = 0, done = false, nf = 0;
      const seen = new Map();
      const pl = g.player; const orig = pl.emit.bind(pl);
      pl.emit = (type, x) => { if (['lane', 'jump', 'slide'].includes(type)) acts.push({ t: +t.toFixed(2), clip: g.clip.name, type, x }); return orig(type, x); };
      for (let i = 0; i < 60 * 150; i++) {
        t = i / 60;
        if (g.ci !== lastCi) { lastCi = g.ci; tl.push({ t: +t.toFixed(2), clip: g.clip.name, type: g.clip.type }); }
        if (g.state === 'results') { tl.push({ t: +t.toFixed(2), clip: 'results' }); break; }
        const c = g.clip;
        if (g.state === 'play' && c.type === 'run') {
          for (const h of c.hazards) {
            if (h.off || !h.locked || !h.active) continue;
            const tti = (h.sHit - c.s) / c.speed;
            if (tti < 1.25 && tti > 0 && !seen.has(h)) {
              // is it in his way? (as set, against the lane he is in / heading to)
              const ln = h.lanes || [];
              const inWay = h.kind === 'lane' ? ln.includes(pl.lane) : ln.length === 3 || ln.includes(pl.lane);
              seen.set(h, { hit: +(t + tti).toFixed(2), clip: c.name, kind: h.kind, verb: h.kind === 'lane' ? 'side' : h.kind === 'low' ? 'jump' : 'slide', cause: (h.item || h.variant || h.type) + (h.who && typeof h.who === 'string' ? '/' + h.who : ''), lanes: ln.join(','), plLane: pl.lane, inWay, s: +h.sHit.toFixed(1) });
            }
          }
          if (react >= 0) {
            const hh = c.lastHint && c.lastHint.length ? c.lastHint.join() : '';
            if (hh !== key) { key = hh; since = t; done = false; }
            if (hh && !done && t - since >= react) { done = true; pl.input(c.lastHint[0]); }
          } else if (c.lastHint && c.lastHint.length) pl.input(c.lastHint[0]);
        }
        if (g.fails !== nf) { nf = g.fails; fails.push(`${t.toFixed(2)} ${g.clip.name} ${g.failInfo?.hazard?.type}`); }
        g.update(1 / 60); a.particles.update(1 / 60);
      }
      for (const v of seen.values()) req.push(v);
      req.sort((x, y) => x.hit - y.hit);
      return { tl, req, acts, fails, pick: g.chaosPick || '', cheese: g.cheese, total: g.pickups.total };
    }, react);
    console.log(`\n=== seed ${seed} ${out.pick}`);
    console.log('timeline: ' + out.tl.map((x) => `${x.t}s ${x.clip}${x.type === 'cine' ? '(cine)' : ''}`).join(' | '));
    const need = out.req.filter((r) => r.inWay);
    console.log('threats (hit time real s, section, verb, cause, lanes, his lane, in his way):');
    for (const r of out.req) console.log(`   ${r.hit.toFixed(2)}  ${r.clip.padEnd(8)} ${r.verb.padEnd(5)} ${r.cause.padEnd(14)} lanes=[${r.lanes}] pl=${r.plLane} ${r.inWay ? 'REQUIRED' : '(not in way)'}`);
    const ts = need.map((r) => r.hit), iv = ts.slice(1).map((x, i) => +(x - ts[i]).toFixed(2));
    console.log(`required: ${need.length}; intervals: ${iv.join(' ')}`);
    const first = out.tl.find((x) => x.type === 'run');
    const gaps = []; let prev = first ? first.t : 0; for (const x of ts) { if (x - prev > 2) gaps.push(`${prev.toFixed(2)}-${x.toFixed(2)} (${(x - prev).toFixed(2)}s)`); prev = x; }
    const end = out.tl[out.tl.length - 1].t; if (end - prev > 2) gaps.push(`${prev.toFixed(2)}-end ${end} (${(end - prev).toFixed(2)}s)`);
    console.log('gaps > 2 s: ' + (gaps.join(', ') || 'none') + ' | pairs < 0.5 s: ' + (iv.filter((x) => x < 0.5).join(' ') || 'none'));
    console.log('player moves: ' + out.acts.map((x) => `${x.t} ${x.clip}:${x.type}${x.type === 'lane' ? (x.x > 0 ? 'R' : 'L') : ''}`).join(', '));
    console.log('fails: ' + (out.fails.join(' ; ') || 'none') + ` | cheese ${out.cheese}/${out.total}`);
    await p.close();
  }
  await S.close();
})();
