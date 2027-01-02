// Música do botão do topo: um trecho de 33 segundos em repetição, sem emenda. O arquivo só é baixado quando a pessoa pede.
import { arquivo } from './util.js';
const FOLGA = .2, TRECHO = 33, VOLUME = .55; // o arquivo tem 0,2 s a mais de cada lado, já em sequência, para o atraso do formato não virar silêncio
export const som = {
  ligado: false, c: null,
  async baixar() {
    const b = await fetch(arquivo('/audio/musica.mp3')).then((r) => { if (!r.ok) throw new Error('música: ' + r.status); return r.arrayBuffer(); });
    const f = this.fonte = this.c.createBufferSource(); f.buffer = await this.c.decodeAudioData(b); f.loop = true; f.loopStart = FOLGA; f.loopEnd = FOLGA + TRECHO; f.connect(this.saida); f.start(0, FOLGA);
  },
  volume(v, dura) { const g = this.saida.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + dura); },
  // liga ou desliga; devolve se ficou ligado. O contexto nasce dentro do toque, senão o celular não deixa tocar
  async trocar() {
    this.ligado = !this.ligado; clearTimeout(this.espera);
    if (!this.ligado) { if (this.c) { this.volume(0, .35); this.espera = setTimeout(() => this.c.suspend(), 400); } return false; }
    if (!this.c) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} this.c = new (window.AudioContext || window.webkitAudioContext)(); this.saida = this.c.createGain(); this.saida.gain.value = 0; this.saida.connect(this.c.destination); }
    const acordou = this.c.resume();
    try { await (this.pronta ||= this.baixar()); await acordou; } catch (e) { console.warn(e); this.pronta = null; this.ligado = false; return false; }
    if (this.ligado) this.volume(VOLUME, .8); return this.ligado;
  },
};
// fora da aba a música para; na volta, continua de onde estava
document.addEventListener('visibilitychange', () => { if (!som.ligado || !som.c) return; if (document.hidden) som.c.suspend(); else som.c.resume(); });
