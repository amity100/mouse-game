// A route = straight legs joined by rounded corners, sampled evenly so "distance along the path" is trivial to use.
import { L } from '../world/layout.js';
import { clamp, lerp } from '../engine/util.js';

const STEP = 0.2;

export class Path {
  // pts: [{x, z, r?}]  (r = corner radius at that point)
  constructor(pts, yFn = null) {
    const xs = [], zs = [];
    const push = (x, z) => { xs.push(x); zs.push(z); };
    const raw = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (i === 0 || i === pts.length - 1 || !p.r) { raw.push({ x: p.x, z: p.z }); continue; }
      const a = pts[i - 1], b = pts[i + 1];
      let d1x = p.x - a.x, d1z = p.z - a.z, d2x = b.x - p.x, d2z = b.z - p.z;
      const l1 = Math.hypot(d1x, d1z), l2 = Math.hypot(d2x, d2z);
      d1x /= l1; d1z /= l1; d2x /= l2; d2z /= l2;
      const dot = clamp(d1x * d2x + d1z * d2z, -1, 1), ang = Math.acos(dot);
      if (ang < 1e-3) { raw.push({ x: p.x, z: p.z }); continue; }
      const t = Math.min(p.r * Math.tan(ang / 2), l1 * 0.49, l2 * 0.49), r = t / Math.tan(ang / 2);
      const sx = p.x - d1x * t, sz = p.z - d1z * t;
      const cross = d1x * d2z - d1z * d2x, sgn = cross > 0 ? 1 : -1;
      const cx = sx + (-d1z) * r * sgn, cz = sz + d1x * r * sgn;
      const a0 = Math.atan2(sz - cz, sx - cx), n = Math.max(4, Math.ceil((ang * r) / 0.5));
      for (let k = 0; k <= n; k++) { const aa = a0 + sgn * ang * (k / n); raw.push({ x: cx + Math.cos(aa) * r, z: cz + Math.sin(aa) * r }); }
    }
    // resample at constant spacing
    let acc = 0; push(raw[0].x, raw[0].z);
    for (let i = 1; i < raw.length; i++) {
      let ax = raw[i - 1].x, az = raw[i - 1].z; const bx = raw[i].x, bz = raw[i].z;
      let seg = Math.hypot(bx - ax, bz - az);
      while (acc + seg >= STEP) {
        const k = (STEP - acc) / seg; ax += (bx - ax) * k; az += (bz - az) * k; push(ax, az);
        seg = Math.hypot(bx - ax, bz - az); acc = 0;
      }
      acc += seg;
    }
    this.xs = xs; this.zs = zs; this.n = xs.length; this.length = (this.n - 1) * STEP;
    this.yFn = yFn;
  }
  /** fills o: {x,y,z, fx,fz (forward), rx,rz (right), heading} */
  at(s, o = {}) {
    const f = clamp(s, 0, this.length - 1e-4) / STEP, i = Math.floor(f), k = f - i;
    const i1 = Math.min(this.n - 1, i + 1);
    o.x = lerp(this.xs[i], this.xs[i1], k); o.z = lerp(this.zs[i], this.zs[i1], k);
    const a = Math.max(0, i - 2), b = Math.min(this.n - 1, i + 3);
    let fx = this.xs[b] - this.xs[a], fz = this.zs[b] - this.zs[a]; const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l;
    o.fx = fx; o.fz = fz; o.rx = -fz; o.rz = fx; o.heading = Math.atan2(fx, fz);
    o.y = this.yFn ? this.yFn(s) : 0; o.s = s;
    return o;
  }
  /** nearest path distance to a world point (coarse; used at build time) */
  nearest(x, z) { let best = 0, bd = 1e9; for (let i = 0; i < this.n; i++) { const d = (this.xs[i] - x) ** 2 + (this.zs[i] - z) ** 2; if (d < bd) { bd = d; best = i; } } return best * STEP; }
}

// The lap starts and finishes on the waiter's line so the same shot can
// follow either the bowl or the chase through the bakery.
export function trafficPath() {
  return new Path([{ x: 71, z: -44 }, { x: 64.5, z: -31, r: 8 }, { x: 64, z: 13 }]);
}

