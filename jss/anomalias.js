import * as THREE from 'three';
import { material, FOTOS } from './detalles.js';

// =====================================================================
//  SISTEMA DE ANOMALÍAS
//
//  Cada anomalía es un objeto:
//    id       texto único
//    nombre   para el modo debug
//    activar(ctx)  -> aplica el cambio y devuelve { desactivar(), actualizar?(dt, t) }
//                     o devuelve null si no pudo aplicarse (la ronda queda normal)
//
//  ctx trae: scene, camera, pasillo, luces, jugador, buscar(tipo), dims { ANCHO, ALTO, LARGO }
//  Regla de oro: desactivar() debe dejar el pasillo EXACTAMENTE como estaba.
//
//  Para añadir una: crea el objeto y ponlo en la lista ANOMALIAS del final.
// =====================================================================

const elegir = arr => arr[Math.floor(Math.random() * arr.length)];
const entre = (a, b) => a + Math.random() * (b - a);

// Quita un objeto de la escena y libera su memoria
function liberar(obj) {
  obj.removeFromParent();
  obj.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) { if (m.map) m.map.dispose(); m.dispose(); }
  });
}

// ---------------------------------------------------------------------
// 1. Desaparece una banca (y su colisión, para no dejar una pared invisible)
// ---------------------------------------------------------------------
const bancaDesaparece = {
  id: 'banca_desaparece',
  nombre: 'Desaparece una banca',
  activar({ buscar }) {
    const banca = elegir(buscar('banco'));
    if (!banca) return null;
    const ponerColision = activa => { if (banca.userData.caja) banca.userData.caja.activo = activa; };
    banca.visible = false;
    ponerColision(false);
    return { desactivar() { banca.visible = true; ponerColision(true); } };
  },
};

// ---------------------------------------------------------------------
// 2. Puertas extra: una sola puerta, o el pasillo lleno de ellas
// ---------------------------------------------------------------------
const SITIOS_PUERTA = [            // huecos libres de pared (ver detalles.js)
  { lado: -1, z: 3 },
  { lado: -1, z: 6.5 },
  { lado: -1, z: 13.5 },
  { lado:  1, z: 0 },
  { lado:  1, z: -10 },
  { lado:  1, z: 12 },
];

// Construye una puerta sin cartel (como "olvidada") pegada a la pared
function construirPuertaExtra(pasillo, dims, { lado, z }) {
  const alto = 2.1, ancho = 1, dentro = -lado;
  const g = new THREE.Group();
  g.position.set(lado * dims.ANCHO / 2, 0, z);

  const marco = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, alto + 0.08, ancho + 0.1),
    new THREE.MeshStandardMaterial({ color: 0x5a3a1e }));
  marco.position.set(dentro * 0.04, (alto + 0.08) / 2, 0);

  const hoja = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, alto, ancho),
    material(0xa8662f, FOTOS.puertaAula));
  hoja.position.set(dentro * 0.07, alto / 2, 0);

  const manija = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.4, 0.035),
    new THREE.MeshStandardMaterial({ color: 0x8b9096, metalness: 0.6, roughness: 0.4 }));
  manija.position.set(dentro * 0.12, 1.0, ancho * 0.38);

  g.add(marco, hoja, manija);
  pasillo.add(g);
  return g;
}

const puertaExtra = {
  id: 'puerta_extra',
  nombre: 'Aparece una puerta adicional',
  activar({ pasillo, dims }) {
    const g = construirPuertaExtra(pasillo, dims, elegir(SITIOS_PUERTA));
    return { desactivar() { liberar(g); } };
  },
};

