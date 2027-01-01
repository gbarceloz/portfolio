// Córtex: constrói a superfície do cérebro com giros e sulcos. Roda uma vez, fora do navegador.
//  1. volume: hemisférios, lobos temporais, cerebelo e tronco como distâncias com sinal, unidas com suavidade
//  2. malha: redes de superfície sobre uma grade
//  3. dobras: equação de Swift-Hohenberg resolvida sobre a malha, que forma o labirinto de giros sem repetição
//  4. relevo: os sulcos afundam e os giros arredondam; o cerebelo ganha folhas finas
// uso: cortex saida.bin   (n, m, [x y z dobra parte]*n, [a b c]*m)
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <random>
#include <unordered_map>
#include <vector>
using namespace std;
struct V { float x, y, z; };
static V op(V a, V b, float k) { return {a.x + b.x * k, a.y + b.y * k, a.z + b.z * k}; }
static float d(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V vet(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static V uni(V a) { float l = sqrtf(d(a, a)) + 1e-12f; return {a.x / l, a.y / l, a.z / l}; }

// eixo z: frente (+) e nuca (-); y: alto; x: lados
static float elip(V p, V c, V r) { V q{(p.x - c.x) / r.x, (p.y - c.y) / r.y, (p.z - c.z) / r.z}, g{q.x / r.x, q.y / r.y, q.z / r.z}; float k = sqrtf(d(q, q)); return k * (k - 1) / (sqrtf(d(g, g)) + 1e-6f); }
static float une(float a, float b, float k) { float h = max(k - fabsf(a - b), 0.f) / k; return min(a, b) - h * h * k * .25f; }
static float tira(float a, float b, float k) { return -une(-a, b, k); }
static float cerebro(V p) {
  V q{fabsf(p.x), p.y, p.z};
  float h = elip(q, {.50f, .16f, -.05f}, {.66f, .84f, 1.38f});          // corpo do hemisfério
  h = une(h, elip(q, {.44f, .10f, .86f}, {.54f, .66f, .74f}), .30f);     // frontal
  h = une(h, elip(q, {.42f, .06f, -1.02f}, {.50f, .56f, .62f}), .28f);   // occipital
  h = max(h, -(p.y + .44f + .10f * cosf(p.z * 1.6f)) * .9f);             // base achatada
  float t = elip(q, {.80f, -.42f, .16f}, {.34f, .33f, .88f});            // temporal
  t = une(t, elip(q, {.74f, -.44f, .74f}, {.30f, .28f, .34f}), .16f);
  h = tira(h, elip(q, {1.16f, -.14f, .46f}, {.24f, .07f, .62f}), .10f);  // fissura de Sylvius
  h = une(h, t, .07f);
  return max(h, .022f + .05f * max(0.f, .25f - p.y) - q.x);              // fenda entre os hemisférios
}
static float cerebelo(V p) {
  V q{fabsf(p.x), p.y, p.z};
  return une(elip(q, {.40f, -.74f, -.98f}, {.48f, .30f, .46f}), elip(p, {0, -.72f, -1.0f}, {.26f, .30f, .40f}), .12f);
}
static float tronco(V p) {
  float t = (p.y + .35f) / -1.15f, r = .17f + .07f * expf(-powf((t - .32f) / .17f, 2)) - .05f * t; V c{0, p.y, -.42f - .20f * t};
  float l = hypotf(p.x, p.z - c.z) - r; return max(l, max(-1.62f - p.y, p.y + .30f)) * .8f;
}
static float mundo(V p) { return min(cerebro(p), min(cerebelo(p), une(tronco(p), 9.f, .01f))); }

int main(int, char **av) {
  const float P = .0225f; const V de{-1.55f, -1.75f, -1.95f}; const int X = 3.1f / P, Y = 3.1f / P, Z = 4.0f / P;
  vector<float> g((size_t)(X + 1) * (Y + 1) * (Z + 1)); auto id = [&](int i, int j, int k) { return ((size_t)k * (Y + 1) + j) * (X + 1) + i; };
  for (int k = 0; k <= Z; k++) for (int j = 0; j <= Y; j++) for (int i = 0; i <= X; i++) g[id(i, j, k)] = mundo({de.x + i * P, de.y + j * P, de.z + k * P});
  // redes de superfície
  vector<V> v; vector<array<uint32_t, 3>> f; vector<int> cel(g.size(), -1);
  for (int k = 0; k < Z; k++) for (int j = 0; j < Y; j++) for (int i = 0; i < X; i++) {
    float c[8]; int m = 0; for (int q = 0; q < 8; q++) { c[q] = g[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) m |= 1 << q; }
    if (!m || m == 255) continue; V s{0, 0, 0}; int n = 0;
    for (int a = 0; a < 8; a++) for (int e = 0; e < 3; e++) { int b = a | 1 << e; if (a == b || (c[a] < 0) == (c[b] < 0)) continue; float t = c[a] / (c[a] - c[b]); V A{float(a & 1), float(a >> 1 & 1), float(a >> 2)}, B{float(b & 1), float(b >> 1 & 1), float(b >> 2)}; s = op(s, op(A, {B.x - A.x, B.y - A.y, B.z - A.z}, t), 1); n++; }
    cel[id(i, j, k)] = v.size(); v.push_back({de.x + (i + s.x / n) * P, de.y + (j + s.y / n) * P, de.z + (k + s.z / n) * P});
  }
  auto quad = [&](int a, int b, int c, int e, bool inv) { if (a < 0 || b < 0 || c < 0 || e < 0) return; if (inv) swap(b, e); f.push_back({(uint32_t)a, (uint32_t)b, (uint32_t)c}); f.push_back({(uint32_t)a, (uint32_t)c, (uint32_t)e}); };
  for (int k = 1; k < Z; k++) for (int j = 1; j < Y; j++) for (int i = 1; i < X; i++) {
    bool o = g[id(i, j, k)] < 0;
    if (o != (g[id(i + 1, j, k)] < 0)) quad(cel[id(i, j - 1, k - 1)], cel[id(i, j, k - 1)], cel[id(i, j, k)], cel[id(i, j - 1, k)], !o);
    if (o != (g[id(i, j + 1, k)] < 0)) quad(cel[id(i - 1, j, k - 1)], cel[id(i - 1, j, k)], cel[id(i, j, k)], cel[id(i, j, k - 1)], !o);
    if (o != (g[id(i, j, k + 1)] < 0)) quad(cel[id(i - 1, j - 1, k)], cel[id(i, j - 1, k)], cel[id(i, j, k)], cel[id(i - 1, j, k)], !o);
  }
  const int n = v.size(); vector<vector<int>> viz(n); for (auto &t : f) for (int e = 0; e < 3; e++) { viz[t[e]].push_back(t[(e + 1) % 3]); viz[t[(e + 1) % 3]].push_back(t[e]); }
  for (auto &x : viz) { sort(x.begin(), x.end()); x.erase(unique(x.begin(), x.end()), x.end()); }
  auto alisar = [&](int voltas, float k) { vector<V> w(n); while (voltas--) { for (int s = 0; s < 2; s++) { float q = s ? -k * 1.03f : k; for (int i = 0; i < n; i++) { V m{0, 0, 0}; for (int b : viz[i]) m = op(m, v[b], 1.f / viz[i].size()); w[i] = op(v[i], {m.x - v[i].x, m.y - v[i].y, m.z - v[i].z}, q); } v.swap(w); } } };
  alisar(6, .5f);
  vector<V> N(n); auto normais = [&] { fill(N.begin(), N.end(), V{0, 0, 0}); for (auto &t : f) { V c = vet(op(v[t[1]], v[t[0]], -1), op(v[t[2]], v[t[0]], -1)); for (int e : t) N[e] = op(N[e], c, 1); } for (auto &x : N) x = uni(x); }; normais();
  vector<int> parte(n); for (int i = 0; i < n; i++) { float a = cerebro(v[i]), b = cerebelo(v[i]), c = tronco(v[i]); parte[i] = a < b && a < c ? 0 : b < c ? 1 : 2; }

  // dobras: u_t = r u - (1 + L²∇²)² u + b u² - u³, com pesos uniformes na malha. L é a largura do giro.
  mt19937 gen(11); normal_distribution<float> al(0, .12f); vector<float> u(n), a1(n), a2(n); for (auto &x : u) x = al(gen);
  const float onda = .188f, kl = powf(onda / 6.2832f / P, 2);   // distância entre dois giros vizinhos
  vector<float> lg(n), ru(n); for (int i = 0; i < n; i++) { V q = v[i]; float a = sinf(q.z * 2.3f + q.x * 1.7f + 1) * sinf(q.y * 2.9f - q.z * 1.1f), b = sinf(q.x * 6.1f + q.y * 4.3f) * sinf(q.z * 5.3f - q.y * 3.7f + 2); lg[i] = kl * (1 + .20f * a + .12f * b); ru[i] = .16f * sinf(q.x * 13 + sinf(q.z * 9)) * sinf(q.y * 12 + q.z * 11); }
  auto lap = [&](const vector<float> &x, vector<float> &r) { for (int i = 0; i < n; i++) { float s = 0; for (int b : viz[i]) s += x[b]; r[i] = s * 4 / viz[i].size() - 4 * x[i]; } };
  for (int t = 0; t < 7000; t++) {
    lap(u, a1); for (int i = 0; i < n; i++) a1[i] = u[i] + lg[i] * a1[i]; lap(a1, a2);
    for (int i = 0; i < n; i++) { float q = a1[i] + lg[i] * a2[i]; u[i] = clamp(u[i] + 1.5f / powf(8 * kl * 1.33f - 1, 2) * (.55f * u[i] - q + .32f * u[i] * u[i] - u[i] * u[i] * u[i] + ru[i] * .5f), -2.f, 2.f); }
  }
  vector<float> ord(u); nth_element(ord.begin(), ord.begin() + n * .95, ord.end()); float mx = ord[n * .95]; nth_element(ord.begin(), ord.begin() + n * .05, ord.end()); float mn = ord[n * .05]; printf("u %.3f %.3f  vertices %d  faces %zu\n", mn, mx, n, f.size());
  vector<float> dobra(n); vector<V> w(v);
  for (int i = 0; i < n; i++) {
    float q = clamp((u[i] - mn) / (mx - mn), 0.f, 1.f);
    // giro largo e redondo, sulco estreito e fundo
    float s = parte[i] == 0 ? powf(sinf(min(1.f, q * 1.25f) * 1.5708f), 1.3f) : 1;
    float fundo = .088f * min(1.f, max(0.f, (fabsf(v[i].x) - .03f) * 9));
    if (parte[i] == 1) { float e = v[i].y * 1.0f + (v[i].z + 1) * .35f * (v[i].z < -1 ? 1 : -.2f) + .04f * fabsf(v[i].x); s = .5f + .5f * sinf(e * 105); s = sqrtf(s); fundo = .026f; }
    if (parte[i] == 2) { s = 1; }
    dobra[i] = s; w[i] = op(v[i], N[i], (s - .62f) * fundo);
  }
  v.swap(w); alisar(1, .35f);
  FILE *o = fopen(av[1], "wb"); uint32_t c[2] = {(uint32_t)n, (uint32_t)f.size()}; fwrite(c, 4, 2, o);
  for (int i = 0; i < n; i++) { float q[5] = {v[i].x, v[i].y, v[i].z, dobra[i], (float)parte[i]}; fwrite(q, 4, 5, o); } for (auto &t : f) fwrite(t.data(), 4, 3, o); fclose(o);
}
