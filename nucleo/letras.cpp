// Letras: corpos rígidos em 2D. Cada letra é um punhado de círculos presos entre si; o contato é resolvido por posição.
#include "base.h"
const int CORPOS = 24, BOLAS = 420;
struct Corpo { float x, y, a, vx, vy, va, px, py, pa, im, ii; int de, ate; float casa, piso, ov; };
static Corpo c[CORPOS];
static float bola[BOLAS * 3];        // x, y, raio no desenho da letra
static float estado[CORPOS * 4];     // x, y, ângulo, força da última batida
static float mundo[BOLAS * 2];
static int dono[BOLAS];
static int nc = 0, nb = 0;
static float esq, dir, chao, teto;
static int pega = -1; static float gx, gy, alvoX, alvoY;

EXPORTA(letras_bolas) float *letras_bolas() { return bola; }
EXPORTA(letras_estado) float *letras_estado() { return estado; }
EXPORTA(letras_limpar) void letras_limpar() { nc = nb = 0; pega = -1; }
EXPORTA(letras_caixa) void letras_caixa(float e, float d, float b, float t) { esq = e; dir = d; chao = b; teto = t; }
EXPORTA(letras_nova) void letras_nova(int bolas, float x, float y, float a, float massa, float inercia, float piso) {
  Corpo &k = c[nc];
  k = {x, y, a, 0, 0, 0, x, y, a, 1 / massa, 1 / inercia, nb, nb + bolas, x, piso};
  for (int i = nb; i < nb + bolas; i++) dono[i] = nc;
  nb += bolas; nc++;
}
EXPORTA(letras_pegar) int letras_pegar(float x, float y) {
  pega = -1; float melhor = 1e9f;
  for (int i = 0; i < nb; i++) {
    float dx = mundo[i * 2] - x, dy = mundo[i * 2 + 1] - y, d = dx * dx + dy * dy, r = bola[i * 3 + 2] * 1.5f;
    if (d < r * r && d < melhor) { melhor = d; pega = dono[i]; }
  }
  if (pega >= 0) {
    Corpo &k = c[pega]; float s = seno(-k.a), o = cosseno(-k.a), dx = x - k.x, dy = y - k.y;
    gx = o * dx - s * dy; gy = s * dx + o * dy; alvoX = x; alvoY = y;
  }
  return pega;
}
EXPORTA(letras_arrastar) void letras_arrastar(float x, float y) { alvoX = x; alvoY = y; }
EXPORTA(letras_soltar) void letras_soltar() { pega = -1; }
EXPORTA(letras_empurrao) void letras_empurrao(float x, float y, float f) {
  for (int i = 0; i < nc; i++) {
    float dx = c[i].x - x, dy = c[i].y - y, d = raiz(dx * dx + dy * dy) + 0.2f;
    float q = f / (0.6f + d * d * 0.25f);
    c[i].vx += dx / d * q; c[i].vy += abs1(dy / d * q) * 0.6f + q * 0.7f; c[i].va += (dx > 0 ? -1 : 1) * q * 0.35f;
  }
}

static inline void mover(Corpo &k, float rx, float ry, float ix, float iy) {
  k.x += ix * k.im; k.y += iy * k.im; k.a += (rx * iy - ry * ix) * k.ii;
}
static inline float inversa(const Corpo &k, float rx, float ry, float nx, float ny) { float r = rx * ny - ry * nx; return k.im + r * r * k.ii; }

static void parede(Corpo &k, int i, float nx, float ny, float fundo, float h) {
  if (fundo <= 0) return;
  float r = bola[i * 3 + 2], rx = mundo[i * 2] - nx * r - k.x, ry = mundo[i * 2 + 1] - ny * r - k.y;
  float l = fundo / inversa(k, rx, ry, nx, ny) * 0.8f;
  mover(k, rx, ry, nx * l, ny * l);
  // atrito de posição: segura o escorregão
  float vx = (k.x - k.px) - (k.a - k.pa) * ry, vy = (k.y - k.py) + (k.a - k.pa) * rx;
  float vt = vx * -ny + vy * nx, tx = -ny, ty = nx;
  float lt = entre(-vt / inversa(k, rx, ry, tx, ty), -l * 0.5f, l * 0.5f);
  mover(k, rx, ry, tx * lt, ty * lt);
  estado[dono[i] * 4 + 3] = maior(estado[dono[i] * 4 + 3], menor(1, fundo / h * 0.09f));
}