const pasilloLlenoDePuertas = {
  id: 'pasillo_lleno_de_puertas',
  nombre: 'El pasillo está lleno de puertas',
  activar({ pasillo, dims }) {
    const sitios = [...SITIOS_PUERTA].sort(() => Math.random() - 0.5).slice(0, 3);   // 3 de los 6 huecos
    const puertas = sitios.map(sitio => construirPuertaExtra(pasillo, dims, sitio));
    return { desactivar() { puertas.forEach(p => liberar(p)); } };
  },
};
// ---------------------------------------------------------------------
// 3. Los carteles de un aula se intercambian de lugar (el del aula y el de aforo)
// ---------------------------------------------------------------------
const cartelesIntercambiados = {
  id: 'carteles_intercambiados',
  nombre: 'Dos carteles cambian de posición',
  activar({ buscar }) {
    // Los carteles de un mismo aula comparten pared y z: se agrupan por eso
    const grupos = {};
    for (const c of buscar('cartel')) {
      const clave = Math.sign(c.position.x) + '|' + c.position.z.toFixed(2);
      (grupos[clave] ||= []).push(c);
    }
    const pares = Object.values(grupos)
      .filter(g => g.length === 2 && Math.abs(g[0].position.y - g[1].position.y) > 0.1);
    const par = elegir(pares);
    if (!par) return null;

    const [a, b] = par;
    const cambiar = () => { const y = a.position.y; a.position.y = b.position.y; b.position.y = y; };
    cambiar();
    return { desactivar: cambiar };
  },
};

// ---------------------------------------------------------------------
// 4. Una sombra humana en el suelo, sin nadie que la proyecte (silueta hecha con código)
// ---------------------------------------------------------------------
function texturaSilueta() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.shadowColor = '#000';
  g.shadowBlur = 10;                                   // bordes suaves, como una sombra real
  g.beginPath(); g.arc(64, 40, 20, 0, Math.PI * 2); g.fill();          // cabeza
  g.beginPath();                                                        // cuello y torso
  g.moveTo(54, 58); g.lineTo(74, 58); g.lineTo(96, 72); g.lineTo(96, 150);
  g.lineTo(32, 150); g.lineTo(32, 72); g.closePath(); g.fill();
  g.fillRect(16, 76, 14, 110); g.fillRect(98, 76, 14, 110);            // brazos
  g.fillRect(36, 150, 25, 150); g.fillRect(67, 150, 25, 150);          // piernas
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const sombraHumana = {
  id: 'sombra_humana',
  nombre: 'Sombra humana en el suelo',
  activar({ pasillo }) {
    const mat = new THREE.MeshBasicMaterial({
      map: texturaSilueta(), transparent: true, opacity: 0.7, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
    const sombra = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 2.0), mat);
    // Tumbada en el piso, con la cabeza hacia el fondo y un giro leve al azar
    sombra.rotation.set(-Math.PI / 2, 0, entre(-0.3, 0.3));
    sombra.position.set(entre(-1.8, 1.8), 0.013, entre(-14, 10));
    pasillo.add(sombra);
    return { desactivar() { liberar(sombra); } };
  },
};

// ---------------------------------------------------------------------
// 5. Una puerta que siempre está cerrada aparece entreabierta
// ---------------------------------------------------------------------
const puertaEntreabierta = {
  id: 'puerta_entreabierta',
  nombre: 'Una puerta aparece entreabierta',
  activar({ buscar }) {
    const puerta = elegir(buscar('puerta'));
    if (!puerta) return null;
    const dentro = -Math.sign(puerta.position.x);            // hacia el centro del pasillo
    const [, hoja, ...resto] = puerta.children;              // la hoja, la manija y la ventana giran juntas
    const ancho = hoja.geometry.parameters.depth;
    const alto = hoja.geometry.parameters.height;
    const partes = [hoja, ...resto];
    const guardado = partes.map(o => [o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]);

    // Hueco oscuro que se ve detrás de la hoja (queda tapado mientras la puerta está cerrada)
    const hueco = new THREE.Mesh(
      new THREE.PlaneGeometry(ancho, alto),
      new THREE.MeshBasicMaterial({ color: 0x050505 }));
    hueco.position.set(dentro * 0.082, alto / 2, 0);
    hueco.rotation.y = dentro * Math.PI / 2;
    puerta.add(hueco);

    // La hoja gira sobre una bisagra en uno de sus bordes
    const bisagra = new THREE.Group();
    bisagra.position.set(hoja.position.x, 0, -ancho / 2);
    puerta.add(bisagra);
    puerta.updateWorldMatrix(true, true);
    partes.forEach(o => bisagra.attach(o));
    bisagra.rotation.y = dentro * entre(0.12, 0.22);

    return {
      desactivar() {
        guardado.forEach(([o, p, q, s]) => {
          puerta.add(o);
          o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s);
        });
        liberar(hueco);
        bisagra.removeFromParent();
      },
    };
  },
};

