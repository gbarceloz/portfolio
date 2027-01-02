// Trabalhos: as telas giram em volta de um cacho gigante, como degraus de uma escada em caracol.
import * as THREE from 'three';
import { Pintura, ESTUDIO, MOLA, tiraDeTubo, textura } from '../gl.js';
import { tela, toque, calmo, chegar, cursor, entre, leve, mistura, rgb } from '../util.js';

const ANG = 1.35, DESCE = 3.5, R = 4.6;
export class Helice {
  constructor(el, trabalhos) {
    this.el = el; this.trabalhos = trabalhos; this.cena = new THREE.Scene(); this.fundo = new THREE.Color(trabalhos[0].fundo);
    this.camera = new THREE.PerspectiveCamera(36, 1, .1, 80); this.cartoes = []; this.pos = 0; this.vel = 0; this.ativo = -1; this.escuta = () => {};
    this.cores = trabalhos.map((x) => new THREE.Color(x.fundo));
    const arco = new THREE.PlaneGeometry(1, 1, 40, 12);
    trabalhos.forEach((tr, i) => {
      const m = new THREE.Mesh(arco, new Pintura({
        side: THREE.DoubleSide, transparent: true,
        uniforms: { a: { value: null }, b: { value: null }, mist: { value: 0 }, r: { value: R }, arco: { value: 1.18 }, alt: { value: 3.05 }, torce: { value: 0 }, vel: { value: 0 }, foco: { value: 0 }, passa: { value: 0 }, cor: { value: rgb(tr.cor) }, asp: { value: 1 }, t: { value: 0 } },
        vertexShader: `uniform float r, arco, alt, torce, vel, foco, passa, t; varying vec2 u; varying vec3 n, v;
          void main(){
            u = uv; float q = position.x*arco, y = position.y*alt;
            float rr = r+.16*passa+sin(position.y*3.1416)*vel*.22+sin(position.x*9.+t*1.4)*.02;
            vec3 p = vec3(sin(q)*rr, y - position.x*torce*1.0 + sin(position.x*3.14)*vel*.25, cos(q)*rr);
            n = normalMatrix*normalize(vec3(sin(q),vel*.3*position.y,cos(q)));
            vec4 m = modelViewMatrix*vec4(p,1.); v = -m.xyz; gl_Position = projectionMatrix*m;
          }`,
        fragmentShader: `${ESTUDIO}
          uniform sampler2D a,b; uniform float mist, foco, asp, passa; uniform vec3 cor; varying vec2 u; varying vec3 n, v;
          float caixa(vec2 p, vec2 m, float r){ vec2 q = abs(p)-m+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
          void main(){
            vec2 p = (u-.5)*vec2(asp,1.); float d = caixa(p,vec2(asp,1.)*.5,.05), al = smoothstep(.003,-.003,d); if(al<.01) discard;
            vec2 w = (u-.5)/(1.06+.05*passa)+.5; if(!gl_FrontFacing) w.x = 1.-w.x;
            // troca de tela em cortina de faixas
            float f = smoothstep(0.,1.,clamp(mist*1.6-.6*fract(floor(u.x*9.)*.37)-.0,0.,1.));
            vec3 c = mix(texture2D(a,w+vec2(0.,f*.12),-.5).rgb, texture2D(b,w-vec2(0.,(1.-f)*.12),-.5).rgb, step(1.-f,u.y));
            vec3 N = normalize(n)*(gl_FrontFacing?1.:-1.);
            c += estudio(reflect(-normalize(v),N))*.10;
            if(gl_FrontFacing) c *= mix(.42,1.,foco); else c = mix(cor*.5,c*.35,.45);
            gl_FragColor = vec4(c,al);
          }`,
      }));
      m.userData = { i, fotos: [], qual: 0, troca: 0 }; this.cena.add(m); this.cartoes.push(m);
    });
    // o cacho do meio
    const tira = tiraDeTubo(leve ? 900 : 1100, leve ? 22 : 28), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(tira.pos, 3)); g.setIndex(tira.idx);
    this.alturaTotal = (trabalhos.length - 1) * DESCE + 22;
    this.coluna = new THREE.Mesh(g, new Pintura({
      uniforms: { alto: { value: this.alturaTotal }, giro: { value: 0 }, aperta: { value: 0 }, cor: { value: new THREE.Color() }, fundo: { value: this.fundo } },
      vertexShader: `${MOLA} uniform float alto, giro, aperta; varying vec3 vn, vp; varying float vo, vy;
        void main(){ float s=position.x; vec3 P=vec3(0.,11.-s*alto,0.), T=vec3(0.,-1.,0.); float v = alto/2.15; vec3 pos,nor;
          enrolar(P,T,s*v*TAU+giro,position.y,1.5-aperta*.35,2.15,.46,pos,nor); vec4 m=modelViewMatrix*vec4(pos,1.); vn=normalMatrix*nor; vp=-m.xyz; vo=.5+.5*cos(position.y); vy=m.y; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `${ESTUDIO} uniform vec3 cor, fundo; varying vec3 vn, vp; varying float vo, vy;
        void main(){ vec3 c=brilhante(cor,normalize(vn),normalize(vp),vo); gl_FragColor=vec4(mix(c,fundo,smoothstep(3.,7.5,abs(vy))),1.); }`,
    }));
    this.coluna.frustumCulled = false; this.cena.add(this.coluna);
    this.raio = new THREE.Raycaster(); this.sobre = -1;
  }
  async carregar() {
    await Promise.all(this.cartoes.map(async (m, i) => {
      const fotos = await Promise.all(this.trabalhos[i].telas.map((f) => textura(`/imagens/${f}.webp`)));
      m.userData.fotos = fotos; m.material.uniforms.a.value = fotos[0]; m.material.uniforms.b.value = fotos[1 % fotos.length];
    }));
  }
  redimensionar(l, a) {
    this.asp = l / a; const c = this.camera; c.aspect = this.asp; c.fov = 36; c.updateProjectionMatrix();
    this.pequeno = this.asp < .9;
    // em pé, a câmera se afasta o bastante para a tela do projeto caber inteira na largura
    this.recuo = this.pequeno ? Math.max(14.5, 3.9 + 2.56 / (.325 * this.asp * .88)) : 12.2; this.desvio = this.pequeno ? 0 : -1.65; this.subida = this.pequeno ? -this.recuo * .325 * .25 : 0;
    for (const m of this.cartoes) { const u = m.material.uniforms; u.asp.value = (u.arco.value * R) / u.alt.value; }
  }
  // retângulo do cartão ativo na tela, para a passagem até a página do trabalho
  retangulo() {
    const c = this.camera, v = new THREE.Vector3(), m = this.cartoes[Math.max(0, this.ativo)], u = m.material.uniforms, xs = [], ys = [];
    for (const sx of [-.5, 0, .5]) for (const sy of [-.5, .5]) { const q = sx * u.arco.value; v.set(Math.sin(q) * R, sy * u.alt.value, Math.cos(q) * R).applyMatrix4(m.matrixWorld).project(c); xs.push((v.x * .5 + .5) * tela.l); ys.push((.5 - v.y * .5) * tela.g); }
    return { x: Math.min(...xs), y: Math.min(...ys), l: Math.max(...xs) - Math.min(...xs), a: Math.max(...ys) - Math.min(...ys) };
  }
  trocou(v) { if (!v) this.sobre = -1; }
  quadro(dt, t, vel = 0) {
    const n = this.trabalhos.length, bruto = this.p * (n - .4) - .3, k = Math.round(entre(bruto, 0, n - 1));
    // patamar: cada trabalho segura um pouco antes de girar para o próximo
    const f = bruto - Math.floor(bruto), meio = bruto <= 0 ? 0 : bruto >= n - 1 ? n - 1 : Math.floor(bruto) + (f < .5 ? .5 * Math.pow(f * 2, 3.4) : 1 - .5 * Math.pow((1 - f) * 2, 3.4));
    // no toque, quando a rolagem para, o projeto da vez termina de chegar ao centro
    this.parou = Math.abs(vel) < 12 ? (this.parou || 0) + dt : 0; const alvo = toque && this.parou > .16 ? k : meio;
    const antes = this.pos; this.pos = calmo ? k : chegar(this.pos, alvo, toque && this.parou > .16 ? 5 : 9, dt); this.vel = chegar(this.vel, entre((this.pos - antes) / Math.max(dt, .004) * .5, -1.4, 1.4), 7, dt);
    if (k !== this.ativo) { this.ativo = k; this.escuta(k); }
    const i = entre(Math.floor(this.pos), 0, n - 2), q = entre(this.pos - i);
    this.fundo.copy(this.cores[i]).lerp(this.cores[i + 1], q);
    const c = this.camera, y = -this.pos * DESCE;
    c.position.set(cursor.sx * .7, y + cursor.sy * .5 + .5, this.recuo); c.lookAt(0, y + .1, 0); c.translateX(this.desvio); c.translateY(this.subida);
    this.cartoes.forEach((m, j) => {
      const d = j - this.pos, u = m.material.uniforms, dados = m.userData;
      m.rotation.y = d * ANG; m.position.y = -j * DESCE; m.visible = Math.abs(d) < 2.3;
      u.foco.value = 1 - entre(Math.abs(d) * 1.6); u.vel.value = calmo ? 0 : this.vel; u.torce.value = .0; u.t.value = t;
      u.passa.value = chegar(u.passa.value, this.sobre === j ? 1 : 0, 8, dt);
      if (Math.abs(d) < .3 && dados.fotos.length > 1 && !calmo) {
        dados.troca += dt;
        if (dados.troca > 2.6) u.mist.value = entre((dados.troca - 2.6) / .9);
        if (u.mist.value >= 1) { dados.qual = (dados.qual + 1) % dados.fotos.length; u.a.value = dados.fotos[dados.qual]; u.b.value = dados.fotos[(dados.qual + 1) % dados.fotos.length]; u.mist.value = 0; dados.troca = 0; }
      }
    });
    const w = this.coluna.material.uniforms; w.giro.value = this.pos * ANG * 1.6 + t * .12; w.aperta.value = Math.abs(this.vel);
    w.cor.value.setRGB(...rgb(this.trabalhos[i].cor)).lerp(new THREE.Color(...rgb(this.trabalhos[i + 1].cor)), q);
    if (cursor.mexeu) {
      this.raio.setFromCamera(new THREE.Vector2(cursor.x, cursor.y), c);
      const r = this.visivel && this.ativo >= 0 ? this.retangulo() : null;
      this.sobre = r && cursor.px > r.x && cursor.px < r.x + r.l && cursor.py > r.y && cursor.py < r.y + r.a && this.topoTela < 10 && this.baseTela > tela.a - 10 ? this.ativo : -1;
    }
  }
}
