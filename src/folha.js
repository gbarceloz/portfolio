// Página de cada trabalho: abre com a passagem do projeto, mostra as telas num carrossel 3D e tem endereço próprio (/trabalho/nome).
import { GALERIA, TRABALHOS } from './trabalhos.js';
import { $, $$, arquivo, calmo, cursor, rgb } from './util.js';
import { observar, ima } from './texto.js';
import { Carrossel } from './cenas/carrossel.js';
const folha = $('.folha'), corpo = document.body; let aberta = null, foco = null, ao = {}, anel = null, tFim;
export const prepararFolha = (x) => { ao = x; };
const SETA = (d) => `<svg viewBox="0 0 28 20" width="28" height="20" aria-hidden="true"><path d="${d < 0 ? 'M12 2 L4 10 L12 18 M4 10 H26' : 'M16 2 L24 10 L16 18 M24 10 H2'}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export function abrir(id, caixa, historico = true) {
  const i = TRABALHOS.findIndex((t) => t.id === id); if (i < 0) return false; if (aberta === id) return true;
  const t = TRABALHOS[i], p = t.foraDaGaleria ? GALERIA[0] : GALERIA[(GALERIA.indexOf(t) + 1) % GALERIA.length], palco = ao.palco?.(), nova = !aberta; clearTimeout(tFim);
  if (nova) foco = document.activeElement; aberta = id;
  const s = folha.style; s.setProperty('--f', t.fundo); s.setProperty('--c', t.cor); s.setProperty('--pf', p.fundo); s.setProperty('--pc', p.cor);
  folha.innerHTML = `<button class="bot fecha" type="button">Voltar</button>
    <div class="vitrine">
      <h2 id="folha-nome">${t.nome}</h2>
      <div class="anel" role="group" aria-roledescription="carrossel" aria-label="Telas de ${t.nome}"></div>
      <div class="legenda"><ol class="quadros">${t.quadros.map((q, k) => `<li class="${k ? '' : 'on'}"><img src="${arquivo(`/imagens/grande/${q.foto}.webp`)}" alt="" loading="lazy"><h3>${q.titulo}</h3><p>${q.texto}</p></li>`).join('')}</ol>
        <div class="comando"><div class="setas"><button class="bot seta" type="button" data-vira="-1" aria-label="Tela anterior">${SETA(-1)}</button><div class="marcas">${t.quadros.map((q, k) => `<button type="button" data-vai="${k}" aria-label="Tela ${k + 1}: ${q.titulo}" aria-current="${!k}"></button>`).join('')}</div><button class="bot seta" type="button" data-vira="1" aria-label="Próxima tela">${SETA(1)}</button></div>
        <div class="idas"><a class="bot" href="${t.url}" target="_blank" rel="noopener">${t.rotuloUrl}</a>${t.codigo ? `<a class="link" href="${t.codigo}" target="_blank" rel="noopener">Ver o código</a>` : ''}</div></div></div>
    </div>
    <div class="resto"><dl>${t.fatos.map(([a, b]) => `<div data-surge><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
    <button class="prox" type="button"><span>Próximo trabalho</span><strong>${p.nome}</strong></button></div>`;
  folha.scrollTop = 0; ultimo = 0; folha.classList.remove('desce'); observar(folha); $$('.seta', folha).forEach((b) => ima(b));
  if (palco) {
    anel ||= new Carrossel(); if (!nova) palco.congelar(); const mini = ao.miniaturas?.(i) || {}; t.quadros.forEach((q) => { q.mini = mini[q.foto]; });
    anel.escuta = (k) => { $$('.quadros li', folha).forEach((l, j) => l.classList.toggle('on', j === k)); $$('.marcas button', folha).forEach((b, j) => b.setAttribute('aria-current', j === k)); };
    anel.montar(i, t, (x) => palco.r.initTexture(x)); const q = caixa ? [(caixa.x + caixa.l / 2) / innerWidth, (caixa.y + caixa.a / 2) / innerHeight] : [.5, nova ? .5 : .9]; palco.abrir(anel, i, rgb(t.cor), ...q); gestos();
  }
  folha.classList.remove('aberta'); folha.hidden = false; folha.getBoundingClientRect(); requestAnimationFrame(() => folha.classList.add('aberta')); corpo.classList.add('em-folha'); if (nova) ao.abriu?.();
  $('.fecha', folha).onclick = () => fechar(); $('.prox', folha).onclick = () => abrir(p.id, null);
  $('.comando', folha).onclick = (e) => { const b = e.target.closest('button'); if (!b || !anel) return; if (b.dataset.vira) anel.virar(+b.dataset.vira); else if (b.dataset.vai) anel.escolher(+b.dataset.vai); };
  $('.fecha', folha).focus({ preventScroll: true }); document.title = `${t.nome} | Gabriel Barcelos`;
  if (historico) history[nova ? 'pushState' : 'replaceState']({ id }, '', `/trabalho/${id}`);
  return true;
}
// arrastar com inércia, toque nas vizinhas e rolagem lateral
function gestos() {
  const el = $('.anel', folha); let x0 = 0, xa = 0, ta = 0, v = 0, ativo = false, puxou = false, roda = 0, espera = 0;
  el.addEventListener('pointerdown', (e) => { if (e.button) return; ativo = true; puxou = false; x0 = xa = e.clientX; ta = e.timeStamp; v = 0; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => {
    if (!ativo) { el.dataset.lado = anel.aperto(e.clientX); return; } const d = e.clientX - x0; if (!puxou && Math.abs(d) > 6) { puxou = true; anel.pegar(); el.classList.add('puxando'); }
    if (puxou) { anel.arrastar(d); const q = Math.max(1, e.timeStamp - ta); v = v * .6 + ((e.clientX - xa) / q) * 1000 * .4; xa = e.clientX; ta = e.timeStamp; }
  });
  const larga = (e) => { if (!ativo) return; ativo = false; el.classList.remove('puxando'); if (puxou) anel.soltar(e.timeStamp - ta > 90 ? 0 : v); else if (e.type === 'pointerup') { const k = anel.aperto(e.clientX); if (k) anel.virar(k); } };
  el.addEventListener('pointerup', larga); el.addEventListener('pointercancel', larga);
  el.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) < Math.abs(e.deltaY)) return; e.preventDefault(); if (e.timeStamp < espera) return; roda += e.deltaX; if (Math.abs(roda) > 60) { anel.virar(Math.sign(roda)); roda = 0; espera = e.timeStamp + 480; } }, { passive: false });
}
export function fechar(historico = true) {
  if (!aberta) return; const id = aberta; aberta = null; ao.palco?.()?.fechar(); ao.fechou?.(id); folha.classList.remove('aberta'); corpo.classList.remove('em-folha');
  tFim = setTimeout(() => { if (!aberta) { folha.hidden = true; folha.innerHTML = ''; anel?.desmontar(); } }, calmo ? 20 : 1000);
  foco?.focus?.({ preventScroll: true }); document.title = 'Gabriel Barcelos, desenvolvedor de software'; if (historico) history.pushState({}, '', id === 'fina' ? '/#fina' : '/#trabalhos');
}
addEventListener('keydown', (e) => {
  if (!aberta) return; if (e.key === 'Escape') fechar(); if (anel && e.key === 'ArrowRight') anel.virar(1); if (anel && e.key === 'ArrowLeft') anel.virar(-1);
  if (e.key === 'Tab') { const xs = $$('a,button', folha), a = xs[0], b = xs.at(-1); if (e.shiftKey && document.activeElement === a) { b.focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === b) { a.focus(); e.preventDefault(); } }
});
let ultimo = 0;
folha.addEventListener('scroll', () => { const y = folha.scrollTop; if (anel) anel.rolou = y; if (Math.abs(y - ultimo) > 6) { folha.classList.toggle('desce', y > ultimo && y > 80); ultimo = y; } }, { passive: true });
export const estaAberta = () => !!aberta;
export const escondida = () => aberta && folha.scrollTop > innerHeight * .98; // o carrossel já saiu da tela
