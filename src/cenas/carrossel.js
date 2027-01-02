// Carrossel de um trabalho: as telas ficam num anel em volta da câmera. Longe do centro cada uma aparece no traço do projeto
// (hexágonos, pontos, noite, gravura ou faixas) e vai ficando nítida conforme chega à frente.
import * as THREE from 'three';
import { Pintura } from '../gl.js';
import { tela, toque, arquivo, calmo, chegar, cursor, entre, rgb } from '../util.js';

// favo de hexágonos: devolve o centro da célula e a distância até ele
export const FAVO = `vec3 favo(vec2 p){ const vec2 s=vec2(1.,1.7320508); vec4 c=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5; vec4 h=vec4(p-c.xy*s,p-(c.zw+.5)*s); vec2 a=dot(h.xy,h.xy)<dot(h.zw,h.zw)?h.xy:h.zw, q=abs(a); return vec3(p-a,max(dot(q,s*.5),q.x)); }`;
const R = 15, CAMERA = 18.66, vazio = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); vazio.needsUpdate = true;
const fila = new THREE.TextureLoader(), guardadas = new Map();
const pegar = (u) => { if (!guardadas.has(u)) guardadas.set(u, new Promise((ok) => fila.load(arquivo(u), (t) => { t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; ok(t); }, undefined, () => ok(null)))); return guardadas.get(u); };

