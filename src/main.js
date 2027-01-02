import './estilo.css';
import './gl.js';
import Lenis from 'lenis';
import { carregarNucleo } from './nucleo.js';
import { Palco } from './palco.js';
import { Abertura } from './cenas/abertura.js';
import { Fita } from './cenas/fita.js';
import { Liso } from './cenas/liso.js';
import { Helice } from './cenas/helice.js';
import { Cerebro } from './cenas/cerebro.js';
import { Multidao } from './cenas/multidao.js';
import { Letras } from './cenas/letras.js';
import { adiantar } from './cenas/carrossel.js';
import { Filme } from './filme.js';
import { Certificados } from './certificados.js';
import { GALERIA, TRABALHOS } from './trabalhos.js';
import { abrir, escondida, estaAberta, fechar, prepararFolha } from './folha.js';
import { contar, elastico, ima, observar } from './texto.js';
import { som } from './som.js';
import { tela, medirTela, $, $$, CORES, atualizarCursor, calmo, chegar, cursor, entre, faixa, suave, toque } from './util.js';

const corpo = document.body, entrada = $('.entrada'), raiz = document.documentElement;
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const destinoInicial = location.pathname.match(/^\/trabalho\/([\w-]+)/)?.[1], ancora = location.hash;
let palco = null, C = {};

/* fichas dos trabalhos */
$('.fichas').innerHTML = GALERIA.map((t) => `<li style="--cor:${t.cor};--fd:${t.fundo}"><h3 style="--n:0">${t.nome}</h3><p style="--n:1">${t.linha}</p><div class="idas" style="--n:2"><a class="bot" href="/trabalho/${t.id}" data-abre="${t.id}">Ver o projeto</a><a class="link" href="${t.url}" target="_blank" rel="noopener">Abrir o site</a></div></li>`).join('');

/* conversa da Fina: perguntas, respostas e fontes do teste de 25/12/2026 */
const PERGUNTAS = [
  ['Qual é a diferença entre CDI e Selic?', 'Selic é a taxa básica de juros da economia brasileira, definida pelo Copom do Banco Central. A Selic meta orienta as demais taxas.', ['CDI e Selic', 'CDI como Benchmark', 'Taxa CDI']],
  ['O que é Open Finance e como funciona?', 'Open Finance é o compartilhamento padronizado de dados e serviços financeiros entre instituições, com o consentimento do titular.', ['Open Finance', 'Instituições Participantes do Open Finance', 'Integração do Drex com Open Finance']],
  ['O que é zoologia quântica?', 'Não encontrei notas aprovadas do meu Segundo Cérebro sobre esse assunto.', []],
];
$('.perguntas').innerHTML = PERGUNTAS.map(([p], i) => `<button type="button" aria-pressed="false" data-q="${i}">${p}</button>`).join('');
function perguntar(i) {
  const [, r, fontes] = PERGUNTAS[i], el = $('.resposta'); $$('.perguntas button').forEach((b, j) => b.setAttribute('aria-pressed', j === i));
  el.classList.remove('fala'); el.innerHTML = `<p>${r.split(' ').map((w, k) => `<b style="--i:${k}">${w}</b>`).join(' ')}</p>${fontes.length ? `<ul aria-label="Fontes">${fontes.map((f) => `<li>${f}</li>`).join('')}</ul>` : ''}`;
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('fala')));
  const b = C.cerebro; if (!b?.pronto) return; const ids = fontes.map((f) => b.indice(f)).filter((x) => x >= 0); b.fixo = ids; if (ids.length) b.acender(ids, 1.5); else b.apagar();
}
$('.perguntas').addEventListener('click', (e) => { const q = e.target.closest('[data-q]'); if (q) perguntar(+q.dataset.q); });

