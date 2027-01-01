// Neurônios: cresce a árvore de dendritos e o axônio por sorteio guiado e funde tudo numa superfície só. Roda uma vez, fora do navegador.
// uso: neuronio semente saida.bin   (n, m, [x y z caminho]*n, [a b c]*m); caminho vai de 0 no corpo a 1 nas pontas
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <vector>
using namespace std;
struct V { float x, y, z; };
static V op(V a, V b, float k) { return {a.x + b.x * k, a.y + b.y * k, a.z + b.z * k}; }
static float d(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V uni(V a) { float l = sqrtf(d(a, a)) + 1e-12f; return {a.x / l, a.y / l, a.z / l}; }
struct T { V a, b; float ra, rb, ca, cb; };
static vector<T> ts; static mt19937 g; static normal_distribution<float> N(0, 1); static uniform_real_distribution<float> U(0, 1);
static void cresce(V p, V r, float raio, float resta, float cam, int nivel, float torto, V atrai) {
  float ate = resta * (.45f + .35f * U(g)); int n = max(3, int(ate / .055f)); float q = max(.0118f, raio * (nivel ? .72f : .64f));
  for (int i = 0; i < n; i++) {
    r = uni(op(op(r, {N(g), N(g), N(g)}, torto), atrai, .035f)); V b = op(p, r, ate / n); float ra = raio + (q - raio) * i / n, rb = raio + (q - raio) * (i + 1) / n;
    // pequenos botões ao longo do dendrito
    if (nivel && U(g) < .16f) { V e = uni(op({N(g), N(g), N(g)}, r, -.2f)); ts.push_back({p, op(p, e, ra + .012f), ra, .013f, cam, cam}); }
    ts.push_back({p, b, ra, rb, cam + ate * i / n, cam + ate * (i + 1) / n}); p = b;
  }
  if (nivel >= 5 || resta - ate < .10f || q < .0062f) return;
  int f = U(g) < .82f ? 2 : 3; for (int i = 0; i < f; i++) cresce(p, uni(op(r, {N(g), N(g), N(g)}, .52f)), max(.0118f, q * (.80f + .15f * U(g))), (resta - ate) * (.8f + .3f * U(g)), cam + ate, nivel + 1, torto, atrai);
}
int main(int, char **av) {
  int s = atoi(av[1]); g.seed(s * 97 + 5);
  ts.push_back({{0, -.05f, 0}, {0, .09f, 0}, .140f, .085f, 0, 0});
  cresce({0, .10f, 0}, uni({N(g) * .1f, 1, N(g) * .1f}), .040f, 1.35f, .0f, 0, .13f, {0, 1, 0});               // dendrito apical, sobe para a superfície
  int k = 6 + s % 3; for (int i = 0; i < k; i++) { float a = (i + U(g) * .5f) * 6.2832f / k; V r = uni({cosf(a), -.25f + .5f * U(g), sinf(a)}); cresce(op({0, -.05f, 0}, r, .08f), r, .030f, 1.02f + .25f * U(g), 0, 1, .16f, {r.x, -.15f, r.z}); }
  { V p{0, -.14f, 0}, r{N(g) * .1f, -1, N(g) * .1f}; r = uni(r); float cam = 0; for (int i = 0; i < 26; i++) { r = uni(op(op(r, {N(g), N(g), N(g)}, .07f), {0, -1, 0}, .1f)); V b = op(p, r, .055f); ts.push_back({p, b, i % 4 == 3 ? .010f : .022f, i % 4 == 2 ? .010f : .022f, cam, cam + .055f}); cam += .055f; p = b; } } // axônio com bainha em gomos
  const float P = .0098f; V lo{9, 9, 9}, hi{-9, -9, -9}; float mc = 0;
  for (auto &t : ts) for (V q : {t.a, t.b}) { lo = {min(lo.x, q.x), min(lo.y, q.y), min(lo.z, q.z)}; hi = {max(hi.x, q.x), max(hi.y, q.y), max(hi.z, q.z)}; mc = max(mc, t.cb); }
  lo = op(lo, {1, 1, 1}, -.2f); hi = op(hi, {1, 1, 1}, .2f); int X = (hi.x - lo.x) / P, Y = (hi.y - lo.y) / P, Z = (hi.z - lo.z) / P;
  vector<float> f((size_t)(X + 1) * (Y + 1) * (Z + 1), 1), cm(f.size(), 0); auto id = [&](int i, int j, int k) { return ((size_t)k * (Y + 1) + j) * (X + 1) + i; };
  for (auto &t : ts) {
    float R = max(t.ra, t.rb) + .045f; V ba = op(t.b, t.a, -1); float bb = d(ba, ba) + 1e-9f;
    int i0 = (min(t.a.x, t.b.x) - R - lo.x) / P, i1 = (max(t.a.x, t.b.x) + R - lo.x) / P + 1, j0 = (min(t.a.y, t.b.y) - R - lo.y) / P, j1 = (max(t.a.y, t.b.y) + R - lo.y) / P + 1, k0 = (min(t.a.z, t.b.z) - R - lo.z) / P, k1 = (max(t.a.z, t.b.z) + R - lo.z) / P + 1;
    for (int k = max(0, k0); k <= min(Z, k1); k++) for (int j = max(0, j0); j <= min(Y, j1); j++) for (int i = max(0, i0); i <= min(X, i1); i++) {
      V p{lo.x + i * P, lo.y + j * P, lo.z + k * P}, pa = op(p, t.a, -1); float h = clamp(d(pa, ba) / bb, 0.f, 1.f); V q = op(pa, ba, -h); float r = sqrtf(d(q, q)) - (t.ra + (t.rb - t.ra) * h); size_t x = id(i, j, k); float a = f[x], z = .024f, m = max(z - fabsf(a - r), 0.f) / z; if (r < a) cm[x] = t.ca + (t.cb - t.ca) * h; f[x] = min(a, r) - m * m * z * .25f; }
  }
  vector<V> v; vector<float> c; vector<array<uint32_t, 3>> t; vector<int> cel(f.size(), -1);
  for (int k = 0; k < Z; k++) for (int j = 0; j < Y; j++) for (int i = 0; i < X; i++) {
    float w[8]; int m = 0; for (int q = 0; q < 8; q++) { w[q] = f[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (w[q] < 0) m |= 1 << q; } if (!m || m == 255) continue; V s{0, 0, 0}; int n = 0;
    for (int a = 0; a < 8; a++) for (int e = 0; e < 3; e++) { int b = a | 1 << e; if (a == b || (w[a] < 0) == (w[b] < 0)) continue; float u = w[a] / (w[a] - w[b]); s.x += (a & 1) + (e == 0 ? u : 0); s.y += (a >> 1 & 1) + (e == 1 ? u : 0); s.z += (a >> 2) + (e == 2 ? u : 0); n++; }
    cel[id(i, j, k)] = v.size(); v.push_back({lo.x + (i + s.x / n) * P, lo.y + (j + s.y / n) * P, lo.z + (k + s.z / n) * P}); c.push_back(cm[id(i, j, k)] / mc);
  }
  auto quad = [&](int a, int b, int e, int h, bool inv) { if (a < 0 || b < 0 || e < 0 || h < 0) return; if (inv) swap(b, h); t.push_back({(uint32_t)a, (uint32_t)b, (uint32_t)e}); t.push_back({(uint32_t)a, (uint32_t)e, (uint32_t)h}); };
  for (int k = 1; k < Z; k++) for (int j = 1; j < Y; j++) for (int i = 1; i < X; i++) { bool o = f[id(i, j, k)] < 0;
    if (o != (f[id(i + 1, j, k)] < 0)) quad(cel[id(i, j - 1, k - 1)], cel[id(i, j, k - 1)], cel[id(i, j, k)], cel[id(i, j - 1, k)], !o);
    if (o != (f[id(i, j + 1, k)] < 0)) quad(cel[id(i - 1, j, k - 1)], cel[id(i - 1, j, k)], cel[id(i, j, k)], cel[id(i, j, k - 1)], !o);
    if (o != (f[id(i, j, k + 1)] < 0)) quad(cel[id(i - 1, j - 1, k)], cel[id(i, j - 1, k)], cel[id(i, j, k)], cel[id(i - 1, j, k)], !o); }
  FILE *o = fopen(av[2], "wb"); uint32_t q[2] = {(uint32_t)v.size(), (uint32_t)t.size()}; fwrite(q, 4, 2, o); for (size_t i = 0; i < v.size(); i++) { float e[4] = {v[i].x, v[i].y, v[i].z, c[i]}; fwrite(e, 4, 4, o); } for (auto &e : t) fwrite(e.data(), 4, 3, o); fclose(o); printf("neuronio %d: %zu trechos, %zu vertices, %zu faces\n", s, ts.size(), v.size(), t.size());
}
