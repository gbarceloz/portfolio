// Fina: o grafo verdadeiro do Segundo Cérebro. 1.160 notas e 29.327 ligações; o pulso percorre os caminhos reais, calculado em C++.
import * as THREE from 'three';
import { nucleo, vetor, curtos } from '../nucleo.js';
import { arquivo, calmo, chegar, cursor, entre, leve, mistura, rgb, suave } from '../util.js';
import { som } from '../som.js';

const AREAS = ['#ffd9a0', '#ffc81e', '#ff8a3c', '#ffe27a', '#ff6b4a', '#f7931a', '#7ad7c4', '#ff9ec7', '#8fb4ff', '#b7e36a', '#ffb300', '#b79bff', '#6fd0ff', '#d9d2bd', '#ff7fb0', '#ffd0e4'];
const TOMADAS = [ // progresso, posição da câmera, para onde olha
  [0, [6.4, 1.3, 5.2], [0, 0, 0]], [.18, [5.2, .9, 3.4], [-.7, 0, 0]], [.36, [1.6, .5, 4.4], [.3, .1, 0]],
  [.52, [.1, .25, 1.5], [.02, .15, -1]], [.66, [-.05, .1, -.7], [-.9, .25, -1.6]], [.78, [-3.4, 1.1, -2.4], [0, .1, 0]], [1, [-5.4, 1.1, .9], [0, 0, 0]]];

