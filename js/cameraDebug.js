// Mengatur style dasar tombol panel debug
function applyButtonStyle(button) {
  button.style.padding = '8px 12px';
  button.style.border = '1px solid rgba(255, 255, 255, 0.35)';
  button.style.borderRadius = '6px';
  button.style.background = 'rgba(0, 0, 0, 0.65)';
  button.style.color = '#ffffff';
  button.style.fontFamily = 'sans-serif';
  button.style.fontSize = '13px';
  button.style.cursor = 'pointer';
}

// Membulatkan angka agar mudah disalin ke konfigurasi shot
function formatNumber(value) {
  return Number(value.toFixed(2));
}

// Mencetak posisi dan rotasi kamera saat ini ke console
function logCameraPosition(camera) {
  const position = [
    formatNumber(camera.position.x),
    formatNumber(camera.position.y),
    formatNumber(camera.position.z),
  ];
  const rotation = [
    formatNumber(camera.rotation.x),
    formatNumber(camera.rotation.y),
    formatNumber(camera.rotation.z),
  ];

  console.log('Camera position:', position, 'rotation (pitch, yaw, roll):', rotation);
}

// Menyiapkan tombol ganti mode dan tombol log posisi kamera
export function setupCameraDebug(camera, initialCinematicActive, onToggleMode) {
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.top = '16px';
  container.style.left = '16px';
  container.style.display = 'flex';
  container.style.gap = '8px';
  container.style.zIndex = '1000';

  const modeButton = document.createElement('button');
  applyButtonStyle(modeButton);

  const logButton = document.createElement('button');
  applyButtonStyle(logButton);
  logButton.textContent = 'Log Posisi Kamera';

  function updateModeLabel(isCinematicActive) {
    modeButton.textContent = isCinematicActive ? 'Mode: Sinematik' : 'Mode: Free Movement';
  }

  modeButton.addEventListener('click', () => {
    const nextMode = onToggleMode();
    updateModeLabel(nextMode);
  });

  logButton.addEventListener('click', () => {
    logCameraPosition(camera);
  });

  updateModeLabel(initialCinematicActive);
  container.appendChild(modeButton);
  container.appendChild(logButton);
  document.body.appendChild(container);

  return { updateModeLabel };
}
