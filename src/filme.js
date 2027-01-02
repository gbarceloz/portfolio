// Filme de 120 quadros feito no Blender. A rolagem escolhe o quadro; entre dois quadros, os dois se misturam.
import { arquivo, calmo, chegar, leve, toque } from './util.js';
const TOTAL = 120;
// Uma imagem aberta ocupa 4 MB. Por isso os arquivos ficam guardados fechados e só se abrem os que estão perto do quadro atual.
const CHAVE = toque ? 16 : 8, VIZINHOS = leve ? 6 : 9;
export class Filme {
  constructor(tela) { this.t = tela; this.k = tela.getContext('2d'); this.q = []; this.b = []; this.abrindo = new Set(); this.pos = 0; this.ultimo = -1; this.passo = leve ? 2 : 1; this.opcoes = toque && innerWidth < 800 ? { resizeWidth: 1100, resizeHeight: 739, resizeQuality: 'high' } : undefined; }
  // primeiro um quadro a cada oito, depois os do meio: o filme já anda antes de tudo chegar
  async carregar() {
    if (this.comecou) return; this.comecou = true; const ordem = []; for (const s of [8, 4, 2, 1]) { if (s < this.passo) break; for (let i = 0; i < TOTAL; i += s) if (!ordem.includes(i)) ordem.push(i); } if (!ordem.includes(119)) ordem.splice(15, 0, 119);
    let j = 0; const um = async () => { while (j < ordem.length) { const i = ordem[j++]; try { this.b[i] = await fetch(arquivo(`/filme/${String(i).padStart(3, '0')}.webp`)).then((r) => { if (!r.ok) throw r; return r.blob(); }); if (this.fica(i)) await this.abrir(i); } catch {} } };
    await Promise.all(Array.from({ length: 4 }, um));
  }
  fica(i) { return i % CHAVE === 0 || i === 119 || Math.abs(i - this.pos) <= VIZINHOS; }
  async abrir(i) {
    if (!this.b[i] || this.q[i] || this.abrindo.has(i)) return; this.abrindo.add(i);
    try { const x = await createImageBitmap(this.b[i], this.opcoes || {}); if (this.fica(i)) { this.q[i] = x; this.ultimo = -1; } else x.close(); } catch {} this.abrindo.delete(i);
  }
  // abre os quadros em volta do atual e fecha os que ficaram para trás
  arejar(a) { if (a === this.centro) return; this.centro = a; for (let d = 0; d <= VIZINHOS && this.abrindo.size < 4; d++) { this.abrir(a + d); if (d) this.abrir(a - d); } this.q.forEach((x, i) => { if (x && !this.fica(i)) { x.close(); this.q[i] = undefined; } }); }
  perto(i) { for (let d = 0; d < TOTAL; d++) { if (this.q[i - d]) return this.q[i - d]; if (this.q[i + d]) return this.q[i + d]; } }
  quadro(p, dt) {
    this.pos = calmo ? p * 119 : chegar(this.pos, p * 119, 10, dt); const a = Math.floor(this.pos), f = this.pos - a; this.arejar(a); if (Math.abs(this.pos - this.ultimo) < .01) return; const x = this.perto(a); if (!x) return; this.ultimo = this.pos;
    if (this.t.width !== x.width) { this.t.width = x.width; this.t.height = x.height; }
    const k = this.k; k.globalCompositeOperation = 'copy'; k.globalAlpha = 1; const y = this.q[a + 1];
    if (y && f > .02 && f < .98) { k.globalAlpha = 1 - f; k.drawImage(x, 0, 0); k.globalCompositeOperation = 'lighter'; k.globalAlpha = f; k.drawImage(y, 0, 0); } else k.drawImage(f > .5 && y ? y : x, 0, 0);
  }
}
