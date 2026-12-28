import * as THREE from "three";
import { getMikePosition } from "./models/mikeBike.js";

const DEFAULT_FOV = 75;
const CAMERA_COLLISION_MARGIN = 0.25;
export const TOTAL_DURATION = 110;

const collisionRaycaster = new THREE.Raycaster();
const collisionHits = [];
const rayOrigin = new THREE.Vector3();
const rayDirection = new THREE.Vector3();
const desiredPosition = new THREE.Vector3();
const lastCameraPosition = new THREE.Vector3();
let lastActiveShot = null;
const SHOTS_STATE = {
  shot2HoldStart: null,
};

// Menghaluskan transisi nilai progress antara 0 dan 1
function smoothStep(progress) {
  return progress * progress * (3 - 2 * progress);
}

// Melambat halus di akhir gerakan tanpa berhenti mendadak di awal
function easeOutCubic(progress) {
  return 1 - Math.pow(1 - progress, 3);
}

// Menahan posisi kamera tepat di depan objek jika jalur menabrak collider
function resolveCameraCollision(origin, target, colliders) {
  if (!colliders || colliders.length === 0) return target;

  rayDirection.subVectors(target, origin);
  const distance = rayDirection.length();
  if (distance < 0.001) return target;

  rayDirection.divideScalar(distance);
  collisionRaycaster.set(origin, rayDirection);
  collisionRaycaster.near = 0;
  collisionRaycaster.far = distance + CAMERA_COLLISION_MARGIN;

  collisionHits.length = 0;
  collisionRaycaster.intersectObjects(colliders, true, collisionHits);
  if (collisionHits.length > 0) {
    const safeDistance = Math.max(
      0,
      collisionHits[0].distance - CAMERA_COLLISION_MARGIN,
    );
    target.copy(origin).addScaledVector(rayDirection, safeDistance);
  }
  return target;
}

// Mengatur posisi, arah hadap, rotasi tilt, zoom, dan collision kamera
function moveCamera(camera, rawProgress, options, colliders, isNewShot) {
  const progress =
    options.smooth === false ? rawProgress : smoothStep(rawProgress);

  if (options.orbit) {
    const { center, radius, angle } = options.orbit;
    const currentAngle = THREE.MathUtils.lerp(angle[0], angle[1], progress);

    rayOrigin.set(center[0], center[1], center[2]);
    desiredPosition.set(
      center[0] + Math.cos(currentAngle) * radius,
      center[1],
      center[2] + Math.sin(currentAngle) * radius,
    );

    resolveCameraCollision(rayOrigin, desiredPosition, colliders);
    camera.position.copy(desiredPosition);
  } else if (options.from) {
    const targetPosition = options.to ?? options.from;
    desiredPosition.set(
      THREE.MathUtils.lerp(options.from[0], targetPosition[0], progress),
      THREE.MathUtils.lerp(options.from[1], targetPosition[1], progress),
      THREE.MathUtils.lerp(options.from[2], targetPosition[2], progress),
    );

    if (!isNewShot) {
      resolveCameraCollision(lastCameraPosition, desiredPosition, colliders);
    }
    camera.position.copy(desiredPosition);
  }

  lastCameraPosition.copy(camera.position);

  if (options.lookAt) {
    camera.lookAt(options.lookAt[0], options.lookAt[1], options.lookAt[2]);
  }

  // Urutan rotasi YXZ: sumbu X adalah pitch, sumbu Y adalah yaw, sumbu Z adalah roll
  if (options.tilt) {
    camera.rotation.order = "YXZ";
    if (options.tilt.pitch) {
      camera.rotation.x += THREE.MathUtils.lerp(
        options.tilt.pitch[0],
        options.tilt.pitch[1],
        progress,
      );
    }
    if (options.tilt.yaw) {
      camera.rotation.y += THREE.MathUtils.lerp(
        options.tilt.yaw[0],
        options.tilt.yaw[1],
        progress,
      );
    }
    if (options.tilt.roll) {
      camera.rotation.z += THREE.MathUtils.lerp(
        options.tilt.roll[0],
        options.tilt.roll[1],
        progress,
      );
    }
  }

  const nextFov = options.zoom
    ? THREE.MathUtils.lerp(options.zoom[0], options.zoom[1], progress)
    : DEFAULT_FOV;

  if (camera.fov !== nextFov) {
    camera.fov = nextFov;
    camera.updateProjectionMatrix();
  }
}

