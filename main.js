import * as THREE from 'three';
import { crearEscena } from './jss/scene.js';
import { crearRenderer } from './jss/renderer.js';
import { Jugador } from './jss/player.js';
import { GameManager } from './jss/gameManager.js';
import { Gente } from './jss/gente.js';
import { ui } from './jss/ui.js';
import { audio } from './jss/audio.js';

const ctx = crearEscena();
const renderer = crearRenderer(ctx.camera, document.getElementById('juego'));
const jugador = new Jugador(ctx.camera, document.body, ctx.pasillo);
ctx.gente = new Gente(ctx.pasillo);
ctx.gente.cargar(); 
const juego = new GameManager({ ctx, jugador });

// Escena de introducción (edita los textos aquí). estilo: 'mensaje' = texto amarillo en cursiva (el celular)
const INTRO = [
  { texto: 'Último día en la universidad, ya se acaba el ciclo. Aunque tu amigo de grupo ha desaparecido hace unas semanas, supongo que se ha retirado, te dices a ti mismo.' },
  { texto: '¿Huh? ¿Una notificación?', alMostrar: () => audio.efecto('notificacion') },
  { texto: '¡Amigo! Ven a la universidad en la noche, no te preocupes, conseguí a alguien que hace nuestro proyecto, ¡no repetiremos este curso!', estilo: 'mensaje' },
  { texto: 'Bueno, supongo que iré, no quiero ir a verano. ¿Qué puede salir mal?' },
];

let enIntro = false;
async function comenzar() {
  if (enIntro) return;
  enIntro = true;
  document.activeElement?.blur();
  audio.activar();                                // el clic permite que el navegador deje sonar
  audio.bucle('ambiente', true, 3);                  // evita que Espacio/Enter vuelva a pulsar el botón
  if (!juego.debug) await ui.intro(INTRO);        // con ?debug en la URL se salta la intro
  enIntro = false;
  juego.iniciar();                                // el último clic de la intro permite capturar el mouse
}
juego.comenzar = comenzar;

// Enganche para la pantalla de inicio: su botón solo tiene que llamar a juego.iniciar()
window.juego = juego;
document.getElementById('btn-jugar').addEventListener('click', comenzar);
document.getElementById('btn-reiniciar').addEventListener('click', () => juego.iniciar());
document.getElementById('pantalla-pausa').addEventListener('click', () => juego.continuar());

if (juego.debug) {
  addEventListener('keydown', e => {
    if (e.code === 'KeyN' && juego.estado === 'jugando') juego.ciclarDebug();
    if (e.code === 'KeyF' && juego.estado === 'jugando') juego.saltarAlFinal();
  });
}

const reloj = new THREE.Clock();
function animar() {
  requestAnimationFrame(animar);
  const dt = Math.min(reloj.getDelta(), 0.05);
  if (juego.estado === 'jugando') { jugador.update(dt); ctx.gente.actualizar(dt); }
  juego.actualizar(dt, performance.now() / 1000);
  const parpadeando = ctx.luces.actualizar(performance.now() / 1000);
  audio.pasos(juego.estado === 'jugando' && jugador.caminando);        // pasos solo al caminar
  audio.bucle('parpadeo', !!parpadeando && juego.estado === 'jugando', 0.05);
  renderer.render(ctx.scene, ctx.camera);
}
animar();
