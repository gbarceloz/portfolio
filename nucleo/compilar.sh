#!/bin/sh
# Compila as camadas em C++ para public/nucleo/nucleo.wasm. Precisa de clang 16 ou mais novo com wasm-ld (Ubuntu: apt install clang lld).
# O .wasm já vai no repositório: só rode isto se mudar o C++.
cd "$(dirname "$0")" && mkdir -p ../public/nucleo
clang++ --target=wasm32 -std=c++20 -O3 -ffast-math -msimd128 -mbulk-memory -nostdlib -fno-exceptions -fno-rtti -fvisibility=hidden -Wall -Wno-unused-function -Wl,--no-entry -Wl,--strip-all -Wl,-z,stack-size=65536 \
  multidao.cpp sinais.cpp fibras.cpp impulsos.cpp letras.cpp fluido.cpp -o ../public/nucleo/nucleo.wasm && ls -l ../public/nucleo/nucleo.wasm
