import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

const RADIO = 0.3;        // "grosor" del jugador contra objetos sólidos
const VELOCIDAD = 3;      // m/s
const ALTURA_OJOS = 1.6;  // m

export class Jugador {
  constructor(camera, dom, pasillo) {
    this.camera = camera;
    this.controls = new PointerLockControls(camera, dom);
    this.colisiones = pasillo.userData.colisiones || [];
    this.zonas = pasillo.userData.zonasCaminables || [];
    this.teclas = {};
    this.caminando = false;
    addEventListener('keydown', e => (this.teclas[e.code] = true));
    addEventListener('keyup', e => (this.teclas[e.code] = false));
    addEventListener('blur', () => (this.teclas = {}));
  }

  get activo() { return this.controls.isLocked; }
  bloquear() { this.controls.lock(); }     // captura el mouse (necesita un clic del usuario)
  soltar() { this.controls.unlock(); }

  // Coloca al jugador y lo gira (yaw 0 = mirando hacia el fondo del pasillo).
  colocar(x, z, yaw = 0) {
    this.camera.position.set(x, ALTURA_OJOS, z);
    this.camera.rotation.set(0, yaw, 0, 'YXZ');
    this.teclas = {};
  }

  // Una caja con activo === false (p. ej. una banca que desapareció) ya no bloquea el paso.
  _choca(x, z) {
    for (const b of this.colisiones) {
      if (b.activo === false) continue;
      if (x > b.min.x - RADIO && x < b.max.x + RADIO &&
          z > b.min.z - RADIO && z < b.max.z + RADIO) return true;
    }
    return false;
  }
  _caminable(x, z) { return this.zonas.some(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1); }
  _valido(x, z) { return this._caminable(x, z) && !this._choca(x, z); }

  update(dt) {
    this.caminando = false;
    if (!this.controls.isLocked) return;
    const t = this.teclas, c = this.camera.position;
    const adelante = (t.KeyW || t.ArrowUp ? 1 : 0) - (t.KeyS || t.ArrowDown ? 1 : 0);
    const lado = (t.KeyD || t.ArrowRight ? 1 : 0) - (t.KeyA || t.ArrowLeft ? 1 : 0);
    if (!adelante && !lado) return;

    const norma = Math.hypot(adelante, lado);          // en diagonal no va más rápido
    const v = VELOCIDAD * dt / norma;
    const ax = c.x, az = c.z;
    this.controls.moveForward(adelante * v);
    this.controls.moveRight(lado * v);

    // Si la nueva posición no vale, intenta deslizar por la pared antes de quedarse quieto
    if (!this._valido(c.x, c.z)) {
      const nx = c.x, nz = c.z;
      if (this._valido(ax, nz)) c.x = ax;
      else if (this._valido(nx, az)) c.z = az;
      else { c.x = ax; c.z = az; }
    }
    this.caminando = Math.hypot(c.x - ax, c.z - az) > 1e-4;
  }
}
