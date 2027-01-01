// Fina: um cérebro de verdade por fora e o grafo de verdade por dentro. Cada nota é um neurônio plantado no córtex e cada ligação é uma
// fibra. C++ traça as fibras, dispara os impulsos e acha os caminhos; o Blender assou a luz das dobras.
import * as THREE from 'three';
import { Pintura } from '../gl.js';
import { nucleo, vetor, curtos, relogioFixo } from '../nucleo.js';
import { arquivo, calmo, chegar, cursor, entre, leve, mistura, rgb, suave, toque } from '../util.js';
import { som } from '../som.js';

const AREAS = ['#ffd9a0', '#ffc81e', '#ff8a3c', '#ffe27a', '#ff6b4a', '#f7931a', '#7ad7c4', '#ff9ec7', '#8fb4ff', '#b7e36a', '#ffb300', '#b79bff', '#6fd0ff', '#d9d2bd', '#ff7fb0', '#ffd0e4'];
const POR_LINHA = 64, PONTOS = 16, LARGA = POR_LINHA * PONTOS, NEURONIO = .082, LONGE = .95;
const FIO = `uniform sampler2D fio; vec4 no(float f, int k){ int i=int(f+.5); return texelFetch(fio, ivec2((i%${POR_LINHA})*${PONTOS}+clamp(k,0,${PONTOS - 1}), i/${POR_LINHA}), 0); }
  vec4 ao(float f, float s){ float u=clamp(s,0.,1.)*${PONTOS - 1}.; int k=int(min(floor(u),${PONTOS - 2}.)); float x=u-float(k); vec4 a=no(f,k-1), b=no(f,k), c=no(f,k+1), d=no(f,k+2); return .5*(2.*b+(c-a)*x+(2.*a-5.*b+4.*c-d)*x*x+(3.*b-a-3.*c+d)*x*x*x); }`;
