import * as THREE from 'three';

//  NICHO DE LOS BAÑOS
export const NICHO = {
  lado: -1,     // -1 = pared IZQUIERDA, 1 = pared derecha (mirando hacia el fondo)
  zc: -9,       // centro del nicho a lo largo del pasillo (+20 inicio, -20 fondo)
  largo: 4.5,   // ancho de la entrada del nicho (a lo largo del pasillo)
  prof: 2,      // cuánto entra hacia adentro de la pared
  alto: 2.6,    // altura del techo del nicho (más bajo que el del pasillo)
};

const z0 = NICHO.zc - NICHO.largo / 2;   // borde del nicho hacia el fondo
const z1 = NICHO.zc + NICHO.largo / 2;   // borde del nicho hacia el inicio

// Devuelve los tramos [desde, hasta] de pared que SÍ existen en cada lado.
// La pared del nicho queda partida en dos, con el hueco en medio.
export function tramosPared(lado, LARGO) {
  if (lado === NICHO.lado) return [[-LARGO / 2, z0], [z1, LARGO / 2]];
  return [[-LARGO / 2, LARGO / 2]];
}

// Piso de loseta terracota
function texturaTerracota(repX, repY) {
  const px = 64, n = 4;
  const c = document.createElement('canvas');
  c.width = c.height = px * n;
  const g = c.getContext('2d');
  for (let f = 0; f < n; f++) {
    for (let k = 0; k < n; k++) {
      const v = Math.floor(Math.random() * 14);
      g.fillStyle = `rgb(${186 + v}, ${100 + v}, ${60 + v})`;
      g.fillRect(k * px, f * px, px, px);
      g.strokeStyle = '#7d4a30';
      g.lineWidth = 2;
      g.strokeRect(k * px, f * px, px, px);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(repX, repY);
  return t;
}

// Falso cielo: placas blancas con juntas y puntitos
function texturaFalsoCielo(repX, repY) {
  const px = 128, n = 2, size = px * n;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#ece9e2';
  g.fillRect(0, 0, size, size);
  g.fillStyle = 'rgba(120, 115, 105, 0.35)';
  for (let i = 0; i < 500; i++) {
    g.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }
  g.strokeStyle = '#a9a496';
  g.lineWidth = 4;
  for (let f = 0; f < n; f++) {
    for (let k = 0; k < n; k++) g.strokeRect(k * px, f * px, px, px);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(repX, repY);
  return t;
}

export function crearNicho(pasillo, { ANCHO, ALTO }) {
  const nicho = new THREE.Group();
  nicho.name = 'nicho';
  pasillo.add(nicho);

  const { prof, largo, alto: NH, zc } = NICHO;
  const s = NICHO.lado;            // -1 izquierda, 1 derecha
  const xP = s * ANCHO / 2;        // x de la pared donde está el nicho
  const xC = xP + s * prof / 2;    // x del centro del nicho
  const xF = xP + s * prof;        // x del fondo del nicho

  const matPared = new THREE.MeshStandardMaterial({ color: 0xdedbe6 });
  const matPiso  = new THREE.MeshStandardMaterial({
    map: texturaTerracota(prof / 1.6, largo / 1.6), roughness: 0.6
  });
  const matTecho = new THREE.MeshStandardMaterial({
    map: texturaFalsoCielo(prof / 1.2, largo / 1.2)
  });

  const add = (geo, mat, pos, rot = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.rotation.set(...rot);
    nicho.add(m);
    return m;
  };

  // Piso terracota y techo bajo
  add(new THREE.PlaneGeometry(prof, largo), matPiso,  [xC, 0, zc],  [-Math.PI / 2, 0, 0]);
  add(new THREE.PlaneGeometry(prof, largo), matTecho, [xC, NH, zc], [ Math.PI / 2, 0, 0]);

  // Pared del fondo y las dos paredes laterales del nicho
  add(new THREE.PlaneGeometry(largo, NH), matPared, [xF, NH / 2, zc], [0, -s * Math.PI / 2, 0]);
  add(new THREE.PlaneGeometry(prof, NH),  matPared, [xC, NH / 2, z0]);
  add(new THREE.PlaneGeometry(prof, NH),  matPared, [xC, NH / 2, z1], [0, Math.PI, 0]);

  // Dintel: la viga de pared sobre la entrada (tapa también las ventanas altas en esa zona)
  add(new THREE.BoxGeometry(0.2, ALTO - NH, largo), matPared,
      [xP - s * 0.1, NH + (ALTO - NH) / 2, zc]);

  // Una luz propia dentro del nicho
  const luz = new THREE.PointLight(0xfff0dc, 6, 8);
  luz.position.set(xC, NH - 0.3, zc);
  nicho.add(luz);

  // Zona por donde el jugador puede caminar: entra al nicho
  const m = 0.3;                      // margen para no pegarse a las paredes
  const xa = xF - s * m;              // límite cerca del fondo del nicho
  const xb = xP - s * 0.5;            // se mete 0.5 m al pasillo para que las zonas se unan
  const zonas = pasillo.userData.zonasCaminables = pasillo.userData.zonasCaminables || [];
  zonas.push({ x0: Math.min(xa, xb), x1: Math.max(xa, xb), z0: z0 + m, z1: z1 - m });
  return nicho;
}