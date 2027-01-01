// Cachos: cada fio é uma corrente de pontos elásticos (Verlet). A placa de vídeo enrola a mola em volta dela.
#include "base.h"
const int FIOS = 320, NOS = 14;
static float no[FIOS * NOS * 4];     // x, y, z, quanto o trecho está esticado (1 = repouso)
static float antes[FIOS * NOS * 3];
static float raizes[FIOS * 4];       // x, y, z da raiz e comprimento do fio
static float toque[FIOS];            // força do último toque, para o som e o brilho
static int n = 0;
static float relogio = 0;

EXPORTA(cachos_nos) float *cachos_nos() { return no; }
EXPORTA(cachos_raizes) float *cachos_raizes() { return raizes; }
EXPORTA(cachos_toque) float *cachos_toque() { return toque; }

EXPORTA(cachos_iniciar) void cachos_iniciar(int quantos) {
  n = quantos < FIOS ? quantos : FIOS;
  for (int i = 0; i < n; i++) {
    float *r = raizes + i * 4;
    for (int k = 0; k < NOS; k++) {
      float *p = no + (i * NOS + k) * 4, *a = antes + (i * NOS + k) * 3;
      // começam recolhidos no alto e caem: é a entrada da página
      p[0] = a[0] = r[0];
      p[1] = a[1] = r[1] - r[3] * 0.12f * k / (NOS - 1);
      p[2] = a[2] = r[2];
      p[3] = 0.2f;
    }
    toque[i] = 0;
  }
}

// um passo de dt segundos. (mx,my) é o cursor no mundo, (vx,vy) a velocidade dele, raio o alcance do pente
EXPORTA(cachos_passo) void cachos_passo(float dt, float mx, float my, float vx, float vy, float raio, float vento, float peso) {
  relogio += dt;
  const float atrito = 0.988f, g = -9.5f * peso * dt * dt;
  float vel = raiz(vx * vx + vy * vy);
  for (int i = 0; i < n; i++) {
    float *r = raizes + i * 4;
    float trecho = r[3] / (NOS - 1);
    float fase = r[0] * 0.55f + r[2] * 1.3f;
    float sopro = (seno(relogio * 0.9f + fase) + 0.5f * seno(relogio * 2.1f + fase * 2.3f)) * vento * dt * dt;
    float *p0 = no + i * NOS * 4, *a0 = antes + i * NOS * 3;
    p0[0] = r[0]; p0[1] = r[1]; p0[2] = r[2];
    float pegou = 0;
    for (int k = 1; k < NOS; k++) {
      float *p = p0 + k * 4, *a = a0 + k * 3, solto = (float)k / (NOS - 1);
      float dx = (p[0] - a[0]) * atrito, dy = (p[1] - a[1]) * atrito, dz = (p[2] - a[2]) * atrito;
      a[0] = p[0]; a[1] = p[1]; a[2] = p[2];
      p[0] += dx + sopro * (0.3f + solto);
      p[1] += dy + g;
      p[2] += dz + (r[2] - p[2]) * 6 * dt * dt;
      // o pente: empurra para fora do cursor e arrasta um pouco junto
      float ex = p[0] - mx, ey = p[1] - my, d2 = ex * ex + ey * ey;
      if (d2 < raio * raio) {
        float d = raiz(d2) + 1e-4f, f = 1 - d / raio;
        float empurra = f * f * (1.6f + vel * 0.55f) * dt;
        p[0] += ex / d * empurra * 2.4f + vx * f * dt * 0.3f;
        p[1] += ey / d * empurra * 0.7f + vy * f * dt * 0.18f;
        p[2] += f * empurra * (r[2] > 0 ? 0.8f : -0.8f);
        pegou = maior(pegou, f * menor(vel * 0.12f, 1));
      }
    }
    toque[i] = maior(toque[i] * 0.965f, pegou);
    // mola: o trecho cede quando puxado, mas volta
    for (int volta = 0; volta < 5; volta++) {
      for (int k = 1; k < NOS; k++) {
        float *p = p0 + (k - 1) * 4, *q = p0 + k * 4;
        float dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2];
        float d = raiz(dx * dx + dy * dy + dz * dz) + 1e-5f;
        float rigido = d > trecho ? 0.30f : 0.10f;
        float c = (d - trecho) / d * rigido;
        if (k == 1) { q[0] -= dx * c; q[1] -= dy * c; q[2] -= dz * c; }
        else {
          c *= 0.5f;
          p[0] += dx * c; p[1] += dy * c; p[2] += dz * c;
          q[0] -= dx * c; q[1] -= dy * c; q[2] -= dz * c;
        }
      }
      // rigidez de dobra: evita quinas
      for (int k = 2; k < NOS; k++) {
        float *p = p0 + (k - 2) * 4, *m = p0 + (k - 1) * 4, *q = p0 + k * 4;
        for (int e = 0; e < 3; e++) {
          float c = ((p[e] + q[e]) * 0.5f - m[e]) * 0.12f;
          m[e] += c; q[e] -= c * 0.5f;
        }
      }
    }
    for (int k = 0; k < NOS; k++) {
      float *p = p0 + k * 4, *q = k ? p - 4 : p + 4;
      float dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2];
      p[3] = raiz(dx * dx + dy * dy + dz * dz) / trecho;
    }
  }
}
