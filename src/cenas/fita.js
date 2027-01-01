// Sobre: um cacho comprido que a rolagem desenha pela página, passando por trás do texto.
import * as THREE from 'three';
import { ESTUDIO, MOLA, tiraDeTubo } from '../gl.js';
import { CORES, calmo, chegar, leve, rgb } from '../util.js';

export class Fita {
  constructor(el, trilha) {
    this.el = el; this.trilha = trilha; this.cena = new THREE.Scene(); this.fundo = new THREE.Color(CORES.papel);
    this.camera = new THREE.OrthographicCamera(0, 1, 0, -1, -3000, 3000); this.ponta = 0;
    this.segs = leve ? 1300 : 2600;
    const tira = tiraDeTubo(this.segs, leve ? 8 : 12); this.tira = tira;
    const g = this.g = new THREE.BufferGeometry(); const n = tira.pos.length / 3;
    g.setAttribute('position', new THREE.BufferAttribute(tira.pos, 3)); g.setIndex(tira.idx);
    g.setAttribute('eixo', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('rumo', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.malha = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ate: { value: 0 }, raio: { value: 40 }, grosso: { value: 14 }, voltas: { value: 40 }, giro: { value: 0 }, comprimento: { value: 1 }, c1: { value: rgb(CORES.rosa) }, c2: { value: rgb(CORES.violeta) } },
      vertexShader: `${MOLA}
        attribute vec3 eixo, rumo; uniform float ate, raio, grosso, voltas, giro, comprimento; varying vec3 vn; varying float vo, vs, some;
        void main(){
          float s = position.x, fi = position.y, resta = ate-s;
          // a ponta nasce reta e vai se enrolando
          float enr = smoothstep(0.,.10,resta); float R = raio*enr*smoothstep(0.,.03,s);
          float g = grosso*smoothstep(0.,.006,resta)*smoothstep(0.,.004,s);
          vec3 pos, nor; enrolar(eixo,normalize(rumo),s*voltas*TAU*1.+giro-(1.-enr)*2.,fi,R,comprimento/voltas,g,pos,nor);
          some = resta; vn = nor; vo = .5+.5*cos(fi); vs = s;
          gl_Position = projectionMatrix*modelViewMatrix*vec4(pos,1.);
        }`,
      fragmentShader: `${ESTUDIO}
        uniform vec3 c1, c2; varying vec3 vn; varying float vo, vs, some;
        void main(){ if(some<0.) discard; gl_FragColor = vec4(brilhante(mix(c1,c2,smoothstep(.1,.9,vs)),normalize(vn),vec3(0.,0.,1.),vo),1.); }`,
    }));
    this.malha.frustumCulled = false; this.cena.add(this.malha);
  }
  redimensionar(l, a) {
    this.l = l; this.a = a; const h = this.altura || a * 3;
    Object.assign(this.camera, { left: 0, right: l, top: 0, bottom: -a }); this.camera.updateProjectionMatrix();
    const c = new THREE.CatmullRomCurve3(this.trilha(l / a < .9, h).map(([x, y, z]) => new THREE.Vector3(x * l, -y * h, (z || 0) * l)), false, 'centripetal'); c.arcLengthDivisions = 900;
    const comp = c.getLength(), e = this.g.getAttribute('eixo'), r = this.g.getAttribute('rumo'), P = [], T = [];
    for (let i = 0; i <= this.segs; i++) { P.push(c.getPointAt(i / this.segs)); T.push(c.getTangentAt(i / this.segs)); }
    const w = this.tira.pos.length / 3 / (this.segs + 1);
    for (let i = 0; i <= this.segs; i++) for (let j = 0; j < w; j++) { e.setXYZ(i * w + j, P[i].x, P[i].y, P[i].z); r.setXYZ(i * w + j, T[i].x, T[i].y, T[i].z); }
    e.needsUpdate = r.needsUpdate = true;
    const u = this.malha.material.uniforms, b = Math.min(l, 1500); u.raio.value = b * .034 + 8; u.grosso.value = b * .0115 + 3.5; u.comprimento.value = comp; u.voltas.value = Math.round(comp / (b * .062 + 14));
  }
  quadro(dt, t) {
    this.camera.position.y = this.topoTela;
    const alvo = Math.min(1, Math.max(0, (this.a * .82 - this.topoTela) / (this.altura - this.a * .1)));
    this.ponta = calmo ? 1 : chegar(this.ponta, alvo * 1.02, 5, dt);
    const u = this.malha.material.uniforms; u.ate.value = this.ponta; u.giro.value = calmo ? 0 : t * .5 - this.ponta * 12;
  }
}
