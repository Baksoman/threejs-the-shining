import * as THREE from 'three';
import { bakeAllShadows } from '../lighting.js';
import { getHallwayFloorY } from './hallway.js';

const MODEL_PATH = './assets/tung_tung_sahur/tung_tung_sahur.glb';
const BLOOD_TEXTURE_A_PATH = './assets/tung_tung_sahur/darah_sahur_a.png';
const BLOOD_TEXTURE_B_PATH = './assets/tung_tung_sahur/darah_sahur_b.png';

// Jadwal kemunculan
const TUNG_TUNG_TIMELINE = {
  main: { start: 0, end: 61 },
  blood: { start: 47, end: 61 },
};

// Posisi, skala, dan rotasi model Tung Tung
const TUNG_TUNG_CONFIG = {
  main: { scale: 0.8, position: new THREE.Vector3(14.2, 0, -28), rotationY: 0 },
  blood: { scale: 0.8, position: new THREE.Vector3(14.2, 0, -26.5), rotationY: 0 },
};

// Referensi model lorong utama
let mainLoader = null;
let mainScene = null;
let mainColliders = null;
let mainGroup = null;
let mainMixer = null;
let mainYOffset = 0;
let isMainLoading = false;
let isMainRemoved = false;
let mainLoadToken = 0;

// Referensi model lorong berdarah
let bloodLoader = null;
let bloodParent = null;
let bloodColliders = null;
let bloodGroup = null;
let bloodMixer = null;
let bloodTextures = [];
let isBloodLoading = false;
let bloodLoadToken = 0;

// Muat tekstur darah untuk Tung Tung di hallway_blood
function loadBloodTexture(textureLoader, path) {
  const texture = textureLoader.load(path);
  texture.flipY = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Hapus objek dari daftar collider jika ada
function removeFromColliders(targetObject, colliders) {
  if (!targetObject || !colliders) return;
  const index = colliders.indexOf(targetObject);
  if (index !== -1) {
    colliders.splice(index, 1);
  }
}

// Bersihkan geometry, material, dan tekstur
function disposeModelResources(group, extraTextures = []) {
  if (group) {
    group.traverse((object) => {
      if (!object.isMesh) return;
      if (object.geometry) object.geometry.dispose();

      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (material) material.dispose();
      }
    });
  }

  for (const texture of extraTextures) {
    if (texture) texture.dispose();
  }
}

// Hapus model Tung Tung dari lorong utama
function removeMainTungTung() {
  mainLoadToken += 1;
  isMainLoading = false;
  isMainRemoved = true;

  if (mainMixer) {
    mainMixer.stopAllAction();
    mainMixer = null;
  }

  if (mainGroup) {
    if (mainGroup.parent) mainGroup.parent.remove(mainGroup);
    removeFromColliders(mainGroup, mainColliders);
    disposeModelResources(mainGroup);
    mainGroup = null;
  }
}

// Hapus model Tung Tung dari lorong berdarah
function removeBloodTungTung() {
  bloodLoadToken += 1;
  isBloodLoading = false;

  if (bloodMixer) {
    bloodMixer.stopAllAction();
    bloodMixer = null;
  }

  if (bloodGroup) {
    if (bloodGroup.parent) bloodGroup.parent.remove(bloodGroup);
    removeFromColliders(bloodGroup, bloodColliders);
    disposeModelResources(bloodGroup, bloodTextures);
    bloodGroup = null;
  } else if (bloodTextures.length > 0) {
    disposeModelResources(null, bloodTextures);
  }

  bloodTextures = [];
}

// Tempelkan Tung Tung utama ke lantai hallway
export function snapTungTungToFloor() {
  if (!mainGroup) return;
  const floorY = getHallwayFloorY(mainGroup.position.x, mainGroup.position.z);
  mainGroup.position.y = floorY + mainYOffset;
}

