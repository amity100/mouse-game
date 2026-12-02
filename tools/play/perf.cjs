// node tools/play/perf.cjs <outDir> [seed] : tris / draw calls (and a frame) at fixed points of the run, autopilot, q=high
const { execFileSync } = require('node:child_process');
const out = process.argv[2] || '/tmp/perf', seed = process.argv[3] || '1';
const pts = [['u20', '1,20'], ['u50', '1,50'], ['u80', '1,80'], ['k05', '2,5'], ['k15', '2,15'], ['k28', '2,28'], ['t30', '3,30'], ['t55', '3,55'], ['x20', '5,20'], ['x34', '5,34'], ['x48', '5,48']];      // (u: the tutorial, k: the kitchen, t: the table, x: the floor)
const args = ['tools/shot.cjs', out, ...pts.map(([n, s]) => `${n}=?shot=1&q=high&pr=1&sim=${s}&seed=${seed}`), '--w=412', '--h=915'];
const txt = execFileSync('node', args, { encoding: 'utf8', maxBuffer: 1 << 24 });
for (const l of txt.split('\n')) if (/^\w+: \d+ms/.test(l)) { const m = l.match(/^(\w+): .*"calls":(\d+),"tris":(\d+)/); if (m) console.log(`${m[1]} calls=${m[2]} tris=${m[3]}`); }
