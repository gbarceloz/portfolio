// Certificados: saem de um maço, viram para a pessoa e inclinam com o cursor. Os três links foram conferidos no site de quem emitiu.
import { tela, $, $$, arquivo, calmo, chegar, cursor, entre, mistura, suave, toque } from './util.js';
const CERT = [
  ['cert-caldeira', 1280, 873, 'Programação Java', 'Geração Caldeira, Instituto Caldeira. 220 horas, dezembro de 2026.'],
  ['cert-ml', 958, 763, 'Machine Learning Specialization', 'DeepLearning.AI e Stanford Online, três cursos. Agosto de 2026.', 'https://coursera.org/verify/specialization/84SBXXHGM8W0'],
  ['cert-alura', 712, 512, 'Desenvolvimento e Orquestração com IA Generativa', 'Oracle e Alura, 27 horas. Agosto de 2026.', 'https://cursos.alura.com.br/degree/certificate/ec633a55-a835-4ca8-8325-4869fc3a2a99'],
  ['cert-nvidia', 681, 522, 'AI Infrastructure and Operations Fundamentals', 'NVIDIA, pela Coursera. Agosto de 2026.', 'https://coursera.org/verify/JICQ5IZVBV38'],
];
// escreve no estilo só o que mudou desde o quadro anterior
const por = (c, nome, v) => { const m = c._v ||= {}; if (m[nome] !== v) { m[nome] = v; c.style.setProperty(nome, v); } };
export class Certificados {
  constructor(el) {
    this.el = el; $('.mesa', el).innerHTML = CERT.map(([f, l, a, n]) => `<figure class="cert" style="--asp:${l}/${a}"><img src="${arquivo(`/imagens/${f}.webp`)}" width="${l}" height="${a}" alt="Certificado: ${n}" loading="lazy" draggable="false"></figure>`).join('');
    $('.lista-cert', el).innerHTML = CERT.map(([, , , n, d, u]) => `<li><h3>${n}</h3><div><p>${d}${u ? `<br><a class="link" href="${u}" target="_blank" rel="noopener">Conferir o certificado</a>` : ''}</p></div></li>`).join('');
    this.c = $$('.cert', el); this.li = $$('.lista-cert li', el); this.s = this.c.map(() => ({ rx: 0, ry: 0, z: 0 })); this.ativo = -1; this.pos = -1;
  }
  quadro(p, dt) {
    const n = this.c.length, bruto = suave(p, 0, .06) * 1 - 1 + entre((p - .06) / .88) * (n - .01), k = entre(Math.floor(bruto), 0, n - 1), alvo = bruto < 0 ? bruto : k; this.pos = calmo ? k : chegar(this.pos, alvo, 6, dt);
    if (k !== this.ativo) { this.ativo = k; this.li.forEach((l, i) => l.classList.toggle('on', i === k)); }
    const w = tela.l, h = tela.a;
    this.c.forEach((c, i) => {
      const d = i - this.pos, s = this.s[i], frente = Math.abs(d) < .5; let a = 0, b = 0;
      if (frente && !toque && !calmo) { a = -cursor.sy * 13; b = cursor.sx * 17; }
      s.rx = chegar(s.rx, a, 7, dt); s.ry = chegar(s.ry, b, 7, dt); if (!toque) { por(c, '--luz', frente ? .55 : 0); por(c, '--lx', (cursor.sx * .5 + .5).toFixed(3)); por(c, '--ly', (cursor.sy * .5 + .5).toFixed(3)); }
      let x, y, z, rx, ry, rz;
      if (d >= 0) { const m = Math.min(d, 3); x = m * w * .035; y = m * h * (w < h * .9 ? .018 : .045) + suave(-this.pos, 0, 1) * h * .7; z = -m * 170; rx = m * 5; ry = -m * 9; rz = m * 3.2; }
      else { const m = Math.min(-d, 1.4); x = m * w * .5; y = -m * m * h * .75; z = m * 320; rx = m * 65; ry = m * 50; rz = m * 32; }
      por(c, 'transform', `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateX(${(rx + s.rx).toFixed(2)}deg) rotateY(${(ry + s.ry).toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`); por(c, 'opacity', d < -.95 ? 0 : 1); por(c, 'visibility', d < -1.3 ? 'hidden' : 'visible'); por(c, 'z-index', 20 - i);
    });
  }
}
