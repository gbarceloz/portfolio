// Palco: um desenhista só para a página inteira. Cada capítulo tem a sua cena; na divisa entre dois, as duas são desenhadas
// e uma linha ondulada, presa à rolagem, separa uma da outra. O fluido em C++ entorta o resultado onde o cursor passa.
// Ao abrir um trabalho, o carrossel entra por cima com a passagem desenhada para aquele projeto.
import * as THREE from 'three';
import { Pintura } from './gl.js';
import { nucleo, vetor, relogioFixo } from './nucleo.js';
import { cursor, calmo, leve, toque, chegar, entre, tela as medida, medirTela } from './util.js';
import { FAVO } from './cenas/carrossel.js';

const L = 96, A = 54;
export class Palco {
  constructor(tela) {
    this.r = new THREE.WebGLRenderer({ canvas: tela, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.r.autoClear = true;
    this.capitulos = [];
    medirTela();
    this.limites();
    this.nitidez = this.teto;
    // no computador, as cores do cérebro podem passar do máximo e só são ajustadas no fim, sem virar branco. O resto não precisa e usa metade da memória
    const fino = !leve && this.r.extensions.has('EXT_color_buffer_float'), alvo = (f) => new THREE.WebGLRenderTarget(4, 4, { samples: leve ? 2 : 4, depthBuffer: true, type: f ? THREE.HalfFloatType : THREE.UnsignedByteType });
    this.alvos = [alvo(), alvo(), alvo()]; this.largo = fino || leve ? alvo(fino) : null; this.corteLargo = fino ? 1 : .85; // no aparelho leve, a cena mais pesada é desenhada um pouco menor: nela tudo é brilho e quase não se nota
    this.abre = 0; this.aberto = false;
    // o rastro só existe onde há cursor; em tela de toque ele não é calculado nem lido
    const rastro = !toque && !calmo && this.r.extensions.has('OES_texture_float_linear'); this.rastro = rastro; this.mexeu = 9;
    this.fluido = new THREE.DataTexture(vetor(nucleo().fluido_saida(), L * A * 4), L, A, THREE.RGBAFormat, THREE.FloatType);
    this.fluido.minFilter = this.fluido.magFilter = THREE.LinearFilter;
    this.passoFluido = relogioFixo((dt) => nucleo().fluido_passo(dt, cursor.x * .5 + .5, cursor.y * .5 + .5, cursor.ativo ? cursor.vx * .5 : 0, cursor.ativo ? cursor.vy * .5 : 0, .16));
    this.fim = new Pintura({
      defines: { RASTRO: +rastro },
      depthTest: false, depthWrite: false,
      uniforms: { a: { value: null }, b: { value: null }, f: { value: this.fluido }, linha: { value: -1 }, t: { value: 0 }, onda: { value: 0 }, asp: { value: 1 }, forca: { value: calmo ? 0 : 1 }, c: { value: null }, abre: { value: 0 }, tipo: { value: 0 }, centro: { value: new THREE.Vector2(.5, .5) }, tinta: { value: new THREE.Vector3(1, 1, 1) }, luz: { value: new THREE.Vector2() }, sombra: { value: 0 } },
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `${FAVO} varying vec2 u; uniform sampler2D a,b,c,f; uniform float linha,t,onda,asp,forca,abre; uniform int tipo; uniform vec2 centro; uniform vec3 tinta; uniform vec2 luz; uniform float sombra;
        vec3 ajusta(vec3 c, float q){ c=clamp(c,0.,48.); float m=max(c.r,max(c.g,c.b)); return q>.5&&m>.8 ? mix(c/m,vec3(1.,.97,.88),.55*(1.-exp(-max(m-1.,0.)*.16)))*(.8+.2*(1.-exp(-(m-.8)*2.))) : min(c,1.); }
        float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        // quanto do carrossel aparece (x), quanto de tinta do projeto (y) e quanto puxar a imagem na borda (z)
        vec3 passagem(vec2 p, vec2 o, float T){
          float mx = length(max(abs(o),abs(vec2(asp,1.)-o)));
          if(tipo==0){ float s=.125; vec3 h=favo(p/s); float k=clamp(T*2.0-length(h.xy*s-o)/mx-.06*h1(h.xy),0.,1.)*1.6, r=min(.52,k*.52); float w=fwidth(h.z); return vec3(smoothstep(w,-w,h.z-r)*step(.001,k), smoothstep(.10,.02,abs(h.z-r))*step(.001,k)*(1.-smoothstep(.55,1.45,k)), 0.); }
          if(tipo==1){ vec2 g=p*7., i=floor(g), fr=g-i; float d1=9.,d2=9.; vec2 q=vec2(0.); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 n=vec2(x,y), e=n+.5+.38*sin(t*.6+6.28*vec2(h1(i+n),h1(i+n+9.)))-fr; float d=dot(e,e); if(d<d1){ d2=d1; d1=d; q=(i+n+.5)/7.; } else if(d<d2) d2=d; }
            d1=sqrt(d1); d2=sqrt(d2); float k=clamp(T*1.9-length(q-o)/mx*.95,0.,1.), viva=smoothstep(0.,.15,k)*(1.-smoothstep(.6,1.,k)); return vec3(smoothstep(.02,-.02,d1-max(0.,k-.22)*1.35), viva*(smoothstep(.07,.0,d2-d1)+smoothstep(.16,.06,d1)), 0.); }
          if(tipo==2){ float r=length(p-o), B=T*T*(3.-2.*T)*(mx+.35)-.02, d=r-B; return vec3(smoothstep(.004,-.004,d), ((d>0.?exp(-d*13.)*.62:exp(d*26.)*.45)+exp(-abs(d)*85.))*smoothstep(0.,.03,T)*(1.-smoothstep(.9,1.,T)), exp(-abs(d)*9.)*.09); }
          if(tipo==3){ float y=p.y+.018*sin(p.x*7.+t*1.5)+.010*sin(p.x*17.-t), n=26., q=fract(y*n), k=clamp(T*2.0-abs(p.x-o.x)/asp*.75-h1(vec2(floor(y*n),3.))*.28,0.,1.), w=k*.56, d=abs(q-.5)-w; return vec3(smoothstep(.05,-.05,d)*step(.001,k), smoothstep(.16,.03,abs(d))*step(.001,k)*(1.-smoothstep(.72,1.,k)), 0.); }
          float s=(p.x+p.y*.55)*5.2, i=floor(s), sobe=mod(i,2.), y=mix(p.y,1.-p.y,sobe), k=T*1.9-h1(vec2(i,1.))*.35-abs(i/5.2-o.x)*.16, d=y-k; return vec3(step(d,-.16), step(d,0.)*step(-.16,d)*(1.+mod(i,3.)), 0.);
        }
        vec3 cor(vec2 u){
          #if RASTRO
          vec3 q = texture2D(f,u).xyz*forca;
          vec2 d = clamp(q.xy*.045,-.06,.06), m = u-d;
          vec2 k = d*.22*q.z;
          #else
          vec2 m = u;
          #endif
          float x = u.x*asp;
          float w = linha + onda*(sin(x*3.1+t*.9)*.6+sin(x*7.3-t*1.7)*.28+sin(x*1.3+t*.4)*.7)*step(-.5,linha)*smoothstep(0.,.12,linha)*smoothstep(1.,.88,linha);
          vec3 r;
          #if RASTRO
          if(m.y<w) r = ajusta(vec3(texture2D(b,m-k).r,texture2D(b,m).g,texture2D(b,m+k).b),luz.y);
          else r = ajusta(vec3(texture2D(a,m-k).r,texture2D(a,m).g,texture2D(a,m+k).b),luz.x);
          #else
          if(m.y<w) r = ajusta(texture2D(b,m).rgb,luz.y);
          else r = ajusta(texture2D(a,m).rgb,luz.x);
          #endif
          // a seção que chega faz sombra na de trás; entre duas da mesma cor não há sombra, senão aparece um risco no meio da página
          if(m.y>=w) r *= 1.-.16*sombra*smoothstep(.05,0.,m.y-w)*smoothstep(0.,.10,linha);
          return r;
        }
        void main(){
          vec3 c0 = abre>0. ? vec3(0.) : cor(u);
          if(abre>0.){
            vec2 p=u*vec2(asp,1.), o=centro*vec2(asp,1.); vec3 m=abre>=1.?vec3(1.,0.,0.):passagem(p,o,abre);
            vec2 z=normalize(p-o+1e-5)/vec2(asp,1.)*m.z; vec3 v=abre<1.&&m.x<1.?cor(centro+(u-centro)*(1.-.10*abre)-z)*(1.-.55*abre):c0;
            v=mix(v,texture2D(c,u+z*.5).rgb,m.x); float y=min(m.y,1.); vec3 tn=tipo==4?(m.y>2.5?vec3(0.,.66,.9):m.y>1.5?vec3(.93,0.,.5):tinta):tinta; c0=mix(v,tn,y);
          }
          gl_FragColor = vec4(c0,1.);
        }`,
    });
    this.quadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.fim); this.quadro.frustumCulled = false;
    this.cena = new THREE.Scene(); this.cena.add(this.quadro);
    this.camera = new THREE.Camera();
    this.media = 12; this.contagem = 0; this.boa = 0;
    this.medir();
  }
  // fina: nitidez da tela e do carrossel, a do próprio aparelho. teto: a das cenas que se mexem o tempo todo. piso: abaixo dele a imagem fica borrada, então nunca se passa
  limites() {
    const dpr = devicePixelRatio || 1, area = medida.l * medida.g, cabe = (pontos) => Math.sqrt(pontos / area);
    this.fina = Math.min(dpr, leve ? 2.75 : 2, cabe(leve ? 2.7e6 : 4.2e6)); this.teto = Math.min(this.fina, leve ? 2.2 : 2); this.piso = Math.min(this.teto, leve ? 1.6 : .9);
  }
  juntar(c) { this.capitulos.push(c); this.ajustar(c); return c; }
  // entrega as medidas a uma cena. Cada uma é composta para a altura fixa; a câmera só se estende para baixo, atrás da barra do navegador
  ajustar(c) {
    c.A = this.A; c.redimensionar?.(this.l, c.inteiro ? this.A : this.a, this.a);
    if (!c.inteiro && c.camera?.setViewOffset) { if (this.A !== this.a) c.camera.setViewOffset(this.l, this.a, 0, 0, this.l, this.A); else if (c.camera.view) c.camera.clearViewOffset(); }
  }
  // a tela só é refeita quando a janela muda mesmo de tamanho; fora isso, aqui só se confere onde cada capítulo está
  medir() {
    medirTela(); const mudou = this.l !== medida.l || this.a !== medida.a || this.A !== medida.g, y = scrollY; this.l = medida.l; this.a = medida.a; this.A = medida.g;
    if (mudou) {
      const antes = this.teto; this.limites(); this.nitidez = this.nitidez === antes ? this.teto : Math.max(this.piso, Math.min(this.teto, this.nitidez));
      this.r.setPixelRatio(this.fina); this.r.setSize(this.l, this.A, false); this.fim.uniforms.asp.value = this.l / this.A; this.afinar(); if (this.carrossel) this.ajustar(this.carrossel);
    }
    for (const c of this.capitulos) {
      const r = c.el.getBoundingClientRect(), altura = r.height, outro = mudou || Math.abs((c.altura || 0) - altura) > .5; c.topo = r.top + y; c.altura = altura;
      if (outro) this.ajustar(c);
    }
    this.chapado = this.parado = this.posto = null;
  }
  // nitidez das cenas: muda só as imagens de trabalho, nunca a tela, então nada pisca
  afinar() { this.parado = this.posto = null; const w = Math.round(this.l * this.nitidez), h = Math.round(this.A * this.nitidez); this.alvos[0].setSize(w, h); this.alvos[1].setSize(w, h); this.alvos[2].setSize(Math.round(this.l * this.fina), Math.round(this.A * this.fina)); this.largo?.setSize(Math.round(w * this.corteLargo), Math.round(h * this.corteLargo)); this.chapado = null; }
  // tamanho do ponto, em pixels da imagem onde a cena é desenhada
  nitidezDe(c) { return c.luz && this.largo ? this.nitidez * this.corteLargo : this.nitidez; }
  alvo(c, i) { return c.luz && this.largo ? this.largo : this.alvos[i]; }
  // sobe as imagens e compila os desenhos de cada cena durante a carga, um por vez, para nada engasgar na rolagem
  async aquecer(c) {
    const respiro = () => new Promise((ok) => setTimeout(ok, 0)), fotos = new Set();
    c.cena.traverse((o) => { Object.values(o.material?.uniforms || {}).forEach((u) => u.value?.isTexture && fotos.add(u.value)); o.userData.fotos?.forEach((f) => fotos.add(f)); });
    for (const f of fotos) { if (f.image) this.r.initTexture(f); await respiro(); }
    const some = []; c.cena.traverse((o) => { if (o.isMesh && !o.visible) { o.visible = true; some.push(o); } });
    this.r.setRenderTarget(this.alvo(c, 0)); this.r.render(c.cena, c.camera); this.r.setRenderTarget(null); some.forEach((o) => { o.visible = false; }); await respiro();
  }
  // põe o carrossel de um trabalho por cima da página, nascendo no ponto (x, y) da tela
  abrir(carrossel, tipo, tinta, x = .5, y = .5) { this.carrossel = carrossel; this.aberto = true; const u = this.fim.uniforms; u.tipo.value = tipo; u.tinta.value.set(...tinta); u.centro.value.set(x, 1 - y); this.ajustar(carrossel); }
  fechar() { this.aberto = false; }
  // de um trabalho para o próximo: guarda o último quadro do carrossel atual e passa por cima dele
  congelar() { const e = this.carrossel; if (!e || this.abre <= 0) return; this.r.setRenderTarget(this.alvos[0]); this.r.setClearColor(e.fundo, 1); this.r.render(e.cena, e.camera); this.r.setRenderTarget(null); this.gelo = true; this.abre = 0; }
  // mede o tempo de quadro e, se a placa não acompanha, baixa a nitidez aos poucos até o piso. Cada descida é uma prova: se não deixou
  // mais rápido, o gargalo é outro (economia de bateria, tela de 30 Hz, outro programa), e a nitidez volta e não desce mais
  vigiar(dt) {
    const ms = dt * 1000; if (document.hidden || ms > 120 || this.ocioso) { this.contagem = 0; return; } // engasgo de carga e quadro que não foi desenhado não contam
    if (++this.contagem < 12) { this.media = ms; this.soma = 0; return; }
    this.soma += ms; const n = this.contagem - 11; if (n < 60) return; this.media = this.soma / n; this.contagem = 0;
    if (this.prova) {
      const { nitidez, media } = this.prova; this.prova = null;
      if (this.media > media * .9) { this.trava = true; this.nitidez = nitidez; this.afinar(); return; }
    }
    if (this.media > (leve ? 21 : 18.6) && this.nitidez > this.piso + .01 && !this.trava) { this.prova = { nitidez: this.nitidez, media: this.media }; this.falhou = this.nitidez; this.nitidez = Math.max(this.piso, this.nitidez * .86); this.boa = 0; this.afinar(); }
    else if (this.media < 17.4 && this.nitidez < this.teto) { if (++this.boa >= 12) { const sobe = Math.min(this.teto, this.nitidez * 1.12); this.boa = 0; if (!this.falhou || sobe < this.falhou * .97) { this.nitidez = sobe; this.afinar(); } } }
    else this.boa = 0;
  }
  desenhar(y, vel, dt, t) {
    const vis = []; this.ocioso = false;
    for (const c of this.capitulos) {
      const topo = c.topo - y, base = topo + c.altura;
      c.p = entre((y - c.topo) / Math.max(1, c.altura - this.a)); c.topoTela = topo; c.baseTela = base;
      const visivel = topo < this.A + 2 && base > -2;
      if (visivel) vis.push(c);
      if (c.visivel !== visivel) { c.visivel = visivel; c.trocou?.(visivel); }
    }
    const e = this.carrossel, U = this.fim.uniforms;
    if (e) {
      if (this.aberto || this.abre > 0) this.chapado = this.parado = null; this.abre = calmo ? +this.aberto : entre(this.abre + (this.aberto ? dt / 1.35 : -dt / .95)); const q = this.abre; U.abre.value = q >= 1 ? 1 : q * q * (3 - 2 * q) * .999;
      if (q > 0) {
        e.quadro(dt, t);
        // carrossel aberto e parado: o último desenho continua valendo, por isso ele pode ter a nitidez máxima sem pesar
        const k = q >= 1 ? e.repouso() : null; if (k !== null && k === this.posto) { this.ocioso = true; return; } this.posto = k; this.r.setRenderTarget(this.alvos[2]); this.r.setClearColor(e.fundo, 1); this.r.render(e.cena, e.camera); U.c.value = this.alvos[2].texture; }
      if (this.gelo && this.aberto && q < 1) { U.a.value = this.alvos[0].texture; U.linha.value = -1; U.forca.value = 0; U.t.value = t; this.r.setRenderTarget(null); this.r.render(this.cena, this.camera); return; }
      if (q >= 1) { this.gelo = false; U.t.value = t; this.r.setRenderTarget(null); this.r.render(this.cena, this.camera); return; } // a página está toda coberta
    }
    // com mais de dois na tela (raro), valem os que ocupam mais espaço
    if (vis.length > 2) vis.sort((m, n) => (Math.min(this.A, n.baseTela) - Math.max(0, n.topoTela)) - (Math.min(this.A, m.baseTela) - Math.max(0, m.topoTela))).splice(2);
    vis.sort((m, n) => m.topo - n.topo);
    if (!vis.length) return;
    // nada mudou desde o último quadro (página parada e cena em repouso): o que está na tela continua valendo
    if (vis.length === 1 && vis[0].repouso?.() && !(e && this.abre > 0)) { const k = `${vis[0].topo} ${y}`; if (this.parado === k) { vis[0].quadro(dt, t, vel); this.ocioso = true; return; } this.parado = k; } else this.parado = null;
    // capítulo de cor lisa ocupando tudo: pinta uma vez e deixa a placa descansar até algo mudar
    if (vis.length === 1 && vis[0].liso && !(e && this.abre > 0)) { const c = vis[0], h = c.fundo.getHex(); if (this.chapado !== h) { this.r.setRenderTarget(null); this.r.setClearColor(c.fundo, 1); this.r.clear(); this.chapado = h; } this.ocioso = true; return; }
    this.chapado = null;
    vis.forEach((c, i) => {
      c.quadro(dt, t, vel);
      this.r.setRenderTarget(this.alvo(c, i)); this.r.setClearColor(c.fundo, 1); this.r.render(c.cena, c.camera);
    });
    // o rastro some em poucos segundos; parado, não há o que calcular
    if (this.rastro) { this.mexeu = cursor.ativo && Math.abs(cursor.vx) + Math.abs(cursor.vy) > .02 ? 0 : this.mexeu + dt; if (this.mexeu < 4) { this.passoFluido(dt); this.fluido.needsUpdate = true; } }
    const u = this.fim.uniforms, firme = vis.some((c) => c.firme); u.forca.value = calmo || firme ? 0 : chegar(u.forca.value, 1, 3, dt);
    const k = Math.min(1, vis.length - 1); u.a.value = this.alvo(vis[0], 0).texture; u.b.value = this.alvo(vis[k], k).texture;
    const fa = vis[0].fundo, fb = vis[k].fundo; u.sombra.value = Math.min(1, (Math.abs(fa.r - fb.r) + Math.abs(fa.g - fb.g) + Math.abs(fa.b - fb.b)) * 4);
    u.luz.value.set(+!!vis[0].luz, +!!vis[1]?.luz);
    u.linha.value = vis.length > 1 ? 1 - vis[1].topoTela / this.A : -1;
    u.onda.value = chegar(u.onda.value, calmo ? 0 : .012 + Math.min(.05, Math.abs(vel) * .000018), 6, dt);
    u.t.value = t;
    this.r.setRenderTarget(null); this.r.render(this.cena, this.camera);
  }
}
