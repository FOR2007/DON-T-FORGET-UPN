import * as THREE from 'three';

// =====================================================================
//  SOMBRAS BASE: una sombra suave bajo la banca y el tacho, que cae
//  "lejos de la lámpara de techo más cercana". Es la referencia "normal"
//  contra la que se nota la anomalía de la sombra al revés.
//  Cada sombra es hija de su objeto, así que si el objeto desaparece
//  (anomalía de la banca) su sombra desaparece con él.
// =====================================================================

const TAMANO = {                       // tamaño de la sombra según el tipo de objeto (m)
  banco: { ancho: 0.7,  largo: 1.7 },
  tacho: { ancho: 0.75, largo: 0.75 },
};
const DESPLAZAMIENTO = 0.15;           // cuánto se corre la sombra, lejos de la luz

function texturaSombra() {             // óvalo oscuro con el borde difuminado
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const degradado = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  degradado.addColorStop(0, 'rgba(0,0,0,0.6)');
  degradado.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = degradado;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function crearSombrasBase(pasillo) {
  const lamparas = pasillo.children.filter(o => o.isPointLight).map(o => o.position);
  if (!lamparas.length) return;

  const material = new THREE.MeshBasicMaterial({
    map: texturaSombra(), transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });

  const objetos = [];
  pasillo.traverse(o => { if (TAMANO[o.userData.tipo]) objetos.push(o); });

  for (const o of objetos) {
    const { ancho, largo } = TAMANO[o.userData.tipo];
    const p = o.position;

    // Lámpara más cercana, y dirección contraria a ella (la dirección en que cae la sombra)
    let lampara = lamparas[0];
    for (const l of lamparas) {
      if (Math.hypot(l.x - p.x, l.z - p.z) < Math.hypot(lampara.x - p.x, lampara.z - p.z)) lampara = l;
    }
    const dx = p.x - lampara.x, dz = p.z - lampara.z, n = Math.hypot(dx, dz) || 1;
    const dir = [dx / n, dz / n];

    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(ancho, largo), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(dir[0] * DESPLAZAMIENTO, 0.012, dir[1] * DESPLAZAMIENTO);
    o.add(mesh);
    o.userData.sombra = { mesh, dir, reposo: mesh.position.clone() };
  }
}