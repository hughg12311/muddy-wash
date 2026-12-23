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

  // Broad chunky barrel Triceratops body
  const torso = new THREE.Mesh(new THREE.SphereGeometry(1.12, 24, 18), primaryMat);
  torso.scale.set(1.36, 0.98, 1.0);
  torso.position.set(-0.24, 1.38, 0);
  bodyGroup.add(torso);

  // Cream belly
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.96, 20, 16), bellyMat);
  belly.scale.set(1.2, 0.62, 0.88);
  belly.position.set(-0.2, 1.02, 0.08);
  bodyGroup.add(belly);

  // Decorative side spots
  const spotGeo = new THREE.SphereGeometry(0.18, 12, 10);
  [
    [-0.92, 1.56, 0.96, 1.05],
    [-0.36, 1.76, 1.0, 0.9],
    [0.24, 1.54, 0.98, 0.95],
  ].forEach(([x, y, z, s]) => {
    const sp = new THREE.Mesh(spotGeo, darkMat);
    sp.position.set(x, y, z);
    sp.scale.set(s, s, 0.32);
    bodyGroup.add(sp);
  });

  // Four sturdy rhino-like toy legs with cream toes
  const legDefs = [
    { x: 0.56, z: 0.6, phase: 0 },
    { x: 0.56, z: -0.6, phase: Math.PI },
    { x: -0.92, z: 0.6, phase: Math.PI },
    { x: -0.92, z: -0.6, phase: 0 },
  ];
  const legPivots = [];
  const legGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.96, 16);
  const footGeo = new THREE.SphereGeometry(0.38, 14, 12);
  const toeGeo = new THREE.SphereGeometry(0.1, 10, 8);

  for (const def of legDefs) {
    const pivot = new THREE.Group();
    pivot.position.set(def.x, 0.96, def.z);
    bodyGroup.add(pivot);

    const leg = new THREE.Mesh(legGeo, primaryMat);
    leg.position.y = -0.4;
    pivot.add(leg);

    const foot = new THREE.Mesh(footGeo, primaryMat);
    foot.scale.set(1.12, 0.55, 1.02);
    foot.position.set(0.06, -0.78, 0);
    pivot.add(foot);

    for (let t = -1; t <= 1; t++) {
      const toe = new THREE.Mesh(toeGeo, bellyMat);
      toe.position.set(0.38, -0.82, t * 0.14);
      toe.scale.set(0.85, 0.72, 0.85);
      pivot.add(toe);
    }

    legPivots.push({ pivot, phase: def.phase });
  }

  // Iconic Triceratops head with big scalloped frill & 3 rounded horns!
  const headPivot = new THREE.Group();
  headPivot.position.set(0.84, 1.62, 0);
  bodyGroup.add(headPivot);

  // Broad fan-shaped head shield / frill
  const frillGroup = new THREE.Group();
  frillGroup.position.set(0.12, 0.44, 0);
  frillGroup.rotation.z = 0.46;
  headPivot.add(frillGroup);

  const frillDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.98, 0.24, 24), primaryMat);
  frillDisc.rotation.z = Math.PI / 2;
  frillDisc.scale.set(1, 0.94, 1.08);
  frillGroup.add(frillDisc);

  // Cute yellow scalloped rim knobs around the frill edge
  const knobGeo = new THREE.SphereGeometry(0.15, 12, 10);
  for (let i = 0; i < 9; i++) {
    const angle = -Math.PI * 0.44 + (i / 8) * Math.PI * 0.88;
    const knob = new THREE.Mesh(knobGeo, frillTrimMat);
    knob.position.set(0.04, Math.cos(angle) * 0.96, Math.sin(angle) * 1.04);
    frillGroup.add(knob);
  }

  // Painted circular accents on the front face of the frill
  const frillSpotGeo = new THREE.SphereGeometry(0.18, 12, 10);
  [
    [0.12, 0.56, 0.48],
    [0.12, 0.56, -0.48],
  ].forEach(([x, y, z]) => {
    const fs = new THREE.Mesh(frillSpotGeo, darkMat);
    fs.scale.set(0.35, 1, 1);
    fs.position.set(x, y, z);
    frillGroup.add(fs);
  });

  // Chunky rounded head & smiling beak snout
  const headMain = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 16), primaryMat);
  headMain.scale.set(1.16, 0.95, 0.96);
  headMain.position.set(0.56, 0.08, 0);
  headPivot.add(headMain);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.45, 18, 14), primaryMat);
  snout.scale.set(1.26, 0.8, 0.86);
  snout.position.set(1.14, -0.06, 0);
  headPivot.add(snout);

  // Cute rosy cheeks
  const cheekR = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), cheekMat);
  cheekR.scale.set(1, 0.72, 0.42);
  cheekR.position.set(0.92, -0.14, 0.48);
  const cheekL = cheekR.clone();
  cheekL.position.z = -0.48;
  headPivot.add(cheekR, cheekL);

  // Big glossy eyes under the brow horns
  const eyeFront = createCuteEye(1.18);
  eyeFront.position.set(0.76, 0.14, 0.52);
  eyeFront.rotation.y = 0.28;
  const eyeBack = createCuteEye(1.18);
  eyeBack.position.set(0.76, 0.14, -0.52);
  eyeBack.rotation.y = Math.PI - 0.28;
  headPivot.add(eyeFront, eyeBack);

  // THREE ICONIC HORNS: two big brow horns + one nose horn (rounded tips for toy feel)
  const browHornGeo = new THREE.ConeGeometry(0.14, 0.96, 14);
  const browHornR = new THREE.Mesh(browHornGeo, hornMat);
  browHornR.position.set(0.96, 0.62, 0.34);
  browHornR.rotation.z = -0.88;
  browHornR.rotation.x = 0.12;
  const browHornL = new THREE.Mesh(browHornGeo, hornMat);
  browHornL.position.set(0.96, 0.62, -0.34);
  browHornL.rotation.z = -0.88;
  browHornL.rotation.x = -0.12;

  const noseHorn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 14), hornMat);
  noseHorn.position.set(1.48, 0.28, 0);
  noseHorn.rotation.z = -0.45;
  headPivot.add(browHornR, browHornL, noseHorn);

  // Chunky wagging stubby tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-1.44, 1.34, 0);
  bodyGroup.add(tailPivot);

  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.45, 16), primaryMat);
  tailCone.rotation.z = Math.PI / 2 + 0.18;
  tailCone.position.set(-0.62, -0.1, 0);
  tailPivot.add(tailCone);

  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), primaryMat);
  tailTip.position.set(-1.28, -0.22, 0);
  tailPivot.add(tailTip);

  enableShadows(root);

  // Hand-authored camera-facing mud anchors (42 blobs across barrel torso, frill, legs & tail)
  const anchors = [
    // Torso flank & back
    { parent: bodyGroup, position: [-1.22, 1.48, 0.76], normal: [-0.3, 0.1, 0.95], radius: 0.28 },
    { parent: bodyGroup, position: [-0.94, 1.84, 0.82], normal: [-0.15, 0.35, 0.92], radius: 0.29 },
    { parent: bodyGroup, position: [-0.9, 1.24, 0.98], normal: [-0.15, -0.1, 0.98], radius: 0.28 },
    { parent: bodyGroup, position: [-0.5, 2.06, 0.68], normal: [0, 0.58, 0.81], radius: 0.28 },
    { parent: bodyGroup, position: [-0.48, 1.56, 1.06], normal: [0, 0.1, 0.99], radius: 0.31 },
    { parent: bodyGroup, position: [-0.44, 1.06, 1.0], normal: [0, -0.2, 0.98], radius: 0.28 },
    { parent: bodyGroup, position: [0.0, 2.08, 0.68], normal: [0.05, 0.58, 0.81], radius: 0.29 },
    { parent: bodyGroup, position: [0.02, 1.58, 1.08], normal: [0.05, 0.1, 0.99], radius: 0.31 },
    { parent: bodyGroup, position: [0.02, 1.08, 1.02], normal: [0.05, -0.2, 0.98], radius: 0.28 },
    { parent: bodyGroup, position: [0.48, 1.9, 0.8], normal: [0.22, 0.4, 0.89], radius: 0.28 },
    { parent: bodyGroup, position: [0.54, 1.44, 1.0], normal: [0.25, 0.05, 0.97], radius: 0.29 },
    { parent: bodyGroup, position: [0.46, 1.0, 0.94], normal: [0.2, -0.2, 0.96], radius: 0.26 },
    { parent: bodyGroup, position: [-0.72, 2.24, 0.34], normal: [-0.1, 0.88, 0.46], radius: 0.26 },
    { parent: bodyGroup, position: [-0.22, 2.32, 0.3], normal: [0, 0.9, 0.42], radius: 0.27 },
    { parent: bodyGroup, position: [0.26, 2.2, 0.34], normal: [0.1, 0.88, 0.46], radius: 0.26 },
    { parent: bodyGroup, position: [-0.24, 0.84, 0.82], normal: [0, -0.45, 0.89], radius: 0.25 },
    { parent: bodyGroup, position: [0.22, 0.84, 0.8], normal: [0.15, -0.45, 0.88], radius: 0.25 },
    { parent: bodyGroup, position: [-0.7, 0.88, 0.8], normal: [-0.15, -0.4, 0.9], radius: 0.25 },

    // Front-facing sturdy legs & muddy paws
    { parent: legPivots[0].pivot, position: [0.04, -0.14, 0.34], normal: [0.1, 0, 0.99], radius: 0.25 },
    { parent: legPivots[0].pivot, position: [0.16, -0.48, 0.34], normal: [0.3, 0, 0.95], radius: 0.25 },
    { parent: legPivots[0].pivot, position: [-0.04, -0.74, 0.36], normal: [0, -0.1, 0.99], radius: 0.25 },
    { parent: legPivots[0].pivot, position: [0.3, -0.72, 0.18], normal: [0.75, 0.2, 0.63], radius: 0.22 },
    { parent: legPivots[2].pivot, position: [0.04, -0.14, 0.34], normal: [0.1, 0, 0.99], radius: 0.25 },
    { parent: legPivots[2].pivot, position: [-0.1, -0.48, 0.34], normal: [-0.2, 0, 0.98], radius: 0.25 },
    { parent: legPivots[2].pivot, position: [0.06, -0.74, 0.36], normal: [0.1, -0.1, 0.99], radius: 0.25 },
    { parent: legPivots[2].pivot, position: [0.28, -0.72, 0.18], normal: [0.75, 0.2, 0.63], radius: 0.22 },

    // Big iconic Triceratops frill & head (keeping cute eyes & smile clear!)
    { parent: frillGroup, position: [0.14, 0.68, 0.36], normal: [0.78, 0.2, 0.59], radius: 0.26 },
    { parent: frillGroup, position: [0.14, 0.32, 0.68], normal: [0.55, 0.1, 0.83], radius: 0.27 },
    { parent: frillGroup, position: [0.14, -0.12, 0.78], normal: [0.45, -0.1, 0.89], radius: 0.26 },
    { parent: frillGroup, position: [-0.12, 0.52, 0.72], normal: [-0.35, 0.2, 0.91], radius: 0.26 },
    { parent: frillGroup, position: [-0.12, 0.05, 0.86], normal: [-0.3, 0, 0.95], radius: 0.26 },
    { parent: frillGroup, position: [0.14, 0.72, -0.28], normal: [0.85, 0.3, 0.43], radius: 0.24 },
    { parent: headPivot, position: [0.46, 0.54, 0.38], normal: [0.1, 0.72, 0.69], radius: 0.25 },
    { parent: headPivot, position: [0.44, -0.18, 0.56], normal: [0, -0.2, 0.98], radius: 0.24 },
    { parent: headPivot, position: [1.14, 0.12, 0.42], normal: [0.45, 0.2, 0.87], radius: 0.24 },
    { parent: headPivot, position: [1.34, -0.12, 0.34], normal: [0.65, -0.1, 0.75], radius: 0.23 },
    { parent: headPivot, position: [1.06, 0.64, 0.38], normal: [0.2, 0.4, 0.89], radius: 0.2 },

    // Chunky wagging tail
    { parent: tailPivot, position: [-0.22, 0.04, 0.44], normal: [0, 0.15, 0.98], radius: 0.25 },
    { parent: tailPivot, position: [-0.56, -0.04, 0.36], normal: [-0.1, 0.15, 0.98], radius: 0.24 },
    { parent: tailPivot, position: [-0.9, -0.12, 0.28], normal: [-0.1, 0.15, 0.98], radius: 0.22 },
    { parent: tailPivot, position: [-1.18, -0.18, 0.2], normal: [-0.2, 0.15, 0.97], radius: 0.2 },
    { parent: tailPivot, position: [-0.42, 0.24, 0.24], normal: [0, 0.75, 0.66], radius: 0.21 },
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
      // Enthusiastic Triceratops happy hops + proud frill nod & wobble + tail wag!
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

    // Gentle idle breathing + subtle frill bob & tail wag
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
    bounds: { halfWidth: 3.18, halfHeight: 2.28, halfDepth: 1.52, centerY: 1.78 },
    setPrimaryColor,
    reset,
    update,
    dispose: () => disposeObjectTree(root),
  };
}
