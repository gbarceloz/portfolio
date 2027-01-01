// Ponte com o C++ (public/nucleo/nucleo.wasm). A física anda em passos fixos de 1/120 s, seja qual for a tela.
import { arquivo } from './util.js';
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

// devolve uma função que recebe o tempo do quadro e roda quantos passos couberem (no máximo 6)
export function relogioFixo(passo) {
  let sobra = 0;
  return (dt) => {
    sobra = Math.min(sobra + dt, PASSO * 6);
    while (sobra >= PASSO) { passo(PASSO); sobra -= PASSO; }
  };
}
