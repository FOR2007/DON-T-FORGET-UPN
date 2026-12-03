import * as THREE from 'three';

export const NICHO = {
  lado: -1,     
  zc: -9,       
  largo: 4.5,   
  prof: 2,      
  alto: 2.6,    
};

const z0 = NICHO.zc - NICHO.largo / 2;   
const z1 = NICHO.zc + NICHO.largo / 2;   


export function tramosPared(lado, LARGO) {
  if (lado === NICHO.lado) return [[-LARGO / 2, z0], [z1, LARGO / 2]];
  return [[-LARGO / 2, LARGO / 2]];
}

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
  const s = NICHO.lado;            
  const xP = s * ANCHO / 2;        
  const xC = xP + s * prof / 2;    
  const xF = xP + s * prof;        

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

  add(new THREE.PlaneGeometry(prof, largo), matPiso,  [xC, 0, zc],  [-Math.PI / 2, 0, 0]);
  add(new THREE.PlaneGeometry(prof, largo), matTecho, [xC, NH, zc], [ Math.PI / 2, 0, 0]);

  add(new THREE.PlaneGeometry(largo, NH), matPared, [xF, NH / 2, zc], [0, -s * Math.PI / 2, 0]);
  add(new THREE.PlaneGeometry(prof, NH),  matPared, [xC, NH / 2, z0]);
  add(new THREE.PlaneGeometry(prof, NH),  matPared, [xC, NH / 2, z1], [0, Math.PI, 0]);


  add(new THREE.BoxGeometry(0.2, ALTO - NH, largo), matPared,
      [xP - s * 0.1, NH + (ALTO - NH) / 2, zc]);

  const luz = new THREE.PointLight(0xfff0dc, 6, 8);
  luz.position.set(xC, NH - 0.3, zc);
  nicho.add(luz);


  const m = 0.3;                     
  const xa = xF - s * m;              
  const xb = xP - s * 0.5;            
  const zonas = pasillo.userData.zonasCaminables = pasillo.userData.zonasCaminables || [];
  zonas.push({ x0: Math.min(xa, xb), x1: Math.max(xa, xb), z0: z0 + m, z1: z1 - m });
  return nicho;
}