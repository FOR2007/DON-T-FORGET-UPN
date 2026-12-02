import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

// Modelos GLB del juego (poner los archivos en assets/models/)
export const RUTAS = {
  estudiante: './models/estudiante.glb',
  maniqui:    './models/maniqui.glb',
  ojos:       './models/ojos.glb',
  fantasma: './models/fantasma.glb',
};

const loader = new GLTFLoader();
const cargados = {};

export const hayModelo = nombre => !!cargados[nombre];

// Descarga un modelo (una sola vez). Rechaza la promesa si el archivo no está.
export function precargar(nombre) {
  return new Promise((resolver, rechazar) => {
    loader.load(RUTAS[nombre], gltf => { cargados[nombre] = gltf; resolver(); }, undefined, rechazar);
  });
}

// Devuelve una COPIA lista para colocar: escalada a la medida pedida (los GLB vienen en
// escalas muy distintas), con los pies en y = 0 y centrada en x/z.
//   altura  -> medida vertical en metros    |   ancho -> medida horizontal en metros
//   centrarY -> centra también en y (para objetos sueltos, como los ojos)
export function instanciar(nombre, { altura, ancho, centrarY = false } = {}) {
  const gltf = cargados[nombre];
  if (!gltf) return null;

  const copia = SkeletonUtils.clone(gltf.scene);          // clona también el esqueleto
  copia.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  const raiz = new THREE.Group();
  raiz.add(copia);
  raiz.updateMatrixWorld(true);

  let caja = new THREE.Box3().setFromObject(copia);
  const tam = caja.getSize(new THREE.Vector3());
  copia.scale.multiplyScalar(ancho ? ancho / tam.x : altura / tam.y);
  raiz.updateMatrixWorld(true);

  caja = new THREE.Box3().setFromObject(copia);
  copia.position.x -= (caja.min.x + caja.max.x) / 2;
  copia.position.z -= (caja.min.z + caja.max.z) / 2;
  copia.position.y -= centrarY ? (caja.min.y + caja.max.y) / 2 : caja.min.y;
  return { raiz, copia, animaciones: gltf.animations };
}