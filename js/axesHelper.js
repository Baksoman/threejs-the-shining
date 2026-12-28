import * as THREE from 'three';

const HELPER_SIZE = 150;
const HELPER_MARGIN = 16;
const AXIS_LENGTH = 0.9;
const LABEL_OFFSET = 1.18;

const AXIS_DEFINITIONS = [
  { label: 'X+', direction: [1, 0, 0], color: '#ff3b30', radius: 0.035, isNegative: false },
  { label: 'X-', direction: [-1, 0, 0], color: '#9e1c16', radius: 0.024, isNegative: true },
  { label: 'Y+', direction: [0, 1, 0], color: '#34c759', radius: 0.035, isNegative: false },
  { label: 'Y-', direction: [0, -1, 0], color: '#1b6e30', radius: 0.024, isNegative: true },
  { label: 'Z+', direction: [0, 0, 1], color: '#2f80ff', radius: 0.035, isNegative: false },
  { label: 'Z-', direction: [0, 0, -1], color: '#19468f', radius: 0.024, isNegative: true },
];

// Membuat batang silinder untuk satu arah sumbu agar tebal dan terbaca depth buffer
function createAxisRod(direction, color, radius) {
  const geometry = new THREE.CylinderGeometry(radius, radius, AXIS_LENGTH, 12);
  const material = new THREE.MeshBasicMaterial({ color });
  const rod = new THREE.Mesh(geometry, material);

  const axisVector = new THREE.Vector3(direction[0], direction[1], direction[2]);
  const upVector = new THREE.Vector3(0, 1, 0);
  rod.quaternion.setFromUnitVectors(upVector, axisVector);
  rod.position.copy(axisVector).multiplyScalar(AXIS_LENGTH / 2);
  return rod;
}

// Membuat badge label lingkaran kontras tinggi dengan depth test aktif
function createAxisBadge(text, backgroundColor, isNegative) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;

  const context = canvas.getContext('2d');
  context.beginPath();
  context.arc(64, 64, 54, 0, Math.PI * 2);
  context.fillStyle = backgroundColor;
  context.fill();

  context.lineWidth = 8;
  context.strokeStyle = isNegative ? '#cccccc' : '#ffffff';
  context.stroke();

  context.font = 'bold 52px sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#ffffff';
  context.fillText(text, 64, 68);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const material = new THREE.SpriteMaterial({
    map: texture,
    alphaTest: 0.5,
    depthTest: true,
    depthWrite: true,
  });

  const sprite = new THREE.Sprite(material);
  const scale = isNegative ? 0.42 : 0.48;
  sprite.scale.set(scale, scale, 1);
  return sprite;
}

// Menyiapkan penunjuk arah sumbu X+, X-, Y+, Y-, Z+, Z- di kanan atas layar
export function setupAxesHelper() {
  const axesScene = new THREE.Scene();
  const axesCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 10);

  // Titik pusat sumbu
  const centerGeometry = new THREE.SphereGeometry(0.085, 16, 16);
  const centerMaterial = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const centerSphere = new THREE.Mesh(centerGeometry, centerMaterial);
  axesScene.add(centerSphere);

  // Tambahkan keenam batang dan badge label
  for (const definition of AXIS_DEFINITIONS) {
    const rod = createAxisRod(definition.direction, definition.color, definition.radius);
    axesScene.add(rod);

    const badge = createAxisBadge(
      definition.label,
      definition.color,
      definition.isNegative
    );
    badge.position.set(
      definition.direction[0] * LABEL_OFFSET,
      definition.direction[1] * LABEL_OFFSET,
      definition.direction[2] * LABEL_OFFSET
    );
    axesScene.add(badge);
  }

  const previousViewport = new THREE.Vector4();
  const previousScissor = new THREE.Vector4();

  function renderAxesHelper(renderer, mainCamera) {
    axesCamera.position.set(0, 0, 4.2).applyQuaternion(mainCamera.quaternion);
    axesCamera.quaternion.copy(mainCamera.quaternion);

    const left = window.innerWidth - HELPER_SIZE - HELPER_MARGIN;
    const bottom = window.innerHeight - HELPER_SIZE - HELPER_MARGIN;

    const previousAutoClear = renderer.autoClear;
    const previousScissorTest = renderer.getScissorTest();
    const previousShadowAutoUpdate = renderer.shadowMap.autoUpdate;
    renderer.getViewport(previousViewport);
    renderer.getScissor(previousScissor);

    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = false;
    renderer.setScissorTest(true);
    renderer.setViewport(left, bottom, HELPER_SIZE, HELPER_SIZE);
    renderer.setScissor(left, bottom, HELPER_SIZE, HELPER_SIZE);
    renderer.clearDepth();
    renderer.render(axesScene, axesCamera);

    renderer.setViewport(previousViewport);
    renderer.setScissor(previousScissor);
    renderer.setScissorTest(previousScissorTest);
    renderer.autoClear = previousAutoClear;
    renderer.shadowMap.autoUpdate = previousShadowAutoUpdate;
  }

  return renderAxesHelper;
}
