// Página de cada trabalho: nasce do cartão 3D, tem endereço próprio (/trabalho/nome) e fecha de volta para ele.
import { TRABALHOS } from './trabalhos.js';
import { $, $$, arquivo, calmo } from './util.js';
import { observar } from './texto.js';
const folha = $('.folha'); let aberta = null, foco = null, ao = {};
export const prepararFolha = (x) => { ao = x; };
const img = (f, alt) => `<img src="${arquivo(`/imagens/${f}.webp`)}" alt="${alt}" loading="lazy">`;

export function abrir(id, caixa, historico = true) {
  const i = TRABALHOS.findIndex((t) => t.id === id); if (i < 0) return false; const t = TRABALHOS[i], p = TRABALHOS[(i + 1) % TRABALHOS.length], outras = t.telas.slice(1);
  const nova = !aberta; if (nova) foco = document.activeElement; aberta = id;
  const q = caixa || { x: innerWidth * .2, y: innerHeight * .95, l: innerWidth * .6, a: 20 }, s = folha.style;
  s.setProperty('--f', t.fundo); s.setProperty('--c', t.cor); s.setProperty('--pf', p.fundo); s.setProperty('--pc', p.cor);
  const lados = () => { s.setProperty('--t', `${Math.max(0, q.y)}px`); s.setProperty('--e', `${Math.max(0, q.x)}px`); s.setProperty('--b', `${Math.max(0, innerHeight - q.y - q.a)}px`); s.setProperty('--d', `${Math.max(0, innerWidth - q.x - q.l)}px`); };
  folha.innerHTML = `<button class="bot fecha" type="button">Voltar</button>
    <div class="alto"><h2 id="folha-nome">${t.nome}</h2><p data-surge>${t.resumo}</p><div class="idas" data-surge><a class="bot" href="${t.url}" target="_blank" rel="noopener">${t.rotuloUrl}</a>${t.codigo ? `<a class="link" href="${t.codigo}" target="_blank" rel="noopener">Ver o código</a>` : ''}</div></div>
    <div class="capa" data-surge>${img(t.telas[0], `Tela de ${t.nome}`)}</div>
    <dl>${t.fatos.map(([a, b]) => `<div data-surge><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
    <div class="partes">${t.partes.map(([a, b], k) => { const f = k === 0 && t.retrato ? t.retrato : outras[t.retrato ? k - 1 : k]; return `<article class="parte ${f ? '' : 'sofigura'}"><div data-surge><h3>${a}</h3><p>${b}</p></div>${f ? `<figure data-surge class="${f === t.retrato ? 'pe' : ''}">${img(f, `${t.nome}: ${a.toLowerCase()}`)}</figure>` : ''}</article>`; }).join('')}</div>
    <button class="prox" type="button"><span>Próximo trabalho</span><strong>${p.nome}</strong></button>`;
  folha.scrollTop = 0; observar(folha);
  if (nova) { folha.classList.remove('aberta'); lados(); folha.hidden = false; folha.getBoundingClientRect(); requestAnimationFrame(() => folha.classList.add('aberta')); ao.abriu?.(); setTimeout(() => { if (aberta) ao.coberto?.(true); }, calmo ? 20 : 950); }
  $('.fecha', folha).onclick = () => fechar(); $('.prox', folha).onclick = () => abrir(p.id, null);
  $('.fecha', folha).focus({ preventScroll: true }); document.title = `${t.nome} | Gabriel Barcelos`;
  if (historico) history[nova ? 'pushState' : 'replaceState']({ id }, '', `/trabalho/${id}`);
  return true;
}
export function fechar(historico = true) {
  if (!aberta) return; const id = aberta; aberta = null; ao.coberto?.(false); ao.fechou?.(id); folha.classList.remove('aberta'); setTimeout(() => { if (!aberta) { folha.hidden = true; folha.innerHTML = ''; } }, calmo ? 20 : 950);
  foco?.focus?.({ preventScroll: true }); document.title = 'Gabriel Barcelos, desenvolvedor de software'; if (historico) history.pushState({}, '', '/#trabalhos');
}
addEventListener('keydown', (e) => {
  if (!aberta) return; if (e.key === 'Escape') fechar();
  if (e.key === 'Tab') { const xs = $$('a,button', folha), a = xs[0], b = xs.at(-1); if (e.shiftKey && document.activeElement === a) { b.focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === b) { a.focus(); e.preventDefault(); } }
});
export const estaAberta = () => !!aberta;
