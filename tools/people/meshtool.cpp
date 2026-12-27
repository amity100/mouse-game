// meshtool: the two heavy jobs of the people pipeline (compiled on demand by tool.py)
//
//   meshtool decimate in.bin out.bin     edge collapse that keeps what matters:
//       * several SHAPES of the same mesh at once (calm, mouth open, smile, eyes shut, knees bent ...): the error is measured in all
//         of them, so the loops an expression or a bent joint needs survive;
//       * SYMMETRY: a collapse and its mirror image happen together, a face stays a designed face;
//       * borders between materials and open edges keep their line; importance per vertex; attributes ride along;
//       * several targets in one go (levels of detail).
//   meshtool ao in.bin out.bin           ambient occlusion per point against a triangle soup (cosine-weighted rays, fixed pattern)
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <queue>
#include <string>
#include <thread>
#include <unordered_map>
#include <unordered_set>
#include <vector>
using namespace std;
typedef float f32; typedef int32_t i32; typedef double D;

struct V3 { D x = 0, y = 0, z = 0; };
static V3 operator+(V3 a, V3 b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static V3 operator-(V3 a, V3 b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static V3 operator*(V3 a, D k) { return {a.x * k, a.y * k, a.z * k}; }
static D dot(V3 a, V3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V3 cross(V3 a, V3 b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static D len(V3 a) { return sqrt(dot(a, a)); }

struct Q { D a[10] = {0}; void plane(V3 n, D d, D w) { D v[4] = {n.x, n.y, n.z, d}; int k = 0; for (int i = 0; i < 4; i++) for (int j = i; j < 4; j++) a[k++] += w * v[i] * v[j]; }
  void add(const Q &o) { for (int i = 0; i < 10; i++) a[i] += o.a[i]; }
  D at(V3 p) const { return a[0] * p.x * p.x + 2 * a[1] * p.x * p.y + 2 * a[2] * p.x * p.z + 2 * a[3] * p.x + a[4] * p.y * p.y + 2 * a[5] * p.y * p.z + 2 * a[6] * p.y + a[7] * p.z * p.z + 2 * a[8] * p.z + a[9]; } };

template <class T> static vector<T> rd(FILE *f, size_t n) { vector<T> v(n); if (n && fread(v.data(), sizeof(T), n, f) != n) { fprintf(stderr, "short read\n"); exit(2); } return v; }
template <class T> static void wr(FILE *f, const vector<T> &v) { if (!v.empty()) fwrite(v.data(), sizeof(T), v.size(), f); }

// ------------------------------------------------------------------------------------------------------------------- decimate
struct Dec {
  int nv, nf, ns, na; vector<f32> sw; vector<V3> P;            // P[s * nv + v]
  vector<f32> A, imp; vector<i32> F, M, mir, orig; vector<uint8_t> lock, fdead, vdead; vector<vector<int>> vf; vector<Q> q; vector<uint32_t> ver; int alive;
  D lenw, borderw; bool sym;
  struct E { D c; int a, b; float t; uint32_t va, vb; bool operator<(const E &o) const { return c > o.c; } };
  priority_queue<E> heap;
  V3 &p(int s, int v) { return P[(size_t)s * nv + v]; }
  Q &qq(int s, int v) { return q[(size_t)s * nv + v]; }
  static uint64_t key(int a, int b) { if (a > b) swap(a, b); return ((uint64_t)a << 32) | (uint32_t)b; }

  void init() {
    vf.assign(nv, {}); fdead.assign(nf, 0); vdead.assign(nv, 0); ver.assign(nv, 0); q.assign((size_t)ns * nv, Q()); orig.resize(nv); for (int i = 0; i < nv; i++) orig[i] = i; alive = nf;
    for (int f = 0; f < nf; f++) { int *t = &F[f * 3]; if (t[0] == t[1] || t[1] == t[2] || t[0] == t[2]) { fdead[f] = 1; alive--; continue; } for (int k = 0; k < 3; k++) vf[t[k]].push_back(f); }
    unordered_map<uint64_t, pair<int, int>> ed; ed.reserve(nf * 2); vector<uint8_t> bad;
    for (int s = 0; s < ns; s++) for (int f = 0; f < nf; f++) { if (fdead[f]) continue; int *t = &F[f * 3]; V3 a = p(s, t[0]), b = p(s, t[1]), c = p(s, t[2]), n = cross(b - a, c - a); D ar = len(n); if (ar < 1e-14) continue; n = n * (1 / ar); D w = ar * 0.5 * sw[s] * (imp[t[0]] + imp[t[1]] + imp[t[2]]) / 3, d = -dot(n, a); for (int k = 0; k < 3; k++) qq(s, t[k]).plane(n, d, w); }
    for (int f = 0; f < nf; f++) { if (fdead[f]) continue; for (int k = 0; k < 3; k++) { uint64_t e = key(F[f * 3 + k], F[f * 3 + (k + 1) % 3]); auto it = ed.find(e); if (it == ed.end()) ed[e] = {f, -1}; else if (it->second.second == -1) it->second.second = f; else it->second.second = -2; } }
    for (auto &kv : ed) {       // borders: open edges and changes of material hold their line with planes that stand on the edge
      int f = kv.second.first, g = kv.second.second; bool border = g == -1 || g == -2 || M[f] != M[g]; if (!border) continue; int a = (int)(kv.first >> 32), b = (int)(kv.first & 0xffffffff);
      for (int s = 0; s < ns; s++) for (int side = 0; side < 2; side++) { int ff = side ? g : f; if (ff < 0) continue; int *t = &F[ff * 3]; V3 n = cross(p(s, t[1]) - p(s, t[0]), p(s, t[2]) - p(s, t[0])), e = p(s, b) - p(s, a); D L = len(e); V3 m = cross(e, n); D l = len(m); if (l < 1e-14) continue; m = m * (1 / l); D w = L * L * borderw * sw[s] * (imp[a] + imp[b]) * 0.5; qq(s, a).plane(m, -dot(m, p(s, a)), w); qq(s, b).plane(m, -dot(m, p(s, a)), w); }
    }
    vector<pair<int, int>> es; es.reserve(ed.size()); for (auto &kv : ed) es.push_back({(int)(kv.first >> 32), (int)(kv.first & 0xffffffff)}); sort(es.begin(), es.end()); for (auto &e : es) push(e.first, e.second);
  }
  bool mid(int v) const { return sym && mir[v] == v; }
  bool cost(int a, int b, D &c, float &t) {
    D best = 1e300; float bt = -1; bool crossing = sym && mir[a] == b;
    static const float T[5] = {0.f, 1.f, 0.5f, 0.25f, 0.75f};
    for (float tt : T) {
      if (crossing && tt != 0.5f) continue; if (!crossing && mid(a) && !mid(b) && tt != 0.f) continue; if (!crossing && mid(b) && !mid(a) && tt != 1.f) continue;
      if (lock[a] && tt != 0.f) continue; if (lock[b] && tt != 1.f) continue;
      D e = 0; for (int s = 0; s < ns; s++) { V3 x = p(s, a) * (1 - tt) + p(s, b) * tt; e += max(0.0, qq(s, a).at(x)) + max(0.0, qq(s, b).at(x)); }
      if (tt != 0.f && tt != 1.f) e *= 1.02; if (e < best) { best = e; bt = tt; }
    }
    if (bt < 0) return false; V3 d = p(0, a) - p(0, b); c = best + lenw * dot(d, d) * (imp[a] + imp[b]) * 0.5; t = bt; return true;
  }
  void push(int a, int b) { if (lock[a] && lock[b]) return; E e; e.a = a; e.b = b; if (!cost(a, b, e.c, e.t)) return; e.va = ver[a]; e.vb = ver[b]; heap.push(e); }
  void ring(int v, vector<int> &out) { out.clear(); for (int f : vf[v]) if (!fdead[f]) for (int k = 0; k < 3; k++) { int u = F[f * 3 + k]; if (u != v) out.push_back(u); } sort(out.begin(), out.end()); out.erase(unique(out.begin(), out.end()), out.end()); }
  // crumpled corners (tiny faces lying on their backs) can lock an edge for good; the count is then taken from the good faces until holes open. easy: such an edge may go all the same, when hardly any of the area round it turns over
  bool easy(int a, int b, float t) {
    vector<int> ra, rb, com; ring(a, ra); ring(b, rb); set_intersection(ra.begin(), ra.end(), rb.begin(), rb.end(), back_inserter(com)); int shared = 0; vector<int> third; for (int f : vf[a]) if (!fdead[f]) { int *q3 = &F[f * 3]; if (q3[0] == b || q3[1] == b || q3[2] == b) { shared++; for (int k = 0; k < 3; k++) if (q3[k] != a && q3[k] != b) third.push_back(q3[k]); } }
    if (shared == 0 || shared > 2) return false; sort(third.begin(), third.end()); if (com != third) return false;
    D all = 0, over = 0; V3 x = p(0, a) * (1 - t) + p(0, b) * t;
    for (int side = 0; side < 2; side++) { int v = side ? b : a, o = side ? a : b; for (int f : vf[v]) { if (fdead[f]) continue; int *q3 = &F[f * 3]; if (q3[0] == o || q3[1] == o || q3[2] == o) continue; V3 c[3], d[3]; for (int k = 0; k < 3; k++) { c[k] = p(0, q3[k]); d[k] = q3[k] == v ? x : c[k]; }
        V3 n0 = cross(c[1] - c[0], c[2] - c[0]), n1 = cross(d[1] - d[0], d[2] - d[0]); D l0 = len(n0), l1 = len(n1); all += max(l0, l1); if (dot(n0, n1) < 0.1 * l0 * l1) over += max(l0, l1); } }
    return over < 0.12 * all;
  }
  bool valid(int a, int b, float t) {
    vector<int> ra, rb, com; ring(a, ra); ring(b, rb); set_intersection(ra.begin(), ra.end(), rb.begin(), rb.end(), back_inserter(com)); int shared = 0; vector<int> third; for (int f : vf[a]) if (!fdead[f]) { int *q3 = &F[f * 3]; if (q3[0] == b || q3[1] == b || q3[2] == b) { shared++; for (int k = 0; k < 3; k++) if (q3[k] != a && q3[k] != b) third.push_back(q3[k]); } }
    if (shared == 0 || shared > 2) return false; sort(third.begin(), third.end()); if (com != third) return false;                                                  // link condition
    if ((int)(ra.size() + rb.size() - com.size()) - 2 > 14) return false;
    // an open or material border may only shrink along itself
    for (int s = 0; s < ns; s++) { if (s && sw[s] < 0.05) continue; V3 x = p(s, a) * (1 - t) + p(s, b) * t;
      for (int side = 0; side < 2; side++) { int v = side ? b : a, o = side ? a : b; for (int f : vf[v]) { if (fdead[f]) continue; int *q3 = &F[f * 3]; if (q3[0] == o || q3[1] == o || q3[2] == o) continue; V3 c[3], d[3]; for (int k = 0; k < 3; k++) { c[k] = p(s, q3[k]); d[k] = q3[k] == v ? x : c[k]; }
          V3 n0 = cross(c[1] - c[0], c[2] - c[0]), n1 = cross(d[1] - d[0], d[2] - d[0]); D l0 = len(n0), l1 = len(n1); if (l1 < 1e-12) { if (s == 0) return false; continue; } if (l0 > 1e-12 && dot(n0, n1) < (s == 0 ? 0.25 : -0.2) * l0 * l1) return false;
          if (s == 0) { D e2 = max(dot(d[1] - d[0], d[1] - d[0]), max(dot(d[2] - d[1], d[2] - d[1]), dot(d[0] - d[2], d[0] - d[2]))), qn = l1 / e2; D e0 = max(dot(c[1] - c[0], c[1] - c[0]), max(dot(c[2] - c[1], c[2] - c[1]), dot(c[0] - c[2], c[0] - c[2]))), qo = l0 / e0; if (qn < 0.10 && qn < qo) return false; } } } }
    return true;
  }
  void doit(int a, int b, float t) {          // b goes into a
    for (int s = 0; s < ns; s++) { p(s, a) = p(s, a) * (1 - t) + p(s, b) * t; qq(s, a).add(qq(s, b)); }
    for (int k = 0; k < na; k++) A[(size_t)a * na + k] = A[(size_t)a * na + k] * (1 - t) + A[(size_t)b * na + k] * t; imp[a] = max(imp[a], imp[b]) * 0.5f + (imp[a] + imp[b]) * 0.25f; if (t > 0.5f) orig[a] = orig[b]; lock[a] |= lock[b];
    for (int f : vf[b]) { if (fdead[f]) continue; int *q3 = &F[f * 3]; if (q3[0] == a || q3[1] == a || q3[2] == a) { fdead[f] = 1; alive--; continue; } for (int k = 0; k < 3; k++) if (q3[k] == b) q3[k] = a; vf[a].push_back(f); }
    vf[b].clear(); vdead[b] = 1; vector<int> n; for (int f : vf[a]) if (!fdead[f]) n.push_back(f); vf[a] = n; ver[a]++; ver[b]++;
  }
  void refresh(int a) { vector<int> r; ring(a, r); for (int u : r) { push(min(a, u), max(a, u)); } }
  bool loose = false; priority_queue<E> later;
  void run(int target) {
    while (alive > target && !(heap.empty() && later.empty())) {
      bool second = !later.empty() && (heap.empty() || heap.top().c > later.top().c * 5); auto &from = second ? later : heap; E e = from.top(); from.pop(); if (vdead[e.a] || vdead[e.b] || ver[e.a] != e.va || ver[e.b] != e.vb) continue; int a = e.a, b = e.b; float t = e.t;
      if (second ? !easy(a, b, t) : !valid(a, b, t)) { if (loose && !second) later.push(e); continue; } int ma = -1, mb = -1; bool pair = false;
      if (sym) { ma = mir[a]; mb = mir[b]; if (ma >= 0 && mb >= 0 && !vdead[ma] && !vdead[mb] && !(ma == a && mb == b) && !(ma == b && mb == a)) { pair = true; if (!valid(ma, mb, t)) continue; } }
      bool cross_ = sym && ma == b;
      doit(a, b, t); if (cross_) { mir[a] = a; for (int s = 0; s < ns; s++) p(s, a).x = p(s, a).x; }
      if (pair) {
        if (vdead[ma] || vdead[mb] || ma == mb) { /* the pair shared a vertex that is gone */ if (!vdead[a]) { if (ma == a && !vdead[mb]) { if (valid(a, mb, 0.f)) doit(a, mb, 0.f); else { mir[mb] = -1; } } } }
        else if (valid(ma, mb, t)) doit(ma, mb, t); else { mir[a] = -1; mir[ma] = -1; if (!vdead[mb]) mir[mb] = -1; }
      }
      if (!vdead[a]) refresh(a); if (pair && !vdead[ma] && ma != a) refresh(ma);
    }
  }
  void out(FILE *f) {
    vector<int> id(nv, -1); vector<f32> op; vector<f32> oa; vector<i32> of, om, oo; int n = 0; for (int i = 0; i < nf; i++) if (!fdead[i]) { for (int k = 0; k < 3; k++) { int v = F[i * 3 + k]; if (id[v] < 0) id[v] = n++; of.push_back(id[v]); } om.push_back(M[i]); }
    vector<int> back(n); for (int v = 0; v < nv; v++) if (id[v] >= 0) back[id[v]] = v; for (int s = 0; s < ns; s++) for (int v : back) { V3 c = p(s, v); op.push_back(c.x); op.push_back(c.y); op.push_back(c.z); } for (int v : back) { for (int k = 0; k < na; k++) oa.push_back(A[(size_t)v * na + k]); oo.push_back(orig[v]); }
    i32 h[2] = {n, (i32)om.size()}; fwrite(h, 4, 2, f); wr(f, op); wr(f, oa); wr(f, of); wr(f, om); wr(f, oo);
  }
};

// ------------------------------------------------------------------------------------------------------------------------- ao
struct Bvh {
  struct N { f32 lo[3], hi[3]; int a, n; }; vector<N> nodes; vector<int> idx; vector<V3> v; vector<i32> f;
  void build() { int nf = f.size() / 3; idx.resize(nf); vector<V3> c(nf); for (int i = 0; i < nf; i++) { idx[i] = i; c[i] = (v[f[i * 3]] + v[f[i * 3 + 1]] + v[f[i * 3 + 2]]) * (1 / 3.0); } nodes.reserve(nf * 2); rec(0, nf, c); }
  int rec(int lo, int hi, vector<V3> &c) {
    int me = nodes.size(); nodes.push_back({}); N n; for (int k = 0; k < 3; k++) { n.lo[k] = 1e30f; n.hi[k] = -1e30f; } for (int i = lo; i < hi; i++) for (int k = 0; k < 3; k++) { V3 p = v[f[idx[i] * 3 + k]]; D q[3] = {p.x, p.y, p.z}; for (int j = 0; j < 3; j++) { n.lo[j] = min(n.lo[j], (f32)q[j] - 1e-5f); n.hi[j] = max(n.hi[j], (f32)q[j] + 1e-5f); } }
    if (hi - lo <= 4) { n.a = lo; n.n = hi - lo; nodes[me] = n; return me; } int ax = 0; f32 e[3] = {n.hi[0] - n.lo[0], n.hi[1] - n.lo[1], n.hi[2] - n.lo[2]}; if (e[1] > e[ax]) ax = 1; if (e[2] > e[ax]) ax = 2; int m = (lo + hi) / 2; nth_element(idx.begin() + lo, idx.begin() + m, idx.begin() + hi, [&](int a, int b) { D x = ax == 0 ? c[a].x : ax == 1 ? c[a].y : c[a].z, y = ax == 0 ? c[b].x : ax == 1 ? c[b].y : c[b].z; return x < y; });
    n.n = 0; nodes[me] = n; rec(lo, m, c); int r = rec(m, hi, c); nodes[me].a = r; return me; }
  D hit(V3 o, V3 d, D far) const { D best = far; int st[64], sp = 0; st[sp++] = 0; D inv[3] = {1 / d.x, 1 / d.y, 1 / d.z}, oo[3] = {o.x, o.y, o.z};
    while (sp) { const N &n = nodes[st[--sp]]; D t0 = 0, t1 = best; for (int k = 0; k < 3; k++) { D a = (n.lo[k] - oo[k]) * inv[k], b = (n.hi[k] - oo[k]) * inv[k]; if (a > b) swap(a, b); t0 = max(t0, a); t1 = min(t1, b); } if (t0 > t1) continue; int me = &n - nodes.data();
      if (n.n) { for (int i = n.a; i < n.a + n.n; i++) { const i32 *t = &f[idx[i] * 3]; V3 a = v[t[0]], e1 = v[t[1]] - a, e2 = v[t[2]] - a, h = cross(d, e2); D det = dot(e1, h); if (fabs(det) < 1e-14) continue; D iv = 1 / det; V3 s = o - a; D u = dot(s, h) * iv; if (u < 0 || u > 1) continue; V3 q = cross(s, e1); D w = dot(d, q) * iv; if (w < 0 || u + w > 1) continue; D tt = dot(e2, q) * iv; if (tt > 1e-6 && tt < best) best = tt; } }
      else { st[sp++] = me + 1; st[sp++] = n.a; } } return best; }
};

// ---- planes: cloth as a painter cuts it. The faces are gathered into K patches that each look one way (Lloyd's method over normals: "variational
// shape approximation"), then every corner is moved onto the planes of the patches it belongs to: broad flat planes that meet in sharp folds, of every
// size and outline, instead of a net of equal triangles. The reducer then spends its triangles on the outlines only.
struct Planes {
  int nv, nf, K, it; D gam, mu, most; vector<V3> P, n, c; vector<D> a; vector<i32> F, M, R; vector<array<int, 3>> nb;
  struct Q { D e; int f, r; bool operator<(const Q &o) const { return e > o.e || (e == o.e && (f > o.f || (f == o.f && r > o.r))); } };
  vector<V3> N, C; vector<int> seed; D rad;
  void init() {
    n.resize(nf); c.resize(nf); a.resize(nf); nb.assign(nf, {-1, -1, -1}); unordered_map<uint64_t, pair<int, int>> E; D tot = 0;
    for (int f = 0; f < nf; f++) {
      V3 p = P[F[f * 3]], q = P[F[f * 3 + 1]], r = P[F[f * 3 + 2]], x = cross(q - p, r - p); D l = len(x); a[f] = max(l / 2, 1e-9); n[f] = l > 1e-12 ? x * (1 / l) : V3{0, 1, 0}; c[f] = (p + q + r) * (1 / 3.0); tot += a[f];
      for (int k = 0; k < 3; k++) { uint64_t u = F[f * 3 + k], v = F[f * 3 + (k + 1) % 3], key = u < v ? (u << 32 | v) : (v << 32 | u); auto i = E.find(key); if (i == E.end()) E[key] = {f, k}; else if (i->second.first >= 0) { auto o = i->second; if (M[o.first] == M[f]) { nb[f][k] = o.first; nb[o.first][o.second] = f; } i->second.first = -1; } }
    }
    rad = sqrt(tot / K / 3.14159);
  }
  D err(int f, int r) { V3 d = c[f] - C[r], m = n[f] - N[r]; return a[f] * (dot(m, m) + gam * dot(d, d) / (rad * rad)); }
  void flood() {
    R.assign(nf, -1); priority_queue<Q> q; for (int r = 0; r < K; r++) if (seed[r] >= 0) q.push({-1, seed[r], r});
    while (true) {
      while (!q.empty()) { Q t = q.top(); q.pop(); if (R[t.f] >= 0) continue; R[t.f] = t.r; for (int g : nb[t.f]) if (g >= 0 && R[g] < 0) q.push({err(g, t.r), g, t.r}); }
      int f = 0; while (f < nf && R[f] >= 0) f++; if (f == nf) break;                          // (an island no patch has reached: it gets one of its own)
      N.push_back(n[f]); C.push_back(c[f]); seed.push_back(f); K++; q.push({-1, f, K - 1});
    }
  }
  void fit() {
    vector<V3> m(K), p(K); vector<D> w(K, 0), b(K, 1e30); for (int f = 0; f < nf; f++) { int r = R[f]; m[r] = m[r] + n[f] * a[f]; p[r] = p[r] + c[f] * a[f]; w[r] += a[f]; }
    for (int r = 0; r < K; r++) if (w[r] > 0) { D l = len(m[r]); N[r] = l > 1e-12 ? m[r] * (1 / l) : N[r]; C[r] = p[r] * (1 / w[r]); }
    for (int r = 0; r < K; r++) seed[r] = -1; for (int f = 0; f < nf; f++) { int r = R[f]; D e = err(f, r) / a[f]; if (e < b[r]) { b[r] = e; seed[r] = f; } }
  }
  void run() {
    init(); K = min(K, nf); uint32_t g = 20011; vector<D> cum(nf); D t = 0; for (int f = 0; f < nf; f++) cum[f] = t += a[f]; unordered_set<int> got;
    for (int r = 0; r < K; r++) { g = g * 1664525u + 1013904223u; D x = (r + (g >> 8) / 16777216.0) / K * t; int f = lower_bound(cum.begin(), cum.end(), x) - cum.begin(); f = min(f, nf - 1); while (got.count(f)) f = (f + 1) % nf; got.insert(f); seed.push_back(f); N.push_back(n[f]); C.push_back(c[f]); }
    for (int i = 0; i < it; i++) {
      flood(); fit(); if (i < 3 || i > it - 4) continue;
      // the patch that fits worst is split, the two neighbours that differ least become one
      vector<D> e(K, 0), wf(K, -1), w(K, 0); vector<int> far(K, -1); for (int f = 0; f < nf; f++) { int r = R[f]; D q = err(f, r); e[r] += q; w[r] += a[f]; if (q > wf[r]) { wf[r] = q; far[r] = f; } }
      int bad = max_element(e.begin(), e.end()) - e.begin(), x = -1, y = -1; D best = 1e30; for (int f = 0; f < nf; f++) for (int h : nb[f]) if (h > f && R[h] != R[f]) { int p = R[f], q = R[h]; V3 m = N[p] - N[q]; D z = dot(m, m) * min(w[p], w[q]) + e[p] + e[q]; if (z < best && p != bad && q != bad) { best = z; x = p; y = q; } }
      if (x >= 0 && best < e[bad] * 0.7 && far[bad] != seed[bad]) { V3 m = N[x] * w[x] + N[y] * w[y]; D l = len(m); N[x] = l > 1e-9 ? m * (1 / l) : N[x]; C[x] = (C[x] * w[x] + C[y] * w[y]) * (1 / (w[x] + w[y])); seed[y] = far[bad]; N[y] = n[far[bad]]; C[y] = c[far[bad]]; }
    }
    flood(); fit(); vector<unordered_map<int, D>> at(nv); for (int f = 0; f < nf; f++) for (int k = 0; k < 3; k++) at[F[f * 3 + k]][R[f]] += a[f];
    for (int v = 0; v < nv; v++) {
      D A[3][3] = {{mu, 0, 0}, {0, mu, 0}, {0, 0, mu}}, b[3] = {0, 0, 0}, s = 0; for (auto &q : at[v]) s += q.second; if (s <= 0) continue; vector<pair<int, D>> l(at[v].begin(), at[v].end()); sort(l.begin(), l.end());
      for (auto &q : l) { V3 m = N[q.first]; D w = max(q.second / s, 0.15), h = dot(m, C[q.first] - P[v]); D x[3] = {m.x, m.y, m.z}; for (int i = 0; i < 3; i++) { b[i] += w * x[i] * h; for (int j = 0; j < 3; j++) A[i][j] += w * x[i] * x[j]; } }
      D d = A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]); if (fabs(d) < 1e-14) continue;
      auto det = [&](int i) { D B[3][3]; for (int r = 0; r < 3; r++) for (int k = 0; k < 3; k++) B[r][k] = k == i ? b[r] : A[r][k]; return B[0][0] * (B[1][1] * B[2][2] - B[1][2] * B[2][1]) - B[0][1] * (B[1][0] * B[2][2] - B[1][2] * B[2][0]) + B[0][2] * (B[1][0] * B[2][1] - B[1][1] * B[2][0]); };
      V3 m = {det(0) / d, det(1) / d, det(2) / d}; D l2 = len(m); if (l2 > most) m = m * (most / l2); P[v] = P[v] + m;
    }
  }
};

int main(int argc, char **argv) {
  if (argc < 4) { fprintf(stderr, "meshtool decimate|ao in out\n"); return 1; } string cmd = argv[1]; FILE *in = fopen(argv[2], "rb"), *o = fopen(argv[3], "wb"); if (!in || !o) { fprintf(stderr, "cannot open\n"); return 1; }
  if (cmd == "decimate") {
    auto h = rd<i32>(in, 8); Dec d; d.nv = h[0]; d.nf = h[1]; d.ns = h[2]; d.na = h[3]; int nt = h[4]; d.sym = h[5]; d.loose = h[6]; auto par = rd<f32>(in, 2); d.lenw = par[0]; d.borderw = par[1]; auto tg = rd<i32>(in, nt); d.sw = rd<f32>(in, d.ns);
    auto P = rd<f32>(in, (size_t)d.ns * d.nv * 3); d.P.resize((size_t)d.ns * d.nv); for (size_t i = 0; i < d.P.size(); i++) d.P[i] = {P[i * 3], P[i * 3 + 1], P[i * 3 + 2]}; d.A = rd<f32>(in, (size_t)d.nv * d.na); d.imp = rd<f32>(in, d.nv); d.F = rd<i32>(in, (size_t)d.nf * 3); d.M = rd<i32>(in, d.nf); d.mir = rd<i32>(in, d.nv); d.lock = rd<uint8_t>(in, d.nv);
    d.init(); for (int t : tg) { d.run(t); d.out(o); }
  } else if (cmd == "ao") {
    auto h = rd<i32>(in, 4); int np = h[0], nv = h[1], nf = h[2], nr = h[3]; auto far = rd<f32>(in, 2); auto pt = rd<f32>(in, np * 6), v = rd<f32>(in, nv * 3); Bvh b; b.f = rd<i32>(in, nf * 3); b.v.resize(nv); for (int i = 0; i < nv; i++) b.v[i] = {v[i * 3], v[i * 3 + 1], v[i * 3 + 2]}; b.build(); vector<f32> ao(np); int nth = max(1u, min(4u, thread::hardware_concurrency())); vector<thread> th;
    for (int k = 0; k < nth; k++) th.emplace_back([&, k]() { for (int i = k; i < np; i += nth) { V3 p = {pt[i * 6], pt[i * 6 + 1], pt[i * 6 + 2]}, n = {pt[i * 6 + 3], pt[i * 6 + 4], pt[i * 6 + 5]}; V3 t = fabs(n.x) > 0.5 ? V3{0, 1, 0} : V3{1, 0, 0}; V3 bx = cross(t, n); D l = len(bx); if (l < 1e-9) { ao[i] = 1; continue; } bx = bx * (1 / l); V3 by = cross(n, bx); D sum = 0;
          for (int r = 0; r < nr; r++) { D u = (r + 0.5) / nr, a = 2.399963229728653 * r, s = sqrt(u), c = sqrt(1 - u); V3 dir = bx * (cos(a) * s) + by * (sin(a) * s) + n * c; D q = b.hit(p + n * far[1], dir, far[0]); D x = min(1.0, q / far[0]); sum += x * x * (3 - 2 * x); } ao[i] = sum / nr; } });
    for (auto &t : th) t.join(); wr(o, ao);
  } else if (cmd == "planes") {
    auto h = rd<i32>(in, 4); auto par = rd<f32>(in, 3); Planes p; p.nv = h[0]; p.nf = h[1]; p.K = h[2]; p.it = h[3]; p.gam = par[0]; p.mu = par[1]; p.most = par[2]; auto v = rd<f32>(in, (size_t)p.nv * 3); p.F = rd<i32>(in, (size_t)p.nf * 3); p.M = rd<i32>(in, p.nf); p.P.resize(p.nv); for (int i = 0; i < p.nv; i++) p.P[i] = {v[i * 3], v[i * 3 + 1], v[i * 3 + 2]};
    p.run(); for (int i = 0; i < p.nv; i++) { v[i * 3] = p.P[i].x; v[i * 3 + 1] = p.P[i].y; v[i * 3 + 2] = p.P[i].z; } wr(o, v); wr(o, p.R);
  } else return 1;
  fclose(in); fclose(o); return 0;
}
