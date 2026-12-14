// Package only the opening chase. The files in public/ and the original docs/ build stay intact.
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'preview';
const path = (name) => join(dir, name);
const read = (name) => readFileSync(path(name), 'utf8');
const html = read('TOPO-Codex.html');
const manifest = JSON.parse(read('audio/manifest.json'));
const used = new Set([
  'sfx.mp3',
  'voices_chef.mp3',
  'voices_crew.mp3',
  manifest.music.chase.file,
  ...['intro', 'chase', 'chase2'].map((key) => manifest.beds[key].file),
]);
for (const file of Object.keys(manifest.files)) if (!used.has(file)) delete manifest.files[file];
for (const [scene, bed] of Object.entries(manifest.beds)) if (!used.has(bed.file)) delete manifest.beds[scene];
manifest.clips = manifest.clips.filter((clip) => used.has(clip.file));
writeFileSync(path('audio/manifest.json'), JSON.stringify(manifest));
copyFileSync(path('TOPO-Codex.html'), path('index.html'));

const data = {};
for (const file of ['models.pack', 'audio/manifest.json', ...[...used].map((f) => 'audio/' + f)]) {
  data[file] = readFileSync(path(file)).toString('base64');
}
// Use a module-local asset loader. No changes to the audio engine or browser-wide fetch.
// Decoding on demand keeps the model and audio buffers from being built all at once.
const loader = `
window.__modelsUrl='models.pack';
const topoAssets=${JSON.stringify(data)};
async function fetch(url, options) {
  const key=String(url).split('?')[0];
  if(!Object.hasOwnProperty.call(topoAssets, key))return window.fetch(url,options);
  const src=atob(topoAssets[key]);
  const bytes=new Uint8Array(src.length);
  for(let i=0;i<bytes.length;i++)bytes[i]=src.charCodeAt(i);
  return new Response(bytes);
}
`;
const script = /<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/;
const style = /<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/;
if (!script.test(html) || !style.test(html)) throw Error('Unexpected Vite output');
const packed = html
  .replace(style, (_, file) => '<style>' + read(file) + '</style>')
  .replace(
    script,
    (_, file) => '<script type="module">' + loader + read(file).replace(/<\/script/gi, '<\\/script') + '\n</script>',
  );
writeFileSync(path('TOPO-Codex-Offline.html'), packed);
console.log('Standalone HTML', (Buffer.byteLength(packed) / 1e6).toFixed(2), 'MB');
