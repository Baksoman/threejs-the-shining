import * as THREE from 'three';
import { setupAxesHelper } from './axesHelper.js';
import { setupCamera } from './camera.js';
import { setupCameraDebug } from './cameraDebug.js';
import { TOTAL_DURATION, updateCinematic } from './cinematic.js';
import { setupLighting } from './lighting.js';
import { getColliders, loadModels, updateModels } from './models/index.js';

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
document.body.appendChild(renderer.domElement);

// Scene, kamera, lighting, dan model
const scene = new THREE.Scene();
const { camera, updateCamera } = setupCamera(renderer);
const renderAxesHelper = setupAxesHelper();
setupLighting(scene);
loadModels(scene);

// Status pemutaran sinematik
let isCinematicActive = true;
let isPaused = false;
let elapsedTime = 0;

function toggleCameraMode() {
  isCinematicActive = !isCinematicActive;
  return isCinematicActive;
}

const { updateModeLabel } = setupCameraDebug(camera, isCinematicActive, toggleCameraMode);

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'c') {
    updateModeLabel(toggleCameraMode());
  } else if (key === ' ') {
    isPaused = !isPaused;
  } else if (key === 'r') {
    elapsedTime = 0;
    isPaused = false;
  }
});

// Handle resize layar
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Render loop
const clock = new THREE.Clock();
function animate() {
  const delta = Math.min(clock.getDelta(), 0.1);

  if (isCinematicActive) {
    if (!isPaused) {
      elapsedTime = Math.min(elapsedTime + delta, TOTAL_DURATION);
    }
    updateCinematic(camera, elapsedTime, getColliders());
  } else {
    updateCamera(getColliders());
  }

  updateModels(delta, elapsedTime);
  renderer.render(scene, camera);
  renderAxesHelper(renderer, camera);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
