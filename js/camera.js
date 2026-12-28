import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const MOVE_SPEED = 0.1;
const PLAYER_RADIUS = 0.4;
const CHECK_HEIGHTS = [0.5, 1.2]; // tinggi lutut & pinggang

export function setupCamera(renderer) {
  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 1.6, 0);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.5, -10);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.update();

  // Input WASD
  const keys = { w: false, a: false, s: false, d: false };
  const setKey = (e, pressed) => {
    const k = e.key.toLowerCase();
    if (k in keys) keys[k] = pressed;
  };
  window.addEventListener('keydown', (e) => setKey(e, true));
  window.addEventListener('keyup', (e) => setKey(e, false));

  const raycaster = new THREE.Raycaster();
  const rayOrigin = new THREE.Vector3();
  const rayDir = new THREE.Vector3();

  // Cek tabrakan sebelum bergerak
  function isBlocked(dx, dz, colliders) {
    if (!colliders.length) return false;
    const dist = Math.hypot(dx, dz);
    if (dist < 1e-5) return false;

    rayDir.set(dx / dist, 0, dz / dist);
    raycaster.far = dist + PLAYER_RADIUS;

    for (const h of CHECK_HEIGHTS) {
      rayOrigin.set(camera.position.x, h, camera.position.z);
      raycaster.set(rayOrigin, rayDir);
      if (raycaster.intersectObjects(colliders, true).length > 0) return true;
    }
    return false;
  }

  function updateCamera(colliders = []) {
    const dx = (keys.d - keys.a) * MOVE_SPEED;
    const dz = (keys.s - keys.w) * MOVE_SPEED;

    if (dx !== 0 && !isBlocked(dx, 0, colliders)) {
      camera.position.x += dx;
      controls.target.x += dx;
    }
    if (dz !== 0 && !isBlocked(0, dz, colliders)) {
      camera.position.z += dz;
      controls.target.z += dz;
    }
    controls.update();
  }

  return { camera, updateCamera };
}
