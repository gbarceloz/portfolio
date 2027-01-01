// Impulsos: uma rede de neurônios que acumula carga e dispara. Cada disparo manda impulsos pelas fibras; quem recebe carga demais dispara também.
#include "base.h"
EXPORTA(sinais_pontas) u16 *sinais_pontas();
EXPORTA(fibras_quais) u16 *fibras_quais();
EXPORTA(fibras_fio) float *fibras_fio();
const int NOTAS = 1400, FIBRAS = 30000, MAX = 2400, PONTOS = 16;
static float carga[NOTAS], brilho[NOTAS], pausa[NOTAS];
static u32 inicio[NOTAS + 1]; static u16 sai[FIBRAS * 2];
static u16 qual[MAX]; static float onde[MAX], veloz[MAX], forca[MAX]; static bool volta[MAX];
static float saida[MAX * 4];         // fibra, posição 0..1, força, sentido
static int nn = 0, nf = 0, vivos = 0; static Sorte s = {991u};
EXPORTA(impulsos_brilho) float *impulsos_brilho() { return brilho; }
EXPORTA(impulsos_saida) float *impulsos_saida() { return saida; }

EXPORTA(impulsos_ligar) void impulsos_ligar(int notas, int fibras) {
  nn = notas; nf = fibras; vivos = 0; const u16 *pt = sinais_pontas(), *q = fibras_quais(); static u32 pos[NOTAS];
  for (int i = 0; i <= nn; i++) inicio[i] = 0;
  for (int f = 0; f < nf; f++) { inicio[pt[q[f] * 2] + 1]++; inicio[pt[q[f] * 2 + 1] + 1]++; }
  for (int i = 0; i < nn; i++) { inicio[i + 1] += inicio[i]; pos[i] = inicio[i]; carga[i] = s.um() * .6f; brilho[i] = pausa[i] = 0; }
  for (int f = 0; f < nf; f++) { sai[pos[pt[q[f] * 2]]++] = (u16)f; sai[pos[pt[q[f] * 2 + 1]]++] = (u16)f; }
}
EXPORTA(impulsos_estimular) void impulsos_estimular(int nota, float q) { if (nota >= 0 && nota < nn) carga[nota] += q; }

static void disparar(int i, int ramos) {
  brilho[i] = 1; carga[i] = 0; pausa[i] = .55f + s.um() * .5f; const u16 *pt = sinais_pontas(), *q = fibras_quais(); const float *fio = fibras_fio();
  int n = inicio[i + 1] - inicio[i]; if (!n) return;
  for (int k = 0; k < ramos && vivos < MAX; k++) {
    int f = sai[inicio[i] + (u32)(s.um() * n)]; float l = fio[f * PONTOS * 4 + (PONTOS - 1) * 4 + 3];
    qual[vivos] = (u16)f; onde[vivos] = 0; veloz[vivos] = (.85f + s.um() * .6f) / maior(l, .12f); forca[vivos] = .55f + s.um() * .45f; volta[vivos] = pt[q[f] * 2] != i; vivos++;
  }
}
// animo: quanta atividade espontânea; devolve quantos impulsos estão correndo
EXPORTA(impulsos_passo) int impulsos_passo(float dt, float animo, int ramos) {
  const u16 *pt = sinais_pontas(), *q = fibras_quais(); float esquece = 1 - .55f * dt, apaga = 1 - 2.6f * dt;
  for (float k = animo * nn * dt * .9f + s.um(); k >= 1; k--) carga[(int)(s.um() * nn)] += .45f;
  for (int i = 0; i < nn; i++) { carga[i] *= esquece; brilho[i] *= apaga; pausa[i] -= dt; if (carga[i] > 1 && pausa[i] <= 0) disparar(i, ramos); }
  for (int k = 0; k < vivos;) {
    onde[k] += veloz[k] * dt;
    if (onde[k] >= 1) { int f = qual[k], alvo = pt[q[f] * 2 + (volta[k] ? 0 : 1)]; carga[alvo] += .15f * forca[k]; brilho[alvo] = maior(brilho[alvo], .35f); vivos--; qual[k] = qual[vivos]; onde[k] = onde[vivos]; veloz[k] = veloz[vivos]; forca[k] = forca[vivos]; volta[k] = volta[vivos]; continue; }
    float *o = saida + k * 4, p = onde[k]; o[0] = qual[k]; o[1] = volta[k] ? 1 - p : p; o[2] = forca[k] * suave(0, .06f, p) * suave(1, .94f, p); o[3] = volta[k] ? -1 : 1; k++;
  }
  return vivos;
}
