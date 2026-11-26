import * as THREE from 'three';
import { material, FOTOS } from './detalles.js';

// ---------------------------------------------------------------
//  EXTREMO DEL PASILLO: pared con puerta de escalera + mini terraza
//  El molde se construye mirando hacia el FONDO (z negativo).
//  El extremo del INICIO es el mismo molde girado 180°.
// ---------------------------------------------------------------
export const EXTREMO = {
  terrazaX0: -2.4,   // borde izquierdo de la terraza (mirando hacia el fondo)
  terrazaX1: 0.9,    // borde derecho de la terraza
  terrazaProf: 3.5,  // cuánto entra la terraza más allá de la pared del fondo
  alto: 2.7,         // altura del hueco de la terraza y de su techo
  puertaX: 2.0,      // centro de la puerta de escalera
  puertaAncho: 1.1,  // ancho de la hoja de la puerta
  puertaAlto: 2.1,   // alto de la hoja de la puerta
};

// Piso de loseta beige
function texturaLoseta(repX, repY) {
  const px = 64, n = 4; 
  const c = document.createElement('canvas');
  c.width = c.height = px * n;
  const g = c.getContext('2d');
  g.fillStyle = '#d6cab2';
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#9a8f7c';
  g.lineWidth = 2;
  for (let f = 0; f < n; f++) {
    for (let k = 0; k < n; k++) g.strokeRect(k * px, f * px, px, px);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(repX, repY);
  return t;
}

// Cartelito con texto (cortafuego, empuje, salida luminosa...)
function texturaCartelito(lineas, fondo, color, w = 256, h = 128) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = fondo;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = color;
  g.lineWidth = 6;
  g.strokeRect(5, 5, w - 10, h - 10);
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let px = Math.floor(h / (lineas.length + 1));
  do {
    g.font = `bold ${px}px Arial`;
    px -= 2;
  } while (px > 8 && lineas.some(t => g.measureText(t).width > w - 24));
  lineas.forEach((txt, i) => g.fillText(txt, w / 2, (h / (lineas.length + 1)) * (i + 1)));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function crearExtremo(pasillo, { ANCHO, ALTO, LARGO }, { extremo = 'fondo', lateral = 'maquinas' } = {}) {
  const { terrazaX0: xL, terrazaX1: xR, terrazaProf: DP, alto: HT,
          puertaX, puertaAncho, puertaAlto } = EXTREMO;
  const ZF = -LARGO / 2;                 // pared del fondo
  const WA = xR - xL;                    // ancho de la terraza
  const xA = (xL + xR) / 2;              // centro de la terraza
  const xP = ANCHO / 2;                  // paredes laterales del pasillo
  const huecoAncho = puertaAncho + 0.3;  // hueco de la puerta en la pared
  const huecoAlto = puertaAlto + 0.15;
  const xD0 = puertaX - huecoAncho / 2;
  const xD1 = puertaX + huecoAncho / 2;

  const g = new THREE.Group();
  g.name = 'extremo-' + extremo;
  const solidos = [];                    // objetos que bloquean el paso

  const add = (geo, mat, pos, rot = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.rotation.set(...rot);
    g.add(m);
    return m;
  };

  // ---------- Materiales ----------
  const matPared    = new THREE.MeshStandardMaterial({ color: 0xd8d4e0 });
  const matLateral  = new THREE.MeshStandardMaterial({ color: 0xe9e7ef });
  const matTecho    = new THREE.MeshStandardMaterial({ color: 0xf2f2f2 });
  const matPiso     = new THREE.MeshStandardMaterial({
    map: texturaLoseta(WA / 2.4, DP / 2.4), roughness: 0.6
  });
  const matNegro    = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.5 });
  const matMarco    = new THREE.MeshStandardMaterial({ color: 0x55585c });
  const matHoja = new THREE.MeshStandardMaterial({ color: 0x9ba3ab, metalness: 0, roughness: 0.6 });
  const matMetal    = new THREE.MeshStandardMaterial({ color: 0x8b9096, metalness: 0.6, roughness: 0.4 });
  const matLampara  = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const matCartelSalida = material(0x2e8b57, FOTOS.cartelSalida);
  const matCortafuego = material(0xf1d6d6, FOTOS.cartelCortafuego);
  const matEmpuje     = material(0xeef2ea, FOTOS.cartelEmpuje);
  const matSalidaLuz = new THREE.MeshStandardMaterial({
    map: texturaCartelito(['SALIDA >'], '#e9f1e4', '#2f9e5b', 256, 96),
    emissive: 0x335533, emissiveIntensity: 0.4
  });
  const matGrisCaja = new THREE.MeshStandardMaterial({ color: 0x8e9298 });
  const matAscensor   = material(0x9a9fa3, FOTOS.ascensor, { metalness: 0.3 });
  const matMarcoAsc   = new THREE.MeshStandardMaterial({ color: 0x6e7176 });
  const matCartelCap  = material(0x1f3a8a, FOTOS.cartelCapacidad);

  // ---------- Pared del fondo, en 5 tramos con sus huecos ----------
  const pared = (x0, x1, y0, y1) =>
    add(new THREE.PlaneGeometry(x1 - x0, y1 - y0), matPared,
        [(x0 + x1) / 2, (y0 + y1) / 2, ZF]);

  pared(-xP, xL, 0, ALTO);          // pilar izquierdo
  pared(xL, xR, HT, ALTO);          // dintel sobre la terraza
  pared(xR, xD0, 0, ALTO);          // pilar entre la terraza y la puerta
  pared(xD0, xD1, huecoAlto, ALTO); // sobre la puerta
  pared(xD1, xP, 0, ALTO);          // pilar derecho

  // ---------- Terraza: piso, techo, paredes laterales, baranda ----------
  add(new THREE.PlaneGeometry(WA, DP), matPiso,  [xA, 0,  ZF - DP / 2], [-Math.PI / 2, 0, 0]);
  add(new THREE.PlaneGeometry(WA, DP), matTecho, [xA, HT, ZF - DP / 2], [ Math.PI / 2, 0, 0]);
  add(new THREE.PlaneGeometry(DP, HT), matLateral, [xL, HT / 2, ZF - DP / 2], [0,  Math.PI / 2, 0]);
  add(new THREE.PlaneGeometry(DP, HT), matLateral, [xR, HT / 2, ZF - DP / 2], [0, -Math.PI / 2, 0]);

  const zB = ZF - DP;                                   // posición de la baranda
  for (const y of [0.3, 0.55, 0.8, 1.05]) {
    add(new THREE.BoxGeometry(WA, 0.04, 0.04), matNegro, [xA, y, zB]);
  }
  for (const x of [xL + 0.03, xA, xR - 0.03]) {
    add(new THREE.BoxGeometry(0.05, 1.08, 0.05), matNegro, [x, 0.54, zB]);
  }

  // Luz redonda del techo de la terraza + una luz propia
  add(new THREE.CircleGeometry(0.22, 24), matLampara,
      [xA, HT - 0.01, ZF - DP / 2], [Math.PI / 2, 0, 0]);
  const luz = new THREE.PointLight(0xfff4e0, 8, 10);
  luz.position.set(xA, HT - 0.3, ZF - DP / 2);
  g.add(luz);

  // ---------- Puerta de la escalera (gris, cerrada) ----------
  add(new THREE.BoxGeometry(huecoAncho, huecoAlto, 0.12), matMarco,
      [puertaX, huecoAlto / 2, ZF - 0.02]);
  const hoja = add(new THREE.BoxGeometry(puertaAncho, puertaAlto, 0.06), matHoja,
      [puertaX, puertaAlto / 2, ZF + 0.05]);
  add(new THREE.BoxGeometry(0.7, 0.05, 0.05), matMetal, [puertaX, 1.0, ZF + 0.11]);   // barra para empujar
  add(new THREE.PlaneGeometry(0.5, 0.34), matCartelSalida, [puertaX, 2.45, ZF + 0.045]);
  add(new THREE.PlaneGeometry(0.5, 0.34), matCartelSalida, [puertaX, 2.45, ZF + 0.045]);
  
  //Carteles de la puerta: cortafuego y empuje
  const cw = 0.25, ch = 0.44;           // ancho y alto de cada cartel
  const sep = 0.06;                     // separación entre ambos
  const dx = cw / 2 + sep / 2;          // cuánto se aleja cada uno del centro
  add(new THREE.PlaneGeometry(cw, ch), matCortafuego, [puertaX - dx, 1.5, ZF + 0.085]);   // izquierda
  add(new THREE.PlaneGeometry(cw, ch), matEmpuje,     [puertaX + dx, 1.5, ZF + 0.085]);   // derecha

  // Cartel luminoso colgante "SALIDA >" (sobre el pilar entre terraza y puerta)
  const xCol = (xR + xD0) / 2;
  add(new THREE.CylinderGeometry(0.01, 0.01, 0.35, 8), matMetal, [xCol, ALTO - 0.175, ZF + 0.35]);
  const colgante = add(new THREE.BoxGeometry(0.6, 0.22, 0.08),
      [matGrisCaja, matGrisCaja, matGrisCaja, matGrisCaja, matSalidaLuz, matSalidaLuz],
      [xCol, ALTO - 0.46, ZF + 0.35]);
  colgante.userData.tipo = 'senal_salida';

  // ---------- Pared lateral de la terraza: máquinas o ascensor ----------
  if (lateral === 'maquinas') {
    const rojo   = new THREE.MeshStandardMaterial({ color: 0xb3191f, roughness: 0.4 });
    const negro  = new THREE.MeshStandardMaterial({ color: 0x1f1f22, roughness: 0.5 });
    const fotoRoja   = material(0xb3191f, FOTOS.maquinaRoja);
    const fotoSnacks = material(0x2a2a2e, FOTOS.maquinaSnacks);

    // Caja con la foto en la cara que mira al pasillo (+z), de perfil
    // Orden de caras en BoxGeometry: [+x, -x, +y, -y, +z, -z]
    const maquina = (zCentro, caras) => {
      const w = 0.85, h = 1.85, l = 0.9;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), caras);
      m.position.set(xL + w / 2 + 0.03, h / 2, zCentro);
      g.add(m);
      solidos.push(m);
      return m;
    };
    
    maquina(ZF - 0.6, [fotoRoja,   rojo,  rojo,  rojo,  rojo,  rojo]);   // Maquina de gaseosas
    maquina(ZF - 1.6, [fotoSnacks, negro, negro, negro, negro, negro]);  // Maquina de snacks

  } else if (lateral === 'ascensor') {
    const zA = ZF - 1.9;   // centro del ascensor a lo largo de la terraza
    add(new THREE.BoxGeometry(0.06, 2.45, 1.65), matMarcoAsc, [xL + 0.03, 1.225, zA]);                     // marco
    add(new THREE.PlaneGeometry(1.4, 2.3), matAscensor, [xL + 0.07, 1.15, zA], [0, Math.PI / 2, 0]);       // puertas (tu foto)
    add(new THREE.PlaneGeometry(0.4, 0.6), matCartelCap, [xL + 0.02, 1.3, ZF - 0.7], [0, Math.PI / 2, 0]); // cartel de capacidad
  }

  // ---------- Colocar el molde: el inicio es el fondo girado 180° ----------
  if (extremo === 'inicio') g.rotation.y = Math.PI;
  pasillo.add(g);
  g.updateMatrixWorld(true);

  const colisiones = pasillo.userData.colisiones = pasillo.userData.colisiones || [];
  for (const s of solidos) colisiones.push(new THREE.Box3().setFromObject(s));

  // Zona caminable de la terraza (el inicio es el fondo girado)
  const zt = { x0: xL + 0.3, x1: xR - 0.3, z0: ZF - DP + 0.4, z1: ZF + 0.6 };
  const zonas = pasillo.userData.zonasCaminables = pasillo.userData.zonasCaminables || [];
  zonas.push(extremo === 'fondo' ? zt : { x0: -zt.x1, x1: -zt.x0, z0: -zt.z1, z1: -zt.z0 });

  // Punto de conexión para la escalera (detrás de esta puerta)
  const signo = extremo === 'fondo' ? 1 : -1;
  pasillo.userData.puertasEscalera = pasillo.userData.puertasEscalera || {};
  pasillo.userData.puertasEscalera[extremo] = {
    x: signo * puertaX,       // centro de la puerta
    z: signo * ZF,            // plano de la pared
    mira: signo,              // hacia dónde mira la puerta: +1 = hacia +z, -1 = hacia -z
    hoja,                     // la hoja
  };

  return g;
}