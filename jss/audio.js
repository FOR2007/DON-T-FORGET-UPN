
const CARPETA = 'audio/';

export const SONIDOS = {

  ambiente:    { archivo: 'ambiente.mp3',    volumen: 0.01, bucle: true },   
  pasos:       { archivo: 'pasos.mp3',       volumen: 0.25, bucle: true },   
                                                                              
  parpadeo:    { archivo: 'parpadeo.mp3',    volumen: 0.05, bucle: true },   
  final_bueno:  { archivo: 'final_malo.mp3',  volumen: 0.30, bucle: true },   
  final_malo: { archivo: 'final_bueno.mp3', volumen: 0.30, bucle: true },   

  // ---------- UNA SOLA VEZ ----------
  acierto:      { archivo: 'acierto.mp3',      volumen: 0.30 },              
  error:        { archivo: 'error.mp3',        volumen: 0.30 },              
  notificacion: { archivo: 'notificacion.mp3', volumen: 0.40 },              
  susto:        { archivo: 'susto.mp3',        volumen: 1.00 },              
};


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

let habilitado = false;   
let pausado = false;
let general = 1;          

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

  activar() { habilitado = true; },


  efecto(nombre, volumen) {
    const p = pistas[nombre];
    if (!p || !habilitado || pausado) return;
    clearInterval(p.timer);
    p.a.pause();
    try { p.a.currentTime = 0; } catch (e) { /* aún no cargó */ }
    p.a.volume = Math.min(1, (volumen ?? p.d.volumen) * general);
    reproducir(p);
  },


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


  pasos(caminando) { this.bucle('pasos', caminando, 0.12); },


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

  detener(seg = 1) {
    for (const nombre of Object.keys(pistas)) this.bucle(nombre, false, seg);
  },

  volumen(v) { general = Math.min(1, Math.max(0, v)); },
};