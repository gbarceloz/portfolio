// Arruma as notas do Segundo Cérebro num volume em forma de cérebro. Roda uma vez, fora do navegador.
// entrada: n m, depois n linhas "área", depois m linhas "a b". saída: n linhas "x y z".
#include <cmath>
#include <cstdio>
#include <random>
#include <vector>
using namespace std;
struct V { double x, y, z; };
// distância aproximada até a casca: negativa dentro
static double casca(const V &p, V &n) {
  double lado = p.x >= 0 ? 1 : -1;
  V c{lado * 0.52, 0.12, 0.0}; double ax = 1.0, ay = 1.12, az = 1.62;
  double X = (p.x - c.x) / ax, Y = (p.y - c.y) / ay, Z = (p.z - c.z) / az;
  if (Y < 0) Y *= 1.45;
  double r = sqrt(X * X + Y * Y + Z * Z);
  n = {X / ax, Y / ay, Z / az}; double l = sqrt(n.x * n.x + n.y * n.y + n.z * n.z) + 1e-9; n = {n.x / l, n.y / l, n.z / l};
  // sulcos
  double s = 0.05 * sin(p.x * 7 + sin(p.z * 5) * 1.6) * sin(p.y * 7 + p.z * 4);
  double d1 = r - 1 + s;
  V q{p.x, p.y + 0.80, p.z + 1.0}; double rc = sqrt(q.x * q.x / 0.64 + q.y * q.y / 0.2 + q.z * q.z / 0.3);
  double d2 = rc - 1;
  if (d2 < d1) { double m = sqrt(q.x * q.x + q.y * q.y + q.z * q.z) + 1e-9; n = {q.x / m, q.y / m, q.z / m}; return d2 * 0.5; }
  return d1;
}
int main() {
  int n, m; if (scanf("%d %d", &n, &m) != 2) return 1;
  vector<int> area(n); for (auto &a : area) if (scanf("%d", &a) != 1) return 1;
  vector<pair<int, int>> e(m); vector<double> grau(n, 1);
  for (auto &p : e) { if (scanf("%d %d", &p.first, &p.second) != 2) return 1; grau[p.first]++; grau[p.second]++; }
  mt19937 g(7); normal_distribution<double> N(0, 1);
  // cada área ganha uma região do cérebro
  V onde[16] = {{0,0,0},{0.95,0.35,1.1},{-0.95,0.4,1.1},{1.15,0.35,0.15},{-1.15,0.3,0.2},{0.85,-0.35,0.75},{-0.7,1.0,-0.2},{0.7,1.0,-0.2},{-1.0,0.25,-0.95},{1.05,0.1,-0.9},{0.3,0.15,0.0},{-0.35,0.75,0.75},{-0.85,-0.4,0.7},{0.0,-0.95,-1.0},{0.35,0.75,0.8},{-0.3,0.1,-0.1}};
  vector<V> p(n), f(n);
  for (int i = 0; i < n; i++) { V a = onde[area[i] % 16]; p[i] = {a.x + N(g) * .25, a.y + N(g) * .25, a.z + N(g) * .25}; }
  for (int t = 0; t < 420; t++) {
    double calor = 0.05 * (1 - t / 420.0) + 0.002;
    for (auto &v : f) v = {0, 0, 0};
    for (int i = 0; i < n; i++) for (int j = i + 1; j < n; j++) {
      double x = p[i].x - p[j].x, y = p[i].y - p[j].y, z = p[i].z - p[j].z, d = x * x + y * y + z * z + 1e-4;
      if (d > 0.5) continue; double q = 0.0030 / d; f[i].x += x * q; f[i].y += y * q; f[i].z += z * q; f[j].x -= x * q; f[j].y -= y * q; f[j].z -= z * q;
    }
    for (auto &k : e) { V &a = p[k.first], &b = p[k.second]; double q = 0.16 / sqrt(grau[k.first] * grau[k.second]); double x = b.x - a.x, y = b.y - a.y, z = b.z - a.z; f[k.first].x += x * q; f[k.first].y += y * q; f[k.first].z += z * q; f[k.second].x -= x * q; f[k.second].y -= y * q; f[k.second].z -= z * q; }
    for (int i = 0; i < n; i++) {
      V a = onde[area[i] % 16]; f[i].x += (a.x - p[i].x) * .09; f[i].y += (a.y - p[i].y) * .09; f[i].z += (a.z - p[i].z) * .09;
      double l = sqrt(f[i].x * f[i].x + f[i].y * f[i].y + f[i].z * f[i].z) + 1e-9, s = min(calor, l) / l; p[i].x += f[i].x * s; p[i].y += f[i].y * s; p[i].z += f[i].z * s;
      V nn; double d = casca(p[i], nn);
      if (d > -0.02) { p[i].x -= nn.x * (d + .02); p[i].y -= nn.y * (d + .02); p[i].z -= nn.z * (d + .02); }
      // puxa um pouco para a casca: o desenho lê melhor de fora
      else if (i % 4) { p[i].x += nn.x * 0.02; p[i].y += nn.y * 0.02; p[i].z += nn.z * 0.02; }
      if (fabs(p[i].x) < 0.05 + 0.05 * ((i * 37) % 11) / 11.0) p[i].x += p[i].x >= 0 ? 0.01 : -0.01;
    }
  }
  for (auto &v : p) printf("%.4f %.4f %.4f\n", v.x, v.y, v.z);
}
