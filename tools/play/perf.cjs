// node tools/play/perf.cjs <outDir> [seed] : tris / draw calls (and a frame) at fixed points of the run, autopilot, q=high
const { execFileSync } = require('node:child_process');
const out = process.argv[2] || '/tmp/perf', seed = process.argv[3] || '1';
const pts = [['k05', '1,5'], ['k15', '1,15'], ['k28', '1,28'], ['t30', '2,30'], ['t55', '2,55'], ['x20', '4,20'], ['x34', '4,34'], ['x48', '4,48']];
const args = ['tools/shot.cjs', out, ...pts.map(([n, s]) => `${n}=?shot=1&q=high&pr=1&sim=${s}&seed=${seed}`), '--w=412', '--h=915'];
const txt = execFileSync('node', args, { encoding: 'utf8', maxBuffer: 1 << 24 });
for (const l of txt.split('\n')) if (/^\w+: \d+ms/.test(l)) { const m = l.match(/^(\w+): .*"calls":(\d+),"tris":(\d+)/); if (m) console.log(`${m[1]} calls=${m[2]} tris=${m[3]}`); }
