// Confere a física em C++ fora do navegador: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { montarLetreiro } from '../src/letreiro.js';
const arq = (p) => readFileSync(new URL(p, import.meta.url));
const novo = async () => (await WebAssembly.instantiate(arq('../public/nucleo/nucleo.wasm'), {})).instance.exports;
const f32 = (e, p, n) => new Float32Array(e.memory.buffer, p, n), u16 = (e, p, n) => new Uint16Array(e.memory.buffer, p, n);

test('multidão: 200 chegam ao desenho e sobra um', async () => {
  const e = await novo(), fim = f32(e, e.multidao_fim(), 600); for (let i = 0; i < 200; i++) fim.set([i * .1, 5, 0], i * 3);
  e.multidao_iniciar(35000); for (let i = 0; i < 900; i++) e.multidao_passo(1 / 120, 1, 1, 0, 999, 999, 0); const p = f32(e, e.multidao_pontos(), 140000);
  for (let i = 0; i < 200; i++) assert.ok(Math.hypot(p[i * 4] - i * .1, p[i * 4 + 1] - 5) < .05); let vivos = 0; for (let i = 0; i < 35000; i++) if (p[i * 4 + 3] > .05) vivos++; assert.equal(vivos, 200);
});

test('multidão: com só os 200 ativos, o resto fica parado e volta quando é chamado', async () => {
  const e = await novo(); e.multidao_iniciar(35000); const p = f32(e, e.multidao_pontos(), 140000), anda = (n) => { for (let i = 0; i < n; i++) e.multidao_passo(1 / 60, 0, 0, 0, 999, 999, 0); };
  anda(60); e.multidao_ativos(200); const antes = p.slice(); anda(30); assert.deepEqual(p.slice(800), antes.slice(800)); assert.notDeepEqual(p.slice(0, 800), antes.slice(0, 800));
  e.multidao_ativos(35000); anda(30); assert.notDeepEqual(p.slice(800), antes.slice(800)); assert.ok(p.every(Number.isFinite));
});

test('sinais: alcança as mesmas notas que uma busca em largura no grafo da Fina', async () => {
  const e = await novo(), b = arq('../public/modelos/fina.bin'), n = b.readUInt32LE(0), m = b.readUInt32LE(4); assert.deepEqual([n, m], [1160, 29327]);
  const pos = f32(e, e.sinais_pos(), n * 3), l = u16(e, e.sinais_pontas(), m * 2); for (let i = 0; i < n * 3; i++) pos[i] = b.readInt16LE(8 + i * 2) / 1e4; const viz = Array.from({ length: n }, () => []);
  for (let i = 0; i < m * 2; i++) l[i] = b.readUInt16LE(8 + n * 8 + Math.ceil(n * 3 / 4) * 4 + i * 2); for (let i = 0; i < m; i++) { viz[l[i * 2]].push(l[i * 2 + 1]); viz[l[i * 2 + 1]].push(l[i * 2]); }
  e.sinais_ligar(n, m); e.sinais_limpar(); e.sinais_acender(0, 0); const q = e.sinais_correr(1, 1e5), c = f32(e, e.sinais_chega(), n), veio = u16(e, e.sinais_veio(), n);
  const visto = new Set([0]), fila = [0]; while (fila.length) for (const v of viz[fila.pop()]) if (!visto.has(v)) { visto.add(v); fila.push(v); } assert.equal(q, visto.size); assert.equal(q, n);
  for (let i = 1; i < n; i++) { assert.ok(viz[i].includes(veio[i])); assert.ok(c[i] > c[veio[i]]); }
});

