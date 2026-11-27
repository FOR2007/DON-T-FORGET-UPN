
(() => {
  'use strict';
  const menu = document.getElementById('pantalla-inicio');
  const vista = nombre => document.getElementById('menu-vista-' + nombre);
  const nombres = ['inicio','opciones','creditos','salida'];
  function mostrar(nombre) {
    if (!nombres.includes(nombre)) return;
    for (const n of nombres) vista(n).hidden = n !== nombre;
    if (nombre === 'opciones') mostrarTab('sonido');
  }
  function mostrarTab(nombre) {
    for (const b of document.querySelectorAll('[data-menu-tab]')) {
      const activo = b.dataset.menuTab === nombre;
      b.classList.toggle('activa', activo);
      b.setAttribute('aria-pressed', String(activo));
    }
    for (const panel of document.querySelectorAll('[data-menu-contenido]')) {
      panel.hidden = panel.dataset.menuContenido !== nombre;
    }
  }
  document.querySelectorAll('[data-menu-vista]').forEach(b => b.addEventListener('click', () => mostrar(b.dataset.menuVista)));
  document.querySelectorAll('[data-menu-tab]').forEach(b => b.addEventListener('click', () => mostrarTab(b.dataset.menuTab)));

  const modoGuardado = localStorage.getItem('dfu_modo_iluminacion');
  let modo = modoGuardado === 'noche' ? 'noche' : 'dia';
  function aplicarModo(nuevo) {
    if (!['dia','noche'].includes(nuevo)) return;
    modo = nuevo;
    menu.dataset.iluminacion = modo;
    localStorage.setItem('dfu_modo_iluminacion', modo);
    for (const b of document.querySelectorAll('.menu-modo[data-iluminacion]')) {
      const activo = b.dataset.iluminacion === modo;
      b.classList.toggle('activo', activo);
      b.setAttribute('aria-pressed', String(activo));
    }
    window.juego?.ctx?.luces?.aplicar(modo);
  }
  document.querySelectorAll('.menu-modo[data-iluminacion]').forEach(b => b.addEventListener('click', () => aplicarModo(b.dataset.iluminacion)));

  const jugar = document.getElementById('btn-jugar');
  jugar.addEventListener('click', (e) => {
    if (!window.juego) {
      e.stopImmediatePropagation();
      document.getElementById('menu-error-carga').hidden = false;
      return;
    }
    aplicarModo(modo);
  }, true);

  document.addEventListener('keydown', e => {
    if (e.code === 'Digit1') aplicarModo('dia');
    else if (e.code === 'Digit2') aplicarModo('noche');
    else if (e.code === 'Escape' && !menu.classList.contains('oculto') && !vista('inicio').hidden && !document.fullscreenElement) return;
    else if (e.code === 'Escape' && !menu.classList.contains('oculto') && !document.fullscreenElement) mostrar('inicio');
  });

  window.addEventListener('load', () => aplicarModo(modo));
  menu.dataset.iluminacion = modo;
  for (const b of document.querySelectorAll('.menu-modo[data-iluminacion]')) {
    b.classList.toggle('activo', b.dataset.iluminacion === modo);
    b.setAttribute('aria-pressed', String(b.dataset.iluminacion === modo));
  }

  const rango = document.getElementById('menu-volumen');
  const porcentaje = document.getElementById('menu-porcentaje');
  const guardado = localStorage.getItem('dfu_volumen');
  if (guardado !== null && Number.isFinite(Number(guardado))) rango.value = Math.min(100, Math.max(0, Number(guardado)));
  const guardarVolumen = () => {
    porcentaje.textContent = rango.value + '%';
    localStorage.setItem('dfu_volumen', rango.value);
  };
  rango.addEventListener('input', guardarVolumen);
  guardarVolumen();

  const botonFull = document.getElementById('menu-fullscreen');
  const textoFull = document.getElementById('menu-fullscreen-estado');
  function sincronizarFull() {
    const activo = !!document.fullscreenElement;
    botonFull.classList.toggle('encendido', activo);
    botonFull.setAttribute('aria-checked', String(activo));
    textoFull.textContent = activo ? 'Activado' : 'Desactivado';
  }
  botonFull.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (err) { console.warn('No se pudo cambiar pantalla completa',err); }
    sincronizarFull();
  });
  document.addEventListener('fullscreenchange', sincronizarFull);
  sincronizarFull();


  for (const id of ['menu-regresar-pausa','menu-regresar-fin']) {
    document.getElementById(id).addEventListener('click', e => {
      e.stopPropagation();
      location.reload();
    });
  }
})();
