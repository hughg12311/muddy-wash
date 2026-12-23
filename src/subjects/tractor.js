import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GAME_STATES } from '../config.js';
import {
  createCuteEye,
  deriveAccentColor,
  disposeObjectTree,
  enableShadows,
  makeGlossyMaterial,
  makeMatteMaterial,
  makeWindowMaterial,
} from './index.js';

const DEFAULT_COLOR = '#4ed18f';

function createTractorWheel(radius, width, lugCount, tireMat, rimMat, hubMat) {
  const wheel = new THREE.Group();

  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 24), tireMat);
  tire.rotation.x = Math.PI / 2;
  wheel.add(tire);

  const lugGeo = new THREE.BoxGeometry(radius * 0.24, radius * 0.13, width + 0.02);
  for (let i = 0; i < lugCount; i++) {
    const angle = (i / lugCount) * Math.PI * 2;
    const lug = new THREE.Mesh(lugGeo, tireMat);
    lug.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
    lug.rotation.z = angle + Math.PI / 2;
    wheel.add(lug);
  }

  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.03, 18),
    rimMat
  );
  rim.rotation.x = Math.PI / 2;
  wheel.add(rim);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, width + 0.07, 14),
    hubMat
  );
  hub.rotation.x = Math.PI / 2;
  wheel.add(hub);

  return wheel;
}

