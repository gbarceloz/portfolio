// Final: as letras de VAMO DALE! caem, batem e empilham. Dá para pegar e jogar.
import * as THREE from 'three';
import { nucleo, vetor, relogioFixo } from '../nucleo.js';
import { Pintura, ESTUDIO } from '../gl.js';
import { CORES, arquivo, calmo, cursor, entre, rgb } from '../util.js';
import { montarLetreiro } from '../letreiro.js';
const CORPO = [CORES.tinta, CORES.rosa, CORES.tinta, CORES.violeta, CORES.papel, CORES.tinta, CORES.rosa, CORES.tinta, CORES.violeta];
export class Letras {
  constructor(el) { this.el = el; this.cena = new THREE.Scene(); this.fundo = new THREE.Color(CORES.erva); this.camera = new THREE.PerspectiveCamera(30, 1, .1, 60); this.camera.position.z = 18.66; this.malhas = []; this.caiu = false; this.passo = relogioFixo((dt) => nucleo().letras_passo(dt, 0, -17), true); }
  async carregar() {
    const b = await fetch(arquivo('/modelos/letras.bin')).then((r) => r.arrayBuffer()), n = new DataView(b).getUint32(0, true); this.indice = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
    this.indice.forEach((d, i) => {
      let o = 4 + n + d.de; const v = new THREE.InterleavedBuffer(new Float32Array(b.slice(o, o + d.v * 24)), 6); o += d.v * 24; d.bolas = new Float32Array(b.slice(o, o + d.b * 12)); o += d.b * 12;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.InterleavedBufferAttribute(v, 3, 0)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(v, 3, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.slice(o, o + d.t * 2)), 1));
      const m = new THREE.Mesh(g, new Pintura({
        uniforms: { cor: { value: rgb(CORPO[i]) }, bate: { value: 0 } },
        vertexShader: 'varying vec3 n,v; varying float y; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; v=-m.xyz; y=(modelMatrix*vec4(position,1.)).y; gl_Position=projectionMatrix*m; }',
        fragmentShader: `${ESTUDIO} uniform vec3 cor; uniform float bate; varying vec3 n,v; varying float y; void main(){ gl_FragColor=vec4(brilhante(cor,normalize(n),normalize(v),1.)*(.9+.1*smoothstep(-5.,-3.,y))+bate*.12,1.); }`,
      })); m.visible = false; this.cena.add(m); this.malhas.push(m);
    });
    this.pronto = true; this.redimensionar(this.l, this.a);
  }
  redimensionar(l, a) { if (!l) return; this.l = l; this.a = a; const c = this.camera; c.aspect = l / a; c.updateProjectionMatrix(); this.meia = 5 * c.aspect; this.chao = -5 + ((this.sobraEmbaixo?.() || 0) - ((this.A || a) - a)) / a * 10 + .12; nucleo().letras_caixa(-this.meia, this.meia, this.chao, 5); const medida = `${l} ${a} ${this.chao.toFixed(2)}`; if (this.caiu && medida !== this.medida) this.soltar(); this.medida = medida; } // só derruba de novo se o espaço mudou
  soltar() {
    if (!this.pronto) return; const e = nucleo(), { s, letras } = montarLetreiro(this.indice, this.meia, this.chao, calmo); e.letras_limpar(); let usado = 0;
    for (const q of letras) {
      const d = this.indice[q.i], m = this.malhas[q.i]; vetor(e.letras_bolas() + usado * 12, d.b * 3).set(d.bolas.map((x) => x * s)); usado += d.b;
      e.letras_nova(d.b, q.x, q.y, q.a, d.massa * s * s, d.inercia * s ** 4, q.piso); m.scale.setScalar(s); m.visible = true;
    }
    this.caiu = true; this.acordar();
  }
  repouso() { return this.caiu && this.dormindo; }
  acordar() { this.quieto = 0; this.conta = 0; this.antes = null; }
  // paradas de verdade por mais de um segundo (o tremor do empilhamento, menor que um ponto da tela, não conta): não há física para calcular nem nada novo para desenhar
  get dormindo() { return this.quieto >= 2; }
  conferir(s) {
    if (this.pegou || ++this.conta % 40) return; const a = this.antes; this.quieto = a && a.every((v, k) => k % 4 === 3 || Math.abs(v - s[k]) < .015) ? this.quieto + 1 : 0; this.antes = s.slice();
  }
  ponto() { return [cursor.x * this.meia, 5 * (1 - (cursor.py - this.topoFixo()) / this.a * 2)]; }
  topoFixo() { return this.desloca || 0; }
  pegar() { if (!this.caiu || !this.visivel) return false; this.acordar(); const [x, y] = this.ponto(); const q = nucleo().letras_pegar(x, y); if (q < 0) nucleo().letras_empurrao(x, y, 5); this.pegou = q >= 0; return this.pegou; }
  soltarMao() { nucleo().letras_soltar(); this.acordar(); this.pegou = false; }
  quadro(dt) {
    if (!this.pronto) return;
    if (!this.caiu && this.topoTela < this.a * .35) this.soltar();
    // a cena anda junto com a página até encostar no topo
    this.desloca = Math.max(0, this.topoTela) + Math.min(0, this.baseTela - (this.A || this.a)); this.camera.position.y = this.desloca / this.a * 10;
    if (!this.caiu) return;
    if (this.pegou) { nucleo().letras_arrastar(...this.ponto()); this.acordar(); } if (this.dormindo) return;
    this.passo(dt); const s = vetor(nucleo().letras_estado(), this.malhas.length * 4);
    this.malhas.forEach((m, i) => { m.position.set(s[i * 4], s[i * 4 + 1], (i % 3) * .06); m.rotation.z = s[i * 4 + 2]; const b = s[i * 4 + 3]; m.material.uniforms.bate.value = b; }); this.conferir(s);
  }
}
