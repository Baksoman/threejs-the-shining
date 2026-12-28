import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";

const shadowLights = [];
let activeShadowLights = new Set();
let nextActiveShadowLights = new Set();
const lightWorldPos = new THREE.Vector3();
const lightCandidates = [];

// Pengaturan shadow ringan untuk SpotLight
function configureSpotShadow(light, mapSize = 512, radius = 2) {
  light.castShadow = true;
  light.shadow.mapSize.set(mapSize, mapSize);
  light.shadow.camera.near = 0.1;
  light.shadow.camera.far = light.distance || 6;
  light.shadow.bias = -0.0005;
  light.shadow.normalBias = 0.015;
  light.shadow.radius = radius;
  light.shadow.autoUpdate = false;
  light.shadow.needsUpdate = false;
  shadowLights.push(light);
}

// Bake semua shadow map
export function bakeAllShadows() {
  for (const light of shadowLights) {
    light.shadow.needsUpdate = true;
  }
}

// Update maksimal 2 shadow lampu terdekat dari posisi Mike
export function updateShadowsNear(position) {
  lightCandidates.length = 0;
  for (const light of shadowLights) {
    light.getWorldPosition(lightWorldPos);
    const maxRange = light.distance || 6;
    const dx = lightWorldPos.x - position.x;
    const dz = lightWorldPos.z - position.z;
    const distSq = dx * dx + dz * dz;
    if (distSq <= maxRange * maxRange) {
      lightCandidates.push({ light, distSq });
    }
  }

  lightCandidates.sort((a, b) => a.distSq - b.distSq);

  nextActiveShadowLights.clear();
  const limit = Math.min(2, lightCandidates.length);
  for (let i = 0; i < limit; i++) {
    const { light } = lightCandidates[i];
    light.shadow.needsUpdate = true;
    nextActiveShadowLights.add(light);
  }

  // Update agar tidak ada bayangan tertinggal saat mike melewati lampunya
  for (const light of activeShadowLights) {
    if (!nextActiveShadowLights.has(light)) {
      light.shadow.needsUpdate = true;
    }
  }

  const temp = activeShadowLights;
  activeShadowLights = nextActiveShadowLights;
  nextActiveShadowLights = temp;
}