// ---------------------------------------------------------------------
// 6. Una puerta desaparece cuando el jugador se acerca
// ---------------------------------------------------------------------
const puertaDesaparece = {
  id: 'puerta_desaparece',
  nombre: 'Una puerta desaparece al acercarte',
  activar({ buscar, spawn }) {
    // Solo puertas lejanas: el jugador debe alcanzar a verlas antes de que se esfumen
    const puerta = elegir(buscar('puerta').filter(p => Math.abs(p.position.z - spawn.z) > 8));
    if (!puerta) return null;
    let oculta = false;
    return {
      actualizar(dt, t, { camera }) {
        if (oculta) return;
        const d = Math.hypot(camera.position.x - puerta.position.x,
                             camera.position.z - puerta.position.z);
        if (d < 4.5) { puerta.visible = false; oculta = true; }
      },
      desactivar() { puerta.visible = true; },
    };
  },
};

// ---------------------------------------------------------------------
// 7. La señal de salida apunta hacia el lado contrario
//    (necesita la etiqueta 'senal_salida' en extremos.js, ver paso 1)
// ---------------------------------------------------------------------
function texturaSalida(texto) {          // mismo estilo que el cartel luminoso de extremos.js
  const w = 256, h = 96, color = '#2f9e5b';
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#e9f1e4'; g.fillRect(0, 0, w, h);
  g.strokeStyle = color; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10);
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  let px = Math.floor(h / 2);
  do { g.font = `bold ${px}px Arial`; px -= 2; } while (px > 8 && g.measureText(texto).width > w - 24);
  g.fillText(texto, w / 2, h / 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const senalSalidaInvertida = {
  id: 'senal_salida_invertida',
  nombre: 'La señal de salida apunta al lado contrario',
  activar({ buscar }) {
    // La señal del fondo: la que el jugador ve venir de frente
    const senal = buscar('senal_salida').find(s => s.getWorldPosition(new THREE.Vector3()).z < 0);
    if (!senal) return null;
    const mat = senal.material[4];                         // cara luminosa (las dos caras comparten material)
    const original = mat.map;
    mat.map = texturaSalida('< SALIDA');
    mat.needsUpdate = true;
    return {
      desactivar() { mat.map.dispose(); mat.map = original; mat.needsUpdate = true; },
    };
  },
};

// ---------------------------------------------------------------------
// 8. Un cartel (o el par de carteles de un aula) aparece reflejado
// ---------------------------------------------------------------------
const cartelReflejado = {
  id: 'cartel_reflejado',
  nombre: 'Un cartel aparece reflejado',
  activar({ buscar }) {
    const carteles = buscar('cartel');
    const base = elegir(carteles);
    if (!base) return null;
    // Los carteles de un mismo aula comparten pared y z: se reflejan juntos
    const grupo = carteles.filter(c =>
      Math.sign(c.position.x) === Math.sign(base.position.x) &&
      Math.abs(c.position.z - base.position.z) < 0.01);
    const voltear = () => grupo.forEach(c => { c.scale.x *= -1; });
    voltear();
    return { desactivar: voltear };
  },
};

// ---------------------------------------------------------------------
// 9. Una sección de la pared "respira"
// ---------------------------------------------------------------------
const SITIOS_PARED = [             // tramos de pared libres de puertas, carteles y bancas
  { lado: -1, z: 1 },
  { lado: -1, z: 6 },
  { lado:  1, z: -1 },
  { lado:  1, z: -9 },
  { lado:  1, z: 11.5 },
];

const paredRespira = {
  id: 'pared_respira',
  nombre: 'Una sección de la pared respira',
  activar({ pasillo, dims }) {
    const sitio = elegir(SITIOS_PARED);
    // Tramo de pared que hay justo ahí (alto 2.7 m): de él se copia el material
    const tramo = pasillo.children.find(o =>
      o.isMesh && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.height === 2.7 &&
      Math.sign(o.position.x) === sitio.lado &&
      Math.abs(o.position.z - sitio.z) <= o.geometry.parameters.width / 2);
    if (!tramo) return null;

    // Parche de pared con muchos vértices, pegado a la pared (4 mm delante para no parpadear)
    const AN = 2.4, AL = 2.2, ALTURA = 0.10;
    const geo = new THREE.PlaneGeometry(AN, AL, 30, 22);
    const n = geo.attributes.position.count;
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    const mat = tramo.material.clone();
    mat.vertexColors = true;
    mat.polygonOffset = true; mat.polygonOffsetFactor = -1; mat.polygonOffsetUnits = -1;
    const parche = new THREE.Mesh(geo, mat);
    parche.position.set(sitio.lado * (dims.ANCHO / 2 - 0.004), 1.55, sitio.z);
    parche.rotation.y = -sitio.lado * Math.PI / 2;
    pasillo.add(parche);

    const pos = geo.attributes.position, col = geo.attributes.color;
    let t0 = null;
    return {
      actualizar(dt, t) {
        if (t0 === null) t0 = t;
        const rampa = Math.min(1, (t - t0) / 1.5);                  // arranca de a poco, sin "saltar"
        const f = (0.5 + 0.5 * Math.sin(t * 1.6)) * rampa;          // 0 = exhala, 1 = inhala
        for (let i = 0; i < n; i++) {
          const u = pos.getX(i) / (AN / 2), v = pos.getY(i) / (AL / 2);
          // abultamiento suave que vale 0 en los bordes: se funde con la pared
          const bulto = (0.5 + 0.5 * Math.cos(Math.PI * u)) * (0.5 + 0.5 * Math.cos(Math.PI * v));
          pos.setZ(i, ALTURA * f * bulto);
          const k = f * bulto;                                      // al inflarse se enrojece un poco
          col.setXYZ(i, 1 - 0.04 * k, 1 - 0.14 * k, 1 - 0.14 * k);
        }
        pos.needsUpdate = true;
        col.needsUpdate = true;
        geo.computeVertexNormals();                                 // para que la luz marque el relieve
      },
      desactivar() { parche.removeFromParent(); geo.dispose(); mat.dispose(); },
    };
  },
};

// ---------------------------------------------------------------------
// 10. Un cartel se mueve sin que haya viento
// ---------------------------------------------------------------------
const cartelSinViento = {
  id: 'cartel_sin_viento',
  nombre: 'Un cartel se mueve sin viento',
  activar({ buscar }) {
    const cartel = elegir(buscar('cartel').filter(c => c.geometry.parameters.height > 0.4));
    if (!cartel) return null;
    const padre = cartel.parent;
    const dentro = -Math.sign(cartel.position.x);                    // hacia el centro del pasillo
    const alto = cartel.geometry.parameters.height;
    const guardado = [cartel.position.clone(), cartel.quaternion.clone(), cartel.scale.clone()];

    // Cuelga de su borde de arriba, como un papel pegado solo por ahí
    const pivote = new THREE.Group();
    pivote.position.set(cartel.position.x, cartel.position.y + alto / 2, cartel.position.z);
    padre.add(pivote);
    pivote.attach(cartel);

    const fase = Math.random() * 6;
    return {
      actualizar(dt, t) {
        const s = t + fase;
        pivote.rotation.x = 0.10 * Math.sin(s * 1.9) + 0.04 * Math.sin(s * 4.3);   // vaivén
        pivote.rotation.z = dentro * (0.14 + 0.12 * Math.sin(s * 1.3));            // abajo se despega de la pared
      },
      desactivar() {
        padre.add(cartel);
        cartel.position.copy(guardado[0]);
        cartel.quaternion.copy(guardado[1]);
        cartel.scale.copy(guardado[2]);
        pivote.removeFromParent();
      },
    };
  },
};

// ---------------------------------------------------------------------
// 11. Una sombra se mueve hacia la luz en vez de alejarse de ella
//     (necesita jss/sombras.js, ver pasos 1 y 2)
// ---------------------------------------------------------------------
const sombraContrariaALaLuz = {
  id: 'sombra_contraria_luz',
  nombre: 'Una sombra se mueve hacia la luz',
  activar({ buscar }) {
    const objetos = [...buscar('banco'), ...buscar('tacho')].filter(o => o.visible && o.userData.sombra);
    const objeto = elegir(objetos);
    if (!objeto) return null;
    const { mesh, dir, reposo } = objeto.userData.sombra;
    return {
      actualizar(dt, t) {
        const d = 0.55 + 0.3 * Math.sin(t * 1.4);                    // va y viene, siempre del lado de la luz
        mesh.position.set(-dir[0] * d, reposo.y, -dir[1] * d);
      },
      desactivar() { mesh.position.copy(reposo); },
    };
  },
};

// ---------------------------------------------------------------------
// 12. La persona que transita es más pequeña de lo normal
// ---------------------------------------------------------------------
const personaPequena = {
  id: 'persona_pequena',
  nombre: 'La persona que transita es más pequeña',
  activar({ gente }) {
    const p = gente && gente.principal;
    if (!p) return null;
    p.raiz.scale.setScalar(0.85);                        // de 1.62 m a ~1.17 m
    return { desactivar() { p.raiz.scale.setScalar(1); } };
  },
};

// ---------------------------------------------------------------------
// 13. La persona que transita no tiene rostro
// ---------------------------------------------------------------------
const personaSinRostro = {
  id: 'persona_sin_rostro',
  nombre: 'La persona que transita no tiene rostro',
  activar({ gente }) {
    const p = gente && gente.principal;
    if (!p || !p.cara) return null;
    const original = p.cara.material;
    const lisa = original.clone();                        // misma cabeza, pero sin ojos, boca ni cejas
    lisa.map = null;
    lisa.color.set(0xfbdcc3);                             // color de piel
    lisa.needsUpdate = true;
    p.cara.material = lisa;
    return { desactivar() { p.cara.material = original; lisa.dispose(); } };
  },
};

// ---------------------------------------------------------------------
// 14. Una persona aparece repetida varias veces
// ---------------------------------------------------------------------
const personaRepetida = {
  id: 'persona_repetida',
  nombre: 'Una persona aparece repetida varias veces',
  activar({ gente, pasillo }) {
    const p = gente && gente.principal;
    if (!p) return null;
    // Copias idénticas, en la misma pose, repartidas a lo largo del mismo carril
    const copias = [-4, 4].map(desfase => {
      const c = gente.crearEstudiante();
      c.mixer.setTime(p.mixer.time);
      pasillo.add(c.raiz);
      return { ...c, desfase };
    });
    const colocar = () => {
      for (const c of copias) {
        const z = p.raiz.position.z + c.desfase;
        c.raiz.position.set(p.raiz.position.x, 0, z);
        c.raiz.visible = z > -19 && z < 19;               // no se asoman fuera del pasillo
      }
    };
    colocar();                                            // ya bien puestas desde el primer cuadro
    return {
      actualizar(dt) { colocar(); if (!p.quieta) for (const c of copias) c.mixer.update(dt); },
      desactivar() { for (const c of copias) { c.mixer.stopAllAction(); c.raiz.removeFromParent(); } },
    };
  },
};

// ---------------------------------------------------------------------
// 15. Aparece una figura misteriosa al fondo del pasillo
// ---------------------------------------------------------------------
const figuraAlFondo = {
  id: 'figura_al_fondo',
  nombre: 'Una figura misteriosa al fondo del pasillo',
  activar({ gente, pasillo }) {
    const figura = gente && gente.crearManiqui();
    if (!figura) return null;
    figura.position.set(-0.5, 0, -22.2);                // junto a la salida, contra la luz del fondo
    pasillo.add(figura);
    return { desactivar() { figura.removeFromParent(); } };
  },
};

// ---------------------------------------------------------------------
// 16. El tacho de basura tiene ojos adentro
// ---------------------------------------------------------------------
const tachoConOjos = {
  id: 'tacho_con_ojos',
  nombre: 'El tacho de basura tiene ojos adentro',
  activar({ buscar, gente }) {
    const tacho = buscar('tacho')[0];
    const ojos = gente && gente.crearOjos();
    if (!tacho || !ojos) return null;

    // El tacho tiene varios cilindros: el cuerpo es el más alto y la tapa el más delgado
    const cilindros = tacho.children
      .filter(c => c.geometry && c.geometry.type === 'CylinderGeometry')
      .sort((a, b) => b.geometry.parameters.height - a.geometry.parameters.height);
    if (cilindros.length < 2) return null;
    const cuerpo = cilindros[0], tapa = cilindros[cilindros.length - 1];
    const r = cuerpo.geometry.parameters.radiusTop;
    const techo = cuerpo.position.y + cuerpo.geometry.parameters.height / 2;
    const dentro = -Math.sign(tacho.position.x);          // lado del pasillo
    const HUECO = 0.14;

    // La tapa se levanta y el hueco se rellena de negro; los ojos asoman de esa oscuridad
    const alturaTapa = tapa.position.y;
    tapa.position.y = alturaTapa + HUECO;
    const banda = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, HUECO, 28),
      new THREE.MeshBasicMaterial({ color: 0x020202 }));
    banda.position.y = techo + HUECO / 2;
    ojos.position.set(dentro * (r - 0.01), techo + HUECO / 2, 0);
    ojos.rotation.y = -dentro * Math.PI / 2;              // el iris de este modelo mira hacia -z
    tacho.add(banda, ojos);

    return {
      desactivar() {
        tapa.position.y = alturaTapa;
        banda.removeFromParent(); banda.geometry.dispose(); banda.material.dispose();
        ojos.removeFromParent();
      },
    };
  },
};

