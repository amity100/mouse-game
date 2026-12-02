// Listening by transcript: ElevenLabs speech-to-text (scribe_v1, word timestamps) on each packed voice sprite, aligned
// to the manifest -> for every take, did it say exactly the bank's words (and what else was heard: laughs, gasps ...)?
//   node tools/audio/stt.mjs            (transcripts cached in tools/audio/cache/stt/<sprite>.<hash>.json)
// Takes that do not say the line are written to tools/audio/cache/reject.json; `gen.mjs gen` then records one
// alternative for each and `pack` uses it.
//   node tools/audio/stt.mjs --lines='STAI ZITTO!|AAH!'   only those lines' takes, each heard on its own (no whole-sprite pass)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..'), A = path.join(ROOT, 'public/audio');
const man = JSON.parse(fs.readFileSync(path.join(A, 'manifest.json'), 'utf8'));
const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, ' ').trim();
const rows = [], rejects = [], onsets = {};
// t/d, p/b, c/g, f/v are what a transcriber confuses on a shouted or whispered word
const loose = (t) => t.replace(/\bshow\b/g, 'scio').replace(/d/g, 't').replace(/b/g, 'p').replace(/g/g, 'c').replace(/v/g, 'f');   // ("sciò" /ʃɔ/ is written as English "show")
function stt(file, cf) {
  if (!fs.existsSync(cf)) {
    fs.mkdirSync(path.dirname(cf), { recursive: true });
    execFileSync('curl', ['-sS', '--max-time', '300', '-o', cf + '.part', '-X', 'POST', 'https://api.elevenlabs.io/v1/speech-to-text', '-H', 'xi-api-key: proxy-injected', '-F', 'file=@' + file, '--form-string', 'model_id=scribe_v1', '--form-string', 'language_code=ita', '--form-string', 'timestamps_granularity=word', '--form-string', 'tag_audio_events=true']);
    const d = JSON.parse(fs.readFileSync(cf + '.part', 'utf8')); if (!Array.isArray(d.words)) throw new Error('stt failed for ' + file); fs.renameSync(cf + '.part', cf);
  }
  return JSON.parse(fs.readFileSync(cf, 'utf8')).words.filter((w) => w.type !== 'spacing');
}
function judge(c, ws) {
  const heard = norm(ws.filter((w) => w.type === 'word').map((w) => w.text).join(' ')), events = ws.filter((w) => w.type === 'audio_event').map((w) => w.text);
  // a scream / gasp before the words is the delivery we asked for ([screams], [gasps]): not a wrong word
  const want = norm(c.text), said = heard.split(' ').filter(Boolean); while (said.length && /^(a+h*|o+h+|e+h+|uh+)$/.test(said[0]) && !/^(a+h*|o+h+|e+h+)$/.test(want.split(' ')[0])) said.shift();
  const sw = said.join(' ').replace(/^a+h+\b/, 'ah'), ww = want.replace(/^a+h+\b/, 'ah');
  const laughOk = c.role === 'chef' && c.situation === 'bowl';
  return { heard, events, ok: loose(sw) === loose(ww) && (laughOk || !events.some((e) => /risat/.test(e))) };
}
const ONLY = (process.argv.find((a) => a.startsWith('--lines=')) || '').slice(8).split('|').filter(Boolean);
if (ONLY.length) {
  for (const c of man.clips.filter((c) => c.kind === 'voice' && ONLY.includes(c.text) && c.src)) {
    const raw = path.join(HERE, 'cache/raw/voice', c.src + '.mp3'); if (!fs.existsSync(raw)) continue;
    const j = judge(c, stt(raw, path.join(HERE, 'cache/stt/clip_' + c.src + '.json')));
    rows.push({ role: c.role, text: c.text, take: c.take, ...j }); if (!j.ok) rejects.push(c.src);
    console.log(`${j.ok ? 'ok  ' : 'BAD '} ${c.role} "${c.text}" t${c.take} (${c.voice}): heard "${j.heard}" ${j.events.join(' ')}`);
  }
}
for (const f of ONLY.length ? [] : Object.keys(man.files).filter((f) => f.startsWith('voices_'))) {
  const h = crypto.createHash('sha1').update(fs.readFileSync(path.join(A, f))).digest('hex').slice(0, 12);
  const cf = path.join(HERE, 'cache/stt', f.replace('.mp3', '') + '.' + h + '.json');
  const words = stt(path.join(A, f), cf);
  for (const c of man.clips.filter((c) => c.file === f)) {
    const mine = words.filter((w) => { const m = (w.start + w.end) / 2; return m >= c.offset - 0.04 && m <= c.offset + c.duration + 0.04; });
    let j = judge(c, mine);
    const w1 = mine.find((w) => w.type === 'word'); if (j.ok && w1 && c.src) onsets[c.src] = +Math.max(0, w1.start - c.offset).toFixed(3);   // where the first word starts
    // the sprite's word timestamps can slip across a short gap: a failing take is heard again on its own before it is rejected
    if (!j.ok && c.src) { const raw = path.join(HERE, 'cache/raw/voice', c.src + '.mp3'); if (fs.existsSync(raw)) { const j2 = judge(c, stt(raw, path.join(HERE, 'cache/stt/clip_' + c.src + '.json'))); j2.heard += ' (alone)'; j = j2; } }
    rows.push({ role: c.role, text: c.text, take: c.take, ...j });
    if (!j.ok) rejects.push(c.src);
  }
}
for (const r of rows.filter((r) => !r.ok || r.events.length)) console.log(`${r.ok ? 'ok  ' : 'BAD '} ${r.role} "${r.text}" t${r.take}: heard "${r.heard}" ${r.events.join(' ')}`);
console.log(`${rows.filter((r) => r.ok).length} / ${rows.length} takes say exactly their line`);
const rf = path.join(HERE, 'cache/reject.json'); let prev = []; try { prev = JSON.parse(fs.readFileSync(rf, 'utf8')); } catch {}
const all = [...new Set([...prev, ...rejects.filter(Boolean)])]; fs.writeFileSync(rf, JSON.stringify(all, null, 1));
console.log(`rejected takes (sticky): ${all.length}`);
const of = path.join(HERE, 'cache/onsets.json'); let po = {}; try { po = JSON.parse(fs.readFileSync(of, 'utf8')); } catch {}
fs.writeFileSync(of, JSON.stringify({ ...po, ...onsets }, null, 1));
const late = Object.values(onsets).filter((v) => v > 0.4).length; console.log(`first word later than 0.4 s into the take: ${late} takes (the game skips into them, see audio.js)`);