// adianta a primeira tela de cada trabalho, para a abertura já chegar com imagem
export const adiantar = (trabalhos) => trabalhos.forEach((t) => pegar(`/imagens/${tela.l / tela.a < .9 ? 'pe' : 'grande'}/${t.quadros[0].foto}.webp`));
export class Carrossel {
  constructor() {
    this.cena = new THREE.Scene(); this.fundo = new THREE.Color(); this.camera = new THREE.PerspectiveCamera(30, 1, .1, 60); this.camera.position.z = CAMERA; this.firme = true;
    this.pos = 0; this.alvo = 0; this.vel = 0; this.telas = []; this.placa = new THREE.PlaneGeometry(1, 1, 48, 1); this.escuta = () => {}; this.visto = -1;
  }
  montar(i, t, preparar) {
    this.desmontar(); this.alto = tela.l / tela.a < .9; this.rolou = 0; this.t = t; this.n = t.quadros.length; this.fundo.set(t.fundo); this.pos = calmo ? 0 : -.9; this.alvo = 0; this.visto = -1; const vez = this.vez = (this.vez || 0) + 1;
    this.telas = t.quadros.map((q, k) => {
      const m = new THREE.Mesh(this.placa, new Pintura({
        transparent: true, side: THREE.DoubleSide,
        uniforms: { foto: { value: vazio }, tem: { value: 0 }, af: { value: 1.6 }, ang: { value: 0 }, r: { value: R }, med: { value: new THREE.Vector2(8, 5) }, passo: { value: .7 }, vel: { value: 0 }, tipo: { value: i }, cor: { value: rgb(t.cor) }, fd: { value: rgb(t.fundo) }, t: { value: 0 }, inclina: { value: new THREE.Vector2() } },
        vertexShader: `uniform float ang, r, vel, passo; uniform vec2 med, inclina; varying vec2 u; varying float a; void main(){ u=uv; a=ang+position.x*med.x/r; float y=position.y*med.y; y*=1.+.10*vel*vel*sin((uv.x)*3.1416);
          vec3 p=vec3(sin(a)*r+vel*.35*(.25-position.y*position.y),y,r-cos(a)*r); p.z+=dot(position.xy,inclina)*(1.-smoothstep(0.,.5,abs(ang/passo))); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
        fragmentShader: `${FAVO} uniform sampler2D foto; uniform float tem, passo, vel, t; uniform int tipo; uniform vec2 med; uniform vec3 cor, fd; varying vec2 u; varying float a;
          float caixa(vec2 p, vec2 m, float r){ vec2 q=abs(p)-m+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
          float lu(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
          void main(){ vec2 p=(u-.5)*med; float d=caixa(p,med*.5,.16), al=smoothstep(.012,-.012,d); if(al<.01) discard;
            float e=smoothstep(.44,.80,abs(a/passo))*.999+min(.0,0.); e=max(e,1.-tem); float v=clamp(abs(vel)*.5,0.,1.)*.018; vec3 c; vec2 w=u;
            if(e<.002) c=v<.0002?texture2D(foto,w,-.5).rgb:vec3(texture2D(foto,w+vec2(v,0.)).r,texture2D(foto,w).g,texture2D(foto,w-vec2(v,0.)).b);
            else if(tipo==0){ float s=mix(.06,.34,e); vec3 h=favo(p/s); vec2 o=(h.xy*s)/med+.5; c=textureLod(foto,mix(w,o,smoothstep(.0,.25,e)),e*4.).rgb; float l=lu(c); c=mix(c,mix(fd,cor,smoothstep(.02,.75,l)),e*.85); c*=1.-.75*e*smoothstep(.40,.49,h.z); }
            else if(tipo==1){ float s=.15; vec2 g=p/s, o=(floor(g)+.5)*s/med+.5; c=texture2D(foto,w).rgb; float l=lu(textureLod(foto,o,3.).rgb), r=length(fract(g)-.5), b=smoothstep(.06,-.06,r-.12-.42*sqrt(l)); c=mix(c,mix(fd*.7,mix(cor,vec3(1.,.92,.7),l),b),e); }
            else if(tipo==2){ c=textureLod(foto,w,e*2.).rgb; float l=lu(c), tr=fract(sin(dot(floor(gl_FragCoord.xy/2.),vec2(12.9898,78.233)))*43758.5); vec3 n=mix(vec3(.03,.06,.22),vec3(.35,.48,.95),l*.8)+cor*smoothstep(.55,.95,l)*step(.35,tr); c=mix(c,n*(.8+.2*sin(p.y*42.)),e); }
            else if(tipo==3){ c=texture2D(foto,w).rgb; float l=lu(textureLod(foto,w,2.5).rgb), o=sin((p.y+.10*sin(p.x*1.7+t*.5)+l*.16)*46.)*.5+.5; c=mix(c,mix(fd*.8,mix(cor,vec3(1.,.93,.82),l*l),smoothstep(-.12,.12,l*1.25+.06-o)),e); }
            else { float q=(p.x+p.y*.6)/.62, k=floor(q); w.x+=e*.10*(mod(k,2.)*2.-1.); w.y+=e*.05*(mod(k,3.)-1.); c=textureLod(foto,clamp(w,.001,.999),e*2.).rgb; float l=lu(c); vec3 z=mod(k,3.)<1.?vec3(.95,.0,.52):mod(k,3.)<2.?cor:vec3(.0,.62,.86); c=mix(c,mix(fd*.55,mix(z,vec3(1.),l*l*.8),smoothstep(.05,.8,l)),e*.92); }
            c*=mix(1.,.72,e); c+=cor*smoothstep(-.035,-.005,d)*.35*(1.-e); gl_FragColor=vec4(c,al*smoothstep(1.75,1.35,abs(a/passo))); }`,
      })); m.userData.k = k; this.cena.add(m);
      const por = (x, fino) => x && vez === this.vez && (fino || !m.material.uniforms.tem.fino) && (m.material.uniforms.foto.value = x, m.material.uniforms.tem.alvo = 1, m.material.uniforms.tem.fino = fino);
      // primeiro a miniatura que a galeria já tem, depois a versão grande
      if (q.mini && !this.alto) por(q.mini, false);
      pegar(`/imagens/${this.alto ? 'pe' : 'grande'}/${q.foto}.webp`).then((x) => { if (x) { preparar?.(x); por(x, true); } }); return m;
    }); this.redimensionar(this.l, this.a);
  }
  desmontar() { this.telas.forEach((m) => { this.cena.remove(m); m.material.dispose(); }); this.telas = []; }
  redimensionar(l, a) {
    if (!l) return; this.l = l; this.a = a; const asp = l / a; this.alto = asp < .9; this.camera.aspect = asp; this.camera.updateProjectionMatrix();
    // altura da tela em unidades: 10. Em pé, a foto é em pé também.
    let h = this.alto ? 4.7 : 5.5, w = this.alto ? h * .7357 : h * 16 / 9; const max = 10 * asp * (this.alto ? .74 : .62); if (w > max) { h *= max / w; w = max; }
    this.w = w; this.h = h; this.sobe = this.alto ? .72 : .42; this.passo = (w + (this.alto ? .28 : .55)) / R; for (const m of this.telas) { m.material.uniforms.med.value.set(w, h); m.material.uniforms.passo.value = this.passo; m.position.y = this.sobe; }
  }
  // parado: devolve uma assinatura do que está na tela; se ela não mudou, não há o que desenhar de novo. Com cursor a cena sempre se mexe
  repouso() {
    if (!toque || this.mao != null || Math.abs(this.pos - this.alvo) > .0006 || Math.abs(this.vel) > .003 || this.telas.some((m) => m.visible && m.material.uniforms.tem.value < 1)) return null;
    return `${this.vez} ${this.alvo} ${this.rolou} ${this.telas.map((m) => m.material.uniforms.foto.value.id)}`;
  }
  // gestos
  ir(k) { this.alvo = k; }
  virar(d) { this.alvo = Math.round(this.alvo) + d; }
  escolher(k) { let d = ((k - this.alvo) % this.n + this.n) % this.n; if (d > this.n / 2) d -= this.n; this.alvo = Math.round(this.alvo + d); }
  pegar() { this.mao = this.alvo = this.pos; this.origem = Math.round(this.pos); }
  arrastar(px) { this.alvo = this.mao - px / (this.passo * R * this.a / 10); }
  soltar(vx) { const d = this.pos - this.origem + entre(-vx * .18 / (this.passo * R * this.a / 10), -1.2, 1.2); this.alvo = this.origem + (Math.abs(d) > .16 ? Math.sign(d) * Math.max(1, Math.round(Math.abs(d))) : 0); this.mao = null; }
  aperto(x) { const meio = this.w / 2 * this.a / 10; return x < this.l / 2 - meio ? -1 : x > this.l / 2 + meio ? 1 : 0; }
  quadro(dt, t) {
    this.camera.setViewOffset(this.l, this.a, 0, this.rolou, this.l, this.A || this.a); // sobe junto com a página
    const antes = this.pos; this.pos = calmo ? this.alvo : chegar(this.pos, this.alvo, this.mao != null ? 22 : 5.2, dt); this.vel = chegar(this.vel, entre((this.pos - antes) / Math.max(dt, .004), -3, 3), 10, dt);
    const k = ((Math.round(this.pos) % this.n) + this.n) % this.n; if (k !== this.visto) { this.visto = k; this.escuta(k); }
    for (const m of this.telas) {
      let d = ((m.userData.k - this.pos) % this.n + this.n) % this.n; if (d > this.n / 2) d -= this.n; const u = m.material.uniforms; m.visible = Math.abs(d) < 1.9;
      u.af.value = d; u.ang.value = d * this.passo; u.vel.value = calmo ? 0 : this.vel; u.t.value = t; if (u.tem.alvo) u.tem.value = calmo ? 1 : Math.min(1, u.tem.value + dt * 1.6); if (!calmo) u.inclina.value.set(cursor.sx * .9, cursor.sy * .7);
    }
    if (!calmo) this.camera.position.set(cursor.sx * .25, cursor.sy * .15, CAMERA); this.camera.lookAt(0, 0, 0);
  }
}
