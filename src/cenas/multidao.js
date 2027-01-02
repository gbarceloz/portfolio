// Trajetória: 35 mil pontos, um para cada inscrição. Sobram 200, depois um.
import * as THREE from 'three';
import { Pintura } from '../gl.js';
import { nucleo, vetor, relogioFixo } from '../nucleo.js';
import { CORES, calmo, chegar, leve, cursor, entre, mistura, rgb, suave } from '../util.js';
const N = 35000;
export class Multidao {
  constructor(el) {
    this.el = el; this.cena = new THREE.Scene(); this.fundo = new THREE.Color(CORES.violeta); this.de = new THREE.Color(CORES.violeta); this.ate = new THREE.Color(CORES.rosa);
    this.camera = new THREE.PerspectiveCamera(38, 1, .1, 200); const e = nucleo();
    this.formar200(vetor(e.multidao_fim(), 600)); e.multidao_iniciar(N);
    // sem cursor para empurrar ninguém, o balanço de cada um é uma conta fechada: vai para a placa de vídeo e o C++ cuida só dos 200
    if (leve) { const p = vetor(e.multidao_pontos(), N * 4); for (let i = 200; i < N; i++) p[i * 4 + 1] = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1; e.multidao_ativos(200); }
    const g = new THREE.BufferGeometry(); this.attr = new THREE.BufferAttribute(vetor(e.multidao_pontos(), N * 4), 4); this.attr.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('ponto', this.attr); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('id', new THREE.BufferAttribute(Float32Array.from({ length: N }, (_, i) => i), 1));
    g.setIndex([...Array(N - 200).keys()].map((i) => i + 200).concat([...Array(199).keys()].map((i) => i + 1), 0)); this.g = g; this.todos = true; this.sumidos = 0; this.subiu = false; this.surge = 0; // os 200 no fim e o ponto do Gabriel por último, na frente de todos
    this.u = { px: { value: 1 }, separa: { value: 0 }, um: { value: 0 }, enche: { value: 0 }, erva: { value: rgb(CORES.erva) }, rosa: { value: rgb(CORES.rosa) }, fundo: { value: this.fundo }, t: { value: 0 }, afunda: { value: 0 }, surge: { value: 0 } };
    const m = new THREE.Points(g, new Pintura({
      uniforms: this.u, transparent: true, depthWrite: false, defines: { NA_PLACA: +leve },
      vertexShader: `uniform float t, afunda, surge; attribute vec4 ponto; attribute float id; uniform float px, separa, um, enche; uniform vec3 erva, rosa; varying vec3 c; varying float a;
        void main(){ vec4 g=ponto;
          #if NA_PLACA
          if(id>199.5){ float r=ponto.y, s=smoothstep(0.,.35,afunda*1.35-1.+length(ponto.xz)/34.);
            g.y=sin(ponto.x*.35+t*1.6)*sin(ponto.z*.3-t*1.1)*.33+max(0.,sin(t*(4.+r*3.)+r*40.))*.13-s*(3.+r*9.)-3.*(1.-surge); g.w=(.55+r*.45)*(1.-s); }
          #endif
          vec4 m=modelViewMatrix*vec4(g.xyz,1.); float e=step(id,199.5), eu=step(id,.5);
          float k=mix(.10,mix(.15,.36,separa),e); k=mix(k,mix(k,1.25,um),eu); k+=eu*enche*enche*90.;
          c=mix(vec3(.84,.80,1.),erva,e*separa); c=mix(c,rosa,eu*separa); a=g.w*smoothstep(95.,30.,-m.z)*mix(1.,mix(.8,1.,e),separa);
          gl_Position=projectionMatrix*m; gl_PointSize=max(1.,k*px/-m.z); if(eu>.5) gl_Position.z=-gl_Position.w*.99; }`,
      fragmentShader: `varying vec3 c; varying float a; void main(){ float r=length(gl_PointCoord-.5); float s=fwidth(r)*1.2; float k=smoothstep(.5,.5-max(s,.02),r)*a; if(k<.02) discard; gl_FragColor=vec4(c,k); }`,
    })); m.frustumCulled = false; this.cena.add(m);
    this.passo = relogioFixo((dt) => e.multidao_passo(dt, this.sep, this.roda, this.um, this.mx, this.mz, cursor.ativo ? 1 : 0)); this.mx = this.mz = 99; this.um = this.roda = this.sep = 0;
    this.raio = new THREE.Raycaster(); this.chao = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); this.v = new THREE.Vector3();
  }
  // os 200 escolhidos desenham o número 200
  formar200(fim) {
    const c = document.createElement('canvas'); c.width = 300; c.height = 120; const k = c.getContext('2d', { willReadFrequently: true }); k.font = '900 128px "Mona Sans Variable", sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('200', 150, 66);
    const d = k.getImageData(0, 0, 300, 120).data, ps = []; let passo = 9.5;
    const pega = () => { ps.length = 0; let l = 0; for (let y = 2; y < 120; y += passo * .87, l++) for (let x = (l % 2) * passo * .5; x < 300; x += passo) if (d[(Math.round(y) * 300 + Math.round(x)) * 4 + 3] > 120) ps.push([x, y]); };
    pega(); while (ps.length < 200 && passo > 3) { passo -= .05; pega(); }
    const esc = .062, q = ps.length / 200; for (let i = 0; i < 200; i++) { const [x, y] = ps[Math.floor(i * q)] || [150, 60]; fim.set([(x - 150) * esc, (62 - y) * esc + 5.6, 0], i * 3); }
  }
  redimensionar(l, a) { this.l = l; this.a = a; const c = this.camera; c.aspect = l / a; c.fov = l / a < .9 ? 60 : 38; c.updateProjectionMatrix(); }
  quadro(dt, t) {
    const p = this.p, c = this.camera; this.sep = suave(p, .2, .42); this.roda = suave(p, .32, .56); this.um = suave(p, .66, .82);
    const k = suave(p, .18, .55), j = suave(p, .64, .84), em_pe = this.l / this.a < .9;
    c.position.set(mistura(Math.sin(t * .05) * 3, 0, k) + cursor.sx * .8, mistura(11.5, 6.2, k) + cursor.sy * .5, mistura(33, em_pe ? entre(15.7 / (this.l / this.a), 20, 37) : 25, k) - j * 4);
    c.lookAt(0, mistura(1.5, 5.4, k), 0);
    if (cursor.mexeu) { this.raio.setFromCamera(new THREE.Vector2(cursor.x, cursor.y), c); if (this.raio.ray.intersectPlane(this.chao, this.v)) { this.mx = this.v.x; this.mz = this.v.z; } else this.mx = 999; }
    // quando os outros já afundaram, só os 200 continuam sendo calculados e desenhados
    this.sumidos = this.sep >= 1 ? this.sumidos + dt : 0; const todos = this.sumidos < 1.6;
    if (todos !== this.todos) { this.todos = todos; if (!leve) nucleo().multidao_ativos(todos ? N : 200); this.g.setDrawRange(todos ? 0 : N - 200, todos ? N : 200); }
    this.passo(dt); this.attr.clearUpdateRanges(); if (!todos || (leve && this.subiu)) this.attr.addUpdateRange(0, 800); this.subiu = true; this.attr.needsUpdate = true;
    const u = this.u; u.t.value = t % 3600; u.afunda.value = chegar(u.afunda.value, this.sep, 5, dt); u.surge.value = chegar(u.surge.value, 1, 3, dt); u.px.value = this.a * (this.nitidez?.() || 1) * 1.45; u.separa.value = this.sep; u.um.value = this.um; u.enche.value = suave(p, .9, 1);
    this.fundo.copy(this.de).lerp(this.ate, suave(p, .975, .99));
  }
}
