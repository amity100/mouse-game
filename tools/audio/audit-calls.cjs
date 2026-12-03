// Audit: every voice line, sfx and scene the film actually asks for (the whole run on the autopilot, ?sim=99,0, per seed),
// matched against the generated bank (public/audio/manifest.json, with the engine's own matcher AudioSys._pickVoice).
//   npx vite build && node tools/audio/audit-calls.cjs [seeds=1-5] [extraQuery]
// Each call is: EXACT (its own words are in the bank), SUBSTITUTE (served by a clip with other words: the engine's
// nearest-line fallback), or MISSING (no clip at all: silent now that the synthesised fallback is off).
// Then a STATIC sweep of the film's sources (the autopilot never fails and the crowd rolls Math.random, so some lines never come
// up in a run): every shouted string literal, sfx name (sfx('x'), snd: 'x') and speaking role, against the bank.
const { open } = require('../play/serve.cjs');
const fs = require('node:fs'); const path = require('node:path');
// the film (buildStory) and what it imports; the old level (level1 / level2 / opening / standoff, behind ?oldgame=1) is not swept
const FILM = ['src/game/story.js', 'src/game/chaos.js', 'src/game/storypart2.js', 'src/game/storycast.js', 'src/game/storeroom.js', 'src/game/dining.js', 'src/game/chef.js', 'src/game/hazards.js', 'src/game/hazards2.js', 'src/game/actors.js', 'src/game/game.js', 'src/world/crowd.js'];
function sweep() {
  const lines = [], sfx = [], roles = [];
  for (const f of FILM) {
    fs.readFileSync(path.resolve(f), 'utf8').split('\n').forEach((L, i) => {
      const at = `${f.replace('src/', '')}:${i + 1}`;
      if (/^\s*\/\//.test(L)) return;
      for (const m of L.matchAll(/sfx\?*\.?\(([^)]*)\)/g)) for (const q of m[1].matchAll(/(?<![=!]==? )'([a-zA-Z0-9]+)'/g)) sfx.push([q[1], at]);      // (not the 'x' of a comparison)
      for (const m of L.matchAll(/\bsnd: '([a-zA-Z0-9]+)'/g)) sfx.push([m[1], at]);
      for (const m of L.matchAll(/(?:voice\??\.?\(|speak\([^,]+,[^,]+,\s*|shout\([^,]+,[^,]+,\s*|\bsay\(g, [^,]+,[^,]+,\s*|\.voice = |callRole: |who: )'(\w+)'/g)) roles.push([m[1], at]);
      if (/toast\(|bubble\('(?:CRASH|GO)/.test(L)) return;
      for (const m of L.matchAll(/(['"])((?:\\.|(?!\1).)*)\1/g)) { const t = m[2].replace(/\\'/g, "'"); if (/[A-ZÀ-Ý]{2}/.test(t) && !/[a-z]/.test(t) && /[!?.]$/.test(t)) lines.push([t, at]); }
    });
  }
  return { lines, sfx, roles };
}
(async () => {
  const seeds = (process.argv[2] || '1-5').split(',').flatMap((x) => { const m = x.match(/^(\d+)-(\d+)$/); if (m) { const a = []; for (let i = +m[1]; i <= +m[2]; i++) a.push(i); return a; } return [+x]; });
  const extra = process.argv[3] || ''; const S = await open();
  const all = { voice: new Map(), sfx: new Map(), scene: new Map() }; let bad = 0, cov = null;
  for (const seed of seeds) {
    const p = await S.browser.newPage({ viewport: { width: 412, height: 915 } }); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    // hook the AudioSys instance the moment it exists (before the sim loop runs): record every call, then pass it on
    await p.addInitScript(() => {
      window.__calls = [];
      const hook = () => {
        const A = window.__app && window.__app.audio; if (!A) return requestAnimationFrame(hook);
        for (const k of ['voice', 'sfx', 'scene']) { const o = A[k]; A[k] = function (...a) { window.__calls.push([k, a[0], a[1]]); return o.apply(this, a); }; }
      };
      requestAnimationFrame(hook);
    });
    await p.goto(S.url(`?shot=1&q=low&pr=0.4&sim=99,0&seed=${seed}${extra}`));
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
    const r = await p.evaluate(async () => {
      const A = window.__app.audio, calls = window.__calls, log = window.__log || [];
      // coverage with the engine's own matcher: index the manifest, mark every sprite as loaded (no decoding needed)
      const pre = await A.preload(false); const man = pre && pre.man; if (!man) return { calls, log, err: 'no manifest' };
      if (!A.man) { A.man = man; A._index(man); } for (const f of Object.keys(man.files)) A.bufs[f] ||= { duration: 1, sampleRate: 44100, getChannelData: () => new Float32Array(1) };
      const norm = (t) => String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, ' ').trim();
      const v = {}, s = {}, sc = {};
      for (const [k, a, b] of calls) {
        if (k === 'voice') { const key = a + '|' + b; if (v[key]) { v[key].n++; continue; } const c = A._pickVoice(a, b); v[key] = { n: 1, role: a, text: b, got: c ? c.role + ': ' + c.text : null, exact: !!c && norm(c.text) === norm(b), sameRole: !!c && c.role === (A._role(a) || a) }; }
        else if (k === 'sfx') { (s[a] ||= { n: 0, takes: A.sIdx[a] ? A.sIdx[a].takes.length : 0 }).n++; }
        else if (k === 'scene') { const bed = { intro: 'intro', kitchen: 'intro', chase: 'chase', silence: 'silence', chase2: 'chase2', corridor: 'chase2', dining: 'dining', diningChase: 'dining', panic: 'panic', finale: 'finale' }[a]; (sc[a] ||= { n: 0, bed: bed && man.beds[bed] ? bed : null }).n++; }
      }
      return { v, s, sc, log, n: calls.length };
    });
    const fails = (r.log || []).filter((l) => l.includes('FAIL')).length; if (fails || errs.length) bad++;
    console.log(`seed ${seed}: ${r.n} audio calls, fails=${fails}${r.err ? ' ' + r.err : ''}${errs.length ? ' ERRORS: ' + errs.join(' ; ') : ''}`);
    for (const [k, o] of Object.entries(r.v || {})) { const q = all.voice.get(k); if (q) q.n += o.n; else all.voice.set(k, o); }
    for (const [k, o] of Object.entries(r.s || {})) { const q = all.sfx.get(k); if (q) q.n += o.n; else all.sfx.set(k, o); }
    for (const [k, o] of Object.entries(r.sc || {})) { const q = all.scene.get(k); if (q) q.n += o.n; else all.scene.set(k, o); }
    await p.close();
  }
  // the static sweep, checked in a page with the bank indexed (the engine's own matcher)
  const SW = sweep(), pg = await S.browser.newPage();
  await pg.goto(S.url('?shot=1&q=low&pr=0.4&nogame=1')); await pg.waitForFunction(() => window.__app && window.__app.audio, null, { timeout: 120000 });
  const st = await pg.evaluate(async (SW) => {
    const A = window.__app.audio, pre = await A.preload(false), man = pre && pre.man; if (!man) return null;
    if (!A.man) { A.man = man; A._index(man); } for (const f of Object.keys(man.files)) A.bufs[f] ||= { duration: 1 };
    const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, ' ').trim();
    const roleOf = {}; for (const [r] of SW.roles) roleOf[r] = A._role(r);
    const castRoles = Object.keys(A.vIdx), uniq = new Map(); for (const [t, at] of SW.lines) { if (!uniq.has(t)) uniq.set(t, []); uniq.get(t).push(at); }
    const lines = [...uniq].map(([t, at]) => { const k = norm(t), has = castRoles.filter((r) => A.vIdx[r].has(k)); return { t, at: at.join(' '), has }; });
    const sfxNames = [...new Set(SW.sfx.map(([n]) => n))].map((n) => ({ n, takes: A.sIdx[n] ? A.sIdx[n].takes.length : 0, at: SW.sfx.filter(([m]) => m === n).map(([, a]) => a).slice(0, 3).join(' ') }));
    return { roleOf, lines, sfxNames };
  }, SW);
  await pg.close();
  const V = [...all.voice.values()], Sx = [...all.sfx.entries()], Sc = [...all.scene.entries()];
  const sum = (a) => a.reduce((x, o) => x + o.n, 0);
  const ex = V.filter((o) => o.exact), sub = V.filter((o) => o.got && !o.exact), miss = V.filter((o) => !o.got);
  console.log(`\nVOICE: ${V.length} distinct lines, ${sum(V)} calls -> exact ${ex.length} lines (${sum(ex)} calls), substitute ${sub.length} lines (${sum(sub)} calls), MISSING ${miss.length} lines (${sum(miss)} calls)`);
  for (const o of ex) console.log(`  exact      x${o.n}  ${o.role}: "${o.text}"`);
  for (const o of sub) console.log(`  SUBSTITUTE x${o.n}  ${o.role}: "${o.text}"  ->  ${o.got}${o.sameRole ? '' : ' (another role)'}`);
  for (const o of miss) console.log(`  MISSING    x${o.n}  ${o.role}: "${o.text}"`);
  const sOk = Sx.filter(([, o]) => o.takes), sMiss = Sx.filter(([, o]) => !o.takes);
  console.log(`SFX: ${Sx.length} names, ${Sx.reduce((a, [, o]) => a + o.n, 0)} calls -> with clips ${sOk.length} (${sOk.map(([k, o]) => k + ' x' + o.n).join(', ')}); MISSING ${sMiss.length}${sMiss.length ? ': ' + sMiss.map(([k, o]) => k + ' x' + o.n).join(', ') : ''}`);
  console.log(`SCENES: ${Sc.length ? Sc.map(([k, o]) => `${k} x${o.n} -> ${o.bed ? 'bed ' + o.bed : 'MISSING'}`).join(', ') : 'none (the film never calls audio.scene(): the room stays on the intro bed)'}`);
  console.log(`clip-served calls ${sum(ex) + sum(sub) + sOk.reduce((a, [, o]) => a + o.n, 0)}, would-be-synthesis (now silent) calls ${sum(miss) + sMiss.reduce((a, [, o]) => a + o.n, 0)}`);
  if (st) {
    const unres = Object.entries(st.roleOf).filter(([, r]) => !r);
    console.log(`\nSTATIC SWEEP of the film's sources (${FILM.length} files):`);
    console.log(`  speaking roles: ${Object.entries(st.roleOf).map(([w, r]) => w + (r && r !== w ? '->' + r : '')).join(', ')}${unres.length ? '  UNRESOLVED (silent): ' + unres.map(([w]) => w).join(', ') : '  (all resolve to a cast role)'}`);
    const noLine = st.lines.filter((l) => !l.has.length);
    console.log(`  shouted string literals: ${st.lines.length}, in the bank word for word (some role) ${st.lines.length - noLine.length}; not in the bank ${noLine.length} (served by a substitute when spoken, or bubble-only text):`);
    for (const l of noLine) console.log(`    "${l.t}"  (${l.at})`);
    const sm = st.sfxNames.filter((x) => !x.takes);
    console.log(`  sfx names: ${st.sfxNames.length} (${st.sfxNames.map((x) => x.n).join(', ')}); without a clip: ${sm.length ? sm.map((x) => x.n + ' (' + x.at + ')').join(', ') : 'none'}`);
  }
  console.log(bad ? `${bad} seed(s) with fails/errors` : 'all seeds fails=0');
  await S.close();
})();
