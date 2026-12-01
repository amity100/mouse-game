// Demo reel for the owner: ONE mp3 (~55 s) that mixes the generated beds, voices and sfx the way the first part of the
// game plays them (kitchen at full service -> the rat -> UN TOPO!!! -> the chase -> the back room -> the dining room).
//   node tools/audio/demo.mjs [out.mp3]        (default shots/demo_reel.mp3; reads public/audio/*)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as D from './dsp.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), A = path.join(ROOT, 'public/audio');
const out = process.argv[2] || path.join(ROOT, 'shots/demo_reel.mp3');
const man = JSON.parse(fs.readFileSync(path.join(A, 'manifest.json'), 'utf8'));
const dec = {}; const file = (f) => (dec[f] ||= D.decode(path.join(A, f)));
const clipPcm = (c) => file(c.file).subarray(Math.round(c.offset * D.SR), Math.round((c.offset + c.duration) * D.SR));
const rot = {};
const voiceClip = (role, text) => { const t = man.clips.filter((c) => c.kind === 'voice' && c.role === role && c.text === text); if (!t.length) throw new Error('no clip ' + role + ' ' + text); const k = role + text; rot[k] = (rot[k] ?? -1) + 1; return t[rot[k] % t.length]; };
const sfxClip = (name) => { const t = man.clips.filter((c) => c.kind === 'sfx' && c.name === name); rot[name] = (rot[name] ?? -1) + 1; return t[rot[name] % t.length]; };

const LEN = 58, N = LEN * D.SR, L = new Float32Array(N), R = new Float32Array(N), duck = new Float32Array(N).fill(1);
const add = (x, t, g = 1, pan = 0) => { const a = Math.round(t * D.SR), gl = g * Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2, gr = g * Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2; for (let i = 0; i < x.length && a + i < N; i++) { L[a + i] += x[i] * gl; R[a + i] += x[i] * gr; } };
let vEnd = 0;
const V = (t, role, text, pan = 0, g = 0.9) => { const c = voiceClip(role, text), s = Math.max(t, vEnd + 0.12); let x = clipPcm(c);
  // as in the game: a take whose first word comes late starts 0.3 s before it
  if (c.w0 > 0.4) { x = Float32Array.from(x.subarray(Math.round((c.w0 - 0.3) * D.SR))); D.fades(x, 0.03, 0); }
  add(x, s, g, pan); vEnd = s + x.length / D.SR; const a = Math.round(s * D.SR), b = Math.min(N, a + x.length + Math.round(0.25 * D.SR)); for (let i = a; i < b; i++) duck[i] = 0.55; return s; };
const S = (t, name, g = 0.8, pan = 0) => add(clipPcm(sfxClip(name)), t, g, pan);

// the beds: [start, scene] with 1.5 s crossfades, each looping its file
const beds = [[0, 'intro'], [19.5, 'chase'], [39, 'silence'], [48, 'dining'], [53.5, 'finale']];
const bedTrack = new Float32Array(N);
beds.forEach(([t0, name], i) => {
  const x = file(man.beds[name].file).subarray(0, man.beds[name].samples), t1 = i + 1 < beds.length ? beds[i + 1][0] : LEN, X = Math.round(1.5 * D.SR);
  const a = Math.round(t0 * D.SR), b = Math.min(N, Math.round(t1 * D.SR) + X), off = Math.floor(Math.random() * x.length);
  for (let n = a; n < b; n++) { const fi = Math.min(1, (n - a) / X), fo = Math.min(1, (b - n) / X); bedTrack[n] += x[(n - a + off) % x.length] * Math.sin(fi * Math.PI / 2) * Math.sin(fo * Math.PI / 2); }
});

