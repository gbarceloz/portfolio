// Trechos de GLSL usados por mais de uma cena.
import * as THREE from 'three';
import { CORES, arquivo, leve, rgb } from './util.js';
THREE.ColorManagement.enabled = false;
// Cada placa de vídeo faz o que quer com smoothstep de limites invertidos e com potência de número negativo: a GLSL deixa indefinido.
// Este material troca os dois por versões que dão o mesmo resultado em qualquer aparelho.
const SEGURO = `float ss(float a, float b, float x){ float t=clamp((x-a)/(b-a),0.,1.); return t*t*(3.-2.*t); }
float pot(float b, float e){ return pow(max(b,1e-5),e); }
`;
const firmar = (s) => SEGURO + s.replace(/\bsmoothstep\(/g, 'ss(').replace(/\bpow\(/g, 'pot(');
export class Pintura extends THREE.ShaderMaterial { constructor(p) { super({ ...p, vertexShader: firmar(p.vertexShader), fragmentShader: firmar(p.fragmentShader) }); } }
export const v3 = (h) => new THREE.Vector3(...rgb(h));
const g = (h) => `vec3(${rgb(h).map((x) => x.toFixed(4)).join(',')})`;

// estúdio de fotos descrito por contas: painéis de luz brancos, um rosa e um verde
export const ESTUDIO = `
vec3 estudio(vec3 r){
  float cima = smoothstep(.45,.72,r.y)*smoothstep(.85,.45,abs(r.x-.12));
  float a = smoothstep(.13,.07,abs(r.x-.60))*smoothstep(.85,.45,abs(r.y))*smoothstep(-.1,.2,r.z);
  float b = smoothstep(.10,.05,abs(r.x+.68))*smoothstep(.9,.5,abs(r.y-.1))*smoothstep(-.1,.2,r.z);
  float c = smoothstep(-.35,-.85,r.y);
  return vec3(.035)+vec3(1.)*(cima*.95+a*.85)+${g(CORES.erva)}*b*.75+${g(CORES.rosa)}*c*.42;
}
vec3 brilhante(vec3 cor, vec3 n, vec3 v, float oclusao){
  vec3 r = reflect(-v,n);
  float f = pow(1.-max(dot(n,v),0.),4.);
  float luz = .42+.58*max(dot(n,normalize(vec3(-.35,.8,.6))),0.);
  return cor*luz*mix(.45,1.,oclusao)+estudio(r)*(.34+.66*f)*mix(.35,1.,oclusao);
}`;

// mola: recebe o eixo e enrola. O comprimento do arame é constante, então esticar afina o cacho.
export const MOLA = `
#define TAU 6.28318531
void enrolar(vec3 P, vec3 T, float ang, float fi, float raio, float subida, float grosso, out vec3 pos, out vec3 nor){
  vec3 N = normalize(cross(T, abs(T.z)>.95?vec3(0.,1.,0.):vec3(0.,0.,1.)));
  vec3 B = cross(T,N);
  float s=sin(ang), c=cos(ang);
  vec3 e = N*c+B*s;
  vec3 tt = normalize(T*subida+(-N*s+B*c)*raio*TAU+T*1e-4);
  vec3 b2 = normalize(cross(tt,e));
  nor = e*cos(fi)+b2*sin(fi);
  pos = P+e*raio+nor*grosso;
}`;

// tira (s, fi) usada pelas molas: s em x, ângulo em y
export function tiraDeTubo(ao_longo, em_volta) {
  const pos = [], idx = [];
  for (let i = 0; i <= ao_longo; i++) for (let j = 0; j <= em_volta; j++) pos.push(i / ao_longo, (j / em_volta) * Math.PI * 2, 0);
  const w = em_volta + 1;
  for (let i = 0; i < ao_longo; i++) for (let j = 0; j < em_volta; j++) { const a = i * w + j; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  return { pos: new Float32Array(pos), idx };
}

const fila = new THREE.TextureLoader();
export const textura = (url) => new Promise((ok) => fila.load(arquivo(url), (t) => { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = leve ? 4 : 8; ok(t); }, undefined, () => ok(new THREE.Texture())));
