import * as THREE from 'three';
import { getHallwayMaxX, shouldCastShadow } from './hallway.js';
import { setupHallwayBloodLighting } from '../lighting.js';
import { registerTungTungBloodHost } from './tungTung.js';

const GAP_FROM_HALLWAY = 2.0;
const BLOOD_PUDDLE_CONFIG = {
  position: { x: 14.2, y: 0.015, z: -25.8 },
  radiusX: 1.15,
  radiusZ: 0.9,
  color: 0x4a0000,
  opacity: 0.78,
  roughness: 0.08,
  metalness: 0.1,
};

let bloodModel = null;
let bloodMinX = 0;

// Cek apakah mesh adalah decal darah
function isBloodDecal(name) {
  return name.startsWith('b_darah_') || name.startsWith('b_bercak') || name.startsWith('b_genangan');
}

// Membuat bentuk genangan darah
function createBloodPuddleShape(radiusX, radiusZ) {
  const shape = new THREE.Shape();
  const pointCount = 24;

  for (let index = 0; index <= pointCount; index += 1) {
    const angle = (index / pointCount) * Math.PI * 2;
    const wave =
      1 +
      0.16 * Math.sin(angle * 3) +
      0.1 * Math.cos(angle * 5) +
      0.06 * Math.sin(angle * 7);
    const pointX = Math.cos(angle) * radiusX * wave;
    const pointY = Math.sin(angle) * radiusZ * wave;

    if (index === 0) {
      shape.moveTo(pointX, pointY);
    } else {
      shape.lineTo(pointX, pointY);
    }
  }

  shape.closePath();
  return shape;
}

// Membuat mesh genangan darah
function createBloodPuddle() {
  const shape = createBloodPuddleShape(
    BLOOD_PUDDLE_CONFIG.radiusX,
    BLOOD_PUDDLE_CONFIG.radiusZ
  );
  const geometry = new THREE.ShapeGeometry(shape);
  const material = new THREE.MeshStandardMaterial({
    color: BLOOD_PUDDLE_CONFIG.color,
    transparent: true,
    opacity: BLOOD_PUDDLE_CONFIG.opacity,
    roughness: BLOOD_PUDDLE_CONFIG.roughness,
    metalness: BLOOD_PUDDLE_CONFIG.metalness,
    depthWrite: false,
  });

  const puddleMesh = new THREE.Mesh(geometry, material);
  puddleMesh.name = 'threejs_genangan_darah';
  puddleMesh.rotation.x = -Math.PI / 2;
  puddleMesh.position.set(
    BLOOD_PUDDLE_CONFIG.position.x,
    BLOOD_PUDDLE_CONFIG.position.y,
    BLOOD_PUDDLE_CONFIG.position.z
  );
  puddleMesh.castShadow = false;
  puddleMesh.receiveShadow = true;
  return puddleMesh;
}

// Posisi hallway_blood di kanan hallway utama
export function alignHallwayBloodRight() {
  if (!bloodModel) return;
  bloodModel.position.x = getHallwayMaxX() - bloodMinX + GAP_FROM_HALLWAY;
}

// Muat model hallway_blood.glb
export function loadHallwayBlood(loader, scene, modelColliders, onLoaded) {
  loader.load(
    './assets/hallway/hallway_blood.glb',
    (gltf) => {
      const model = gltf.scene;
      const s2MaterialCache = new Map();

      model.traverse((obj) => {
        if (!obj.isMesh) return;

        const mat = obj.material;
        const name = (obj.name || '').toLowerCase();
        const matName = (mat?.name || '').toLowerCase();

        obj.receiveShadow = true;
        obj.castShadow = !isBloodDecal(name) && shouldCastShadow(name, matName);
        if (!mat) return;

        if (!name.includes('lantai') && !matName.includes('lantai') && !name.includes('plafon')) {
          modelColliders.push(obj);
        }

        // Naikkan kecerahan lantai kayu hotel
        if (matName.includes('lantai_hotel')) {
          mat.color.setRGB(7.5, 6.0, 4.7);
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

        if (name.startsWith('s2_') && !isLightOrGlass) {
          let s2Mat = s2MaterialCache.get(mat);
          if (!s2Mat) {
            s2Mat = mat.clone();
            if (name === 's2_kayu_hotel') {
              s2Mat.color.setRGB(5.5, 4.6, 3.9);
            } else if (name === 's2_kain') {
              s2Mat.color.setRGB(3.8, 3.5, 3.2);
            } else {
              s2Mat.color.multiply(new THREE.Color(1.5, 1.35, 1.15));
            }
            s2Mat.needsUpdate = true;
            s2MaterialCache.set(mat, s2Mat);
          }
          obj.material = s2Mat;
        }
      });

      const bloodPuddle = createBloodPuddle();
      model.add(bloodPuddle);

      setupHallwayBloodLighting(model);
      registerTungTungBloodHost(loader, model, modelColliders);

      model.updateMatrixWorld(true);
      bloodMinX = new THREE.Box3().setFromObject(model).min.x;

      bloodModel = model;
      alignHallwayBloodRight();
      scene.add(bloodModel);

      if (onLoaded) onLoaded();
    },
    undefined,
    (error) => console.error('Error loading hallway_blood:', error)
  );
}
