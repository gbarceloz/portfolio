// Fluido: o rastro do cursor. Uma grade pequena de velocidades que entorta a imagem final.
#include "base.h"
const int L = 96, A = 54, T = L * A;
static float u[T], v[T], u0[T], v0[T], pr[T], dv[T], saida[T * 4];
static float cor[T], cor0[T];
EXPORTA(fluido_saida) float *fluido_saida() { return saida; }

static inline float le(const float *f, float x, float y) {
  x = entre(x, 0.5f, L - 1.5f); y = entre(y, 0.5f, A - 1.5f);
  int i = (int)x, j = (int)y; float fx = x - i, fy = y - j; const float *q = f + j * L + i;
  return mistura(mistura(q[0], q[1], fx), mistura(q[L], q[L + 1], fx), fy);
}
// x, y de 0 a 1; dx, dy em telas por segundo
EXPORTA(fluido_passo) void fluido_passo(float dt, float x, float y, float dx, float dy, float raio) {
  float cx = x * L, cy = y * A, R = raio * A, forca = menor(1, dt * 14);
  for (int j = 0; j < A; j++) for (int i = 0; i < L; i++) {
    int k = j * L + i; float ex = i - cx, ey = j - cy, q = 1 - (ex * ex + ey * ey) / (R * R);
    if (q > 0) { q *= q * forca; u[k] += (dx * L - u[k]) * q; v[k] += (dy * A - v[k]) * q; cor[k] = menor(1, cor[k] + q * menor(1, raiz(dx * dx + dy * dy) * 0.9f)); }
  }
  for (int j = 1; j < A - 1; j++) for (int i = 1; i < L - 1; i++) {
    int k = j * L + i; dv[k] = -0.5f * (u[k + 1] - u[k - 1] + v[k + L] - v[k - L]); pr[k] *= 0.8f;
  }
  for (int r = 0; r < 14; r++) for (int j = 1; j < A - 1; j++) for (int i = 1; i < L - 1; i++) {
    int k = j * L + i; pr[k] = (dv[k] + pr[k - 1] + pr[k + 1] + pr[k - L] + pr[k + L]) * 0.25f;
  }
  for (int j = 1; j < A - 1; j++) for (int i = 1; i < L - 1; i++) {
    int k = j * L + i; u[k] -= 0.5f * (pr[k + 1] - pr[k - 1]); v[k] -= 0.5f * (pr[k + L] - pr[k - L]);
  }
  float some = 1 - 1.5f * dt, apaga = 1 - 1.9f * dt;
  for (int j = 0; j < A; j++) for (int i = 0; i < L; i++) {
    int k = j * L + i; float bx = i - u[k] * dt, by = j - v[k] * dt;
    u0[k] = le(u, bx, by) * some; v0[k] = le(v, bx, by) * some; cor0[k] = le(cor, bx, by) * apaga;
  }
  for (int k = 0; k < T; k++) {
    u[k] = u0[k]; v[k] = v0[k]; cor[k] = cor0[k];
    saida[k * 4] = u[k] / L; saida[k * 4 + 1] = v[k] / A; saida[k * 4 + 2] = cor[k]; saida[k * 4 + 3] = 1;
  }
}
