// O olho do topo: soma um acesso e mostra o total. Recarregar ou voltar em menos de 30 minutos ainda é o mesmo acesso
import { $ } from './util.js';

const MEIA_HORA = 30 * 60 * 1000;
export async function visitas() {
  let novo = true;
  try { novo = !(Date.now() - Number(localStorage.getItem('visita')) < MEIA_HORA); } catch { /* sem armazenamento, conta sempre */ }
  try {
    const r = await fetch('/api/visitas', { method: novo ? 'POST' : 'GET' });
    if (!r.ok) return;
    const { total } = await r.json(); if (!Number.isFinite(total)) return;
    try { localStorage.setItem('visita', Date.now()); } catch { /* idem */ }
    const olho = $('.olho'), cheio = total.toLocaleString('pt-BR'), frase = `${cheio} ${total === 1 ? 'acesso' : 'acessos'} ao portfólio`;
    $('b', olho).textContent = total < 10000 ? cheio : total.toLocaleString('pt-BR', { notation: 'compact' });
    $('.so', olho).textContent = frase; olho.title = frase; olho.hidden = false;
  } catch { /* contador fora do ar: o olho não aparece */ }
}
