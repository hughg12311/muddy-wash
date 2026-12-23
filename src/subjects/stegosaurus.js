import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GAME_STATES } from '../config.js';
import {
  createCuteEye,
  deriveAccentColor,
  disposeObjectTree,
  enableShadows,
  makeGlossyMaterial,
} from './index.js';

const DEFAULT_COLOR = '#3eb8ff';

export function createStegosaurus() {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const primaryMat = makeGlossyMaterial(DEFAULT_COLOR, 0.3, 0.04);
  const darkMat = makeGlossyMaterial(deriveAccentColor(DEFAULT_COLOR, -0.14), 0.35, 0.04);
  const bellyMat = makeGlossyMaterial(0xfff1c9, 0.38, 0.02);
  const plateMat = makeGlossyMaterial(0xffd233, 0.26, 0.05);
  const spikeMat = makeGlossyMaterial(0xfff4d2, 0.32, 0.03);
  const cheekMat = makeGlossyMaterial(0xff9eb5, 0.35, 0.02);

  // Sleek arched Stegosaurus torso (so the yellow diamond plates really pop!)
  const torso = new THREE.Mesh(new THREE.SphereGeometry(1.0, 24, 18), primaryMat);
  torso.scale.set(1.44, 0.84, 0.64);
  torso.position.set(-0.08, 1.44, 0);
  bodyGroup.add(torso);

  // Slim cream belly
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.88, 20, 16), bellyMat);
  belly.scale.set(1.26, 0.5, 0.58);
  belly.position.set(-0.04, 1.08, 0.06);
  bodyGroup.add(belly);

  // Decorative side spots flush on the trimmer flank
  const spotGeo = new THREE.SphereGeometry(0.15, 12, 10);
  [
    [-0.78, 1.5, 0.6, 1.0],
    [-0.18, 1.72, 0.62, 0.88],
    [0.48, 1.48, 0.6, 0.92],
  ].forEach(([x, y, z, s]) => {
    const sp = new THREE.Mesh(spotGeo, darkMat);
    sp.position.set(x, y, z);
    sp.scale.set(s, s, 0.26);
    bodyGroup.add(sp);
  });

  // Prominent staggered double row of sunny-yellow diamond plates!
  const plateGeo = new RoundedBoxGeometry(0.54, 0.54, 0.13, 3, 0.06);
  const plateSpecs = [
    [-1.12, 2.02, 0.11, 0.72, 0.32],
    [-0.76, 2.28, -0.11, 0.94, 0.2],
    [-0.34, 2.48, 0.12, 1.14, 0.06],
    [0.1, 2.5, -0.12, 1.14, -0.06],
    [0.54, 2.34, 0.11, 0.95, -0.2],
    [0.92, 2.1, -0.1, 0.76, -0.34],
  ];
  for (const [x, y, z, s, rotZ] of plateSpecs) {
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.set(x, y, z);
    plate.scale.setScalar(s);
    plate.rotation.z = Math.PI / 4 + rotZ;
    bodyGroup.add(plate);
  }

  // Four trim sturdy legs (slightly taller rear legs for iconic arched stance)
  const legDefs = [
    { x: 0.76, y: 0.96, z: 0.38, len: 0.94, phase: 0 },
    { x: 0.76, y: 0.96, z: -0.38, len: 0.94, phase: Math.PI },
    { x: -0.82, y: 1.06, z: 0.38, len: 1.08, phase: Math.PI },
    { x: -0.82, y: 1.06, z: -0.38, len: 1.08, phase: 0 },
  ];
  const legPivots = [];
  const footGeo = new THREE.SphereGeometry(0.28, 14, 12);
  const toeGeo = new THREE.SphereGeometry(0.08, 10, 8);

  for (const def of legDefs) {
    const pivot = new THREE.Group();
    pivot.position.set(def.x, def.y, def.z);
    bodyGroup.add(pivot);

    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.26, def.len, 16),
      primaryMat
    );
    leg.position.y = -def.len * 0.44;
    pivot.add(leg);

    const foot = new THREE.Mesh(footGeo, primaryMat);
    foot.scale.set(1.16, 0.56, 0.98);
    foot.position.set(0.05, -def.len * 0.85, 0);
    pivot.add(foot);

    for (let t = -1; t <= 1; t++) {
      const toe = new THREE.Mesh(toeGeo, bellyMat);
      toe.position.set(0.29, -def.len * 0.89, t * 0.11);
      toe.scale.set(0.85, 0.72, 0.85);
      pivot.add(toe);
    }

    legPivots.push({ pivot, phase: def.phase });
  }

  // Slender low-slung neck & cute smiling Stego head
  const neckPivot = new THREE.Group();
  neckPivot.position.set(1.18, 1.4, 0);
  bodyGroup.add(neckPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.76, 16), primaryMat);
  neck.rotation.z = -1.2;
  neck.position.set(0.32, -0.02, 0);
  neckPivot.add(neck);

  const neckPlate = new THREE.Mesh(plateGeo, plateMat);
  neckPlate.scale.setScalar(0.54);
  neckPlate.position.set(0.24, 0.36, 0);
  neckPlate.rotation.z = Math.PI / 4 - 0.35;
  neckPivot.add(neckPlate);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 16), primaryMat);
  head.scale.set(1.3, 0.86, 0.86);
  head.position.set(0.84, 0.04, 0);
  neckPivot.add(head);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), primaryMat);
  snout.scale.set(1.22, 0.74, 0.8);
  snout.position.set(1.24, -0.04, 0);
  neckPivot.add(snout);

  const cheekR = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), cheekMat);
  cheekR.scale.set(1, 0.72, 0.42);
  cheekR.position.set(0.98, -0.09, 0.31);
  const cheekL = cheekR.clone();
  cheekL.position.z = -0.31;
  neckPivot.add(cheekR, cheekL);

  const eyeFront = createCuteEye(0.96);
  eyeFront.position.set(0.88, 0.12, 0.31);
  eyeFront.rotation.y = 0.28;
  const eyeBack = createCuteEye(0.96);
  eyeBack.position.set(0.88, 0.12, -0.31);
  eyeBack.rotation.y = Math.PI - 0.28;
  neckPivot.add(eyeFront, eyeBack);

  // Sleek spiky Stegosaurus tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-1.38, 1.38, 0);
  bodyGroup.add(tailPivot);

  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.9, 18), primaryMat);
  tailCone.rotation.z = Math.PI / 2 + 0.12;
  tailCone.position.set(-0.84, -0.08, 0);
  tailPivot.add(tailCone);

  const tailPlate = new THREE.Mesh(plateGeo, plateMat);
  tailPlate.scale.setScalar(0.56);
  tailPlate.position.set(-0.28, 0.38, 0);
  tailPlate.rotation.z = Math.PI / 4 + 0.35;
  tailPivot.add(tailPlate);

  const spikeGeo = new THREE.ConeGeometry(0.095, 0.52, 12);
  [
    [-1.12, 0.14, 0.18, 0.42, 0.35],
    [-1.12, 0.14, -0.18, -0.42, 0.35],
    [-1.48, 0.06, 0.15, 0.46, 0.45],
    [-1.48, 0.06, -0.15, -0.46, 0.45],
  ].forEach(([x, y, z, rx, rz]) => {
    const spike = new THREE.Mesh(spikeGeo, spikeMat);
    spike.position.set(x, y, z);
    spike.rotation.set(rx, 0, rz);
    tailPivot.add(spike);
  });

  enableShadows(root);

  // Flush camera-facing anchor zones on the slimmed Stegosaurus
  const anchors = [
    // Arched torso flank
    { parent: bodyGroup, position: [-1.14, 1.48, 0.44], normal: [-0.3, 0.1, 0.95], radius: 0.16 },
    { parent: bodyGroup, position: [-0.84, 1.78, 0.5], normal: [-0.15, 0.35, 0.92], radius: 0.16 },
    { parent: bodyGroup, position: [-0.8, 1.28, 0.6], normal: [-0.15, -0.1, 0.98], radius: 0.16 },
    { parent: bodyGroup, position: [-0.4, 1.98, 0.44], normal: [0, 0.55, 0.83], radius: 0.16 },
    { parent: bodyGroup, position: [-0.38, 1.54, 0.64], normal: [0, 0.1, 0.99], radius: 0.17 },
    { parent: bodyGroup, position: [-0.36, 1.12, 0.6], normal: [0, -0.2, 0.98], radius: 0.16 },
    { parent: bodyGroup, position: [0.08, 2.0, 0.44], normal: [0.05, 0.55, 0.83], radius: 0.16 },
    { parent: bodyGroup, position: [0.1, 1.56, 0.65], normal: [0.05, 0.12, 0.99], radius: 0.17 },
    { parent: bodyGroup, position: [0.1, 1.14, 0.6], normal: [0.05, -0.2, 0.98], radius: 0.16 },
    { parent: bodyGroup, position: [0.58, 1.82, 0.5], normal: [0.22, 0.4, 0.89], radius: 0.16 },
    { parent: bodyGroup, position: [0.6, 1.42, 0.6], normal: [0.22, 0.05, 0.97], radius: 0.16 },
    { parent: bodyGroup, position: [0.54, 1.06, 0.56], normal: [0.2, -0.2, 0.96], radius: 0.15 },
    { parent: bodyGroup, position: [1.02, 1.52, 0.44], normal: [0.5, 0.2, 0.84], radius: 0.15 },
    { parent: bodyGroup, position: [1.02, 1.2, 0.44], normal: [0.55, -0.1, 0.83], radius: 0.15 },
    { parent: bodyGroup, position: [-0.14, 0.88, 0.5], normal: [0, -0.45, 0.89], radius: 0.15 },
    { parent: bodyGroup, position: [0.34, 0.88, 0.48], normal: [0.15, -0.45, 0.88], radius: 0.14 },
    { parent: bodyGroup, position: [-0.6, 0.92, 0.48], normal: [-0.15, -0.4, 0.9], radius: 0.14 },

    // Muddy yellow diamond back plates
    { parent: bodyGroup, position: [-1.1, 2.02, 0.19], normal: [0, 0.1, 0.99], radius: 0.15 },
    { parent: bodyGroup, position: [-0.74, 2.28, 0.02], normal: [0, 0.15, 0.98], radius: 0.16 },
    { parent: bodyGroup, position: [-0.34, 2.48, 0.2], normal: [0, 0.1, 0.99], radius: 0.17 },
    { parent: bodyGroup, position: [0.1, 2.5, 0.02], normal: [0, 0.15, 0.98], radius: 0.17 },
    { parent: bodyGroup, position: [0.54, 2.34, 0.19], normal: [0, 0.1, 0.99], radius: 0.16 },
    { parent: bodyGroup, position: [0.9, 2.1, 0.02], normal: [0, 0.15, 0.98], radius: 0.15 },

    // Trim front-facing legs
    { parent: legPivots[0].pivot, position: [0.04, -0.16, 0.24], normal: [0.1, 0, 0.99], radius: 0.15 },
    { parent: legPivots[0].pivot, position: [0.1, -0.48, 0.24], normal: [0.25, 0, 0.97], radius: 0.15 },
    { parent: legPivots[0].pivot, position: [-0.02, -0.76, 0.25], normal: [0, -0.1, 0.99], radius: 0.15 },
    { parent: legPivots[0].pivot, position: [0.22, -0.74, 0.14], normal: [0.75, 0.2, 0.63], radius: 0.14 },
    { parent: legPivots[2].pivot, position: [0.04, -0.18, 0.24], normal: [0.1, 0, 0.99], radius: 0.15 },
    { parent: legPivots[2].pivot, position: [-0.08, -0.56, 0.24], normal: [-0.2, 0, 0.98], radius: 0.15 },
    { parent: legPivots[2].pivot, position: [0.04, -0.88, 0.25], normal: [0.1, -0.1, 0.99], radius: 0.15 },
    { parent: legPivots[2].pivot, position: [0.22, -0.86, 0.14], normal: [0.75, 0.2, 0.63], radius: 0.14 },

    // Slender neck & crown
    { parent: neckPivot, position: [0.24, 0.02, 0.28], normal: [0.1, 0.05, 0.99], radius: 0.14 },
    { parent: neckPivot, position: [0.26, 0.36, 0.1], normal: [0, 0.2, 0.98], radius: 0.13 },
    { parent: neckPivot, position: [0.66, 0.28, 0.2], normal: [0, 0.72, 0.69], radius: 0.14 },
    { parent: neckPivot, position: [0.54, -0.06, 0.29], normal: [0, -0.1, 0.99], radius: 0.14 },

    // Sleek spiky tail
    { parent: tailPivot, position: [-0.22, 0.04, 0.34], normal: [0, 0.15, 0.98], radius: 0.15 },
    { parent: tailPivot, position: [-0.28, 0.38, 0.1], normal: [0, 0.2, 0.98], radius: 0.14 },
    { parent: tailPivot, position: [-0.6, -0.02, 0.28], normal: [-0.1, 0.15, 0.98], radius: 0.15 },
    { parent: tailPivot, position: [-0.98, -0.08, 0.22], normal: [-0.1, 0.15, 0.98], radius: 0.14 },
    { parent: tailPivot, position: [-1.36, -0.14, 0.16], normal: [-0.15, 0.15, 0.97], radius: 0.13 },
    { parent: tailPivot, position: [-1.1, 0.2, 0.2], normal: [0, 0.5, 0.86], radius: 0.13 },
    { parent: tailPivot, position: [-1.48, 0.14, 0.18], normal: [0, 0.5, 0.86], radius: 0.12 },
  ];

  function setPrimaryColor(hex) {
    primaryMat.color.set(hex);
    darkMat.color.set(deriveAccentColor(hex, -0.14));
  }

  function reset() {
    bodyGroup.position.set(0, 0, 0);
    bodyGroup.rotation.set(0, 0, 0);
    neckPivot.rotation.set(0, 0, 0);
    tailPivot.rotation.set(0, 0, 0);
    for (const lp of legPivots) lp.pivot.rotation.set(0, 0, 0);
  }

  function update(dt, state, stateTime) {
    if (state === GAME_STATES.ENTERING || state === GAME_STATES.EXITING) {
      const freq = 12;
      bodyGroup.position.y = Math.abs(Math.sin(stateTime * freq)) * 0.13;
      bodyGroup.rotation.z = Math.sin(stateTime * freq) * 0.03;
      neckPivot.rotation.z = Math.sin(stateTime * freq - 0.5) * 0.06;
      tailPivot.rotation.y = Math.sin(stateTime * 9) * 0.28;
      for (const lp of legPivots) {
        lp.pivot.rotation.z = Math.sin(stateTime * freq + lp.phase) * 0.34;
      }
      return;
    }

    if (state === GAME_STATES.CELEBRATING) {
      const hop = Math.abs(Math.sin(stateTime * 6.4)) * 0.36;
      bodyGroup.position.y = hop;
      bodyGroup.rotation.z = Math.sin(stateTime * 6.4) * 0.065;
      neckPivot.rotation.z = 0.12 + Math.sin(stateTime * 9) * 0.18;
      tailPivot.rotation.y = Math.sin(stateTime * 15) * 0.58;
      tailPivot.rotation.z = Math.sin(stateTime * 7.5) * 0.18;
      for (const lp of legPivots) {
        lp.pivot.rotation.z = Math.sin(stateTime * 10 + lp.phase) * 0.18;
      }
      return;
    }

    bodyGroup.position.y = Math.sin(stateTime * 2.2) * 0.032;
    bodyGroup.rotation.z = Math.sin(stateTime * 1.4) * 0.015;
    neckPivot.rotation.z = Math.sin(stateTime * 2.3) * 0.06;
    tailPivot.rotation.y = Math.sin(stateTime * 4.2) * 0.3;
    tailPivot.rotation.z = Math.sin(stateTime * 2.1) * 0.05;
    for (const lp of legPivots) lp.pivot.rotation.z = 0;
  }

  return {
    id: 'stegosaurus',
    defaultColor: DEFAULT_COLOR,
    root,
    anchors,
    bounds: { halfWidth: 3.25, halfHeight: 2.2, halfDepth: 1.15, centerY: 1.76 },
    setPrimaryColor,
    reset,
    update,
    dispose: () => disposeObjectTree(root),
  };
}
