import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CONFIG } from '../config.js';

export function createSponge(foregroundScene) {
  const root = new THREE.Group();
  root.visible = false;
  foregroundScene.add(root);

  const visual = new THREE.Group();
  visual.rotation.set(0.28, -0.24, -0.18);
  root.add(visual);

  const disposables = [];

  // --- Tool 1: Chunky Soapy 3D Sponge ---
  const spongeGroup = new THREE.Group();
  visual.add(spongeGroup);

  const bodyGeo = new RoundedBoxGeometry(1.14, 0.74, 0.42, 4, 0.14);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xffdf40,
    roughness: 0.48,
    metalness: 0.02,
  });
  spongeGroup.add(new THREE.Mesh(bodyGeo, bodyMat));
  disposables.push(bodyGeo, bodyMat);

  const scrubGeo = new RoundedBoxGeometry(1.12, 0.17, 0.41, 3, 0.06);
  const scrubMat = new THREE.MeshStandardMaterial({
    color: 0x39c99b,
    roughness: 0.65,
    metalness: 0.02,
  });
  const scrubMesh = new THREE.Mesh(scrubGeo, scrubMat);
  scrubMesh.position.set(0, 0.34, 0);
  spongeGroup.add(scrubMesh);
  disposables.push(scrubGeo, scrubMat);

  const dimpleGeo = new THREE.SphereGeometry(0.06, 10, 8);
  const dimpleMat = new THREE.MeshStandardMaterial({ color: 0xe6b41e, roughness: 0.62 });
  [
    [-0.34, 0.06, 0.2, 1.0],
    [-0.12, -0.14, 0.2, 0.85],
    [0.14, 0.08, 0.2, 1.1],
    [0.34, -0.09, 0.2, 0.9],
    [-0.22, -0.18, 0.2, 0.7],
    [0.02, 0.12, 0.2, 0.75],
  ].forEach(([x, y, z, s]) => {
    const d = new THREE.Mesh(dimpleGeo, dimpleMat);
    d.position.set(x, y, z);
    d.scale.set(s, s, 0.45);
    spongeGroup.add(d);
  });
  disposables.push(dimpleGeo, dimpleMat);

  const sudGeo = new THREE.SphereGeometry(0.15, 12, 10);
  const sudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.18,
    metalness: 0.05,
    transparent: true,
    opacity: 0.92,
  });
  const sudMeshes = [];
  [
    [-0.5, -0.22, 0.18, 0.95],
    [-0.34, -0.32, 0.21, 0.78],
    [0.46, 0.26, 0.18, 0.88],
    [0.52, 0.08, 0.16, 0.72],
    [-0.42, 0.26, 0.16, 0.62],
  ].forEach(([x, y, z, s]) => {
    const m = new THREE.Mesh(sudGeo, sudMat);
    m.position.set(x, y, z);
    m.scale.setScalar(s);
    spongeGroup.add(m);
    sudMeshes.push({ mesh: m, baseScale: s, phase: Math.random() * Math.PI * 2 });
  });
  disposables.push(sudGeo, sudMat);

  // --- Tool 2: Chunky Toy Water Hose Nozzle ---
  const hoseGroup = new THREE.Group();
  hoseGroup.visible = false;
  visual.add(hoseGroup);

  const hoseBlueMat = new THREE.MeshStandardMaterial({ color: 0x2ea8ff, roughness: 0.28, metalness: 0.06 });
  const hoseYellowMat = new THREE.MeshStandardMaterial({ color: 0xffd233, roughness: 0.3, metalness: 0.05 });
  const hoseChromeMat = new THREE.MeshStandardMaterial({ color: 0xe6f2f8, roughness: 0.18, metalness: 0.45 });
  const sprayConeMat = new THREE.MeshBasicMaterial({
    color: 0x8be4ff,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  disposables.push(hoseBlueMat, hoseYellowMat, hoseChromeMat, sprayConeMat);

  const nozzleBarrelGeo = new THREE.CylinderGeometry(0.16, 0.22, 0.84, 16);
  const nozzleBarrel = new THREE.Mesh(nozzleBarrelGeo, hoseBlueMat);
  nozzleBarrel.rotation.z = Math.PI / 2;
  nozzleBarrel.position.set(0.32, 0.06, 0);
  hoseGroup.add(nozzleBarrel);

  const nozzleHandleGeo = new RoundedBoxGeometry(0.24, 0.62, 0.26, 3, 0.08);
  const nozzleHandle = new THREE.Mesh(nozzleHandleGeo, hoseYellowMat);
  nozzleHandle.position.set(0.56, -0.26, 0);
  nozzleHandle.rotation.z = 0.24;
  hoseGroup.add(nozzleHandle);

  const nozzleTipGeo = new THREE.CylinderGeometry(0.12, 0.18, 0.22, 16);
  const nozzleTip = new THREE.Mesh(nozzleTipGeo, hoseChromeMat);
  nozzleTip.rotation.z = Math.PI / 2;
  nozzleTip.position.set(-0.18, 0.06, 0);
  hoseGroup.add(nozzleTip);

  // Pulsing translucent water-spray fan right at the pointer hotspot
  const sprayConeGeo = new THREE.ConeGeometry(0.42, 0.74, 16, 1, true);
  const sprayCone = new THREE.Mesh(sprayConeGeo, sprayConeMat);
  sprayCone.rotation.z = -Math.PI / 2;
  sprayCone.position.set(-0.62, 0.06, 0);
  hoseGroup.add(sprayCone);
  disposables.push(nozzleBarrelGeo, nozzleHandleGeo, nozzleTipGeo, sprayConeGeo);

  // --- Tool 3: Spinny Car-Wash Roller Brush ---
  const brushGroup = new THREE.Group();
  brushGroup.visible = false;
  visual.add(brushGroup);

  const brushMagentaMat = new THREE.MeshStandardMaterial({ color: 0xff5fa2, roughness: 0.32, metalness: 0.04 });
  const brushAquaMat = new THREE.MeshStandardMaterial({ color: 0x3ad7c9, roughness: 0.32, metalness: 0.04 });
  disposables.push(brushMagentaMat, brushAquaMat);

  const rollerPivot = new THREE.Group();
  brushGroup.add(rollerPivot);

  const drumGeo = new THREE.CylinderGeometry(0.34, 0.34, 1.04, 18);
  const drum = new THREE.Mesh(drumGeo, brushAquaMat);
  drum.rotation.z = Math.PI / 2;
  rollerPivot.add(drum);

  // Colorful bristle fins around the spinning roller drum
  const bristleGeo = new RoundedBoxGeometry(0.96, 0.14, 0.14, 2, 0.04);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const fin = new THREE.Mesh(bristleGeo, i % 2 === 0 ? brushMagentaMat : sudMat);
    fin.position.set(0, Math.cos(a) * 0.38, Math.sin(a) * 0.38);
    fin.rotation.x = a;
    rollerPivot.add(fin);
  }

  const brushHandleGeo = new RoundedBoxGeometry(0.22, 0.62, 0.22, 3, 0.06);
  const brushHandle = new THREE.Mesh(brushHandleGeo, hoseYellowMat);
  brushHandle.position.set(0.64, -0.22, 0);
  brushHandle.rotation.z = -0.35;
  brushGroup.add(brushHandle);
  disposables.push(drumGeo, bristleGeo, brushHandleGeo);

  let activeTool = CONFIG.SCRUB.DEFAULT_WASH_TOOL;
  let currentX = -200;
  let currentY = -200;
  let targetX = -200;
  let targetY = -200;
  let velX = 0;
  let velY = 0;
  let showAlpha = 0;
  let squishTimer = 0;
  let clock = 0;
  let basePixelSize = 58;

  function setTool(tool) {
    activeTool = tool === 'hose' || tool === 'brush' ? tool : 'sponge';
    spongeGroup.visible = activeTool === 'sponge';
    hoseGroup.visible = activeTool === 'hose';
    brushGroup.visible = activeTool === 'brush';
    squishTimer = 0.2;
  }

  function getTool() {
    return activeTool;
  }

  function setBrushSize(brushRadiusPx) {
    basePixelSize = THREE.MathUtils.clamp(brushRadiusPx * 1.28, 48, 86);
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

    const tiltZ = THREE.MathUtils.clamp(-velX * 0.00045, -0.42, 0.42);
    const tiltX = THREE.MathUtils.clamp(velY * 0.00035, -0.32, 0.32);
    visual.rotation.z = -0.18 + tiltZ + Math.sin(clock * 4.5) * 0.04;
    visual.rotation.x = 0.28 + tiltX;

    if (activeTool === 'sponge') {
      for (const sud of sudMeshes) {
        const wobble = 1 + Math.sin(clock * 5.2 + sud.phase) * 0.08;
        sud.mesh.scale.setScalar(sud.baseScale * wobble);
      }
    } else if (activeTool === 'hose') {
      const jetPulse = 0.88 + Math.sin(clock * 26) * 0.18;
      sprayCone.scale.set(jetPulse, 0.92 + Math.cos(clock * 22) * 0.14, jetPulse);
      sprayConeMat.opacity = squishTimer > 0 ? 0.72 : 0.48;
    } else if (activeTool === 'brush') {
      const speed = Math.hypot(velX, velY);
      const spinRate = 5.5 + Math.min(18, speed * 0.025) + (squishTimer > 0 ? 8 : 0);
      rollerPivot.rotation.x += spinRate * dt;
    }
  }

  function dispose() {
    foregroundScene.remove(root);
    for (const d of disposables) {
      d.dispose();
    }
  }

  return {
    setTool,
    getTool,
    setBrushSize,
    triggerScrubPulse,
    update,
    dispose,
  };
}