export function createTractor() {
  const root = new THREE.Group();
  const wheeliePivot = new THREE.Group();
  // Pivot near the big rear axle so the tractor can pop a playful wheelie on celebration!
  wheeliePivot.position.set(-1.02, 0.92, 0);
  root.add(wheeliePivot);

  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(1.02, -0.92, 0);
  wheeliePivot.add(bodyGroup);

  const primaryMat = makeGlossyMaterial(DEFAULT_COLOR, 0.28, 0.05);
  const darkMat = makeGlossyMaterial(deriveAccentColor(DEFAULT_COLOR, -0.15), 0.34, 0.05);
  const yellowMat = makeGlossyMaterial(0xffd233, 0.28, 0.05);
  const tireMat = makeMatteMaterial(0x313842, 0.78, 0.03);
  const darkMetalMat = makeMatteMaterial(0x46515e, 0.54, 0.26);
  const chromeMat = makeGlossyMaterial(0xeaf2f7, 0.2, 0.45);
  const windowMat = makeWindowMaterial(0x88dcff);

  // Huge rear tractor wheels & smaller front steering wheels (iconic tractor silhouette!)
  const rearWheels = [];
  const frontWheels = [];

  for (const zSign of [1, -1]) {
    const rw = createTractorWheel(0.9, 0.54, 14, tireMat, yellowMat, darkMetalMat);
    rw.position.set(-1.02, 0.92, zSign * 0.9);
    bodyGroup.add(rw);
    rearWheels.push(rw);

    const fw = createTractorWheel(0.5, 0.36, 10, tireMat, yellowMat, darkMetalMat);
    fw.position.set(1.42, 0.52, zSign * 0.8);
    bodyGroup.add(fw);
    frontWheels.push(fw);
  }

  // Dark undercarriage engine block & axles
  const underFrame = new THREE.Mesh(new RoundedBoxGeometry(2.9, 0.44, 1.12, 3, 0.08), darkMetalMat);
  underFrame.position.set(0.18, 0.86, 0);
  bodyGroup.add(underFrame);

  const rearAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.82, 12), darkMetalMat);
  rearAxle.rotation.x = Math.PI / 2;
  rearAxle.position.set(-1.02, 0.92, 0);
  const frontAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.62, 12), darkMetalMat);
  frontAxle.rotation.x = Math.PI / 2;
  frontAxle.position.set(1.42, 0.52, 0);
  bodyGroup.add(rearAxle, frontAxle);

  // Long chunky tractor engine hood facing right
  const hood = new THREE.Mesh(new RoundedBoxGeometry(2.15, 0.98, 1.18, 4, 0.2), primaryMat);
  hood.position.set(0.74, 1.54, 0);
  bodyGroup.add(hood);

  // Sunny yellow racing/farm stripe along both sides of the hood
  const hoodStripe = new THREE.Mesh(new RoundedBoxGeometry(1.96, 0.16, 1.22, 2, 0.04), yellowMat);
  hoodStripe.position.set(0.76, 1.56, 0);
  bodyGroup.add(hoodStripe);

  // Glossy front radiator grille & bumper
  const grille = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.68, 0.86, 3, 0.05), darkMetalMat);
  grille.position.set(1.78, 1.48, 0);
  const frontBumper = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.22, 1.32, 3, 0.06), yellowMat);
  frontBumper.position.set(1.86, 0.92, 0);
  bodyGroup.add(grille, frontBumper);

  // Cute expressive headlight eyes on the front hood!
  const eyeFront = createCuteEye(1.08);
  eyeFront.position.set(1.74, 1.58, 0.48);
  eyeFront.rotation.y = Math.PI / 2 - 0.25;
  const eyeFar = createCuteEye(1.08);
  eyeFar.position.set(1.74, 1.58, -0.48);
  eyeFar.rotation.y = Math.PI / 2 + 0.25;
  bodyGroup.add(eyeFront, eyeFar);

  // Tall classic tractor exhaust smokestack on the hood
  const exhaustPivot = new THREE.Group();
  exhaustPivot.position.set(1.16, 1.98, 0.34);
  bodyGroup.add(exhaustPivot);

  const stackPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.78, 14), darkMetalMat);
  stackPipe.position.set(0, 0.36, 0);
  const stackTip = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.16, 14), chromeMat);
  stackTip.position.set(-0.04, 0.76, 0);
  stackTip.rotation.z = 0.35;
  exhaustPivot.add(stackPipe, stackTip);

  // Curved chunky rear mudguards/fenders over the big back tires
  const fenderGeo = new RoundedBoxGeometry(1.52, 0.18, 0.62, 3, 0.06);
  const fenderL = new THREE.Mesh(fenderGeo, darkMat);
  fenderL.position.set(-0.98, 1.94, 0.88);
  const fenderR = fenderL.clone();
  fenderR.position.z = -0.88;
  bodyGroup.add(fenderL, fenderR);

  // Tall friendly tractor cab positioned over the rear wheels
  const cabBase = new THREE.Mesh(new RoundedBoxGeometry(1.56, 0.78, 1.38, 4, 0.16), primaryMat);
  cabBase.position.set(-0.88, 1.58, 0);
  bodyGroup.add(cabBase);

  // Cab pillars & big cheerful sky-blue windows
  const cabGlass = new THREE.Mesh(new RoundedBoxGeometry(1.38, 1.0, 1.24, 3, 0.1), windowMat);
  cabGlass.position.set(-0.86, 2.38, 0);
  bodyGroup.add(cabGlass);

  // Corner posts framing the cab glass
  const postGeo = new THREE.CylinderGeometry(0.07, 0.07, 1.06, 10);
  [
    [-1.52, 0.58],
    [-1.52, -0.58],
    [-0.2, 0.58],
    [-0.2, -0.58],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(postGeo, darkMetalMat);
    post.position.set(px, 2.38, pz);
    bodyGroup.add(post);
  });

  // Chunky glossy tractor roof cap + cute amber beacon
  const roof = new THREE.Mesh(new RoundedBoxGeometry(1.74, 0.24, 1.5, 4, 0.1), primaryMat);
  roof.position.set(-0.86, 2.94, 0);
  bodyGroup.add(roof);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), yellowMat);
  beacon.position.set(-0.86, 3.12, 0);
  bodyGroup.add(beacon);

  // Cute rear hitch detail
  const hitch = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.22, 0.62, 2, 0.05), darkMetalMat);
  hitch.position.set(-1.98, 0.9, 0);
  bodyGroup.add(hitch);

  enableShadows(root);

  // Hand-authored camera-facing fine mud anchor zones (42 zones -> 84 fine mud splatters!)
  const anchors = [
    // Engine hood side & top (leaving smiling front headlight eyes visible)
    { parent: bodyGroup, position: [-0.05, 1.76, 0.6], normal: [0, 0.1, 0.99], radius: 0.16 },
    { parent: bodyGroup, position: [-0.02, 1.32, 0.6], normal: [0, -0.1, 0.99], radius: 0.16 },
    { parent: bodyGroup, position: [0.42, 1.82, 0.6], normal: [0, 0.1, 0.99], radius: 0.16 },
    { parent: bodyGroup, position: [0.44, 1.44, 0.62], normal: [0, 0, 1], radius: 0.17 },
    { parent: bodyGroup, position: [0.44, 1.12, 0.6], normal: [0, -0.15, 0.99], radius: 0.16 },
    { parent: bodyGroup, position: [0.92, 1.82, 0.6], normal: [0, 0.1, 0.99], radius: 0.16 },
    { parent: bodyGroup, position: [0.94, 1.44, 0.62], normal: [0, 0, 1], radius: 0.17 },
    { parent: bodyGroup, position: [0.94, 1.12, 0.6], normal: [0, -0.15, 0.99], radius: 0.16 },
    { parent: bodyGroup, position: [1.4, 1.78, 0.6], normal: [0.1, 0.1, 0.99], radius: 0.16 },
    { parent: bodyGroup, position: [1.42, 1.38, 0.61], normal: [0.1, 0, 0.99], radius: 0.16 },
    { parent: bodyGroup, position: [1.42, 1.06, 0.58], normal: [0.1, -0.15, 0.98], radius: 0.15 },
    { parent: bodyGroup, position: [0.25, 2.04, 0.34], normal: [0, 0.92, 0.38], radius: 0.16 },
    { parent: bodyGroup, position: [0.78, 2.04, 0.32], normal: [0, 0.92, 0.38], radius: 0.16 },
    { parent: bodyGroup, position: [1.34, 2.04, 0.32], normal: [0.1, 0.92, 0.38], radius: 0.16 },
    { parent: bodyGroup, position: [0.72, 2.05, -0.22], normal: [0, 0.98, 0.2], radius: 0.15 },

    // Cab side, fender & roof
    { parent: bodyGroup, position: [-1.42, 2.48, 0.64], normal: [0, 0.05, 0.99], radius: 0.16 },
    { parent: bodyGroup, position: [-0.94, 2.52, 0.64], normal: [0, 0.05, 0.99], radius: 0.16 },
    { parent: bodyGroup, position: [-0.46, 2.46, 0.64], normal: [0, 0.05, 0.99], radius: 0.16 },
    { parent: bodyGroup, position: [-1.24, 2.1, 0.66], normal: [0, 0, 1], radius: 0.16 },
    { parent: bodyGroup, position: [-0.58, 2.1, 0.66], normal: [0, 0, 1], radius: 0.16 },
    { parent: bodyGroup, position: [-1.36, 1.96, 1.18], normal: [0, 0.2, 0.98], radius: 0.16 },
    { parent: bodyGroup, position: [-0.88, 2.02, 1.16], normal: [0, 0.45, 0.89], radius: 0.16 },
    { parent: bodyGroup, position: [-0.42, 1.96, 1.18], normal: [0, 0.2, 0.98], radius: 0.16 },
    { parent: bodyGroup, position: [-1.28, 3.06, 0.44], normal: [0, 0.92, 0.38], radius: 0.16 },
    { parent: bodyGroup, position: [-0.74, 3.07, 0.42], normal: [0, 0.92, 0.38], radius: 0.16 },
    { parent: bodyGroup, position: [-0.26, 3.06, 0.44], normal: [0.1, 0.92, 0.38], radius: 0.15 },
    { parent: bodyGroup, position: [-0.88, 3.08, -0.22], normal: [0, 0.98, 0.2], radius: 0.15 },
    { parent: bodyGroup, position: [-0.18, 2.42, 0.24], normal: [0.9, 0.1, 0.42], radius: 0.15 },

    // Exhaust smokestack
    { parent: exhaustPivot, position: [0, 0.36, 0.1], normal: [0, 0, 1], radius: 0.13 },

    // Huge muddy rear tractor tire (8 zones rotating with tire!)
    { parent: rearWheels[0], position: [0.0, 0.62, 0.3], normal: [0, 0.15, 0.98], radius: 0.16 },
    { parent: rearWheels[0], position: [0.56, 0.32, 0.3], normal: [0.15, 0.1, 0.98], radius: 0.16 },
    { parent: rearWheels[0], position: [0.56, -0.34, 0.3], normal: [0.15, -0.1, 0.98], radius: 0.16 },
    { parent: rearWheels[0], position: [0.0, -0.62, 0.3], normal: [0, -0.15, 0.98], radius: 0.16 },
    { parent: rearWheels[0], position: [-0.56, -0.32, 0.3], normal: [-0.15, -0.1, 0.98], radius: 0.16 },
    { parent: rearWheels[0], position: [-0.56, 0.32, 0.3], normal: [-0.15, 0.1, 0.98], radius: 0.16 },
    { parent: rearWheels[0], position: [0.18, 0.12, 0.32], normal: [0, 0, 1], radius: 0.15 },
    { parent: rearWheels[0], position: [-0.22, -0.16, 0.32], normal: [0, 0, 1], radius: 0.15 },

    // Muddy front steering tire (5 zones rotating with tire!)
    { parent: frontWheels[0], position: [0.0, 0.34, 0.22], normal: [0, 0.1, 0.99], radius: 0.15 },
    { parent: frontWheels[0], position: [0.3, 0.04, 0.22], normal: [0.1, 0, 0.99], radius: 0.15 },
    { parent: frontWheels[0], position: [0.0, -0.32, 0.22], normal: [0, -0.1, 0.99], radius: 0.15 },
    { parent: frontWheels[0], position: [-0.3, -0.02, 0.22], normal: [-0.1, 0, 0.99], radius: 0.15 },
    { parent: frontWheels[0], position: [0.04, 0.04, 0.24], normal: [0, 0, 1], radius: 0.14 },
  ];

  function setPrimaryColor(hex) {
    primaryMat.color.set(hex);
    darkMat.color.set(deriveAccentColor(hex, -0.15));
  }

  function reset() {
    wheeliePivot.position.set(-1.02, 0.92, 0);
    wheeliePivot.rotation.set(0, 0, 0);
    exhaustPivot.rotation.set(0, 0, 0);
    for (const w of rearWheels) w.rotation.set(0, 0, 0);
    for (const w of frontWheels) w.rotation.set(0, 0, 0);
  }

  function update(dt, state, stateTime) {
    if (state === GAME_STATES.ENTERING || state === GAME_STATES.EXITING) {
      for (const w of rearWheels) w.rotation.z -= 6.8 * dt;
      for (const w of frontWheels) w.rotation.z -= 12.2 * dt;
      wheeliePivot.position.y = 0.92 + Math.abs(Math.sin(stateTime * 15)) * 0.06;
      wheeliePivot.rotation.z = Math.sin(stateTime * 15) * 0.025;
      exhaustPivot.rotation.z = Math.sin(stateTime * 18) * 0.08;
      return;
    }

    if (state === GAME_STATES.CELEBRATING) {
      // Playful farm tractor wheelie pops + happy chugging bounce!
      const wheelieWave = Math.max(0, Math.sin(stateTime * 4.4));
      wheeliePivot.rotation.z = wheelieWave * 0.26;
      wheeliePivot.position.y = 0.92 + Math.abs(Math.sin(stateTime * 8.8)) * 0.18;
      exhaustPivot.rotation.z = Math.sin(stateTime * 22) * 0.16;
      for (const w of rearWheels) w.rotation.z -= 3.5 * dt;
      for (const w of frontWheels) w.rotation.z -= 8.0 * dt;
      return;
    }

    // Gentle chugga-chugga idle engine bounce
    wheeliePivot.position.y = 0.92 + Math.sin(stateTime * 11) * 0.022;
    wheeliePivot.rotation.z = Math.sin(stateTime * 5.5) * 0.012;
    exhaustPivot.rotation.z = Math.sin(stateTime * 11) * 0.05;
  }

  return {
    id: 'tractor',
    defaultColor: DEFAULT_COLOR,
    root,
    anchors,
    bounds: { halfWidth: 2.75, halfHeight: 2.15, halfDepth: 1.5, centerY: 1.72 },
    setPrimaryColor,
    reset,
    update,
    dispose: () => disposeObjectTree(root),
  };
}
