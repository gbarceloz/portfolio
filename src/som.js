// Música do botão do topo: um trecho de 33 segundos em repetição, sem emenda. Na capa começa junto com a foto; em outra página, só quando a pessoa pede.
import { arquivo } from './util.js';
const FOLGA = .2, TRECHO = 33, VOLUME = .55; // o arquivo tem 0,2 s a mais de cada lado, já em sequência, para o atraso do formato não virar silêncio
export const som = {
  ligado: false, c: null,
  // baixa e deixa pronto, sem tocar
  preparar() {
    if (!this.c) { this.c = new (window.AudioContext || window.webkitAudioContext)(); this.saida = this.c.createGain(); this.saida.gain.value = 0; this.saida.connect(this.c.destination); }
    return this.pronta ||= fetch(arquivo('/audio/musica.mp3')).then((r) => { if (!r.ok) throw new Error('música: ' + r.status); return r.arrayBuffer(); }).then((b) => this.c.decodeAudioData(b)).then((b) => { this.trecho = b; }).catch((e) => { this.pronta = null; throw e; });
  },
  // o navegador deixa tocar sem a pessoa tocar na tela? Quando não deixa, o pedido fica sem resposta, por isso o prazo
  async podeSozinho() { try { this.preparar().catch(() => {}); await Promise.race([this.c.resume(), new Promise((ok) => setTimeout(ok, 300))]); return this.c.state === 'running'; } catch { return false; } },
  volume(v, dura) { const g = this.saida.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + dura); },
  // devolve se ficou ligado. Precisa ser chamado dentro do toque, senão o celular não deixa tocar
  async ligar(subida = .8) {
    this.ligado = true; clearTimeout(this.espera);
    try {
      const pronta = this.preparar(); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
      const acordou = this.c.resume(); await pronta; await acordou;
      if (!this.fonte) { const f = this.fonte = this.c.createBufferSource(); f.buffer = this.trecho; f.loop = true; f.loopStart = FOLGA; f.loopEnd = FOLGA + TRECHO; f.connect(this.saida); f.start(0, FOLGA); }
    } catch (e) { console.warn(e); this.ligado = false; return false; }
    if (this.ligado) this.volume(VOLUME, subida); return this.ligado;
  },
  desligar() { this.ligado = false; if (this.c) { this.volume(0, .35); clearTimeout(this.espera); this.espera = setTimeout(() => this.c.suspend(), 400); } },
};
// fora da aba a música para; na volta, continua de onde estava
document.addEventListener('visibilitychange', () => { if (!som.ligado || !som.c) return; if (document.hidden) som.c.suspend(); else som.c.resume(); });
