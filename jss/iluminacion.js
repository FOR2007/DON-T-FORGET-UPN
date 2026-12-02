import * as THREE from 'three';

// ---------------------------------------------------------------
//  ILUMINACIÓN DÍA / NOCHE
// ---------------------------------------------------------------
export const MODOS = {
  dia: {
    fondo: 0x9fd3f2,                 // color del cielo
    niebla: null,                    // sin niebla
    ambiente: 2.2,                   // luz general
    luzArriba: 0xffffff,             // color de la luz general que viene de arriba
    luzAbajo: 0x998f80,              // color de la luz general que rebota del piso
    lamparas: 0.5,                   // fuerza de los focos del techo
    exterior: 1.0,                   // brillo de lo que se ve por las ventanas
    parpadeo: false,                 // ¿un foco parpadea?
  },
  noche: {
    fondo: 0x070b1a,                 // cielo azul muy oscuro
    niebla: { color: 0x070b1a, cerca: 6, lejos: 34 },   // lo lejano se pierde en la oscuridad
    ambiente: 0.25,
    luzArriba: 0x6a7bc4,             // luz general azulada (fría)
    luzAbajo: 0x3a3040,
    lamparas: 1.2,
    exterior: 0.18,
    parpadeo: true,
  },
};

// Dónde está el foco que parpadea (posición z a lo largo del pasillo)
const PARPADEO_Z = -6;

export function crearIluminacion(scene, pasillo) {
  // Luz general suave: de arriba (cielo) y de abajo (piso)
  const ambiente = new THREE.HemisphereLight(0xffffff, 0x998f80, 1);
  scene.add(ambiente);

  // Guarda todos los focos del pasillo con su fuerza original
  const lamparas = [];
  pasillo.traverse(o => {
    if (o.isPointLight) lamparas.push({ luz: o, base: o.intensity });
  });

  // El foco que parpadea: el del techo más cercano a PARPADEO_Z
  const deTecho = lamparas.filter(l => l.luz.parent === pasillo);
  const candidatos = deTecho.length ? deTecho : lamparas;
  let foco = null;
  for (const l of candidatos) {
    if (!foco || Math.abs(l.luz.position.z - PARPADEO_Z) < Math.abs(foco.luz.position.z - PARPADEO_Z)) foco = l;
  }

  // Guarda los materiales marcados como 'exterior' (lo que se ve por las ventanas)
  const exteriores = [];
  pasillo.traverse(o => {
    if (o.isMesh && o.material && o.material.name === 'exterior' &&
        !exteriores.some(e => e.mat === o.material)) {
      exteriores.push({ mat: o.material, base: o.material.color.clone() });
    }
  });

  let actual = 'dia';

  function aplicar(modo) {
    const m = MODOS[modo];
    if (!m) return;
    scene.background = new THREE.Color(m.fondo);
    scene.fog = m.niebla ? new THREE.Fog(m.niebla.color, m.niebla.cerca, m.niebla.lejos) : null;
    ambiente.intensity = m.ambiente;
    ambiente.color.set(m.luzArriba);
    ambiente.groundColor.set(m.luzAbajo);
    for (const { luz, base } of lamparas) luz.intensity = base * m.lamparas;
    for (const { mat, base } of exteriores) mat.color.copy(base).multiplyScalar(m.exterior);
    actual = modo;
  }

  // Se llama en cada fotograma con el tiempo en segundos: hace parpadear un foco
  function actualizar(t) {
    if (!foco || !MODOS[actual].parpadeo) return false;
    const rafaga = Math.sin(t * 0.5) > 0.9;          // cada ~12 s empieza una ráfaga de ~2 s...
    const apagado = rafaga && Math.sin(t * 45) > 0;  // ...y en la ráfaga el foco titila rápido
    foco.luz.intensity = foco.base * MODOS[actual].lamparas * (apagado ? 0.05 : 1);
    return rafaga;
  }

  return {
    aplicar,                                              // aplicar('dia') o aplicar('noche')
    alternar: () => aplicar(actual === 'dia' ? 'noche' : 'dia'),
    actualizar,                                           // llamar en animar(): luces.actualizar(t)
    modo: () => actual,
  };
}