// =====================================================================
//  ANOMALÍAS CON IMÁGENES ALTERADAS
//  Las imágenes van en assets/ (cartel_salida_anomalia.png, etc.). Cambian
//  la textura de un objeto que ya existe; al terminar la ronda se devuelve
//  la original. Si falta una imagen, la ronda queda normal.
// =====================================================================
const IMAGENES_ALTERADAS = {
  salida:    'assets/cartel_salida_anomalia.png',
  capacidad: 'assets/cartel_capacidad_anomalia.png',
  bano:      'assets/cartel_bano_mujeres_anomalia.png',
  roja:      'assets/maquina_roja_anomalia.png',
  snacks:    'assets/maquina_snacks_anomalia.png',
};

const cargadorFotos = new THREE.TextureLoader();
const fotosAlteradas = {};                      // ruta -> textura

function foto(ruta) {
  if (!fotosAlteradas[ruta]) {
    fotosAlteradas[ruta] = cargadorFotos.load(
      ruta,
      t => { t.colorSpace = THREE.SRGBColorSpace; },
      undefined,
      () => console.warn('[anomalías] No se encontró la imagen:', ruta));
  }
  return fotosAlteradas[ruta];
}
Object.values(IMAGENES_ALTERADAS).forEach(foto);   // se descargan al abrir el juego, no a mitad de ronda

