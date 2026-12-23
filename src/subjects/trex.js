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

  // Upright chunky pear-shaped T-Rex torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(1.06, 24, 18), primaryMat);
  torso.scale.set(1.22, 1.12, 0.94);
  torso.position.set(-0.18, 1.62, 0);
  torso.rotation.z = -0.24;
  bodyGroup.add(torso);

  // Warm cream chest/belly
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.88, 20, 16), bellyMat);
  belly.scale.set(1.0, 0.92, 0.84);
  belly.position.set(0.16, 1.46, 0.06);
  bodyGroup.add(belly);

  // Decorative side spots
  const spotGeo = new THREE.SphereGeometry(0.17, 12, 10);
  [
    [-0.78, 1.78, 0.88, 1.05],
    [-0.36, 2.02, 0.9, 0.85],
    [-0.58, 1.38, 0.94, 0.95],
  ].forEach(([x, y, z, s]) => {
    const sp = new THREE.Mesh(spotGeo, darkMat);
    sp.position.set(x, y, z);
    sp.scale.set(s, s, 0.32);
    bodyGroup.add(sp);
  });

  // Rounded teal dorsal bumps along back
  [
    [-0.95, 2.26, 0, 0.22],
    [-0.52, 2.52, 0, 0.26],
    [-0.04, 2.66, 0, 0.25],
    [0.42, 2.64, 0, 0.21],
  ].forEach(([x, y, z, r]) => {
    const bump = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), ridgeMat);
    bump.scale.set(1.08, 0.95, 0.72);
    bump.position.set(x, y, z);
    bodyGroup.add(bump);
  });

  // Big chunky stomping hind legs
  const legPivots = [];
  const legDefs = [
    { x: -0.35, z: 0.62, phase: 0 },
    { x: -0.35, z: -0.62, phase: Math.PI },
  ];
  const thighGeo = new THREE.SphereGeometry(0.56, 16, 14);
  const shinGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.86, 16);
  const footGeo = new THREE.SphereGeometry(0.42, 14, 12);
  const clawGeo = new THREE.SphereGeometry(0.11, 10, 8);

  for (const def of legDefs) {
    const pivot = new THREE.Group();
    pivot.position.set(def.x, 1.26, def.z);
    bodyGroup.add(pivot);

    const thigh = new THREE.Mesh(thighGeo, primaryMat);
    thigh.scale.set(1.08, 1.15, 0.84);
    thigh.position.set(0, -0.1, 0);
    pivot.add(thigh);

    const shin = new THREE.Mesh(shinGeo, primaryMat);
    shin.position.set(0.06, -0.7, 0);
    pivot.add(shin);

    const foot = new THREE.Mesh(footGeo, primaryMat);
    foot.scale.set(1.26, 0.54, 0.98);
    foot.position.set(0.24, -1.08, 0);
    pivot.add(foot);

    for (let t = -1; t <= 1; t++) {
      const claw = new THREE.Mesh(clawGeo, bellyMat);
      claw.position.set(0.68, -1.14, t * 0.16);
      claw.scale.set(1.1, 0.72, 0.85);
      pivot.add(claw);
    }

    legPivots.push({ pivot, phase: def.phase });
  }

  // Adorable tiny T-Rex arms
  const armPivots = [];
  for (const zSign of [1, -1]) {
    const armPivot = new THREE.Group();
    armPivot.position.set(0.74, 1.82, zSign * 0.68);
    bodyGroup.add(armPivot);

    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.34, 8, 12), primaryMat);
    arm.rotation.z = -1.15;
    arm.position.set(0.22, -0.06, 0);
    armPivot.add(arm);

    const claw1 = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), bellyMat);
    claw1.position.set(0.46, -0.14, 0.06);
    const claw2 = claw1.clone();
    claw2.position.set(0.46, -0.14, -0.06);
    armPivot.add(claw1, claw2);

    armPivots.push({ pivot: armPivot, sign: zSign });
  }

  // Oversized friendly T-Rex head + chomping lower jaw
  const headPivot = new THREE.Group();
  headPivot.position.set(0.62, 2.48, 0);
  bodyGroup.add(headPivot);

  const upperHead = new THREE.Mesh(new RoundedBoxGeometry(1.68, 0.96, 1.18, 4, 0.32), primaryMat);
  upperHead.position.set(0.54, 0.24, 0);
  headPivot.add(upperHead);

  // Cute brow ridge bumps
  const browGeo = new THREE.SphereGeometry(0.26, 14, 12);
  const browR = new THREE.Mesh(browGeo, darkMat);
  browR.position.set(0.24, 0.68, 0.34);
  const browL = browR.clone();
  browL.position.z = -0.34;
  headPivot.add(browR, browL);

  // Nostrils & rosy cheeks
  const nostrilGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const nostrilR = new THREE.Mesh(nostrilGeo, darkMat);
  nostrilR.position.set(1.26, 0.36, 0.22);
  const nostrilL = nostrilR.clone();
  nostrilL.position.z = -0.22;
  headPivot.add(nostrilR, nostrilL);

  const cheekR = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), cheekMat);
  cheekR.scale.set(1.05, 0.72, 0.4);
  cheekR.position.set(0.48, 0.05, 0.58);
  const cheekL = cheekR.clone();
  cheekL.position.z = -0.58;
  headPivot.add(cheekR, cheekL);

  // Cute rounded white upper teeth peeking out
  const toothGeo = new THREE.ConeGeometry(0.075, 0.16, 10);
  for (const tx of [0.68, 0.92, 1.14]) {
    const tFront = new THREE.Mesh(toothGeo, toothMat);
    tFront.rotation.x = Math.PI;
    tFront.position.set(tx, -0.24, 0.42);
    const tBack = tFront.clone();
    tBack.position.z = -0.42;
    headPivot.add(tFront, tBack);
  }

  // Big glossy cartoon eyes
  const eyeFront = createCuteEye(1.25);
  eyeFront.position.set(0.32, 0.36, 0.56);
  eyeFront.rotation.y = 0.2;
  const eyeBack = createCuteEye(1.25);
  eyeBack.position.set(0.32, 0.36, -0.56);
  eyeBack.rotation.y = Math.PI - 0.2;
  headPivot.add(eyeFront, eyeBack);

  // Articulated smiling lower jaw
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0.24, -0.18, 0);
  headPivot.add(jawPivot);

  const lowerJaw = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.34, 0.96, 3, 0.14), primaryMat);
  lowerJaw.position.set(0.48, -0.12, 0);
  jawPivot.add(lowerJaw);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mouthInnerMat);
  tongue.scale.set(1.3, 0.38, 0.85);
  tongue.position.set(0.44, 0.02, 0);
  jawPivot.add(tongue);

  // Thick chunky wagging T-Rex tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-1.12, 1.54, 0);
  bodyGroup.add(tailPivot);

  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.62, 2.05, 18), primaryMat);
  tailCone.rotation.z = Math.PI / 2 + 0.1;
  tailCone.position.set(-0.92, -0.06, 0);
  tailPivot.add(tailCone);

  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), primaryMat);
  tailTip.position.set(-1.9, -0.16, 0);
  tailPivot.add(tailTip);

  [
    [-0.35, 0.38, 0, 0.2],
    [-0.88, 0.24, 0, 0.16],
    [-1.36, 0.12, 0, 0.13],
  ].forEach(([x, y, z, r]) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), ridgeMat);
    b.position.set(x, y, z);
    tailPivot.add(b);
  });

  enableShadows(root);

  // Hand-authored camera-facing mud anchors (42 blobs, keeping face/eyes & smile visible)
  const anchors = [
    // Torso flank & belly
    { parent: bodyGroup, position: [-1.05, 1.88, 0.72], normal: [-0.25, 0.2, 0.94], radius: 0.28 },
    { parent: bodyGroup, position: [-1.02, 1.42, 0.78], normal: [-0.25, -0.1, 0.96], radius: 0.28 },
    { parent: bodyGroup, position: [-0.62, 2.16, 0.74], normal: [-0.1, 0.35, 0.93], radius: 0.28 },
    { parent: bodyGroup, position: [-0.58, 1.68, 0.96], normal: [0, 0.05, 0.99], radius: 0.3 },
    { parent: bodyGroup, position: [-0.52, 1.18, 0.92], normal: [0, -0.2, 0.98], radius: 0.27 },
    { parent: bodyGroup, position: [-0.12, 2.34, 0.68], normal: [0, 0.45, 0.89], radius: 0.28 },
    { parent: bodyGroup, position: [-0.08, 1.82, 0.98], normal: [0.05, 0.1, 0.99], radius: 0.31 },
    { parent: bodyGroup, position: [-0.04, 1.28, 0.96], normal: [0.05, -0.15, 0.98], radius: 0.29 },
    { parent: bodyGroup, position: [0.42, 2.26, 0.72], normal: [0.2, 0.35, 0.91], radius: 0.27 },
    { parent: bodyGroup, position: [0.46, 1.72, 0.92], normal: [0.25, 0.05, 0.96], radius: 0.29 },
    { parent: bodyGroup, position: [0.44, 1.24, 0.86], normal: [0.25, -0.2, 0.94], radius: 0.27 },
    { parent: bodyGroup, position: [0.88, 1.56, 0.56], normal: [0.65, 0, 0.76], radius: 0.25 },
    { parent: bodyGroup, position: [0.84, 1.16, 0.54], normal: [0.65, -0.2, 0.73], radius: 0.25 },
    { parent: bodyGroup, position: [-0.42, 2.48, 0.36], normal: [0, 0.86, 0.5], radius: 0.26 },
    { parent: bodyGroup, position: [0.14, 2.54, 0.34], normal: [0.1, 0.86, 0.5], radius: 0.26 },

    // Big camera-side hind leg & stompy foot
    { parent: legPivots[0].pivot, position: [-0.2, 0.08, 0.46], normal: [-0.15, 0.1, 0.98], radius: 0.27 },
    { parent: legPivots[0].pivot, position: [0.2, -0.02, 0.46], normal: [0.15, 0.05, 0.98], radius: 0.27 },
    { parent: legPivots[0].pivot, position: [-0.04, -0.44, 0.4], normal: [0, 0, 1], radius: 0.26 },
    { parent: legPivots[0].pivot, position: [0.1, -0.78, 0.34], normal: [0.1, 0, 0.99], radius: 0.25 },
    { parent: legPivots[0].pivot, position: [0.06, -1.04, 0.38], normal: [0, -0.1, 0.99], radius: 0.26 },
    { parent: legPivots[0].pivot, position: [0.42, -1.04, 0.34], normal: [0.4, 0.1, 0.91], radius: 0.25 },
    { parent: legPivots[0].pivot, position: [0.26, -0.88, 0.24], normal: [0.7, 0.2, 0.68], radius: 0.22 },

    // Tiny front-side arm
    { parent: armPivots[0].pivot, position: [0.22, -0.06, 0.16], normal: [0.1, 0.1, 0.99], radius: 0.21 },

    // Big T-Rex head (crown, back of cheek, snout top & jaw — keeping eyes clear!)
    { parent: headPivot, position: [-0.14, 0.38, 0.58], normal: [-0.2, 0.15, 0.97], radius: 0.26 },
    { parent: headPivot, position: [-0.1, -0.04, 0.56], normal: [-0.2, -0.1, 0.97], radius: 0.25 },
    { parent: headPivot, position: [0.08, 0.72, 0.38], normal: [0, 0.88, 0.47], radius: 0.26 },
    { parent: headPivot, position: [0.62, 0.74, 0.36], normal: [0.1, 0.9, 0.42], radius: 0.26 },
    { parent: headPivot, position: [1.08, 0.66, 0.34], normal: [0.3, 0.85, 0.43], radius: 0.25 },
    { parent: headPivot, position: [0.88, 0.24, 0.59], normal: [0.2, 0.05, 0.98], radius: 0.26 },
    { parent: headPivot, position: [1.26, 0.18, 0.46], normal: [0.65, 0, 0.76], radius: 0.24 },
    { parent: headPivot, position: [0.42, 0.74, -0.22], normal: [0, 0.98, 0.2], radius: 0.24 },
    { parent: jawPivot, position: [0.36, -0.14, 0.5], normal: [0, -0.1, 0.99], radius: 0.23 },
    { parent: jawPivot, position: [0.82, -0.14, 0.46], normal: [0.3, -0.1, 0.95], radius: 0.22 },

    // Thick wagging tail
    { parent: tailPivot, position: [-0.2, 0.12, 0.54], normal: [0, 0.15, 0.98], radius: 0.28 },
    { parent: tailPivot, position: [-0.22, -0.22, 0.48], normal: [0, -0.2, 0.98], radius: 0.26 },
    { parent: tailPivot, position: [-0.6, 0.06, 0.44], normal: [-0.05, 0.15, 0.98], radius: 0.26 },
    { parent: tailPivot, position: [-0.96, -0.02, 0.36], normal: [-0.1, 0.15, 0.98], radius: 0.24 },
    { parent: tailPivot, position: [-1.34, -0.08, 0.28], normal: [-0.1, 0.15, 0.98], radius: 0.22 },
    { parent: tailPivot, position: [-1.68, -0.14, 0.2], normal: [-0.15, 0.15, 0.98], radius: 0.2 },
    { parent: tailPivot, position: [-0.52, 0.34, 0.26], normal: [0, 0.78, 0.62], radius: 0.23 },
    { parent: tailPivot, position: [-1.05, 0.2, 0.22], normal: [0, 0.78, 0.62], radius: 0.2 },
    { parent: bodyGroup, position: [-0.18, 0.92, 0.76], normal: [0, -0.45, 0.89], radius: 0.25 },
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
      // Big joyful T-Rex stompy hops + happy roar chomp + excited arm wiggles!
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

    // Friendly idle breath, subtle jaw smile, and playful tail wag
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
    bounds: { halfWidth: 3.15, halfHeight: 2.38, halfDepth: 1.4, centerY: 2.02 },
    setPrimaryColor,
    reset,
    update,
    dispose: () => disposeObjectTree(root),
  };
}