// prepara o grafo da Fina com todas as ligações traçadas como fibras
async function rede() {
  const e = await novo(), b = arq('../public/modelos/fina.bin'), n = b.readUInt32LE(0), m = b.readUInt32LE(4), pos = f32(e, e.sinais_pos(), n * 3), nor = f32(e, e.fibras_normais(), n * 3), l = u16(e, e.sinais_pontas(), m * 2), de = 8 + n * 8 + Math.ceil(n * 3 / 4) * 4;
  for (let i = 0; i < n * 3; i++) { pos[i] = b.readInt16LE(8 + i * 2) / 1e4; nor[i] = b.readInt8(8 + n * 8 + i) / 127; } for (let i = 0; i < m * 2; i++) l[i] = b.readUInt16LE(de + i * 2);
  new Uint8Array(e.memory.buffer, e.fibras_areas(), n).set(JSON.parse(arq('../public/modelos/fina.json')).areas); const q = u16(e, e.fibras_quais(), m); for (let i = 0; i < m; i++) q[i] = i; e.fibras_tracar(n, m); return { e, n, m, pos, l, fio: f32(e, e.fibras_fio(), m * 64) };
}
test('fibras: cada uma liga as duas notas certas e fica dentro do cérebro', async () => {
  const { m, pos, l, fio } = await rede(); let troca = 0, peloMeio = 0;
  for (let f = 0; f < m; f++) {
    const a = l[f * 2] * 3, b = l[f * 2 + 1] * 3, i = f * 64, u = i + 60; for (let k = 0; k < 3; k++) { assert.ok(Math.abs(fio[i + k] - pos[a + k]) < 1e-4); assert.ok(Math.abs(fio[u + k] - pos[b + k]) < 1e-4); }
    let reta = Math.hypot(pos[a] - pos[b], pos[a + 1] - pos[b + 1], pos[a + 2] - pos[b + 2]); assert.ok(fio[u + 3] >= reta - 1e-3, 'mais curta que a reta');
    for (let k = 0; k < 16; k++) { const [x, y, z] = fio.subarray(i + k * 4, i + k * 4 + 3); assert.ok(Math.abs(x) < 1.2 && y > -1.3 && y < 1.05 && Math.abs(z) < 1.65, `fora: ${x} ${y} ${z}`); }
    if (pos[a] * pos[b] < 0 && pos[a + 1] > -.4 && pos[b + 1] > -.4) { troca++; for (let k = 0; k < 15; k++) if (fio[i + k * 4] * fio[i + k * 4 + 4] <= 0) { const y = fio[i + k * 4 + 1]; if (y > -.1 && y < .5) peloMeio++; break; } }
  }
  assert.ok(troca > 1000 && peloMeio / troca > .97, `corpo caloso: ${peloMeio}/${troca}`);
});
test('impulsos: a rede fica viva sem disparar tudo ao mesmo tempo, e um estímulo provoca disparo', async () => {
  const { e, n, m } = await rede(); e.impulsos_ligar(n, m); let menor = 1e9, maior = 0; for (let i = 0; i < 3600; i++) { const v = e.impulsos_passo(1 / 120, .5, 7); if (i > 600) { menor = Math.min(menor, v); maior = Math.max(maior, v); } }
  console.log('impulsos correndo:', menor, 'a', maior); assert.ok(menor > 5 && maior < 2400);
  const b = f32(e, e.impulsos_brilho(), n); e.impulsos_estimular(7, 3); for (let i = 0; i < 160; i++) { e.impulsos_passo(1 / 120, 0, 7); if (b[7] > .9) break; } assert.ok(b[7] > .9); const s = f32(e, e.impulsos_saida(), 40); assert.ok([...s].every(Number.isFinite));
});

for (const [nome, meia] of [['larga', 8.89], ['média', 6.67], ['estreita', 2.31]]) test(`letras: em tela ${nome}, a frase para de pé e na ordem`, async () => {
  const e = await novo(), b = arq('../public/modelos/letras.bin'), n = b.readUInt32LE(0), ind = JSON.parse(b.subarray(4, 4 + n)), chao = -4; e.letras_caixa(-meia, meia, chao, 5); e.letras_limpar(); let u = 0;
  const { s, letras } = montarLetreiro(ind, meia, chao); for (const q of letras) { const d = ind[q.i], de = 4 + n + d.de + d.v * 24, v = f32(e, e.letras_bolas() + u * 12, d.b * 3); for (let i = 0; i < d.b * 3; i++) v[i] = b.readFloatLE(de + i * 4) * s; u += d.b; e.letras_nova(d.b, q.x, q.y, q.a, d.massa * s * s, d.inercia * s ** 4, q.piso); }
  for (let i = 0; i < 1200; i++) e.letras_passo(1 / 120, 0, -17); const x = Array.from({ length: 9 }, (_, i) => [...f32(e, e.letras_estado() + i * 16, 3)]);
  console.log(nome, s.toFixed(2), x.map((v, i) => `${ind[i].letra}(${v.map((k) => k.toFixed(2))})`).join(' '));
  if (meia < 4) assert.ok(x.slice(0, 4).every(([, c]) => c > x[5][1] + .6), 'VAMO tem que ficar em cima de DALE!');
  assert.ok(x.every(([a, c, g]) => Math.abs(a) < meia && c > chao && Math.abs(g % (2 * Math.PI)) < .3), 'letra caída'); const grupos = meia < 4 ? [x.slice(0, 4), x.slice(4)] : [x]; for (const g of grupos) for (let i = 1; i < g.length; i++) assert.ok(g[i][0] > g[i - 1][0], 'fora de ordem');
});
