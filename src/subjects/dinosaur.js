import * as THREE from 'three';
import { GAME_STATES } from '../config.js';
import {
  createCuteEye,
  deriveAccentColor,
  disposeObjectTree,
  enableShadows,
  makeGlossyMaterial,
} from './index.js';

const DEFAULT_COLOR = '#4ed18f';

export function createDinosaur() {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const greenMat = makeGlossyMaterial(DEFAULT_COLOR, 0.32, 0.04);
  const darkGreenMat = makeGlossyMaterial(deriveAccentColor(DEFAULT_COLOR, -0.14), 0.36, 0.04);
  const bellyMat = makeGlossyMaterial(0xfff1c9, 0.38, 0.02);
  const spotMat = makeGlossyMaterial(0xa77cf5, 0.34, 0.04);
  const cheekMat = makeGlossyMaterial(0xff9eb5, 0.35, 0.02);
  const nailMat = makeGlossyMaterial(0xfff6dc, 0.4, 0.02);

  // Sleek elongated Brontosaurus torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(1.0, 24, 18), greenMat);
  torso.scale.set(1.48, 0.72, 0.66);
  torso.position.set(-0.15, 1.32, 0);
  bodyGroup.add(torso);

  // Slim cream belly contour
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.88, 20, 16), bellyMat);
  belly.scale.set(1.3, 0.5, 0.6);
  belly.position.set(-0.1, 1.08, 0.06);
  bodyGroup.add(belly);

  // Lavender rounded back bumps along the sleek spine
  const backBumpSpecs = [
    [-1.02, 1.84, 0, 0.19],
    [-0.52, 2.02, 0, 0.23],
    [0.02, 2.04, 0, 0.22],
    [0.54, 1.92, 0, 0.19],
  ];
  for (const [x, y, z, r] of backBumpSpecs) {
    const bump = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), spotMat);
    bump.scale.set(1.08, 0.88, 0.68);
    bump.position.set(x, y, z);
    bodyGroup.add(bump);
  }

  // Soft decorative side spots flush with the slimmer flank
  const sideSpotGeo = new THREE.SphereGeometry(0.15, 12, 10);
  [
    [-0.78, 1.44, 0.61, 1.02],
    [-0.26, 1.56, 0.64, 0.85],
    [0.34, 1.42, 0.61, 0.92],
  ].forEach(([x, y, z, s]) => {
    const sp = new THREE.Mesh(sideSpotGeo, darkGreenMat);
    sp.position.set(x, y, z);
    sp.scale.set(s, s, 0.28);
    bodyGroup.add(sp);
  });

  // Four trim, sturdy toy legs with cream toe nails
  const legDefs = [
    { x: 0.68, z: 0.38, phase: 0 },
    { x: 0.68, z: -0.38, phase: Math.PI },
    { x: -0.84, z: 0.38, phase: Math.PI },
    { x: -0.84, z: -0.38, phase: 0 },
  ];
  const legPivots = [];
  const legGeo = new THREE.CylinderGeometry(0.23, 0.27, 1.02, 16);
  const footGeo = new THREE.SphereGeometry(0.28, 14, 12);
  const toeGeo = new THREE.SphereGeometry(0.08, 10, 8);

  for (const def of legDefs) {
    const pivot = new THREE.Group();
    pivot.position.set(def.x, 1.0, def.z);
    bodyGroup.add(pivot);

    const leg = new THREE.Mesh(legGeo, greenMat);
    leg.position.y = -0.44;
    pivot.add(leg);

    const foot = new THREE.Mesh(footGeo, greenMat);
    foot.scale.set(1.16, 0.56, 1.0);
    foot.position.set(0.05, -0.86, 0);
    pivot.add(foot);

    for (let t = -1; t <= 1; t++) {
      const toe = new THREE.Mesh(toeGeo, nailMat);
      toe.position.set(0.29, -0.9, t * 0.11);
      toe.scale.set(0.85, 0.72, 0.85);
      pivot.add(toe);
    }

    legPivots.push({ pivot, phase: def.phase });
  }

  // Graceful long slender Brontosaurus neck + friendly head
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0.96, 1.52, 0);
  bodyGroup.add(neckPivot);

  const neckLower = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.39, 1.32, 18), greenMat);
  neckLower.position.set(0.28, 0.56, 0);
  neckLower.rotation.z = -0.32;
  neckPivot.add(neckLower);

  const neckUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.06, 18), greenMat);
  neckUpper.position.set(0.62, 1.4, 0);
  neckUpper.rotation.z = -0.2;
  neckPivot.add(neckUpper);

  [
    [0.06, 0.68, 0, 0.14],
    [0.29, 1.24, 0, 0.12],
  ].forEach(([x, y, z, r]) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), spotMat);
    b.position.set(x, y, z);
    neckPivot.add(b);
  });

  const headGroup = new THREE.Group();
  headGroup.position.set(0.8, 1.98, 0);
  neckPivot.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 16), greenMat);
  cranium.scale.set(1.16, 0.94, 0.88);
  headGroup.add(cranium);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 14), greenMat);
  snout.scale.set(1.26, 0.74, 0.84);
  snout.position.set(0.4, -0.07, 0);
  headGroup.add(snout);

  const cheekR = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), cheekMat);
  cheekR.scale.set(1, 0.72, 0.42);
  cheekR.position.set(0.2, -0.12, 0.36);
  const cheekL = cheekR.clone();
  cheekL.position.z = -0.36;
  headGroup.add(cheekR, cheekL);

  const nostrilGeo = new THREE.SphereGeometry(0.038, 8, 8);
  const nostrilMat = makeGlossyMaterial(0x286e4a, 0.35);
  const nostrilR = new THREE.Mesh(nostrilGeo, nostrilMat);
  nostrilR.position.set(0.72, 0.03, 0.12);
  const nostrilL = nostrilR.clone();
  nostrilL.position.z = -0.12;
  headGroup.add(nostrilR, nostrilL);

  const eyeFront = createCuteEye(1.06);
  eyeFront.position.set(0.16, 0.12, 0.38);
  eyeFront.rotation.y = 0.25;
  const eyeBack = createCuteEye(1.06);
  eyeBack.position.set(0.16, 0.12, -0.38);
  eyeBack.rotation.y = Math.PI - 0.25;
  headGroup.add(eyeFront, eyeBack);

  // Sleek long graceful wagging tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-1.42, 1.32, 0);
  bodyGroup.add(tailPivot);

  const tailSeg1 = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.0, 18), greenMat);
  tailSeg1.rotation.z = Math.PI / 2 + 0.14;
  tailSeg1.position.set(-0.88, -0.1, 0);
  tailPivot.add(tailSeg1);

  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), greenMat);
  tailTip.position.set(-1.84, -0.24, 0);
  tailPivot.add(tailTip);

  const tailBump1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), spotMat);
  tailBump1.position.set(-0.34, 0.24, 0);
  const tailBump2 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), spotMat);
  tailBump2.position.set(-0.88, 0.14, 0);
  tailPivot.add(tailBump1, tailBump2);

  enableShadows(root);

  // Flush camera-facing anchor zones on the slimmed Brontosaurus (each expands into fine mud dots)
  const anchors = [
    // Sleek torso flank & spine
    { parent: bodyGroup, position: [-1.22, 1.38, 0.44], normal: [-0.3, 0.1, 0.95], radius: 0.16 },
    { parent: bodyGroup, position: [-0.92, 1.62, 0.52], normal: [-0.15, 0.35, 0.92], radius: 0.16 },
    { parent: bodyGroup, position: [-0.88, 1.18, 0.6], normal: [-0.15, -0.1, 0.98], radius: 0.16 },
    { parent: bodyGroup, position: [-0.46, 1.78, 0.44], normal: [0, 0.6, 0.8], radius: 0.16 },
    { parent: bodyGroup, position: [-0.44, 1.4, 0.66], normal: [0, 0.1, 0.99], radius: 0.17 },
    { parent: bodyGroup, position: [-0.4, 1.04, 0.62], normal: [0, -0.2, 0.97], radius: 0.16 },
    { parent: bodyGroup, position: [0.02, 1.8, 0.44], normal: [0.08, 0.62, 0.78], radius: 0.16 },
    { parent: bodyGroup, position: [0.06, 1.42, 0.67], normal: [0.05, 0.12, 0.99], radius: 0.17 },
    { parent: bodyGroup, position: [0.04, 1.06, 0.64], normal: [0.05, -0.2, 0.98], radius: 0.16 },
    { parent: bodyGroup, position: [0.52, 1.68, 0.5], normal: [0.22, 0.45, 0.86], radius: 0.16 },
    { parent: bodyGroup, position: [0.58, 1.34, 0.62], normal: [0.25, 0.08, 0.96], radius: 0.16 },
    { parent: bodyGroup, position: [0.48, 1.02, 0.58], normal: [0.2, -0.2, 0.95], radius: 0.15 },
    { parent: bodyGroup, position: [0.96, 1.48, 0.46], normal: [0.5, 0.2, 0.84], radius: 0.15 },
    { parent: bodyGroup, position: [1.02, 1.18, 0.44], normal: [0.6, -0.1, 0.79], radius: 0.15 },
    { parent: bodyGroup, position: [-0.62, 1.92, 0.24], normal: [-0.1, 0.86, 0.5], radius: 0.15 },
    { parent: bodyGroup, position: [-0.08, 1.98, 0.22], normal: [0, 0.9, 0.42], radius: 0.15 },
    { parent: bodyGroup, position: [0.42, 1.88, 0.24], normal: [0.15, 0.84, 0.52], radius: 0.15 },
    { parent: bodyGroup, position: [-0.15, 0.84, 0.52], normal: [0, -0.45, 0.89], radius: 0.15 },
    { parent: bodyGroup, position: [0.32, 0.86, 0.5], normal: [0.15, -0.45, 0.88], radius: 0.14 },
    { parent: bodyGroup, position: [-0.62, 0.88, 0.5], normal: [-0.15, -0.4, 0.9], radius: 0.14 },

    // Trim front-facing legs & muddy paws
    { parent: legPivots[0].pivot, position: [0.04, -0.18, 0.24], normal: [0.1, 0, 0.99], radius: 0.15 },
    { parent: legPivots[0].pivot, position: [0.12, -0.52, 0.24], normal: [0.25, 0, 0.96], radius: 0.15 },
    { parent: legPivots[0].pivot, position: [-0.04, -0.82, 0.26], normal: [0, -0.1, 0.99], radius: 0.15 },
    { parent: legPivots[0].pivot, position: [0.22, -0.82, 0.14], normal: [0.8, 0.2, 0.56], radius: 0.14 },
    { parent: legPivots[2].pivot, position: [0.04, -0.18, 0.24], normal: [0.1, 0, 0.99], radius: 0.15 },
    { parent: legPivots[2].pivot, position: [-0.08, -0.52, 0.24], normal: [-0.2, 0, 0.98], radius: 0.15 },
    { parent: legPivots[2].pivot, position: [0.04, -0.82, 0.26], normal: [0.1, -0.1, 0.99], radius: 0.15 },
    { parent: legPivots[2].pivot, position: [0.22, -0.82, 0.14], normal: [0.75, 0.2, 0.62], radius: 0.14 },

    // Slender neck & crown (eyes & smiling face clean!)
    { parent: neckPivot, position: [0.16, 0.26, 0.32], normal: [0.2, 0, 0.98], radius: 0.15 },
    { parent: neckPivot, position: [0.32, 0.66, 0.29], normal: [0.25, 0.05, 0.96], radius: 0.15 },
    { parent: neckPivot, position: [0.48, 1.06, 0.26], normal: [0.25, 0.05, 0.96], radius: 0.15 },
    { parent: neckPivot, position: [0.62, 1.46, 0.24], normal: [0.25, 0.05, 0.96], radius: 0.14 },
    { parent: neckPivot, position: [0.5, 0.72, 0.2], normal: [0.82, 0, 0.56], radius: 0.14 },
    { parent: neckPivot, position: [0.74, 1.3, 0.18], normal: [0.85, 0, 0.52], radius: 0.13 },
    { parent: neckPivot, position: [0.64, 2.34, 0.2], normal: [0, 0.85, 0.52], radius: 0.14 },
    { parent: neckPivot, position: [0.5, 2.08, 0.34], normal: [-0.3, 0.35, 0.88], radius: 0.14 },

    // Sleek long wagging tail
    { parent: tailPivot, position: [-0.22, 0.04, 0.34], normal: [0, 0.15, 0.98], radius: 0.15 },
    { parent: tailPivot, position: [-0.58, -0.02, 0.28], normal: [-0.1, 0.15, 0.98], radius: 0.15 },
    { parent: tailPivot, position: [-0.96, -0.1, 0.22], normal: [-0.1, 0.15, 0.98], radius: 0.14 },
    { parent: tailPivot, position: [-1.34, -0.16, 0.16], normal: [-0.15, 0.15, 0.97], radius: 0.13 },
    { parent: tailPivot, position: [-0.46, 0.18, 0.18], normal: [0, 0.72, 0.68], radius: 0.13 },
    { parent: tailPivot, position: [-1.66, -0.22, 0.12], normal: [-0.3, 0.2, 0.93], radius: 0.12 },
  ];

  function setPrimaryColor(hex) {
    greenMat.color.set(hex);
    darkGreenMat.color.set(deriveAccentColor(hex, -0.14));
  }

  function reset() {
    bodyGroup.position.set(0, 0, 0);
    bodyGroup.rotation.set(0, 0, 0);
    neckPivot.rotation.set(0, 0, 0);
    tailPivot.rotation.set(0, 0, 0);
    for (const lp of legPivots) {
      lp.pivot.rotation.set(0, 0, 0);
    }
  }

  function update(dt, state, stateTime) {
    if (state === GAME_STATES.ENTERING || state === GAME_STATES.EXITING) {
      const walkFreq = 12;
      const bounce = Math.abs(Math.sin(stateTime * walkFreq)) * 0.14;
      bodyGroup.position.y = bounce;
      bodyGroup.rotation.z = Math.sin(stateTime * walkFreq) * 0.035;
      neckPivot.rotation.z = Math.sin(stateTime * walkFreq - 0.6) * 0.07;
      tailPivot.rotation.y = Math.sin(stateTime * 9) * 0.28;
      for (const lp of legPivots) {
        lp.pivot.rotation.z = Math.sin(stateTime * walkFreq + lp.phase) * 0.36;
      }
      return;
    }

    if (state === GAME_STATES.CELEBRATING) {
      const hop = Math.abs(Math.sin(stateTime * 6.4)) * 0.42;
      bodyGroup.position.y = hop;
      bodyGroup.rotation.z = Math.sin(stateTime * 6.4) * 0.06;
      neckPivot.rotation.z = Math.sin(stateTime * 8.5) * 0.18 + 0.1;
      tailPivot.rotation.y = Math.sin(stateTime * 15) * 0.52;
      tailPivot.rotation.z = Math.sin(stateTime * 7.5) * 0.14;
      for (const lp of legPivots) {
        lp.pivot.rotation.z = Math.sin(stateTime * 10 + lp.phase) * 0.18;
      }
      return;
    }

    bodyGroup.position.y = Math.sin(stateTime * 2.2) * 0.035;
    bodyGroup.rotation.z = Math.sin(stateTime * 1.4) * 0.015;
    neckPivot.rotation.z = Math.sin(stateTime * 2.1) * 0.055;
    tailPivot.rotation.y = Math.sin(stateTime * 4.4) * 0.32;
    tailPivot.rotation.z = Math.sin(stateTime * 2.2) * 0.05;
    for (const lp of legPivots) {
      lp.pivot.rotation.z = 0;
    }
  }

  return {
    id: 'dinosaur',
    defaultColor: DEFAULT_COLOR,
    root,
    anchors,
    bounds: { halfWidth: 3.25, halfHeight: 2.52, halfDepth: 1.15, centerY: 2.14 },
    setPrimaryColor,
    reset,
    update,
    dispose: () => disposeObjectTree(root),
  };
}
