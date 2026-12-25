// node tools/motion/fetch.mjs [--data=DIR] [ids ...] : brings recordings from the CMU library (BVH conversion by B. Hahne) into DIR/bvh.
// Without ids it brings every recording the clip library uses (tools/motion/clips). Files are plain data: they are only ever read as text.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { DATA } from './config.mjs';

const BASE = 'https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/';
export const fileOf = (id) => path.join(DATA, 'bvh', id + '.bvh');
const url = (id) => `${BASE}${id.split('_')[0].padStart(3, '0')}/${id}.bvh`;

const get = (id) => new Promise((ok) => {
  const f = fileOf(id), tmp = f + '.part';
  execFile('curl', ['-sfL', '--retry', '3', '-m', '180', '-o', tmp, url(id)], (e) => {
    if (e) { fs.rmSync(tmp, { force: true }); console.log('  missing: ' + id); return ok(false); }
    const head = fs.readFileSync(tmp, 'latin1').slice(0, 9); if (head !== 'HIERARCHY') { fs.rmSync(tmp); console.log('  not a BVH: ' + id); return ok(false); }
    fs.renameSync(tmp, f); ok(true);
  });
});
export async function fetchAll(ids, par = 6) {
  fs.mkdirSync(path.join(DATA, 'bvh'), { recursive: true });
  const todo = [...new Set(ids)].filter((id) => !fs.existsSync(fileOf(id))); let n = 0, bad = [];
  const work = async () => { while (todo.length) { const id = todo.shift(); if (await get(id)) n++; else bad.push(id); } };
  await Promise.all(Array.from({ length: par }, work)); return { fetched: n, bad };
}
if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  let ids = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  if (!ids.length) { const { CLIPS } = await import('./clips/index.mjs'); ids = CLIPS.flatMap((c) => c.sources || []); }
  console.log(await fetchAll(ids));
}
