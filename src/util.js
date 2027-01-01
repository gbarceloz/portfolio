/* global __VERSAO__ */
export const arquivo = (u) => `${u}?v=${__VERSAO__}`;
export const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const toque = matchMedia('(hover: none)').matches;
export const leve = toque || innerWidth < 800 || (navigator.hardwareConcurrency || 8) <= 4;
// Tela: l e a são a largura e a altura que nunca mudam enquanto a pessoa rola; g é a altura sem a barra do navegador do celular.
// A barra some e volta o tempo todo: se a cena 3D acompanhasse, seria refeita a cada vez.
export const tela = { l: innerWidth, a: innerHeight, g: innerHeight };
const regua = ['100svh', '100lvh'].map((h) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;top:0;left:0;width:0;height:${h};visibility:hidden;pointer-events:none`; document.body.append(d); return d; });
export function medirTela() { const l = document.documentElement.clientWidth, a = regua[0].offsetHeight || innerHeight, g = Math.max(a, regua[1].offsetHeight || a), mudou = l !== tela.l || a !== tela.a || g !== tela.g; Object.assign(tela, { l, a, g }); return mudou; }
medirTela();
export const entre = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const faixa = (x, a, b) => entre((x - a) / (b - a));
export const suave = (x, a = 0, b = 1) => { const t = faixa(x, a, b); return t * t * (3 - 2 * t); };
export const mistura = (a, b, t) => a + (b - a) * t;
// aproximação que dá o mesmo resultado a 60 ou a 144 quadros por segundo
export const chegar = (a, b, rapidez, dt) => mistura(a, b, 1 - Math.exp(-rapidez * dt));
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export const CORES = { erva: '#bcd84a', papel: '#f2f5e9', tinta: '#12150c', rosa: '#e6187a', violeta: '#4a22e0' };
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

// cursor: posição na tela (-1 a 1), suavizada, e velocidade
export const cursor = { x: 0, y: 0, sx: 0, sy: 0, vx: 0, vy: 0, px: innerWidth / 2, py: tela.a / 2, mexeu: false, ativo: false };
let ax = 0, ay = 0;
addEventListener('pointermove', (ev) => {
  cursor.px = ev.clientX; cursor.py = ev.clientY;
  cursor.x = (ev.clientX / innerWidth) * 2 - 1; cursor.y = 1 - (ev.clientY / tela.g) * 2;
  if (!cursor.mexeu) { ax = cursor.sx = cursor.x; ay = cursor.sy = cursor.y; }
  cursor.mexeu = cursor.ativo = true;
}, { passive: true });
document.addEventListener('pointerleave', () => { cursor.ativo = false; });
// quando o toque vira rolagem o navegador avisa com pointercancel, não com pointerup
addEventListener('pointercancel', () => { cursor.ativo = false; });
addEventListener('pointerup', (ev) => { if (ev.pointerType === 'touch') cursor.ativo = false; });
addEventListener('pointerdown', (ev) => { cursor.ativo = true; cursor.x = ax = (ev.clientX / innerWidth) * 2 - 1; cursor.y = ay = 1 - (ev.clientY / tela.g) * 2; cursor.mexeu = true; }, { passive: true });
export function atualizarCursor(dt) {
  const d = Math.max(dt, 1e-3);
  cursor.vx = chegar(cursor.vx, (cursor.x - ax) / d, 18, dt); cursor.vy = chegar(cursor.vy, (cursor.y - ay) / d, 18, dt);
  ax = cursor.x; ay = cursor.y;
  if (toque) return; // no toque não há cursor para a cena seguir: cada dedo na tela daria um tranco na câmera
  cursor.sx = chegar(cursor.sx, cursor.x, 6, dt); cursor.sy = chegar(cursor.sy, cursor.y, 6, dt);
}