/* rolagem macia */
const lenis = calmo ? null : new Lenis({ lerp: .11, wheelMultiplier: 1, touchMultiplier: 1.1, autoRaf: false });
lenis?.stop();
const irPara = (el, rapido) => { if (!el) return; const y = el.id === 'inicio' ? 0 : el.getBoundingClientRect().top + scrollY + (el.dataset.pula ? 0 : 2); if (rapido || !lenis) { scrollTo(0, y); lenis?.scrollTo(y, { immediate: true, force: true }); } else lenis.scrollTo(y, { duration: 1.7, easing: (t) => 1 - (1 - t) ** 4, force: true }); };

/* menu */
const menu = $('#menu'), botMenu = $('.bot-menu'); $$('nav a', menu).forEach((a, i) => a.style.setProperty('--n', i)); let tMenu;
function alternarMenu(abre) {
  clearTimeout(tMenu); botMenu.setAttribute('aria-expanded', abre); $('span', botMenu).textContent = abre ? 'Fechar' : 'Menu';
  if (abre) { menu.hidden = false; menu.getBoundingClientRect(); menu.classList.add('aberto'); lenis?.stop(); $('a', menu).focus({ preventScroll: true }); } else { menu.classList.remove('aberto'); lenis?.start(); tMenu = setTimeout(() => { menu.hidden = true; }, 900); }
  tons();
}
botMenu.onclick = () => alternarMenu(botMenu.getAttribute('aria-expanded') !== 'true');
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { alternarMenu(false); botMenu.focus(); } });
const elasticos = $$('nav a', menu).map(elastico);
$$('.bot,.som').forEach((b) => ima(b));
const botSom = $('.som'), rotularSom = (l) => { botSom.setAttribute('aria-pressed', l); $('.so', botSom).textContent = l ? 'Parar a música' : 'Tocar música'; };
async function musica(liga, subida) {
  rotularSom(liga); if (!liga) { som.desligar(); return; }
  botSom.classList.toggle('espera', !som.trecho); rotularSom(await som.ligar(subida)); botSom.classList.remove('espera');
}
botSom.onclick = () => musica(!som.ligado);

document.addEventListener('click', (e) => {
  const a = e.target.closest('a,button'); if (!a) return;
  if (a.dataset.abre) { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); const h = C.helice; abrir(a.dataset.abre, h && a.closest('#trabalhos') ? h.retangulo() : null); return; }
  const h = a.getAttribute('href') || ''; const m = h.match(/^\/?#([\w-]+)$/); if (!m) return; e.preventDefault(); if (!menu.hidden) alternarMenu(false); irPara($('#' + m[1])); history.replaceState({}, '', '/#' + m[1]);
});
addEventListener('popstate', () => { const id = location.pathname.match(/^\/trabalho\/([\w-]+)/)?.[1]; if (id) abrir(id, null, false); else fechar(false); });
prepararFolha({ palco: () => palco, miniaturas: (i) => Object.fromEntries(TRABALHOS[i].telas.map((f, k) => [f, C.helice?.cartoes[GALERIA.indexOf(TRABALHOS[i])].userData.fotos[k]])), abriu: () => lenis?.stop(), fechou: (id) => { lenis?.start(); const i = GALERIA.findIndex((t) => t.id === id), s = $('#trabalhos'); if (i >= 0) { const y = s.offsetTop + (i + .3) / (GALERIA.length - .4) * (s.offsetHeight - tela.a); if (Math.abs(scrollY - y) > tela.a * .5) { scrollTo(0, y); lenis?.scrollTo(y, { immediate: true, force: true }); } } } });

