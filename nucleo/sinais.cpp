// Sinais: o pulso que percorre o grafo real da Fina. Dijkstra a partir das notas acesas; o tempo de chegada vai para a placa de vídeo.
#include "base.h"
const int NOTAS = 1400, LIGACOES = 30000;
static float pos[NOTAS * 3];
static u16 pontas[LIGACOES * 2];
static float chega[NOTAS];           // segundos até o pulso alcançar a nota
static u16 veio[NOTAS];              // de qual nota o pulso veio
static u32 inicio[NOTAS + 1];
static u16 vizinho[LIGACOES * 2];
static u32 monte[LIGACOES * 2 + NOTAS];
static float chave[LIGACOES * 2 + NOTAS];
static int nn = 0, nl = 0, tam = 0;

EXPORTA(sinais_pos) float *sinais_pos() { return pos; }
EXPORTA(sinais_pontas) u16 *sinais_pontas() { return pontas; }
EXPORTA(sinais_chega) float *sinais_chega() { return chega; }
EXPORTA(sinais_veio) u16 *sinais_veio() { return veio; }

EXPORTA(sinais_ligar) void sinais_ligar(int notas, int ligacoes) {
  nn = notas; nl = ligacoes;
  for (int i = 0; i <= nn; i++) inicio[i] = 0;
  for (int e = 0; e < nl * 2; e++) inicio[pontas[e] + 1]++;
  for (int i = 0; i < nn; i++) inicio[i + 1] += inicio[i];
  static u32 onde[NOTAS];
  for (int i = 0; i < nn; i++) { onde[i] = inicio[i]; chega[i] = 1e6f; }
  for (int e = 0; e < nl; e++) {
    u16 a = pontas[e * 2], b = pontas[e * 2 + 1];
    vizinho[onde[a]++] = b; vizinho[onde[b]++] = a;
  }
}

static void poe(float k, u32 x) {
  int i = tam++;
  while (i > 0) { int pai = (i - 1) >> 1; if (chave[pai] <= k) break; chave[i] = chave[pai]; monte[i] = monte[pai]; i = pai; }
  chave[i] = k; monte[i] = x;
}
static u32 tira(float *k) {
  u32 x = monte[0]; *k = chave[0];
  float uk = chave[--tam]; u32 ux = monte[tam];
  int i = 0;
  for (;;) {
    int f = i * 2 + 1; if (f >= tam) break;
    if (f + 1 < tam && chave[f + 1] < chave[f]) f++;
    if (chave[f] >= uk) break;
    chave[i] = chave[f]; monte[i] = monte[f]; i = f;
  }
  chave[i] = uk; monte[i] = ux;
  return x;
}

EXPORTA(sinais_limpar) void sinais_limpar() { tam = 0; for (int i = 0; i < nn; i++) { chega[i] = 1e6f; veio[i] = 65535; } }
EXPORTA(sinais_acender) void sinais_acender(int nota, float atraso) { if (nota >= 0 && nota < nn && atraso < chega[nota]) { chega[nota] = atraso; poe(atraso, nota); } }
// percorre até o limite de segundos e devolve quantas notas o pulso alcançou
EXPORTA(sinais_correr) int sinais_correr(float velocidade, float limite) {
  int quantas = 0;
  while (tam > 0) {
    float k; u32 a = tira(&k);
    if (k > chega[a] + 1e-5f) continue;
    quantas++;
    for (u32 e = inicio[a]; e < inicio[a + 1]; e++) {
      u16 b = vizinho[e];
      float x = pos[a * 3] - pos[b * 3], y = pos[a * 3 + 1] - pos[b * 3 + 1], z = pos[a * 3 + 2] - pos[b * 3 + 2];
      float q = k + 0.10f + raiz(x * x + y * y + z * z) / velocidade;
      if (q < chega[b] && q < limite) { chega[b] = q; veio[b] = (u16)a; poe(q, b); }
    }
  }
  return quantas;
}

// nota mais perto do cursor na tela (m = matriz de projeção por colunas), ou -1
static float matriz[16];
EXPORTA(sinais_matriz) float *sinais_matriz() { return matriz; }
EXPORTA(sinais_perto) int sinais_perto(float cx, float cy, float aspecto, float alcance) {
  int melhor = -1; float nota = alcance * alcance;
  const float *m = matriz;
  for (int i = 0; i < nn; i++) {
    float x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    float w = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (w < 0.08f) continue;
    float sx = ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w - cx) * aspecto, sy = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w - cy;
    float d = (sx * sx + sy * sy) * (1 + w * 0.04f);
    if (d < nota) { nota = d; melhor = i; }
  }
  return melhor;
}
