// Som feito na hora, desligado até a pessoa pedir: cordas ao pentear, pingo no grafo, batida das letras.
const NOTAS = [196, 220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
export const som = {
  ligado: false, c: null,
  trocar() {
    this.ligado = !this.ligado;
    if (this.ligado && !this.c) { this.c = new AudioContext(); this.saida = this.c.createGain(); this.saida.gain.value = .5; const d = this.c.createDelay(1), r = this.c.createGain(); d.delayTime.value = .23; r.gain.value = .28; this.saida.connect(this.c.destination); this.saida.connect(d); d.connect(r); r.connect(d); r.connect(this.c.destination); }
    this.c?.[this.ligado ? 'resume' : 'suspend'](); return this.ligado;
  },
  nota(f, forca, dura, tipo = 'triangle', pan = 0) { if (!this.ligado) return; const c = this.c, t = c.currentTime, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); o.type = tipo; o.frequency.value = f; p.pan.value = pan; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(forca, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dura); o.connect(g).connect(p).connect(this.saida); o.start(t); o.stop(t + dura + .02); },
  corda(x, f) { this.nota(NOTAS[Math.min(9, Math.floor((x * .5 + .5) * 10))], .05 + f * .09, .9, 'triangle', x * .8); },
  pulso() { this.nota(880, .035, 1.4, 'sine'); this.nota(1318, .02, 1.8, 'sine'); },
  batida(f) { this.nota(70 + Math.random() * 25, .22 * f, .22, 'sine'); },
};