// ruído pronto num cubo de 32³ com quatro canais: uma leitura de textura no lugar de dezenas de contas por pixel
const RUIDO = `uniform sampler3D graos; vec4 rd(vec3 p){ vec3 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return texture(graos,(i+f+.5)/32.); }`;
function graos() {
  let s = 7; const d = new Uint8Array(32 * 32 * 32 * 4); for (let i = 0; i < d.length; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = s >>> 24; }
  const t = new THREE.Data3DTexture(d, 32, 32, 32); t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
const baixar = (u) => fetch(arquivo(u)).then((r) => r.arrayBuffer());

export class Cerebro {
  constructor(el, camada) {
    this.el = el; this.camada = camada; this.cena = new THREE.Scene(); this.fundo = new THREE.Color('#0d0a05');
    this.camera = new THREE.PerspectiveCamera(42, 1, .015, 40); this.luz = true; this.relogio = 0; this.ult = -9; this.sobre = -1; this.raio = 0;
    this.pulsar = relogioFixo((dt) => { this.vivos = nucleo().impulsos_passo(dt, this.animo, leve ? 3 : 7); });
  }
  async carregar() {
    const [bin, meta, casca, celulas] = await Promise.all([baixar('/modelos/fina.bin'), fetch(arquivo('/modelos/fina.json')).then((r) => r.json()), baixar(`/modelos/cerebro${leve ? '-leve' : ''}.bin`), baixar('/modelos/neuronios.bin')]);
    const v = new DataView(bin), n = v.getUint32(0, true), m = v.getUint32(4, true), e = nucleo();
    const q = new Int16Array(bin, 8, n * 3), grau = new Uint16Array(bin, 8 + n * 6, n), nn = new Int8Array(bin, 8 + n * 8, n * 3), lig = new Uint16Array(bin.slice(8 + n * 8 + Math.ceil(n * 3 / 4) * 4), 0, m * 2);
    Object.assign(this, { n, m, lig, nomes: meta.nomes, grau, area: meta.areas });
    const pos = vetor(e.sinais_pos(), n * 3), nor = vetor(e.fibras_normais(), n * 3); for (let i = 0; i < n * 3; i++) { pos[i] = q[i] / 10000; nor[i] = nn[i] / 127; }
    curtos(e.sinais_pontas(), m * 2).set(lig); new Uint8Array(e.memory.buffer, e.fibras_areas(), n).set(meta.areas); e.sinais_ligar(n, m); e.sinais_limpar();
    this.pos = pos.slice(); this.nor = nor.slice(); this.chega = new Float32Array(n).fill(1e6);
    // em aparelho leve, uma em cada três ligações vira fibra desenhada; o caminho dos pulsos continua usando todas
    this.f = leve ? 9000 : m; const quais = curtos(e.fibras_quais(), this.f); for (let i = 0; i < this.f; i++) quais[i] = Math.floor(i * m / this.f); this.quais = quais.slice();
    e.fibras_tracar(n, this.f); e.impulsos_ligar(n, this.f);
    const linhas = Math.ceil(this.f / POR_LINHA), fio = new THREE.DataTexture(vetor(e.fibras_fio(), LARGA * linhas * 4).slice(), LARGA, linhas, THREE.RGBAFormat, THREE.FloatType); fio.needsUpdate = true;
    this.brilho = new THREE.DataTexture(vetor(e.impulsos_brilho(), n), n, 1, THREE.RedFormat, THREE.FloatType); this.brilho.needsUpdate = true;
    this.u = { t: { value: 0 }, px: { value: 1 }, nasce: { value: 0 }, sobre: { value: -1 }, aceso: { value: 0 }, corte: { value: 2 }, lente: { value: new THREE.Vector3() }, cresce: { value: 0 }, dentro: { value: 0 }, asp: { value: 1 }, fio: { value: fio }, brilho: { value: this.brilho }, graos: { value: graos() } };
    this.cores = new Float32Array(n * 3); meta.areas.forEach((a, i) => this.cores.set(rgb(AREAS[a % 16]), i * 3));
    this.montarCasca(casca); this.montarFibras(); this.montarImpulsos(); this.montarCorpos(); this.montarNeuronios(celulas);
    this.rotulos = Array.from({ length: leve ? 7 : 12 }, () => { const s = document.createElement('span'); s.className = 'rotulo'; this.camada.append(s); return { s, i: -1, larg: 0 }; });
    this.trilhas(); this.pronto = true;
  }
  montarCasca(b) {
    const v = new DataView(b), n = v.getUint32(0, true), m = v.getUint32(4, true), p = new Float32Array(n * 3), nor = new Float32Array(n * 3), cor = new Float32Array(n * 3), x = new Float32Array(n * 3);
    for (let i = 0, o = 8; i < n; i++, o += 16) for (let k = 0; k < 3; k++) { p[i * 3 + k] = v.getInt16(o + k * 2, true) / 16000; nor[i * 3 + k] = v.getInt8(o + 8 + k) / 127; cor[i * 3 + k] = v.getUint8(o + 12 + k) / 255; x[i * 3 + k] = k === 0 ? v.getUint16(o + 6, true) : v.getUint8(o + (k === 1 ? 11 : 15)) / 255; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('cor', new THREE.BufferAttribute(cor, 3)); g.setAttribute('extra', new THREE.BufferAttribute(x, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, 8 + n * 16, m), 1));
    const vertexShader = `attribute vec3 cor, extra; uniform sampler2D brilho; varying vec3 vn, vp, vc, vo; varying float vd, va, vb;
      void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vn=normalMatrix*normal; vp=-m.xyz; vc=cor; vo=position; vd=extra.y; va=extra.z; vb=texelFetch(brilho,ivec2(int(extra.x+.5),0),0).r; gl_Position=projectionMatrix*m; }`;
    this.casca = new THREE.Mesh(g, new Pintura({
      uniforms: this.u, vertexShader,
      fragmentShader: `${RUIDO} uniform float corte, nasce; uniform vec3 lente; varying vec3 vn, vp, vc, vo; varying float vd, va, vb;
        void main(){
          float q=corte-vo.z+.035*sin(vo.y*9.+vo.x*7.), L=length(gl_FragCoord.xy-lente.xy)-lente.z; if(q<0.||L<0.) discard;
          vec3 N=normalize(vn), V=normalize(vp); float g=smoothstep(.30,.78,vd), miudo=rd(vo*34.).x, ao=va*va*(3.-2.*va);
          // vasos: cristas finas de ruído dobrado, mais fortes nos sulcos
          vec3 w=vo*3.1+1.6*rd(vo*4.2).xyz; float veio=1.-smoothstep(.0,.030,abs(rd(w*1.5).x-.5)), fino=1.-smoothstep(.0,.045,abs(rd(w*4.3+3.).y-.5));
          vec3 c=mix(vec3(.50,.155,.135),vec3(.90,.63,.545),g); c=mix(c,vec3(.93,.72,.60),.25*miudo*g); c=mix(c,vec3(.55,.10,.12),veio*.62+fino*.20);
          vec3 n2=normalize(N+(rd(vo*21.).xyz-.5)*.34);
          vec3 l1=normalize(vec3(-.55,.75,.62)), l2=normalize(vec3(.85,.15,-.35)), l3=normalize(vec3(-.7,-.35,-.45));
          float d1=max(dot(N,l1),0.), env=max(dot(N,l1)*.5+.5,0.), f=pow(1.-max(dot(N,V),0.),3.);
          vec3 luz=vec3(1.,.93,.84)*(d1*.92+env*env*.22)+vec3(.20,.09,.07)*env; vec3 o=c*luz*mix(.16,1.,ao);
          o+=vec3(1.,.55,.18)*(max(dot(N,l2),0.)*.62+f*.25)*c*ao+vec3(.9,.12,.45)*max(dot(N,l3),0.)*.42*c*ao;
          o+=c*vec3(.55,.10,.06)*(1.-ao)*.20;                                                                           // luz que atravessa a dobra
          float s1=pow(max(dot(n2,normalize(l1+V)),0.),58.), s2=pow(max(dot(n2,normalize(l2+V)),0.),30.); o+=(vec3(1.,.96,.9)*s1*.62+vec3(1.,.7,.35)*s2*.26)*smoothstep(.25,.8,va);
          o+=vec3(1.,.72,.22)*vb*.34*g; o*=smoothstep(0.,1.,nasce);
          o+=vec3(1.,.74,.20)*(smoothstep(.07,0.,q)*1.1+smoothstep(5.,0.,L)*.9*step(1.,lente.z));
          gl_FragColor=vec4(o,1.); }`,
    }));
    this.vidro = new THREE.Mesh(g, new Pintura({
      uniforms: this.u, vertexShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      fragmentShader: `uniform float corte, nasce, aceso, dentro; uniform vec3 lente; varying vec3 vn, vp, vc, vo; varying float vd, va, vb;
        void main(){
          float q=corte-vo.z+.035*sin(vo.y*9.+vo.x*7.), L=length(gl_FragCoord.xy-lente.xy)-lente.z; if(q>=0.&&L>=0.) discard;
          float z=length(vp), f=max(0.,1.-abs(dot(normalize(vn),vp/z))), borda=f*f*f*f, frente=gl_FrontFacing?1.:.28;
          vec3 c=mix(vec3(1.,.66,.30),vc,.5), o=c*borda*.30*(.35+.65*smoothstep(.2,.8,vd))+c*.010*smoothstep(.4,.9,vd);
          o+=vec3(1.,.78,.34)*vb*(.05+.45*borda);
          o*=frente*mix(1.,.55,aceso)*mix(1.,.38,dentro)*smoothstep(.02,.75,z)*nasce;
          o+=vec3(1.,.74,.20)*smoothstep(-.10,0.,q)*step(q,0.)*.30*frente;
          gl_FragColor=vec4(o,1.); }`,
    }));
    this.vidro.renderOrder = 4; this.casca.renderOrder = 0; this.cena.add(this.casca, this.vidro);
  }
  montarFibras() {
    const F = this.f, c1 = new Uint8Array(F * 3), c2 = new Uint8Array(F * 3), g = new THREE.InstancedBufferGeometry(); this.fchega = new Float32Array(F * 2).fill(1e6);
    for (let i = 0; i < F; i++) for (let k = 0; k < 3; k++) { c1[i * 3 + k] = this.cores[this.lig[this.quais[i] * 2] * 3 + k] * 255; c2[i * 3 + k] = this.cores[this.lig[this.quais[i] * 2 + 1] * 3 + k] * 255; }
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: PONTOS * 3 }, (_, i) => (i % 3 ? 0 : i / 3)), 3)); g.instanceCount = F;
    g.setAttribute('c1', new THREE.InstancedBufferAttribute(c1, 3, true)); g.setAttribute('c2', new THREE.InstancedBufferAttribute(c2, 3, true)); this.chegaF = new THREE.InstancedBufferAttribute(this.fchega, 2); g.setAttribute('chega', this.chegaF);
    this.fibras = new THREE.Line(g, new Pintura({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `${FIO} attribute vec3 c1, c2; attribute vec2 chega; uniform float cresce, dentro; varying vec3 c; varying float q, z, a, r;
        void main(){ int k=int(position.x+.5); float id=float(gl_InstanceID), s=position.x/${PONTOS - 1}.; vec4 P=no(id,k); vec3 T=normalize(no(id,k+1).xyz-no(id,k-1).xyz+1e-5);
          vec4 m=modelViewMatrix*vec4(P.xyz,1.); vec3 tv=normalMatrix*T, l=normalize(vec3(-.4,.8,.45)); float tl=dot(tv,l), th=dot(tv,normalize(l-normalize(m.xyz)));
          r=fract(id*.61803); float seda=.30+.55*sqrt(max(0.,1.-tl*tl))+.9*pow(sqrt(max(0.,1.-th*th)),22.);
          float ponta=min(s,1.-s)*2., comprido=no(id,${PONTOS - 1}).w; a=seda*(.35+1.1*r*r)*smoothstep(0.,.10,cresce*1.15-ponta)*mix(1.,mix(1.,.30,smoothstep(.0,.8,ponta)),smoothstep(.8,2.6,comprido));
          c=mix(mix(c1,c2,s),abs(T.zyx)*vec3(1.,.72,.55)+vec3(.15,.05,0.),.20); q=mix(chega.x,chega.y,s); z=-m.z; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `uniform float t, aceso, dentro, nasce, px, asp; varying vec3 c; varying float q, z, a, r;
        void main(){ float d=t-q, onda=d<0.?0.:exp(-d*4.5)*.95+exp(-d*1.0)*.14; float longe=mix(smoothstep(8.5,3.2,z),exp(-z*1.5)*2.4,dentro);
          float base=${leve ? '.135' : '.072'}*a*longe*smoothstep(.03,.30,z)*mix(1.,.34,aceso)*nasce*clamp(px/780.,.3,2.2)*mix(min(1.,asp/1.35),1.,dentro); gl_FragColor=vec4(c*base+vec3(1.,.80,.34)*onda*min(1.,longe+.35),1.); }`,
    }));
    this.fibras.frustumCulled = false; this.fibras.renderOrder = 1; this.cena.add(this.fibras);
  }
  // impulsos: fitas finas que correm pela fibra, sempre viradas para a tela
  montarImpulsos() {
    const K = 11, p = [], ix = []; for (let i = 0; i < K; i++) p.push(i / (K - 1), -1, 0, i / (K - 1), 1, 0); for (let i = 0; i < K - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); g.instanceCount = 0;
    this.saida = new THREE.InstancedBufferAttribute(vetor(nucleo().impulsos_saida(), 2400 * 4), 4); this.saida.setUsage(THREE.DynamicDrawUsage); g.setAttribute('pulso', this.saida);
    this.impulsos = new THREE.Mesh(g, new Pintura({
      uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `${FIO} attribute vec4 pulso; uniform float asp, px, cresce; varying vec2 w; varying float b;
        void main(){ float comp=max(.2,no(pulso.x,${PONTOS - 1}).w), cauda=min(.34,.20/comp), s=pulso.y-pulso.w*cauda*position.x; vec3 P=ao(pulso.x,s).xyz, Q=ao(pulso.x,s-pulso.w*.03).xyz;
          vec4 m=modelViewMatrix*vec4(P,1.), a=projectionMatrix*m, c=projectionMatrix*modelViewMatrix*vec4(Q,1.); vec2 d=(a.xy/a.w-c.xy/c.w)*vec2(asp,1.); d=length(d)<1e-6?vec2(1.,0.):normalize(d);
          float gr=clamp(.011/max(.05,-m.z),3.4/px,11./px)*(1.-.8*position.x); a.xy+=vec2(-d.y/asp,d.x)*position.y*gr*a.w; w=position.xy; b=pulso.z*smoothstep(.02,.14,-m.z)*smoothstep(7.5,1.,-m.z)*smoothstep(.55,1.,cresce); gl_Position=m.z>-.02?vec4(2.,2.,2.,1.):a; }`,
      fragmentShader: `uniform float aceso; varying vec2 w; varying float b; void main(){ float q=max(0.,1.-abs(w.y)), h=pow(1.-w.x,1.6)*smoothstep(0.,.14,w.x+.06*q); gl_FragColor=vec4(mix(vec3(1.,.52,.10),vec3(1.,.95,.74),h*q*q)*pow(q,1.7)*h*b*mix(1.15,.5,aceso),1.); }`,
    }));
    this.impulsos.frustumCulled = false; this.impulsos.renderOrder = 3; this.cena.add(this.impulsos);
  }
  // de longe cada nota é um ponto de luz; de perto o ponto dá lugar ao neurônio
  montarCorpos() {
    const n = this.n, g = new THREE.BufferGeometry(), tam = Float32Array.from(this.grau, (x) => .55 + Math.sqrt(x) * .085); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('cor', new THREE.BufferAttribute(this.cores, 3)); g.setAttribute('tam', new THREE.BufferAttribute(tam, 1));
    this.chegaN = new THREE.BufferAttribute(this.chega, 1); g.setAttribute('chega', this.chegaN);
    this.pontos = new THREE.Points(g, new Pintura({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 cor; attribute float tam, chega; uniform sampler2D brilho; uniform float t, px, sobre, aceso, cresce, dentro; varying vec3 c; varying float b;
        void main(){ float id=float(gl_VertexID), d=t-chega, p=d<0.?0.:exp(-d*.9), h=abs(id-sobre)<.5?1.:0., l=texelFetch(brilho,ivec2(gl_VertexID,0),0).r; vec4 m=modelViewMatrix*vec4(position,1.); float z=-m.z;
          b=(mix(.62,.30,aceso)*mix(smoothstep(8.5,2.5,z),.5,dentro)+p*1.9+h+l*.9)*smoothstep(0.,.3,cresce)*mix(.0,1.,max(smoothstep(.25,.9,z),max(h,p)*.5)); c=mix(cor,vec3(1.,.93,.62),clamp(p*.8+h*.6+l*.5,0.,1.));
          gl_Position=projectionMatrix*m; gl_PointSize=min(72.,(tam*(1.+p*1.5+h*.9+l*.5))*px*.046/max(.1,z)); }`,
      fragmentShader: `varying vec3 c; varying float b; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.||b<.004) discard; float n=smoothstep(.42,.26,r)+pow(1.-r,2.6)*.5; gl_FragColor=vec4(c*b*n,1.); }`,
    })); this.pontos.frustumCulled = false; this.pontos.renderOrder = 2; this.cena.add(this.pontos);
  }
  montarNeuronios(b) {
    const k = new DataView(b).getUint32(0, true), ind = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, k))), de = 4 + k; this.celulas = []; this.quem = Array.from({ length: 8 }, () => []);
    const mat = new Pintura({
      uniforms: this.u,
      vertexShader: `attribute float caminho; attribute vec4 onde; attribute vec3 cima, tinta; attribute vec2 quem; uniform sampler2D brilho; varying vec3 vn, vp, vc; varying float vk, vb, vh; uniform float sobre, dentro;
        void main(){ vec3 Y=normalize(cima), X=normalize(cross(Y,abs(Y.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))), Z=cross(X,Y); float c=cos(quem.y), s=sin(quem.y); mat3 R=mat3(X*c+Z*s,Y,Z*c-X*s);
          float d=distance(cameraPosition,onde.xyz), cr=smoothstep(${LONGE.toFixed(2)},${(LONGE * .62).toFixed(2)},d)*smoothstep(.05,.11,d)*dentro; vec3 P=onde.xyz+R*position*onde.w*cr; vec4 m=modelViewMatrix*vec4(P,1.);
          vn=normalMatrix*(R*normal); vp=-m.xyz; vc=tinta; vk=caminho; vb=texelFetch(brilho,ivec2(int(quem.x+.5),0),0).r; vh=abs(quem.x-sobre)<.5?1.:0.; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `uniform float dentro; varying vec3 vn, vp, vc; varying float vk, vb, vh;
        void main(){ vec3 N=normalize(vn), V=normalize(vp); float z=length(vp), f=pow(1.-max(dot(N,V),0.),2.2), d=max(dot(N,normalize(vec3(-.4,.8,.45))),0.);
          float idade=-log(max(vb,1e-4))*.385, dv=(vk-idade*1.5)*7., frente=exp(-dv*dv)*step(.02,vb);                      // a carga sai do corpo e corre até as pontas
          vec3 c=mix(vec3(.95,.48,.16),vc,.55), o=c*(.07+.26*d)+c*f*.80+vec3(1.,.28,.48)*f*f*.34+vec3(1.,.55,.2)*.10*(1.-vk); o*=mix(1.2,.60,vk);
          o+=vec3(1.,.82,.42)*(frente*1.5+vb*vb*.65*(1.-vk)+vh*.55); o*=exp(-z*1.9)*1.65; gl_FragColor=vec4(o+vec3(.051,.039,.02)*(1.-exp(-z*1.9)),1.); }`,
    });
    ind.forEach((d, j) => {
      const g = new THREE.InstancedBufferGeometry(), v = new DataView(b, de + d.de), p = new Float32Array(d.v * 3), nor = new Float32Array(d.v * 3), c = new Float32Array(d.v);
      for (let i = 0; i < d.v; i++) { for (let q = 0; q < 3; q++) { p[i * 3 + q] = v.getInt16(i * 12 + q * 2, true) / 12000; nor[i * 3 + q] = v.getInt8(i * 12 + 8 + q) / 127; } c[i] = v.getUint16(i * 12 + 6, true) / 65535; }
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('caminho', new THREE.BufferAttribute(c, 1)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.slice(de + d.de + d.v * 12, de + d.de + d.v * 12 + d.t * 2)), 1));
      const max = j % 2 ? 200 : 26, a = {}; for (const [nome, q] of [['onde', 4], ['cima', 3], ['tinta', 3], ['quem', 2]]) { a[nome] = new THREE.InstancedBufferAttribute(new Float32Array(max * q), q); a[nome].setUsage(THREE.DynamicDrawUsage); g.setAttribute(nome, a[nome]); }
      g.instanceCount = 0; const o = new THREE.Mesh(g, mat); o.frustumCulled = false; o.renderOrder = .5; this.cena.add(o); this.celulas.push({ o, g, a, max });
    });
  }
  // põe malhas completas nos neurônios ao lado da câmera e malhas simples nos outros; longe, só o ponto
  vizinhanca() {
    const c = this.camera.position, { pos, nor, cores, grau } = this, perto = leve ? .20 : .42, alcance = leve ? .8 : LONGE; this.celulas.forEach((x) => { x.k = 0; });
    for (let i = 0; i < this.n; i++) {
      const d = Math.hypot(pos[i * 3] - c.x, pos[i * 3 + 1] - c.y, pos[i * 3 + 2] - c.z); if (d > alcance) continue;
      let x = this.celulas[(i % 4) * 2 + (d < perto ? 0 : 1)]; if (x.k >= x.max) x = this.celulas[(i % 4) * 2 + 1]; if (x.k >= x.max) continue;
      const k = x.k++; x.a.onde.array.set([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], NEURONIO * (.8 + Math.min(.45, grau[i] / 260))], k * 4); x.a.cima.array.set(nor.subarray(i * 3, i * 3 + 3), k * 3); x.a.tinta.array.set(cores.subarray(i * 3, i * 3 + 3), k * 3); x.a.quem.array.set([i, (i * 2.4) % 6.28], k * 2);
    }
    for (const x of this.celulas) { x.g.instanceCount = x.k; x.o.visible = x.k > 0; if (x.k) Object.values(x.a).forEach((q) => { q.needsUpdate = true; }); }
  }
  trilhas() {
    // por dentro: a câmera anda rente ao córtex, do lado de dentro, guiada pelas notas que existem ali
    const miolo = (z, ang, fundo) => { const dx = Math.cos(ang), dy = Math.sin(ang), l = []; for (let i = 0; i < this.n; i++) { const [x, y, w] = this.pos.subarray(i * 3, i * 3 + 3); if (x < .1) continue; const r = Math.hypot(x, y); l.push([(w - z) ** 2 + .5 * (1 - (x * dx + y * dy) / r) - r * .05, i]); } l.sort((a, b) => a[0] - b[0]); const p = new THREE.Vector3(), n = new THREE.Vector3(); l.slice(0, 9).forEach(([, i]) => { p.x += this.pos[i * 3] / 9; p.y += this.pos[i * 3 + 1] / 9; p.z += this.pos[i * 3 + 2] / 9; n.x += this.nor[i * 3]; n.y += this.nor[i * 3 + 1]; n.z += this.nor[i * 3 + 2]; }); return p.addScaledVector(n.normalize(), -fundo).toArray(); };
    const A = miolo(.62, .62, .27), B = miolo(.18, .66, .25), C = miolo(-.28, .70, .25), alvo = (z, ang) => miolo(z, ang, .02);
    this.tomadas = [[0, [4.55, .85, 2.55], [0, -.12, 0]], [.14, [5.0, 1.0, .9], [0, -.12, 0]], [.30, [4.5, 2.0, -3.3], [0, -.1, 0]], [.43, [1.9, 2.5, 4.3], [0, -.05, .1]], [.51, [1.25, 1.15, 2.0], [.5, .25, .2]], [.58, A, alvo(.12, .5)], [.67, B, alvo(-.36, .55)], [.76, C, alvo(-.8, .5)], [.83, [-2.6, 1.5, -3.2], [0, 0, 0]], [1, [-4.7, .95, 1.5], [0, -.1, 0]]];
    const c = (k) => new THREE.CatmullRomCurve3(this.tomadas.map((x) => new THREE.Vector3(...x[k])), false, 'centripetal', .5); this.caminho = c(1); this.alvos = c(2);
    this.olho = new THREE.Vector3(...this.tomadas[0][1]); this.mira = new THREE.Vector3(...this.tomadas[0][2]);
  }
  indice(nome) { return this.nomes.indexOf(nome); }
  // acende as notas e deixa o pulso correr pelas ligações
  acender(notas, alcance = 1.6) {
    const e = nucleo(); e.sinais_limpar(); notas.forEach((i, k) => { e.sinais_acender(i, k * .18); e.impulsos_estimular(i, 2); });
    const n = e.sinais_correr(1.15, alcance), c = vetor(e.sinais_chega(), this.n), veio = curtos(e.sinais_veio(), this.n), t = this.relogio;
    for (let i = 0; i < this.n; i++) this.chega[i] = c[i] > 1e5 ? 1e6 : c[i] + t;
    for (let i = 0; i < this.f; i++) { const k = this.quais[i], a = this.lig[k * 2], b = this.lig[k * 2 + 1], ok = veio[a] === b || veio[b] === a; this.fchega[i * 2] = ok ? this.chega[a] : 1e6; this.fchega[i * 2 + 1] = ok ? this.chega[b] : 1e6; }
    this.chegaN.needsUpdate = this.chegaF.needsUpdate = true; this.ult = t; som.pulso(); return n;
  }
  apagar() { this.chega.fill(1e6); this.fchega.fill(1e6); this.chegaN.needsUpdate = this.chegaF.needsUpdate = true; }
  redimensionar(l, a) { this.l = l; this.a = a; this.camera.aspect = l / a; this.camera.fov = l / a < .9 ? 62 : 42; this.camera.updateProjectionMatrix(); }
  quadro(dt, t) {
    if (!this.pronto) return; this.relogio += dt; const u = this.u, p = this.p, T = this.tomadas, alto = this.l / this.a < .9, nit = this.nitidez?.() || 1;
    u.t.value = this.relogio; u.px.value = this.a * nit; u.asp.value = this.l / this.a;
    u.nasce.value = calmo ? 1 : chegar(u.nasce.value, this.topoTela < this.a * .6 ? 1 : 0, 2, dt); u.aceso.value = chegar(u.aceso.value, this.fixo ? .8 : 0, 3, dt);
    // o plano de luz passa de frente para trás e troca a carne por vidro; atrás dele as fibras crescem
    u.corte.value = mistura(1.85, -1.95, suave(p, .13, .30)); u.cresce.value = Math.max(suave(p, .13, .29), this.raio > 2 ? 1 : 0); const dentro = u.dentro.value = suave(p, .49, .56) * (1 - suave(p, .76, .81));
    const quer = !toque && !calmo && p < .15 && cursor.ativo && cursor.mexeu && this.topoTela < 5 ? this.a * .15 : 0; this.raio = chegar(this.raio, quer, quer ? 7 : 11, dt); u.lente.value.set((cursor.sx * .5 + .5) * this.l * nit, (cursor.sy * .5 + .5) * this.A * nit, this.raio > 2 ? this.raio * nit : 0);
    this.casca.visible = u.corte.value > -1.9; this.vidro.visible = u.corte.value < 1.8 || this.raio > 2; this.fibras.visible = this.pontos.visible = this.impulsos.visible = u.cresce.value > .01;
    let k = 0; while (k < T.length - 2 && p > T[k + 1][0]) k++;
    const s = (k + suave(p, T[k][0], T[k + 1][0]) * .35 + entre((p - T[k][0]) / (T[k + 1][0] - T[k][0])) * .65) / (T.length - 1), o = this.caminho.getPoint(s), m = this.alvos.getPoint(s);
    if (!calmo) o.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(t * .13) * .12 * (1 - suave(p, .40, .5) + suave(p, .84, .95))); if (p < .47 || p > .82) o.multiplyScalar(alto ? 1.3 : entre(1.62 / (this.l / this.a), 1, 1.25));
    this.olho.lerp(o, 1 - Math.exp(-7 * dt)); this.mira.lerp(m, 1 - Math.exp(-7 * dt));
    const c = this.camera, folga = mistura(.12, .022, dentro); c.position.copy(this.olho); c.lookAt(this.mira); c.translateX(cursor.sx * folga); c.translateY(cursor.sy * folga * .75);
    // o texto fica de um lado e o cérebro do outro
    const des = alto ? 0 : suave(p, .77, .86) * .21 - (1 - suave(p, .44, .54)) * .17, desY = alto ? mistura(.09, .2, suave(p, .77, .86)) * (1 - dentro) : 0; c.setViewOffset(this.l, this.a, des * this.l, desY * this.a, this.l, this.A);
    c.updateMatrixWorld(); const M = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); vetor(nucleo().sinais_matriz(), 16).set(M.elements);
    if (cursor.mexeu && cursor.ativo && this.topoTela < 5 && p > .3) { const i = nucleo().sinais_perto(cursor.x, cursor.y, this.l / this.a, .06); if (i !== this.sobre && i >= 0) nucleo().impulsos_estimular(i, 1.4); this.sobre = i; } else this.sobre = -1;
    u.sobre.value = this.sobre; this.animo = calmo ? 0 : this.fixo ? .12 : mistura(.34, .6, dentro);
    if (!calmo && u.cresce.value > .01) { this.pulsar(dt); this.brilho.needsUpdate = true; this.impulsos.geometry.instanceCount = this.vivos || 0; if (this.vivos) { this.saida.clearUpdateRanges(); this.saida.addUpdateRange(0, this.vivos * 4); this.saida.needsUpdate = true; } }
    if (dentro > .01) { if ((this.vez = (this.vez || 0) + 1) % 6 === 1) this.vizinhanca(); } else if (this.vez) { this.vez = 0; this.celulas.forEach((x) => { x.o.visible = false; }); }
    if (!calmo && !this.fixo && this.relogio - this.ult > 3.4 && p > .3 && p < .76) this.acender([Math.floor(Math.random() * this.n)], 1.3);
    this.rotular(M, p, dentro);
  }
  rotular(M, p, dentro) {
    // escolhe as notas com nome mais perto da câmera; refaz a lista poucas vezes por segundo para não piscar
    this.conta = (this.conta || 0) + 1;
    if (this.conta % 14 === 0 || this.fixo !== this.fixoAntes) {
      this.fixoAntes = this.fixo; let lista = [];
      if (this.fixo) lista = this.fixo.slice();
      else if (dentro > .05) {
        const c = this.olho, cand = []; for (let i = 0; i < this.n; i++) { if (!this.nomes[i] || this.grau[i] < 18) continue; const d = Math.hypot(this.pos[i * 3] - c.x, this.pos[i * 3 + 1] - c.y, this.pos[i * 3 + 2] - c.z); if (d > .14 && d < .95) cand.push([d / Math.pow(this.grau[i], .25), i]); }
        const v = new THREE.Vector4(), usados = []; cand.sort((a, b) => a[0] - b[0]);
        for (const [, i] of cand) { v.set(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2], 1).applyMatrix4(M); if (v.w < .1) continue; const x = v.x / v.w, y = v.y / v.w; if (Math.abs(x) > .9 || Math.abs(y) > .82 || (x < .05 && y < .02) || (this.l < this.a * .9 && y < -.25) || (x > .3 && y > .8) || usados.some(([a, b]) => Math.abs(a - x) < (this.l < this.a * .9 ? 1.2 : .26) && Math.abs(b - y) < .10)) continue; usados.push([x, y]); lista.push(i); if (lista.length >= this.rotulos.length - 1) break; }
      }
      const fica = new Set(lista); for (const r of this.rotulos.slice(1)) if (!fica.has(r.i)) { r.i = -1; r.s.style.opacity = 0; } else fica.delete(r.i);
      for (const i of fica) { const r = this.rotulos.slice(1).find((x) => x.i < 0); if (r) { r.i = i; r.s.textContent = this.nomes[i]; r.s.classList.toggle('forte', !!this.fixo); r.larg = r.s.offsetWidth; } }
    }
    const h = this.rotulos[0]; if (h.i !== this.sobre) { h.i = this.sobre; h.s.textContent = h.i < 0 ? '' : this.nomes[h.i] || 'nota interna'; h.s.classList.add('forte'); h.larg = h.s.offsetWidth; }
    const v = new THREE.Vector4(), postos = [];
    for (const r of this.rotulos) { if (r.i < 0) { r.s.style.opacity = 0; continue; } v.set(this.pos[r.i * 3], this.pos[r.i * 3 + 1], this.pos[r.i * 3 + 2], 1).applyMatrix4(M); const ok = v.w > .06; r.s.style.opacity = ok ? (r === h || this.fixo ? 1 : entre((v.w - .06) * 9) * entre((1.05 - v.w) * 3) * dentro) : 0; const X = Math.min(((v.x / v.w) * .5 + .5) * this.l + 12, this.l - r.larg - 8); let Y = (.5 - (v.y / v.w) * .5) * this.A - 10; if (this.fixo) { while (postos.some(([a, b]) => Math.abs(a - X) < 210 && Math.abs(b - Y) < 27)) Y += 7; postos.push([X, Y]); } r.s.style.transform = `translate3d(${X}px,${Y}px,0)`; }
  }
  trocou(v) { this.camada.style.visibility = v ? 'visible' : 'hidden'; }
}
