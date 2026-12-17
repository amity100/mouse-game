// This is a local save for the experimental film. Never write the original game's keys.
const KEY = 'topo.codex.service.1';
export const chapters = ['kitchen','lap','storeroom','feet','climb'];
export const prizes = [
  { name:'table', s:34, lane:1, y:1.18, from:'table' },
  { name:'uproar', s:321.4, lane:1, y:.70, from:'chairs', duck:true },
  { name:'climb2', s:257, lane:-1, y:1.1, from:'climb2' },
];
const natural = v => Number.isSafeInteger(v) && v>=0;
const time = v => Number.isFinite(v) && v>0 && v<86400;
export function loadRun() {
  let d;
  try { d=JSON.parse(localStorage.getItem(KEY)); } catch {}
  const s=d?.save;
  const valid = s && chapters.includes(s.clip) && time(s.time) && natural(s.seed) &&
    [s.close,s.cheese,s.fails,s.hits,s.mask].every(natural) && s.mask<=7;
  return {
    save:valid?s:null, best:time(d?.best)?d.best:0, record:time(d?.record)?d.record:0,
    quiet:!!d?.quiet, calm:d?.calm ?? globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  };
}
export function storeRun(d) {
  try { localStorage.setItem(KEY,JSON.stringify(d)); } catch { /* Private browsing still allows in-memory play. */ }
}
export function enterChapter(g) {
  if (!g.ranked || g.clean || !chapters.includes(g.clip.name)) return;
  g.book.save = { clip:g.clip.name, time:g.playTime, seed:g.seed, close:g.close, cheese:g.cheese,
    fails:g.fails, hits:g.hits, mask:g.mask };
  storeRun(g.book);
}
export function endCard(g) {
  const key=g.clean?'record':'best', first=g.ranked && !g.book.best;
  const best=g.ranked && (!g.book[key] || g.playTime<g.book[key]);
  if (best) g.book[key]=g.playTime;
  if (g.ranked && !g.clean) g.book.save=null;
  if (g.ranked) storeRun(g.book);
  const missing=prizes.findIndex((p,i) => !(g.mask & (1<<i)) && (!g.practice || p.name===g.practice));
  return { first, best, timeBest:g.book[key], clean:g.clean, partial:!g.ranked,
    mask:g.mask, count:prizes.filter((p,i)=>g.mask&(1<<i)).length, close:g.close, hits:g.hits,
    missing, practice:()=>g.startRun(false,{ practice:prizes[missing] }),
    tryClean:g.book.best?()=>g.startRun(false,{clean:true}):null,
    main:()=>g.startRun(false,{main:true}) };
}
export const WINDOW=3.6;
// Contact and recovery use game seconds, so a brief hit stop doesn't cost a player recovery time.
export function contact(g,h) {
  if (!g.storyRules || !h || g.clean || g.pressure>0 || h.fatal || h.type==='gap' || g.clip.name==='leap') return false;
  const pl=g.player;
  h.passed=h.stumbled=true;
  g.hits++; g.pressure=WINDOW; g.boost=0;
  if (h.kind==='lane') {
    const safe=[0,-1,1].filter(l=>!h.lanes.includes(l)).sort((a,b)=>Math.abs(a-pl.lane)-Math.abs(b-pl.lane));
    if(safe.length) pl.stepTo(safe[0]);
  } else if (h.kind==='high' && !pl.air) pl.input('down');
  const p=g.mouse.root.position;
  g.mouse.bump(1); g.fx.dust(p.x,g.groundY,p.z,8,3);
  g.audio?.sfx('bump'); g.director.shake(.24); g.ramp(.55,.21);
  if(g.hits===1) g.ui.warn();
  return true;
}