/* cor do topo conforme o capítulo que está embaixo dele */
const caps = $$('.cap'); let tomAtual = '';
// posições da página: medidas quando ela muda de tamanho, e não a cada quadro
const onde = new Map(), larg = {};
function posicoes() {
  medirTela(); const y = scrollY; for (const e of [...caps, fotoViva]) { const r = e.getBoundingClientRect(); onde.set(e, { topo: r.top + y, altura: r.height }); }
  Object.assign(larg, { trilho: trilho.scrollWidth, num: num.offsetHeight, filme: filmeEl.offsetWidth, filmeX: filmeEl.offsetLeft, total: raiz.scrollHeight, mola: getComputedStyle(mola.ownerSVGElement).display !== 'none' });
}
function tons() {
  const y = scrollY; const menuAberto = menu.classList.contains('aberto'), c = menuAberto ? null : caps.find((x) => { const o = onde.get(x); return o && o.topo - y <= 46 && o.topo + o.altura - y > 46; }); const t = menuAberto ? 'menu' : c?.dataset.tom || 'escuro'; if (t === tomAtual) return; tomAtual = t; raiz.style.setProperty('--tom', t === 'escuro' ? CORES.tinta : t === 'menu' ? '#fff' : CORES.papel); raiz.style.setProperty('--avesso', t === 'escuro' ? CORES.papel : CORES.tinta); }

/* textos presos à rolagem */
const passos = $$('.passos article'), filmeEl = $('#filme'), chaves = $('.entre-chaves'), falas = $$('.falas article'), conversa = $('.conversa'), fichas = $$('.fichas li'), trilho = $('.trilho'), num = $('.contagem .num'), leg = $('.contagem .leg'), fotoViva = $('.foto-viva'), dica = $('.dica'), mola = $('.mola path');
const mostra = (el, v, dy = 40) => { const q = v > .01; if (el._v === v) return; el._v = v; el.style.opacity = v; el.style.visibility = q ? 'visible' : 'hidden'; el.style.transform = `translateY(${(1 - v) * dy}px)`; };
const janela = (p, a, b, m = .05) => suave(p, a, a + m) * (1 - suave(p, b - m, b));
const filme = new Filme(filmeEl), cert = new Certificados($('#certificados'));
const prog = (el) => { const o = onde.get(el), top = o.topo - scrollY, bottom = top + o.altura; return { p: entre(-top / Math.max(1, o.altura - tela.a)), dentro: top < tela.g && bottom > 0, r: { top, bottom } }; };
const LEG = ['pessoas se inscreveram no Geração Caldeira 2026. Cada pontinho é uma.', 'passaram pra fase presencial. Não dá nem 1%.', 'Esse aqui sou eu.']; let faseLeg = 0, fina1 = false;
function legenda(f) { if (f === faseLeg) return; faseLeg = f; leg.classList.add('troca'); setTimeout(() => { leg.textContent = LEG[f]; leg.classList.remove('troca'); }, calmo ? 0 : 260); }
const els = Object.fromEntries(['oficio', 'fina', 'trajetoria', 'formatura', 'certificados', 'sobre', 'trabalhos'].map((i) => [i, $('#' + i)]));

