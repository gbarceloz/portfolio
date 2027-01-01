// Confere a física em C++ fora do navegador: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { montarLetreiro } from '../src/letreiro.js';
const arq = (p) => readFileSync(new URL(p, import.meta.url));
const novo = async () => (await WebAssembly.instantiate(arq('../public/nucleo/nucleo.wasm'), {})).instance.exports;
const f32 = (e, p, n) => new Float32Array(e.memory.buffer, p, n), u16 = (e, p, n) => new Uint16Array(e.memory.buffer, p, n);

test('cachos: pendurados, sem explodir, e voltam ao lugar depois do pente', async () => {
  const e = await novo(), n = 60, r = f32(e, e.cachos_raizes(), n * 4); for (let i = 0; i < n; i++) r.set([i * .3 - 9, 5.9, 0, 4], i * 4);
  e.cachos_iniciar(n); const passo = (k, x = 99, v = 0) => { for (let i = 0; i < k; i++) e.cachos_passo(1 / 120, x, 3, v, 0, 1.7, 0, 1); }; passo(1200);
  const ponta = () => { const p = f32(e, e.cachos_nos(), n * 56); return Array.from({ length: n }, (_, i) => [p[i * 56 + 52], p[i * 56 + 53]]); }, antes = ponta();
  assert.ok(antes.every(([x, y], i) => Number.isFinite(x) && Math.abs(x - (i * .3 - 9)) < .2 && y < 3 && y > -3));
  passo(60, 0, 20); assert.ok(ponta().some(([x], i) => Math.abs(x - antes[i][0]) > .3), 'o pente não mexeu'); passo(3000);
  assert.ok(ponta().every(([x], i) => Math.abs(x - antes[i][0]) < .25), 'não voltou');
});

test('multidão: 200 chegam ao desenho e sobra um', async () => {
  const e = await novo(), fim = f32(e, e.multidao_fim(), 600); for (let i = 0; i < 200; i++) fim.set([i * .1, 5, 0], i * 3);
  e.multidao_iniciar(35000); for (let i = 0; i < 900; i++) e.multidao_passo(1 / 120, 1, 1, 0, 999, 999, 0); const p = f32(e, e.multidao_pontos(), 140000);
  for (let i = 0; i < 200; i++) assert.ok(Math.hypot(p[i * 4] - i * .1, p[i * 4 + 1] - 5) < .05); let vivos = 0; for (let i = 0; i < 35000; i++) if (p[i * 4 + 3] > .05) vivos++; assert.equal(vivos, 200);
});

test('sinais: alcança as mesmas notas que uma busca em largura no grafo da Fina', async () => {
  const e = await novo(), b = arq('../public/modelos/fina.bin'), n = b.readUInt32LE(0), m = b.readUInt32LE(4); assert.deepEqual([n, m], [1160, 29327]);
  const pos = f32(e, e.sinais_pos(), n * 3), l = u16(e, e.sinais_pontas(), m * 2); for (let i = 0; i < n * 3; i++) pos[i] = b.readInt16LE(8 + i * 2) / 1e4; const viz = Array.from({ length: n }, () => []);
  for (let i = 0; i < m * 2; i++) l[i] = b.readUInt16LE(8 + n * 8 + i * 2); for (let i = 0; i < m; i++) { viz[l[i * 2]].push(l[i * 2 + 1]); viz[l[i * 2 + 1]].push(l[i * 2]); }
  e.sinais_ligar(n, m); e.sinais_limpar(); e.sinais_acender(0, 0); const q = e.sinais_correr(1, 1e5), c = f32(e, e.sinais_chega(), n), veio = u16(e, e.sinais_veio(), n);
  const visto = new Set([0]), fila = [0]; while (fila.length) for (const v of viz[fila.pop()]) if (!visto.has(v)) { visto.add(v); fila.push(v); } assert.equal(q, visto.size); assert.equal(q, n);
  for (let i = 1; i < n; i++) { assert.ok(viz[i].includes(veio[i])); assert.ok(c[i] > c[veio[i]]); }
});

for (const [nome, meia] of [['larga', 8.89], ['média', 6.67], ['estreita', 2.31]]) test(`letras: em tela ${nome}, a frase para de pé e na ordem`, async () => {
  const e = await novo(), b = arq('../public/modelos/letras.bin'), n = b.readUInt32LE(0), ind = JSON.parse(b.subarray(4, 4 + n)), chao = -4; e.letras_caixa(-meia, meia, chao, 5); e.letras_limpar(); let u = 0;
  const { s, letras } = montarLetreiro(ind, meia, chao); for (const q of letras) { const d = ind[q.i], de = 4 + n + d.de + d.v * 24, v = f32(e, e.letras_bolas() + u * 12, d.b * 3); for (let i = 0; i < d.b * 3; i++) v[i] = b.readFloatLE(de + i * 4) * s; u += d.b; e.letras_nova(d.b, q.x, q.y, q.a, d.massa * s * s, d.inercia * s ** 4, q.piso); }
  for (let i = 0; i < 1200; i++) e.letras_passo(1 / 120, 0, -17); const x = Array.from({ length: 9 }, (_, i) => [...f32(e, e.letras_estado() + i * 16, 3)]);
  console.log(nome, s.toFixed(2), x.map((v, i) => `${ind[i].letra}(${v.map((k) => k.toFixed(2))})`).join(' '));
  if (meia < 4) assert.ok(x.slice(0, 4).every(([, c]) => c > x[5][1] + .6), 'VAMO tem que ficar em cima de DALE!');
  assert.ok(x.every(([a, c, g]) => Math.abs(a) < meia && c > chao && Math.abs(g % (2 * Math.PI)) < .3), 'letra caída'); const grupos = meia < 4 ? [x.slice(0, 4), x.slice(4)] : [x]; for (const g of grupos) for (let i = 1; i < g.length; i++) assert.ok(g[i][0] > g[i - 1][0], 'fora de ordem');
});
