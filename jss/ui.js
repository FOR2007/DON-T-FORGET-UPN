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
    // Escena de introducción: textos sobre fondo negro, uno a la vez.
  // textos = [{ texto, estilo? }]. Avanza con clic / Espacio / Enter. Resuelve al pasar el último texto.
  intro(textos) {
    return new Promise(resolve => {
      const pant = $('pantalla-intro'), txt = $('intro-texto');
      let i = -1, ocupado = true;

      const mostrar = async () => {
        ocupado = true;
        txt.classList.remove('visible');
        if (i >= 0) await esperar(650);               // deja que se apague el texto anterior
        i++;
        txt.textContent = textos[i].texto;
        txt.className = textos[i].estilo || '';
        if (textos[i].alMostrar) textos[i].alMostrar();
        void txt.offsetWidth;                          // reinicia la transición
        txt.classList.add('visible');
        await esperar(900);                            // evita saltarse el texto sin leerlo
        ocupado = false;
      };

      const teclas = e => {
        if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); avanzar(); }
      };
      const terminar = () => {
        pant.removeEventListener('click', avanzar);
        removeEventListener('keydown', teclas);
        pant.classList.add('saliendo');                // se desvanece mientras entra el pasillo
        setTimeout(() => pant.classList.add('oculto'), 800);
        resolve();
      };
      function avanzar() {
        if (ocupado) return;
        if (i >= textos.length - 1) terminar();
        else mostrar();
      }

      pant.classList.remove('oculto', 'saliendo');
      pant.addEventListener('click', avanzar);
      addEventListener('keydown', teclas);
      mostrar();
    });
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