EXPORTA(letras_passo) void letras_passo(float dt, float gravidadeX, float gravidadeY) {
  const int fatias = 6; float h = dt / fatias;
  for (int i = 0; i < nc; i++) estado[i * 4 + 3] *= 0.94f;
  for (int f = 0; f < fatias; f++) {
    float pressa = 0;
    for (int i = 0; i < nc; i++) {
      Corpo &k = c[i];
      k.px = k.x; k.py = k.y; k.pa = k.a;
      k.vx += gravidadeX * h; k.vy += gravidadeY * h;
      // joão-bobo: a letra tende a voltar de pé, então a frase sempre se recompõe
      if (i != pega) { k.va -= (seno(k.a) * 70 + k.va * 5) * h; k.vx += ((k.casa - k.x) * 14 - k.vx * 2.2) * h; }
      k.x += k.vx * h; k.y += k.vy * h; k.a += k.va * h;
      k.ov = raiz(k.vx * k.vx + k.vy * k.vy); pressa = maior(pressa, k.ov);
    }
    if (pega >= 0) {
      Corpo &k = c[pega]; float s = seno(k.a), o = cosseno(k.a), rx = o * gx - s * gy, ry = s * gx + o * gy;
      float dx = alvoX - k.x - rx, dy = alvoY - k.y - ry;
      float w = k.im + (rx * rx + ry * ry) * k.ii * 0.5f;
      mover(k, rx, ry, dx / w * 0.12f, dy / w * 0.12f);
    }
    for (int i = 0; i < nc; i++) {
      float s = seno(c[i].a), o = cosseno(c[i].a);
      for (int b = c[i].de; b < c[i].ate; b++) {
        mundo[b * 2] = c[i].x + o * bola[b * 3] - s * bola[b * 3 + 1];
        mundo[b * 2 + 1] = c[i].y + s * bola[b * 3] + o * bola[b * 3 + 1];
      }
    }
    for (int i = 0; i < nb; i++) {
      Corpo &k = c[dono[i]]; float r = bola[i * 3 + 2];
      parede(k, i, 0, 1, chao + k.piso - (mundo[i * 2 + 1] - r), h);
      parede(k, i, 1, 0, esq - (mundo[i * 2] - r), h);
      parede(k, i, -1, 0, mundo[i * 2] + r - dir, h);
      if (pega == dono[i]) parede(k, i, 0, -1, mundo[i * 2 + 1] + r - teto, h);
    }
    for (int a = 0; a < nc; a++) for (int b = a + 1; b < nc; b++) {
      float lx = c[a].x - c[b].x, ly = c[a].y - c[b].y;
      if (lx * lx + ly * ly > 12) continue;
      for (int i = c[a].de; i < c[a].ate; i++) for (int j = c[b].de; j < c[b].ate; j++) {
      float dx = mundo[j * 2] - mundo[i * 2], dy = mundo[j * 2 + 1] - mundo[i * 2 + 1], r = bola[i * 3 + 2] + bola[j * 3 + 2], d2 = dx * dx + dy * dy;
      if (d2 >= r * r || d2 < 1e-8f) continue;
      float d = raiz(d2), nx = dx / d, ny = dy / d, fundo = r - d;
      Corpo &A = c[dono[i]], &B = c[dono[j]];
      float ax = mundo[i * 2] + nx * bola[i * 3 + 2] - A.x, ay = mundo[i * 2 + 1] + ny * bola[i * 3 + 2] - A.y;
      float bx = mundo[j * 2] - nx * bola[j * 3 + 2] - B.x, by = mundo[j * 2 + 1] - ny * bola[j * 3 + 2] - B.y;
      float l = fundo / (inversa(A, ax, ay, nx, ny) + inversa(B, bx, by, nx, ny)) * 0.55f;
      mover(A, ax, ay, -nx * l, -ny * l); mover(B, bx, by, nx * l, ny * l);
      float tx = -ny, ty = nx;
      float va = ((A.x - A.px) - (A.a - A.pa) * ay) * tx + ((A.y - A.py) + (A.a - A.pa) * ax) * ty;
      float vb = ((B.x - B.px) - (B.a - B.pa) * by) * tx + ((B.y - B.py) + (B.a - B.pa) * bx) * ty;
      float lt = entre((va - vb) / (inversa(A, ax, ay, tx, ty) + inversa(B, bx, by, tx, ty)), -l * 0.12f, l * 0.12f);
      mover(A, ax, ay, -tx * lt, -ty * lt); mover(B, bx, by, tx * lt, ty * lt);
      }
    }
    for (int i = 0; i < nc; i++) {
      Corpo &k = c[i];
float desce = k.vy;
      k.vx = (k.x - k.px) / h; k.vy = (k.y - k.py) / h; k.va = entre((k.a - k.pa) / h, -14, 14) * 0.997f;
      // desencostar duas letras não pode dar impulso: a saída nunca é mais rápida que a chegada, e quica só um pouco
      float v = raiz(k.vx * k.vx + k.vy * k.vy), teto = i == pega ? 40 : maior(k.ov, pressa * 0.7f) + 0.2f;
      if (desce < -1 && k.vy > 0) k.vy *= 0.22f;
      if (v > teto) { k.vx *= teto / v; k.vy *= teto / v; }
    }
  }
  for (int i = 0; i < nc; i++) { estado[i * 4] = c[i].x; estado[i * 4 + 1] = c[i].y; estado[i * 4 + 2] = c[i].a; }
}