export class Cerebro {
  constructor(el, camada) {
    this.el = el; this.camada = camada; this.cena = new THREE.Scene(); this.fundo = new THREE.Color('#0d0a05');
    this.camera = new THREE.PerspectiveCamera(42, 1, .05, 60); this.relogio = 0; this.ult = -9; this.sobre = -1; this.olho = new THREE.Vector3(...TOMADAS[0][1]); this.mira = new THREE.Vector3();
  }
  async carregar() {
    const [bin, meta] = await Promise.all([fetch(arquivo('/modelos/fina.bin')).then((r) => r.arrayBuffer()), fetch(arquivo('/modelos/fina.json')).then((r) => r.json())]);
    const v = new DataView(bin), n = v.getUint32(0, true), m = v.getUint32(4, true), e = nucleo();
    const q = new Int16Array(bin, 8, n * 3), grau = new Uint16Array(bin, 8 + n * 6, n), lig = new Uint16Array(bin.slice(8 + n * 8), 0, m * 2);
    Object.assign(this, { n, m, nomes: meta.nomes, grau });
    const pos = vetor(e.sinais_pos(), n * 3); for (let i = 0; i < n * 3; i++) pos[i] = q[i] / 10000;
    curtos(e.sinais_pontas(), m * 2).set(lig); e.sinais_ligar(n, m); e.sinais_limpar();
    this.pos = pos.slice(); this.chega = new Float32Array(n).fill(1e6);
    const cor = new Float32Array(n * 3), tam = new Float32Array(n); meta.areas.forEach((a, i) => { cor.set(rgb(AREAS[a % 16]), i * 3); tam[i] = .55 + Math.sqrt(grau[i]) * .085; });
    const u = this.u = { t: { value: 0 }, px: { value: 1 }, nasce: { value: 0 }, sobre: { value: -1 }, aceso: { value: 0 } };
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('cor', new THREE.BufferAttribute(cor, 3)); g.setAttribute('tam', new THREE.BufferAttribute(tam, 1));
    this.chegaN = new THREE.BufferAttribute(this.chega, 1); g.setAttribute('chega', this.chegaN); g.setAttribute('id', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1));
    this.pontos = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 cor; attribute float tam, chega, id; uniform float t, px, nasce, sobre, aceso; varying vec3 c; varying float b;
        void main(){ float d = t-chega, p = d<0.?0.:exp(-d*1.1), nas = smoothstep(0.,.25,nasce*1.25-fract(id*.618)); 
          float h = abs(id-sobre)<.5?1.:0.; vec3 q = position*mix(1.9,1.,nas)+normal*0.;
          vec4 m = modelViewMatrix*vec4(q,1.); float longe = smoothstep(9.,1.5,-m.z);
          b = (mix(.5,.95,longe)*mix(1.,.45,aceso)+p*1.9+h)*nas*smoothstep(.12,.5,-m.z); c = mix(cor,vec3(1.,.93,.62),clamp(p*.8+h*.6,0.,1.));
          gl_Position = projectionMatrix*m; gl_PointSize = min(64.,(tam*(1.+p*1.6+h*.8))*px*.062/-m.z); }`,
      fragmentShader: `varying vec3 c; varying float b; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float n=smoothstep(.5,.34,r)+pow(1.-r,2.4)*.5; gl_FragColor=vec4(c*b*n,1.); }`,
    }));
    const max = leve ? 11000 : m, la = new Float32Array(max * 6), lc = new Float32Array(max * 6); this.lchega = new Float32Array(max * 2).fill(1e6); this.lig = lig; this.max = max;
    const ordem = leve ? Array.from({ length: max }, (_, i) => Math.floor(i * m / max)) : null; this.ordem = ordem;
    for (let i = 0; i < max; i++) { const k = ordem ? ordem[i] : i; for (let j = 0; j < 2; j++) { const a = lig[k * 2 + j]; la.set(this.pos.subarray(a * 3, a * 3 + 3), i * 6 + j * 3); lc.set(cor.subarray(a * 3, a * 3 + 3), i * 6 + j * 3); } }
    const gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.BufferAttribute(la, 3)); gl.setAttribute('cor', new THREE.BufferAttribute(lc, 3)); this.chegaL = new THREE.BufferAttribute(this.lchega, 1); gl.setAttribute('chega', this.chegaL);
    this.linhas = new THREE.LineSegments(gl, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 cor; attribute float chega; uniform float nasce; varying vec3 c; varying float q, z; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); c=cor; q=chega; z=-m.z; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `uniform float t, nasce, aceso; varying vec3 c; varying float q, z;
        void main(){ float d=t-q, onda=d<0.?0.:exp(-d*5.)*.85+exp(-d*1.3)*.08; float base=${leve ? '.034' : '.014'}*smoothstep(.3,1.,nasce)*smoothstep(.1,1.1,z)*mix(1.,.3,aceso); gl_FragColor=vec4(c*base+vec3(1.,.82,.36)*onda*smoothstep(8.,1.5,z),1.); }`,
    }));
    this.linhas.frustumCulled = this.pontos.frustumCulled = false; this.cena.add(this.linhas, this.pontos);
    this.rotulos = Array.from({ length: leve ? 7 : 14 }, () => { const s = document.createElement('span'); s.className = 'rotulo'; this.camada.append(s); return { s, i: -1 }; });
    this.pronto = true; this.trilhas();
  }
  trilhas() {
    const c = (k) => new THREE.CatmullRomCurve3(TOMADAS.map((x) => new THREE.Vector3(...x[k])), false, 'centripetal', .5);
    this.caminho = c(1); this.alvos = c(2);
  }
  indice(nome) { return this.nomes.indexOf(nome); }
  // acende as notas e deixa o pulso correr pelas ligações
  acender(notas, alcance = 1.6) {
    const e = nucleo(); e.sinais_limpar(); notas.forEach((i, k) => e.sinais_acender(i, k * .18));
    const n = e.sinais_correr(1.15, alcance), c = vetor(e.sinais_chega(), this.n), veio = curtos(e.sinais_veio(), this.n), t = this.relogio;
    for (let i = 0; i < this.n; i++) this.chega[i] = c[i] > 1e5 ? 1e6 : c[i] + t;
    for (let i = 0; i < this.max; i++) { const k = this.ordem ? this.ordem[i] : i, a = this.lig[k * 2], b = this.lig[k * 2 + 1], ok = veio[a] === b || veio[b] === a; this.lchega[i * 2] = ok ? this.chega[a] : 1e6; this.lchega[i * 2 + 1] = ok ? this.chega[b] : 1e6; }
    this.chegaN.needsUpdate = this.chegaL.needsUpdate = true; this.ult = t; som.pulso(); return n;
  }
  apagar() { this.chega.fill(1e6); this.lchega.fill(1e6); this.chegaN.needsUpdate = this.chegaL.needsUpdate = true; }
  redimensionar(l, a) { this.l = l; this.a = a; this.camera.aspect = l / a; this.camera.fov = l / a < .9 ? 62 : 42; this.camera.updateProjectionMatrix(); }
  quadro(dt, t) {
    if (!this.pronto) return; this.relogio += dt; const u = this.u, p = this.p;
    u.t.value = this.relogio; u.px.value = this.a * (this.nitidez?.() || 1);
    u.nasce.value = calmo ? 1 : chegar(u.nasce.value, this.topoTela < this.a * .6 ? 1 : 0, 1.6, dt); u.aceso.value = chegar(u.aceso.value, this.fixo ? .8 : 0, 3, dt);
    let k = 0; while (k < TOMADAS.length - 2 && p > TOMADAS[k + 1][0]) k++;
    const s = (k + suave(p, TOMADAS[k][0], TOMADAS[k + 1][0]) * .5 + entre((p - TOMADAS[k][0]) / (TOMADAS[k + 1][0] - TOMADAS[k][0])) * .5) / (TOMADAS.length - 1);
    const o = this.caminho.getPoint(s), m = this.alvos.getPoint(s), lado = this.l / this.a < .9 ? 1.25 : 1; const giro = calmo ? 0 : Math.sin(t * .13) * .10 * (1 - suave(p, .3, .5) + suave(p, .8, .95));
    o.applyAxisAngle(new THREE.Vector3(0, 1, 0), giro); if (p < .4 || p > .78) o.multiplyScalar(lado);
    this.olho.lerp(o, 1 - Math.exp(-7 * dt)); this.mira.lerp(m, 1 - Math.exp(-7 * dt));
    const c = this.camera; c.position.copy(this.olho); c.lookAt(this.mira); c.translateX(cursor.sx * .12); c.translateY(cursor.sy * .09);
    // na conversa, o cérebro fica de um lado e o painel do outro
    const des = this.l / this.a < .9 ? 0 : suave(p, .74, .86) * .20 - (1 - suave(p, .24, .36)) * .17, desY = this.l / this.a < .9 ? suave(p, .74, .86) * .2 : 0;
    c.setViewOffset(this.l, this.a, -des * this.l * -1, desY * this.a, this.l, this.a);
    c.updateMatrixWorld(); const M = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); vetor(nucleo().sinais_matriz(), 16).set(M.elements);
    if (cursor.mexeu && cursor.ativo && this.topoTela < 5) { const i = nucleo().sinais_perto(cursor.x, cursor.y, this.l / this.a, .07); this.sobre = i; } else this.sobre = -1;
    u.sobre.value = this.sobre;
    if (!calmo && !this.fixo && this.relogio - this.ult > 3.4 && p > .1 && p < .74) this.acender([Math.floor(Math.random() * this.n)], 1.3);
    this.rotular(M, p);
  }
  rotular(M, p) {
    // escolhe as notas com nome mais perto da câmera; refaz a lista poucas vezes por segundo para não piscar
    const dentro = suave(p, .4, .5) * (1 - suave(p, .74, .8)); this.conta = (this.conta || 0) + 1;
    if (this.conta % 14 === 0 || this.fixo !== this.fixoAntes) {
      this.fixoAntes = this.fixo; let lista = [];
      if (this.fixo) lista = this.fixo.slice();
      else if (dentro > .05) {
        const c = this.olho, cand = []; for (let i = 0; i < this.n; i++) { if (!this.nomes[i] || this.grau[i] < 30) continue; const x = this.pos[i * 3] - c.x, y = this.pos[i * 3 + 1] - c.y, z = this.pos[i * 3 + 2] - c.z, d = x * x + y * y + z * z; if (d > .1 && d < 2.6) cand.push([d / Math.sqrt(this.grau[i]), i]); }
        const v = new THREE.Vector4(), usados = []; cand.sort((a, b) => a[0] - b[0]);
        for (const [, i] of cand) { v.set(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2], 1).applyMatrix4(M); if (v.w < .3) continue; const x = v.x / v.w, y = v.y / v.w; if (Math.abs(x) > .9 || Math.abs(y) > .85 || (x < .05 && y < .02) || (x > .3 && y > .8) || usados.some(([a, b]) => Math.abs(a - x) < .24 && Math.abs(b - y) < .09)) continue; usados.push([x, y]); lista.push(i); if (lista.length >= this.rotulos.length - 1) break; }
      }
      const fica = new Set(lista); for (const r of this.rotulos.slice(1)) if (!fica.has(r.i)) { r.i = -1; r.s.style.opacity = 0; } else fica.delete(r.i);
      for (const i of fica) { const r = this.rotulos.slice(1).find((x) => x.i < 0); if (r) { r.i = i; r.s.textContent = this.nomes[i]; r.s.classList.toggle('forte', !!this.fixo); } }
    }
    const h = this.rotulos[0]; if (h.i !== this.sobre) { h.i = this.sobre; h.s.textContent = h.i < 0 ? '' : this.nomes[h.i] || 'nota interna'; h.s.classList.add('forte'); }
    const v = new THREE.Vector4();
    for (const r of this.rotulos) { if (r.i < 0) { r.s.style.opacity = 0; continue; } v.set(this.pos[r.i * 3], this.pos[r.i * 3 + 1], this.pos[r.i * 3 + 2], 1).applyMatrix4(M); const ok = v.w > .2; r.s.style.opacity = ok ? (r === h || this.fixo ? 1 : entre((v.w - .2) * 2) * entre((2.2 - v.w)) * dentro) : 0; r.s.style.transform = `translate3d(${Math.min(((v.x / v.w) * .5 + .5) * this.l + 10, this.l - r.s.offsetWidth - 8)}px,${(.5 - (v.y / v.w) * .5) * this.a - 10}px,0)`; }
  }
  trocou(v) { this.camada.style.visibility = v ? 'visible' : 'hidden'; }
}
