import * as THREE from 'three';
import { GAME_STATES } from '../config.js';
import {
  createCuteEye,
  deriveAccentColor,
  disposeObjectTree,
  enableShadows,
  makeGlossyMaterial,
} from './index.js';

const DEFAULT_COLOR = '#9c72f5';

export function createTriceratops() {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const primaryMat = makeGlossyMaterial(DEFAULT_COLOR, 0.3, 0.04);
  const darkMat = makeGlossyMaterial(deriveAccentColor(DEFAULT_COLOR, -0.14), 0.35, 0.04);
  const bellyMat = makeGlossyMaterial(0xfff1c9, 0.38, 0.02);
  const hornMat = makeGlossyMaterial(0xfff5d6, 0.26, 0.03);
  const frillTrimMat = makeGlossyMaterial(0xffc940, 0.3, 0.04);
  const cheekMat = makeGlossyMaterial(0xff9eb5, 0.35, 0.02);

  // Trim athletic Triceratops body (so the wide scalloped frill & horns stand out!)
  const torso = new THREE.Mesh(new THREE.SphereGeometry(1.0, 24, 18), primaryMat);
  torso.scale.set(1.34, 0.78, 0.72);
  torso.position.set(-0.24, 1.32, 0);
  bodyGroup.add(torso);

  // Slim cream belly
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.86, 20, 16), bellyMat);
  belly.scale.set(1.18, 0.5, 0.65);
  belly.position.set(-0.2, 1.04, 0.06);
  bodyGroup.add(belly);

  // Decorative side spots flush on the trimmer flank
  const spotGeo = new THREE.SphereGeometry(0.15, 12, 10);
  [
    [-0.9, 1.44, 0.68, 1.0],
    [-0.36, 1.6, 0.7, 0.88],
    [0.22, 1.42, 0.68, 0.92],
  ].forEach(([x, y, z, s]) => {
    const sp = new THREE.Mesh(spotGeo, darkMat);
    sp.position.set(x, y, z);
    sp.scale.set(s, s, 0.28);
    bodyGroup.add(sp);
  });

  // Four sturdy, trim legs with cream toes
  const legDefs = [
    { x: 0.54, z: 0.42, phase: 0 },
    { x: 0.54, z: -0.42, phase: Math.PI },
    { x: -0.92, z: 0.42, phase: Math.PI },
    { x: -0.92, z: -0.42, phase: 0 },
  ];
  const legPivots = [];
  const legGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.98, 16);
  const footGeo = new THREE.SphereGeometry(0.29, 14, 12);
  const toeGeo = new THREE.SphereGeometry(0.08, 10, 8);

  for (const def of legDefs) {
    const pivot = new THREE.Group();
    pivot.position.set(def.x, 0.98, def.z);
    bodyGroup.add(pivot);

    const leg = new THREE.Mesh(legGeo, primaryMat);
    leg.position.y = -0.42;
    pivot.add(leg);

    const foot = new THREE.Mesh(footGeo, primaryMat);
    foot.scale.set(1.16, 0.56, 1.0);
    foot.position.set(0.05, -0.82, 0);
    pivot.add(foot);

    for (let t = -1; t <= 1; t++) {
      const toe = new THREE.Mesh(toeGeo, bellyMat);
      toe.position.set(0.3, -0.86, t * 0.11);
      toe.scale.set(0.85, 0.72, 0.85);
      pivot.add(toe);
    }

    legPivots.push({ pivot, phase: def.phase });
  }

  // Heroic Triceratops head with wide scalloped frill & 3 curved horns
  const headPivot = new THREE.Group();
  headPivot.position.set(0.78, 1.54, 0);
  bodyGroup.add(headPivot);

  const frillGroup = new THREE.Group();
  frillGroup.position.set(0.12, 0.42, 0);
  frillGroup.rotation.z = 0.46;
  headPivot.add(frillGroup);

  const frillDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.9, 0.2, 24), primaryMat);
  frillDisc.rotation.z = Math.PI / 2;
  frillDisc.scale.set(1, 0.94, 1.04);
  frillGroup.add(frillDisc);

  const knobGeo = new THREE.SphereGeometry(0.13, 12, 10);
  for (let i = 0; i < 9; i++) {
    const angle = -Math.PI * 0.44 + (i / 8) * Math.PI * 0.88;
    const knob = new THREE.Mesh(knobGeo, frillTrimMat);
    knob.position.set(0.04, Math.cos(angle) * 0.88, Math.sin(angle) * 0.94);
    frillGroup.add(knob);
  }

  const frillSpotGeo = new THREE.SphereGeometry(0.16, 12, 10);
  [
    [0.1, 0.5, 0.44],
    [0.1, 0.5, -0.44],
  ].forEach(([x, y, z]) => {
    const fs = new THREE.Mesh(frillSpotGeo, darkMat);
    fs.scale.set(0.32, 1, 1);
    fs.position.set(x, y, z);
    frillGroup.add(fs);
  });

  const headMain = new THREE.Mesh(new THREE.SphereGeometry(0.52, 20, 16), primaryMat);
  headMain.scale.set(1.18, 0.9, 0.86);
  headMain.position.set(0.52, 0.06, 0);
  headPivot.add(headMain);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 14), primaryMat);
  snout.scale.set(1.28, 0.76, 0.8);
  snout.position.set(1.04, -0.06, 0);
  headPivot.add(snout);

  const cheekR = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), cheekMat);
  cheekR.scale.set(1, 0.72, 0.42);
  cheekR.position.set(0.84, -0.12, 0.4);
  const cheekL = cheekR.clone();
  cheekL.position.z = -0.4;
  headPivot.add(cheekR, cheekL);

  const eyeFront = createCuteEye(1.08);
  eyeFront.position.set(0.7, 0.12, 0.43);
  eyeFront.rotation.y = 0.28;
  const eyeBack = createCuteEye(1.08);
  eyeBack.position.set(0.7, 0.12, -0.43);
  eyeBack.rotation.y = Math.PI - 0.28;
  headPivot.add(eyeFront, eyeBack);

  const browHornGeo = new THREE.ConeGeometry(0.12, 0.96, 14);
  const browHornR = new THREE.Mesh(browHornGeo, hornMat);
  browHornR.position.set(0.92, 0.58, 0.28);
  browHornR.rotation.z = -0.88;
  browHornR.rotation.x = 0.12;
  const browHornL = new THREE.Mesh(browHornGeo, hornMat);
  browHornL.position.set(0.92, 0.58, -0.28);
  browHornL.rotation.z = -0.88;
  browHornL.rotation.x = -0.12;

  const noseHorn = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.46, 14), hornMat);
  noseHorn.position.set(1.38, 0.24, 0);
  noseHorn.rotation.z = -0.45;
  headPivot.add(browHornR, browHornL, noseHorn);

  // Sleek wagging tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-1.38, 1.28, 0);
  bodyGroup.add(tailPivot);

  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.6, 16), primaryMat);
  tailCone.rotation.z = Math.PI / 2 + 0.16;
  tailCone.position.set(-0.7, -0.1, 0);
  tailPivot.add(tailCone);

  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), primaryMat);
  tailTip.position.set(-1.46, -0.22, 0);
  tailPivot.add(tailTip);

  enableShadows(root);

  // Flush camera-facing anchor zones on the slimmed Triceratops
  const anchors = [
    // Trim torso flank & spine
    { parent: bodyGroup, position: [-1.18, 1.38, 0.5], normal: [-0.3, 0.1, 0.95], radius: 0.16 },
    { parent: bodyGroup, position: [-0.9, 1.66, 0.56], normal: [-0.15, 0.35, 0.92], radius: 0.16 },
    { parent: bodyGroup, position: [-0.86, 1.2, 0.68], normal: [-0.15, -0.1, 0.98], radius: 0.16 },
    { parent: bodyGroup, position: [-0.48, 1.84, 0.48], normal: [0, 0.58, 0.81], radius: 0.16 },
    { parent: bodyGroup, position: [-0.46, 1.44, 0.72], normal: [0, 0.1, 0.99], radius: 0.17 },
    { parent: bodyGroup, position: [-0.42, 1.06, 0.68], normal: [0, -0.2, 0.98], radius: 0.16 },
    { parent: bodyGroup, position: [0.0, 1.86, 0.48], normal: [0.05, 0.58, 0.81], radius: 0.16 },
    { parent: bodyGroup, position: [0.02, 1.46, 0.73], normal: [0.05, 0.1, 0.99], radius: 0.17 },
    { parent: bodyGroup, position: [0.02, 1.08, 0.68], normal: [0.05, -0.2, 0.98], radius: 0.16 },
    { parent: bodyGroup, position: [0.46, 1.72, 0.56], normal: [0.22, 0.4, 0.89], radius: 0.16 },
    { parent: bodyGroup, position: [0.5, 1.36, 0.68], normal: [0.25, 0.05, 0.97], radius: 0.16 },
    { parent: bodyGroup, position: [0.44, 1.02, 0.64], normal: [0.2, -0.2, 0.96], radius: 0.15 },
    { parent: bodyGroup, position: [-0.7, 1.98, 0.24], normal: [-0.1, 0.88, 0.46], radius: 0.15 },
    { parent: bodyGroup, position: [-0.22, 2.04, 0.22], normal: [0, 0.9, 0.42], radius: 0.15 },
    { parent: bodyGroup, position: [0.24, 1.96, 0.24], normal: [0.1, 0.88, 0.46], radius: 0.15 },
    { parent: bodyGroup, position: [-0.24, 0.86, 0.56], normal: [0, -0.45, 0.89], radius: 0.15 },
    { parent: bodyGroup, position: [0.22, 0.86, 0.54], normal: [0.15, -0.45, 0.88], radius: 0.14 },
    { parent: bodyGroup, position: [-0.68, 0.88, 0.54], normal: [-0.15, -0.4, 0.9], radius: 0.14 },

    // Trim sturdy legs
    { parent: legPivots[0].pivot, position: [0.04, -0.16, 0.25], normal: [0.1, 0, 0.99], radius: 0.15 },
    { parent: legPivots[0].pivot, position: [0.12, -0.5, 0.25], normal: [0.28, 0, 0.96], radius: 0.15 },
    { parent: legPivots[0].pivot, position: [-0.02, -0.78, 0.26], normal: [0, -0.1, 0.99], radius: 0.15 },
    { parent: legPivots[0].pivot, position: [0.24, -0.78, 0.14], normal: [0.75, 0.2, 0.63], radius: 0.14 },
    { parent: legPivots[2].pivot, position: [0.04, -0.16, 0.25], normal: [0.1, 0, 0.99], radius: 0.15 },
    { parent: legPivots[2].pivot, position: [-0.08, -0.5, 0.25], normal: [-0.2, 0, 0.98], radius: 0.15 },
    { parent: legPivots[2].pivot, position: [0.04, -0.78, 0.26], normal: [0.1, -0.1, 0.99], radius: 0.15 },
    { parent: legPivots[2].pivot, position: [0.24, -0.78, 0.14], normal: [0.75, 0.2, 0.63], radius: 0.14 },

    // Scalloped frill & head (eyes & cute beak visible!)
    { parent: frillGroup, position: [0.11, 0.62, 0.34], normal: [0.78, 0.2, 0.59], radius: 0.16 },
    { parent: frillGroup, position: [0.11, 0.28, 0.62], normal: [0.55, 0.1, 0.83], radius: 0.16 },
    { parent: frillGroup, position: [0.11, -0.12, 0.7], normal: [0.45, -0.1, 0.89], radius: 0.16 },
    { parent: frillGroup, position: [-0.1, 0.48, 0.66], normal: [-0.35, 0.2, 0.91], radius: 0.16 },
    { parent: frillGroup, position: [-0.1, 0.04, 0.78], normal: [-0.3, 0, 0.95], radius: 0.16 },
    { parent: frillGroup, position: [0.11, 0.66, -0.26], normal: [0.85, 0.3, 0.43], radius: 0.15 },
    { parent: headPivot, position: [0.42, 0.46, 0.32], normal: [0.1, 0.72, 0.69], radius: 0.15 },
    { parent: headPivot, position: [0.42, -0.14, 0.46], normal: [0, -0.2, 0.98], radius: 0.14 },
    { parent: headPivot, position: [1.04, 0.1, 0.34], normal: [0.45, 0.2, 0.87], radius: 0.14 },
    { parent: headPivot, position: [1.24, -0.1, 0.28], normal: [0.65, -0.1, 0.75], radius: 0.14 },
    { parent: headPivot, position: [0.98, 0.58, 0.32], normal: [0.2, 0.4, 0.89], radius: 0.13 },

    // Sleek tail
    { parent: tailPivot, position: [-0.22, 0.04, 0.32], normal: [0, 0.15, 0.98], radius: 0.15 },
    { parent: tailPivot, position: [-0.58, -0.04, 0.26], normal: [-0.1, 0.15, 0.98], radius: 0.14 },
    { parent: tailPivot, position: [-0.94, -0.12, 0.2], normal: [-0.1, 0.15, 0.98], radius: 0.14 },
    { parent: tailPivot, position: [-1.26, -0.18, 0.14], normal: [-0.2, 0.15, 0.97], radius: 0.12 },
    { parent: tailPivot, position: [-0.44, 0.18, 0.18], normal: [0, 0.75, 0.66], radius: 0.13 },
  ];

  function setPrimaryColor(hex) {
    primaryMat.color.set(hex);
    darkMat.color.set(deriveAccentColor(hex, -0.14));
  }

  function reset() {
    bodyGroup.position.set(0, 0, 0);
    bodyGroup.rotation.set(0, 0, 0);
    headPivot.rotation.set(0, 0, 0);
    tailPivot.rotation.set(0, 0, 0);
    for (const lp of legPivots) lp.pivot.rotation.set(0, 0, 0);
  }

  function update(dt, state, stateTime) {
    if (state === GAME_STATES.ENTERING || state === GAME_STATES.EXITING) {
      const freq = 12;
      bodyGroup.position.y = Math.abs(Math.sin(stateTime * freq)) * 0.14;
      bodyGroup.rotation.z = Math.sin(stateTime * freq) * 0.035;
      headPivot.rotation.z = Math.sin(stateTime * freq - 0.5) * 0.07;
      tailPivot.rotation.y = Math.sin(stateTime * 9) * 0.3;
      for (const lp of legPivots) {
        lp.pivot.rotation.z = Math.sin(stateTime * freq + lp.phase) * 0.35;
      }
      return;
    }

    if (state === GAME_STATES.CELEBRATING) {
      const hop = Math.abs(Math.sin(stateTime * 6.4)) * 0.38;
      bodyGroup.position.y = hop;
      bodyGroup.rotation.z = Math.sin(stateTime * 6.4) * 0.06;
      headPivot.rotation.z = 0.08 + Math.sin(stateTime * 8.2) * 0.22;
      headPivot.rotation.y = Math.sin(stateTime * 4.1) * 0.16;
      tailPivot.rotation.y = Math.sin(stateTime * 15) * 0.52;
      for (const lp of legPivots) {
        lp.pivot.rotation.z = Math.sin(stateTime * 10 + lp.phase) * 0.18;
      }
      return;
    }

    bodyGroup.position.y = Math.sin(stateTime * 2.2) * 0.032;
    bodyGroup.rotation.z = Math.sin(stateTime * 1.4) * 0.014;
    headPivot.rotation.z = Math.sin(stateTime * 2.1) * 0.05;
    headPivot.rotation.y = Math.sin(stateTime * 1.5) * 0.04;
    tailPivot.rotation.y = Math.sin(stateTime * 4.4) * 0.3;
    for (const lp of legPivots) lp.pivot.rotation.z = 0;
  }

  return {
    id: 'triceratops',
    defaultColor: DEFAULT_COLOR,
    root,
    anchors,
    bounds: { halfWidth: 3.2, halfHeight: 2.24, halfDepth: 1.35, centerY: 1.72 },
    setPrimaryColor,
    reset,
    update,
    dispose: () => disposeObjectTree(root),
  };
}
