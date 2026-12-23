import * as THREE from 'three';
import { CONFIG } from '../config.js';

const MUD_SHADE_DELTAS = [0, -0.06, 0.05, -0.03];
const DEFAULT_MUD_COLOR = '#6e4425';

// Deterministic tiny PRNG so mud variation looks rich and repeatable
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function distanceToSegmentSquared(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0.0001) {
    const ex = px - x1;
    const ey = py - y1;
    return ex * ex + ey * ey;
  }
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  const ex = px - projX;
  const ey = py - projY;
  return ex * ex + ey * ey;
}

export function createMudSystem(scene) {
  const flingGroup = new THREE.Group();
  scene.add(flingGroup);

  const blobGeo = new THREE.IcosahedronGeometry(1, 1);
  const mudMaterials = MUD_SHADE_DELTAS.map(
    () =>
      new THREE.MeshStandardMaterial({
        color: DEFAULT_MUD_COLOR,
        roughness: 0.86,
        metalness: 0.02,
        flatShading: true,
      })
  );

  let currentMudColor = DEFAULT_MUD_COLOR;

  function applyMudPalette(hex) {
    currentMudColor = hex;
    const base = new THREE.Color(hex);
    const hsl = { h: 0, s: 0, l: 0 };
    base.getHSL(hsl);
    mudMaterials.forEach((mat, i) => {
      const delta = MUD_SHADE_DELTAS[i];
      mat.color.setHSL(
        hsl.h,
        THREE.MathUtils.clamp(hsl.s + (delta < 0 ? 0.03 : -0.02), 0, 1),
        THREE.MathUtils.clamp(hsl.l + delta, 0.12, 0.84)
      );
    });
  }

  applyMudPalette(DEFAULT_MUD_COLOR);
  // Phase B hook: soft white foam material for future 2-step car wash mode
  const foamMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.35,
    metalness: 0.02,
  });

  const activeBlobs = [];
  const flyingBlobs = [];
  let totalBlobs = 0;
  let remainingBlobs = 0;
  let washMode = CONFIG.SCRUB.DEFAULT_WASH_MODE;
  let messType = CONFIG.SCRUB.DEFAULT_MESS_TYPE;

  const tmpWorld = new THREE.Vector3();
  const tmpEdge = new THREE.Vector3();
  const tmpRight = new THREE.Vector3();
  const tmpNormal = new THREE.Vector3();
  const tmpUp = new THREE.Vector3(0, 1, 0);
  const tmpQuat = new THREE.Quaternion();

  function buildClumpMesh(rng, radius, mat) {
    const clump = new THREE.Group();
    clump.userData.isMudClump = true;

    // Primary flattened lumpy splat
    const main = new THREE.Mesh(blobGeo, mat);
    main.scale.set(
      radius * (0.95 + rng() * 0.25),
      radius * (0.45 + rng() * 0.18),
      radius * (0.9 + rng() * 0.25)
    );
    main.rotation.set(rng() * 0.4, rng() * Math.PI * 2, rng() * 0.4);
    clump.add(main);

    // 2 overlapping smaller lobes for organic mud-clump silhouette
    const lobeCount = 2;
    for (let i = 0; i < lobeCount; i++) {
      const lobe = new THREE.Mesh(blobGeo, mat);
      const angle = rng() * Math.PI * 2;
      const offsetDist = radius * (0.42 + rng() * 0.32);
      const lobeR = radius * (0.42 + rng() * 0.24);
      lobe.position.set(Math.cos(angle) * offsetDist, -radius * 0.06, Math.sin(angle) * offsetDist);
      lobe.scale.set(lobeR, lobeR * 0.55, lobeR);
      lobe.rotation.set(rng() * 0.6, rng() * Math.PI, rng() * 0.6);
      clump.add(lobe);
    }

    return clump;
  }

  function clear() {
    for (const blob of activeBlobs) {
      if (blob.mesh.parent) {
        blob.mesh.parent.remove(blob.mesh);
      }
    }
    activeBlobs.length = 0;

    for (const f of flyingBlobs) {
      flingGroup.remove(f.mesh);
    }
    flyingBlobs.length = 0;

    totalBlobs = 0;
    remainingBlobs = 0;
  }

  function spawnForSubject(subject, roundSeed = 1) {
    clear();
    const rng = mulberry32(roundSeed * 9973 + subject.id.length * 131);

    for (let i = 0; i < subject.anchors.length; i++) {
      const anchor = subject.anchors[i];
      const radius = (anchor.radius || 0.24) * (0.88 + rng() * 0.26);
      const mat = mudMaterials[Math.floor(rng() * mudMaterials.length)];
      const clump = buildClumpMesh(rng, radius, mat);

      clump.position.set(
        anchor.position[0] + (rng() - 0.5) * 0.05,
        anchor.position[1] + (rng() - 0.5) * 0.05,
        anchor.position[2] + (rng() - 0.5) * 0.03
      );

      // Align clump's local +Y with surface normal so it hugs the toy body cleanly
      const normal = anchor.normal || [0, 0, 1];
      tmpNormal.set(normal[0], normal[1], normal[2]).normalize();
      tmpQuat.setFromUnitVectors(tmpUp, tmpNormal);
      clump.quaternion.copy(tmpQuat);
      clump.rotateY(rng() * Math.PI * 2);

      const parent = anchor.parent || subject.root;
      parent.add(clump);

      activeBlobs.push({
        id: i,
        mesh: clump,
        radius,
        state: 'dirty', // 'dirty' | 'foamy' | 'removed'
        worldPos: new THREE.Vector3(),
        screenX: 0,
        screenY: 0,
        screenRadius: 24,
        visibleInView: false,
      });
    }

    totalBlobs = activeBlobs.length;
    remainingBlobs = totalBlobs;
  }

  /**
   * Resolves a hit on a blob according to current washMode ('oneStep' in v1.0, hook for 'twoStep').
   */
  function resolveHit(blob, mode = washMode) {
    if (blob.state === 'removed') return null;

    blob.mesh.getWorldPosition(tmpWorld);
    const hitPos = tmpWorld.clone();

    if (mode === 'twoStep' && blob.state === 'dirty') {
      // Phase B hook: convert mud clump into fluffy foam cluster
      blob.state = 'foamy';
      blob.mesh.traverse((child) => {
        if (child.isMesh) {
          child.material = foamMaterial;
        }
      });
      blob.mesh.scale.setScalar(1.22);
      return { action: 'foam', worldPos: hitPos };
    }

    // Standard v1.0 1-step removal: logically remove immediately and fling visually in world space
    blob.state = 'removed';
    remainingBlobs = Math.max(0, remainingBlobs - 1);

    const worldQuat = new THREE.Quaternion();
    const worldScale = new THREE.Vector3();
    blob.mesh.getWorldQuaternion(worldQuat);
    blob.mesh.getWorldScale(worldScale);

    if (blob.mesh.parent) {
      blob.mesh.parent.remove(blob.mesh);
    }

    blob.mesh.position.copy(hitPos);
    blob.mesh.quaternion.copy(worldQuat);
    blob.mesh.scale.copy(worldScale);
    flingGroup.add(blob.mesh);

    flyingBlobs.push({
      mesh: blob.mesh,
      age: 0,
      life: 0.28,
      baseScale: worldScale.clone(),
      vx: (Math.random() - 0.5) * 4.2,
      vy: 2.2 + Math.random() * 2.0,
      vz: 2.4 + Math.random() * 1.8,
      rx: (Math.random() - 0.5) * 14,
      ry: (Math.random() - 0.5) * 14,
    });

    return { action: 'pop', worldPos: hitPos };
  }

  /**
   * Projects all active mud blobs to canvas CSS pixels and tests swept pointer segments.
   */
  function processScrub(segments, camera, viewportWidth, viewportHeight, brushRadiusPx) {
    if (segments.length === 0 || remainingBlobs === 0) return [];

    // Camera right vector for projecting blob world radius accurately into CSS pixels
    tmpRight.set(1, 0, 0).applyQuaternion(camera.quaternion);

    const hits = [];
    for (const blob of activeBlobs) {
      if (blob.state === 'removed') continue;

      blob.mesh.getWorldPosition(blob.worldPos);
      tmpWorld.copy(blob.worldPos).project(camera);
      if (tmpWorld.z < -1 || tmpWorld.z > 1) continue;

      const sx = (tmpWorld.x * 0.5 + 0.5) * viewportWidth;
      const sy = (-tmpWorld.y * 0.5 + 0.5) * viewportHeight;

      tmpEdge.copy(blob.worldPos).addScaledVector(tmpRight, blob.radius).project(camera);
      const ex = (tmpEdge.x * 0.5 + 0.5) * viewportWidth;
      const ey = (-tmpEdge.y * 0.5 + 0.5) * viewportHeight;
      const blobScreenR = Math.max(16, Math.hypot(ex - sx, ey - sy));

      blob.screenX = sx;
      blob.screenY = sy;
      blob.screenRadius = blobScreenR;

      for (const seg of segments) {
        const touchBoost = seg.pointerType === 'touch' ? CONFIG.SCRUB.TOUCH_BONUS_MULTIPLIER : 1;
        const combinedR = brushRadiusPx * touchBoost + blobScreenR;
        const distSq = distanceToSegmentSquared(sx, sy, seg.x1, seg.y1, seg.x2, seg.y2);
        if (distSq <= combinedR * combinedR) {
          const result = resolveHit(blob, washMode);
          if (result) {
            hits.push(result);
          }
          break;
        }
      }
    }

    return hits;
  }

  /**
   * Pops one remaining blob for the auto-finish cascade.
   */
  function popNextRemaining() {
    for (const blob of activeBlobs) {
      if (blob.state !== 'removed') {
        return resolveHit(blob, 'oneStep');
      }
    }
    return null;
  }

  function update(dt) {
    for (let i = flyingBlobs.length - 1; i >= 0; i--) {
      const f = flyingBlobs[i];
      f.age += dt;
      if (f.age >= f.life) {
        flingGroup.remove(f.mesh);
        flyingBlobs.splice(i, 1);
        continue;
      }
      const t = f.age / f.life;
      f.vy -= 11 * dt;
      f.mesh.position.x += f.vx * dt;
      f.mesh.position.y += f.vy * dt;
      f.mesh.position.z += f.vz * dt;
      f.mesh.rotation.x += f.rx * dt;
      f.mesh.rotation.y += f.ry * dt;

      const scaleFactor = Math.max(0.001, 1 - t * t);
      f.mesh.scale.copy(f.baseScale).multiplyScalar(scaleFactor);
    }
  }

  function shouldAutoFinish() {
    if (totalBlobs === 0) return false;
    return remainingBlobs <= Math.floor(totalBlobs * CONFIG.SCRUB.AUTO_FINISH_REMAINING_RATIO);
  }

  function getProgress() {
    if (totalBlobs === 0) return 1;
    return 1 - remainingBlobs / totalBlobs;
  }

  function getRemainingCount() {
    return remainingBlobs;
  }

  function getTotalCount() {
    return totalBlobs;
  }

  function setMudColor(hex) {
    applyMudPalette(hex);
  }

  function getMudColor() {
    return currentMudColor;
  }

  function setWashMode(nextMode) {
    washMode = nextMode === 'twoStep' ? 'twoStep' : 'oneStep';
  }

  function setMessType(nextType) {
    messType = nextType || 'mud';
  }

  function dispose() {
    clear();
    scene.remove(flingGroup);
    blobGeo.dispose();
    for (const mat of mudMaterials) mat.dispose();
    foamMaterial.dispose();
  }

  return {
    spawnForSubject,
    processScrub,
    resolveHit,
    popNextRemaining,
    update,
    clear,
    shouldAutoFinish,
    getProgress,
    getRemainingCount,
    getTotalCount,
    setMudColor,
    getMudColor,
    setWashMode,
    setMessType,
    getMessType: () => messType,
    dispose,
  };
}
