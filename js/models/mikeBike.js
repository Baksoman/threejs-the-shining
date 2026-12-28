import * as THREE from 'three';
import { updateShadowsNear } from '../lighting.js';
import { getHallwayFloorY } from './hallway.js';

// Pengaturan Mike
const MIKE_SCALE = 0.35;
const MIKE_FLOOR_OFFSET = -0.115;

// Jalur segmen 1
const segment1Path = new THREE.CurvePath();
segment1Path.add(new THREE.LineCurve3(new THREE.Vector3(0, 0, -2), new THREE.Vector3(0, 0, -14.5)));
segment1Path.add(
  new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 0, -14.5),
    new THREE.Vector3(0, 0, -16.5),
    new THREE.Vector3(2, 0, -16.5)
  )
);
segment1Path.add(new THREE.LineCurve3(new THREE.Vector3(2, 0, -16.5), new THREE.Vector3(3.5, 0, -16.5)));

// Jalur segmen 2
const segment2Path = new THREE.CurvePath();
segment2Path.add(new THREE.LineCurve3(new THREE.Vector3(9, 0, -16.5), new THREE.Vector3(12.2, 0, -16.5)));
segment2Path.add(
  new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(12.2, 0, -16.5),
    new THREE.Vector3(14.2, 0, -16.5),
    new THREE.Vector3(14.2, 0, -19)
  )
);

// Keyframe pergerakan
const MOVEMENT_KEYFRAMES = [
  { start: 0, end: 16, path: segment1Path },
  { start: 16, end: 25, path: segment2Path },
];

// Keyframe animasi
const ANIMATION_KEYFRAMES = [
  { key: 'kayuh', start: 0, end: 25, clipName: 'kayuh', loop: true },
  { key: 'tutup_mata_1', start: 52.5, end: 54, clipName: 'tutup_mata', loop: false },
  { key: 'tutup_mata_2', start: 57, end: 75, clipName: 'tutup_mata', loop: false },
  { key: 'buka_mata', start: 75, end: 110, clipName: 'buka_mata', loop: false },
];

const targetPosition = new THREE.Vector3();
const targetDirection = new THREE.Vector3();

let mikeGroup = null;
let mikeMixer = null;
let mikeYOffset = 0;
let activeAnimationKey = null;
let activeAnimationAction = null;
let lastElapsedTime = -1;
const animationActions = {};

// Posisikan Mike di titik tertentu
function placeMikeOnPath(path, progress) {
  const clampedProgress = THREE.MathUtils.clamp(progress, 0, 1);
  path.getPointAt(clampedProgress, targetPosition);
  path.getTangentAt(clampedProgress, targetDirection);
  targetPosition.y = getHallwayFloorY(targetPosition.x, targetPosition.z) + mikeYOffset;

  mikeGroup.position.copy(targetPosition);
  mikeGroup.lookAt(
    targetPosition.x + targetDirection.x,
    targetPosition.y + targetDirection.y,
    targetPosition.z + targetDirection.z
  );
}

// Perbarui animasi Mike sesuai keyframe timeline
function updateMikeAnimation(elapsedTime, delta) {
  if (!mikeMixer) return;

  const activeKeyframe = ANIMATION_KEYFRAMES.find(
    (keyframe) => elapsedTime >= keyframe.start && elapsedTime < keyframe.end
  );
  const nextKey = activeKeyframe ? activeKeyframe.key : 'idle';

  if (nextKey !== activeAnimationKey) {
    if (activeAnimationAction) {
      activeAnimationAction.stop();
      activeAnimationAction = null;
    }

    if (activeKeyframe) {
      const nextAction = animationActions[activeKeyframe.clipName];
      if (nextAction) {
        nextAction.reset();
        nextAction.setLoop(
          activeKeyframe.loop ? THREE.LoopRepeat : THREE.LoopOnce,
          activeKeyframe.loop ? Infinity : 1
        );
        nextAction.clampWhenFinished = !activeKeyframe.loop;
        nextAction.play();
        activeAnimationAction = nextAction;
      }
    } else if (animationActions.kayuh) {
      const idleAction = animationActions.kayuh;
      idleAction.reset();
      idleAction.time = 0;
      idleAction.paused = true;
      idleAction.play();
      activeAnimationAction = idleAction;
      mikeMixer.update(0);
    }
    activeAnimationKey = nextKey;
  }

  if (elapsedTime !== lastElapsedTime) {
    mikeMixer.update(delta);
  }
}

// Mike diturunin ke lantai hallway
export function snapMikeToFloor() {
  if (!mikeGroup) return;
  mikeGroup.position.y = getHallwayFloorY(mikeGroup.position.x, mikeGroup.position.z) + mikeYOffset;
}

// Ambil posisi Mike saat ini
export function getMikePosition() {
  return mikeGroup ? mikeGroup.position : null;
}

// Muat model mike_bike.glb
export function loadMikeBike(loader, scene, modelColliders, onLoaded) {
  loader.load(
    './assets/mike_bike.glb',
    (gltf) => {
      const model = gltf.scene;
      model.rotation.y = -Math.PI / 2;
      model.traverse((object) => {
        if (object.isMesh) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });

      mikeGroup = new THREE.Group();
      mikeGroup.add(model);
      mikeGroup.scale.setScalar(MIKE_SCALE);
      mikeGroup.updateMatrixWorld(true);

      const boundingBox = new THREE.Box3().setFromObject(mikeGroup);
      mikeYOffset = -boundingBox.min.y + MIKE_FLOOR_OFFSET;

      placeMikeOnPath(segment1Path, 0);
      scene.add(mikeGroup);
      modelColliders.push(mikeGroup);

      mikeMixer = new THREE.AnimationMixer(model);
      for (const clipName of ['kayuh', 'tutup_mata', 'buka_mata']) {
        const clip = THREE.AnimationClip.findByName(gltf.animations, clipName);
        if (clip) {
          animationActions[clipName] = mikeMixer.clipAction(clip);
        }
      }

      if (onLoaded) onLoaded();
    },
    undefined,
    (error) => console.error('Error loading mike_bike:', error)
  );
}

// Perbarui posisi dan animasi Mike sesuai waktu
export function updateMikeBike(delta, elapsedTime = 0) {
  if (!mikeGroup) return;

  const activeMovement = MOVEMENT_KEYFRAMES.find(
    (keyframe) => elapsedTime >= keyframe.start && elapsedTime < keyframe.end
  );

  if (activeMovement) {
    const duration = activeMovement.end - activeMovement.start;
    const progress = (elapsedTime - activeMovement.start) / duration;
    placeMikeOnPath(activeMovement.path, progress);
    updateShadowsNear(mikeGroup.position);
  } else if (elapsedTime >= 25) {
    placeMikeOnPath(segment2Path, 1);
  } else {
    placeMikeOnPath(segment1Path, 0);
  }

  updateMikeAnimation(elapsedTime, delta);
  lastElapsedTime = elapsedTime;
}
