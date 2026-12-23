import * as THREE from 'three';
import { createDinosaur } from './dinosaur.js';
import { createTRex } from './trex.js';
import { createStegosaurus } from './stegosaurus.js';
import { createTriceratops } from './triceratops.js';
import { createMonsterTruck } from './monsterTruck.js';
import { createGarbageTruck } from './garbageTruck.js';
import { createDigger } from './digger.js';
import { createTractor } from './tractor.js';

export function deriveAccentColor(hex, lightnessDelta = -0.14) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(
    hsl.h,
    THREE.MathUtils.clamp(hsl.s + 0.04, 0, 1),
    THREE.MathUtils.clamp(hsl.l + lightnessDelta, 0.08, 0.92)
  );
  return c;
}

export function makeGlossyMaterial(color, roughness = 0.3, metalness = 0.04) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
  });
}

export function makeMatteMaterial(color, roughness = 0.72, metalness = 0.02) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
  });
}

export function makeWindowMaterial(color = 0x7fd6ff) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.14,
    metalness: 0.12,
  });
}

export function createCuteEye(scale = 1) {
  const eye = new THREE.Group();

  const whiteGeo = new THREE.SphereGeometry(0.14 * scale, 14, 12);
  const whiteMat = makeGlossyMaterial(0xffffff, 0.18, 0.02);
  const sclera = new THREE.Mesh(whiteGeo, whiteMat);
  sclera.scale.set(1, 1.08, 0.78);

  const pupilGeo = new THREE.SphereGeometry(0.082 * scale, 12, 10);
  const pupilMat = makeGlossyMaterial(0x1f2833, 0.12, 0.05);
  const pupil = new THREE.Mesh(pupilGeo, pupilMat);
  pupil.position.set(0.02 * scale, -0.005 * scale, 0.075 * scale);

  const glintGeo = new THREE.SphereGeometry(0.032 * scale, 8, 8);
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const glint = new THREE.Mesh(glintGeo, glintMat);
  glint.position.set(0.05 * scale, 0.04 * scale, 0.125 * scale);

  eye.add(sclera, pupil, glint);
  return eye;
}

export function enableShadows(root) {
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

export function disposeObjectTree(root) {
  const geometries = new Set();
  const materials = new Set();
  root.traverse((obj) => {
    if (obj.isMesh) {
      if (obj.geometry) geometries.add(obj.geometry);
      if (Array.isArray(obj.material)) {
        for (const m of obj.material) materials.add(m);
      } else if (obj.material) {
        materials.add(obj.material);
      }
    }
  });
  for (const g of geometries) g.dispose();
  for (const m of materials) m.dispose();
}

const SUBJECT_FACTORIES = [
  { id: 'dinosaur', label: 'Brontosaurus', create: createDinosaur },
  { id: 'trex', label: 'T-Rex', create: createTRex },
  { id: 'stegosaurus', label: 'Stegosaurus', create: createStegosaurus },
  { id: 'triceratops', label: 'Triceratops', create: createTriceratops },
  { id: 'monsterTruck', label: 'Monster Truck', create: createMonsterTruck },
  { id: 'garbageTruck', label: 'Garbage Truck', create: createGarbageTruck },
  { id: 'digger', label: 'Digger', create: createDigger },
  { id: 'tractor', label: 'Tractor', create: createTractor },
];

export function createSubjectRegistry() {
  const ordered = SUBJECT_FACTORIES.map((entry) => {
    const instance = entry.create();
    instance.label = entry.label;
    return instance;
  });

  const byId = new Map(ordered.map((s) => [s.id, s]));

  function getById(id) {
    return byId.get(id) || ordered[0];
  }

  function getNextId(currentId) {
    const idx = ordered.findIndex((s) => s.id === currentId);
    const nextIdx = (idx + 1) % ordered.length;
    return ordered[nextIdx].id;
  }

  function getAll() {
    return ordered;
  }

  function dispose() {
    for (const s of ordered) {
      s.dispose();
    }
  }

  return {
    getById,
    getNextId,
    getAll,
    dispose,
  };
}
