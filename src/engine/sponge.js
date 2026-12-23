import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CONFIG } from '../config.js';

export function createSponge(foregroundScene) {
  const root = new THREE.Group();
  root.visible = false;
  foregroundScene.add(root);

  const visual = new THREE.Group();
  // Friendly tilted 3D orientation so the toddler sees depth, green scrub pad, and suds
  visual.rotation.set(0.28, -0.24, -0.18);
  root.add(visual);

  const disposables = [];

  // Main chunky yellow foam body
  const bodyGeo = new RoundedBoxGeometry(1.18, 0.78, 0.44, 4, 0.14);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xffdf40,
    roughness: 0.48,
    metalness: 0.02,
  });
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  visual.add(bodyMesh);
  disposables.push(bodyGeo, bodyMat);

  // Mint-teal scrub backing layer on top edge
  const scrubGeo = new RoundedBoxGeometry(1.16, 0.18, 0.43, 3, 0.06);
  const scrubMat = new THREE.MeshStandardMaterial({
    color: 0x39c99b,
    roughness: 0.65,
    metalness: 0.02,
  });
  const scrubMesh = new THREE.Mesh(scrubGeo, scrubMat);
  scrubMesh.position.set(0, 0.36, 0);
  visual.add(scrubMesh);
  disposables.push(scrubGeo, scrubMat);

  // Cute darker yellow sponge dimples on the front face
  const dimpleGeo = new THREE.SphereGeometry(0.065, 10, 8);
  const dimpleMat = new THREE.MeshStandardMaterial({
    color: 0xe6b41e,
    roughness: 0.62,
  });
  const dimpleCoords = [
    [-0.36, 0.06, 0.21, 1.0],
    [-0.12, -0.14, 0.21, 0.85],
    [0.14, 0.08, 0.21, 1.1],
    [0.36, -0.09, 0.21, 0.9],
    [-0.22, -0.2, 0.21, 0.7],
    [0.02, 0.12, 0.21, 0.75],
    [0.29, 0.14, 0.21, 0.68],
  ];
  for (const [x, y, z, s] of dimpleCoords) {
    const d = new THREE.Mesh(dimpleGeo, dimpleMat);
    d.position.set(x, y, z);
    d.scale.set(s, s, 0.45);
    visual.add(d);
  }
  disposables.push(dimpleGeo, dimpleMat);

  // Fluffy glossy soap suds clinging to the corners
  const sudGeo = new THREE.SphereGeometry(0.16, 12, 10);
  const sudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.18,
    metalness: 0.05,
    transparent: true,
    opacity: 0.92,
  });
  const sudSpecs = [
    [-0.52, -0.24, 0.18, 0.95],
    [-0.36, -0.34, 0.22, 0.78],
    [0.48, 0.28, 0.18, 0.88],
    [0.54, 0.08, 0.16, 0.72],
    [0.34, 0.36, 0.16, 0.65],
    [-0.44, 0.28, 0.16, 0.62],
  ];
  const sudMeshes = [];
  for (const [x, y, z, s] of sudSpecs) {
    const m = new THREE.Mesh(sudGeo, sudMat);
    m.position.set(x, y, z);
    m.scale.setScalar(s);
    visual.add(m);
    sudMeshes.push({ mesh: m, baseScale: s, phase: Math.random() * Math.PI * 2 });
  }
  disposables.push(sudGeo, sudMat);

  let currentX = -200;
  let currentY = -200;
  let targetX = -200;
  let targetY = -200;
  let velX = 0;
  let velY = 0;
  let showAlpha = 0;
  let squishTimer = 0;
  let clock = 0;
  let basePixelSize = 72;

  function setBrushSize(brushRadiusPx) {
    basePixelSize = THREE.MathUtils.clamp(brushRadiusPx * 1.18, 56, 108);
  }

  function triggerScrubPulse() {
    squishTimer = 0.22;
  }

  function update(dt, pointerState, viewportHeight) {
    clock += dt;

    if (pointerState.visible) {
      const yOffset =
        pointerState.pointerType === 'touch' ? CONFIG.SCRUB.TOUCH_SPONGE_OFFSET_Y_PX : 0;
      targetX = pointerState.x;
      targetY = pointerState.y + yOffset;

      if (showAlpha < 0.05) {
        currentX = targetX;
        currentY = targetY;
      }
      showAlpha = Math.min(1, showAlpha + dt * 11);
    } else {
      showAlpha = Math.max(0, showAlpha - dt * 8);
    }

    if (showAlpha <= 0.005) {
      root.visible = false;
      return;
    }

    root.visible = true;
    const follow = 1 - Math.exp(-26 * dt);
    const prevX = currentX;
    const prevY = currentY;
    currentX += (targetX - currentX) * follow;
    currentY += (targetY - currentY) * follow;

    const invDt = dt > 0.0001 ? 1 / dt : 60;
    const rawVx = (currentX - prevX) * invDt;
    const rawVy = (currentY - prevY) * invDt;
    velX += (rawVx - velX) * Math.min(1, dt * 14);
    velY += (rawVy - velY) * Math.min(1, dt * 14);

    root.position.set(currentX, viewportHeight - currentY, 0);

    // Subtle playful squish when popping mud blobs
    let squishX = 1;
    let squishY = 1;
    if (squishTimer > 0) {
      squishTimer = Math.max(0, squishTimer - dt);
      const pulse = Math.sin((squishTimer / 0.22) * Math.PI);
      squishX = 1 + pulse * 0.16;
      squishY = 1 - pulse * 0.12;
    }

    const scaleEase = showAlpha * (0.65 + 0.35 * showAlpha);
    const s = basePixelSize * scaleEase;
    root.scale.set(s * squishX, s * squishY, s);

    // Tilt playfully with swipe velocity
    const tiltZ = THREE.MathUtils.clamp(-velX * 0.00045, -0.42, 0.42);
    const tiltX = THREE.MathUtils.clamp(velY * 0.00035, -0.32, 0.32);
    visual.rotation.z = -0.18 + tiltZ + Math.sin(clock * 4.5) * 0.04;
    visual.rotation.x = 0.28 + tiltX;

    // Gentle suds breathing
    for (const sud of sudMeshes) {
      const wobble = 1 + Math.sin(clock * 5.2 + sud.phase) * 0.08;
      sud.mesh.scale.setScalar(sud.baseScale * wobble);
    }
  }

  function dispose() {
    foregroundScene.remove(root);
    for (const d of disposables) {
      d.dispose();
    }
  }

  return {
    setBrushSize,
    triggerScrubPulse,
    update,
    dispose,
  };
}
