import * as THREE from 'three';
import { NICHO } from './nicho_baños.js';

export const FOTOS = {
  puertaAula:      'assets/puerta_aula.jpg',
  puertaBano:      'assets/puerta_bano.jpg',
  ascensor:        'assets/ascensor.jpeg',
  cartelAula:      'assets/cartel_aula.jpeg',
  cartelBano:      'assets/cartel_bano.jpeg',
  cartelBanoMujeres:'assets/cartel_bano_mujeres.jpeg',
  maquinaRoja:     'assets/maquina_roja.jpg',
  maquinaSnacks:    'assets/maquina_snacks.jpg',
  cartelCortafuego: 'assets/cartel_cortafuego.jpg',
  cartelEmpuje:     'assets/cartel_empuje.jpg',
  cartelAforo:     'assets/cartel_aforo.jpeg',
  cartelCapacidad: 'assets/cartel_capacidad.jpeg',
  cartelSalida:    'assets/cartel_salida.jpeg',
  cartelB302: 'assets/cartel_aula_b302.jpeg',
  cartelB303: 'assets/cartel_aula_b303.jpeg',
  cartelB304: 'assets/cartel_aula_b304.jpeg',
  cartelB305: 'assets/cartel_aula_b305.jpeg',
  cartelB306: 'assets/cartel_aula_b306.jpeg',
  cartelB307: 'assets/cartel_aula_b307.jpeg',
};

const loader = new THREE.TextureLoader();

export function material(color, ruta, extra = {}) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
  if (ruta) {
    loader.load(
      ruta,
      tex => {
        tex.colorSpace = THREE.SRGBColorSpace;
        mat.map = tex;
        mat.color.set(0xffffff);
        mat.needsUpdate = true;
      },
      undefined,
      () => console.warn('No se encontró la imagen:', ruta)
    );
  }
  return mat;
}

// Texto amarillo del tacho
function texturaTacho() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 330;
  const g = c.getContext('2d');
  g.fillStyle = '#e3a82b';
  g.textAlign = 'center';
  const lineas = [['RESIDUOS', 30, 120], ['NO', 30, 165], ['APROVECHABLES', 24, 210]];
  for (const [txt, px, y] of lineas) {
    g.font = `bold ${px}px Arial`;
    g.fillText(txt, 128, y);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Puerta gris del tablero eléctrico con su cartel de riesgo 
function texturaTablero() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 540;
  const g = c.getContext('2d');
  g.fillStyle = '#a3a6ab';               // puerta gris
  g.fillRect(0, 0, 256, 540);
  g.strokeStyle = '#74777d';             // borde hundido
  g.lineWidth = 8;
  g.strokeRect(18, 18, 220, 504);

  g.fillStyle = '#f4f4f0';               // cartel blanco
  g.fillRect(70, 150, 116, 150);
  g.strokeStyle = '#222';
  g.lineWidth = 3;
  g.strokeRect(70, 150, 116, 150);

  g.beginPath();                         // triángulo de advertencia
  g.moveTo(128, 162); g.lineTo(172, 232); g.lineTo(84, 232); g.closePath();
  g.stroke();

  g.fillStyle = '#222';                  // rayo
  g.beginPath();
  g.moveTo(132, 178); g.lineTo(114, 212); g.lineTo(127, 212);
  g.lineTo(122, 228); g.lineTo(144, 196); g.lineTo(131, 196); g.closePath();
  g.fill();

  g.textAlign = 'center';
  g.font = 'bold 14px Arial';
  g.fillText('ATENCIÓN', 128, 256);
  g.font = '11px Arial';
  g.fillText('RIESGO ELÉCTRICO', 128, 276);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function crearDetalles(pasillo, { ANCHO, ALTO, LARGO }) {
  const detalles = new THREE.Group();
  detalles.name = 'detalles';
  pasillo.add(detalles);

    // Lista de objetos sólidos que el jugador no puede atravesar.Colisión
  const colisiones = [];
  pasillo.userData.colisiones = colisiones;
  function hacerSolido(objeto) {
    objeto.updateMatrixWorld(true);
    const caja = new THREE.Box3().setFromObject(objeto);
    objeto.userData.caja = caja;      // las anomalías pueden poner caja.activo = false
    colisiones.push(caja);
  }

  // lado: -1 = pared izquierda, 1 = pared derecha
  const xPared = lado => (lado * ANCHO) / 2;

  // ---------- Materiales ----------
  const matAula    = material(0xa8662f, FOTOS.puertaAula);   // puerta de aula (imagen)
  const matBano    = material(0xc8935a, FOTOS.puertaBano);   // puerta de baño (imagen)
  const matMarco   = new THREE.MeshStandardMaterial({ color: 0x5a3a1e });

  const matSalida  = new THREE.MeshStandardMaterial({ color: 0x7d8187, metalness: 0.4, roughness: 0.5 }); // escalera: solo gris
  const matMarcoS  = new THREE.MeshStandardMaterial({ color: 0x55585c });
  const matMetal   = new THREE.MeshStandardMaterial({ color: 0x8b9096, metalness: 0.6, roughness: 0.4 });

  const matAscensor   = material(0x9a9fa3, FOTOS.ascensor, { metalness: 0.3 });
  const matMarcoAsc   = new THREE.MeshStandardMaterial({ color: 0x6e7176 });
  const matCartelAula = material(0xe0a526, FOTOS.cartelAula);
  const matCartelBano = material(0xe0a526, FOTOS.cartelBano);
  const matCartelAfo  = material(0x2b2f3a, FOTOS.cartelAforo);
  const matCartelCap  = material(0x1f3a8a, FOTOS.cartelCapacidad);
  const matCartelSal  = material(0x2e8b57, FOTOS.cartelSalida);
  const matCartelBanoM = material(0xe0a526, FOTOS.cartelBanoMujeres);
  const matTablero    = new THREE.MeshStandardMaterial({ map: texturaTablero(), roughness: 0.6 });

  // ---------- Pieza base: plano pegado a una pared lateral ----------
  function panel(lado, ancho, alto, y, z, mat, sep = 0.02) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), mat);
    m.position.set(xPared(lado) - lado * sep, y, z);
    m.rotation.y = -lado * Math.PI / 2;
    m.userData.tipo = 'cartel';
    detalles.add(m);
    return m;
  }

