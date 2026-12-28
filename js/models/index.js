import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { bakeAllShadows } from '../lighting.js';
import { getHallwayColliders, loadHallway } from './hallway.js';
import { alignHallwayBloodRight, loadHallwayBlood } from './hallwayBlood.js';
import { loadMikeBike, snapMikeToFloor, updateMikeBike } from './mikeBike.js';
import { loadTungTung, snapTungTungToFloor, updateTungTung } from './tungTung.js';

const modelColliders = [];

// Gabungkan hallway + model
export function getColliders() {
  return [...getHallwayColliders(), ...modelColliders];
}

// Muat semua model ke scene
export function loadModels(scene) {
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');

  const loader = new GLTFLoader();
  loader.setDRACOLoader(dracoLoader);

  // Bake shadow 1x setelah 4 model awal selesai dimuat
  let remainingLoads = 4;
  const markLoaded = () => {
    remainingLoads -= 1;
    if (remainingLoads <= 0) bakeAllShadows();
  };

  loadHallway(loader, scene, () => {
    snapMikeToFloor();
    snapTungTungToFloor();
    alignHallwayBloodRight();
    markLoaded();
  });

  loadHallwayBlood(loader, scene, modelColliders, markLoaded);
  loadMikeBike(loader, scene, modelColliders, markLoaded);
  loadTungTung(loader, scene, modelColliders, markLoaded);
}

// Update animasi semua model setiap frame
export function updateModels(delta, elapsedTime) {
  updateTungTung(delta, elapsedTime);
  updateMikeBike(delta, elapsedTime);
}