// Materiales del pasillo cuya textura viene de un archivo (p. ej. 'cartel_salida.jpeg').
// zMenorQue: solo los que están más al fondo que esa z (el fondo del pasillo es z negativa).
function materialesDe(pasillo, archivo, { zMenorQue = Infinity } = {}) {
  const encontrados = new Set();
  const v = new THREE.Vector3();
  pasillo.traverse(o => {
    if (!o.isMesh) return;
    o.getWorldPosition(v);
    if (v.z >= zMenorQue) return;
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
      const src = m.map && m.map.image && m.map.image.src;
      if (src && src.endsWith('/' + archivo)) encontrados.add(m);
    }
  });
  return [...encontrados];
}

// Cambia la textura de esos materiales; devuelve { desactivar } o null si no se pudo
function cambiarFoto(materiales, ruta) {
  const nueva = foto(ruta);
  if (!materiales.length || !nueva.image) return null;      // sin material, o la imagen no está
  const originales = materiales.map(m => m.map);
  materiales.forEach(m => { m.map = nueva; });
  return { desactivar() { materiales.forEach((m, i) => { m.map = originales[i]; }); } };
}

// ---------------------------------------------------------------------
// 17. Las máquinas expendedoras muestran productos extraños (las dos a la vez)
// ---------------------------------------------------------------------
const maquinasExtranas = {
  id: 'maquinas_extranas',
  nombre: 'Las máquinas expendedoras muestran productos extraños',
  activar({ pasillo }) {
    const roja = cambiarFoto(materialesDe(pasillo, 'maquina_roja.jpg'), IMAGENES_ALTERADAS.roja);
    const snacks = cambiarFoto(materialesDe(pasillo, 'maquina_snacks.jpg'), IMAGENES_ALTERADAS.snacks);
    if (!roja || !snacks) {                                 // o cambian las dos, o ninguna
      if (roja) roja.desactivar();
      if (snacks) snacks.desactivar();
      return null;
    }
    return { desactivar() { roja.desactivar(); snacks.desactivar(); } };
  },
};

