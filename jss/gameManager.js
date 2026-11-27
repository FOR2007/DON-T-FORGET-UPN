import { ANOMALIAS } from './anomalias.js';
import { ui } from './ui.js';

// ---------------------------------------------------------------------
//  AJUSTES DEL JUEGO (cámbialos aquí)
// ---------------------------------------------------------------------
export const CONFIG = {
  META: 8,
  PROB_ANOMALIA: 0.45,
  MAX_NORMALES_SEGUIDAS: 3,
  NO_REPETIR: 3,
  DIST_ARMADO: 5,
  RONDA_INTRO: true,             // metros que hay que alejarse del inicio antes de poder "regresar"
};

// ---------------------------------------------------------------------
//  REGLAS (estilo Exit 8)
//  - Pasillo normal   -> seguir hasta el fondo.
//  - Hay una anomalía -> volver al inicio.
//  - Acierto: contador +1. Error: contador a 0. Al llegar a META se gana.
//
//  Estados: 'menu' | 'jugando' | 'transicion' | 'pausa' | 'fin'
// ---------------------------------------------------------------------
export class GameManager {
  constructor({ ctx, jugador, config = {} }) {
    this.ctx = ctx;
    this.jugador = jugador;
    this.cfg = { ...CONFIG, ...config };
    this.estado = 'menu';
    this.contador = 0;
    this.ronda = { def: null, instancia: null };   // la anomalía activa (def null = ronda normal)
    this.historial = [];
    this.normalesSeguidas = 0;
    this.armado = false;
    this.rondaIntro = false;
    this.pausaPendiente = false;
    this.debug = new URLSearchParams(location.search).has('debug');
    this.forzada = null;                            // solo debug: null = azar | 'normal' | id

    const { LARGO } = ctx.dims;
    this.zFondo = -LARGO / 2 - 1;                   // 1 m dentro de la terraza del fondo
    this.zInicio = LARGO / 2 + 1;                   // 1 m dentro de la terraza del inicio

    this._enlazarEventos();
    ui.contador(0, this.cfg.META);
    ui.hud(false);
    ui.pantalla('inicio');
  }

  // ---- API pública (la pantalla de inicio solo necesita llamar a iniciar()) ----
  iniciar() {
    this.contador = 0;
    this.historial = [];
    this.normalesSeguidas = 0;
    this.rondaIntro = this.cfg.RONDA_INTRO;      // <-- NUEVA
    ui.contador(0, this.cfg.META);
    this._ponerEnSpawn();
    this._nuevaRonda();
    this.jugador.bloquear();       // el estado pasa a 'jugando' cuando el mouse queda capturado
  }
  continuar() { this.jugador.bloquear(); }

  actualizar(dt, t) {
    if (this.estado !== 'jugando') return;
    if (this.ronda.instancia && this.ronda.instancia.actualizar) {
      this.ronda.instancia.actualizar(dt, t, this.ctx);
    }
    const z = this.jugador.camera.position.z;
    if (!this.armado && z < this.ctx.spawn.z - this.cfg.DIST_ARMADO) this.armado = true;
    if (z < this.zFondo) this._resolver('sin_anomalia');
    else if (this.armado && z > this.zInicio) this._resolver('hay_anomalia');
  }

  // Solo debug (?debug en la URL): tecla N cicla azar -> normal -> cada anomalía
  ciclarDebug() {
    const op = [null, 'normal', ...ANOMALIAS.map(a => a.id)];
    this.forzada = op[(op.indexOf(this.forzada) + 1) % op.length];
    this._nuevaRonda();
  }

  // ---- Internos ----
  _enlazarEventos() {
    const c = this.jugador.controls;
    c.addEventListener('lock', () => {
      if (['menu', 'pausa', 'fin'].includes(this.estado)) {
        this.estado = 'jugando';
        ui.pantalla(null);
        ui.hud(true);
      }
    });
    c.addEventListener('unlock', () => {
      if (this.estado === 'jugando') this._pausar();
      else if (this.estado === 'transicion') this.pausaPendiente = true;
    });
  }

