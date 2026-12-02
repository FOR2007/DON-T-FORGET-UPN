// =====================================================================
//  SONIDO DEL JUEGO
//  Para poner tus audios solo cambia el nombre de "archivo" en SONIDOS.
//  Guarda los archivos en la carpeta assets/audio/ (mp3, ogg o wav).
//  Si un archivo no existe, ese sonido simplemente no suena (no da error).
// =====================================================================
const CARPETA = 'assets/audio/';

export const SONIDOS = {
  // ---------- EN BUCLE (suenan hasta que se les manda parar) ----------
  ambiente:    { archivo: 'ambiente.mp3',    volumen: 0.35, bucle: true },   // zumbido de focos / pasillo vacío
  pasos:       { archivo: 'pasos.mp3',       volumen: 0.45, bucle: true },   // pasos en loop (solo suenan al caminar)
                                                                              //   velocidad: 1 = normal; súbela si los pasos van lentos
  parpadeo:    { archivo: 'parpadeo.mp3',    volumen: 0.40, bucle: true },   // chisporroteo del foco que titila (modo noche)
  final_malo:  { archivo: 'final_malo.mp3',  volumen: 0.50, bucle: true },   // drone oscuro mientras sale el texto del final malo
  final_bueno: { archivo: 'final_bueno.mp3', volumen: 0.45, bucle: true },   // sonido calmado del final bueno

  // ---------- UNA SOLA VEZ ----------
  acierto:      { archivo: 'acierto.mp3',      volumen: 0.50 },              // campanita suave: acertaste la ronda
  error:        { archivo: 'error.mp3',        volumen: 0.60 },              // golpe grave: te equivocaste (vuelves a 0)
  notificacion: { archivo: 'notificacion.mp3', volumen: 0.70 },              // celular que vibra (escena de introducción)
  susto:        { archivo: 'susto.mp3',        volumen: 1.00 },              // susto del final malo
};

// ---------------------------------------------------------------------
//  A partir de aquí no hace falta tocar nada
// ---------------------------------------------------------------------
const pistas = {};
for (const [nombre, d] of Object.entries(SONIDOS)) {
  const a = new Audio(CARPETA + d.archivo);
  a.preload = 'auto';
  a.loop = !!d.bucle;
  a.playbackRate = d.velocidad || 1;
  a.volume = 0;
  a.addEventListener('error', () => console.warn(`[audio] no se pudo cargar ${CARPETA}${d.archivo}`));
  pistas[nombre] = { a, d, quiere: false, reanudar: false, timer: 0 };
}

let habilitado = false;   // los navegadores no dejan sonar nada hasta el primer clic del jugador
let pausado = false;
let general = 1;          // volumen general (0 a 1)

const volumenDe = p => Math.min(1, Math.max(0, p.d.volumen * general));
const reproducir = p => { const r = p.a.play(); if (r && r.catch) r.catch(() => {}); };

function fundir(p, destino, seg, alTerminar) {
  clearInterval(p.timer);
  if (seg <= 0) { p.a.volume = destino; if (alTerminar) alTerminar(); return; }
  const ini = p.a.volume, t0 = performance.now();
  p.timer = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / (seg * 1000));
    p.a.volume = Math.min(1, Math.max(0, ini + (destino - ini) * k));
    if (k >= 1) { clearInterval(p.timer); if (alTerminar) alTerminar(); }
  }, 40);
}

export const audio = {
  // Llamar una vez tras el primer clic del jugador (botón JUGAR)
  activar() { habilitado = true; },

  // Un sonido corto. Si ya estaba sonando, se reinicia.
  efecto(nombre, volumen) {
    const p = pistas[nombre];
    if (!p || !habilitado || pausado) return;
    clearInterval(p.timer);
    p.a.pause();
    try { p.a.currentTime = 0; } catch (e) { /* aún no cargó */ }
    p.a.volume = Math.min(1, (volumen ?? p.d.volumen) * general);
    reproducir(p);
  },

  // Un sonido continuo: bucle('ambiente', true) lo enciende y bucle('ambiente', false) lo apaga.
  // seg = duración del fundido (0 = de golpe)
  bucle(nombre, encender, seg = 1.5) {
    const p = pistas[nombre];
    if (!p || p.quiere === encender) return;
    if (encender && !habilitado) return;
    p.quiere = encender;
    if (pausado) return;
    if (encender) {
      if (p.a.paused) { p.a.volume = 0; reproducir(p); }
      fundir(p, volumenDe(p), seg);
    } else {
      fundir(p, 0, seg, () => { if (!p.quiere) p.a.pause(); });
    }
  },

  // Pasos: encender mientras el jugador camina
  pasos(caminando) { this.bucle('pasos', caminando, 0.12); },

  // Pausa / reanuda todo lo que esté sonando (menú de pausa)
  pausar(si) {
    if (pausado === si) return;
    pausado = si;
    for (const p of Object.values(pistas)) {
      if (si) {
        p.reanudar = !p.a.paused;
        p.a.pause();
      } else if (p.reanudar) {
        p.reanudar = false;
        reproducir(p);
      }
    }
  },

  // Apaga todo (con fundido)
  detener(seg = 1) {
    for (const nombre of Object.keys(pistas)) this.bucle(nombre, false, seg);
  },

  volumen(v) { general = Math.min(1, Math.max(0, v)); },
};