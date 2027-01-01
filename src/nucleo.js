// Ponte com o C++ (public/nucleo/nucleo.wasm). A física anda em passos fixos de 1/120 s, seja qual for a tela.
import { arquivo, leve } from './util.js';
export const PASSO = 1 / 120;
let e = null;

export async function carregarNucleo() {
  const r = await fetch(arquivo('/nucleo/nucleo.wasm'));
  const { instance } = await WebAssembly.instantiate(await r.arrayBuffer(), {});
  e = instance.exports;
  return e;
}
export const nucleo = () => e;
export const vetor = (ponteiro, n) => new Float32Array(e.memory.buffer, ponteiro, n);
export const curtos = (ponteiro, n) => new Uint16Array(e.memory.buffer, ponteiro, n);

// exato: mantém 1/120 s em qualquer aparelho (as letras empilhadas precisam)
// devolve uma função que recebe o tempo do quadro e roda quantos passos couberem (no máximo 6)
export function relogioFixo(passo, exato = false) {
  let sobra = 0; const q = leve && !exato ? PASSO * 2 : PASSO, max = leve && !exato ? 2 : 6; // um quadro lento não pode pedir mais conta ao seguinte
  return (dt) => {
    sobra = Math.min(sobra + dt, q * max);
    while (sobra >= q * .999) { passo(q); sobra = Math.max(0, sobra - q); }
  };
}