function puerta(lado, z, { ancho = 1, alto = 2.1, mat = matAula, ventana = false, manija = false } = {}) {
    const g = new THREE.Group();
    g.position.set(xPared(lado), 0, z);
    const dentro = -lado; // hacia el centro del pasillo

    const marco = new THREE.Mesh(new THREE.BoxGeometry(0.08, alto + 0.08, ancho + 0.1), matMarco);
    marco.position.set(dentro * 0.04, (alto + 0.08) / 2, 0);
    g.add(marco);

    const hoja = new THREE.Mesh(new THREE.BoxGeometry(0.06, alto, ancho), mat);
    hoja.position.set(dentro * 0.07, alto / 2, 0);
    g.add(hoja);

        if (manija) {            
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.4, 0.035), matMetal);
      m.position.set(dentro * 0.12, 1.0, ancho * 0.38);
      g.add(m);
    }

    if (ventana) 
    {
      const v = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.8, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xc7d6d9, transparent: true, opacity: 0.6 })
      );
      v.position.set(dentro * 0.105, alto * 0.55, -ancho * 0.2);
      g.add(v);
    }
    
    g.userData.tipo = 'puerta';
    detalles.add(g);
  }

  // ---------- Ascensor ----------
  function ascensor(lado, z) {
    const dentro = -lado;
    const marco = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.45, 1.65), matMarcoAsc);
    marco.position.set(xPared(lado) + dentro * 0.03, 1.225, z);
    detalles.add(marco);
    panel(lado, 1.4, 2.3, 1.15, z, matAscensor, 0.07);
  }

  // ---------- Puerta de la escalera / salida 
  function puertaSalida() {
    const x = ANCHO * 0.15;
    const zf = -LARGO / 2 + 0.05;

    const marco = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.2, 0.08), matMarcoS);
    marco.position.set(x, 1.1, zf);
    detalles.add(marco);

    const hoja = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 0.06), matSalida);
    hoja.position.set(x, 1.05, zf + 0.05);
    detalles.add(hoja);

    const barra = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.05), matMetal);
    barra.position.set(x, 1.0, zf + 0.11);
    detalles.add(barra);

    const cartel = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.3), matCartelSal);
    cartel.position.set(x, 2.4, zf + 0.04);
    detalles.add(cartel);
    
  }

  // ---------- Tacho de basura ----------
  function tacho(lado, z) {
    const r = 0.22, h = 0.95;
    const g = new THREE.Group();
    g.position.set(xPared(lado) - lado * (r + 0.05), 0, z);

    const cuerpo = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, h, 28),
      new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.55 })
    );
    cuerpo.position.y = h / 2;
    g.add(cuerpo);

    const tapa = new THREE.Mesh(
      new THREE.CylinderGeometry(r + 0.01, r + 0.01, 0.05, 28),
      new THREE.MeshStandardMaterial({ color: 0x2c2c2c })
    );
    tapa.position.y = h + 0.025;
    g.add(tapa);

    // Letrero amarillo curvo, mirando al centro del pasillo
    const centro = -lado * Math.PI / 2, abierto = 1.5;
    const letrero = new THREE.Mesh(
      new THREE.CylinderGeometry(r + 0.002, r + 0.002, 0.4, 28, 1, true, centro - abierto / 2, abierto),
      new THREE.MeshStandardMaterial({ map: texturaTacho(), transparent: true })
    );
    letrero.position.y = 0.35;
    g.add(letrero);

    g.userData.tipo = 'tacho';
    detalles.add(g);
  }

  // ---------- Banco ----------
  function banco(lado, z) {
    const g = new THREE.Group();
    g.position.set(xPared(lado) - lado * 0.3, 0, z);
    const madera = new THREE.MeshStandardMaterial({ color: 0xb07a4a, roughness: 0.6 });
    const metal  = new THREE.MeshStandardMaterial({ color: 0x6b7075, metalness: 0.5, roughness: 0.5 });

    const asiento = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 1.4), madera);
    asiento.position.y = 0.45;
    g.add(asiento);

    for (const dz of [-0.6, 0.6]) {
      for (const dx of [-0.18, 0.18]) {
        const pata = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.43, 0.04), metal);
        pata.position.set(dx, 0.215, dz);
        g.add(pata);
      }
      const barra = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.04), metal);
      barra.position.set(0, 0.3, dz);
      g.add(barra);
    }
    g.userData.tipo = 'banco';
    detalles.add(g);
    hacerSolido(g); 
  }

    // ---------- Baños (dentro del nicho) ----------
  function banos() {
    const s = NICHO.lado;
    const xP = s * ANCHO / 2;                    // pared del pasillo donde está el nicho
    const xF = xP + s * NICHO.prof;              // fondo del nicho
    const zH = NICHO.zc + s * NICHO.largo / 2;   // pared lateral de HOMBRES (a la derecha de quien mira el nicho)
    const zM = NICHO.zc - s * NICHO.largo / 2;   // pared lateral de MUJERES (a la izquierda)

    // Puerta pegada a una pared lateral del nicho, mirando hacia adentro
    function puertaLateral(zPared) {
      const dir = Math.sign(NICHO.zc - zPared);  // +1 o -1: hacia dónde mira la puerta
      const g = new THREE.Group();
      g.position.set(xP + s * 1.1, 0, zPared);   // a 1.1 m de la entrada: queda "escondida"

      const marco = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.18, 0.08), matMarco);
      marco.position.set(0, 1.09, dir * 0.04);
      g.add(marco);

      const hoja = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.1, 0.06), matBano);
      hoja.position.set(0, 1.05, dir * 0.07);
      g.add(hoja);

      const manija = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), matMetal);
      manija.position.set(s * 0.36, 1.0, dir * 0.12);
      g.add(manija);

      detalles.add(g);
    }
    puertaLateral(zM);   // mujeres
    puertaLateral(zH);   // hombres

    // Tablero eléctrico: pared recta, en el centro del fondo
    const tablero = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.9), matTablero);
    tablero.position.set(xF - s * 0.02, 1.05, NICHO.zc);
    tablero.rotation.y = -s * Math.PI / 2;
    detalles.add(tablero);

    // Carteles amarillos: en la pared del pasillo, a cada lado de la entrada
    const fuera = z => z + Math.sign(z - NICHO.zc) * 0.55;
    panel(s, 0.6, 0.53, 1.55, fuera(zM), matCartelBanoM);   // BAÑO MUJERES
    panel(s, 0.6, 0.53, 1.55, fuera(zH), matCartelBano);    // BAÑO HOMBRES
    banco(s, zM + Math.sign(zM - NICHO.zc) * 1.6);
  }

  // =====================================================
  //  COLOCACIÓN DE DETALLES EN EL PASILLO
  // =====================================================

  // Pared izquierda
  tacho(-1, 15);
  //puerta(-1, 3, { ancho: 1.9, mat: matBano });            // baño: las dos puertas juntas
  //panel(-1, 0.6, 0.53, 1.5, 4.6, matCartelBano);           // BAÑO HOMBRES
  //puerta(-1, -8, { mat: matAula });                       // otra aula
  // Nicho de los baños
  banos();
  // Pared derecha
  //ascensor(1, 12);
  //panel(1, 0.4, 0.6, 1.3, 10.4, matCartelCap);            // capacidad del ascensor
  banco(1, 8);
  // ---------- AULAS: puerta + manija larga + cartel con su número + aforo ----------
  const matCartelAulaB = {};
  function aula(lado, z, fotoCartel) {
  puerta(lado, z, { mat: matAula, ventana: true, manija: true });
  matCartelAulaB[fotoCartel] = matCartelAulaB[fotoCartel] || material(0xe0a526, fotoCartel);
  panel(lado, 0.55, 0.47, 1.55, z - 1.3, matCartelAulaB[fotoCartel]);   // AULA B-30x
  panel(lado, 0.55, 0.21, 1.15, z - 1.3, matCartelAfo);                 // AFORO
}
//    lado, z,   cartel
  aula(-1,  11,  FOTOS.cartelAula);    // B-301
  aula(-1, -2.5, FOTOS.cartelB303);    // antes de la banca de los baños
  aula(-1, -15,  FOTOS.cartelB305);    // pasando los baños
  aula( 1,  16,  FOTOS.cartelB302);    // al lado del ascensor
  aula( 1,   4,  FOTOS.cartelB304);    // al centro
  aula( 1,  -4,  FOTOS.cartelB306);    // frente al nicho
  aula( 1, -15,  FOTOS.cartelB307);    // pasando los baños

  //puertaSalida();  // salida a la escalera: ya se hace en extremos.js
}