export const SHOTS = [
  // Shot 1
  {
    start: 0,
    end: 16,
    run: (camera, progress, colliders, isNewShot) =>
      moveCamera(
        camera,
        progress,
        {
          from: [-0.2, 1.2, 1],
          to: [-0.2, 1, -6.5],
          lookAt: [0, 0.8, -16],
          tilt: { pitch: [0.2, -0.2] },
        },
        colliders,
        isNewShot
      ),
  },
  // Shot 2
  {
    start: 16,
    end: 20,
    run: (camera, progress, colliders, isNewShot) => {
      const mikePosition = getMikePosition();
      const cameraPosition = mikePosition
        ? [mikePosition.x - 1, mikePosition.y + 1, mikePosition.z]
        : [8, 1.1, -16.3];
      const lookAtPosition = mikePosition
        ? [mikePosition.x + 2, mikePosition.y + 1, mikePosition.z]
        : [15, 1, -16.3];

      moveCamera(
        camera,
        progress,
        {
          from: cameraPosition,
          to: cameraPosition,
          lookAt: lookAtPosition,
          smooth: false,
        },
        colliders,
        isNewShot
      );
    },
  },
  {
    start: 20,
    end: 23,
    run: (camera, progress, colliders, isNewShot) => {
      const mikePosition = getMikePosition();
      const center = mikePosition
        ? [mikePosition.x, mikePosition.y + 1, mikePosition.z]
        : [14, 1.1, -18.5];
      const orbitProgress = Math.pow(progress, 1.4);
      const startLookAt = mikePosition
        ? [mikePosition.x + 2, mikePosition.y + 1, mikePosition.z]
        : [15, 1, -16.3];
      const endLookAt = [14, 1.1, -20];
      const lookAtPosition = [
        THREE.MathUtils.lerp(startLookAt[0], endLookAt[0], orbitProgress),
        THREE.MathUtils.lerp(startLookAt[1], endLookAt[1], orbitProgress),
        THREE.MathUtils.lerp(startLookAt[2], endLookAt[2], orbitProgress),
      ];

      moveCamera(
        camera,
        orbitProgress,
        {
          orbit: { center, radius: 1, angle: [Math.PI, Math.PI / 2] },
          lookAt: lookAtPosition,
          smooth: true,
        },
        colliders,
        isNewShot
      );
    },
  },
  {
    start: 23,
    end: 26,
    run: (camera, progress, colliders, isNewShot) => {
      if (isNewShot || !SHOTS_STATE.shot2HoldStart) {
        SHOTS_STATE.shot2HoldStart = [camera.position.x, camera.position.y, camera.position.z];
      }

      const startPosition = SHOTS_STATE.shot2HoldStart;
      const endPosition = [startPosition[0], startPosition[1], startPosition[2] - 1];
      const easedProgress = easeOutCubic(progress);

      moveCamera(
        camera,
        easedProgress,
        {
          from: startPosition,
          to: endPosition,
          lookAt: [14, 1.1, -20],
          smooth: false,
        },
        colliders,
        isNewShot
      );
    },
  },
  // Shot 3
  {
    start: 26,
    end: 28,
    run: (camera, progress, colliders, isNewShot) =>
      moveCamera(
        camera,
        progress,
        {
          from: [14.2, 0.59, -19.3],
          to: [14.2, 0.59, -19.3],
          lookAt: [14.2, 0.59, -17],
        },
        colliders,
        isNewShot
      ),
  },
  // Shot 4
  {
    start: 28,
    end: 34,
    run: (camera, progress, colliders, isNewShot) =>
      moveCamera(
        camera,
        progress,
        {
          from: [14.18, 0.77, -17.96],
          to: [14.18, 0.77, -17.96],
          lookAt: [14.18, 0.77, -19],
        },
        colliders,
        isNewShot
      ),
  },
  // Shot 5
  {
    start: 34,
    end: 43,
    run: (camera, progress, colliders, isNewShot) =>
      moveCamera(
        camera,
        progress,
        {
          from: [14.2, 0.59, -19.3],
          lookAt: [14.2, 0.59, -17],
        },
        colliders,
        isNewShot
      ),
  },
  // Shot 6
  {
    start: 43,
    end: 49,
    run: (camera, progress, colliders, isNewShot) =>
      moveCamera(
        camera,
        progress,
       {
          from: [14.18, 0.77, -17.96],
          to: [14.18, 0.77, -17.96],
          lookAt: [14.18, 0.77, -19],
        },
        colliders,
        isNewShot
      ),
  },
  // Shot 7
  {
    start: 49,
    end: 50,
    run: (camera, progress, colliders, isNewShot) =>
      moveCamera(
        camera,
        progress,
        {
          from: [25.4, 0.77, -23.67],
          to: [25.4, 0.77, -23.67],
          lookAt: [25.4, 0.5, -25],
        },
        colliders,
        isNewShot
      ),
  },
  // Shot 8
  {
    start: 50,
    end: 52,
    run: (camera, progress, colliders, isNewShot) =>
      moveCamera(
        camera,
        progress,
        {
          from: [14.15, 0.93, -20.23],
          to: [14.15, 0.93, -20.23],
          lookAt: [14.15, 0.93, -22],
          zoom: [75, 65]
        },
        colliders,
        isNewShot
      ),
  },
  // Shot 9
  {
    start: 52,
    end: 52.5,
    run: (camera, progress, colliders, isNewShot) =>
      moveCamera(
        camera,
        progress,
        {
          from: [25.4, 0.77, -23.67],
          to: [25.4, 0.77, -23.67],
          lookAt: [25.4, 0.5, -25],
        },
        colliders,
        isNewShot,
      ),
  },
  // Shot 10
  {
    start: 52.5,
    end: 54,
    run: (camera, progress, colliders, isNewShot) =>
      moveCamera(
        camera,
        progress,
        {
          from: [14.2, 0.59, -19.3],
          to: [14.2, 0.59, -19.3],
          lookAt: [14.2, 0.59, -17],
        },
        colliders,
        isNewShot,
      ),
  },
  // Shot 11
  {
    start: 54,
    end: 55,
    run: (camera, progress, colliders, isNewShot) =>
      moveCamera(
        camera,
        progress,
        {
          from: [14.17, 0.96, -25.89],
          to: [14.17, 0.96, -25.89],
          lookAt: [14.17, 0.96, -27],
          zoom: [75, 65]
        },
        colliders,
        isNewShot,
      ),
  },
  // Shot 12
  {
    start: 55,
    end: 56,
    run: (camera, progress, colliders, isNewShot) =>
      moveCamera(
        camera,
        progress,
        {
          from: [25.4, 0.77, -23.67],
          to: [25.4, 0.77, -23.67],
          lookAt: [25.4, 0.5, -25],
        },
        colliders,
        isNewShot,
      ),
  },
  // Shot 13
  {
    start: 56,
    end: 58,
    run: (camera, progress, colliders, isNewShot) =>
      moveCamera(
        camera,
        progress,
        {
          from: [14.17, 0.96, -27.1],
          to: [14.17, 0.96, -27.1],
          lookAt: [14.4, 0.96, -30],
          zoom: [75, 65]
        },
        colliders,
        isNewShot,
      ),
  },
  // Shot 14
  {
    start: 58,
    end: 59,
    run: (camera, progress, colliders, isNewShot) =>
      moveCamera(
        camera,
        progress,
        {
          from: [25.4, 0.77, -23.67],
          to: [25.4, 0.77, -23.67],
          lookAt: [25.4, 0.5, -25],
        },
        colliders,
        isNewShot,
      ),
  },
  // Shot 15
  {
    start: 59,
    end: 72,
    run: (camera, progress, colliders, isNewShot) =>
      moveCamera(
        camera,
        progress,
        {
          from: [14.2, 0.53, -19.18],
          to: [14.2, 0.53, -19.18],
          lookAt: [14.2, 0.53, -17],
        },
        colliders,
        isNewShot,
      ),
  },
  // Shot 16
  {
    start: 72,
    end: 75,
    run: (camera, progress, colliders, isNewShot) =>
      moveCamera(
        camera,
        progress,
        {
          from: [14.15, 0.93, -20.23],
          to: [14.15, 0.93, -20.23],
          lookAt: [14.15, 0.93, -22],
          zoom: [65, 75]
        },
        colliders,
        isNewShot,
      ),
  },
  // Shot 17
  {
    start: 75,
    end: 85,
    run: (camera, progress, colliders, isNewShot) =>
      moveCamera(
        camera,
        progress,
        {
          from: [14.2, 0.53, -19.18],
          to: [14.2, 0.53, -19.18],
          lookAt: [14.2, 0.53, -17],
        },
        colliders,
        isNewShot,
      ),
  },
  // Shot 18
  {
    start: 85,
    end: 87,
    run: (camera, progress, colliders, isNewShot) =>
      moveCamera(
        camera,
        progress,
        {
          from: [14.18, 0.77, -17.96],
          to: [14.18, 0.77, -17.96],
          lookAt: [14.18, 0.77, -19],
        },
        colliders,
        isNewShot,
      ),
  },
  // Shot 19
  {
    start: 87,
    end: 110,
    run: (camera, progress, colliders, isNewShot) =>
      moveCamera(
        camera,
        progress,
        {
          from: [14.2, 0.53, -19.18],
          to: [14.2, 0.53, -19.18],
          lookAt: [14.2, 0.53, -17],
        },
        colliders,
        isNewShot,
      ),
  },
];

// Memperbarui posisi kamera berdasarkan waktu sinematik dan daftar collider
export function updateCinematic(camera, elapsedTime, colliders = []) {
  const clampedTime = THREE.MathUtils.clamp(elapsedTime, 0, TOTAL_DURATION);
  const activeShot = SHOTS.find(
    (shot) => clampedTime >= shot.start && clampedTime < shot.end,
  );
  if (!activeShot) return;

  const isNewShot = activeShot !== lastActiveShot;
  lastActiveShot = activeShot;

  const shotDuration = activeShot.end - activeShot.start;
  const progress = (clampedTime - activeShot.start) / shotDuration;
  activeShot.run(camera, progress, colliders, isNewShot);
}
