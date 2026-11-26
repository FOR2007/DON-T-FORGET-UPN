import * as THREE from 'three';
import { crearPasillo, ANCHO, ALTO, LARGO } from './pasillo.js';
import { crearIluminacion } from './iluminacion.js';
import { crearSombrasBase } from './sombras.js';

// Donde aparece el jugador al empezar cada ronda: cerca del inicio, mirando al fondo (-z).
export const SPAWN = { x: 0, z: LARGO / 2 - 1.5 };

// Arma el mundo y devuelve el "contexto" que usan el jugador, el gameManager y las anomalías.
export function crearEscena() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 100);
  camera.position.set(SPAWN.x, 1.6, SPAWN.z);

  const pasillo = crearPasillo(scene);
  crearSombrasBase(pasillo);
  const luces = crearIluminacion(scene, pasillo);
  luces.aplicar('dia');

  // Índice de los objetos etiquetados con userData.tipo ('banco', 'cartel', 'puerta', 'tacho'...)
  // para que las anomalías los encuentren sin recorrer toda la escena.
  const porTipo = {};
  pasillo.traverse(o => {
    const tipo = o.userData && o.userData.tipo;
    if (tipo) (porTipo[tipo] ||= []).push(o);
  });
  const buscar = tipo => porTipo[tipo] || [];

  return { THREE, scene, camera, pasillo, luces, buscar, spawn: SPAWN, dims: { ANCHO, ALTO, LARGO } };
}
