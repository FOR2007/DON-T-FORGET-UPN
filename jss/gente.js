import * as THREE from 'three';
import { precargar, instanciar, hayModelo,RUTAS } from './recursos.js';

// =====================================================================
//  GENTE: la estudiante que camina por el pasillo en TODAS las rondas
//  (la "persona normal"), más fábricas de los otros modelos.
//  Las anomalías la modifican (más pequeña, sin rostro, repetida...).
// =====================================================================

const CARRIL_X = 1.5;      // por dónde camina (m desde el centro del pasillo)
const Z_INICIO = -16;      // empieza lejos, al fondo
const Z_FIN = 17;          // al llegar aquí vuelve a aparecer al fondo
const VELOCIDAD = 1.0;     // m/s
const ALTURA = 1.62;       // m

// El GLB trae los materiales con transparencia, y eso hace que el pelo y la ropa se
// dibujen mal al cruzarse. Se cambia por recorte limpio.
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
    this.principal = null;      // la estudiante de siempre
    this.listo = false;
  }

  // Carga los modelos en segundo plano. Si alguno falta, el juego sigue sin él.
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

  // Una estudiante nueva con su propia animación: { raiz, mixer, cara }
  crearEstudiante() {
    const m = instanciar('estudiante', { altura: ALTURA });
    if (!m) return null;
    const mallas = [];
    m.copia.traverse(o => {
      if (!o.isMesh) return;
      mallas.push(o);
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(sinTransparencia);
    });
    // La malla con menos vértices es la cara (la otra trae cuerpo, ropa y pelo)
    mallas.sort((a, b) => a.geometry.attributes.position.count - b.geometry.attributes.position.count);
    const mixer = new THREE.AnimationMixer(m.copia);
    if (m.animaciones.length) mixer.clipAction(m.animaciones[0]).play();
    return { raiz: m.raiz, mixer, cara: mallas[0] };
  }

  crearManiqui() {
    const m = instanciar('maniqui', { altura: 1.75 });
    return m && m.raiz;
  }

  crearOjos() {
    const m = instanciar('ojos', { ancho: 0.22, centrarY: true });
    if (!m) return null;
    m.copia.traverse(o => {                                // un brillo rojizo para que se vean en la oscuridad
      if (!o.isMesh) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(mat => {
        if (mat.emissive) { mat.emissive.set(0xff3020); mat.emissiveIntensity = 0.6; }
      });
    });
    return m.raiz;
  }

  // Al empezar cada ronda: la estudiante vuelve al fondo, como nueva
  reiniciar() {
    if (!this.listo) return;
    if (!this.principal) {
      this.principal = this.crearEstudiante();
      if (!this.principal) return;
      this.pasillo.add(this.principal.raiz);
    }
    const r = this.principal.raiz;
    r.position.set(CARRIL_X, 0, Z_INICIO);
    r.scale.setScalar(1);
  }

  // Cada fotograma (solo mientras se juega): anima y avanza
  actualizar(dt) {
    const p = this.principal;
    if (!p) return;
    p.mixer.update(dt);
    p.raiz.position.z += VELOCIDAD * dt;
    if (p.raiz.position.z > Z_FIN) p.raiz.position.z = Z_INICIO;
  }
}