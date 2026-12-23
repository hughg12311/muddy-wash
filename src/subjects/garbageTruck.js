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

function createTruckWheel(tireMat, hubMat) {
  const wheel = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.4, 20), tireMat);
  tire.rotation.x = Math.PI / 2;
  wheel.add(tire);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.44, 16), hubMat);
  hub.rotation.x = Math.PI / 2;
  wheel.add(hub);

  const lugGeo = new THREE.SphereGeometry(0.055, 8, 8);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const lug = new THREE.Mesh(lugGeo, tireMat);
    lug.position.set(Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0.22);
    wheel.add(lug);
  }
  return wheel;
}

export function createGarbageTruck() {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const limeMat = makeGlossyMaterial(DEFAULT_COLOR, 0.28, 0.04);
  const darkGreenMat = makeGlossyMaterial(deriveAccentColor(DEFAULT_COLOR, -0.14), 0.34, 0.04);
  const yellowMat = makeGlossyMaterial(0xffd233, 0.26, 0.05);
  const whiteMat = makeGlossyMaterial(0xf7fbff, 0.3, 0.04);
  const blueBinMat = makeGlossyMaterial(0x3b9eff, 0.32, 0.04);
  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xff9b1f,
    emissive: 0xff6f00,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  const tireMat = makeMatteMaterial(0x323944, 0.78, 0.03);
  const chassisMat = makeMatteMaterial(0x4b5766, 0.6, 0.2);
  const windowMat = makeWindowMaterial(0x88dcff);

  // Chassis beam
  const chassis = new THREE.Mesh(new RoundedBoxGeometry(4.3, 0.36, 1.56, 3, 0.08), chassisMat);
  chassis.position.set(0, 0.64, 0);
  bodyGroup.add(chassis);

  // 6 chunky wheels (front axle + dual rear axles)
  const wheels = [];
  const wheelCoords = [
    [1.42, 0.54, 0.86],
    [1.42, 0.54, -0.86],
    [-0.45, 0.54, 0.86],
    [-0.45, 0.54, -0.86],
    [-1.56, 0.54, 0.86],
    [-1.56, 0.54, -0.86],
  ];
  for (const [x, y, z] of wheelCoords) {
    const w = createTruckWheel(tireMat, yellowMat);
    w.position.set(x, y, z);
    root.add(w);
    wheels.push(w);
  }

  // Cheerful yellow front cab (facing right)
  const cab = new THREE.Mesh(new RoundedBoxGeometry(1.48, 1.72, 1.66, 4, 0.2), yellowMat);
  cab.position.set(1.45, 1.56, 0);
  bodyGroup.add(cab);

  // Front windshield & side window
  const windshield = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.72, 1.38, 3, 0.06), windowMat);
  windshield.position.set(2.14, 1.78, 0);
  bodyGroup.add(windshield);

  const sideWin = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.66, 1.7, 3, 0.08), windowMat);
  sideWin.position.set(1.52, 1.78, 0);
  bodyGroup.add(sideWin);

  // Front bumper & smiling grille
  const frontBumper = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.28, 1.78, 3, 0.07), whiteMat);
  frontBumper.position.set(2.22, 0.78, 0);
  bodyGroup.add(frontBumper);

  const grille = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.34, 0.84, 2, 0.04), chassisMat);
  grille.position.set(2.18, 1.14, 0);
  bodyGroup.add(grille);

  // Cute headlight eyes on the front of the yellow cab
  const eyeFront = createCuteEye(1.06);
  eyeFront.position.set(2.16, 1.18, 0.56);
  eyeFront.rotation.y = Math.PI / 2 - 0.25;
  const eyeFar = createCuteEye(1.06);
  eyeFar.position.set(2.16, 1.18, -0.56);
  eyeFar.rotation.y = Math.PI / 2 + 0.25;
  bodyGroup.add(eyeFront, eyeFar);

  // Amber flashing roof beacon on cab
  const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.1, 14), chassisMat);
  beaconBase.position.set(1.42, 2.46, 0);
  const beaconBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), amberMat);
  beaconBulb.scale.set(1, 1.15, 1);
  beaconBulb.position.set(1.42, 2.58, 0);
  bodyGroup.add(beaconBase, beaconBulb);

  // Bright lime-green compactor body
  const compactor = new THREE.Mesh(new RoundedBoxGeometry(2.78, 1.88, 1.78, 4, 0.2), limeMat);
  compactor.position.set(-0.72, 1.72, 0);
  bodyGroup.add(compactor);

  // Rounded structural side ribs & white stripe
  const stripe = new THREE.Mesh(new RoundedBoxGeometry(2.58, 0.26, 1.83, 3, 0.06), whiteMat);
  stripe.position.set(-0.72, 1.62, 0);
  bodyGroup.add(stripe);

  const ribGeo = new RoundedBoxGeometry(0.22, 1.48, 1.84, 2, 0.06);
  for (const rx of [-1.52, -0.72, 0.08]) {
    const rib = new THREE.Mesh(ribGeo, darkGreenMat);
    rib.position.set(rx, 1.74, 0);
    bodyGroup.add(rib);
  }

  // Rear sloped hopper tailgate
  const hopper = new THREE.Mesh(new RoundedBoxGeometry(0.74, 1.42, 1.68, 3, 0.16), darkGreenMat);
  hopper.position.set(-2.14, 1.5, 0);
  hopper.rotation.z = 0.22;
  bodyGroup.add(hopper);

  // Articulated rear bin-lifter with a cute little blue recycling bin!
  const binLifterPivot = new THREE.Group();
  binLifterPivot.position.set(-2.32, 1.24, 0);
  bodyGroup.add(binLifterPivot);

  const armGeo = new RoundedBoxGeometry(0.14, 0.85, 0.14, 2, 0.04);
  const armL = new THREE.Mesh(armGeo, yellowMat);
  armL.position.set(-0.22, -0.25, 0.42);
  const armR = armL.clone();
  armR.position.z = -0.42;
  binLifterPivot.add(armL, armR);

  const binBody = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.74, 0.68, 3, 0.1), blueBinMat);
  binBody.position.set(-0.42, -0.42, 0);
  const binLid = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.14, 0.74, 3, 0.05), yellowMat);
  binLid.position.set(-0.42, 0.02, 0);
  binLifterPivot.add(binBody, binLid);

  enableShadows(root);

  // Hand-authored camera-facing mud anchors (44 blobs across compactor, yellow cab, wheels & bin)
  const anchors = [
    // Lime compactor side & top
    { parent: bodyGroup, position: [-1.85, 2.24, 0.91], normal: [0, 0.1, 0.99], radius: 0.27 },
    { parent: bodyGroup, position: [-1.85, 1.68, 0.92], normal: [0, 0, 1], radius: 0.29 },
    { parent: bodyGroup, position: [-1.82, 1.12, 0.91], normal: [0, -0.1, 0.99], radius: 0.27 },
    { parent: bodyGroup, position: [-1.32, 2.32, 0.91], normal: [0, 0.15, 0.98], radius: 0.28 },
    { parent: bodyGroup, position: [-1.3, 1.76, 0.93], normal: [0, 0, 1], radius: 0.3 },
    { parent: bodyGroup, position: [-1.28, 1.18, 0.91], normal: [0, -0.1, 0.99], radius: 0.28 },
    { parent: bodyGroup, position: [-0.74, 2.3, 0.91], normal: [0, 0.15, 0.98], radius: 0.29 },
    { parent: bodyGroup, position: [-0.74, 1.72, 0.94], normal: [0, 0, 1], radius: 0.31 },
    { parent: bodyGroup, position: [-0.74, 1.15, 0.92], normal: [0, -0.1, 0.99], radius: 0.28 },
    { parent: bodyGroup, position: [-0.16, 2.32, 0.91], normal: [0, 0.15, 0.98], radius: 0.28 },
    { parent: bodyGroup, position: [-0.16, 1.76, 0.93], normal: [0, 0, 1], radius: 0.3 },
    { parent: bodyGroup, position: [-0.16, 1.16, 0.91], normal: [0, -0.1, 0.99], radius: 0.28 },
    { parent: bodyGroup, position: [0.36, 2.24, 0.91], normal: [0.1, 0.1, 0.99], radius: 0.27 },
    { parent: bodyGroup, position: [0.38, 1.66, 0.92], normal: [0.1, 0, 0.99], radius: 0.29 },
    { parent: bodyGroup, position: [0.38, 1.12, 0.91], normal: [0.1, -0.1, 0.99], radius: 0.27 },

    // Compactor roof
    { parent: bodyGroup, position: [-1.42, 2.66, 0.48], normal: [0, 0.92, 0.38], radius: 0.27 },
    { parent: bodyGroup, position: [-0.74, 2.68, 0.45], normal: [0, 0.92, 0.38], radius: 0.28 },
    { parent: bodyGroup, position: [-0.08, 2.66, 0.48], normal: [0, 0.92, 0.38], radius: 0.27 },
    { parent: bodyGroup, position: [-0.92, 2.68, -0.22], normal: [0, 0.98, 0.2], radius: 0.26 },
    { parent: bodyGroup, position: [-0.24, 2.68, -0.22], normal: [0, 0.98, 0.2], radius: 0.26 },

    // Yellow cab side, roof & windshield edge (leaving cute headlight eyes clear)
    { parent: bodyGroup, position: [0.95, 2.08, 0.85], normal: [0, 0.1, 0.99], radius: 0.25 },
    { parent: bodyGroup, position: [0.98, 1.48, 0.86], normal: [0, 0, 1], radius: 0.27 },
    { parent: bodyGroup, position: [0.98, 0.96, 0.85], normal: [0, -0.1, 0.99], radius: 0.26 },
    { parent: bodyGroup, position: [1.46, 2.02, 0.86], normal: [0, 0.1, 0.99], radius: 0.25 },
    { parent: bodyGroup, position: [1.48, 1.38, 0.86], normal: [0, 0, 1], radius: 0.28 },
    { parent: bodyGroup, position: [1.92, 1.82, 0.82], normal: [0.35, 0.1, 0.93], radius: 0.24 },
    { parent: bodyGroup, position: [1.94, 1.32, 0.84], normal: [0.35, 0, 0.93], radius: 0.25 },
    { parent: bodyGroup, position: [1.18, 2.42, 0.44], normal: [0, 0.92, 0.38], radius: 0.25 },
    { parent: bodyGroup, position: [1.74, 2.42, 0.4], normal: [0.15, 0.9, 0.4], radius: 0.24 },
    { parent: bodyGroup, position: [2.16, 1.84, 0.22], normal: [0.9, 0.1, 0.42], radius: 0.24 },
    { parent: bodyGroup, position: [2.16, 1.72, -0.35], normal: [0.95, 0.1, 0.28], radius: 0.23 },

    // Rear hopper & articulated blue bin
    { parent: bodyGroup, position: [-2.26, 1.84, 0.84], normal: [-0.2, 0.1, 0.97], radius: 0.26 },
    { parent: bodyGroup, position: [-2.24, 1.28, 0.84], normal: [-0.2, 0, 0.97], radius: 0.25 },
    { parent: binLifterPivot, position: [-0.42, -0.32, 0.36], normal: [0, 0, 1], radius: 0.25 },
    { parent: binLifterPivot, position: [-0.42, -0.62, 0.36], normal: [0, -0.1, 0.99], radius: 0.24 },
    { parent: binLifterPivot, position: [-0.62, -0.36, 0.22], normal: [-0.7, 0, 0.71], radius: 0.22 },

    // Camera-side wheels (3 wheels, 2–3 muddy blobs each)
    { parent: wheels[0], position: [0.22, 0.22, 0.23], normal: [0, 0, 1], radius: 0.22 },
    { parent: wheels[0], position: [-0.22, -0.18, 0.23], normal: [0, 0, 1], radius: 0.22 },
    { parent: wheels[0], position: [0.02, -0.32, 0.23], normal: [0, 0, 1], radius: 0.2 },
    { parent: wheels[2], position: [0.22, 0.2, 0.23], normal: [0, 0, 1], radius: 0.22 },
    { parent: wheels[2], position: [-0.22, -0.2, 0.23], normal: [0, 0, 1], radius: 0.22 },
    { parent: wheels[4], position: [0.2, 0.22, 0.23], normal: [0, 0, 1], radius: 0.22 },
    { parent: wheels[4], position: [-0.22, -0.16, 0.23], normal: [0, 0, 1], radius: 0.22 },
    { parent: wheels[4], position: [0.0, 0.32, 0.23], normal: [0, 0, 1], radius: 0.2 },
  ];

  function reset() {
    bodyGroup.position.set(0, 0, 0);
    bodyGroup.rotation.set(0, 0, 0);
    binLifterPivot.rotation.set(0, 0, 0);
    amberMat.emissiveIntensity = 0.25;
    for (const w of wheels) {
      w.rotation.set(0, 0, 0);
    }
  }

  function update(dt, state, stateTime) {
    // Subtle flashing amber safety beacon
    const beaconPulse = 0.5 + 0.5 * Math.sin(stateTime * (state === GAME_STATES.CELEBRATING ? 16 : 5));
    amberMat.emissiveIntensity = 0.2 + beaconPulse * 0.9;

    if (state === GAME_STATES.ENTERING || state === GAME_STATES.EXITING) {
      for (const w of wheels) {
        w.rotation.z -= 9.5 * dt;
      }
      bodyGroup.position.y = Math.abs(Math.sin(stateTime * 16)) * 0.05;
      bodyGroup.rotation.z = state === GAME_STATES.ENTERING ? 0.02 : -0.02;
      binLifterPivot.rotation.z = 0;
      return;
    }

    if (state === GAME_STATES.CELEBRATING) {
      // Happy bin-lift dump + bouncy truck celebration!
      const liftWave = Math.max(0, Math.sin(stateTime * 3.8));
      binLifterPivot.rotation.z = -liftWave * 1.45;
      bodyGroup.position.y = Math.abs(Math.sin(stateTime * 7.6)) * 0.22;
      bodyGroup.rotation.z = Math.sin(stateTime * 7.6) * 0.05;
      return;
    }

    // Gentle diesel idle hum
    bodyGroup.position.y = Math.sin(stateTime * 9) * 0.015;
    bodyGroup.rotation.z = Math.sin(stateTime * 2.2) * 0.008;
    binLifterPivot.rotation.z = Math.sin(stateTime * 1.8) * 0.05;
  }

  function setPrimaryColor(hex) {
    limeMat.color.set(hex);
    darkGreenMat.color.set(deriveAccentColor(hex, -0.14));
  }

  return {
    id: 'garbageTruck',
    defaultColor: DEFAULT_COLOR,
    root,
    anchors,
    bounds: { halfWidth: 3.05, halfHeight: 1.92, halfDepth: 1.45, centerY: 1.48 },
    setPrimaryColor,
    reset,
    update,
    dispose: () => disposeObjectTree(root),
  };
}
