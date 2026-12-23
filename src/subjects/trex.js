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

const DEFAULT_COLOR = '#ff8438';

export function createTRex() {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const primaryMat = makeGlossyMaterial(DEFAULT_COLOR, 0.3, 0.04);
  const darkMat = makeGlossyMaterial(deriveAccentColor(DEFAULT_COLOR, -0.14), 0.35, 0.04);
  const bellyMat = makeGlossyMaterial(0xfff1c9, 0.38, 0.02);
  const ridgeMat = makeGlossyMaterial(0x34b888, 0.34, 0.04);
  const toothMat = makeGlossyMaterial(0xffffff, 0.22, 0.02);
  const cheekMat = makeGlossyMaterial(0xff9eb5, 0.35, 0.02);
  const mouthInnerMat = makeGlossyMaterial(0xd95b72, 0.48, 0.02);

  // Sleek athletic upright T-Rex torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.92, 24, 18), primaryMat);
  torso.scale.set(1.16, 0.96, 0.68);
  torso.position.set(-0.18, 1.56, 0);
  torso.rotation.z = -0.34;
  bodyGroup.add(torso);

  // Trim cream chest/belly
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.76, 20, 16), bellyMat);
  belly.scale.set(0.92, 0.84, 0.62);
  belly.position.set(0.12, 1.44, 0.04);
  bodyGroup.add(belly);

  // Decorative side spots flush on the trimmer flank
  const spotGeo = new THREE.SphereGeometry(0.15, 12, 10);
  [
    [-0.68, 1.66, 0.6, 1.0],
    [-0.3, 1.88, 0.61, 0.84],
    [-0.48, 1.32, 0.62, 0.92],
  ].forEach(([x, y, z, s]) => {
    const sp = new THREE.Mesh(spotGeo, darkMat);
    sp.position.set(x, y, z);
    sp.scale.set(s, s, 0.28);
    bodyGroup.add(sp);
  });

  // Rounded teal dorsal bumps along sleek back
  [
    [-0.86, 2.04, 0, 0.18],
    [-0.46, 2.28, 0, 0.21],
    [-0.02, 2.42, 0, 0.21],
    [0.38, 2.44, 0, 0.18],
  ].forEach(([x, y, z, r]) => {
    const bump = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), ridgeMat);
    bump.scale.set(1.06, 0.94, 0.66);
    bump.position.set(x, y, z);
    bodyGroup.add(bump);
  });

  // Strong, trim hind legs & stompy feet
  const legPivots = [];
  const legDefs = [
    { x: -0.34, z: 0.44, phase: 0 },
    { x: -0.34, z: -0.44, phase: Math.PI },
  ];
  const thighGeo = new THREE.SphereGeometry(0.44, 16, 14);
  const shinGeo = new THREE.CylinderGeometry(0.21, 0.26, 0.88, 16);
  const footGeo = new THREE.SphereGeometry(0.32, 14, 12);
  const clawGeo = new THREE.SphereGeometry(0.09, 10, 8);

  for (const def of legDefs) {
    const pivot = new THREE.Group();
    pivot.position.set(def.x, 1.24, def.z);
    bodyGroup.add(pivot);

    const thigh = new THREE.Mesh(thighGeo, primaryMat);
    thigh.scale.set(1.06, 1.12, 0.78);
    thigh.position.set(0, -0.08, 0);
    pivot.add(thigh);

    const shin = new THREE.Mesh(shinGeo, primaryMat);
    shin.position.set(0.05, -0.68, 0);
    pivot.add(shin);

    const foot = new THREE.Mesh(footGeo, primaryMat);
    foot.scale.set(1.28, 0.54, 0.94);
    foot.position.set(0.2, -1.06, 0);
    pivot.add(foot);

    for (let t = -1; t <= 1; t++) {
      const claw = new THREE.Mesh(clawGeo, bellyMat);
      claw.position.set(0.56, -1.12, t * 0.13);
      claw.scale.set(1.1, 0.72, 0.85);
      pivot.add(claw);
    }

    legPivots.push({ pivot, phase: def.phase });
  }

  // Adorable tiny T-Rex arms
  const armPivots = [];
  for (const zSign of [1, -1]) {
    const armPivot = new THREE.Group();
    armPivot.position.set(0.58, 1.74, zSign * 0.48);
    bodyGroup.add(armPivot);

    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 8, 12), primaryMat);
    arm.rotation.z = -1.15;
    arm.position.set(0.2, -0.06, 0);
    armPivot.add(arm);

    const claw1 = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), bellyMat);
    claw1.position.set(0.42, -0.14, 0.05);
    const claw2 = claw1.clone();
    claw2.position.set(0.42, -0.14, -0.05);
    armPivot.add(claw1, claw2);

    armPivots.push({ pivot: armPivot, sign: zSign });
  }

  // Recognizable sleek-chunky T-Rex head + chomping jaw
  const headPivot = new THREE.Group();
  headPivot.position.set(0.54, 2.34, 0);
  bodyGroup.add(headPivot);

  const upperHead = new THREE.Mesh(new RoundedBoxGeometry(1.56, 0.8, 0.92, 4, 0.26), primaryMat);
  upperHead.position.set(0.52, 0.2, 0);
  headPivot.add(upperHead);

  const browGeo = new THREE.SphereGeometry(0.21, 14, 12);
  const browR = new THREE.Mesh(browGeo, darkMat);
  browR.position.set(0.24, 0.56, 0.28);
  const browL = browR.clone();
  browL.position.z = -0.28;
  headPivot.add(browR, browL);

  const nostrilGeo = new THREE.SphereGeometry(0.048, 8, 8);
  const nostrilR = new THREE.Mesh(nostrilGeo, darkMat);
  nostrilR.position.set(1.18, 0.3, 0.18);
  const nostrilL = nostrilR.clone();
  nostrilL.position.z = -0.18;
  headPivot.add(nostrilR, nostrilL);

  const cheekR = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), cheekMat);
  cheekR.scale.set(1.05, 0.72, 0.4);
  cheekR.position.set(0.46, 0.04, 0.45);
  const cheekL = cheekR.clone();
  cheekL.position.z = -0.45;
  headPivot.add(cheekR, cheekL);

  const toothGeo = new THREE.ConeGeometry(0.065, 0.14, 10);
  for (const tx of [0.64, 0.86, 1.06]) {
    const tFront = new THREE.Mesh(toothGeo, toothMat);
    tFront.rotation.x = Math.PI;
    tFront.position.set(tx, -0.2, 0.33);
    const tBack = tFront.clone();
    tBack.position.z = -0.33;
    headPivot.add(tFront, tBack);
  }

  const eyeFront = createCuteEye(1.12);
  eyeFront.position.set(0.32, 0.3, 0.44);
  eyeFront.rotation.y = 0.2;
  const eyeBack = createCuteEye(1.12);
  eyeBack.position.set(0.32, 0.3, -0.44);
  eyeBack.rotation.y = Math.PI - 0.2;
  headPivot.add(eyeFront, eyeBack);

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0.22, -0.16, 0);
  headPivot.add(jawPivot);

  const lowerJaw = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.28, 0.76, 3, 0.12), primaryMat);
  lowerJaw.position.set(0.46, -0.1, 0);
  jawPivot.add(lowerJaw);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), mouthInnerMat);
  tongue.scale.set(1.3, 0.35, 0.8);
  tongue.position.set(0.42, 0.01, 0);
  jawPivot.add(tongue);

  // Sleek long counterbalance tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-1.02, 1.48, 0);
  bodyGroup.add(tailPivot);

  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.44, 2.15, 18), primaryMat);
  tailCone.rotation.z = Math.PI / 2 + 0.08;
  tailCone.position.set(-0.98, -0.06, 0);
  tailPivot.add(tailCone);

  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), primaryMat);
  tailTip.position.set(-2.0, -0.15, 0);
  tailPivot.add(tailTip);

  [
    [-0.36, 0.28, 0, 0.15],
    [-0.92, 0.18, 0, 0.12],
    [-1.44, 0.09, 0, 0.1],
  ].forEach(([x, y, z, r]) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), ridgeMat);
    b.position.set(x, y, z);
    tailPivot.add(b);
  });

  enableShadows(root);

  // Flush camera-facing mud anchor zones on the slimmed T-Rex
  const anchors = [
    // Torso flank & belly
    { parent: bodyGroup, position: [-0.94, 1.72, 0.48], normal: [-0.25, 0.2, 0.94], radius: 0.16 },
    { parent: bodyGroup, position: [-0.9, 1.34, 0.52], normal: [-0.25, -0.1, 0.96], radius: 0.16 },
    { parent: bodyGroup, position: [-0.56, 1.98, 0.5], normal: [-0.1, 0.35, 0.93], radius: 0.16 },
    { parent: bodyGroup, position: [-0.52, 1.56, 0.62], normal: [0, 0.05, 0.99], radius: 0.17 },
    { parent: bodyGroup, position: [-0.46, 1.16, 0.6], normal: [0, -0.2, 0.98], radius: 0.16 },
    { parent: bodyGroup, position: [-0.12, 2.14, 0.46], normal: [0, 0.45, 0.89], radius: 0.16 },
    { parent: bodyGroup, position: [-0.08, 1.68, 0.64], normal: [0.05, 0.1, 0.99], radius: 0.17 },
    { parent: bodyGroup, position: [-0.04, 1.24, 0.62], normal: [0.05, -0.15, 0.98], radius: 0.16 },
    { parent: bodyGroup, position: [0.36, 2.08, 0.48], normal: [0.2, 0.35, 0.91], radius: 0.16 },
    { parent: bodyGroup, position: [0.4, 1.62, 0.6], normal: [0.25, 0.05, 0.96], radius: 0.16 },
    { parent: bodyGroup, position: [0.38, 1.2, 0.56], normal: [0.25, -0.2, 0.94], radius: 0.15 },
    { parent: bodyGroup, position: [0.74, 1.48, 0.38], normal: [0.65, 0, 0.76], radius: 0.15 },
    { parent: bodyGroup, position: [0.7, 1.16, 0.36], normal: [0.65, -0.2, 0.73], radius: 0.14 },
    { parent: bodyGroup, position: [-0.4, 2.24, 0.24], normal: [0, 0.86, 0.5], radius: 0.15 },
    { parent: bodyGroup, position: [0.1, 2.32, 0.22], normal: [0.1, 0.86, 0.5], radius: 0.15 },

    // Trim hind leg & foot
    { parent: legPivots[0].pivot, position: [-0.16, 0.06, 0.32], normal: [-0.15, 0.1, 0.98], radius: 0.16 },
    { parent: legPivots[0].pivot, position: [0.16, -0.02, 0.32], normal: [0.15, 0.05, 0.98], radius: 0.16 },
    { parent: legPivots[0].pivot, position: [-0.02, -0.44, 0.28], normal: [0, 0, 1], radius: 0.15 },
    { parent: legPivots[0].pivot, position: [0.08, -0.78, 0.25], normal: [0.1, 0, 0.99], radius: 0.15 },
    { parent: legPivots[0].pivot, position: [0.06, -1.04, 0.28], normal: [0, -0.1, 0.99], radius: 0.15 },
    { parent: legPivots[0].pivot, position: [0.34, -1.04, 0.24], normal: [0.4, 0.1, 0.91], radius: 0.14 },
    { parent: legPivots[0].pivot, position: [0.22, -0.88, 0.18], normal: [0.7, 0.2, 0.68], radius: 0.13 },

    // Tiny front-side arm
    { parent: armPivots[0].pivot, position: [0.2, -0.06, 0.12], normal: [0.1, 0.1, 0.99], radius: 0.13 },

    // T-Rex head & jaw (eyes & teeth visible!)
    { parent: headPivot, position: [-0.1, 0.32, 0.45], normal: [-0.2, 0.15, 0.97], radius: 0.15 },
    { parent: headPivot, position: [-0.08, -0.02, 0.44], normal: [-0.2, -0.1, 0.97], radius: 0.15 },
    { parent: headPivot, position: [0.08, 0.6, 0.28], normal: [0, 0.88, 0.47], radius: 0.15 },
    { parent: headPivot, position: [0.58, 0.62, 0.26], normal: [0.1, 0.9, 0.42], radius: 0.15 },
    { parent: headPivot, position: [1.0, 0.56, 0.24], normal: [0.3, 0.85, 0.43], radius: 0.15 },
    { parent: headPivot, position: [0.84, 0.2, 0.46], normal: [0.2, 0.05, 0.98], radius: 0.15 },
    { parent: headPivot, position: [1.18, 0.14, 0.36], normal: [0.65, 0, 0.76], radius: 0.14 },
    { parent: headPivot, position: [0.4, 0.62, -0.16], normal: [0, 0.98, 0.2], radius: 0.14 },
    { parent: jawPivot, position: [0.34, -0.12, 0.38], normal: [0, -0.1, 0.99], radius: 0.14 },
    { parent: jawPivot, position: [0.76, -0.12, 0.36], normal: [0.3, -0.1, 0.95], radius: 0.13 },

    // Sleek tail
    { parent: tailPivot, position: [-0.22, 0.08, 0.38], normal: [0, 0.15, 0.98], radius: 0.16 },
    { parent: tailPivot, position: [-0.22, -0.16, 0.34], normal: [0, -0.2, 0.98], radius: 0.15 },
    { parent: tailPivot, position: [-0.62, 0.04, 0.3], normal: [-0.05, 0.15, 0.98], radius: 0.15 },
    { parent: tailPivot, position: [-1.02, -0.02, 0.24], normal: [-0.1, 0.15, 0.98], radius: 0.14 },
    { parent: tailPivot, position: [-1.42, -0.08, 0.18], normal: [-0.1, 0.15, 0.98], radius: 0.13 },
    { parent: tailPivot, position: [-1.76, -0.12, 0.13], normal: [-0.15, 0.15, 0.98], radius: 0.12 },
    { parent: tailPivot, position: [-0.54, 0.24, 0.18], normal: [0, 0.78, 0.62], radius: 0.14 },
    { parent: tailPivot, position: [-1.1, 0.14, 0.14], normal: [0, 0.78, 0.62], radius: 0.13 },
    { parent: bodyGroup, position: [-0.18, 0.94, 0.5], normal: [0, -0.45, 0.89], radius: 0.15 },
  ];

  function setPrimaryColor(hex) {
    primaryMat.color.set(hex);
    darkMat.color.set(deriveAccentColor(hex, -0.14));
  }

  function reset() {
    bodyGroup.position.set(0, 0, 0);
    bodyGroup.rotation.set(0, 0, 0);
    headPivot.rotation.set(0, 0, 0);
    jawPivot.rotation.set(0, 0, 0);
    tailPivot.rotation.set(0, 0, 0);
    for (const lp of legPivots) lp.pivot.rotation.set(0, 0, 0);
    for (const ap of armPivots) ap.pivot.rotation.set(0, 0, 0);
  }

  function update(dt, state, stateTime) {
    if (state === GAME_STATES.ENTERING || state === GAME_STATES.EXITING) {
      const freq = 11.5;
      bodyGroup.position.y = Math.abs(Math.sin(stateTime * freq)) * 0.18;
      bodyGroup.rotation.z = Math.sin(stateTime * freq) * 0.045;
      headPivot.rotation.z = Math.sin(stateTime * freq - 0.4) * 0.07;
      jawPivot.rotation.z = -0.06;
      tailPivot.rotation.y = Math.sin(stateTime * 9) * 0.3;
      for (const lp of legPivots) {
        lp.pivot.rotation.z = Math.sin(stateTime * freq + lp.phase) * 0.42;
      }
      for (const ap of armPivots) {
        ap.pivot.rotation.z = Math.sin(stateTime * freq) * 0.2;
      }
      return;
    }

    if (state === GAME_STATES.CELEBRATING) {
      const hop = Math.abs(Math.sin(stateTime * 6.2)) * 0.42;
      bodyGroup.position.y = hop;
      bodyGroup.rotation.z = Math.sin(stateTime * 6.2) * 0.065;
      headPivot.rotation.z = 0.16 + Math.sin(stateTime * 7.5) * 0.14;
      jawPivot.rotation.z = -0.12 - Math.abs(Math.sin(stateTime * 9.5)) * 0.34;
      tailPivot.rotation.y = Math.sin(stateTime * 14) * 0.48;
      for (const lp of legPivots) {
        lp.pivot.rotation.z = Math.sin(stateTime * 9 + lp.phase) * 0.2;
      }
      for (const ap of armPivots) {
        ap.pivot.rotation.z = Math.sin(stateTime * 16 + ap.sign) * 0.45;
      }
      return;
    }

    bodyGroup.position.y = Math.sin(stateTime * 2.4) * 0.035;
    bodyGroup.rotation.z = Math.sin(stateTime * 1.5) * 0.015;
    headPivot.rotation.z = Math.sin(stateTime * 2.1) * 0.045;
    jawPivot.rotation.z = -0.05 - Math.abs(Math.sin(stateTime * 1.8)) * 0.06;
    tailPivot.rotation.y = Math.sin(stateTime * 4.2) * 0.28;
    for (const lp of legPivots) lp.pivot.rotation.z = 0;
    for (const ap of armPivots) {
      ap.pivot.rotation.z = Math.sin(stateTime * 3.4 + ap.sign) * 0.1;
    }
  }

  return {
    id: 'trex',
    defaultColor: DEFAULT_COLOR,
    root,
    anchors,
    bounds: { halfWidth: 3.15, halfHeight: 2.34, halfDepth: 1.15, centerY: 1.94 },
    setPrimaryColor,
    reset,
    update,
    dispose: () => disposeObjectTree(root),
  };
}
