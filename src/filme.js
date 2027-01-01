// Filme de 120 quadros feito no Blender. A rolagem escolhe o quadro; entre dois quadros, os dois se misturam.
import { arquivo, calmo, chegar, leve } from './util.js';
const TOTAL = 120;
export class Filme {
  constructor(tela) { this.t = tela; this.k = tela.getContext('2d'); this.q = []; this.pos = 0; this.ultimo = -1; this.passo = leve ? 2 : 1; }
  // primeiro um quadro a cada oito, depois os do meio: o filme já anda antes de tudo chegar
  async carregar() {
    if (this.comecou) return; this.comecou = true; const ordem = []; for (const s of [8, 4, 2, 1]) { if (s < this.passo) break; for (let i = 0; i < TOTAL; i += s) if (!ordem.includes(i)) ordem.push(i); } if (!ordem.includes(119)) ordem.splice(15, 0, 119);
    let j = 0; const um = async () => { while (j < ordem.length) { const i = ordem[j++]; try { const b = await fetch(arquivo(`/filme/${String(i).padStart(3, '0')}.webp`)).then((r) => { if (!r.ok) throw r; return r.blob(); }); this.q[i] = await createImageBitmap(b); this.ultimo = -1; } catch {} } };
    await Promise.all(Array.from({ length: 6 }, um));
  }
  perto(i) { for (let d = 0; d < TOTAL; d++) { if (this.q[i - d]) return this.q[i - d]; if (this.q[i + d]) return this.q[i + d]; } }
  quadro(p, dt) {
    this.pos = calmo ? p * 119 : chegar(this.pos, p * 119, 10, dt); const a = Math.floor(this.pos), f = this.pos - a; if (Math.abs(this.pos - this.ultimo) < .01) return; const x = this.perto(a); if (!x) return; this.ultimo = this.pos;
    if (this.t.width !== x.width) { this.t.width = x.width; this.t.height = x.height; }
    const k = this.k; k.globalCompositeOperation = 'copy'; k.globalAlpha = 1; const y = this.q[a + 1];
    if (y && f > .02 && f < .98) { k.globalAlpha = 1 - f; k.drawImage(x, 0, 0); k.globalCompositeOperation = 'lighter'; k.globalAlpha = f; k.drawImage(y, 0, 0); } else k.drawImage(f > .5 && y ? y : x, 0, 0);
  }
}
