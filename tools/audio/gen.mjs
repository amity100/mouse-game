// TOPO! audio generator: the line bank (src/game/lines.js) + the cast (tools/audio/cast.mjs) -> ElevenLabs clips
// -> trimmed, loudness-normalised mono clips -> audio sprites + public/audio/manifest.json.
//
//   node tools/audio/gen.mjs plan                  what would be generated and what it would cost (no requests)
//   node tools/audio/gen.mjs gen [--only=voice,bed,sfx] [--roles=chef,cook] [--maxtake=3] [--conc=3] [--newpass --cap=N]
//                                                   generate what is missing from the cache (resumable), then pack
//   node tools/audio/gen.mjs pack                  post-process + pack the sprites from whatever is cached
//   node tools/audio/gen.mjs check                 measure the packed sprites (durations, silences, peaks, loudness, loop seams)
//
// Cache: tools/audio/cache/raw/<kind>/<key>.mp3, key = hash(kind, role / name, text or prompt, voice, settings, model,
// take). Changing a voice in cast.mjs or a line in lines.js only regenerates what changed. Credits: the API key is
// injected by the proxy (header value 'proxy-injected'); the cap of this pass lives in cache/budget.json.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as D from './dsp.mjs';
import * as MU from './music.mjs';
import { CAST, TTS_MODEL } from './cast.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const CACHE = path.join(HERE, 'cache'), OUT = path.join(ROOT, 'public/audio');
const { VOICE, SFX, SCENES, MUSIC = {} } = await import(pathToFileURL(path.join(ROOT, 'src/game/lines.js')).href);
const API = 'https://api.elevenlabs.io/v1';
const args = process.argv.slice(2), cmd = args.find((a) => !a.startsWith('--')) || 'gen';
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? '1']; }));
const PROC_V = 6;
const CEIL = -2.2, SIL = { voice: -48, sfx: -60 };   // limiter ceiling (mp3 overshoots ~1 dB), 'silence' after normalising (dBFS)                     // bump to re-process every clip (trim / loudness rules changed)

// ------------------------------------------------------------------ direction: v3 audio tags per role / situation
// (variants cycle with the take number so the takes differ; the spoken words are exactly the bank's)
const DIR = {
  'chef.orders': ['[shouting]', '[angry] [shouting]', '[impatient] [shouting]'],
  'chef.shock': ['[gasps] [shouting]', '[shocked] [shouting]', '[gasps] [screams]'],
  'chef.hunt': ['[furious] [shouting]', '[angry] [shouting]', '[furious] [screams]'],
  'chef.bowl': ['[triumphant] [shouting]', '[laughs] [shouting]', '[excited] [shouting]'],
  'chef.lost': ['[furious] [shouting]', '[confused] [angry]', '[shouting]'],
  'cook.answer': ['[shouting]', '[nervous] [shouting]', '[hurried] [shouting]'],
  'cook.work': ['[shouting]', '[hurried] [shouting]', '[shouting]'],
  'cook.react': ['[panicked] [shouting]', '[screams]', '[panicked]'],
  'cook.knock': ['[panicked]', '[panicked] [shouting]', '[screams]'],
  'woman.work': ['[shouting]', '[cheerful] [shouting]', '[shouting]'],
  'woman.react': ['[screams]', '[panicked] [shouting]', '[disgusted] [shouting]'],
  'waiter.push': ['[cheeky] [shouting]', '[theatrical] [shouting]', '[playful] [shouting]'],
  'waiter.order': ['[theatrical] [shouting]', '[cheeky]', '[sing-song] [shouting]'],
  'waiter.react': ['[gasps] [shouting]', '[horrified] [shouting]', '[dramatic] [gasps]'],
  'handA.row': ['[furious] [shouting]', '[angry] [shouting]', '[furious]'],
  'handA.notice': ['[quietly]', '[whispers]'],
  'handA.attack': ['[shouting]', '[furious] [shouting]', '[battle cry] [shouting]'],
  'handB.row': ['[panicked]', '[whimpering]', '[nervous]'],
  'handB.attack': ['[nervous] [shouting]', '[shouting]', '[excited] [shouting]'],
  'handB.fight': ['[angry] [shouting]', '[furious] [shouting]', '[defiant] [shouting]'],
  'waiter.kick': ['[startled] [shouting]', '[panicked] [shouting]', '[startled]'],
  'woman.hall': ['[screams]', '[panicked] [shouting]', '[terrified] [screams]'], 'cook.hall': ['[alarmed] [shouting]', '[panicked] [shouting]', '[shouting]'],
  'waiter.hall': ['[flustered] [shouting]', '[panicked] [shouting]', '[dramatic] [shouting]'], 'handA.hall': ['[furious] [shouting]', '[shouting]', '[battle cry] [shouting]'], 'chef.hall': ['[outraged] [shouting]', '[dismayed] [shouting]', '[shouting]'],
  'chef.alley': ['[furious] [shouting]', '[outraged] [screaming]', '[furious] [shouting]'],
};
const LINE_DIR = { 'MA CHE...': ['[gasps] [stunned]', '[confused]'], 'CHE SCHIFO!': ['[disgusted]', '[disgusted] [shouting]', '[grossed out]'], 'MAMMA MIA, CHE SCHIFO!': ['[disgusted] [shouting]', '[dramatic]', '[gasps] [disgusted]'],
  'MALEDETTO TOPO!': ['[furious] [shouting]', '[angry] [shouting]', '[furious]'], 'EHI! LADRO!': ['[angry] [shouting]', '[outraged] [shouting]', '[shouting]'],
  'NOOO!': ['[desperate] [screams]', '[anguished] [shouting]', '[screams]'],
  'AAH!': ['[startled] [screams]', '[gasps] [startled]', '[screams]'], 'SCIÒ! SCIÒ!': ['[angry] [shouting]', '[shouting]', '[annoyed] [shouting]'] };