function presos(dt, vel) {
  const estreito = tela.l / tela.a < .9;
  let s = prog(els.oficio);
  if (s.r.top < tela.a * 2.5) filme.carregar();
  if (s.dentro) {
    const p = s.p; filme.quadro(faixa(p, .02, .86), dt); passos.forEach((a, i) => { const v = janela(p, [-.1, .30, .57][i], [.28, .55, .80][i], .06); mostra(a, v); if (v > 0) $$('li', a).forEach((l, k) => l.style.setProperty('--v', suave(v, k * .07, .5 + k * .07))); });
    const fim = suave(p, .80, .90), cx = tela.l / 2 - (larg.filmeX + larg.filme / 2); filmeEl.style.transform = `translate3d(${cx * fim}px,0,0) scale(${1 + fim * (estreito ? -.18 : -.06)})`; chaves.style.opacity = suave(p, .88, .95); chaves.style.scale = .8 + .2 * suave(p, .88, .97);
  }
  s = prog(els.fina);
  if (s.dentro) {
    const p = s.p; mostra(falas[0], janela(p, -.1, .24)); mostra(falas[1], janela(p, .27, .50)); mostra(falas[2], janela(p, .53, .76)); const v = suave(p, .80, .88); mostra(conversa, v, 30);
    if (p > .28 && !fina1) { fina1 = true; $$('[data-conta]', falas[1]).forEach((x) => contar(x)); }
    if (v > .5 && !$('.resposta').innerHTML) perguntar(0); if (v < .1 && C.cerebro?.fixo) { C.cerebro.fixo = null; C.cerebro.apagar(); $('.resposta').innerHTML = ''; $$('.perguntas button').forEach((b) => b.setAttribute('aria-pressed', false)); }
  }
  s = prog(els.trajetoria);
  if (s.dentro) {
    const p = s.p, a = suave(p, .2, .42), b = suave(p, .66, .80); const n = a < 1 ? Math.round(35000 * Math.pow(200 / 35000, a)) : Math.round(200 * Math.pow(1 / 200, b)); if (num._n !== n) { num._n = n; num.textContent = n.toLocaleString('pt-BR'); } legenda(p < .40 ? 0 : p < .72 ? 1 : 2);
    const some = suave(p, .86, .93); num.parentElement.style.opacity = 1 - some;
    // quando os pontos desenham o 200, o número sai da frente
    const fora = suave(p, .44, .52) * (1 - suave(p, .76, .84)); const apaga = Math.min(1, fora * 2), sobe = Math.max(0, fora * 2 - 1); // primeiro some o número, só depois a frase ocupa o lugar
    num.style.transform = `translateY(${-apaga * 24}px)`; num.style.opacity = 1 - apaga; leg.style.translate = `0 ${-sobe * larg.num}px`;
  }
  s = prog(els.formatura);
  if (s.dentro) { const d = larg.trilho - tela.l; trilho.style.transform = `translate3d(${-s.p * d}px,0,0) skewX(${calmo || toque ? 0 : entre(vel * .0012, -5, 5)}deg)`; }
  s = prog(els.certificados); if (s.r.top < tela.g && s.r.bottom > -tela.a * .2) cert.quadro(s.p, dt);
  const f = onde.get(fotoViva), fy = f.topo - scrollY; if (fy < tela.g && fy + f.altura > 0) fotoViva.style.setProperty('--y', entre((fy + f.altura / 2) / tela.a - .5, -1, 1).toFixed(3));
  // marcador de rolagem: uma mola que estica com a velocidade
  if (!larg.mola) return;
  const total = larg.total - tela.a, q = scrollY / total, y0 = 8 + q * 130, est = Math.min(30, Math.abs(vel) * .012); let d = ''; for (let i = 0; i <= 40; i++) { const k = i / 40; d += `${i ? 'L' : 'M'}${(12 + Math.sin(k * 25 + q * 60) * (9 - est * .16)).toFixed(1)} ${(y0 + k * (44 + est)).toFixed(1)}`; } mola.setAttribute('d', d);
}

/* laço único, no ritmo da tela */
const topo = $('.topo'); let recolhido = false;
let antes = performance.now(), yAntes = scrollY, vel = 0, dx = innerWidth / 2, dy = tela.a / 2; const medidas = { quadros: 0, soma: 0, pior: 0 }; window.portfolio = { medidas, C, som, irPara: (id) => irPara($('#' + id), true), get palco() { return palco; } };
function laco(agora) {
  requestAnimationFrame(laco); const cru = (agora - antes) / 1000, dt = Math.min(cru, .05); antes = agora; if (escondida()) return;
  lenis?.raf(agora); atualizarCursor(dt); const y = scrollY; vel = chegar(vel, (y - yAntes) / Math.max(cru, .001), 12, dt); yAntes = y;
  palco?.vigiar(cru); if (!(palco?.abre >= 1)) { tons(); presos(dt, vel); } palco?.desenhar(y, vel, dt, agora / 1000); elasticos.forEach((f) => !menu.hidden && f(dt));
  // no toque, o topo se recolhe ao descer e volta ao subir
  if (toque) { if (y < tela.a * .6 || vel < -60) recolhido = false; else if (vel > 60 && menu.hidden) recolhido = true; topo.classList.toggle('recolhe', recolhido); }
  const on = !toque && C.helice?.sobre >= 0 && menu.hidden && !estaAberta(); dica.classList.toggle('on', on); corpo.style.cursor = on ? 'pointer' : ''; dx = chegar(dx, cursor.px, 14, dt); dy = chegar(dy, cursor.py, 14, dt); dica.style.transform = `translate3d(${dx}px,${dy}px,0)`;
  medidas.quadros++; medidas.soma += cru; if (medidas.quadros > 5) medidas.pior = Math.max(medidas.pior, cru);
}

