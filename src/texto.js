// Movimento dos textos: linhas que sobem, letras que se alargam perto do cursor, números que contam.
import { $$, calmo, cursor, toque } from './util.js';

export function partir(el) {
  if (el.dataset.feito) return; el.dataset.feito = 1;
  const txt = el.textContent.trim(); el.setAttribute('aria-label', txt); if (!/^H\d$/.test(el.tagName)) el.setAttribute('role', 'text');
  let i = 0;
  const nos = [...el.childNodes].flatMap((n) => (n.nodeName === 'BR' ? [n] : n.textContent.split(/(\s+)/).filter(Boolean).map((p) => (/^\s+$/.test(p) ? document.createTextNode(' ') : palavra(p, i++)))));
  el.replaceChildren(...nos);
}
function palavra(p, i) { const a = document.createElement('span'), b = document.createElement('span'); a.className = 'pal'; a.ariaHidden = 'true'; b.textContent = p; b.style.setProperty('--i', i); a.append(b); return a; }

const olho = new IntersectionObserver((xs) => xs.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('visto'); olho.unobserve(x.target); if (x.target.dataset.conta) contar(x.target); } }), { threshold: .25, rootMargin: '0px 0px -8% 0px' });
export function observar(raiz = document) { $$('[data-sobe]', raiz).forEach(partir); $$('[data-sobe],[data-surge],[data-conta]', raiz).forEach((e) => olho.observe(e)); }

export function contar(el, ate = +el.dataset.conta, dura = 1300) {
  if (calmo) { el.textContent = ate.toLocaleString('pt-BR'); return; }
  const t0 = performance.now(); const f = (t) => { const k = Math.min(1, (t - t0) / dura), e = 1 - (1 - k) ** 4; el.textContent = Math.round(ate * e).toLocaleString('pt-BR'); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f);
}

// letras elásticas: a largura da fonte responde à distância do cursor
export function elastico(el) {
  if (toque || calmo) return () => {};
  const txt = el.textContent; el.setAttribute('aria-label', txt); el.innerHTML = [...txt].map((c) => `<span aria-hidden="true" class="ela">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
  const ls = $$('.ela', el), v = ls.map(() => 0); let dentro = false; el.addEventListener('pointerenter', () => { dentro = true; }); el.addEventListener('pointerleave', () => { dentro = false; });
  return (dt) => { let parado = !dentro; const b = dentro ? ls.map((l) => l.getBoundingClientRect()) : null; ls.forEach((l, i) => { const a = dentro ? Math.max(0, 1 - Math.abs(cursor.px - (b[i].left + b[i].width / 2)) / 130) : 0; v[i] += (a - v[i]) * (1 - Math.exp(-10 * dt)); if (v[i] > .003) parado = false; if (!parado) l.style.fontStretch = `${75 + v[i] * 50}%`; }); };
}

// botões que chegam perto do cursor
export function ima(el, forca = .28) {
  if (toque || calmo) return;
  el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.setProperty('--ix', `${(e.clientX - r.left - r.width / 2) * forca}px`); el.style.setProperty('--iy', `${(e.clientY - r.top - r.height / 2) * forca}px`); });
  el.addEventListener('pointerleave', () => { el.style.setProperty('--ix', '0px'); el.style.setProperty('--iy', '0px'); });
}
