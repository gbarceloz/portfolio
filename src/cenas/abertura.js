// Abertura: o retrato e o nome, sem nada na frente. O nome sobe letra por letra na entrada e desce com a rolagem.
import * as THREE from 'three';
import { Pintura, textura, v3 } from '../gl.js';
import { CORES, calmo, cursor, suave, toque } from '../util.js';

export class Abertura {
  constructor(el) {
    this.el = el; this.cena = new THREE.Scene(); this.fundo = new THREE.Color(CORES.erva); this.firme = this.inteiro = true; // firme: o rastro do cursor não entorta esta cena
    this.camera = new THREE.PerspectiveCamera(30, 1, .1, 60); this.camera.position.z = 18.66; this.entrada = 0;
  }
  async carregar() {
    const [retrato, roupa] = await Promise.all([textura('/imagens/gabriel.webp'), textura('/imagens/gabriel-roupa.webp'), document.fonts.load('900 100px "Mona Sans Variable"')]);
    this.retrato = retrato; this.roupa = roupa; this.montarRetrato();
  }
  montarRetrato() {
    this.letreiro = document.createElement('canvas'); this.texto = new THREE.CanvasTexture(this.letreiro);
    this.texto.generateMipmaps = false; this.texto.minFilter = THREE.LinearFilter;
    this.painel = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new Pintura({
      transparent: true, depthWrite: false,
      uniforms: { foto: { value: this.retrato }, roupa: { value: this.roupa }, texto: { value: this.texto }, caixa: { value: new THREE.Vector4() }, erva: { value: v3(CORES.erva) }, tinta: { value: v3(CORES.tinta) }, atras: { value: 0 }, entra: { value: 0 }, desce: { value: 0 }, move: { value: new THREE.Vector2() } },
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      // o nome troca de cor sozinho: escuro sobre o fundo claro, claro sobre a roupa escura
      fragmentShader: `varying vec2 u; uniform sampler2D foto, roupa, texto; uniform vec4 caixa; uniform vec3 erva, tinta; uniform float entra, desce, atras; uniform vec2 move;
        void main(){
          vec2 q = (u-caixa.xy-move-vec2(0.,(1.-entra)*-.35))/caixa.zw;
          vec4 f = vec4(0.);
          float esc = 0.;
          if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
            f = texture2D(foto,q);
            esc = smoothstep(.3,.7,texture2D(roupa,q).r);
          }
          vec2 w = u;
          float atraso = clamp(entra*1.9-w.x*.55-(1.-w.y)*.3,0.,1.); atraso = 1.-pow(1.-atraso,4.);
          w.y += (1.-atraso)*.5+desce*(.06+.10*w.x);
          float t = w.y>1.?0.:texture2D(texto,w).a*step(.001,atraso);
          vec3 c = f.rgb; float al = f.a;
          vec3 ct = mix(tinta,erva,esc);
          if(atras>.5){ c = mix(tinta,f.rgb,f.a); al = max(f.a,t); } // em pé, o retrato fica na frente do nome
          else { c = mix(c,ct,t); al = max(al,t); }
          if(al<.01) discard;
          gl_FragColor = vec4(c,al);
        }`,
    }));
    this.cena.add(this.painel); this.redimensionar(this.l, this.a, this.util);
  }
  redimensionar(l, a, util = a) {
    if (!l) return; this.l = l; this.a = a; this.util = util; const asp = l / a, em_pe = asp < .9, m = 5 * asp; this.camera.aspect = asp; this.camera.updateProjectionMatrix();
    if (!this.painel) return;
    this.painel.scale.set(m * 2, 10, 1);
    // o nome em duas linhas, na largura da tela
    const px = Math.min(devicePixelRatio || 1, 2), c = this.letreiro, k = c.getContext('2d');
    c.width = Math.min(4096, l * px); c.height = c.width / asp; k.clearRect(0, 0, c.width, c.height);
    const W = c.width * (em_pe ? .92 : .945), linhas = ['Gabriel', 'Barcelos'];
    k.fontStretch = 'expanded'; k.textBaseline = 'alphabetic'; k.fillStyle = '#000';
    const sobra = util / a; let y = c.height * .925 * sobra, fimNome = 0;
    for (const s of em_pe ? linhas : linhas.reverse()) {
      k.font = '900 200px "Mona Sans Variable"'; try { k.letterSpacing = '-6px'; } catch {}
      const med = k.measureText(s), tam = Math.min(200 * W / (med.actualBoundingBoxRight + med.actualBoundingBoxLeft), c.height * .31 * sobra, em_pe ? 1e9 : 200 * c.width * .735 / (k.measureText('Barcelos').width));
      k.font = `900 ${tam}px "Mona Sans Variable"`; try { k.letterSpacing = `${-tam * .03}px`; } catch {}
      if (em_pe) y = fimNome = fimNome ? fimNome + tam * .80 : c.height * (l < 600 ? 84 : 112) / a + tam * .74;
      const n = k.measureText(s), larguraTexto = n.actualBoundingBoxRight + n.actualBoundingBoxLeft;
      const x0 = s === 'Barcelos' ? (c.width + W) / 2 - larguraTexto : (c.width - W) / 2;
      k.fillText(s, x0 + n.actualBoundingBoxLeft, y); y -= tam * .76;
    }
    // o retrato: em pé, nasce atrás da faixa da apresentação e sobe até encostar no nome
    const faixa = em_pe ? (this.el.querySelector('.papel').offsetHeight - 30) / a : 0, livre = 1 - fimNome / c.height - faixa, cabe = 1.34 * asp * (840 / 740);
    const alt = em_pe ? Math.min(livre + .042, cabe) : 1 - .07 * sobra, larg = (alt * 10 * 740 / 840) / (m * 2), u = this.painel.material.uniforms;
    u.atras.value = +em_pe; u.caixa.value.set(.5 - larg * (em_pe ? .53 : .47), faixa, larg, alt);
    this.texto.dispose(); this.texto.needsUpdate = true;
  }
  repouso() { return toque && this.entrada >= 1; } // no toque nada se mexe depois da entrada
  entrar() { this.entrou = true; }
  quadro(dt) {
    if (this.entrou) this.entrada = calmo ? 1 : Math.min(1, this.entrada + dt / 1.9);
    if (!this.painel) return; const sobe = suave(this.p, .05, 1), u = this.painel.material.uniforms; u.entra.value = suave(this.entrada, .1, .95); u.desce.value = sobe * 2.2;
    u.move.value.set(cursor.sx * .004, -sobe * .12 + cursor.sy * .003 - .004);
  }
}