/* gestos sobre as cenas */
$('#trabalhos').addEventListener('click', (e) => { if (e.target.closest('a,button')) return; const h = C.helice; if (h?.sobre >= 0 || (toque && h)) { const r = h.retangulo(); if (e.clientX > r.x && e.clientX < r.x + r.l && e.clientY > r.y && e.clientY < r.y + r.a) abrir(GALERIA[h.ativo].id, r); } });
$('#contato').addEventListener('pointerdown', (e) => { if (e.target.closest('a,button')) return; if (C.letras?.pegar()) { corpo.classList.add('pegando'); e.preventDefault(); } });
addEventListener('pointerup', () => { C.letras?.soltarMao(); corpo.classList.remove('pegando'); }); addEventListener('pointercancel', () => C.letras?.soltarMao());
$('.repete').onclick = () => C.letras?.soltar();

/* carga */
let mostrado = 0, alvoConta = 0; const conta = $('.conta');
const marcar = (x) => { alvoConta = Math.max(alvoConta, x); };
function contador() { mostrado += (alvoConta - mostrado) * .16; const n = alvoConta >= 100 && mostrado > 99 ? 100 : Math.floor(mostrado); conta.textContent = n; entrada.style.gap = `${.06 + n * .0045}em`; if (n < 100) requestAnimationFrame(contador); else portao(); }
let aberto = false;
// A música entra junto com a foto. Navegador nenhum deixa um site fazer barulho antes do primeiro toque, então, se ele negar, a cortina espera por esse toque
const naCapa = !destinoInicial && ancora.length < 2;
async function portao() {
  if (!naCapa) return abrirPagina(); if (await som.podeSozinho()) { abrirPagina(); musica(true, 1.6); return; }
  const p = $('.portao'); p.hidden = false; entrada.classList.add('pede'); if (!toque) $('.com-musica').focus({ preventScroll: true });
  const entrar = (com) => { if (aberto) return; clearTimeout(prazo); if (com) musica(true, 1.6); abrirPagina(); };
  entrada.addEventListener('click', (e) => entrar(!e.target.closest('.sem-musica')));
  // quem não tocar entra assim mesmo, e a música começa no primeiro toque
  const prazo = setTimeout(() => { entrar(false); const sinais = ['click', 'keydown'], um = (e) => { sinais.forEach((n) => removeEventListener(n, um, true)); if (!e.target.closest?.('.som') && !som.ligado) musica(true, 1.6); }; sinais.forEach((n) => addEventListener(n, um, true)); }, 9000);
}
function abrirPagina() {
  if (aberto) return; aberto = true; corpo.classList.remove('carregando'); entrada.classList.add('abre'); corpo.classList.add('pronta'); posicoes(); palco?.medir(); lenis?.start(); C.abertura?.entrar(); observar();
  if (ancora.length > 1 && !destinoInicial) irPara(document.getElementById(ancora.slice(1)), true); if (destinoInicial) { irPara($(destinoInicial === 'fina' ? '#fina' : '#trabalhos'), true); if (!abrir(destinoInicial, null, false)) history.replaceState({}, '', '/'); }
  setTimeout(() => entrada.remove(), 2200); if (palco) setTimeout(() => adiantar(TRABALHOS), 2500);
}
// em tela em pé a mola contorna o texto: entra entre o título e a foto, passa por trás dela e sai depois do último parágrafo
function trilhaEmPe(h) {
  const fim = (q) => { const e = $(q); let y = 0; for (let x = e; x && x !== els.sobre; x = x.offsetParent) y += x.offsetTop; return [y / h, (y + e.offsetHeight) / h]; };
  const [, t] = fim('.sobre .grande'), [a, b] = fim('.foto-viva'), [, x] = fim('.sobre-texto'), v = a - t, f = b - a;
  return [[1.25, t + v * .18], [.86, t + v * .36, -.1], [.42, t + v * .62, -.1], [.04, a + f * .10, -.3], [.12, a + f * .5, -.4], [.7, a + f * .62, -.4], [1.02, a + f * .80, -.3], [1.22, b + (x - b) * .3, -.2], [1.2, b + (x - b) * .8, -.2], [.9, x + (1 - x) * .42, -.1], [.4, x + (1 - x) * .55, -.1], [-.25, x + (1 - x) * .8]];
}
async function comecar() {
  requestAnimationFrame(contador); marcar(12);
  try {
    await Promise.all([carregarNucleo(), document.fonts.load('900 40px "Mona Sans Variable"')]); marcar(35); palco = new Palco($('#tela'));
    // se o aparelho derrubar o 3D e não devolver, a página segue com cores chapadas e fotos
    let queda; $('#tela').addEventListener('webglcontextlost', () => { queda = setTimeout(() => { corpo.classList.add('sem-3d'); tons(); }, 2500); }); $('#tela').addEventListener('webglcontextrestored', () => { clearTimeout(queda); corpo.classList.remove('sem-3d'); });
    C.abertura = palco.juntar(new Abertura($('#inicio')));
    C.fita = palco.juntar(new Fita(els.sobre, (fino, h) => fino
      ? trilhaEmPe(h)
      : [[1.10, .02], [.95, .09, -.1], [.92, .24, -.2], [.94, .36, -.3], [.62, .455, -.3], [.20, .43, -.2], [.06, .56, -.2], [.10, .76, -.3], [.24, .90, -.3], [.52, .945, -.2], [.84, .925, -.1], [1.12, .985]]));
    C.oficio = palco.juntar(new Liso(els.oficio, CORES.papel)); C.helice = palco.juntar(new Helice(els.trabalhos, GALERIA)); C.cerebro = palco.juntar(new Cerebro(els.fina, $('.rotulos'))); C.multidao = palco.juntar(new Multidao(els.trajetoria));
    C.formatura = palco.juntar(new Liso(els.formatura, CORES.rosa)); C.certificados = palco.juntar(new Liso(els.certificados, CORES.papel)); C.letras = palco.juntar(new Letras($('#contato')));
    for (const c of [C.cerebro, C.multidao]) c.nitidez = () => palco.nitidezDe(c); C.letras.sobraEmbaixo = () => $('#contato footer').offsetHeight;
    C.helice.escuta = (k) => fichas.forEach((f, i) => { f.style.setProperty('--dir', i > k ? 1 : -1); f.classList.toggle('on', i === k); });
    marcar(50); if (naCapa) som.preparar().catch(() => {}); let feito = 0; const um = (p) => p.catch((e) => console.warn(e)).then(() => marcar(50 + ++feito * 16));
    await um(C.abertura.carregar()); posicoes(); palco.medir(); requestAnimationFrame(laco); await Promise.all([um(C.helice.carregar()), um(C.cerebro.carregar())]);
    for (const c of palco.capitulos) await palco.aquecer(c);
    C.letras.carregar().then(() => palco.aquecer(C.letras)); // pode chegar depois: está no fim da página
  } catch (e) { console.error(e); palco = null; corpo.classList.add('sem-3d'); fichas.forEach((f, i) => f.classList.toggle('on', i === 0)); posicoes(); requestAnimationFrame(laco); }
  marcar(100);
}
let tr; const remedir = () => { clearTimeout(tr); tr = setTimeout(() => { posicoes(); palco?.medir(); }, 120); };
addEventListener('resize', remedir); new ResizeObserver(() => { if (aberto) remedir(); }).observe($('#pagina'));
document.addEventListener('visibilitychange', () => { antes = performance.now(); });
comecar();
