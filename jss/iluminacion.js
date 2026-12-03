import * as THREE from 'three';


export const MODOS = {
  dia: {
    fondo: 0x9fd3f2,                 
    niebla: null,                    
    ambiente: 2.2,                   
    luzArriba: 0xffffff,             
    luzAbajo: 0x998f80,              
    lamparas: 0.5,                   
    exterior: 1.0,                   
    parpadeo: false,                 
  },
  noche: {
    fondo: 0x070b1a,                 
    niebla: { color: 0x070b1a, cerca: 6, lejos: 34 },   
    ambiente: 0.25,
    luzArriba: 0x6a7bc4,             
    luzAbajo: 0x3a3040,
    lamparas: 1.2,
    exterior: 0.18,
    parpadeo: true,
  },
};


const PARPADEO_Z = -6;

export function crearIluminacion(scene, pasillo) {

  const ambiente = new THREE.HemisphereLight(0xffffff, 0x998f80, 1);
  scene.add(ambiente);


  const lamparas = [];
  pasillo.traverse(o => {
    if (o.isPointLight) lamparas.push({ luz: o, base: o.intensity });
  });

  const deTecho = lamparas.filter(l => l.luz.parent === pasillo);
  const candidatos = deTecho.length ? deTecho : lamparas;
  let foco = null;
  for (const l of candidatos) {
    if (!foco || Math.abs(l.luz.position.z - PARPADEO_Z) < Math.abs(foco.luz.position.z - PARPADEO_Z)) foco = l;
  }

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

  function actualizar(t) {
    if (!foco || !MODOS[actual].parpadeo) return false;
    const rafaga = Math.sin(t * 0.5) > 0.9;          
    const apagado = rafaga && Math.sin(t * 45) > 0;  
    foco.luz.intensity = foco.base * MODOS[actual].lamparas * (apagado ? 0.05 : 1);
    return rafaga;
  }

  return {
    aplicar,                                              
    alternar: () => aplicar(actual === 'dia' ? 'noche' : 'dia'),
    actualizar,                                           
    modo: () => actual,
  };
}