export function kitchenLap(start, bakery = true) {
  const b = L.bakery, slope = start.fx / start.fz;
  const south = L.aisleS + 0.5, north = bakery ? b.aisle : -61.5;
  const exitX = bakery ? b.exit : start.x + slope * (north - start.z);
  const corner = { x: start.x + slope * (south - start.z), z: south };
  // Stay straight through both doors. Realign with the waiter before
  // reaching him so the camera can look down the original aisle.
  const lead = 30;
  const path = new Path([
    start, { ...corner, r: 8 }, { x: b.entry, z: south, r: 18.5 },
    { x: b.entry, z: north, r: 19 }, { x: exitX, z: north, r: bakery ? 15 : 11 },
    ...(bakery ? [{ x: b.exit, z: -65, r: 10 }, { x: start.x - slope * 4, z: start.z - 4, r: 7 }] : []),
    { x: start.x + start.fx * lead, z: start.z + start.fz * lead },
  ]);
  const tail = path.at(path.length);
  const end = path.length - Math.hypot(tail.x - start.x, tail.z - start.z);
  return { path, end, south, north, corner, exitX };
}

// A height profile made of platforms joined by hops: [{s0, s1, y}] in order.
export function hopProfile(plats, apex = 1.5) {
  const hops = [];
  for (let i = 0; i < plats.length - 1; i++) hops.push({ a: plats[i].s1, b: plats[i + 1].s0, ya: plats[i].y, yb: plats[i + 1].y });
  const yFn = (s) => {
    for (const p of plats) if (s >= p.s0 && s <= p.s1) return p.y;
    for (const h of hops) if (s > h.a && s < h.b) {
      const u = (s - h.a) / (h.b - h.a), top = Math.max(h.ya, h.yb) + apex;
      // parabola through (0,ya) (1,yb) peaking at `top`
      const A = h.ya, B = h.yb, d1 = Math.sqrt(top - A), d2 = Math.sqrt(top - B), up = d1 / (d1 + d2);
      return top - (top - (u < up ? A : B)) * Math.pow(u < up ? (up - u) / up : (u - up) / (1 - up), 2);
    }
    return plats[plats.length - 1].y;
  };
  yFn.hops = hops;
  // airborne info for the animation: returns {u, vy} when s is inside a hop, else null
  yFn.air = (s) => {
    for (const h of hops) if (s > h.a && s < h.b) {
      const u = (s - h.a) / (h.b - h.a), top = Math.max(h.ya, h.yb) + apex;
      const d1 = Math.sqrt(top - h.ya), d2 = Math.sqrt(top - h.yb), up = d1 / (d1 + d2);
      return { u, vy: u < up ? 1 - u / up : -(u - up) / (1 - up) };
    }
    return null;
  };
  return yFn;
}

// ---------------------------------------------------------------- the three runs of level 1
export function buildRoutes() {
  const T = L.A.top;
  // 1) floor of the north aisle -> hop up a crate and a stool -> along the prep table towards the chef
  const p1 = [{ x: -97, z: L.aisleN }, { x: -69, z: L.aisleN, r: 9 }, { x: -53, z: L.tableZ, r: 9 }, { x: 53.5, z: L.tableZ }];
  const P1 = new Path(p1);
  // hop platforms are placed along the diagonal
  const sA = P1.nearest(-69, L.aisleN), sB = P1.nearest(-53, L.tableZ);
  const d = sB - sA;
  const plats = [
    { s0: 0, s1: sA + d * 0.02, y: 0 },
    { s0: sA + d * 0.26, s1: sA + d * 0.36, y: 4.4 },      // crate
    { s0: sA + d * 0.6, s1: sA + d * 0.68, y: 8.5 },       // stool
    { s0: sA + d * 0.95, s1: P1.length + 10, y: T },       // table
  ];
  P1.yFn = hopProfile(plats, 1.7);
  P1.plats = plats; P1.lockFrom = plats[0].s1 - 4; P1.lockTo = plats[3].s0 + 2.5;
  // 2) floor: west along the south aisle, U-turn round the pasta counter, east along it, then through the door
  const P2 = new Path([{ x: 50, z: L.aisleS }, { x: -73, z: L.aisleS, r: 12 }, { x: -73, z: L.aisleP, r: 12 }, { x: L.corrX, z: L.aisleP, r: 10 }, { x: L.corrX, z: 38 }]);
  // 3) the back corridor
  const P3 = new Path([{ x: L.corrX, z: 38 }, { x: L.corrX, z: 133 }]);
  return { P1, P2, P3 };
}
