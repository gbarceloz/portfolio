// Multidão: 35 mil pessoas inscritas, um ponto para cada. A rolagem separa as 200 e depois uma.
#include "base.h"
const int GENTE = 35000, ESCOLHIDOS = 200;
static float p[GENTE * 4];           // x, y, z, brilho
static float v[GENTE * 3];
static float casa[GENTE * 3];        // lugar na multidão
static float fim[ESCOLHIDOS * 3];    // lugar na roda dos 200
static float acaso[GENTE];
static float t = 0;
static int n = 0, ativos = 0;

EXPORTA(multidao_pontos) float *multidao_pontos() { return p; }
EXPORTA(multidao_fim) float *multidao_fim() { return fim; }

EXPORTA(multidao_iniciar) void multidao_iniciar(int quantos) {
  n = ativos = quantos < GENTE ? quantos : GENTE;
  Sorte s = {2026u};
  for (int i = 0; i < n; i++) {
    // girassol: espalha sem buracos nem fileiras. Os escolhidos ficam sorteados no meio dos outros.
    float k = i < ESCOLHIDOS ? s.um() * n * 0.6f : (float)i;
    float raio = raiz((k + 0.5f) / n) * 34, ang = k * 2.39996323f;
    ang -= 6.2831853f * __builtin_floorf(ang / 6.2831853f);
    casa[i * 3] = raio * cosseno(ang) + s.dois() * 0.06f;
    casa[i * 3 + 2] = raio * seno(ang) + s.dois() * 0.06f;
    casa[i * 3 + 1] = 0;
    acaso[i] = s.um();
    p[i * 4] = casa[i * 3]; p[i * 4 + 1] = -3; p[i * 4 + 2] = casa[i * 3 + 2]; p[i * 4 + 3] = 1;
    v[i * 3] = v[i * 3 + 1] = v[i * 3 + 2] = 0;
  }
}

// quantos continuam sendo calculados: os escolhidos são sempre os primeiros
EXPORTA(multidao_ativos) void multidao_ativos(int q) { ativos = q < n ? q : n; }

// separa 0..1: os outros afundam; roda 0..1: os 200 sobem; um 0..1: sobra um
EXPORTA(multidao_passo) void multidao_passo(float dt, float separa, float roda, float um, float mx, float mz, float forca) {
  t += dt;
  float amortece = 1 - 5.5f * dt;
  for (int i = 0; i < ativos; i++) {
    float *a = p + i * 4, *w = v + i * 3, *c = casa + i * 3, r = acaso[i];
    bool e = i < ESCOLHIDOS;
    float onda = seno(c[0] * 0.35f + t * 1.6f) * seno(c[2] * 0.3f - t * 1.1f);
    float pulo = maior(0, seno(t * (4 + r * 3) + r * 40)) * 0.16f;
    float ax = c[0], ay = onda * 0.35f + pulo, az = c[2], brilho = 0.55f + r * 0.45f, mola = 20;
    if (e) {
      float s = suave(r * 0.4f, 0.6f + r * 0.4f, roda);
      float *f = fim + i * 3;
      ax = mistura(ax, f[0], s); ay = mistura(ay, f[1], s); az = mistura(az, f[2], s);
      ay += seno(s * 3.14159f) * 2.5f;
      brilho = mistura(brilho, 1, separa) * (i == 0 ? 1 : 1 - um * 0.82f);
      if (i == 0) { ax = mistura(ax, 0, um); ay = mistura(ay, 5.2f, um); az = mistura(az, 7, um); }
      mola = 26;
    } else {
      // afundam em anel, de fora para dentro
      float d = raiz(c[0] * c[0] + c[2] * c[2]) / 34;
      float s = suave(0, 0.35f, separa * 1.35f - (1 - d));
      ay -= s * (3 + r * 9);
      brilho *= 1 - s;
    }
    float dx = a[0] - mx, dz = a[2] - mz, d2 = dx * dx + dz * dz;
    if (d2 < 9 && forca > 0) {
      float q = (1 - d2 / 9); q *= q * forca;
      ay += q * 1.6f;
      w[0] += dx * q * 14 * dt; w[2] += dz * q * 14 * dt;
    }
    w[0] = (w[0] + (ax - a[0]) * mola * dt) * amortece;
    w[1] = (w[1] + (ay - a[1]) * mola * dt) * amortece;
    w[2] = (w[2] + (az - a[2]) * mola * dt) * amortece;
    a[0] += w[0] * dt; a[1] += w[1] * dt; a[2] += w[2] * dt;
    a[3] += (brilho - a[3]) * menor(1, 6 * dt);
  }
}
