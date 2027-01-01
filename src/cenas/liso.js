// Capítulo sem objeto 3D: só a cor de fundo, que pode mudar com a rolagem.
import * as THREE from 'three';
export class Liso {
  constructor(el, cor) { this.el = el; this.cena = new THREE.Scene(); this.camera = new THREE.Camera(); this.fundo = new THREE.Color(cor); this.liso = true; }
  quadro() {}
}
