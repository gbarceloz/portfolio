// Ferramentas comuns das camadas. Sem biblioteca padrão: tudo cabe em memória fixa.
#pragma once
#define EXPORTA(nome) __attribute__((export_name(#nome))) extern "C"
typedef unsigned int u32;
typedef unsigned short u16;

static inline float raiz(float x) { return __builtin_sqrtf(x); }
static inline float mod1(float x) { return x - __builtin_floorf(x); }
static inline float abs1(float x) { return __builtin_fabsf(x); }
static inline float menor(float a, float b) { return a < b ? a : b; }
static inline float maior(float a, float b) { return a > b ? a : b; }
static inline float entre(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float mistura(float a, float b, float t) { return a + (b - a) * t; }
static inline float suave(float a, float b, float x) { float t = entre((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

// seno por parábola corrigida: erro menor que 0,001, suficiente para movimento
static inline float seno(float x) {
  x = x * 0.15915494f;
  x = x - __builtin_floorf(x + 0.5f);
  float y = 8 * x - 16 * x * abs1(x);
  return 0.225f * (y * abs1(y) - y) + y;
}
static inline float cosseno(float x) { return seno(x + 1.57079633f); }

struct Sorte {
  u32 s;
  float um() { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return (s & 0xffffff) / 16777216.0f; }
  float dois() { return um() * 2 - 1; }
};
