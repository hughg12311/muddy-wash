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

  // Classic arched domed Stegosaurus body
  const torso = new THREE.Mesh(new THREE.SphereGeometry(1.14, 24, 18), primaryMat);
  torso.scale.set(1.42, 1.06, 0.94);
  torso.position.set(-0.08, 1.52, 0);
  bodyGroup.add(torso);

  // Cream belly
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.98, 20, 16), bellyMat);
  belly.scale.set(1.26, 0.62, 0.85);
  belly.position.set(-0.04, 1.06, 0.08);
  bodyGroup.add(belly);

  // Cute decorative side spots
  const spotGeo = new THREE.SphereGeometry(0.18, 12, 10);
  [
    [-0.78, 1.62, 0.92, 1.05],
    [-0.18, 1.88, 0.94, 0.92],
    [0.48, 1.58, 0.92, 0.95],
  ].forEach(([x, y, z, s]) => {
    const sp = new THREE.Mesh(spotGeo, darkMat);
    sp.position.set(x, y, z);
    sp.scale.set(s, s, 0.32);
    bodyGroup.add(sp);
  });

  // Iconic double staggered row of chunky sunny-yellow diamond back plates!
  const plateGeo = new RoundedBoxGeometry(0.54, 0.54, 0.15, 3, 0.06);
  const plateSpecs = [
    [-1.12, 2.24, 0.14, 0.72, 0.32],
    [-0.78, 2.52, -0.14, 0.92, 0.2],
    [-0.36, 2.74, 0.15, 1.12, 0.06],
    [0.08, 2.78, -0.15, 1.12, -0.06],
    [0.52, 2.6, 0.14, 0.94, -0.2],
    [0.92, 2.34, -0.13, 0.76, -0.34],
  ];
  for (const [x, y, z, s, rotZ] of plateSpecs) {
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.set(x, y, z);
    plate.scale.setScalar(s);
    plate.rotation.z = Math.PI / 4 + rotZ;
    bodyGroup.add(plate);
  }

  // Four chunky legs (slightly taller rear legs for iconic arched silhouette)
  const legDefs = [
    { x: 0.78, y: 0.94, z: 0.56, len: 0.92, phase: 0 },
    { x: 0.78, y: 0.94, z: -0.56, len: 0.92, phase: Math.PI },
    { x: -0.82, y: 1.06, z: 0.56, len: 1.08, phase: Math.PI },
    { x: -0.82, y: 1.06, z: -0.56, len: 1.08, phase: 0 },
  ];
  const legPivots = [];
  const footGeo = new THREE.SphereGeometry(0.36, 14, 12);
  const toeGeo = new THREE.SphereGeometry(0.095, 10, 8);

  for (const def of legDefs) {
    const pivot = new THREE.Group();
    pivot.position.set(def.x, def.y, def.z);
    bodyGroup.add(pivot);

    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.34, def.len, 16),
      primaryMat
    );
    leg.position.y = -def.len * 0.44;
    pivot.add(leg);

    const foot = new THREE.Mesh(footGeo, primaryMat);
    foot.scale.set(1.12, 0.55, 1.0);
    foot.position.set(0.06, -def.len * 0.84, 0);
    pivot.add(foot);

    for (let t = -1; t <= 1; t++) {
      const toe = new THREE.Mesh(toeGeo, bellyMat);
      toe.position.set(0.36, -def.len * 0.88, t * 0.14);
      toe.scale.set(0.85, 0.72, 0.85);
      pivot.add(toe);
    }

    legPivots.push({ pivot, phase: def.phase });
  }

  // Cute low-slung Stego neck & smiling head
  const neckPivot = new THREE.Group();
  neckPivot.position.set(1.24, 1.48, 0);
  bodyGroup.add(neckPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.76, 16), primaryMat);
  neck.rotation.z = -1.18;
  neck.position.set(0.32, -0.02, 0);
  neckPivot.add(neck);

  const neckPlate = new THREE.Mesh(plateGeo, plateMat);
  neckPlate.scale.setScalar(0.54);
  neckPlate.position.set(0.24, 0.44, 0);
  neckPlate.rotation.z = Math.PI / 4 - 0.35;
  neckPivot.add(neckPlate);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 16), primaryMat);
  head.scale.set(1.28, 0.88, 0.92);
  head.position.set(0.86, 0.04, 0);
  neckPivot.add(head);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), primaryMat);
  snout.scale.set(1.2, 0.75, 0.82);
  snout.position.set(1.3, -0.04, 0);
  neckPivot.add(snout);

  const cheekR = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), cheekMat);
  cheekR.scale.set(1, 0.72, 0.42);
  cheekR.position.set(1.02, -0.1, 0.38);
  const cheekL = cheekR.clone();
  cheekL.position.z = -0.38;
  neckPivot.add(cheekR, cheekL);

  const eyeFront = createCuteEye(1.06);
  eyeFront.position.set(0.92, 0.14, 0.38);
  eyeFront.rotation.y = 0.28;
  const eyeBack = createCuteEye(1.06);
  eyeBack.position.set(0.92, 0.14, -0.38);
  eyeBack.rotation.y = Math.PI - 0.28;
  neckPivot.add(eyeFront, eyeBack);

  // Articulated spiky Stegosaurus tail (with 4 thagomizer tail spikes!)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-1.42, 1.44, 0);
  bodyGroup.add(tailPivot);

  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.78, 18), primaryMat);
  tailCone.rotation.z = Math.PI / 2 + 0.12;
  tailCone.position.set(-0.78, -0.08, 0);
  tailPivot.add(tailCone);

  const tailPlate = new THREE.Mesh(plateGeo, plateMat);
  tailPlate.scale.setScalar(0.56);
  tailPlate.position.set(-0.28, 0.48, 0);
  tailPlate.rotation.z = Math.PI / 4 + 0.35;
  tailPivot.add(tailPlate);

  // 4 rounded cream tail spikes (2 pairs)
  const spikeGeo = new THREE.ConeGeometry(0.11, 0.52, 12);
  [
    [-1.08, 0.16, 0.22, 0.42, 0.35],
    [-1.08, 0.16, -0.22, -0.42, 0.35],
    [-1.44, 0.08, 0.18, 0.46, 0.45],
    [-1.44, 0.08, -0.18, -0.46, 0.45],
  ].forEach(([x, y, z, rx, rz]) => {
    const spike = new THREE.Mesh(spikeGeo, spikeMat);
    spike.position.set(x, y, z);
    spike.rotation.set(rx, 0, rz);
    tailPivot.add(spike);
  });

  enableShadows(root);

  // Hand-authored camera-facing mud anchors (42 blobs across arched torso, plates, legs & tail)
  const anchors = [
    // Torso flank & upper arch
    { parent: bodyGroup, position: [-1.18, 1.62, 0.72], normal: [-0.3, 0.1, 0.95], radius: 0.28 },
    { parent: bodyGroup, position: [-0.86, 1.98, 0.76], normal: [-0.15, 0.35, 0.92], radius: 0.29 },
    { parent: bodyGroup, position: [-0.82, 1.38, 0.94], normal: [-0.15, -0.1, 0.98], radius: 0.28 },
    { parent: bodyGroup, position: [-0.4, 2.2, 0.68], normal: [0, 0.55, 0.83], radius: 0.28 },
    { parent: bodyGroup, position: [-0.38, 1.68, 1.04], normal: [0, 0.1, 0.99], radius: 0.31 },
    { parent: bodyGroup, position: [-0.36, 1.14, 0.98], normal: [0, -0.2, 0.98], radius: 0.28 },
    { parent: bodyGroup, position: [0.1, 2.24, 0.68], normal: [0.05, 0.55, 0.83], radius: 0.29 },
    { parent: bodyGroup, position: [0.12, 1.7, 1.06], normal: [0.05, 0.12, 0.99], radius: 0.31 },
    { parent: bodyGroup, position: [0.12, 1.16, 1.0], normal: [0.05, -0.2, 0.98], radius: 0.28 },
    { parent: bodyGroup, position: [0.62, 2.02, 0.76], normal: [0.22, 0.4, 0.89], radius: 0.28 },
    { parent: bodyGroup, position: [0.64, 1.52, 0.98], normal: [0.22, 0.05, 0.97], radius: 0.29 },
    { parent: bodyGroup, position: [0.58, 1.08, 0.92], normal: [0.2, -0.2, 0.96], radius: 0.26 },
    { parent: bodyGroup, position: [1.08, 1.64, 0.68], normal: [0.5, 0.2, 0.84], radius: 0.26 },
    { parent: bodyGroup, position: [1.08, 1.24, 0.66], normal: [0.55, -0.1, 0.83], radius: 0.25 },
    { parent: bodyGroup, position: [-0.14, 0.88, 0.78], normal: [0, -0.45, 0.89], radius: 0.25 },
    { parent: bodyGroup, position: [0.36, 0.88, 0.76], normal: [0.15, -0.45, 0.88], radius: 0.25 },
    { parent: bodyGroup, position: [-0.62, 0.94, 0.76], normal: [-0.15, -0.4, 0.9], radius: 0.25 },

    // Muddy yellow diamond back plates!
    { parent: bodyGroup, position: [-1.1, 2.24, 0.24], normal: [0, 0.1, 0.99], radius: 0.23 },
    { parent: bodyGroup, position: [-0.76, 2.52, 0.04], normal: [0, 0.15, 0.98], radius: 0.25 },
    { parent: bodyGroup, position: [-0.36, 2.74, 0.26], normal: [0, 0.1, 0.99], radius: 0.27 },
    { parent: bodyGroup, position: [0.08, 2.78, 0.04], normal: [0, 0.15, 0.98], radius: 0.27 },
    { parent: bodyGroup, position: [0.52, 2.6, 0.25], normal: [0, 0.1, 0.99], radius: 0.25 },
    { parent: bodyGroup, position: [0.9, 2.34, 0.04], normal: [0, 0.15, 0.98], radius: 0.23 },

    // Front-facing legs & muddy paws
    { parent: legPivots[0].pivot, position: [0.04, -0.16, 0.32], normal: [0.1, 0, 0.99], radius: 0.24 },
    { parent: legPivots[0].pivot, position: [0.14, -0.48, 0.32], normal: [0.25, 0, 0.97], radius: 0.24 },
    { parent: legPivots[0].pivot, position: [-0.04, -0.74, 0.34], normal: [0, -0.1, 0.99], radius: 0.25 },
    { parent: legPivots[0].pivot, position: [0.28, -0.72, 0.18], normal: [0.75, 0.2, 0.63], radius: 0.22 },
    { parent: legPivots[2].pivot, position: [0.04, -0.18, 0.32], normal: [0.1, 0, 0.99], radius: 0.25 },
    { parent: legPivots[2].pivot, position: [-0.1, -0.56, 0.32], normal: [-0.2, 0, 0.98], radius: 0.25 },
    { parent: legPivots[2].pivot, position: [0.06, -0.88, 0.34], normal: [0.1, -0.1, 0.99], radius: 0.25 },
    { parent: legPivots[2].pivot, position: [0.28, -0.86, 0.18], normal: [0.75, 0.2, 0.63], radius: 0.22 },

    // Neck & crown (leaving eyes & cute snout peeking through!)
    { parent: neckPivot, position: [0.24, 0.02, 0.38], normal: [0.1, 0.05, 0.99], radius: 0.24 },
    { parent: neckPivot, position: [0.26, 0.42, 0.14], normal: [0, 0.2, 0.98], radius: 0.2 },
    { parent: neckPivot, position: [0.68, 0.34, 0.26], normal: [0, 0.72, 0.69], radius: 0.22 },
    { parent: neckPivot, position: [0.56, -0.06, 0.38], normal: [0, -0.1, 0.99], radius: 0.22 },

    // Spiky wagging tail
    { parent: tailPivot, position: [-0.22, 0.06, 0.46], normal: [0, 0.15, 0.98], radius: 0.26 },
    { parent: tailPivot, position: [-0.28, 0.46, 0.14], normal: [0, 0.2, 0.98], radius: 0.21 },
    { parent: tailPivot, position: [-0.58, -0.02, 0.38], normal: [-0.1, 0.15, 0.98], radius: 0.24 },
    { parent: tailPivot, position: [-0.94, -0.08, 0.3], normal: [-0.1, 0.15, 0.98], radius: 0.23 },
    { parent: tailPivot, position: [-1.32, -0.12, 0.24], normal: [-0.15, 0.15, 0.97], radius: 0.21 },
    { parent: tailPivot, position: [-1.06, 0.24, 0.26], normal: [0, 0.5, 0.86], radius: 0.2 },
    { parent: tailPivot, position: [-1.46, 0.16, 0.22], normal: [0, 0.5, 0.86], radius: 0.19 },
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
      // Joyful bouncy Stego wiggle + proud spiky tail swish + happy head bob!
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

    // Gentle idle breathing + spiky tail sway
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
    bounds: { halfWidth: 3.25, halfHeight: 2.32, halfDepth: 1.4, centerY: 1.9 },
    setPrimaryColor,
    reset,
    update,
    dispose: () => disposeObjectTree(root),
  };
}