// sentence case (all-caps can be read as acronyms); a "...X!" joke gets the shout after the pause
function speakable(text) {
  let s = text.toLowerCase().replace(/(^|[.!?]\s+|^\.\.\.|^')([a-zàèéìòù])/g, (m, p, c) => p + c.toUpperCase());
  s = s.replace(/^([^a-zàèéìòù]*)([a-zàèéìòù])/i, (m, p, c) => p + c.toUpperCase());
  return s;
}
function direct(role, sit, text, take) {
  const v = LINE_DIR[text] || DIR[role + '.' + sit] || ['[shouting]'];
  let s = speakable(text);
  if (/\.\.\.\s*\S/.test(text) && /!$/.test(text)) s = s.replace(/\.\.\.\s*/, '... [shouting] ');
  return v[(take - 1) % v.length] + ' ' + s;
}
const syllables = (t) => (t.toLowerCase().match(/[aeiouàèéìòù]+/g) || []).length;

// ------------------------------------------------------------------ sfx / beds: prompts, durations, loudness
const SFX_DUR = { squeak: 0.6, scurry: 1.2, jump: 0.5, land: 0.5, slide: 1, skid: 0.8, gulp: 0.5, bump: 0.5, fall: 1.4, cheese: 0.8,
  whoosh: 0.8, swish: 0.5, throw: 0.8, thunk: 0.8, clang: 1.5, pan: 1.5, pot: 2, clatter: 1.8, crash: 2, splat: 0.6, thud: 0.6, hit: 0.6,
  chop: 1.5, glass: 1.2, plates: 1.5, stomp: 0.6, bowl: 1.8, veg: 1.5, chair: 1.2, cratecreak: 1.8, cartPass: 2.5, cartRoll: 3,
  door: 1, doors: 1.5, bell: 1.2, gasp: 1.2, murmur: 2.5, sizzle: 2, sting: 2, win: 2.5, cork: 0.6,
  babyGiggle: 2, babyBabble: 1.8, babySqueal: 1.2, babyBaba: 1.2, babyOh: 0.8, babySlap: 0.5, plateSmash: 1.3, glassSmash: 1.5, tableCrash: 2.8, cutlery: 1.3, trayDrop: 2, chairScrape: 0.9, crowdGasp: 1.5, crowdScream: 3 };
const SFX_TAKES = { land: 2, whoosh: 2, thunk: 2, clang: 2, crash: 2, squeak: 2, scurry: 2, cartPass: 2,
  babyGiggle: 3, babyBabble: 2, babySqueal: 2, babyBaba: 2, babyOh: 2, plateSmash: 2, chairScrape: 2, crowdScream: 2 };
// loudness by type: a squeak sits well under a crate crash (voices are -16 LUFS)
const SFX_LUFS = { squeak: -21, scurry: -24, jump: -24, land: -21, slide: -23, skid: -22, gulp: -22, bump: -22, fall: -22, cheese: -22,
  whoosh: -20, swish: -22, throw: -20, thunk: -18, clang: -17, pan: -16, pot: -18, clatter: -18, crash: -15, splat: -19, thud: -18, hit: -18,
  chop: -22, glass: -19, plates: -19, stomp: -18, bowl: -17, veg: -20, chair: -17, cratecreak: -20, cartPass: -19, cartRoll: -21,
  door: -18, doors: -16, bell: -20, gasp: -18, murmur: -20, sizzle: -21, sting: -17, win: -17, cork: -20,
  babyGiggle: -18, babyBabble: -19, babySqueal: -18, babyBaba: -19, babyOh: -19, babySlap: -21, plateSmash: -17, glassSmash: -17, tableCrash: -15, cutlery: -19, trayDrop: -17, chairScrape: -19, crowdGasp: -18, crowdScream: -17 };
const MUSIC_OK = new Set(['sting', 'win', 'cheese']), VOICE_OK = new Set(['gasp', 'murmur', 'throw', 'babyGiggle', 'babyBabble', 'babySqueal', 'babyBaba', 'babyOh', 'crowdGasp', 'crowdScream']);
const HALL_SFX = /^(baby|plateSmash|glassSmash|tableCrash|cutlery|trayDrop|chairScrape|crowd)/;      // (dining.js: in the dining room, not the kitchen)
const SFX_TEXT = { jump: 'a quick airy whoosh as a small animal leaps through the air, short swoosh' };
function sfxPrompt(name, desc) {
  desc = SFX_TEXT[name] || desc;
  if (HALL_SFX.test(name)) return `${desc}, ${/^baby[A-Z]/.test(name) && name !== 'babySlap' ? 'close-up, a real baby, warm and cute' : 'in a large stone restaurant dining room, close perspective'}. Realistic high-quality recording, one single isolated sound, no music${VOICE_OK.has(name) ? '' : ', no voices, no speech'}.`;
  const room = /rat|small animal|tiny|paws|claws/.test(desc) ? 'close-up, on the tiled floor of a restaurant kitchen' : 'in a tiled Italian restaurant kitchen, close perspective';
  return `${desc}, ${room}. Realistic high-quality foley recording, one single isolated sound${MUSIC_OK.has(name) ? '' : ', no music'}${VOICE_OK.has(name) ? '' : ', no voices, no speech'}.`;
}
const BED_DUR = 22, BED_LUFS = -24, MUSIC_LUFS = -18;
const bedPrompt = (desc) => `${desc}. Realistic, authentic ambience field recording, continuous and even, no music, no single loud sound.`;

// ------------------------------------------------------------------ the plan
const hash = (o) => crypto.createHash('sha1').update(JSON.stringify(o)).digest('hex').slice(0, 16);
const ORDER = ['chef', 'waiter', 'cook', 'woman', 'handA', 'handB'];
function plan() {
  const jobs = [];
  for (const role of ORDER) {
    const cast = CAST[role]; if (!cast || !VOICE[role]) continue;
    for (const [sit, lines] of Object.entries(VOICE[role])) for (const text of lines) {
      const takes = /!/.test(text) ? 3 : 2;
      for (let take = 1; take <= takes; take++) {
        const v = cast.voices[(take - 1) % cast.voices.length], tagged = direct(role, sit, text, take);
        const body = { text: tagged, model_id: TTS_MODEL, voice_settings: cast.settings };
        jobs.push({ kind: 'voice', role, sit, text, take, voice: v.name, voiceId: v.id, body, key: hash({ k: 'voice', role, v: v.id, body, take }), cost: tagged.length, group: role === 'chef' ? 'voices_chef' : role.startsWith('hand') ? 'voices_hands' : 'voices_crew' });
      }
    }
  }
  for (const [name, desc] of Object.entries(SCENES)) {
    const body = { text: bedPrompt(desc), duration_seconds: BED_DUR, prompt_influence: 0.35, loop: true };
    jobs.push({ kind: 'bed', name, take: 1, body, key: hash({ k: 'bed', body }), cost: BED_DUR * 40, group: 'bed_' + name });
  }
  // music: one instrumental take per piece (Eleven Music; cost: about 30 credits a second, as measured on this account)
  for (const [name, [prompt, dur]] of Object.entries(MUSIC)) {
    const body = { prompt, music_length_ms: Math.round(dur * 1000), model_id: 'music_v1', force_instrumental: true };
    jobs.push({ kind: 'music', name, take: 1, body, key: hash({ k: 'music', body }), cost: Math.round(dur * 30), group: 'music_' + name });
  }
  for (const [name, desc] of Object.entries(SFX)) {
    const takes = SFX_TAKES[name] || 1, dur = SFX_DUR[name] || 1;
    for (let take = 1; take <= takes; take++) {
      const body = { text: sfxPrompt(name, desc), duration_seconds: dur, prompt_influence: 0.45 };
      jobs.push({ kind: 'sfx', name, take, body, key: hash({ k: 'sfx', body, take }), cost: dur * 40, group: 'sfx' });
    }
  }
  return jobs;
}
// generation order: breadth first (take 1 of the core voices, beds, sfx, the other voices; then takes 2, then 3)
function rank(j) {
  const core = j.kind === 'voice' && ['chef', 'waiter', 'cook'].includes(j.role);
  const tier = core ? 0 : j.kind === 'bed' ? 1 : j.kind === 'sfx' ? 2 : j.kind === 'music' ? 4 : 3;
  return (j.take - 1) * 10 + tier;
}
const rawPath = (j, alt = 0) => path.join(CACHE, 'raw', j.kind, j.key + (alt ? '_r' + alt : '') + '.mp3');

// ------------------------------------------------------------------ HTTP through curl (honours the proxy)
function curl(argv) {
  return new Promise((res) => execFile('curl', argv, { maxBuffer: 1 << 26 }, (err, stdout, stderr) => res({ err, out: String(stdout), errText: String(stderr) })));
}
async function subscription() {
  const r = await curl(['-sS', '--max-time', '30', '-H', 'xi-api-key: proxy-injected', API + '/user/subscription']);
  try { const d = JSON.parse(r.out); return Number.isFinite(d.character_count) ? { used: d.character_count, limit: d.character_limit } : null; } catch { return null; }
}
async function post(url, body, file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.part', bf = file + '.body.json';
  fs.writeFileSync(bf, JSON.stringify(body));
  for (let attempt = 0; attempt < 4; attempt++) {
    const r = await curl(['-sS', '--max-time', '180', '-o', tmp, '-w', '%{http_code}', '-X', 'POST', url, '-H', 'xi-api-key: proxy-injected', '-H', 'content-type: application/json', '--data-binary', '@' + bf]);
    const code = parseInt(r.out, 10);
    if (code === 200 && fs.existsSync(tmp) && D.probeDur(tmp) > 0) { fs.renameSync(tmp, file); fs.unlinkSync(bf); return { ok: true }; }
    let msg = ''; try { msg = fs.readFileSync(tmp, 'utf8').slice(0, 300); } catch {}
    try { fs.unlinkSync(tmp); } catch {}
    if (code === 429 || code >= 500 || !code) { await new Promise((ok) => setTimeout(ok, 2500 * (attempt + 1))); continue; }
    fs.unlinkSync(bf); return { ok: false, code, msg };
  }
  try { fs.unlinkSync(bf); } catch {}
  return { ok: false, code: 'retries', msg: 'gave up' };
}
const endpoint = (j) => j.kind === 'voice' ? `${API}/text-to-speech/${j.voiceId}?output_format=mp3_44100_96` : j.kind === 'music' ? `${API}/music?output_format=mp3_44100_192` : `${API}/sound-generation?output_format=mp3_44100_96`;

// ------------------------------------------------------------------ post-processing (cached)
function processClip(j, file) {
  const pf = path.join(CACHE, 'proc', path.basename(file, '.mp3') + '.v' + PROC_V + '.f32');
  if (fs.existsSync(pf)) { const b = fs.readFileSync(pf); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }
  let x = D.decode(file); D.highpass(x, j.kind === 'voice' ? 60 : 30);
  if (j.kind === 'bed') { x = D.loopify(x, 2); D.normalise(x, BED_LUFS, -3); }
  else if (j.kind === 'voice') {        // trim, set the loudness, trim what is now below -48 dBFS (breaths, room tail), limit
    x = D.trim(x, { rel: 40, floor: -55, pre: 0.012, post: 0.04 }); D.gain(x, D.undb(-16 - D.lufs(x)));
    x = D.trim(x, { rel: 200, floor: SIL.voice, pre: 0.012, post: 0.04 }); D.limit(x, D.undb(CEIL));
    for (let k = 0; k < 3; k++) { const e = -16 - D.lufs(x); if (e < 0.3) break; D.gain(x, D.undb(e)); D.limit(x, D.undb(CEIL)); }   // make up what the limiter took
    D.fades(x, 0.004, 0.025);
  } else {
    x = D.trim(x, { rel: 46, floor: -62, pre: 0.004, post: 0.03 }); D.gain(x, D.undb((SFX_LUFS[j.name] ?? -19) - D.lufs(x)));
    x = D.trim(x, { rel: 200, floor: SIL.sfx, pre: 0.004, post: 0.03 }); D.limit(x, D.undb(CEIL)); D.fades(x, 0.002, 0.03);
  }
  fs.mkdirSync(path.dirname(pf), { recursive: true }); fs.writeFileSync(pf + '.tmp', Buffer.from(x.buffer, x.byteOffset, x.byteLength)); fs.renameSync(pf + '.tmp', pf);
  return x;
}
// voices: is the take's length plausible for the words? (0.1 .. 0.6 s per syllable, plus room for a gasp / laugh)
function voiceSuspect(j, dur) { const n = syllables(j.text); return dur < Math.max(0.25, n * 0.1) || dur > n * 0.6 + 1.6; }
// takes rejected by listening-by-transcript (tools/audio/stt.mjs): raw file basenames, sticky
let REJ = null; const rejected = (f) => (REJ ||= new Set((() => { try { return JSON.parse(fs.readFileSync(path.join(CACHE, 'reject.json'), 'utf8')); } catch { return []; } })())).has(path.basename(f, '.mp3'));
function chooseFile(j) {
  const a = rawPath(j), b = rawPath(j, 1);
  if (!fs.existsSync(a)) return null;
  if (!fs.existsSync(b)) return j.kind === 'voice' && rejected(a) ? null : a;      // (a take the transcript rejected, with no alternative yet: left out)
  if (rejected(a) !== rejected(b)) return rejected(a) ? b : a;
  if (j.kind === 'sfx') return processClip(j, b).length > processClip(j, a).length ? b : a;
  if (j.kind !== 'voice') return a;
  const da = processClip(j, a).length / D.SR, db_ = processClip(j, b).length / D.SR, n = syllables(j.text), want = n * 0.28 + 0.3;
  return Math.abs(db_ - want) < Math.abs(da - want) ? b : a;
}

// ------------------------------------------------------------------ gen
const budgetFile = path.join(CACHE, 'budget.json');
function budget() { try { return JSON.parse(fs.readFileSync(budgetFile, 'utf8')); } catch { return null; } }
function logLine(s) { const l = new Date().toISOString().slice(11, 19) + ' ' + s; console.log(l); fs.appendFileSync(path.join(CACHE, 'gen.log'), l + '\n'); }
async function gen() {
  fs.mkdirSync(CACHE, { recursive: true });
  let B = budget(); const sub = await subscription();
  if (!sub) { logLine('cannot read the subscription: not generating'); return; }
  if (!B) B = { base: 845, cap: 15000 };                   // tally: our own conservative count (the API's counter lags)
  if (!Number.isFinite(B.tally)) B.tally = plan().filter((j) => fs.existsSync(rawPath(j))).reduce((a, j) => a + j.cost, 0);
  if (opt.newpass) B.base = sub.used;                   // a new pass: count from now (--newpass), with its own --cap=N
  if (opt.cap) B.cap = +opt.cap;
  B.tally = Math.max(0, sub.used - B.base);   // the API's counter is the truth between runs; within a run we add our own estimates (it lags)
  const saveB = () => fs.writeFileSync(budgetFile, JSON.stringify(B, null, 1)); saveB();
  const spent = () => Math.max(used - B.base, B.tally);
  const only = opt.only ? opt.only.split(',') : null, roles = opt.roles ? opt.roles.split(',') : null, maxTake = +(opt.maxtake || 3);
  let jobs = plan().filter((j) => (!only || only.includes(j.kind)) && (!roles || j.kind !== 'voice' || roles.includes(j.role)) && j.take <= maxTake && !fs.existsSync(rawPath(j)));
  jobs.sort((a, b) => rank(a) - rank(b)); if (opt.limit) jobs = jobs.slice(0, +opt.limit);
  let used = sub.used; logLine(`gen: ${jobs.length} jobs; credits used ${used} (this pass: API ${used - B.base}, own tally ${B.tally} / cap ${B.cap})`);
  const conc = +(opt.conc || 3); let idx = 0, since = 0, stop = false, pending = 0;
  const worker = async () => {
    while (!stop && idx < jobs.length) {
      const j = jobs[idx++];
      if (spent() + pending + j.cost > B.cap) { logLine(`cap reached: skipping ${j.kind} ${j.role || j.name} t${j.take}`); stop = true; break; }
      pending += j.cost;
      let r = await post(endpoint(j), j.body, rawPath(j));
      if (!r.ok && j.kind === 'bed' && j.body.loop) { const b2 = { ...j.body }; delete b2.loop; r = await post(endpoint(j), b2, rawPath(j)); }
      pending -= j.cost; if (r.ok) { B.tally += j.cost; saveB(); }
      if (!r.ok) { logLine(`FAIL ${j.kind} ${j.role || j.name} "${j.text || ''}" t${j.take}: ${r.code} ${r.msg}`); if (r.code === 401 || /quota|credits/i.test(r.msg)) stop = true; continue; }
      let note = '';
      if (j.kind === 'sfx') {
        const pk = D.db(D.peak(D.decode(rawPath(j)))), d = processClip(j, rawPath(j)).length / D.SR; note = d.toFixed(2) + 's';
        if ((pk < -30 || d < 0.12) && !fs.existsSync(rawPath(j, 1))) {
          const r2 = await post(endpoint(j), j.body, rawPath(j, 1)); if (r2.ok) { B.tally += j.cost; saveB(); note += ' (near silent: re-rolled)'; }
        }
      }
      if (j.kind === 'voice') {
        const d = processClip(j, rawPath(j)).length / D.SR; note = d.toFixed(2) + 's';
        if (voiceSuspect(j, d) && !fs.existsSync(rawPath(j, 1))) {
          const r2 = await post(endpoint(j), j.body, rawPath(j, 1));
          if (r2.ok) { B.tally += j.cost; saveB(); }
          if (r2.ok) note += ' re-rolled -> ' + (processClip(j, rawPath(j, 1)).length / D.SR).toFixed(2) + 's';
        }
      }
      logLine(`ok ${j.kind} ${j.role ? j.role + '.' + j.sit : j.name} t${j.take} ${j.text ? '"' + j.text + '"' : ''} ${note}`);
      if (++since >= 6) { since = 0; const s = await subscription(); if (s) used = s.used; }
    }
  };
  await Promise.all(Array.from({ length: conc }, worker));
  // one alternative take for every take the transcript check rejected
  for (const j of plan()) {
    if (stop || j.kind !== 'voice' || !fs.existsSync(rawPath(j)) || !rejected(rawPath(j)) || fs.existsSync(rawPath(j, 1))) continue;
    if (spent() + j.cost > B.cap) { logLine('cap reached: no alternative for ' + j.role + ' ' + j.text); break; }
    const r = await post(endpoint(j), j.body, rawPath(j, 1)); if (r.ok) { B.tally += j.cost; saveB(); }
    logLine(`${r.ok ? 'alt' : 'FAIL alt'} voice ${j.role}.${j.sit} t${j.take} "${j.text}" (transcript rejected the first take)`);
  }
  const s = await subscription(); if (s) used = s.used;
  logLine(`gen done: credits used ${used} (this pass: API ${used - B.base}, own tally ${B.tally} / cap ${B.cap})`);
}

// ------------------------------------------------------------------ pack: sprites + manifest
const GAP = 0.08;
const ONSETS = (() => { try { return JSON.parse(fs.readFileSync(path.join(CACHE, 'onsets.json'), 'utf8')); } catch { return {}; } })();   // from stt.mjs
// v: content hash (cache-busting query for the sprite URL); onset: first audible sample as ffmpeg decodes the file, so the
// game can measure its own decoder's offset (encoder delay kept or not) on the same file
function fileStamp(file) {
  const f = path.join(OUT, file), x = D.decode(f); let i = 0; while (i < x.length && Math.abs(x[i]) < 1e-3) i++;
  return { v: crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 10), onset: +(i / D.SR).toFixed(5) };
}
function pack() {
  fs.mkdirSync(OUT, { recursive: true });
  const jobs = plan(), groups = new Map();
  for (const j of jobs) { if (!groups.has(j.group)) groups.set(j.group, []); groups.get(j.group).push(j); }
  const man = { v: 1, sr: D.SR, gap: GAP, files: {}, beds: {}, music: {}, clips: [] };
  let missing = [];
  for (const [g, list] of groups) {
    const file = g + '.mp3';
    if (g.startsWith('music_')) {
      // a seamless stereo loop cut out of the piece (music.mjs), -18 LUFS, 160 kbps; the loop's samples are what the game loops
      const j = list[0], f = chooseFile(j); if (!f) { missing.push(g); continue; }
      const x = MU.decodeStereo(f), lp = MU.findLoop(x), y = MU.normaliseStereo(MU.cutLoop(x, lp), MUSIC_LUFS);
      MU.encodeStereo(y, path.join(OUT, file), 160);
      man.music[j.name] = { file, duration: +(y[0].length / D.SR).toFixed(4), samples: y[0].length, from: +(lp.start / D.SR).toFixed(3), loopScore: lp.score, seam: lp.seamCorr };
      man.files[file] = { bytes: fs.statSync(path.join(OUT, file)).size, kind: 'music', ...fileStamp(file) };
      console.log(`music ${j.name}: loop ${(lp.start / D.SR).toFixed(2)}-${(lp.end / D.SR).toFixed(2)} s of ${(x[0].length / D.SR).toFixed(1)} s (match ${lp.score}, seam correlation ${lp.seamCorr})`);
      continue;
    }
    if (g.startsWith('bed_')) {
      const j = list[0], f = chooseFile(j); if (!f) { missing.push(g); continue; }
      const x = processClip(j, f); D.encodeMp3(x, path.join(OUT, file), 64);
      man.beds[j.name] = { file, duration: +(x.length / D.SR).toFixed(4), samples: x.length };
      man.files[file] = { bytes: fs.statSync(path.join(OUT, file)).size, kind: 'bed', ...fileStamp(file) };
      continue;
    }
    const parts = [], gapN = Math.round(GAP * D.SR); let pos = gapN, clips = [];
    for (const j of list) {
      const f = chooseFile(j); if (!f) { missing.push(`${j.kind} ${j.role || j.name} t${j.take} ${j.text || ''}`); continue; }
      const x = processClip(j, f);
      const c = { file, offset: +(pos / D.SR).toFixed(4), duration: +(x.length / D.SR).toFixed(4), kind: j.kind, take: j.take };
      if (j.kind === 'voice') Object.assign(c, { role: j.role, situation: j.sit, text: j.text, voice: j.voice }); else c.name = j.name;
      c.src = path.basename(f, '.mp3');
      if (j.kind === 'voice' && ONSETS[c.src] > 0.4) c.w0 = ONSETS[c.src];      // the first word starts late (a gasp / laugh before it)
      clips.push(c); parts.push(x); pos += x.length + gapN;
    }
    if (!parts.length) continue;
    const all = new Float32Array(pos); let p = gapN; for (const x of parts) { all.set(x, p); p += x.length + gapN; }
    const kb = g === 'sfx' ? 72 : 64; D.encodeMp3(all, path.join(OUT, file), kb);
    for (let pass = 0; pass < 2; pass++) {          // mp3 can overshoot the limiter: measure the encoded file, fix, re-encode
      const y = D.decode(path.join(OUT, file)); let fixed = 0;
      for (const c of clips) { const a = Math.round(c.offset * D.SR), n = Math.round(c.duration * D.SR), pk = D.db(D.peak(y.subarray(a, a + n))); if (pk > -1.2) { D.gain(all.subarray(a, a + n), D.undb(-1.6 - pk)); fixed++; } }
      if (!fixed) break; D.encodeMp3(all, path.join(OUT, file), kb);
    }
    man.files[file] = { bytes: fs.statSync(path.join(OUT, file)).size, kind: g === 'sfx' ? 'sfx' : 'voices', duration: +(pos / D.SR).toFixed(3), ...fileStamp(file) };
    man.clips.push(...clips);
  }
  const tmp = path.join(OUT, 'manifest.json.tmp'); fs.writeFileSync(tmp, JSON.stringify(man)); fs.renameSync(tmp, path.join(OUT, 'manifest.json'));
  const total = Object.values(man.files).reduce((a, f) => a + f.bytes, 0);
  console.log(`packed ${man.clips.length} clips + ${Object.keys(man.beds).length} beds into ${Object.keys(man.files).length} files, ${(total / 1e6).toFixed(2)} MB`);
  if (missing.length) console.log(`missing ${missing.length}: ` + missing.slice(0, 30).join(' | ') + (missing.length > 30 ? ' ...' : ''));
  return man;
}

// ------------------------------------------------------------------ check: measure the packed sprites
function check() {
  const man = JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'), 'utf8'));
  const dec = {}; const get = (f) => (dec[f] ||= D.decode(path.join(OUT, f)));
  const bad = [], vl = []; let n = 0, tot = 0;
  for (const c of man.clips) {
    const x = get(c.file), a = Math.round(c.offset * D.SR), b = Math.min(x.length, a + Math.round(c.duration * D.SR)), s = x.subarray(a, b);
    const [s0, s1] = D.activeSpan(s, 200, (c.kind === 'voice' ? SIL.voice : SIL.sfx) - 2), lead = s0 / D.SR, trail = (s.length - s1) / D.SR;
    const pk = D.db(D.peak(s)), L = D.lufs(s), id = c.kind === 'voice' ? `${c.role} "${c.text}" t${c.take}` : `sfx ${c.name} t${c.take}`;
    n++; tot += c.duration;
    if (!(c.duration > 0.05)) bad.push(`${id}: duration ${c.duration}`);
    if (lead > 0.1 || trail > 0.1) bad.push(`${id}: silence lead ${lead.toFixed(2)} trail ${trail.toFixed(2)}`);
    if (pk > -1) bad.push(`${id}: peak ${pk.toFixed(2)} dBFS`);
    if (c.kind === 'voice') {
      vl.push(L); const syl = syllables(c.text), sps = c.duration / Math.max(1, syl);
      if (voiceSuspect({ text: c.text }, c.duration)) bad.push(`${id}: ${c.duration.toFixed(2)} s for ${syl} syllables (${sps.toFixed(2)} s/syl)`);
    }
  }
  const mean = vl.reduce((a, b) => a + b, 0) / (vl.length || 1), spread = vl.length ? [Math.min(...vl) - mean, Math.max(...vl) - mean] : [0, 0];
  for (const c of man.clips) if (c.kind === 'voice') { const x = get(c.file), a = Math.round(c.offset * D.SR); const L = D.lufs(x.subarray(a, a + Math.round(c.duration * D.SR))); if (Math.abs(L - mean) > 2) bad.push(`${c.role} "${c.text}" t${c.take}: ${L.toFixed(1)} LUFS (mean ${mean.toFixed(1)})`); }
  for (const [name, bd] of Object.entries(man.beds)) {
    const x = get(bd.file), N = Math.round(0.05 * D.SR);
    // ffmpeg's decoder already removes the encoder delay; anything left is padding the browser trims the same way
    const L = Math.min(x.length, bd.samples), head = x.subarray(0, N), tail = x.subarray(L - N, L);
    const rms = (v) => Math.sqrt(v.reduce((a, b) => a + b * b, 0) / v.length);
    let dmean = 0; for (let i = 1; i < L; i++) dmean += Math.abs(x[i] - x[i - 1]); dmean /= L;
    const jump = Math.abs(x[0] - x[L - 1]), rr = D.db(rms(tail) / rms(head));
    console.log(`bed ${name}: ${(L / D.SR).toFixed(2)} s, ${D.lufs(x.subarray(0, L)).toFixed(1)} LUFS, peak ${D.db(D.peak(x)).toFixed(1)} dBFS, seam jump ${(jump / dmean).toFixed(1)}x the mean step, last/first 50 ms RMS ${rr.toFixed(1)} dB`);
    if (jump > 8 * dmean || Math.abs(rr) > 6) bad.push(`bed ${name}: seam (jump ${(jump / dmean).toFixed(1)}x, rms ${rr.toFixed(1)} dB)`);
  }
  const total = Object.values(man.files).reduce((a, f) => a + f.bytes, 0);
  console.log(`clips ${n} (${tot.toFixed(1)} s), voices ${vl.length}: loudness mean ${mean.toFixed(1)} LUFS, spread ${spread[0].toFixed(1)} .. +${spread[1].toFixed(1)} LU; files ${Object.keys(man.files).length + 1}, ${(total / 1e6).toFixed(2)} MB`);
  console.log(bad.length ? `${bad.length} problems:\n  ` + bad.join('\n  ') : 'all clips pass');
}

if (cmd === 'plan') {
  const jobs = plan(), have = jobs.filter((j) => fs.existsSync(rawPath(j)));
  const by = {}; for (const j of jobs) { const k = j.kind === 'voice' ? 'voice.' + j.role : j.kind; by[k] ||= { n: 0, cost: 0, cached: 0 }; by[k].n++; by[k].cost += j.cost; if (fs.existsSync(rawPath(j))) by[k].cached++; }
  console.table(by); console.log(`total ${jobs.length} jobs, ${have.length} cached, est. cost of the rest ${jobs.filter((j) => !fs.existsSync(rawPath(j))).reduce((a, j) => a + j.cost, 0)} credits`);
  if (opt.show) for (const j of jobs.filter((j) => j.kind === 'voice')) console.log(j.role, j.take, j.body.text);
} else if (cmd === 'gen') { await gen(); pack(); }
else if (cmd === 'pack') pack();
else if (cmd === 'check') check();
else if (cmd === 'where') { const q = args.filter((a) => !a.startsWith('--'))[1] || ''; for (const j of plan()) if ((j.name || j.role + ' ' + j.text).includes(q)) console.log(j.kind, j.name || j.role, j.take, rawPath(j), j.text || ''); }
