import * as THREE from 'three';
import { CONFIG } from '../config.js';

const CONFETTI_COLORS = [0xff5d73, 0xffcc29, 0x3ad18c, 0x3eb8ff, 0xb26bff, 0xff8c42];

export function createParticleSystem(scene) {
  const group = new THREE.Group();
  scene.add(group);

  const disposables = [];

  // 1. Translucent glossy 3D soap bubbles
  const bubbleGeo = new THREE.SphereGeometry(1, 14, 12);
  const bubbleMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6f8ff,
    roughness: 0.06,
    metalness: 0.02,
    transmission: 0,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  disposables.push(bubbleGeo, bubbleMat);

  const bubbles = [];
  for (let i = 0; i < CONFIG.PARTICLES.MAX_BUBBLES; i++) {
    const mesh = new THREE.Mesh(bubbleGeo, bubbleMat);
    mesh.visible = false;
    group.add(mesh);
    bubbles.push({
      mesh,
      active: false,
      age: 0,
      life: 1,
      baseScale: 0.14,
      vx: 0,
      vy: 0,
      vz: 0,
      driftPhase: 0,
      driftAmp: 0.25,
    });
  }

  // 2. Mud / water / rain splash droplets
  const dropletGeo = new THREE.SphereGeometry(1, 8, 8);
  const mudDropMat = new THREE.MeshStandardMaterial({
    color: 0x6e4425,
    roughness: 0.72,
    metalness: 0,
  });
  const waterDropMat = new THREE.MeshStandardMaterial({
    color: 0x62d4ff,
    roughness: 0.14,
    metalness: 0.05,
    transparent: true,
    opacity: 0.88,
  });
  disposables.push(dropletGeo, mudDropMat, waterDropMat);

  const droplets = [];
  for (let i = 0; i < CONFIG.PARTICLES.MAX_DROPLETS; i++) {
    const mesh = new THREE.Mesh(dropletGeo, mudDropMat);
    mesh.visible = false;
    group.add(mesh);
    droplets.push({
      mesh,
      active: false,
      age: 0,
      life: 0.5,
      baseScale: 0.08,
      stretchY: 1,
      vx: 0,
      vy: 0,
      vz: 0,
    });
  }

  // 3. Celebration 3D confetti
  const confettiGeo = new THREE.BoxGeometry(0.16, 0.09, 0.02);
  const confettiMats = CONFETTI_COLORS.map(
    (c) =>
      new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.32,
        metalness: 0.12,
      })
  );
  disposables.push(confettiGeo, ...confettiMats);

  const confetti = [];
  for (let i = 0; i < CONFIG.PARTICLES.MAX_CONFETTI; i++) {
    const mesh = new THREE.Mesh(confettiGeo, confettiMats[i % confettiMats.length]);
    mesh.visible = false;
    group.add(mesh);
    confetti.push({
      mesh,
      active: false,
      age: 0,
      life: 2.2,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
    });
  }

  // 4. Clean-paint gleam sparkles
  const sparkleGeo = new THREE.OctahedronGeometry(0.13, 0);
  const sparkleMat = new THREE.MeshBasicMaterial({
    color: 0xfffce0,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  });
  disposables.push(sparkleGeo, sparkleMat);

  const sparkles = [];
  for (let i = 0; i < CONFIG.PARTICLES.MAX_SPARKLES; i++) {
    const mesh = new THREE.Mesh(sparkleGeo, sparkleMat);
    mesh.visible = false;
    group.add(mesh);
    sparkles.push({
      mesh,
      active: false,
      age: 0,
      life: 0.75,
      baseScale: 1,
      rotSpeed: 4,
    });
  }

  // 5. Cheerful animated 3D Raincloud for shower rinsing!
  const rainCloud = new THREE.Group();
  rainCloud.visible = false;
  const cloudPuffGeo = new THREE.SphereGeometry(0.62, 16, 12);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xe3f4ff,
    roughness: 0.52,
    metalness: 0.02,
  });
  disposables.push(cloudPuffGeo, cloudMat);
  [
    [0, 0.16, 0, 1.15],
    [-0.68, -0.02, 0.06, 0.88],
    [0.72, -0.04, -0.04, 0.9],
    [-0.32, 0.42, -0.08, 0.78],
    [0.34, 0.38, 0.08, 0.82],
  ].forEach(([x, y, z, s]) => {
    const puff = new THREE.Mesh(cloudPuffGeo, cloudMat);
    puff.position.set(x, y, z);
    puff.scale.set(s * 1.15, s * 0.86, s * 0.84);
    rainCloud.add(puff);
  });
  group.add(rainCloud);

  let rainActive = false;
  let rainElapsed = 0;
  let rainDropAccum = 0;
  let rainWorldX = -3.6;

  let bubbleCursor = 0;
  let dropletCursor = 0;
  let confettiCursor = 0;
  let sparkleCursor = 0;

  function spawnBubbles(worldPos, count = 3) {
    for (let i = 0; i < count; i++) {
      const p = bubbles[bubbleCursor];
      bubbleCursor = (bubbleCursor + 1) % bubbles.length;
      p.active = true;
      p.age = 0;
      p.life = 0.85 + Math.random() * 0.75;
      p.baseScale = 0.08 + Math.random() * 0.12;
      p.vx = (Math.random() - 0.5) * 0.9;
      p.vy = 1.1 + Math.random() * 1.15;
      p.vz = (Math.random() - 0.3) * 0.7;
      p.driftPhase = Math.random() * Math.PI * 2;
      p.driftAmp = 0.25 + Math.random() * 0.35;
      p.mesh.position.set(
        worldPos.x + (Math.random() - 0.5) * 0.25,
        worldPos.y + (Math.random() - 0.5) * 0.25,
        worldPos.z + 0.1 + Math.random() * 0.2
      );
      p.mesh.scale.setScalar(0.01);
      p.mesh.visible = true;
    }
  }

  function spawnSplash(worldPos, count = 4, isWater = false) {
    for (let i = 0; i < count; i++) {
      const p = droplets[dropletCursor];
      dropletCursor = (dropletCursor + 1) % droplets.length;
      p.active = true;
      p.age = 0;
      p.life = 0.32 + Math.random() * 0.22;
      p.baseScale = 0.045 + Math.random() * 0.05;
      p.stretchY = isWater ? 1.55 : 1.0;
      p.vx = (Math.random() - 0.5) * (isWater ? 4.2 : 3.2);
      p.vy = (isWater ? 2.0 : 1.5) + Math.random() * 2.2;
      p.vz = 0.8 + Math.random() * 1.8;
      p.mesh.material = isWater ? waterDropMat : mudDropMat;
      p.mesh.position.copy(worldPos);
      p.mesh.scale.set(p.baseScale, p.baseScale * p.stretchY, p.baseScale);
      p.mesh.visible = true;
    }
  }

  function spawnRaindrops(cloudX, cloudY, count = 4) {
    for (let i = 0; i < count; i++) {
      const p = droplets[dropletCursor];
      dropletCursor = (dropletCursor + 1) % droplets.length;
      p.active = true;
      p.age = 0;
      p.life = 0.52 + Math.random() * 0.18;
      p.baseScale = 0.045 + Math.random() * 0.025;
      p.stretchY = 2.6;
      p.vx = (Math.random() - 0.5) * 0.45;
      p.vy = -5.4 - Math.random() * 2.2;
      p.vz = (Math.random() - 0.5) * 0.4;
      p.mesh.material = waterDropMat;
      p.mesh.position.set(
        cloudX + (Math.random() - 0.5) * 1.8,
        cloudY - 0.25,
        0.35 + (Math.random() - 0.5) * 0.9
      );
      p.mesh.scale.set(p.baseScale, p.baseScale * p.stretchY, p.baseScale);
      p.mesh.visible = true;
    }
  }

  function triggerRaincloud() {
    rainActive = true;
    rainElapsed = 0;
    rainDropAccum = 0;
    rainWorldX = -3.8;
    rainCloud.visible = true;
    rainCloud.position.set(rainWorldX, 4.15, 0.35);
    rainCloud.scale.setScalar(0.01);
  }

  function getRaincloudState() {
    return {
      active: rainActive,
      worldX: rainWorldX,
      progress: rainActive ? Math.min(1, rainElapsed / CONFIG.TIMINGS.RAINCLOUD_S) : 0,
    };
  }

  function spawnCelebrationConfetti(centerPos, count = 64) {
    for (let i = 0; i < count; i++) {
      const p = confetti[confettiCursor];
      confettiCursor = (confettiCursor + 1) % confetti.length;
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.4 + Math.random() * 3.4;
      p.active = true;
      p.age = 0;
      p.life = 1.6 + Math.random() * 0.9;
      p.vx = Math.cos(angle) * speed * 1.25;
      p.vy = 3.2 + Math.random() * 3.4;
      p.vz = Math.sin(angle) * speed * 0.7 + 0.6;
      p.rx = (Math.random() - 0.5) * 11;
      p.ry = (Math.random() - 0.5) * 11;
      p.rz = (Math.random() - 0.5) * 11;
      p.mesh.position.set(
        centerPos.x + (Math.random() - 0.5) * 2.2,
        centerPos.y + (Math.random() - 0.2) * 1.2,
        centerPos.z + (Math.random() - 0.5) * 1.0
      );
      p.mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      p.mesh.scale.setScalar(0.85 + Math.random() * 0.65);
      p.mesh.visible = true;
    }
  }

  function spawnSparkles(centerPos, spreadX = 2.1, spreadY = 1.2, count = 6) {
    for (let i = 0; i < count; i++) {
      const p = sparkles[sparkleCursor];
      sparkleCursor = (sparkleCursor + 1) % sparkles.length;
      p.active = true;
      p.age = 0;
      p.life = 0.55 + Math.random() * 0.45;
      p.baseScale = 0.7 + Math.random() * 0.9;
      p.rotSpeed = 3.5 + Math.random() * 4;
      p.mesh.position.set(
        centerPos.x + (Math.random() - 0.5) * spreadX * 2,
        centerPos.y + (Math.random() - 0.5) * spreadY * 2,
        centerPos.z + 0.7 + Math.random() * 0.7
      );
      p.mesh.scale.setScalar(0.01);
      p.mesh.visible = true;
    }
  }

  function spawnBubbleWave(centerPos, count = 22) {
    const tmp = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      tmp.set(
        centerPos.x + (Math.random() - 0.5) * 5.6,
        0.3 + Math.random() * 1.5,
        centerPos.z + (Math.random() - 0.3) * 1.5
      );
      spawnBubbles(tmp, 1);
    }
  }

  function clear() {
    rainActive = false;
    rainElapsed = 0;
    rainCloud.visible = false;
    for (const p of bubbles) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const p of droplets) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const p of confetti) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const p of sparkles) {
      p.active = false;
      p.mesh.visible = false;
    }
  }

  function update(dt) {
    if (rainActive) {
      rainElapsed += dt;
      const t = rainElapsed / CONFIG.TIMINGS.RAINCLOUD_S;
      if (t >= 1) {
        rainActive = false;
        rainCloud.visible = false;
      } else {
        rainWorldX = THREE.MathUtils.lerp(-3.8, 3.8, t);
        const bobY = 4.15 + Math.sin(rainElapsed * 6) * 0.12;
        const edgeScale = t < 0.14 ? t / 0.14 : t > 0.84 ? (1 - t) / 0.16 : 1;
        rainCloud.position.set(rainWorldX, bobY, 0.35);
        rainCloud.scale.setScalar(Math.max(0.01, edgeScale));

        rainDropAccum += dt;
        while (rainDropAccum >= 0.032) {
          rainDropAccum -= 0.032;
          spawnRaindrops(rainWorldX, bobY, 3);
        }
      }
    }

    for (const p of bubbles) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const t = p.age / p.life;
      p.mesh.position.x += (p.vx + Math.sin(p.age * 5 + p.driftPhase) * p.driftAmp) * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vx *= 0.96;

      let s = p.baseScale;
      if (t < 0.14) {
        s *= t / 0.14;
      } else if (t > 0.84) {
        s *= (1 - t) / 0.16;
      }
      p.mesh.scale.setScalar(Math.max(0.001, s));
    }

    for (const p of droplets) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const t = p.age / p.life;
      p.vy -= 9.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const s = Math.max(0.001, p.baseScale * (1 - t * 0.72));
      p.mesh.scale.set(s, s * p.stretchY, s);
    }

    for (const p of confetti) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const t = p.age / p.life;
      p.vy -= 4.8 * dt;
      p.vx *= 0.985;
      p.vz *= 0.985;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.rx * dt;
      p.mesh.rotation.y += p.ry * dt;
      p.mesh.rotation.z += p.rz * dt;
      if (t > 0.78) {
        p.mesh.scale.setScalar(Math.max(0.001, (1 - t) / 0.22));
      }
    }

    for (const p of sparkles) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const t = p.age / p.life;
      const bell = Math.sin(t * Math.PI);
      p.mesh.rotation.y += p.rotSpeed * dt;
      p.mesh.rotation.z += p.rotSpeed * 0.6 * dt;
      p.mesh.scale.set(
        p.baseScale * bell * 0.65,
        p.baseScale * bell * 1.45,
        p.baseScale * bell * 0.65
      );
    }
  }

  function setSplashColor(hex) {
    mudDropMat.color.set(hex);
  }

  function dispose() {
    scene.remove(group);
    for (const d of disposables) {
      d.dispose();
    }
  }

  return {
    spawnBubbles,
    spawnSplash,
    spawnCelebrationConfetti,
    spawnSparkles,
    spawnBubbleWave,
    triggerRaincloud,
    getRaincloudState,
    setSplashColor,
    clear,
    update,
    dispose,
  };
}
