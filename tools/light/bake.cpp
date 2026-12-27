// The light oven: real light for the painted sets, computed once here and only shown by the phone.
//   bake <scene.txt>
// Reads the triangles of a set (tools/light/dump.cjs), its lamps, its windows and its sun, and follows the light through it:
// shadow rays to every lamp (soft), the sun through the windows, the sky through the windows, and what every surface throws back
// (a few bounces, colour and all). Writes: light per vertex, a light map for the floor, and a grid of light probes for whoever moves in there.
// Build: g++ -O3 -march=native -ffast-math -pthread -o bake bake.cpp
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <cmath>
#include <cstring>
#include <vector>
#include <string>
#include <algorithm>
#include <thread>
#include <atomic>
#include <functional>
#include <chrono>
using std::vector; using std::string;
struct V { float x, y, z; };
static inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static inline V operator*(V a, float k) { return {a.x * k, a.y * k, a.z * k}; }
static inline V operator*(V a, V b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
static inline V &operator+=(V &a, V b) { a.x += b.x; a.y += b.y; a.z += b.z; return a; }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static inline float len(V a) { return sqrtf(dot(a, a)); }
static inline V norm(V a) { float l = len(a); return l > 1e-20f ? a * (1 / l) : V{0, 1, 0}; }
static inline float lum(V c) { return c.x * 0.2126f + c.y * 0.7152f + c.z * 0.0722f; }

struct Tri { V a, e1, e2, n; V alb, emi; uint32_t fl; };          // fl: 1 glows (never blocks light), 2 two-sided, 4 leaves (let some light through)
struct Node { V lo; int32_t left; V hi; int32_t count; };          // count > 0: leaf (left = first), else children left, left + 1
struct Light { V p, c; float r; V d; float cone; int key; };       // c = radiant intensity; r: its size; d + cone: a spot (cone = cos, -2 = all round)
/** how much of a hanging lamp's light goes that way (q: cosine): a narrow one makes a pool with a soft edge, bright in its middle */
static inline float spot(float cone, float q) { float x = (q - cone) / (1 - cone); if (cone < 0.85f) return fminf(1, fmaxf(0, x * 2.2f)); x = fminf(1, fmaxf(0, x * 1.4f)); return x * x * (3 - 2 * x); }
struct Portal { V lo, hi, c, c2; };                                // an opening: what comes in through it (c at its foot, c2 at its head)

static vector<Tri> T; static vector<uint32_t> ID; static vector<Node> N; static vector<Light> LG; static vector<Portal> PT;
static V SUND{0, 1, 0}, SUNC{0, 0, 0}, VOIDC{0, 0, 0}; static float SUNA = 0.02f, LEAF = 0.35f, BOUNCE = 1, KEYREF = 1; static int KEYMODE = 0, SUNPORTAL = 1;
static int NT = 4;

static void build(int ni, int first, int count, vector<V> &cen, vector<V> &lo, vector<V> &hi) {
  V l{1e30f, 1e30f, 1e30f}, h{-1e30f, -1e30f, -1e30f}, cl = l, ch = h;
  for (int i = first; i < first + count; i++) { uint32_t k = ID[i]; l = {fminf(l.x, lo[k].x), fminf(l.y, lo[k].y), fminf(l.z, lo[k].z)}; h = {fmaxf(h.x, hi[k].x), fmaxf(h.y, hi[k].y), fmaxf(h.z, hi[k].z)};
    cl = {fminf(cl.x, cen[k].x), fminf(cl.y, cen[k].y), fminf(cl.z, cen[k].z)}; ch = {fmaxf(ch.x, cen[k].x), fmaxf(ch.y, cen[k].y), fmaxf(ch.z, cen[k].z)}; }
  N[ni].lo = l; N[ni].hi = h; N[ni].left = first; N[ni].count = count; if (count <= 3) return;
  const int B = 16; float best = 1e30f; int ba = -1, bb = 0; V ext = ch - cl; float full = 0;
  { V d = h - l; full = d.x * d.y + d.y * d.z + d.z * d.x; }
  for (int ax = 0; ax < 3; ax++) {
    float mn = (&cl.x)[ax], ex = (&ext.x)[ax]; if (ex < 1e-6f) continue; float k = B * 0.9999f / ex;
    struct Bin { V lo{1e30f, 1e30f, 1e30f}, hi{-1e30f, -1e30f, -1e30f}; int n = 0; } bin[B];
    for (int i = first; i < first + count; i++) { uint32_t t = ID[i]; int b = (int)(((&cen[t].x)[ax] - mn) * k); Bin &q = bin[b]; q.n++; q.lo = {fminf(q.lo.x, lo[t].x), fminf(q.lo.y, lo[t].y), fminf(q.lo.z, lo[t].z)}; q.hi = {fmaxf(q.hi.x, hi[t].x), fmaxf(q.hi.y, hi[t].y), fmaxf(q.hi.z, hi[t].z)}; }
    float ra[B]; int rn[B]; V a{1e30f, 1e30f, 1e30f}, b{-1e30f, -1e30f, -1e30f}; int n = 0;
    for (int i = B - 1; i > 0; i--) { a = {fminf(a.x, bin[i].lo.x), fminf(a.y, bin[i].lo.y), fminf(a.z, bin[i].lo.z)}; b = {fmaxf(b.x, bin[i].hi.x), fmaxf(b.y, bin[i].hi.y), fmaxf(b.z, bin[i].hi.z)}; n += bin[i].n; V d = b - a; ra[i] = n ? d.x * d.y + d.y * d.z + d.z * d.x : 0; rn[i] = n; }
    a = {1e30f, 1e30f, 1e30f}; b = {-1e30f, -1e30f, -1e30f}; n = 0;
    for (int i = 0; i < B - 1; i++) { a = {fminf(a.x, bin[i].lo.x), fminf(a.y, bin[i].lo.y), fminf(a.z, bin[i].lo.z)}; b = {fmaxf(b.x, bin[i].hi.x), fmaxf(b.y, bin[i].hi.y), fmaxf(b.z, bin[i].hi.z)}; n += bin[i].n; if (!n || !rn[i + 1]) continue; V d = b - a; float cost = (d.x * d.y + d.y * d.z + d.z * d.x) * n + ra[i + 1] * rn[i + 1]; if (cost < best) { best = cost; ba = ax; bb = i + 1; } }
  }
  if (ba < 0 || best >= full * count * 1.02f + full * 0.5f) { if (count <= 8 || ba < 0) return; }
  float mn = (&cl.x)[ba], k = B * 0.9999f / (&ext.x)[ba];
  auto it = std::partition(ID.begin() + first, ID.begin() + first + count, [&](uint32_t t) { return (int)(((&cen[t].x)[ba] - mn) * k) < bb; });
  int nl = (int)(it - ID.begin()) - first; if (nl == 0 || nl == count) return;
  int c = (int)N.size(); N.push_back({}); N.push_back({}); N[ni].left = c; N[ni].count = 0;
  build(c, first, nl, cen, lo, hi); build(c + 1, first + nl, count - nl, cen, lo, hi);
}
static vector<Tri> S;          // the triangles in leaf order
static void buildAll() {
  int n = (int)T.size(); vector<V> cen(n), lo(n), hi(n); ID.resize(n);
  for (int i = 0; i < n; i++) { V a = T[i].a, b = a + T[i].e1, c = a + T[i].e2; ID[i] = i; lo[i] = {fminf(a.x, fminf(b.x, c.x)), fminf(a.y, fminf(b.y, c.y)), fminf(a.z, fminf(b.z, c.z))}; hi[i] = {fmaxf(a.x, fmaxf(b.x, c.x)), fmaxf(a.y, fmaxf(b.y, c.y)), fmaxf(a.z, fmaxf(b.z, c.z))}; cen[i] = (lo[i] + hi[i]) * 0.5f; }
  N.reserve(n * 2 + 8); N.push_back({}); build(0, 0, n, cen, lo, hi); S.resize(n); for (int i = 0; i < n; i++) S[i] = T[ID[i]];
}
struct Hit { float t; int i; };
static inline bool box(const Node &q, V o, V id, float tm, float &tn) {
  float ax = (q.lo.x - o.x) * id.x, bx = (q.hi.x - o.x) * id.x, ay = (q.lo.y - o.y) * id.y, by = (q.hi.y - o.y) * id.y, az = (q.lo.z - o.z) * id.z, bz = (q.hi.z - o.z) * id.z;
  float n = fmaxf(fmaxf(fminf(ax, bx), fminf(ay, by)), fmaxf(fminf(az, bz), 0.f)), f = fminf(fminf(fmaxf(ax, bx), fmaxf(ay, by)), fminf(fmaxf(az, bz), tm));
  tn = n; return n <= f;
}
static inline V inv(V d) { auto s = [](float v) { return 1.f / (fabsf(v) < 1e-9f ? (v < 0 ? -1e-9f : 1e-9f) : v); }; return {s(d.x), s(d.y), s(d.z)}; }
static Hit trace(V o, V d, float tm) {
  Hit h{tm, -1}; V id = inv(d); int st[64], sp = 0; float tn; if (!box(N[0], o, id, tm, tn)) return h; int ni = 0;
  for (;;) {
    const Node &q = N[ni];
    if (q.count) {
      for (int i = q.left; i < q.left + q.count; i++) { const Tri &t = S[i]; V p = cross(d, t.e2); float det = dot(t.e1, p); if (fabsf(det) < 1e-12f) continue; float iv = 1 / det; V s = o - t.a; float u = dot(s, p) * iv; if (u < 0 || u > 1) continue; V r = cross(s, t.e1); float v = dot(d, r) * iv; if (v < 0 || u + v > 1) continue; float tt = dot(t.e2, r) * iv; if (tt > 1e-3f && tt < h.t) { h.t = tt; h.i = i; } }
    } else {
      float a, b; bool ha = box(N[q.left], o, id, h.t, a), hb = box(N[q.left + 1], o, id, h.t, b);
      if (ha && hb) { if (a <= b) { st[sp++] = q.left + 1; ni = q.left; } else { st[sp++] = q.left; ni = q.left + 1; } continue; }
      if (ha) { ni = q.left; continue; } if (hb) { ni = q.left + 1; continue; }
    }
    if (!sp) return h; ni = st[--sp];
  }
}
/** how much light gets through from o along d within tm: 1 free, 0 blocked; leaves dim it, glowing things let it pass */
static float clear(V o, V d, float tm) {
  V id = inv(d); int st[64], sp = 0, ni = 0; float tn, k = 1; if (!box(N[0], o, id, tm, tn)) return 1;
  for (;;) {
    const Node &q = N[ni];
    if (q.count) {
      for (int i = q.left; i < q.left + q.count; i++) { const Tri &t = S[i]; if (t.fl & 1) continue; V p = cross(d, t.e2); float det = dot(t.e1, p); if (fabsf(det) < 1e-12f) continue; float iv = 1 / det; V s = o - t.a; float u = dot(s, p) * iv; if (u < 0 || u > 1) continue; V r = cross(s, t.e1); float v = dot(d, r) * iv; if (v < 0 || u + v > 1) continue; float tt = dot(t.e2, r) * iv; if (tt > 2e-2f && tt < tm) { if (t.fl & 4) { k *= LEAF; if (k < 0.02f) return 0; } else return 0; } }
    } else {
      float a, b; bool ha = box(N[q.left], o, id, tm, a), hb = box(N[q.left + 1], o, id, tm, b);
      if (ha && hb) { st[sp++] = q.left + 1; ni = q.left; continue; } if (ha) { ni = q.left; continue; } if (hb) { ni = q.left + 1; continue; }
    }
    if (!sp) return k; ni = st[--sp];
  }
}
struct Rng { uint64_t s; Rng(uint64_t k) { s = k * 0x9E3779B97F4A7C15ull + 0x1234567ull; for (int i = 0; i < 3; i++) u(); } float u() { s ^= s << 13; s ^= s >> 7; s ^= s << 17; return (float)((s >> 40) * (1.0 / 16777216.0)); } };
static inline float rad2(uint32_t b) { b = (b << 16) | (b >> 16); b = ((b & 0x55555555u) << 1) | ((b & 0xAAAAAAAAu) >> 1); b = ((b & 0x33333333u) << 2) | ((b & 0xCCCCCCCCu) >> 2); b = ((b & 0x0F0F0F0Fu) << 4) | ((b & 0xF0F0F0F0u) >> 4); b = ((b & 0x00FF00FFu) << 8) | ((b & 0xFF00FF00u) >> 8); return b * 2.3283064365386963e-10f; }
static inline void frame(V n, V &t, V &b) { t = fabsf(n.y) < 0.9f ? norm(cross({0, 1, 0}, n)) : norm(cross({1, 0, 0}, n)); b = cross(n, t); }

/** what a ray that leaves the set sees: only through a window is there any sky */
static V sky(V o, V d) {
  V id = inv(d);
  for (const Portal &p : PT) { Node q; q.lo = p.lo; q.hi = p.hi; float tn; if (box(q, o, id, 1e9f, tn)) { float y = o.y + d.y * tn, k = fminf(1, fmaxf(0, (y - p.lo.y) / fmaxf(1e-3f, p.hi.y - p.lo.y))); k = fminf(1, fmaxf(0, 0.5f * k + 0.9f * fmaxf(0.f, d.y))); return p.c * (1 - k) + p.c2 * k; } }
  return VOIDC;
}
static bool sunIn(V o, V d) { if (!SUNPORTAL) return true; V id = inv(d); for (const Portal &p : PT) { Node q; q.lo = p.lo; q.hi = p.hi; float tn; if (box(q, o, id, 1e9f, tn)) return true; } return false; }
static V FILLC{0, 0, 0}; static float FILLD = 0;      // a soft cool light that is everywhere in the open air of a room and dies out in its corners
static vector<V> E;          // light arriving on every triangle (both sides share it when it is two-sided)

struct Res { V tot; float key; };
/** direct light at a point. key: the part that comes from the key light (the sun, or the strongest lamp) */
static V direct(V p, V n, int ns, Rng &r, V &keyE) {
  V acc{0, 0, 0}; keyE = {0, 0, 0}; float bestK = 0;
  float nl = dot(n, SUND);
  if (lum(SUNC) > 0 && nl > 0) { V t, b; frame(SUND, t, b); float vis = 0; int m = ns; for (int i = 0; i < m; i++) { float a = 6.2831853f * (i + r.u()) / m, q = sqrtf(r.u()) * SUNA; V d = norm(SUND + t * (cosf(a) * q) + b * (sinf(a) * q)); if (sunIn(p, d)) vis += clear(p, d, 1e9f); } vis /= m; V c = SUNC * (nl * vis); acc += c; if (KEYMODE != 1) { keyE = c; bestK = lum(c); } }
  for (const Light &L : LG) {
    V tl = L.p - p; float d2 = dot(tl, tl), d = sqrtf(d2), c = dot(n, tl) / d; if (c <= -0.3f || lum(L.c) / d2 < 0.0012f) continue;
    float sp = 1; if (L.cone > -1.5f) { float q = -dot(L.d, tl) / d; sp = spot(L.cone, q); if (sp <= 0) continue; }
    int m = d < 30 ? ns : fmaxf(1, ns / 2); float vis = 0; V t, b; frame(tl * (1 / d), t, b);
    for (int i = 0; i < m; i++) { float a = 6.2831853f * (i + r.u()) / m, q = sqrtf(r.u()) * L.r; V tp = L.p + t * (cosf(a) * q) + b * (sinf(a) * q) - p; float dl = len(tp); V dn = tp * (1 / dl); float nd = dot(n, dn); if (nd > 0) vis += nd * clear(p, dn, dl - 0.05f); }
    vis /= m; if (vis <= 0) continue; float f = vis * sp / fmaxf(d2, L.r * L.r + 0.5f); V cc = L.c * f; acc += cc; if (KEYMODE == 2 || (KEYMODE == 1 && L.key)) { float q = lum(cc); if (q > bestK) { bestK = q; keyE = cc; } }
  }
  return acc;
}
/** light that arrives after bouncing (and from the sky through the windows, and from glowing things) */
static V gather(V p, V n, int nr, float r1, float r2, bool final, float *hid = nullptr) {          // hid: how much of what the point sees is the inside of something lying close over it
  V t, b, acc{0, 0, 0}; frame(n, t, b); int back = 0;
  for (int i = 0; i < nr; i++) {
    float u = (i + 0.5f) / nr, v = rad2(i); u += r1; if (u >= 1) u -= 1; v += r2; if (v >= 1) v -= 1; float q = sqrtf(u), a = 6.2831853f * v;
    V d = t * (q * cosf(a)) + b * (q * sinf(a)) + n * sqrtf(fmaxf(0, 1 - u)); Hit h = trace(p, d, 1e9f);
    if (h.i < 0) { acc += sky(p, d); continue; }
    if (FILLD > 0) { float k = fminf(1, h.t / FILLD); acc += FILLC * (k * k * (3 - 2 * k)); }
    const Tri &tr = S[h.i]; if (dot(tr.n, d) > 0 && !(tr.fl & 2)) { if (h.t < 1.6f) back++; continue; }          // the back of a one-sided wall: nothing
    acc += tr.alb * E[h.i] * 0.3183099f * BOUNCE; if (tr.fl & 1) acc += tr.emi;
  }
  if (hid) *hid = (float)back / nr;
  return acc * (3.14159265f / nr);
}
static void par(int n, int chunk, std::function<void(int, int, int)> f) { std::atomic<int> at{0}; vector<std::thread> th; for (int k = 0; k < NT; k++) th.emplace_back([&, k] { for (;;) { int a = at.fetch_add(chunk); if (a >= n) return; f(a, std::min(n, a + chunk), k); } }); for (auto &t : th) t.join(); }
static double now() { return std::chrono::duration<double>(std::chrono::steady_clock::now().time_since_epoch()).count(); }
template <class A> static vector<A> rd(const string &f) { FILE *h = fopen(f.c_str(), "rb"); if (!h) { fprintf(stderr, "no %s\n", f.c_str()); exit(1); } fseek(h, 0, SEEK_END); long s = ftell(h); fseek(h, 0, SEEK_SET); vector<A> v(s / sizeof(A)); if (fread(v.data(), sizeof(A), v.size(), h) != v.size()) exit(1); fclose(h); return v; }
static void wr(const string &f, const void *p, size_t n) { FILE *h = fopen(f.c_str(), "wb"); fwrite(p, 1, n, h); fclose(h); }

int main(int ac, char **av) {
  if (ac < 2) return 1; FILE *f = fopen(av[1], "r"); if (!f) return 1; char w[64]; string dir, out;
  int NB = 3, RB = 64, RF = 256, SF = 8; struct Map { float x0, z0, x1, z1, y; int w, h; }; vector<Map> maps; struct Grid { V lo, hi; int nx, ny, nz; } g{}; bool grid = false; float emi = 1;
  while (fscanf(f, "%63s", w) == 1) { string k = w; char s[512];
    if (k == "dir") { if (fscanf(f, "%511s", s) != 1) return 1; dir = s; } else if (k == "out") { if (fscanf(f, "%511s", s) != 1) return 1; out = s; }
    else if (k == "threads") { if (fscanf(f, "%d", &NT) != 1) return 1; } else if (k == "quality") { if (fscanf(f, "%d %d %d %d", &NB, &RB, &RF, &SF) != 4) return 1; }
    else if (k == "sun") { if (fscanf(f, "%f %f %f %f %f %f %f", &SUND.x, &SUND.y, &SUND.z, &SUNC.x, &SUNC.y, &SUNC.z, &SUNA) != 7) return 1; SUND = norm(SUND); } else if (k == "sunportal") { if (fscanf(f, "%d", &SUNPORTAL) != 1) return 1; }
    else if (k == "void") { if (fscanf(f, "%f %f %f", &VOIDC.x, &VOIDC.y, &VOIDC.z) != 3) return 1; } else if (k == "fill") { if (fscanf(f, "%f %f %f %f", &FILLC.x, &FILLC.y, &FILLC.z, &FILLD) != 4) return 1; } else if (k == "leaf") { if (fscanf(f, "%f", &LEAF) != 1) return 1; } else if (k == "bounce") { if (fscanf(f, "%f", &BOUNCE) != 1) return 1; } else if (k == "emi") { if (fscanf(f, "%f", &emi) != 1) return 1; }
    else if (k == "keymode") { if (fscanf(f, "%d %f", &KEYMODE, &KEYREF) != 2) return 1; }
    else if (k == "light") { Light L{}; if (fscanf(f, "%f %f %f %f %f %f %f %f %f %f %f %d", &L.p.x, &L.p.y, &L.p.z, &L.c.x, &L.c.y, &L.c.z, &L.r, &L.d.x, &L.d.y, &L.d.z, &L.cone, &L.key) != 12) return 1; L.d = norm(L.d); LG.push_back(L); }
    else if (k == "portal") { Portal p; if (fscanf(f, "%f %f %f %f %f %f %f %f %f %f %f %f", &p.lo.x, &p.lo.y, &p.lo.z, &p.hi.x, &p.hi.y, &p.hi.z, &p.c.x, &p.c.y, &p.c.z, &p.c2.x, &p.c2.y, &p.c2.z) != 12) return 1; PT.push_back(p); }
    else if (k == "map") { Map m; if (fscanf(f, "%f %f %f %f %f %d %d", &m.x0, &m.z0, &m.x1, &m.z1, &m.y, &m.w, &m.h) != 7) return 1; maps.push_back(m); }
    else if (k == "grid") { grid = true; if (fscanf(f, "%f %f %f %f %f %f %d %d %d", &g.lo.x, &g.lo.y, &g.lo.z, &g.hi.x, &g.hi.y, &g.hi.z, &g.nx, &g.ny, &g.nz) != 9) return 1; }
    else { fprintf(stderr, "? %s\n", w); return 1; } }
  fclose(f);
  double t0 = now();
  vector<float> P = rd<float>(dir + "tri.pos"), C = rd<float>(dir + "tri.col"), EM = rd<float>(dir + "tri.emi"); vector<uint32_t> FL = rd<uint32_t>(dir + "tri.fl"); size_t n = FL.size(); T.resize(n);
  for (size_t i = 0; i < n; i++) { const float *p = &P[i * 9]; Tri &t = T[i]; t.a = {p[0], p[1], p[2]}; t.e1 = V{p[3], p[4], p[5]} - t.a; t.e2 = V{p[6], p[7], p[8]} - t.a; t.n = norm(cross(t.e1, t.e2)); t.alb = {fminf(0.86f, C[i * 3]), fminf(0.86f, C[i * 3 + 1]), fminf(0.86f, C[i * 3 + 2])}; t.emi = V{EM[i * 3], EM[i * 3 + 1], EM[i * 3 + 2]} * emi; t.fl = FL[i]; }
  buildAll(); double t1 = now(); fprintf(stderr, "%zu tris, %zu nodes, %zu lamps, %zu windows, tree %.1fs\n", n, N.size(), LG.size(), PT.size(), t1 - t0);
  // 1. the light every triangle gets straight from the lamps, the sun; then bounce it
  vector<V> D(n); E.assign(n, {0, 0, 0});
  auto cenOf = [&](int i) { return S[i].a + (S[i].e1 + S[i].e2) * (1 / 3.f); };
  par((int)n, 256, [&](int a, int b, int) { for (int i = a; i < b; i++) { Rng r(i + 7); V k, p = cenOf(i); D[i] = direct(p + S[i].n * 0.04f, S[i].n, 2, r, k); if (S[i].fl & 2) { V d2 = direct(p - S[i].n * 0.04f, S[i].n * -1, 2, r, k); D[i] = (D[i] + d2) * 0.6f; } } });
  E = D; double t2 = now(); fprintf(stderr, "direct %.1fs\n", t2 - t1);
  for (int bn = 0; bn < NB; bn++) { vector<V> E2(n); par((int)n, 128, [&](int a, int b, int) { for (int i = a; i < b; i++) { Rng r(i * 31 + bn * 977 + 5); V p = cenOf(i); V q = gather(p + S[i].n * 0.04f, S[i].n, RB, r.u(), r.u(), false); if (S[i].fl & 2) q = (q + gather(p - S[i].n * 0.04f, S[i].n * -1, RB, r.u(), r.u(), false)) * 0.5f; E2[i] = D[i] + q; } }); E.swap(E2); }
  double t3 = now(); fprintf(stderr, "bounces %.1fs\n", t3 - t2);
  // 2. the vertices: pos + normal per receiver
  { vector<float> R = rd<float>(dir + "pts"), AL = rd<float>(dir + "alt"); std::atomic<int> nHid{0}, nBad{0}; size_t m = R.size() / 6; vector<float> O(m * 4);
    par((int)m, 256, [&](int a, int b, int) { for (int i = a; i < b; i++) { V p{R[i * 6], R[i * 6 + 1], R[i * 6 + 2]}, nn{R[i * 6 + 3], R[i * 6 + 4], R[i * 6 + 5]}; Rng r(i * 131 + 3); V k; bool two = len(nn) > 1.5f; nn = norm(nn); V q = p + nn * 0.05f; float hid = 0; V g0 = gather(q, nn, RF, r.u(), r.u(), true, &hid); if (hid > 0.3f && i * 9 + 8 < (int)AL.size()) { nHid++; for (int j = 0; j < 3; j++) { V p2{AL[i * 9 + j * 3], AL[i * 9 + j * 3 + 1], AL[i * 9 + j * 3 + 2]}, q2 = p2 + nn * 0.05f; float h2 = 0; V g2 = gather(q2, nn, RF, r.u(), r.u(), true, &h2); if (h2 < hid - 0.05f) { hid = h2; g0 = g2; q = q2; p = p2; } if (hid <= 0.1f) break; } if (hid > 0.3f) nBad++; } V e = direct(q, nn, SF, r, k); e += g0;
      if (two) { V k2, q2 = p - nn * 0.05f, e2 = direct(q2, nn * -1, SF, r, k2) + gather(q2, nn * -1, RF / 2, r.u(), r.u(), true); e = e * 0.62f + e2 * 0.5f; k = k * 0.62f + k2 * 0.5f; }
      O[i * 4] = e.x; O[i * 4 + 1] = e.y; O[i * 4 + 2] = e.z; O[i * 4 + 3] = fminf(1, lum(k) / fmaxf(1e-4f, lum(e))); } });
    wr(out + "vtx.f32", O.data(), O.size() * 4); double t4 = now(); fprintf(stderr, "%zu vertices %.1fs (%d under something, %d stay there)\n", m, t4 - t3, (int)nHid, (int)nBad); t3 = t4; }
  // 3. light maps of the ground
  for (size_t mi = 0; mi < maps.size(); mi++) { Map &m = maps[mi]; vector<float> O((size_t)m.w * m.h * 4);
    par(m.w * m.h, 256, [&](int a, int b, int) { for (int i = a; i < b; i++) { int px = i % m.w, py = i / m.w; Rng r(i * 17 + 11); V e{0, 0, 0}, ks{0, 0, 0}; const int AA = 2; for (int s = 0; s < AA; s++) { V p{m.x0 + (m.x1 - m.x0) * (px + (s + r.u()) / AA) / m.w, m.y + 0.06f, m.z0 + (m.z1 - m.z0) * (py + r.u()) / m.h}, k; e += direct(p, {0, 1, 0}, std::max(2, SF / 2), r, k) + gather(p, {0, 1, 0}, RF / 2, r.u(), r.u(), true); ks += k; } e = e * (1.f / AA); ks = ks * (1.f / AA); O[i * 4] = e.x; O[i * 4 + 1] = e.y; O[i * 4 + 2] = e.z; O[i * 4 + 3] = fminf(1, lum(ks) / fmaxf(1e-4f, lum(e))); } });
    wr(out + "map" + std::to_string(mi) + ".f32", O.data(), O.size() * 4); double t4 = now(); fprintf(stderr, "map %d %dx%d %.1fs\n", (int)mi, m.w, m.h, t4 - t3); t3 = t4; }
  // 4. the probes: light from every side (first-order harmonics per colour: 4 x rgb) + how much of the key light reaches there
  if (grid) { int m = g.nx * g.ny * g.nz; vector<float> O((size_t)m * 14); const int NR = std::max(512, RF * 2);
    par(m, 16, [&](int a, int b, int) { for (int i = a; i < b; i++) { int x = i % g.nx, y = (i / g.nx) % g.ny, z = i / (g.nx * g.ny); auto at = [](float l, float h, int k, int n) { return n > 1 ? l + (h - l) * k / (n - 1) : (l + h) / 2; }; V p{at(g.lo.x, g.hi.x, x, g.nx), at(g.lo.y, g.hi.y, y, g.ny), at(g.lo.z, g.hi.z, z, g.nz)}; Rng r(i * 13 + 1); float sh[12] = {0}; int inside = 0, hits = 0;
      auto addL = [&](V d, V c, float wgt) { float b0 = 0.282095f * wgt, b1 = 0.488603f * wgt; const float bs[4] = {b0, b1 * d.y, b1 * d.z, b1 * d.x}; for (int q = 0; q < 4; q++) { sh[q * 3] += c.x * bs[q]; sh[q * 3 + 1] += c.y * bs[q]; sh[q * 3 + 2] += c.z * bs[q]; } };
      float r1 = r.u(), r2 = r.u(); for (int s = 0; s < NR; s++) { float u = (s + 0.5f) / NR, v = rad2(s) + r2; if (v >= 1) v -= 1; float cz = 1 - 2 * u, sn = sqrtf(fmaxf(0, 1 - cz * cz)), ph = 6.2831853f * v + r1; V d{sn * cosf(ph), cz, sn * sinf(ph)}; Hit h = trace(p, d, 1e9f); V c; if (h.i < 0) c = sky(p, d); else { hits++; const Tri &tr = S[h.i]; if (dot(tr.n, d) > 0 && !(tr.fl & 2)) { inside++; continue; } c = tr.alb * E[h.i] * 0.3183099f * BOUNCE; if (tr.fl & 1) c += tr.emi; } addL(d, c, 12.566371f / NR); }
      float key = 0; { float vis = 0; const int ms = 16; if (lum(SUNC) > 0) { V t, b2; frame(SUND, t, b2); for (int s = 0; s < ms; s++) { float an = 6.2831853f * r.u(), q = sqrtf(r.u()); V jp = p + V{r.u() - .5f, r.u() - .5f, r.u() - .5f} * 1.2f, d = norm(SUND + (t * cosf(an) + b2 * sinf(an)) * (q * SUNA)); if (sunIn(jp, d)) vis += clear(jp, d, 1e9f); } if (KEYMODE == 0) key = vis / ms; addL(SUND, SUNC, vis / ms); } }
      float bk = 0; for (const Light &L : LG) { V tl = L.p - p; float d2 = dot(tl, tl), d = sqrtf(d2); if (lum(L.c) / d2 < 0.0012f) continue; float sp = 1; if (L.cone > -1.5f) { float q = -dot(L.d, tl) / d; sp = spot(L.cone, q); if (sp <= 0) continue; } float vis = 0; for (int s = 0; s < 8; s++) { V tp = L.p + V{r.u() - .5f, r.u() - .5f, r.u() - .5f} * (2 * L.r) - p; float dl = len(tp); vis += clear(p, tp * (1 / dl), dl - 0.05f); } vis /= 8; if (vis <= 0) continue; V c = L.c * (vis * sp / fmaxf(d2, 6.f)); addL(tl * (1 / d), c, 1); if (KEYMODE == 1 && L.key) bk = fmaxf(bk, lum(c)); }
      if (KEYMODE == 1) key = fminf(1, bk / KEYREF);
      for (int q = 0; q < 12; q++) O[(size_t)i * 14 + q] = sh[q]; O[(size_t)i * 14 + 12] = key; O[(size_t)i * 14 + 13] = hits ? (float)inside / NR : 0; } });
    wr(out + "probe.f32", O.data(), O.size() * 4); double t4 = now(); fprintf(stderr, "%d probes %.1fs\n", m, t4 - t3); }
  fprintf(stderr, "all %.1fs\n", now() - t0); return 0;
}
