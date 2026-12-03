import { ANOMALIAS } from './anomalias.js';
import { ui } from './ui.js';
import { audio } from './audio.js';

export const CONFIG = {
  META: 8,                    
  PROB_ANOMALIA: 0.45,        
  MAX_NORMALES_SEGUIDAS: 3,   
  NO_REPETIR: 3,              
  DIST_ARMADO: 5,             
};

const esperar = ms => new Promise(r => setTimeout(r, ms));

export const FINALES = {
  bueno: {
    titulo: 'Miraste atrás',
    texto: 'No había ningún atajo para pasar el curso Solo una figura quieta, esperando a que alguien se atreviera a mirarla\n\nAhora nunca saldras de aqui...',
  },
  malo: {
    titulo: 'Vigila tu espalda, siempre',
    texto: 'El cartel te lo advirtió. Cruzaste la puerta convencido de que el atajo existía\n\nCuando abres los ojos de nuevo, te encuentras en tu cama, por lo menos ahora estas seguro\n\nverdad? ',
  },
};

const FINAL = {
  DISTANCIA: 2.6,         
  APARECE_DESPUES: 6.5,   
  COS_MIRAR_ATRAS: 0.75,  
  SEGUNDOS_MIRANDO: 1.3,  
};


export class GameManager {
  constructor({ ctx, jugador, config = {} }) {
    this.ctx = ctx;
    this.jugador = jugador;
    this.cfg = { ...CONFIG, ...config };
    this.estado = 'menu';
    this.contador = 0;
    this.ronda = { def: null, instancia: null };   
    this.historial = [];
    this.normalesSeguidas = 0;
    this.armado = false;
    this.pausaPendiente = false;
    this.debug = new URLSearchParams(location.search).has('debug');
    this.forzada = null;                            
    this.final = null;                              
    this._dir = new ctx.THREE.Vector3();

    const { LARGO } = ctx.dims;
    this.zFondo = -LARGO / 2 - 1;                   
    this.zInicio = LARGO / 2 + 1;                   

    this._enlazarEventos();
    ui.contador(0, this.cfg.META);
    ui.hud(false);
    ui.pantalla('inicio');
  }

  iniciar() {
    this._limpiarFinal();
    audio.bucle('final_malo', false, 0.5);              
    audio.bucle('final_bueno', false, 0.5);
    audio.bucle('ambiente', true, 1.5);
    this.contador = 0;
    this.historial = [];
    this.normalesSeguidas = 0;
    ui.contador(0, this.cfg.META);
    this._ponerEnSpawn();
    this._nuevaRonda();
    this.jugador.bloquear();       
  }
  continuar() { this.jugador.bloquear(); }

  actualizar(dt, t) {
    if (this.estado !== 'jugando') return;
    if (this.ronda.instancia && this.ronda.instancia.actualizar) {
      this.ronda.instancia.actualizar(dt, t, this.ctx);
    }
    if (this.final) { this._actualizarFinal(dt); return; }
    const z = this.jugador.camera.position.z;
    if (!this.armado && z < this.ctx.spawn.z - this.cfg.DIST_ARMADO) this.armado = true;
    if (z < this.zFondo) this._resolver('sin_anomalia');
    else if (this.armado && z > this.zInicio) this._resolver('hay_anomalia');
  }

  saltarAlFinal() {
    this.contador = this.cfg.META;
    ui.contador(this.contador, this.cfg.META);
    this._prepararFinal();
    this.estado = 'jugando';
  }

  ciclarDebug() {
    const op = [null, 'normal', ...ANOMALIAS.map(a => a.id)];
    this.forzada = op[(op.indexOf(this.forzada) + 1) % op.length];
    this._nuevaRonda();
  }


  _enlazarEventos() {
    const c = this.jugador.controls;
    c.addEventListener('lock', () => {
      audio.pausar(false);  
      if (['menu', 'pausa', 'fin'].includes(this.estado)) {
        this.estado = 'jugando';
        ui.pantalla(null);
        ui.hud(!this.final);
      }
    });
    c.addEventListener('unlock', () => {
      if (this.estado === 'jugando') this._pausar();
      else if (this.estado === 'transicion') this.pausaPendiente = true;
    });
  }

  _pausar() {
    this.estado = 'pausa';
    audio.pausar(true);
    ui.hud(false);
    ui.pantalla('pausa');
  }

  _ponerEnSpawn() { this.jugador.colocar(this.ctx.spawn.x, this.ctx.spawn.z, 0); }

