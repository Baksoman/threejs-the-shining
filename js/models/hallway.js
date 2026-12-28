import * as THREE from 'three';

const SKIP_SHADOW_KEYWORDS = [
  'lantai',
  'karpet',
  'plafon',
  'bohlam',
  'neon',
  'kaca',
  'air',
  'luar_jendela',
];

let hallwayModel = null;
const floorMeshes = [];
const wallColliders = [];

// Raycaster untuk deteksi tinggi lantai
const floorOrigin = new THREE.Vector3();
const downDir = new THREE.Vector3(0, -1, 0);
const floorRaycaster = new THREE.Raycaster(floorOrigin, downDir, 0, 5);

// Skip shadow untuk lantai, plafon, lampu, kaca, dll
export function shouldCastShadow(objName, matName) {
  return !SKIP_SHADOW_KEYWORDS.some((kw) => objName.includes(kw) || matName.includes(kw));
}

// Muat model hallway.glb
export function loadHallway(loader, scene, onLoaded) {
  loader.load(
    './assets/hallway/hallway.glb',
    (gltf) => {
      const model = gltf.scene;
      const s2MaterialCache = new Map();

      model.traverse((obj) => {
        if (!obj.isMesh) return;

        const mat = obj.material;
        const objName = (obj.name || '').toLowerCase();
        const matName = (mat?.name || '').toLowerCase();

        obj.receiveShadow = true;
        obj.castShadow = shouldCastShadow(objName, matName);
        if (!mat) return;

        // Pisahkan lantai dan collider dinding/properti
        if (matName.includes('lantai') || objName.includes('lantai')) {
          floorMeshes.push(obj);
        } else if (!objName.includes('plafon')) {
          wallColliders.push(obj);
        }

        // Naikkan kecerahan lantai kayu hotel
        if (matName.includes('lantai_hotel')) {
          mat.color.setRGB(6.2, 4.9, 3.8);
          mat.roughness = 0.45;
          mat.metalness = 0;
          mat.emissive.setHex(0x000000);
          mat.emissiveMap = null;
          mat.needsUpdate = true;
          return;
        }

        // Naikkan kecerahan material lorong hotel
        const isLightOrGlass =
          matName.includes('bohlam') || matName.includes('neon') || matName.includes('kaca');

        if (objName.startsWith('s2_') && !isLightOrGlass) {
          let s2Mat = s2MaterialCache.get(mat);
          if (!s2Mat) {
            s2Mat = mat.clone();
            if (objName === 's2_kayu_hotel') {
              s2Mat.color.setRGB(4.5, 3.8, 3.2);
            } else if (objName === 's2_kain') {
              s2Mat.color.setRGB(3.2, 3.0, 2.8);
            } else {
              s2Mat.color.multiply(new THREE.Color(1.25, 1.12, 0.92));
            }
            s2Mat.needsUpdate = true;
            s2MaterialCache.set(mat, s2Mat);
          }
          obj.material = s2Mat;
        }
      });

      scene.add(model);
      model.updateMatrixWorld(true);
      hallwayModel = model;

      if (onLoaded) onLoaded();
    },
    undefined,
    (error) => console.error('Error loading hallway:', error)
  );
}

// Ambil tinggi lantai (Y) di koordinat (x, z)
export function getHallwayFloorY(x, z) {
  if (floorMeshes.length === 0) return 0;

  floorOrigin.set(x, 2.5, z);
  floorRaycaster.set(floorOrigin, downDir);
  const hits = floorRaycaster.intersectObjects(floorMeshes, false);
  return hits.length > 0 ? hits[0].point.y : 0;
}

export function getHallwayColliders() {
  return wallColliders;
}

// Ambil batas kanan (+X) hallway
export function getHallwayMaxX() {
  if (!hallwayModel) return 15.57;
  return new THREE.Box3().setFromObject(hallwayModel).max.x;
}
