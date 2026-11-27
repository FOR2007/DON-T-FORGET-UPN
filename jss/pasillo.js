import * as THREE from 'three';
import { crearDetalles } from './detalles.js';
import { crearNicho, tramosPared } from './nicho_baños.js';
import { crearExtremo } from './extremos.js';

export const ANCHO = 6;       // m
export const ALTO = 3.2;        // m
export const LARGO = 40;      // m
const ALTO_PARED = 2.7;       // parte sólida; arriba van las ventanas
const TILE = ANCHO / 5;             // lado de cada loseta en m

// Piso: losetas beige con una franja marrón 
function texturaPiso() {
  const cols = 5, filas = 7, px = 64;
  const c = document.createElement('canvas');
  c.width = cols * px;
  c.height = filas * px;
  const g = c.getContext('2d');
  for (let f = 0; f < filas; f++) {
    for (let k = 0; k < cols; k++) {
      g.fillStyle = f === filas - 1 ? '#7b5547' : '#d2c5ab';
      g.fillRect(k * px, f * px, px, px);
      g.strokeStyle = '#9a8f7c';
      g.lineWidth = 2;
      g.strokeRect(k * px, f * px, px, px);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(1, LARGO / (filas * TILE));
  return t;
}

export function crearPasillo(scene) {
  const pasillo = new THREE.Group();
  pasillo.name = 'pasillo';

  const add = (geo, mat, pos, rot = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.rotation.set(...rot);
    pasillo.add(m);
    return m;
  };

  // Materiales
  const matBlanca  = new THREE.MeshStandardMaterial({ color: 0xe4e4e0 });
  const matGris    = new THREE.MeshStandardMaterial({ color: 0xa9aaa8 });
  const matTecho   = new THREE.MeshStandardMaterial({ color: 0xf5f5f5 });
  const matPiso    = new THREE.MeshStandardMaterial({ map: texturaPiso() });
  const matZocalo  = new THREE.MeshStandardMaterial({ color: 0xc9bfa8 });
  const matMarco   = new THREE.MeshStandardMaterial({ color: 0x3a3a3a });
  const matAmarillo = new THREE.MeshStandardMaterial({ color: 0xe3a82b });
  matAmarillo.name = 'exterior';
  const matVidrio  = new THREE.MeshStandardMaterial({
    color: 0xbfd6d6, transparent: true, opacity: 0.25
  });
  const matLampara = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const matDetector = new THREE.MeshStandardMaterial({ color: 0xefe8d2 });
  const matFondo   = new THREE.MeshBasicMaterial({ color: 0xffffff }); // luz fuerte del fondo

  // Piso y techo
  add(new THREE.PlaneGeometry(ANCHO, LARGO), matPiso,  [0, 0, 0],    [-Math.PI / 2, 0, 0]);
  add(new THREE.PlaneGeometry(ANCHO, LARGO), matTecho, [0, ALTO, 0], [ Math.PI / 2, 0, 0]);

  // Paredes laterales
  const altoBanda = ALTO - ALTO_PARED;
  const yBanda = ALTO_PARED + altoBanda / 2;

  for (const lado of [-1, 1]) {            // -1 = izquierda, 1 = derecha
    const rotY = -lado * Math.PI / 2;
    const x = lado * ANCHO / 2;

        // Pared sólida y zócalo, por tramos (la derecha lleva el hueco del nicho)
    for (const [za, zb] of tramosPared(lado, LARGO)) {
      const largoTramo = zb - za;
      const zMedio = (za + zb) / 2;

      add(new THREE.PlaneGeometry(largoTramo, ALTO_PARED), lado < 0 ? matBlanca : matGris,
          [x, ALTO_PARED / 2, zMedio], [0, rotY, 0]);

      add(new THREE.BoxGeometry(0.03, 0.12, largoTramo), matZocalo,
          [lado * (ANCHO / 2 - 0.015), 0.06, zMedio]);
    }

    // Ventanas altas: fondo amarillo + vidrio + marcos
    add(new THREE.PlaneGeometry(LARGO + 4, altoBanda + 1), matAmarillo, [lado * (ANCHO / 2 + 0.1), yBanda + 0.5, 0], [0, rotY, 0]);
        [lado * (ANCHO / 2 + 0.1), yBanda, 0], [0, rotY, 0];
    add(new THREE.PlaneGeometry(LARGO, altoBanda), matVidrio,
        [x, yBanda, 0], [0, rotY, 0]);
    add(new THREE.BoxGeometry(0.08, 0.06, LARGO), matMarco,
        [lado * (ANCHO / 2 - 0.04), ALTO_PARED, 0]);
    for (let z = -LARGO / 2; z <= LARGO / 2; z += 1.5) {
      add(new THREE.BoxGeometry(0.06, altoBanda, 0.06), matMarco,
          [lado * (ANCHO / 2 - 0.03), yBanda, z]);
    }
  }

  // Extremos: fondo muy luminoso (salida) e inicio normal
  //add(new THREE.PlaneGeometry(ANCHO, ALTO), matFondo,  [0, ALTO / 2, -LARGO / 2]);
  //add(new THREE.PlaneGeometry(ANCHO, ALTO), matBlanca, [0, ALTO / 2,  LARGO / 2], [0, Math.PI, 0]);

  // Luces redondas de techo y detectores de humo
  const SEP_FOCOS = 4;                                        // separación entre focos (m)
  const nFocos = Math.floor(LARGO / SEP_FOCOS);               // 10 focos
  const margen = (LARGO - (nFocos - 1) * SEP_FOCOS) / 2;      // sobra repartida a ambos lados
  for (let i = 0; i < nFocos; i++) {
    const z = -LARGO / 2 + margen + i * SEP_FOCOS;
    // disco visible del foco
    add(new THREE.CircleGeometry(0.22, 24), matLampara,
        [0, ALTO - 0.01, z], [Math.PI / 2, 0, 0]);
    // la luz sale justo debajo del disco: mismo x y mismo z
    const luz = new THREE.PointLight(0xfff2dd, 8, 12);
    luz.position.set(0, ALTO - 0.3, z);
    pasillo.add(luz);
  }
  for (let z = -LARGO / 2 + 5; z < LARGO / 2; z += 8) {
    add(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16), matDetector,
        [0.6, ALTO - 0.02, z]);
  }

  pasillo.add(new THREE.AmbientLight(0xffffff, 0.5));
  pasillo.userData.zonasCaminables = [
  { x0: -ANCHO/2 + 0.3, x1: ANCHO/2 - 0.3, z0: -LARGO/2 + 0.3, z1: LARGO/2 - 0.3 }
];
  crearDetalles(pasillo, { ANCHO, ALTO, LARGO });
  crearNicho(pasillo, { ANCHO, ALTO });
  crearExtremo(pasillo, { ANCHO, ALTO, LARGO }, { extremo: 'fondo' });
  crearExtremo(pasillo, { ANCHO, ALTO, LARGO }, { extremo: 'inicio', lateral: 'ascensor' });
  scene.add(pasillo);
  return pasillo;
}