  _elegirAnomalia() {
    if (this.forzada === 'normal') return null;
    if (this.forzada) return ANOMALIAS.find(a => a.id === this.forzada) || null;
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


  _nuevaRonda() {
    this._limpiarRonda();
    if (this.ctx.gente) this.ctx.gente.reiniciar();   
    const def = this._elegirAnomalia();
    let instancia = null;
    if (def) {
      try { instancia = def.activar(this.ctx) || null; }
      catch (e) { console.error(`[anomalía ${def.id}] error al activar`, e); }
    }
    this.ronda = { def: instancia ? def : null, instancia };   
    if (instancia) { this.historial.push(def.id); this.normalesSeguidas = 0; }
    else this.normalesSeguidas++;
    this.armado = false;
    if (this.debug) {
      ui.debug(`[debug] N cambia | forzada: ${this.forzada ?? 'azar'} | ronda: ${this.ronda.def ? this.ronda.def.nombre : 'normal (sin anomalía)'}`);
    }
  }

  async _resolver(respuesta) {
    this.estado = 'transicion';                     
    const hay = !!this.ronda.def;
    const acierto = (respuesta === 'hay_anomalia') === hay;
    audio.efecto(acierto ? 'acierto' : 'error');
    await ui.fade(true);
    this.contador = acierto ? this.contador + 1 : 0;
    ui.contador(this.contador, this.cfg.META);

    if (acierto && this.contador >= this.cfg.META) {      
      this._prepararFinal();
      await ui.fade(false);
      this.estado = 'jugando';
      if (this.pausaPendiente) { this.pausaPendiente = false; this._pausar(); }
      return;
    }

    this._ponerEnSpawn();
    this._nuevaRonda();
    await ui.fade(false);
    ui.mensaje(
      acierto ? (hay ? 'Anomalía encontrada' : 'Todo estaba en orden') : 'Te equivocaste: vuelves a 0',
      acierto ? 'ok' : 'error');

    this.estado = 'jugando';
    if (this.pausaPendiente) { this.pausaPendiente = false; this._pausar(); }
  }

  _prepararFinal() {
    this._limpiarRonda();
    const gente = this.ctx.gente;
    if (gente) gente.ocultarPrincipal();                
    this._ponerEnSpawn();

    const pista = ANOMALIAS.find(a => a.id === 'cartel_bano_mira_atras');
    let instancia = null;
    try { instancia = pista ? pista.activar(this.ctx) : null; }
    catch (e) { console.error('[final] no se pudo poner la pista', e); }
    this.ronda = { def: null, instancia };              

    const figura = gente ? gente.crearFantasma() : null;
    if (figura) {
      figura.rotation.y = Math.PI;                       
      figura.visible = false;
      this.ctx.pasillo.add(figura);
    }
    this.final = { figura, mirando: 0 };
    ui.hud(false);
  }

  _actualizarFinal(dt) {
    const f = this.final, cam = this.jugador.camera;
    cam.getWorldDirection(this._dir);
    const miraAtras = this._dir.z > FINAL.COS_MIRAR_ATRAS;
    const lejosDelInicio = cam.position.z < this.ctx.spawn.z - FINAL.APARECE_DESPUES;

    if (f.figura) {
      if (!miraAtras) {
        f.figura.visible = lejosDelInicio;
        if (lejosDelInicio && !f.silencio) {            
          f.silencio = true;
          audio.bucle('ambiente', false, 2.5);
        }
        f.figura.position.set(cam.position.x, 0, cam.position.z + FINAL.DISTANCIA);
        f.mirando = 0;
        audio.efecto('susto');
      } else if (f.figura.visible) {
        f.mirando += dt;                                
        if (f.mirando >= FINAL.SEGUNDOS_MIRANDO) { this._cerrarFinal('bueno'); return; }
      }
    }
    if (cam.position.z < this.zFondo) this._cerrarFinal(f.figura ? 'malo' : 'bueno');
  }

  async _cerrarFinal(tipo) {
    const f = this.final, cam = this.jugador.camera;
    this.estado = 'transicion';                         
    if (f.figura && tipo === 'malo') {

      f.figura.visible = true;
      f.figura.position.set(cam.position.x, 0, cam.position.z + 1.1);
      audio.bucle('ambiente', false, 0);
      audio.efecto('susto'); 
      await this._girarHacia(Math.PI, 0.45);
      await esperar(1100);
    } else if (f.figura) {
      await esperar(700);                               
      f.figura.visible = false;                         
      await esperar(1000);
    }
    await ui.fade(true);
    this._limpiarFinal();
    this._mostrarFinal(tipo);
    await ui.fade(false);
  }

  _girarHacia(yaw, segundos) {
    const cam = this.jugador.camera, y0 = cam.rotation.y;
    const delta = Math.atan2(Math.sin(yaw - y0), Math.cos(yaw - y0));   
    return new Promise(resolver => {
      const t0 = performance.now();
      const paso = () => {
        const k = Math.min(1, (performance.now() - t0) / (segundos * 1000));
        cam.rotation.set(0, y0 + delta * k, 0, 'YXZ');
        if (k < 1) requestAnimationFrame(paso); else resolver();
      };
      paso();
    });
  }

  async _mostrarFinal(tipo) {
    this.estado = 'fin';
    this.pausaPendiente = false;
    ui.hud(false);
    this.jugador.soltar();
    ui.fin(FINALES[tipo].titulo, FINALES[tipo].texto);
    ui.pantalla(null);
    audio.bucle('ambiente', false, 1);
    audio.bucle(tipo === 'malo' ? 'final_malo' : 'final_bueno', true, 2);                                  // la tarjeta final sale después de la escena
    
    const parrafos = FINALES[tipo].texto.split('\n\n').map(texto => ({ texto, estilo: 'final' }));
    await ui.intro(parrafos);
    ui.pantalla('fin');                                 
  }

  _limpiarFinal() {
    if (this.final && this.final.figura) this.final.figura.removeFromParent();
    this.final = null;
  }
}