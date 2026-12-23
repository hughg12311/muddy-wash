import * as THREE from 'three';
import { CONFIG } from '../config.js';

const MUD_SHADE_DELTAS = [0, -0.06, 0.05, -0.03];
const DEFAULT_MUD_COLOR = '#6e4425';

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
  const foamGeo = new THREE.SphereGeometry(1, 10, 8);
  const mudMaterials = MUD_SHADE_DELTAS.map(
    () =>
      new THREE.MeshStandardMaterial({
        color: DEFAULT_MUD_COLOR,
        roughness: 0.86,
        metalness: 0.02,
        flatShading: true,
      })
  );
  const foamMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.02,
  });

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

  const activeBlobs = [];
  const flyingBlobs = [];
  let totalBlobs = 0;
  let remainingBlobs = 0;
  let foamyBlobs = 0;
  let washMode = CONFIG.SCRUB.DEFAULT_WASH_MODE;
  let messType = CONFIG.SCRUB.DEFAULT_MESS_TYPE;

  const tmpWorld = new THREE.Vector3();
  const tmpEdge = new THREE.Vector3();
  const tmpRight = new THREE.Vector3();
  const tmpNormal = new THREE.Vector3();
  const tmpTangent1 = new THREE.Vector3();
  const tmpTangent2 = new THREE.Vector3();
  const tmpUp = new THREE.Vector3(0, 1, 0);
  const tmpAxis = new THREE.Vector3(1, 0, 0);
  const tmpQuat = new THREE.Quaternion();

  function buildFineClumpMesh(rng, radius, mat) {
    const clump = new THREE.Group();
    clump.userData.isMudClump = true;

    // Fine, flat organic mud splatter so the colorful toy stays clearly recognizable underneath
    const main = new THREE.Mesh(blobGeo, mat);
    main.scale.set(
      radius * (0.9 + rng() * 0.25),
      radius * (0.28 + rng() * 0.12),
      radius * (0.86 + rng() * 0.24)
    );
    main.rotation.set(rng() * 0.3, rng() * Math.PI * 2, rng() * 0.3);
    clump.add(main);

    // 1–2 tiny satellite splatter flecks
    const lobeCount = rng() > 0.45 ? 2 : 1;
    for (let i = 0; i < lobeCount; i++) {
      const lobe = new THREE.Mesh(blobGeo, mat);
      const angle = rng() * Math.PI * 2;
      const offsetDist = radius * (0.48 + rng() * 0.34);
      const lobeR = radius * (0.36 + rng() * 0.2);
      lobe.position.set(Math.cos(angle) * offsetDist, -radius * 0.04, Math.sin(angle) * offsetDist);
      lobe.scale.set(lobeR, lobeR * 0.36, lobeR);
      lobe.rotation.set(rng() * 0.5, rng() * Math.PI, rng() * 0.5);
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
    foamyBlobs = 0;
  }

  function spawnForSubject(subject, roundSeed = 1) {
    clear();
    const rng = mulberry32(roundSeed * 9973 + subject.id.length * 131);
    let nextId = 0;

    for (let i = 0; i < subject.anchors.length; i++) {
      const anchor = subject.anchors[i];
      const baseRadius = Math.min(anchor.radius || 0.15, 0.165);
      const normal = anchor.normal || [0, 0, 1];
      tmpNormal.set(normal[0], normal[1], normal[2]).normalize();
      tmpQuat.setFromUnitVectors(tmpUp, tmpNormal);

      // Compute two surface tangents so sub-splatters sit flush along the toy's skin
      if (Math.abs(tmpNormal.y) < 0.92) {
        tmpTangent1.crossVectors(tmpUp, tmpNormal).normalize();
      } else {
        tmpTangent1.crossVectors(tmpAxis, tmpNormal).normalize();
      }
      tmpTangent2.crossVectors(tmpNormal, tmpTangent1).normalize();

      // Spawn 2 finer mud dots per anchor zone (~84-88 detailed spots per toy)
      const subCount = 2;
      for (let s = 0; s < subCount; s++) {
        const radius =
          s === 0
            ? baseRadius * (0.76 + rng() * 0.24)
            : baseRadius * (0.56 + rng() * 0.24);
        const mat = mudMaterials[Math.floor(rng() * mudMaterials.length)];
        const clump = buildFineClumpMesh(rng, radius, mat);

        const spread = s === 0 ? 0.04 : 0.13;
        const angle = rng() * Math.PI * 2;
        const d1 = Math.cos(angle) * spread * (0.5 + rng() * 0.5);
        const d2 = Math.sin(angle) * spread * (0.5 + rng() * 0.5);

        clump.position.set(
          anchor.position[0] + tmpTangent1.x * d1 + tmpTangent2.x * d2,
          anchor.position[1] + tmpTangent1.y * d1 + tmpTangent2.y * d2,
          anchor.position[2] + tmpTangent1.z * d1 + tmpTangent2.z * d2
        );

        clump.quaternion.copy(tmpQuat);
        clump.rotateY(rng() * Math.PI * 2);

        const parent = anchor.parent || subject.root;
        parent.add(clump);

        activeBlobs.push({
          id: nextId++,
          mesh: clump,
          radius,
          state: 'dirty', // 'dirty' | 'foamy' | 'removed'
          foamCooldown: 0,
          worldPos: new THREE.Vector3(),
          screenX: 0,
          screenY: 0,
          screenRadius: 16,
        });
      }
    }

    totalBlobs = activeBlobs.length;
    remainingBlobs = totalBlobs;
    foamyBlobs = 0;
  }

  function convertBlobToFoam(blob, hitPos) {
    blob.state = 'foamy';
    blob.foamCooldown = CONFIG.TIMINGS.FOAM_RINSE_COOLDOWN_S;
    foamyBlobs += 1;

    blob.mesh.traverse((child) => {
      if (child.isMesh) {
        child.geometry = foamGeo;
        child.material = foamMaterial;
      }
    });
    blob.mesh.scale.set(1.24, 1.55, 1.24);
    return { action: 'foam', worldPos: hitPos };
  }

  function popBlobOff(blob, hitPos, wasWater = false) {
    if (blob.state === 'foamy') {
      foamyBlobs = Math.max(0, foamyBlobs - 1);
    }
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
      life: 0.26,
      baseScale: worldScale.clone(),
      vx: (Math.random() - 0.5) * (wasWater ? 5.2 : 3.8),
      vy: (wasWater ? 1.8 : 2.1) + Math.random() * 1.8,
      vz: 2.2 + Math.random() * 1.6,
      rx: (Math.random() - 0.5) * 14,
      ry: (Math.random() - 0.5) * 14,
    });

    return { action: wasWater ? 'rinse' : 'pop', worldPos: hitPos, wasFoam: wasWater };
  }

  /**
   * Resolves a hit on a blob according to active wash tool ('sponge' | 'hose' | 'brush') or rain.
   * - Sponge: turns dirty mud into puffy white soap foam; a second pass after cooldown pops foam cleanly!
   * - Hose: blasts away both foam and mud with water splashes.
   * - Brush: whirls away both mud and foam quickly in soapy bursts.
   */
  function resolveHit(blob, tool = 'sponge') {
    if (blob.state === 'removed') return null;

    blob.mesh.getWorldPosition(tmpWorld);
    const hitPos = tmpWorld.clone();

    if (tool === 'sponge' && washMode === 'foam') {
      if (blob.state === 'dirty') {
        return convertBlobToFoam(blob, hitPos);
      }
      if (blob.foamCooldown > 0) {
        return null;
      }
      return popBlobOff(blob, hitPos, false);
    }

    if (tool === 'hose' || tool === 'rain') {
      return popBlobOff(blob, hitPos, true);
    }

    // 'brush' or 'oneStep' pops directly
    return popBlobOff(blob, hitPos, false);
  }

  /**
   * Projects all active mud/foam blobs to canvas CSS pixels and tests swept pointer segments.
   */
  function processScrub(
    segments,
    camera,
    viewportWidth,
    viewportHeight,
    brushRadiusPx,
    tool = 'sponge'
  ) {
    if (segments.length === 0 || remainingBlobs === 0) return [];

    tmpRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
    const toolRadiusScale = tool === 'brush' ? 1.2 : tool === 'hose' ? 1.12 : 1.0;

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
      const blobScreenR = Math.max(10, Math.hypot(ex - sx, ey - sy));

      blob.screenX = sx;
      blob.screenY = sy;
      blob.screenRadius = blobScreenR;

      for (const seg of segments) {
        const touchBoost = seg.pointerType === 'touch' ? CONFIG.SCRUB.TOUCH_BONUS_MULTIPLIER : 1;
        const combinedR = brushRadiusPx * toolRadiusScale * touchBoost + blobScreenR;
        const distSq = distanceToSegmentSquared(sx, sy, seg.x1, seg.y1, seg.x2, seg.y2);
        if (distSq <= combinedR * combinedR) {
          const result = resolveHit(blob, tool);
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
   * Washes blobs underneath the sweeping 3D raincloud at worldX.
   * Rinses all foam immediately and washes away loosened mud spots in the rain band!
   */
  function processRainBand(cloudWorldX, bandHalfWidth = 0.72, maxPops = 4) {
    if (remainingBlobs === 0) return [];
    const hits = [];
    for (const blob of activeBlobs) {
      if (blob.state === 'removed') continue;
      if (hits.length >= maxPops) break;
      blob.mesh.getWorldPosition(blob.worldPos);
      if (Math.abs(blob.worldPos.x - cloudWorldX) <= bandHalfWidth) {
        // Rain always rinses foam immediately and washes mud steadily
        if (blob.state === 'foamy' || Math.random() < 0.65) {
          const res = resolveHit(blob, 'rain');
          if (res) hits.push(res);
        }
      }
    }
    return hits;
  }

  function popNextRemaining() {
    for (const blob of activeBlobs) {
      if (blob.state !== 'removed') {
        return popBlobOff(blob, blob.mesh.getWorldPosition(tmpWorld).clone(), blob.state === 'foamy');
      }
    }
    return null;
  }

  function update(dt) {
    for (const blob of activeBlobs) {
      if (blob.foamCooldown > 0) {
        blob.foamCooldown = Math.max(0, blob.foamCooldown - dt);
      }
    }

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

  function getFoamyCount() {
    return foamyBlobs;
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
    washMode = nextMode === 'oneStep' ? 'oneStep' : 'foam';
  }

  function setMessType(nextType) {
    messType = nextType || 'mud';
  }

  function dispose() {
    clear();
    scene.remove(flingGroup);
    blobGeo.dispose();
    foamGeo.dispose();
    for (const mat of mudMaterials) mat.dispose();
    foamMaterial.dispose();
  }

  return {
    spawnForSubject,
    processScrub,
    processRainBand,
    resolveHit,
    popNextRemaining,
    update,
    clear,
    shouldAutoFinish,
    getProgress,
    getRemainingCount,
    getFoamyCount,
    getTotalCount,
    setMudColor,
    getMudColor,
    setWashMode,
    setMessType,
    getMessType: () => messType,
    dispose,
  };
}