// ---------------------------------------------------------------------
// 18. El cartel de salida muestra un ojo
// ---------------------------------------------------------------------
const cartelSalidaOjo = {
  id: 'cartel_salida_ojo',
  nombre: 'El cartel de salida muestra un ojo',
  activar({ pasillo }) {
    // Solo el del fondo (z < 0), el que el jugador ve venir de frente
    return cambiarFoto(materialesDe(pasillo, 'cartel_salida.jpeg', { zMenorQue: 0 }), IMAGENES_ALTERADAS.salida);
  },
};

// ---------------------------------------------------------------------
// 19. El cartel de capacidad del ascensor cambia (67 personas)
//     Está junto al ascensor, en el extremo del inicio: queda a la espalda del jugador
// ---------------------------------------------------------------------
const cartelCapacidadAlterado = {
  id: 'cartel_capacidad_alterado',
  nombre: 'El cartel de capacidad del ascensor cambia',
  activar({ pasillo }) {
    return cambiarFoto(materialesDe(pasillo, 'cartel_capacidad.jpeg'), IMAGENES_ALTERADAS.capacidad);
  },
};

// ---------------------------------------------------------------------
// 20. El cartel del baño de mujeres dice "MIRA ATRAS TUYO"
// ---------------------------------------------------------------------
const cartelBanoMiraAtras = {
  id: 'cartel_bano_mira_atras',
  nombre: 'El cartel del baño de mujeres dice "MIRA ATRAS TUYO"',
  activar({ pasillo }) {
    return cambiarFoto(materialesDe(pasillo, 'cartel_bano_mujeres.jpeg'), IMAGENES_ALTERADAS.bano);
  },
};

