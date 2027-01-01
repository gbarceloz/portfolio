// Palco: um desenhista só para a página inteira. Cada capítulo tem a sua cena; na divisa entre dois, as duas são desenhadas
// e uma linha ondulada, presa à rolagem, separa uma da outra. O fluido em C++ entorta o resultado onde o cursor passa.
import * as THREE from 'three';
import { nucleo, vetor, relogioFixo } from './nucleo.js';
import { cursor, calmo, leve, chegar, entre } from './util.js';

const L = 96, A = 54;
export class Palco {
  constructor(tela) {
    this.r = new THREE.WebGLRenderer({ canvas: tela, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.r.autoClear = true;
    this.capitulos = [];
    this.teto = Math.min(devicePixelRatio || 1, leve ? 1.5 : 2);
    this.nitidez = this.teto;
    const alvo = () => new THREE.WebGLRenderTarget(4, 4, { samples: leve ? 2 : 4, depthBuffer: true });
    this.alvos = [alvo(), alvo()];
    this.fluido = new THREE.DataTexture(vetor(nucleo().fluido_saida(), L * A * 4), L, A, THREE.RGBAFormat, THREE.FloatType);
    this.fluido.minFilter = this.fluido.magFilter = THREE.LinearFilter;
    this.passoFluido = relogioFixo((dt) => nucleo().fluido_passo(dt, cursor.x * .5 + .5, cursor.y * .5 + .5, cursor.ativo ? cursor.vx * .5 : 0, cursor.ativo ? cursor.vy * .5 : 0, .16));
    this.fim = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { a: { value: null }, b: { value: null }, f: { value: this.fluido }, linha: { value: -1 }, t: { value: 0 }, onda: { value: 0 }, asp: { value: 1 }, forca: { value: calmo ? 0 : 1 } },
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `varying vec2 u; uniform sampler2D a,b,f; uniform float linha,t,onda,asp,forca;
        void main(){
          vec3 q = texture2D(f,u).xyz*forca;
          vec2 d = clamp(q.xy*.045,-.06,.06), m = u-d;
          vec2 k = d*.22*q.z;
          float x = u.x*asp;
          float w = linha + onda*(sin(x*3.1+t*.9)*.6+sin(x*7.3-t*1.7)*.28+sin(x*1.3+t*.4)*.7)*step(-.5,linha)*smoothstep(0.,.12,linha)*smoothstep(1.,.88,linha);
          vec3 c;
          if(m.y<w) c = vec3(texture2D(b,m-k).r,texture2D(b,m).g,texture2D(b,m+k).b);
          else { c = vec3(texture2D(a,m-k).r,texture2D(a,m).g,texture2D(a,m+k).b); c *= 1.-.16*smoothstep(.05,0.,m.y-w)*step(0.,linha); }
          gl_FragColor = vec4(c,1.);
        }`,
    });
    this.quadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.fim); this.quadro.frustumCulled = false;
    this.cena = new THREE.Scene(); this.cena.add(this.quadro);
    this.camera = new THREE.Camera();
    this.media = 12; this.contagem = 0; this.boa = 0;
    this.medir();
  }
  juntar(c) { this.capitulos.push(c); c.redimensionar?.(this.l, this.a); return c; }
  medir() {
    this.l = document.documentElement.clientWidth; this.a = innerHeight;
    this.r.setPixelRatio(this.nitidez); this.r.setSize(this.l, this.a, false);
    const w = Math.round(this.l * this.nitidez), h = Math.round(this.a * this.nitidez);
    this.alvos.forEach((x) => x.setSize(w, h));
    this.fim.uniforms.asp.value = this.l / this.a;
    this.px = this.nitidez;
    const y = scrollY;
    for (const c of this.capitulos) {
      const r = c.el.getBoundingClientRect(); c.topo = r.top + y; c.altura = r.height;
      c.redimensionar?.(this.l, this.a);
    }
  }
  // sobe as imagens e compila os desenhos de cada cena durante a carga, um por vez, para nada engasgar na rolagem
  async aquecer(c) {
    const respiro = () => new Promise((ok) => setTimeout(ok, 0)), fotos = new Set();
    c.cena.traverse((o) => { Object.values(o.material?.uniforms || {}).forEach((u) => u.value?.isTexture && fotos.add(u.value)); o.userData.fotos?.forEach((f) => fotos.add(f)); });
    for (const f of fotos) { if (f.image) this.r.initTexture(f); await respiro(); }
    const some = []; c.cena.traverse((o) => { if (o.isMesh && !o.visible) { o.visible = true; some.push(o); } });
    this.r.setRenderTarget(this.alvos[0]); this.r.render(c.cena, c.camera); this.r.setRenderTarget(null); some.forEach((o) => { o.visible = false; }); await respiro();
  }
  // mede o tempo de quadro e ajusta a nitidez: a prioridade é manter 60 por segundo.
  // Desce quando pesa; volta a subir aos poucos quando sobra, mas não repete um nível que já falhou.
  vigiar(dt) {
    const ms = dt * 1000;
    if (document.hidden || ms > 120) { this.contagem = 0; return; } // aba escondida ou engasgo de carga não contam
    this.media = this.media * .95 + ms * .05;
    if (++this.contagem < 70) return;
    if (this.media > 18.6 && this.nitidez > .7) { this.falhou = this.nitidez; this.nitidez = Math.max(.7, this.nitidez * .85); this.contagem = 0; this.boa = 0; this.medir(); }
    else if (this.media < 17.4 && this.nitidez < this.teto) {
      if (++this.boa > 900) { const sobe = Math.min(this.teto, this.nitidez * 1.12); this.boa = 0; if (!this.falhou || sobe < this.falhou * .97) { this.nitidez = sobe; this.contagem = 0; this.medir(); } }
    } else this.boa = 0;
  }
  desenhar(y, vel, dt, t) {
    const vis = [];
    for (const c of this.capitulos) {
      const topo = c.topo - y, base = topo + c.altura;
      c.p = entre((y - c.topo) / Math.max(1, c.altura - this.a)); c.topoTela = topo; c.baseTela = base;
      const visivel = topo < this.a + 2 && base > -2;
      if (visivel) vis.push(c);
      if (c.visivel !== visivel) { c.visivel = visivel; c.trocou?.(visivel); }
    }
    // com mais de dois na tela (raro), valem os que ocupam mais espaço
    if (vis.length > 2) vis.sort((m, n) => (Math.min(this.a, n.baseTela) - Math.max(0, n.topoTela)) - (Math.min(this.a, m.baseTela) - Math.max(0, m.topoTela))).splice(2);
    vis.sort((m, n) => m.topo - n.topo);
    if (!vis.length) return;
    vis.forEach((c, i) => {
      c.quadro(dt, t, vel);
      this.r.setRenderTarget(this.alvos[i]); this.r.setClearColor(c.fundo, 1); this.r.render(c.cena, c.camera);
    });
    if (!calmo) { this.passoFluido(dt); this.fluido.needsUpdate = true; }
    const u = this.fim.uniforms;
    u.a.value = this.alvos[0].texture; u.b.value = this.alvos[vis.length > 1 ? 1 : 0].texture;
    u.linha.value = vis.length > 1 ? 1 - vis[1].topoTela / this.a : -1;
    u.onda.value = chegar(u.onda.value, calmo ? 0 : .012 + Math.min(.05, Math.abs(vel) * .000018), 6, dt);
    u.t.value = t;
    this.r.setRenderTarget(null); this.r.render(this.cena, this.camera);
  }
}