// Muat Tung Tung di hallway utama dengan pose gandeng
export function loadTungTung(loader, scene, modelColliders, onLoaded) {
  mainLoader = loader;
  mainScene = scene;
  mainColliders = modelColliders;

  if (isMainLoading || mainGroup) {
    if (onLoaded) onLoaded();
    return;
  }

  isMainLoading = true;
  isMainRemoved = false;
  const currentToken = ++mainLoadToken;

  loader.load(
    MODEL_PATH,
    (gltf) => {
      if (currentToken !== mainLoadToken) {
        disposeModelResources(gltf.scene);
        if (onLoaded) onLoaded();
        return;
      }

      isMainLoading = false;
      const model = gltf.scene;
      model.traverse((object) => {
        if (object.isMesh) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });

      const config = TUNG_TUNG_CONFIG.main;
      const group = new THREE.Group();
      group.add(model);
      group.scale.setScalar(config.scale);
      group.rotation.y = config.rotationY;
      group.updateMatrixWorld(true);

      mainYOffset = -new THREE.Box3().setFromObject(group).min.y;
      const floorY = getHallwayFloorY(config.position.x, config.position.z);
      group.position.set(config.position.x, floorY + mainYOffset, config.position.z);

      scene.add(group);
      modelColliders.push(group);
      mainGroup = group;

      const gandengClip = THREE.AnimationClip.findByName(gltf.animations, 'gandeng');
      if (gandengClip) {
        mainMixer = new THREE.AnimationMixer(model);
        mainMixer.clipAction(gandengClip).play();
        mainMixer.update(0);
      }

      if (onLoaded) onLoaded();
    },
    undefined,
    (error) => {
      isMainLoading = false;
      console.error('Error loading tung_tung_sahur:', error);
    }
  );
}

// Simpan referensi lorong berdarah
export function registerTungTungBloodHost(loader, parent, modelColliders) {
  bloodLoader = loader;
  bloodParent = parent;
  bloodColliders = modelColliders;
}

// Muat Tung Tung di hallway_blood dengan pose tergeletak dan tekstur darah
function loadBloodTungTung() {
  if (!bloodLoader || !bloodParent || isBloodLoading || bloodGroup) return;

  isBloodLoading = true;
  const currentToken = ++bloodLoadToken;

  const textureLoader = new THREE.TextureLoader();
  const bloodTextureA = loadBloodTexture(textureLoader, BLOOD_TEXTURE_A_PATH);
  const bloodTextureB = loadBloodTexture(textureLoader, BLOOD_TEXTURE_B_PATH);
  const loadedTextures = [bloodTextureA, bloodTextureB];
  bloodTextures = loadedTextures;

  bloodLoader.load(
    MODEL_PATH,
    (gltf) => {
      if (currentToken !== bloodLoadToken) {
        disposeModelResources(gltf.scene, loadedTextures);
        return;
      }

      isBloodLoading = false;
      const model = gltf.scene;
      model.traverse((object) => {
        if (!object.isMesh) return;
        object.castShadow = true;
        object.receiveShadow = true;

        const materialName = (object.material?.name || '').toLowerCase();
        if (materialName === 'blinn2' || materialName === 'blinn2.001') {
          object.material = object.material.clone();
          object.material.map = materialName === 'blinn2' ? bloodTextureA : bloodTextureB;
          object.material.needsUpdate = true;
        }
      });

      const config = TUNG_TUNG_CONFIG.blood;
      const group = new THREE.Group();
      group.add(model);
      group.scale.setScalar(config.scale);
      group.rotation.y = config.rotationY;
      group.position.copy(config.position);

      bloodParent.add(group);
      bloodColliders.push(group);
      bloodGroup = group;

      const tergeletakClip = THREE.AnimationClip.findByName(gltf.animations, 'tergeletak');
      if (tergeletakClip) {
        bloodMixer = new THREE.AnimationMixer(model);
        bloodMixer.clipAction(tergeletakClip).play();
        bloodMixer.update(0);
      }

      bakeAllShadows();
    },
    undefined,
    (error) => {
      isBloodLoading = false;
      disposeModelResources(null, loadedTextures);
      bloodTextures = [];
      console.error('Error loading tung_tung_sahur (blood):', error);
    }
  );
}

// Perbarui kemunculan dan animasi kedua model Tung Tung sesuai detik timeline
export function updateTungTung(delta, elapsedTime = 0) {
  const isMainWindow =
    elapsedTime >= TUNG_TUNG_TIMELINE.main.start &&
    elapsedTime < TUNG_TUNG_TIMELINE.main.end;

  if (isMainWindow) {
    if (isMainRemoved && mainLoader && mainScene && mainColliders) {
      loadTungTung(mainLoader, mainScene, mainColliders);
    }
    if (mainMixer) mainMixer.update(delta);
  } else if (mainGroup || isMainLoading) {
    removeMainTungTung();
  }

  const isBloodWindow =
    elapsedTime >= TUNG_TUNG_TIMELINE.blood.start &&
    elapsedTime < TUNG_TUNG_TIMELINE.blood.end;

  if (isBloodWindow) {
    if (!bloodGroup && !isBloodLoading) {
      loadBloodTungTung();
    }
    if (bloodMixer) bloodMixer.update(delta);
  } else if (bloodGroup || isBloodLoading || bloodTextures.length > 0) {
    removeBloodTungTung();
  }
}
