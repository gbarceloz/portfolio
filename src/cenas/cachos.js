// Abertura: uma cortina de cachos que o cursor penteia, com o retrato e o nome no meio.
import * as THREE from 'three';
import { nucleo, vetor, relogioFixo } from '../nucleo.js';
import { ESTUDIO, MOLA, tiraDeTubo, textura, v3 } from '../gl.js';
import { CORES, cursor, calmo, leve, entre, mistura, suave, toque } from '../util.js';
import { som } from '../som.js';

const NOS = 14;
export class Cachos {
  constructor(el) {
    this.el = el; this.cena = new THREE.Scene(); this.fundo = new THREE.Color(CORES.erva);
    this.camera = new THREE.PerspectiveCamera(30, 1, .1, 60); this.camera.position.z = 18.66;
    this.n = leve ? 96 : 190; this.aberta = 0; this.entrada = 0; this.ultimoSom = 0;
    this.montarFios(); this.passo = relogioFixo((dt) => this.umPasso(dt));
  }
  async carregar() {
    const [retrato, roupa] = await Promise.all([textura('/imagens/gabriel.webp'), textura('/imagens/gabriel-roupa.webp'), document.fonts.load('900 100px "Mona Sans Variable"')]);
    this.retrato = retrato; this.roupa = roupa; this.montarRetrato();
  }
  montarFios() {
    const N = this.n, e = nucleo();
    let s = 11; const acaso = () => (s = (s * 16807) % 2147483647) / 2147483647;
    this.base = new Float32Array(N * 4);
    const mola = new Float32Array(N * 4), cor = new Float32Array(N * 3);
    const paleta = [[.07, .085, .05], [.07, .085, .05], [.10, .07, .05], [.07, .085, .05], [.90, .09, .46], [.07, .085, .05], [.95, .96, .90], [.07, .085, .05]];
    for (let i = 0; i < N; i++) {
      const frente = i % 5 < 2, u = (i + .5) / N, x = (((i * 61.8034) % 100) / 100) * 2 - 1;
      // x de -1 a 1; os da frente se abrem para os lados, os de trás enchem o fundo
      this.base.set([x, frente ? .7 + acaso() * 1.3 : -2.4 + acaso() * 1.6, frente ? 1 : 0, acaso()], i * 4);
      const fino = .7 + acaso() * .6;
      mola.set([.20 * fino, .082 * fino, 9 + Math.floor(acaso() * 7), acaso() * 6.28], i * 4);
      cor.set(paleta[Math.floor(u * 997) % 8], i * 3);
    }
    this.dados = new THREE.DataTexture(vetor(e.cachos_nos(), N * NOS * 4), NOS, N, THREE.RGBAFormat, THREE.FloatType);
    const tira = tiraDeTubo(leve ? 104 : 150, leve ? 5 : 7), g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(tira.pos, 3)); g.setIndex(tira.idx); g.instanceCount = N;
    g.setAttribute('mola', new THREE.InstancedBufferAttribute(mola, 4));
    g.setAttribute('cor', new THREE.InstancedBufferAttribute(cor, 3));
    this.mola = g.getAttribute('mola');
    this.comprimentos = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); g.setAttribute('comprido', this.comprimentos);
    this.brilhos = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); this.brilhos.setUsage(THREE.DynamicDrawUsage); g.setAttribute('brilho', this.brilhos);
    this.fios = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { nos: { value: this.dados }, fundo: { value: v3(CORES.erva) } },
      vertexShader: `${MOLA}
        uniform sampler2D nos; attribute vec4 mola; attribute vec3 cor; attribute float comprido, brilho;
        varying vec3 vn, vp, vc; varying float vo, vz, vb;
        vec4 no(int k){ return texelFetch(nos, ivec2(clamp(k,0,13), gl_InstanceID), 0); }
        void main(){
          float s = position.x, fi = position.y, u = s*13.; int k = int(min(floor(u),12.)); float f = u-float(k);
          vec4 a=no(k-1), b=no(k), c=no(k+1), d=no(k+2);
          if(k==0) a = b*2.-c; if(k==12) d = c*2.-b;
          vec3 P = .5*((2.*b.xyz)+(c.xyz-a.xyz)*f+(2.*a.xyz-5.*b.xyz+4.*c.xyz-d.xyz)*f*f+(3.*b.xyz-a.xyz-3.*c.xyz+d.xyz)*f*f*f);
          vec3 T = normalize(.5*((c.xyz-a.xyz)+2.*(2.*a.xyz-5.*b.xyz+4.*c.xyz-d.xyz)*f+3.*(3.*b.xyz-a.xyz-3.*c.xyz+d.xyz)*f*f)+vec3(0.,-1e-4,0.));
          float estica = mix(c.w,d.w,f);
          float h0 = comprido/mola.z, arame = h0*h0+pow(TAU*mola.x,2.), h = h0*estica;
          float raio = sqrt(max(.0008, arame-h*h))/TAU;
          float ponta = smoothstep(1.,.9,s);
          raio *= mix(.55,1.,ponta)*smoothstep(0.,.05,s);
          float grosso = mola.y*(.35+.65*ponta)*step(s,.9999)*step(.0001,s);
          vec3 pos, nor; enrolar(P,T,mola.w+s*mola.z*TAU,fi,raio,h,grosso,pos,nor);
          vec4 m = modelViewMatrix*vec4(pos,1.);
          vn = normalMatrix*nor; vp = -m.xyz; vc = cor; vo = .5+.5*cos(fi); vz = pos.z; vb = brilho;
          gl_Position = projectionMatrix*m;
        }`,
      fragmentShader: `${ESTUDIO}
        uniform vec3 fundo; varying vec3 vn, vp, vc; varying float vo, vz, vb;
        void main(){
          vec3 c = brilhante(vc, normalize(vn), normalize(vp), vo);
          c += fundo*vb*.35;
          c = mix(c, fundo*.72+c*.28, smoothstep(-.6,-2.6,vz)*.42);
          gl_FragColor = vec4(c,1.);
        }`,
    }));
    this.fios.frustumCulled = false; this.cena.add(this.fios);
  }
  montarRetrato() {
    this.letreiro = document.createElement('canvas'); this.texto = new THREE.CanvasTexture(this.letreiro);
    this.texto.generateMipmaps = false; this.texto.minFilter = THREE.LinearFilter;
    this.painel = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { foto: { value: this.retrato }, roupa: { value: this.roupa }, texto: { value: this.texto }, caixa: { value: new THREE.Vector4() }, erva: { value: v3(CORES.erva) }, tinta: { value: v3(CORES.tinta) }, entra: { value: 0 }, desce: { value: 0 }, move: { value: new THREE.Vector2() } },
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      // o nome troca de cor sozinho: escuro sobre o fundo claro, claro sobre a roupa escura
      fragmentShader: `varying vec2 u; uniform sampler2D foto, roupa, texto; uniform vec4 caixa; uniform vec3 erva, tinta; uniform float entra, desce; uniform vec2 move;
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
          c = mix(c,ct,t); al = max(al,t);
          if(al<.01) discard;
          gl_FragColor = vec4(c,al);
        }`,
    }));
    this.painel.renderOrder = -1; this.cena.add(this.painel); this.redimensionar(this.l, this.a);
  }
  redimensionar(l, a) {
    if (!l) return; this.l = l; this.a = a;
    const asp = l / a, e = nucleo(); this.camera.aspect = asp; this.camera.updateProjectionMatrix();
    this.meia = 5 * asp; const m = this.meia, em_pe = asp < .9;
    const raizes = vetor(e.cachos_raizes(), this.n * 4);
    for (let i = 0; i < this.n; i++) {
      const [x, z, frente, r] = this.base.subarray(i * 4, i * 4 + 4), b = Math.abs(x), larg = m * (1 - z / 18.66) + .6;
      raizes[i * 4] = x * larg; raizes[i * 4 + 1] = 5.9 - z * .1; raizes[i * 4 + 2] = z;
      // mais compridos nas bordas, curtos sobre o rosto
      raizes[i * 4 + 3] = (frente ? mistura(2.6, 5.4, b * b) : mistura(2.2, 4.9, b)) * (.82 + r * .42) * (em_pe ? .8 : 1);
      this.comprimentos.array[i] = raizes[i * 4 + 3];
    }
    this.comprimentos.needsUpdate = true; this.raizes = raizes;
    if (!this.iniciado) { e.cachos_iniciar(this.n); this.iniciado = true; }
    if (!this.painel) return;
    this.painel.scale.set(m * 2, 10, 1);
    const alt = em_pe ? Math.min(.80, 1.28 * asp * (810 / 740)) : .90, larg = (alt * 10 * 740 / 810) / (m * 2);
    this.painel.material.uniforms.caixa.value.set(.5 - larg * .47, 0, larg, alt);
    // o nome em duas linhas, na largura da tela
    const px = Math.min(devicePixelRatio || 1, 2), c = this.letreiro, k = c.getContext('2d');
    c.width = Math.min(4096, l * px); c.height = c.width / asp; k.clearRect(0, 0, c.width, c.height);
    const W = c.width * (em_pe ? .92 : .945), linhas = ['Gabriel', 'Barcelos'];
    k.fontStretch = 'expanded'; k.textBaseline = 'alphabetic'; k.fillStyle = '#000';
    let y = c.height * (em_pe ? .875 : .925);
    for (const s of linhas.reverse()) {
      k.font = '900 200px "Mona Sans Variable"'; try { k.letterSpacing = '-6px'; } catch {}
      const med = k.measureText(s), tam = Math.min(200 * W / (med.actualBoundingBoxRight + med.actualBoundingBoxLeft), c.height * .31, em_pe ? 1e9 : 200 * c.width * .735 / (k.measureText('Barcelos').width));
      k.font = `900 ${tam}px "Mona Sans Variable"`; try { k.letterSpacing = `${-tam * .03}px`; } catch {}
      const n = k.measureText(s), larguraTexto = n.actualBoundingBoxRight + n.actualBoundingBoxLeft;
      const x0 = s === 'Barcelos' ? (c.width + W) / 2 - larguraTexto : (c.width - W) / 2;
      k.fillText(s, x0 + n.actualBoundingBoxLeft, y); y -= tam * .76;
    }
    this.texto.dispose(); this.texto.needsUpdate = true;
  }
  entrar() { this.entrou = true; }
  umPasso(dt) {
    const e = nucleo(), m = this.meia, vento = calmo ? 0 : 1.5;
    // a cortina abre: raízes da frente correm para os lados
    const vao = mistura(0, toque ? .5 : .46, this.aberta);
    for (let i = 0; i < this.n; i++) {
      const x = this.base[i * 4], z = this.base[i * 4 + 1], frente = this.base[i * 4 + 2], larg = m * (1 - z / 18.66) + .6;
      const s = x < 0 ? -1 : 1, b = Math.abs(x), g = frente ? vao : vao * .35;
      this.raizes[i * 4] = s * (g + b * (1 - g)) * larg;
      this.raizes[i * 4 + 1] = 5.9 - z * .1 + this.sobe * 6.5;
    }
    const ok = cursor.mexeu && cursor.ativo;
    e.cachos_passo(dt, ok ? cursor.x * m : 99, ok ? cursor.y * 5 : 99, cursor.vx * m, cursor.vy * 5, 1.7, vento, 1);
  }
  quadro(dt, t) {
    this.sobe = suave(this.p, .05, 1);
    if (this.entrou) { this.entrada = Math.min(1, this.entrada + dt / 1.9); this.aberta += (suave(this.entrada, .3, 1) - this.aberta) * (1 - Math.exp(-4 * dt)); }
    if (calmo) { this.entrada = this.aberta = 1; }
    this.passo(dt); this.dados.needsUpdate = true;
    const b = vetor(nucleo().cachos_toque(), this.n); this.brilhos.array.set(b); this.brilhos.needsUpdate = true;
    if (som.ligado && t - this.ultimoSom > .05) for (let i = 0; i < this.n; i++) if (b[i] > .5) { som.corda(this.base[i * 4], b[i]); this.ultimoSom = t; break; }
    this.camera.position.x = cursor.sx * .35; this.camera.position.y = cursor.sy * .18; this.camera.lookAt(0, 0, 0);
    if (this.painel) {
      const u = this.painel.material.uniforms; u.entra.value = suave(this.entrada, .1, .95); u.desce.value = this.sobe * 2.2;
      u.move.value.set(cursor.sx * .006, -this.sobe * .12 + cursor.sy * .004 - .004);
    }
  }
}
