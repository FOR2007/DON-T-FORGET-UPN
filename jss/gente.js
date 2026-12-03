import * as THREE from 'three';
import { precargar, instanciar, hayModelo,RUTAS } from './recursos.js';


const CARRIL_X = 1.5;      
const Z_INICIO = -16;      
const Z_FIN = 17;          
const Z_TOPE = Z_FIN + 1.5;  
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3();       
const VELOCIDAD = 1.0;     
const ALTURA = 1.62;       


function sinTransparencia(mat) {
  if (!mat.transparent) return;
  mat.transparent = false;
  mat.alphaTest = 0.5;
  mat.depthWrite = true;
  mat.needsUpdate = true;
}

export class Gente {
  constructor(pasillo) {
    this.pasillo = pasillo;
    this.principal = null;      
    this.listo = false;
    this.congelada = false; 
  }

  async cargar() {
    const nombres = Object.keys(RUTAS);
    const res = await Promise.allSettled(nombres.map(n => precargar(n)));
    const faltan = nombres.filter((n, i) => res[i].status === 'rejected');
    if (faltan.length) {
      console.warn('[gente] No se pudieron cargar: ' + faltan.map(n => RUTAS[n]).join(', ') +
        '. Revisa que existan con ese nombre exacto y que abriste el juego con Live Server (index.html).');
    } else {
      console.info('[gente] Modelos cargados correctamente.');
    }
    this.listo = true;
    this.reiniciar();
  }

  tiene(nombre) { return hayModelo(nombre); }

  crearEstudiante() {
    const m = instanciar('estudiante', { altura: ALTURA });
    if (!m) return null;
    const mallas = [];
    m.copia.traverse(o => {
      if (!o.isMesh) return;
      mallas.push(o);
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(sinTransparencia);
    });
    
    mallas.sort((a, b) => a.geometry.attributes.position.count - b.geometry.attributes.position.count);
    const mixer = new THREE.AnimationMixer(m.copia);
    if (m.animaciones.length) mixer.clipAction(m.animaciones[0]).play();

    let pieI = null, pieD = null;
    m.copia.traverse(o => {
      if (/_L_Foot(_\d+)?$/i.test(o.name)) pieI = o;
      if (/_R_Foot(_\d+)?$/i.test(o.name)) pieD = o;
    });
    return { raiz: m.raiz, mixer, cara: mallas[0], clip: m.animaciones[0] || null,
             pies: [pieI, pieD], umbralPies: Infinity, quieta: false };
  }

  crearManiqui() {
    const m = instanciar('maniqui', { altura: 1.75 });
    return m && m.raiz;
  }

  crearFantasma() {
    const m = instanciar('fantasma', { altura: 1.75 });
    return m && m.raiz;
  }

  crearOjos() {
    const m = instanciar('ojos', { ancho: 0.22, centrarY: true });
    if (!m) return null;
    m.copia.traverse(o => {                                
      if (!o.isMesh) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(mat => {
        if (mat.emissive) { mat.emissive.set(0xff3020); mat.emissiveIntensity = 0.6; }
      });
    });
    return m.raiz;
  }


  reiniciar() {
    if (!this.listo) return;
    if (!this.principal) {
      this.principal = this.crearEstudiante();
      if (!this.principal) return;
      this.pasillo.add(this.principal.raiz);
      this._calibrar(this.principal);
    }
    const r = this.principal.raiz;
    r.position.set(CARRIL_X, 0, Z_INICIO);
    r.scale.setScalar(1);
    r.visible = true;
    this.congelada = false;
    this.principal.quieta = false;                      
  }

  ocultarPrincipal() {
    this.congelada = true;
    if (this.principal) this.principal.raiz.visible = false;
  }

  _calibrar(est) {
    const [a, b] = est.pies;
    if (!a || !b || !est.clip) return;                
    let min = Infinity, max = -Infinity;
    const N = 120;
    for (let i = 0; i < N; i++) {
      est.mixer.setTime(est.clip.duration * i / N);
      est.raiz.updateMatrixWorld(true);
      a.getWorldPosition(V1); b.getWorldPosition(V2);
      const d = V1.distanceTo(V2);
      if (d < min) min = d;
      if (d > max) max = d;
    }
    est.mixer.setTime(0);
    est.umbralPies = min + 0.1 * (max - min);           
  }


  _enPoseDeReposo(est) {
    const [a, b] = est.pies;
    if (!a || !b) return true;
    est.raiz.updateMatrixWorld(true);
    a.getWorldPosition(V1); b.getWorldPosition(V2);
    return V1.distanceTo(V2) / est.raiz.scale.x <= est.umbralPies;   
  }

  actualizar(dt) {
    const p = this.principal;
    if (!p || this.congelada) return;                         
    p.mixer.update(dt);
    p.raiz.position.z += VELOCIDAD * dt;
    
    if (p.raiz.position.z >= Z_FIN && (p.raiz.position.z >= Z_TOPE || this._enPoseDeReposo(p))) {
      p.quieta = true;
    }
  }
}