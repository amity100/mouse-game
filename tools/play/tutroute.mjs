// node tools/play/tutroute.mjs > route.json : the PROPOSED tutorial route (round 1, not built) - the sneak loop off the crate in the
// north-west corner, round the open west floor and back into the north aisle where today's kitchen run starts (path PA, s 0) - sampled
// for tools/play/tutblockout.py, with today's kitchen run and its beats for reference
import { Path } from '../../src/game/path.js';
import { L } from '../../src/world/layout.js';
const AN = L.aisleN;
const T = new Path([{ x: -95, z: AN }, { x: -66, z: AN, r: 6 }, { x: -66, z: -30, r: 7 }, { x: -98, z: -30, r: 6 }, { x: -98, z: AN, r: 3 }, { x: -94.9, z: AN }]);
const out = { len: T.length, pts: [], pa: [] };
for (let s = 0; s <= T.length + 0.01; s += 0.5) { const f = T.at(s, {}); out.pts.push([s, +f.x.toFixed(2), +f.z.toFixed(2), +f.rx.toFixed(3), +f.rz.toFixed(3)]); }
const PA = new Path([{ x: -95, z: AN }, { x: -58, z: AN, r: 5 }, { x: -40, z: L.tableZ, r: 5 }, { x: -30, z: L.tableZ }]);
for (let s = 0; s <= PA.length; s += 0.5) { const f = PA.at(s, {}); out.pa.push([+f.x.toFixed(2), +f.z.toFixed(2)]); }
const m = (s) => { const f = PA.at(s, {}); return [+f.x.toFixed(1), +f.z.toFixed(1)]; };
out.paMarks = { broom: m(16.6), cart: m(33.8), crate: m(41), stool: m(47), table: m(52.5) };
console.log(JSON.stringify(out));
