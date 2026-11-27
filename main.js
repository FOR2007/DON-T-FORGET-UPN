import * as THREE from 'three';
import { crearEscena } from './jss/scene.js';
import { crearRenderer } from './jss/renderer.js';
import { Jugador } from './jss/player.js';
import { GameManager } from './jss/gameManager.js';
import { Gente } from './jss/gente.js';

const ctx = crearEscena();
const renderer = crearRenderer(ctx.camera, document.getElementById('juego'));
const jugador = new Jugador(ctx.camera, document.body, ctx.pasillo);
ctx.gente = new Gente(ctx.pasillo);
ctx.gente.cargar(); 
const juego = new GameManager({ ctx, jugador });

// Enganche para la pantalla de inicio: su botón solo tiene que llamar a juego.iniciar()
window.juego = juego;
document.getElementById('btn-jugar').addEventListener('click', () => juego.iniciar());
document.getElementById('btn-reiniciar').addEventListener('click', () => juego.iniciar());
document.getElementById('pantalla-pausa').addEventListener('click', () => juego.continuar());

if (juego.debug) {
  addEventListener('keydown', e => {
    if (e.code === 'KeyN' && juego.estado === 'jugando') juego.ciclarDebug();
  });
}

const reloj = new THREE.Clock();
function animar() {
  requestAnimationFrame(animar);
  const dt = Math.min(reloj.getDelta(), 0.05);
  if (juego.estado === 'jugando') { jugador.update(dt); ctx.gente.actualizar(dt); }
  juego.actualizar(dt, performance.now() / 1000);
  ctx.luces.actualizar(performance.now() / 1000);
  renderer.render(ctx.scene, ctx.camera);
}
animar();