export function setupLighting(scene) {
  RectAreaLightUniformsLib.init();

  // Ambient
  const ambientLight = new THREE.AmbientLight(0xe8edf2, 0.45);
  scene.add(ambientLight);

  // Chandelier
  const pointLightChand1 = new THREE.PointLight(0xfff0dd, 2, 2, 3);
  pointLightChand1.position.set(0, 2, -10);
  pointLightChand1.castShadow = false;
  scene.add(pointLightChand1);

  const spotLightChand1 = new THREE.SpotLight(0xfff0dd, 6, 5, Math.PI / 3, 0.7, 2);
  spotLightChand1.position.set(0, 2.45, -10);
  spotLightChand1.target.position.set(0, 0, -10);
  configureSpotShadow(spotLightChand1, 512);
  scene.add(spotLightChand1);
  scene.add(spotLightChand1.target);

  const pointLightChand2 = new THREE.PointLight(0xfff0dd, 3, 2, 3);
  pointLightChand2.position.set(0, 2, -12.7);
  pointLightChand2.castShadow = false;
  scene.add(pointLightChand2);

  const rectAreachand = new THREE.RectAreaLight(0xfff0dd, 0.8, 3, 4);
  rectAreachand.position.set(0, 3.1, -12);
  rectAreachand.lookAt(0, 0, -12);
  rectAreachand.castShadow = false;
  scene.add(rectAreachand);

  // Fluorescent 1
  const rectAreaFluo1 = new THREE.RectAreaLight(0xffffff, 0.5, 4, 3);
  rectAreaFluo1.position.set(0, 4, -3.5);
  rectAreaFluo1.lookAt(0, 0, -3.5);
  rectAreaFluo1.castShadow = false;
  scene.add(rectAreaFluo1);

  const rectAreaFluo1Up = new THREE.RectAreaLight(0xffffff, 7, 1, 0.7);
  rectAreaFluo1Up.position.set(0, 3.5, -3.6);
  rectAreaFluo1Up.lookAt(0, 4, -3.5);
  rectAreaFluo1Up.castShadow = false;
  scene.add(rectAreaFluo1Up);

  const spotLightFluo1 = new THREE.SpotLight(0xffffff, 10, 7, Math.PI / 2.3, 0.85, 2);
  spotLightFluo1.position.set(0, 3.55, -3.5);
  spotLightFluo1.target.position.set(0, 0, -3.5);
  configureSpotShadow(spotLightFluo1, 1024);
  scene.add(spotLightFluo1);
  scene.add(spotLightFluo1.target);

  // Fluorescent 2
  const rectAreaFluo2 = new THREE.RectAreaLight(0xffffff, 0.5, 4, 3);
  rectAreaFluo2.position.set(0, 4, -6.7);
  rectAreaFluo2.lookAt(0, 0, -6.7);
  rectAreaFluo2.castShadow = false;
  scene.add(rectAreaFluo2);

  const rectAreaFluo2Up = new THREE.RectAreaLight(0xffffff, 7, 1, 0.7);
  rectAreaFluo2Up.position.set(0, 3.5, -6.7);
  rectAreaFluo2Up.lookAt(0, 4, -6.6);
  rectAreaFluo2Up.castShadow = false;
  scene.add(rectAreaFluo2Up);

  const spotLightFluo2 = new THREE.SpotLight(0xffffff, 10, 7, Math.PI / 2.3, 0.85, 2);
  spotLightFluo2.position.set(0, 3.55, -6.7);
  spotLightFluo2.target.position.set(0, 0, -6.7);
  configureSpotShadow(spotLightFluo2, 1024);
  scene.add(spotLightFluo2);
  scene.add(spotLightFluo2.target);

  // Fluorescent 3
  const rectAreaFluo3 = new THREE.RectAreaLight(0xffffff, 0.5, 4, 3);
  rectAreaFluo3.position.set(0, 2.5, -16.5);
  rectAreaFluo3.lookAt(0, 0, -16.5);
  scene.add(rectAreaFluo3);

  const pointLightFluo3Right = new THREE.PointLight(0xffffff, 0.5, 4, 2);
  pointLightFluo3Right.position.set(-0.65, 2, -16.5);
  pointLightFluo3Right.castShadow = false;
  scene.add(pointLightFluo3Right);

  const pointLightFluo3Left = new THREE.PointLight(0xffffff, 0.5, 4, 2);
  pointLightFluo3Left.position.set(0.1, 2, -16.5);
  pointLightFluo3Left.castShadow = false;
  scene.add(pointLightFluo3Left);

  const spotLightFluo3 = new THREE.SpotLight(0xffffff, 5, 5, Math.PI / 3, 0.7, 2);
  spotLightFluo3.position.set(0, 2.3, -16.5);
  spotLightFluo3.target.position.set(0, 0, -16.5);
  spotLightFluo3.castShadow = false;
  scene.add(spotLightFluo3);
  scene.add(spotLightFluo3.target);

  // Lampu Gantung 1
  const pointLightBulb1 = new THREE.PointLight(0xffd7a3, 2.2, 4, 2);
  pointLightBulb1.position.set(11.2, 2.1, -16.5);
  pointLightBulb1.castShadow = false;
  scene.add(pointLightBulb1);

  const spotLightBulb1 = new THREE.SpotLight(0xffd7a3, 10, 6, Math.PI / 3, 0.6, 2);
  spotLightBulb1.position.set(11.2, 2.25, -16.5);
  spotLightBulb1.target.position.set(11.2, 0, -16.5);
  spotLightBulb1.castShadow = false;
  scene.add(spotLightBulb1);
  scene.add(spotLightBulb1.target);

  // Lampu Gantung 2
  const pointLightBulb2 = new THREE.PointLight(0xffd7a3, 2.2, 4, 2);
  pointLightBulb2.position.set(14.2, 2.1, -21.5);
  pointLightBulb2.castShadow = false;
  scene.add(pointLightBulb2);

  const spotLightBulb2 = new THREE.SpotLight(0xffd7a3, 10, 6, Math.PI / 3, 0.6, 2);
  spotLightBulb2.position.set(14.2, 2.25, -21.5);
  spotLightBulb2.target.position.set(14.2, 0, -21.5);
  configureSpotShadow(spotLightBulb2, 512);
  scene.add(spotLightBulb2);
  scene.add(spotLightBulb2.target);

  // Lampu Gantung 3
  const pointLightBulb3 = new THREE.PointLight(0xffd7a3, 2.2, 3.5, 2);
  pointLightBulb3.position.set(14.2, 2.1, -26.8);
  pointLightBulb3.castShadow = false;
  scene.add(pointLightBulb3);

  const spotLightBulb3 = new THREE.SpotLight(0xffd7a3, 10, 6, Math.PI / 3, 0.6, 2);
  spotLightBulb3.position.set(14.2, 2.25, -26.8);
  spotLightBulb3.target.position.set(14.2, 0, -26.8);
  spotLightBulb3.castShadow = false;
  scene.add(spotLightBulb3);
  scene.add(spotLightBulb3.target);
}

// Lighting lorong hallway_blood
export function setupHallwayBloodLighting(parent) {
  // Lampu Gantung 1
  const pointLightBulb1 = new THREE.PointLight(0xfff0dd, 1.5, 5, 1);
  pointLightBulb1.position.set(14.2, 1.6, -26.8);
  pointLightBulb1.castShadow = false;
  parent.add(pointLightBulb1);

  const spotLightBulb1 = new THREE.SpotLight(0xfff0dd, 10, 6, Math.PI / 3, 0.6, 2);
  spotLightBulb1.position.set(14.2, 2.25, -26);
  spotLightBulb1.target.position.set(14.2, 0, -26);
  configureSpotShadow(spotLightBulb1, 512);
  parent.add(spotLightBulb1);
  parent.add(spotLightBulb1.target);

  const spotLightBulb2 = new THREE.SpotLight(0xfff0dd, 10, 6, Math.PI / 3, 0.6, 2);
  spotLightBulb2.position.set(14.2, 2.25, -28.5);
  spotLightBulb2.target.position.set(14.2, 0, -28.5);
  spotLightBulb2.castShadow = false;
  parent.add(spotLightBulb2);
  parent.add(spotLightBulb2.target);
}