// ---- the first ~30 s of the game, then a taste of the later rooms
V(0.8, 'chef', 'DUE RISOTTI! SUBITO!', -0.2);
V(3.0, 'cook', 'SÌ, CHEF!', 0.4); S(3.6, 'chop', 0.6, 0.5);
V(4.6, 'woman', 'DUE RISOTTI PRONTI!', -0.5); S(5.6, 'bell', 0.7, -0.4);
V(6.4, 'waiter', 'TAVOLO SETTE, DUE CARBONARE E UN TIRAMISÙ!', 0.3);
V(9.4, 'chef', 'TAVOLO SETTE! FORZA!', -0.2); S(10.4, 'sizzle', 0.7, -0.6);
S(11.2, 'land', 0.6); S(12.1, 'cheese'); S(13.0, 'stomp', 0.9, -0.2);
S(13.7, 'sting', 0.9); S(13.75, 'squeak');
vEnd = 0; V(14.1, 'chef', 'UN TOPO!!!', -0.1, 1);
S(15.6, 'jump'); S(15.65, 'whoosh', 0.8, 0.3); V(16.0, 'woman', 'AAAH! UN TOPO!', 0.6, 0.8);
S(16.9, 'throw', 0.8, -0.3); S(17.1, 'whoosh', 0.8, 0.2); S(17.7, 'crash', 0.9, 0.2); S(17.75, 'thunk', 0.8, -0.1);
V(18.4, 'cook', 'MAMMA MIA!', 0.5); S(19.0, 'land'); S(19.3, 'scurry', 0.8);
V(19.9, 'chef', 'FERMATI!', -0.3); V(21.0, 'chef', 'LADRO!', -0.3);
S(22.0, 'cartRoll', 0.8, 0.4); V(22.2, 'waiter', 'PERMESSO, PERMESSO!', 0.5); S(24.0, 'cartPass', 0.9, -0.2);
V(24.8, 'waiter', 'CALDO CALDO, SCOTTA!', -0.4); S(26.2, 'clang', 0.9, 0.3);
V(26.6, 'chef', 'IL MIO FORMAGGIO!', -0.2); S(28.2, 'crash', 0.9, 0.4); S(28.25, 'plates', 0.8, 0.4);
V(28.8, 'waiter', 'MADONNA SANTA!', 0.5); S(30.2, 'jump'); S(30.7, 'land');
V(31.0, 'cook', 'OCCHIO ALLA SCHIENA!', -0.5); V(32.5, 'chef', 'TI PRENDO!', -0.2);
S(33.8, 'splat', 0.8, 0.3); S(34.1, 'skid'); V(34.4, 'waiter', 'NON NEL MIO CARRELLO!', 0.4);
S(35.9, 'pan', 0.9, -0.3); S(36.3, 'cratecreak', 0.8, 0.4); V(36.4, 'cook', 'NO NO NO NO!', 0.4); S(37.6, 'crash', 0.9, 0.4);
V(38.0, 'chef', 'TORNA QUI!', -0.3); S(38.9, 'doors', 0.8);
V(39.8, 'handA', 'MA COSA HAI FATTO?!', -0.3); V(41.2, 'handB', 'SCUSA! SCUSA, CHEF!', 0.3);
V(42.8, 'handA', 'È TUTTO BRUCIATO!', -0.3); V(44.4, 'handA', '...TOPO.', -0.3, 0.8);
V(45.4, 'handB', 'TOPOLINO!', 0.3); V(46.2, 'handA', 'PRENDILO!!!', -0.3); S(47.0, 'whoosh'); S(47.4, 'thunk', 0.9);
S(48.1, 'door', 0.8); S(48.6, 'murmur', 0.8); V(48.9, 'waiter', 'ODDIO, UN TOPO!', 0.4); S(49.8, 'glass', 0.8, -0.4); S(50.2, 'gasp', 0.8);
V(50.8, 'waiter', 'UNA MARGHERITA SENZA FRETTA... SUBITO!', -0.3); S(53.4, 'doors', 0.8);
S(54.2, 'win', 0.9); S(55.4, 'cork', 0.7, 0.4);

// beds under the voices (ducked, smoothed), then a gentle master: loudness ~-16 LUFS, peaks under -1 dBFS
let d = 1; const k = 1 - Math.exp(-1 / (0.06 * D.SR));
for (let n = 0; n < N; n++) { d += (duck[n] - d) * k; const b = bedTrack[n] * 1.15 * d; L[n] += b; R[n] += b; }
const fadeN = Math.round(1.5 * D.SR); for (let n = N - fadeN; n < N; n++) { const f = (N - n) / fadeN; L[n] *= f; R[n] *= f; }
const mono = new Float32Array(N); for (let n = 0; n < N; n++) mono[n] = 0.5 * (L[n] + R[n]);
const g = D.undb(-19 - D.lufs(mono)); D.gain(L, g); D.gain(R, g);      // (-19 on the mono sum ~ -16 LUFS for the stereo file)
const ceil = D.undb(-3), env = new Float32Array(N); for (let n = 0; n < N; n++) env[n] = Math.max(Math.abs(L[n]), Math.abs(R[n]));
const lim = D.limit(Float32Array.from(env), ceil);                        // gain curve from the louder channel
for (let n = 0; n < N; n++) { const r = env[n] > 1e-9 ? lim[n] / env[n] : 1; L[n] *= r; R[n] *= r; }
const il = new Float32Array(N * 2); for (let n = 0; n < N; n++) { il[2 * n] = L[n]; il[2 * n + 1] = R[n]; }
fs.mkdirSync(path.dirname(out), { recursive: true });
const tmp = out + '.f32'; fs.writeFileSync(tmp, Buffer.from(il.buffer));
const { spawnSync } = await import('node:child_process');
const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(D.SR), '-ac', '2', '-i', tmp, '-c:a', 'libmp3lame', '-b:a', '128k', out]); fs.unlinkSync(tmp);
if (r.status !== 0) throw new Error(String(r.stderr));
console.log(`demo reel: ${out} (${LEN} s, ${(fs.statSync(out).size / 1e6).toFixed(2)} MB)`);
