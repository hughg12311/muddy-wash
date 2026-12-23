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

  // Chunky rounded brontosaurus torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(1.12, 24, 18), greenMat);
  torso.scale.set(1.38, 0.96, 0.95);
  torso.position.set(-0.15, 1.38, 0);
  bodyGroup.add(torso);

  // Cream belly patch
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.98, 20, 16), bellyMat);
  belly.scale.set(1.22, 0.65, 0.86);
  belly.position.set(-0.08, 1.06, 0.1);
  bodyGroup.add(belly);

  // Cute lavender rounded back bumps along torso
  const backBumpSpecs = [
    [-0.95, 2.18, 0, 0.24],
    [-0.45, 2.38, 0, 0.29],
    [0.08, 2.42, 0, 0.27],
    [0.56, 2.28, 0, 0.23],
  ];
  for (const [x, y, z, r] of backBumpSpecs) {
    const bump = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), spotMat);
    bump.scale.set(1.05, 0.9, 0.72);
    bump.position.set(x, y, z);
    bodyGroup.add(bump);
  }

  // Soft decorative side spots
  const sideSpotGeo = new THREE.SphereGeometry(0.18, 12, 10);
  [
    [-0.72, 1.56, 0.92, 1.05],
    [-0.25, 1.72, 0.98, 0.85],
    [0.32, 1.54, 0.94, 0.95],
  ].forEach(([x, y, z, s]) => {
    const sp = new THREE.Mesh(sideSpotGeo, darkGreenMat);
    sp.position.set(x, y, z);
    sp.scale.set(s, s, 0.32);
    bodyGroup.add(sp);
  });

  // Four chunky toy legs with cream toe nails
  const legDefs = [
    { x: 0.65, z: 0.54, phase: 0 },
    { x: 0.65, z: -0.54, phase: Math.PI },
    { x: -0.82, z: 0.54, phase: Math.PI },
    { x: -0.82, z: -0.54, phase: 0 },
  ];
  const legPivots = [];
  const legGeo = new THREE.CylinderGeometry(0.32, 0.37, 1.02, 16);
  const footGeo = new THREE.SphereGeometry(0.38, 14, 12);
  const toeGeo = new THREE.SphereGeometry(0.1, 10, 8);

  for (const def of legDefs) {
    const pivot = new THREE.Group();
    pivot.position.set(def.x, 0.98, def.z);
    bodyGroup.add(pivot);

    const leg = new THREE.Mesh(legGeo, greenMat);
    leg.position.y = -0.42;
    pivot.add(leg);

    const foot = new THREE.Mesh(footGeo, greenMat);
    foot.scale.set(1.12, 0.55, 1.02);
    foot.position.set(0.06, -0.82, 0);
    pivot.add(foot);

    for (let t = -1; t <= 1; t++) {
      const toe = new THREE.Mesh(toeGeo, nailMat);
      toe.position.set(0.38, -0.86, t * 0.14);
      toe.scale.set(0.85, 0.72, 0.85);
      pivot.add(toe);
    }

    legPivots.push({ pivot, phase: def.phase });
  }

  // Articulated long friendly neck + oversized smiling head
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0.95, 1.72, 0);
  bodyGroup.add(neckPivot);

  const neckLower = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.52, 1.25, 18), greenMat);
  neckLower.position.set(0.28, 0.52, 0);
  neckLower.rotation.z = -0.34;
  neckPivot.add(neckLower);

  const neckUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.98, 18), greenMat);
  neckUpper.position.set(0.62, 1.28, 0);
  neckUpper.rotation.z = -0.22;
  neckPivot.add(neckUpper);

  // Neck dorsal bumps
  [
    [0.02, 0.65, 0, 0.17],
    [0.24, 1.15, 0, 0.15],
  ].forEach(([x, y, z, r]) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), spotMat);
    b.position.set(x, y, z);
    neckPivot.add(b);
  });

  // Oversized cute rounded head
  const headGroup = new THREE.Group();
  headGroup.position.set(0.82, 1.82, 0);
  neckPivot.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 16), greenMat);
  cranium.scale.set(1.12, 0.98, 0.96);
  headGroup.add(cranium);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), greenMat);
  snout.scale.set(1.22, 0.78, 0.9);
  snout.position.set(0.45, -0.08, 0);
  headGroup.add(snout);

  // Cute rosy cheeks & friendly nostrils
  const cheekR = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), cheekMat);
  cheekR.scale.set(1, 0.72, 0.45);
  cheekR.position.set(0.24, -0.14, 0.46);
  const cheekL = cheekR.clone();
  cheekL.position.z = -0.46;
  headGroup.add(cheekR, cheekL);

  const nostrilGeo = new THREE.SphereGeometry(0.045, 8, 8);
  const nostrilMat = makeGlossyMaterial(0x286e4a, 0.35);
  const nostrilR = new THREE.Mesh(nostrilGeo, nostrilMat);
  nostrilR.position.set(0.82, 0.04, 0.15);
  const nostrilL = nostrilR.clone();
  nostrilL.position.z = -0.15;
  headGroup.add(nostrilR, nostrilL);

  // Big glossy cartoon eyes facing camera-side and far-side
  const eyeFront = createCuteEye(1.18);
  eyeFront.position.set(0.18, 0.14, 0.48);
  eyeFront.rotation.y = 0.25;
  const eyeBack = createCuteEye(1.18);
  eyeBack.position.set(0.18, 0.14, -0.48);
  eyeBack.rotation.y = Math.PI - 0.25;
  headGroup.add(eyeFront, eyeBack);

  // Articulated wagging tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-1.38, 1.38, 0);
  bodyGroup.add(tailPivot);

  const tailSeg1 = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.75, 18), greenMat);
  tailSeg1.rotation.z = Math.PI / 2 + 0.16;
  tailSeg1.position.set(-0.76, -0.1, 0);
  tailPivot.add(tailSeg1);

  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), greenMat);
  tailTip.position.set(-1.58, -0.23, 0);
  tailPivot.add(tailTip);

  const tailBump1 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), spotMat);
  tailBump1.position.set(-0.32, 0.32, 0);
  const tailBump2 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), spotMat);
  tailBump2.position.set(-0.84, 0.18, 0);
  tailPivot.add(tailBump1, tailBump2);

  enableShadows(root);

  // Hand-authored camera-facing mud anchors (42 blobs, leaving eyes & smiling snout clear)
  const anchors = [
    // Torso front-side & upper flank
    { parent: bodyGroup, position: [-1.15, 1.48, 0.72], normal: [-0.3, 0.1, 0.95], radius: 0.27 },
    { parent: bodyGroup, position: [-0.85, 1.78, 0.78], normal: [-0.15, 0.35, 0.92], radius: 0.28 },
    { parent: bodyGroup, position: [-0.82, 1.24, 0.92], normal: [-0.15, -0.1, 0.98], radius: 0.27 },
    { parent: bodyGroup, position: [-0.45, 2.02, 0.64], normal: [0, 0.6, 0.8], radius: 0.27 },
    { parent: bodyGroup, position: [-0.42, 1.56, 1.02], normal: [0, 0.1, 0.99], radius: 0.3 },
    { parent: bodyGroup, position: [-0.38, 1.08, 0.98], normal: [0, -0.2, 0.97], radius: 0.27 },
    { parent: bodyGroup, position: [0.02, 2.06, 0.62], normal: [0.1, 0.62, 0.78], radius: 0.28 },
    { parent: bodyGroup, position: [0.06, 1.62, 1.04], normal: [0.05, 0.15, 0.98], radius: 0.31 },
    { parent: bodyGroup, position: [0.04, 1.14, 1.02], normal: [0.05, -0.15, 0.98], radius: 0.28 },
    { parent: bodyGroup, position: [0.52, 1.92, 0.74], normal: [0.22, 0.45, 0.86], radius: 0.27 },
    { parent: bodyGroup, position: [0.58, 1.48, 0.96], normal: [0.25, 0.08, 0.96], radius: 0.29 },
    { parent: bodyGroup, position: [0.46, 1.06, 0.92], normal: [0.2, -0.2, 0.95], radius: 0.26 },
    { parent: bodyGroup, position: [0.95, 1.65, 0.68], normal: [0.5, 0.2, 0.84], radius: 0.26 },
    { parent: bodyGroup, position: [1.02, 1.24, 0.64], normal: [0.6, -0.1, 0.79], radius: 0.25 },
    { parent: bodyGroup, position: [-0.62, 2.24, 0.34], normal: [-0.1, 0.85, 0.5], radius: 0.25 },
    { parent: bodyGroup, position: [-0.08, 2.32, 0.28], normal: [0, 0.9, 0.42], radius: 0.26 },
    { parent: bodyGroup, position: [0.42, 2.18, 0.34], normal: [0.15, 0.84, 0.52], radius: 0.25 },
    { parent: bodyGroup, position: [-0.15, 0.85, 0.78], normal: [0, -0.45, 0.89], radius: 0.24 },
    { parent: bodyGroup, position: [0.35, 0.86, 0.76], normal: [0.15, -0.45, 0.88], radius: 0.24 },
    { parent: bodyGroup, position: [-0.62, 0.9, 0.76], normal: [-0.15, -0.4, 0.9], radius: 0.24 },

    // Front-facing legs & feet (muddy paws!)
    { parent: legPivots[0].pivot, position: [0.05, -0.16, 0.32], normal: [0.15, 0, 0.98], radius: 0.24 },
    { parent: legPivots[0].pivot, position: [0.18, -0.52, 0.32], normal: [0.35, 0, 0.93], radius: 0.24 },
    { parent: legPivots[0].pivot, position: [-0.08, -0.78, 0.34], normal: [0, -0.1, 0.99], radius: 0.25 },
    { parent: legPivots[0].pivot, position: [0.3, -0.75, 0.16], normal: [0.8, 0.2, 0.56], radius: 0.22 },
    { parent: legPivots[2].pivot, position: [0.04, -0.18, 0.32], normal: [0.1, 0, 0.99], radius: 0.24 },
    { parent: legPivots[2].pivot, position: [-0.12, -0.52, 0.32], normal: [-0.25, 0, 0.96], radius: 0.24 },
    { parent: legPivots[2].pivot, position: [0.06, -0.8, 0.34], normal: [0.1, -0.1, 0.98], radius: 0.25 },
    { parent: legPivots[2].pivot, position: [0.28, -0.76, 0.18], normal: [0.75, 0.2, 0.62], radius: 0.21 },

    // Articulated neck & crown (keeping eyes & smiling face peeking out!)
    { parent: neckPivot, position: [0.18, 0.22, 0.44], normal: [0.2, 0, 0.98], radius: 0.25 },
    { parent: neckPivot, position: [0.34, 0.58, 0.42], normal: [0.25, 0.05, 0.96], radius: 0.25 },
    { parent: neckPivot, position: [0.5, 0.96, 0.38], normal: [0.25, 0.05, 0.96], radius: 0.24 },
    { parent: neckPivot, position: [0.64, 1.32, 0.35], normal: [0.25, 0.05, 0.96], radius: 0.23 },
    { parent: neckPivot, position: [0.58, 0.66, 0.26], normal: [0.82, 0, 0.56], radius: 0.22 },
    { parent: neckPivot, position: [0.8, 1.18, 0.22], normal: [0.85, 0, 0.52], radius: 0.21 },
    { parent: neckPivot, position: [0.64, 2.26, 0.26], normal: [0, 0.85, 0.52], radius: 0.23 },
    { parent: neckPivot, position: [0.46, 1.98, 0.42], normal: [-0.3, 0.35, 0.88], radius: 0.22 },

    // Articulated wagging tail
    { parent: tailPivot, position: [-0.22, 0.06, 0.48], normal: [0, 0.15, 0.98], radius: 0.26 },
    { parent: tailPivot, position: [-0.55, -0.02, 0.38], normal: [-0.1, 0.15, 0.98], radius: 0.24 },
    { parent: tailPivot, position: [-0.88, -0.09, 0.3], normal: [-0.1, 0.15, 0.98], radius: 0.22 },
    { parent: tailPivot, position: [-1.22, -0.16, 0.22], normal: [-0.15, 0.15, 0.97], radius: 0.2 },
    { parent: tailPivot, position: [-0.45, 0.25, 0.24], normal: [0, 0.72, 0.68], radius: 0.21 },
    { parent: tailPivot, position: [-1.48, -0.2, 0.15], normal: [-0.3, 0.2, 0.93], radius: 0.18 },
  ];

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
      // Joyful hops, big proud neck bob, and excited rapid tail wag!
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

    // DIRTY / FINISHING gentle idle breathing + friendly tail wag
    bodyGroup.position.y = Math.sin(stateTime * 2.2) * 0.035;
    bodyGroup.rotation.z = Math.sin(stateTime * 1.4) * 0.015;
    neckPivot.rotation.z = Math.sin(stateTime * 2.1) * 0.055;
    tailPivot.rotation.y = Math.sin(stateTime * 4.4) * 0.32;
    tailPivot.rotation.z = Math.sin(stateTime * 2.2) * 0.05;
    for (const lp of legPivots) {
      lp.pivot.rotation.z = 0;
    }
  }

  function setPrimaryColor(hex) {
    greenMat.color.set(hex);
    darkGreenMat.color.set(deriveAccentColor(hex, -0.14));
  }

  return {
    id: 'dinosaur',
    defaultColor: DEFAULT_COLOR,
    root,
    anchors,
    bounds: { halfWidth: 3.15, halfHeight: 2.48, halfDepth: 1.35, centerY: 2.12 },
    setPrimaryColor,
    reset,
    update,
    dispose: () => disposeObjectTree(root),
  };
}