  _pausar() {
    this.estado = 'pausa';
    ui.hud(false);
    ui.pantalla('pausa');
  }

  _ponerEnSpawn() { this.jugador.colocar(this.ctx.spawn.x, this.ctx.spawn.z, 0); }

  _elegirAnomalia() {
    if (this.forzada === 'normal') return null;
    if (this.forzada) return ANOMALIAS.find(a => a.id === this.forzada) || null;
    if (this.rondaIntro) return null; 
    if (!ANOMALIAS.length) return null;

    let hay = Math.random() < this.cfg.PROB_ANOMALIA;
    if (this.normalesSeguidas >= this.cfg.MAX_NORMALES_SEGUIDAS) hay = true;
    if (!hay) return null;

    const n = Math.min(this.cfg.NO_REPETIR, ANOMALIAS.length - 1);
    const evitar = n > 0 ? this.historial.slice(-n) : [];
    const candidatas = ANOMALIAS.filter(a => !evitar.includes(a.id));
    return candidatas[Math.floor(Math.random() * candidatas.length)];
  }

  _limpiarRonda() {
    try { if (this.ronda.instancia) this.ronda.instancia.desactivar(); }
    catch (e) { console.error('[anomalía] error al desactivar', e); }
    this.ronda = { def: null, instancia: null };
  }

  // Prepara el pasillo para la siguiente vuelta (siempre con la pantalla en negro)
  _nuevaRonda() {
    this._limpiarRonda();
    if (this.ctx.gente) this.ctx.gente.reiniciar();
    const def = this._elegirAnomalia();
    let instancia = null;
    if (def) {
      try { instancia = def.activar(this.ctx) || null; }
      catch (e) { console.error(`[anomalía ${def.id}] error al activar`, e); }
    }
    this.ronda = { def: instancia ? def : null, instancia };   // si falló, la ronda queda normal
    if (instancia) { this.historial.push(def.id); this.normalesSeguidas = 0; }
    else if (!this.rondaIntro) this.normalesSeguidas++; 
    this.armado = false;
    if (this.debug) {
      ui.debug(`[debug] N cambia | forzada: ${this.forzada ?? 'azar'} | ronda: ${this.ronda.def ? this.ronda.def.nombre : 'normal (sin anomalía)'}`);
    }
  }

    async _resolver(respuesta) {
    this.estado = 'transicion';                     // bloquea el movimiento y evita doble disparo
    const fueIntro = this.rondaIntro;               // ¿era la ronda de memorización?
    this.rondaIntro = false;                        // desde ahora ya hay anomalías
    const hay = !!this.ronda.def;
    const acierto = (respuesta === 'hay_anomalia') === hay;

    await ui.fade(true);
    if (!fueIntro) {                                // la ronda de práctica no suma ni resta
      this.contador = acierto ? this.contador + 1 : 0;
      ui.contador(this.contador, this.cfg.META);
    }

    if (!fueIntro && acierto && this.contador >= this.cfg.META) {
      this._victoria();
      await ui.fade(false);
      return;
    }

    this._ponerEnSpawn();
    this._nuevaRonda();
    await ui.fade(false);
    if (fueIntro) ui.mensaje('Ahora pueden aparecer anomalías. Fíjate bien.', 'ok');
    else ui.mensaje(
      acierto ? (hay ? 'Anomalía encontrada' : 'Todo estaba en orden') : 'Te equivocaste: vuelves a 0',
      acierto ? 'ok' : 'error');

    this.estado = 'jugando';
    if (this.pausaPendiente) { this.pausaPendiente = false; this._pausar(); }
  }

  _victoria() {
    this.estado = 'fin';
    this.pausaPendiente = false;
    ui.hud(false);
    ui.fin('Saliste del pasillo', `Resolviste ${this.cfg.META} rondas seguidas.`);
    ui.pantalla('fin');
    this.jugador.soltar();
  }
}