const tachoMovido = {
  id: 'tacho_movido',
  nombre: 'El tacho de basura está movido de lugar',
  activar({ buscar }) {
    const tacho = buscar('tacho')[0];
    if (!tacho) return null;
    const dentro = -Math.sign(tacho.position.x);              // hacia el centro del pasillo
    const dx = dentro * 0.22;                                 // se separa un poco de la pared
    const dz = (Math.random() < 0.5 ? -1 : 1) * 0.45;         // y se corre a lo largo del pasillo
    const original = tacho.position.clone();
    tacho.position.x += dx;
    tacho.position.z += dz;

    // Si el tacho es sólido, su caja de colisión se mueve con él
    const caja = tacho.userData.caja;
    const cajaOriginal = caja && [caja.min.clone(), caja.max.clone()];
    if (caja) caja.translate(new THREE.Vector3(dx, 0, dz));

    return {
      desactivar() {
        tacho.position.copy(original);
        if (caja) { caja.min.copy(cajaOriginal[0]); caja.max.copy(cajaOriginal[1]); }
      },
    };
  },
};

// Lista que lee el gameManager. Para sumar una anomalía nueva, agrégala aquí.
export const ANOMALIAS = [
  // fáciles
  bancaDesaparece,
  puertaExtra,
  pasilloLlenoDePuertas,
  cartelesIntercambiados,
  sombraHumana,
  puertaEntreabierta,
  puertaDesaparece,
  senalSalidaInvertida,
  cartelReflejado,
  // intermedias
  paredRespira,
  cartelSinViento,
  sombraContrariaALaLuz,
  // con modelos
  personaPequena,
  personaSinRostro,
  personaRepetida,
  figuraAlFondo,
  tachoConOjos,
  // con imágenes alteradas
  maquinasExtranas,
  cartelSalidaOjo,
  cartelCapacidadAlterado,
  cartelBanoMiraAtras,
  tachoMovido,
];
