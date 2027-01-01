// Fibras: traça cada ligação da Fina como uma fibra nervosa. As curtas fazem um U logo abaixo do córtex; as longas entram em feixes
// pela substância branca; as que trocam de hemisfério atravessam o corpo caloso; as do cerebelo passam pelo pedúnculo.
#include "base.h"
EXPORTA(sinais_pos) float *sinais_pos();
EXPORTA(sinais_pontas) u16 *sinais_pontas();
const int NOTAS = 1400, FIBRAS = 30000, PONTOS = 16;
static float normal[NOTAS * 3];
static unsigned char area[NOTAS];
static u16 quais[FIBRAS];            // ligação de cada fibra (em aparelho leve, só uma parte)
static float fio[FIBRAS * PONTOS * 4 + 4096]; // x, y, z, comprimento percorrido
EXPORTA(fibras_normais) float *fibras_normais() { return normal; }
EXPORTA(fibras_areas) unsigned char *fibras_areas() { return area; }
EXPORTA(fibras_quais) u16 *fibras_quais() { return quais; }
EXPORTA(fibras_fio) float *fibras_fio() { return fio; }

struct V { float x, y, z; };
static inline V le(const float *p) { return {p[0], p[1], p[2]}; }
static inline V mais(V a, V b, float k) { return {a.x + b.x * k, a.y + b.y * k, a.z + b.z * k}; }
static inline V meio(V a, V b, float t) { return {mistura(a.x, b.x, t), mistura(a.y, b.y, t), mistura(a.z, b.z, t)}; }

EXPORTA(fibras_tracar) void fibras_tracar(int notas, int fibras) {
  const float *pos = sinais_pos(); const u16 *pt = sinais_pontas();
  // centro de cada área em cada hemisfério: é por onde os feixes passam
  static V centro[32]; static float conta[32]; for (int i = 0; i < 32; i++) { centro[i] = {0, 0, 0}; conta[i] = 0; }
  for (int i = 0; i < notas; i++) { int k = (area[i] & 15) * 2 + (pos[i * 3] > 0); centro[k] = mais(centro[k], le(pos + i * 3), 1); conta[k]++; }
  for (int i = 0; i < 32; i++) if (conta[i] > 0) centro[i] = {centro[i].x / conta[i], centro[i].y / conta[i], centro[i].z / conta[i]};
  // pesos da B-spline cúbica com 7 pontos de controle, iguais para todas
  float peso[PONTOS][7]; const float no[11] = {0, 0, 0, 0, 1, 2, 3, 4, 4, 4, 4};
  for (int q = 0; q < PONTOS; q++) {
    float t = 4.0f * q / (PONTOS - 1), b[10]; if (t > 3.99999f) t = 3.99999f;
    for (int i = 0; i < 10; i++) b[i] = t >= no[i] && t < no[i + 1] ? 1 : 0;
    for (int g = 1; g <= 3; g++) for (int i = 0; i < 10 - g; i++) { float a = no[i + g] - no[i], c = no[i + g + 1] - no[i + 1]; b[i] = (a > 0 ? (t - no[i]) / a * b[i] : 0) + (c > 0 ? (no[i + g + 1] - t) / c * b[i + 1] : 0); }
    for (int i = 0; i < 7; i++) peso[q][i] = b[i];
  }
  Sorte s = {77u};
  for (int f = 0; f < fibras; f++) {
    int a = pt[quais[f] * 2], b = pt[quais[f] * 2 + 1];
    V A = le(pos + a * 3), B = le(pos + b * 3), na = le(normal + a * 3), nb = le(normal + b * 3), c[7];
    V j = {(s.dois() + s.dois()) * .038f, (s.dois() + s.dois()) * .038f, (s.dois() + s.dois()) * .05f};
    float dx = A.x - B.x, dy = A.y - B.y, dz = A.z - B.z, dist = raiz(dx * dx + dy * dy + dz * dz);
    bool troca = (A.x > 0) != (B.x > 0), ca = A.y < -.42f && A.z < -.55f, cb = B.y < -.42f && B.z < -.55f;
    c[0] = A; c[6] = B; c[1] = mais(A, na, -.10f - .05f * s.um()); c[5] = mais(B, nb, -.10f - .05f * s.um());
    if (!troca && dist < .55f && ca == cb) {
      V m = meio(A, B, .5f); m = mais(mais(m, na, -.11f - dist * .28f), nb, -.11f - dist * .28f); m = mais(m, j, .6f);
      c[2] = meio(c[1], m, .6f); c[3] = m; c[4] = meio(c[5], m, .6f);
    } else {
      float la = A.x > 0 ? 1 : -1, lb = B.x > 0 ? 1 : -1;
      if (ca != cb) { V p = {la * .12f, -.40f, -.62f}; p = mais(p, j, .8f); V fa = ca ? V{la * .22f, -.62f, -.88f} : V{la * .36f, .10f, A.z * .45f - .1f}, fb = cb ? V{lb * .22f, -.62f, -.88f} : V{lb * .36f, .10f, B.z * .45f - .1f}; c[2] = mais(fa, j, 1); c[3] = p; c[4] = mais(fb, j, 1); }
      else if (troca) {
        float z = (A.z + B.z) * .27f; if (ca) { c[3] = {j.x, -.62f + j.y, -.92f + j.z}; c[2] = mais({la * .25f, -.66f, -.95f}, j, 1); c[4] = mais({lb * .25f, -.66f, -.95f}, j, 1); }
        else { c[2] = mais({la * .38f, .20f, mistura(A.z, z, .55f)}, j, 1.2f); c[3] = {j.x * .5f, .17f + .10f * cosseno(z * 2.2f) + j.y * .55f, z + j.z}; c[4] = mais({lb * .38f, .20f, mistura(B.z, z, .55f)}, j, 1.2f); }
      } else {
        V p = centro[(area[a] & 15) * 2 + (A.x > 0)], q = centro[(area[b] & 15) * 2 + (B.x > 0)], m = meio(meio(p, q, .5f), meio(A, B, .5f), .35f);
        V h = {la * .44f, .08f + m.y * .30f, m.z * .80f}; m = mais(meio(m, h, .68f), j, 1);
        c[2] = meio(c[1], m, .55f); c[3] = m; c[4] = meio(c[5], m, .55f);
      }
    }
    float *o = fio + f * PONTOS * 4, l = 0; V u = A;
    for (int q = 0; q < PONTOS; q++) {
      V p = {0, 0, 0}; for (int i = 0; i < 7; i++) p = mais(p, c[i], peso[q][i]);
      float x = p.x - u.x, y = p.y - u.y, z = p.z - u.z; l += raiz(x * x + y * y + z * z); u = p; o[q * 4] = p.x; o[q * 4 + 1] = p.y; o[q * 4 + 2] = p.z; o[q * 4 + 3] = l;
    }
  }
}
