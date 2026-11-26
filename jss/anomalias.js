import * as THREE from 'three';
import { material, FOTOS } from './detalles.js';

// =====================================================================
//  SISTEMA DE ANOMALÍAS
//
//  Cada anomalía es un objeto:
//    id       texto único
//    nombre   para el modo debug
//    activar(ctx)  -> aplica el cambio y devuelve { desactivar(), actualizar?(dt, t) }
//                     o devuelve null si no pudo aplicarse (la ronda queda normal)
//
//  ctx trae: scene, camera, pasillo, luces, jugador, buscar(tipo), dims { ANCHO, ALTO, LARGO }
//  Regla de oro: desactivar() debe dejar el pasillo EXACTAMENTE como estaba.
//
//  Para añadir una: crea el objeto y ponlo en la lista ANOMALIAS del final.
// =====================================================================

const elegir = arr => arr[Math.floor(Math.random() * arr.length)];
const entre = (a, b) => a + Math.random() * (b - a);

// Quita un objeto de la escena y libera su memoria
function liberar(obj) {
  obj.removeFromParent();
  obj.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) { if (m.map) m.map.dispose(); m.dispose(); }
  });
}

// ---------------------------------------------------------------------
// 1. Desaparece una banca (y su colisión, para no dejar una pared invisible)
// ---------------------------------------------------------------------
const bancaDesaparece = {
  id: 'banca_desaparece',
  nombre: 'Desaparece una banca',
  activar({ buscar }) {
    const banca = elegir(buscar('banco'));
    if (!banca) return null;
    const ponerColision = activa => { if (banca.userData.caja) banca.userData.caja.activo = activa; };
    banca.visible = false;
    ponerColision(false);
    return { desactivar() { banca.visible = true; ponerColision(true); } };
  },
};

// ---------------------------------------------------------------------
// 2. Aparece una puerta adicional en la pared (sin cartel, como "olvidada")
// ---------------------------------------------------------------------
const SITIOS_PUERTA = [            // huecos libres de pared (ver detalles.js)
  { lado: -1, z: 6.5 },
  { lado:  1, z: -10 },
  { lado:  1, z: 12 },
];

const puertaExtra = {
  id: 'puerta_extra',
  nombre: 'Aparece una puerta adicional',
  activar({ pasillo, dims }) {
    const sitio = elegir(SITIOS_PUERTA);
    const alto = 2.1, ancho = 1, dentro = -sitio.lado;
    const g = new THREE.Group();
    g.position.set(sitio.lado * dims.ANCHO / 2, 0, sitio.z);

    const marco = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, alto + 0.08, ancho + 0.1),
      new THREE.MeshStandardMaterial({ color: 0x5a3a1e }));
    marco.position.set(dentro * 0.04, (alto + 0.08) / 2, 0);

    const hoja = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, alto, ancho),
      material(0xa8662f, FOTOS.puertaAula));
    hoja.position.set(dentro * 0.07, alto / 2, 0);

    const manija = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.4, 0.035),
      new THREE.MeshStandardMaterial({ color: 0x8b9096, metalness: 0.6, roughness: 0.4 }));
    manija.position.set(dentro * 0.12, 1.0, ancho * 0.38);

    g.add(marco, hoja, manija);
    pasillo.add(g);
    return { desactivar() { liberar(g); } };
  },
};

// ---------------------------------------------------------------------
// 3. Los carteles de un aula se intercambian de lugar (el del aula y el de aforo)
// ---------------------------------------------------------------------
const cartelesIntercambiados = {
  id: 'carteles_intercambiados',
  nombre: 'Dos carteles cambian de posición',
  activar({ buscar }) {
    // Los carteles de un mismo aula comparten pared y z: se agrupan por eso
    const grupos = {};
    for (const c of buscar('cartel')) {
      const clave = Math.sign(c.position.x) + '|' + c.position.z.toFixed(2);
      (grupos[clave] ||= []).push(c);
    }
    const pares = Object.values(grupos)
      .filter(g => g.length === 2 && Math.abs(g[0].position.y - g[1].position.y) > 0.1);
    const par = elegir(pares);
    if (!par) return null;

    const [a, b] = par;
    const cambiar = () => { const y = a.position.y; a.position.y = b.position.y; b.position.y = y; };
    cambiar();
    return { desactivar: cambiar };
  },
};

// ---------------------------------------------------------------------
// 4. Una sombra humana en el suelo, sin nadie que la proyecte (silueta hecha con código)
// ---------------------------------------------------------------------
function texturaSilueta() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.shadowColor = '#000';
  g.shadowBlur = 10;                                   // bordes suaves, como una sombra real
  g.beginPath(); g.arc(64, 40, 20, 0, Math.PI * 2); g.fill();          // cabeza
  g.beginPath();                                                        // cuello y torso
  g.moveTo(54, 58); g.lineTo(74, 58); g.lineTo(96, 72); g.lineTo(96, 150);
  g.lineTo(32, 150); g.lineTo(32, 72); g.closePath(); g.fill();
  g.fillRect(16, 76, 14, 110); g.fillRect(98, 76, 14, 110);            // brazos
  g.fillRect(36, 150, 25, 150); g.fillRect(67, 150, 25, 150);          // piernas
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const sombraHumana = {
  id: 'sombra_humana',
  nombre: 'Sombra humana en el suelo',
  activar({ pasillo }) {
    const mat = new THREE.MeshBasicMaterial({
      map: texturaSilueta(), transparent: true, opacity: 0.7, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
    const sombra = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 2.0), mat);
    // Tumbada en el piso, con la cabeza hacia el fondo y un giro leve al azar
    sombra.rotation.set(-Math.PI / 2, 0, entre(-0.3, 0.3));
    sombra.position.set(entre(-1.8, 1.8), 0.013, entre(-14, 10));
    pasillo.add(sombra);
    return { desactivar() { liberar(sombra); } };
  },
};

// Lista que lee el gameManager. Para sumar una anomalía nueva, agrégala aquí.
export const ANOMALIAS = [
  bancaDesaparece,
  puertaExtra,
  cartelesIntercambiados,
  sombraHumana,
];
