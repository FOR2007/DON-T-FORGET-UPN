// Todo lo que toca el DOM del juego (HUD, pantallas, fundido). El resto del código no usa document.
const $ = id => document.getElementById(id);
const esperar = ms => new Promise(r => setTimeout(r, ms));
const PANTALLAS = ['inicio', 'pausa', 'fin'];
let timerMensaje = 0;

export const ui = {
  // Muestra una pantalla ('inicio' | 'pausa' | 'fin') y oculta las demás. null = ninguna.
  pantalla(nombre) {
    for (const p of PANTALLAS) $('pantalla-' + p).classList.toggle('oculto', p !== nombre);
  },
  hud(visible) { $('hud').classList.toggle('oculto', !visible); },
  contador(n, meta) {
    $('placa-n').textContent = n;
    $('placa-meta').textContent = meta;
  },
  // Aviso breve bajo la placa. tipo: 'ok' | 'error'
  mensaje(texto, tipo = 'ok') {
    const m = $('mensaje');
    m.textContent = texto;
    m.className = 'visible ' + tipo;
    clearTimeout(timerMensaje);
    timerMensaje = setTimeout(() => (m.className = ''), 1800);
  },
  // Fundido a negro (true) o de vuelta a la escena (false). Resuelve cuando termina.
  fade(oscuro) {
    $('fade').classList.toggle('on', oscuro);
    return esperar(380);
  },
  fin(titulo, texto) {
    $('fin-titulo').textContent = titulo;
    $('fin-texto').textContent = texto;
  },
  debug(texto) {
    const d = $('debug');
    d.classList.remove('oculto');
    d.textContent = texto;
  },
};
