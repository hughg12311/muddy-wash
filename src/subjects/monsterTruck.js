import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GAME_STATES } from '../config.js';
import {
  createCuteEye,
  disposeObjectTree,
  enableShadows,
  makeGlossyMaterial,
  makeMatteMaterial,
  makeWindowMaterial,
} from './index.js';

function createMonsterWheel(tireMat, rimMat, hubMat) {
  const wheel = new THREE.Group();

  // Giant wide rubber tire
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.62, 24), tireMat);
  tire.rotation.x = Math.PI / 2;
  wheel.add(tire);

  // Chunky tread lugs around tire circumference
  const lugGeo = new THREE.BoxGeometry(0.22, 0.11, 0.64);
  const lugCount = 12;
  for (let i = 0; i < lugCount; i++) {
    const angle = (i / lugCount) * Math.PI * 2;
    const lug = new THREE.Mesh(lugGeo, tireMat);
    lug.position.set(Math.cos(angle) * 0.84, Math.sin(angle) * 0.84, 0);
    lug.rotation.z = angle + Math.PI / 2;
    wheel.add(lug);
  }

  // Bright glossy wheel rim + hubcap on both sides
  const rimGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.65, 18);
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.rotation.x = Math.PI / 2;
  wheel.add(rim);

  const hubGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.7, 14);
  const hub = new THREE.Mesh(hubGeo, hubMat);
  hub.rotation.x = Math.PI / 2;
  wheel.add(hub);

  return wheel;
}

const DEFAULT_COLOR = '#ff524f';

export function createMonsterTruck() {
  const root = new THREE.Group();

  const redMat = makeGlossyMaterial(DEFAULT_COLOR, 0.26, 0.06);
  const stripeMat = makeGlossyMaterial(0xffd23f, 0.28, 0.06);
  const blueAccentMat = makeGlossyMaterial(0x3ab6ff, 0.3, 0.05);
  const tireMat = makeMatteMaterial(0x313842, 0.78, 0.03);
  const chromeMat = makeGlossyMaterial(0xeaf2f7, 0.2, 0.45);
  const darkMetalMat = makeMatteMaterial(0x46515e, 0.55, 0.25);
  const windowMat = makeWindowMaterial(0x88dcff);

  // Undercarriage + 4 oversized wheels
  const wheels = [];
  const wheelCoords = [
    [1.26, 0.88, 0.98],
    [1.26, 0.88, -0.98],
    [-1.26, 0.88, 0.98],
    [-1.26, 0.88, -0.98],
  ];

  for (const [x, y, z] of wheelCoords) {
    const w = createMonsterWheel(tireMat, stripeMat, blueAccentMat);
    w.position.set(x, y, z);
    root.add(w);
    wheels.push(w);
  }

  // Axles & coil-spring suspension struts
  const axleGeo = new THREE.CylinderGeometry(0.11, 0.11, 2.0, 12);
  const frontAxle = new THREE.Mesh(axleGeo, darkMetalMat);
  frontAxle.rotation.x = Math.PI / 2;
  frontAxle.position.set(1.26, 0.88, 0);
  const rearAxle = frontAxle.clone();
  rearAxle.position.x = -1.26;
  root.add(frontAxle, rearAxle);

  const springGroup = new THREE.Group();
  root.add(springGroup);
  const coilGeo = new THREE.TorusGeometry(0.14, 0.045, 8, 16);
  const strutGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.65, 10);
  [
    [1.22, 0.58],
    [1.22, -0.58],
    [-1.22, 0.58],
    [-1.22, -0.58],
  ].forEach(([x, z]) => {
    const strut = new THREE.Mesh(strutGeo, chromeMat);
    strut.position.set(x, 1.24, z);
    springGroup.add(strut);
    for (let c = 0; c < 4; c++) {
      const coil = new THREE.Mesh(coilGeo, stripeMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(x, 1.04 + c * 0.13, z);
      springGroup.add(coil);
    }
  });

  // Suspended bouncy truck body
  const chassisPivot = new THREE.Group();
  chassisPivot.position.set(0, 1.56, 0);
  root.add(chassisPivot);

  // Lower main truck body
  const lowerBody = new THREE.Mesh(new RoundedBoxGeometry(4.15, 0.86, 1.66, 4, 0.18), redMat);
  lowerBody.position.set(0, 0.25, 0);
  chassisPivot.add(lowerBody);

  // Sporty yellow side stripe
  const sideStripe = new THREE.Mesh(new RoundedBoxGeometry(3.85, 0.2, 1.7, 3, 0.06), stripeMat);
  sideStripe.position.set(-0.02, 0.18, 0);
  chassisPivot.add(sideStripe);

  // Truck cab
  const cab = new THREE.Mesh(new RoundedBoxGeometry(1.72, 0.96, 1.52, 4, 0.2), redMat);
  cab.position.set(0.32, 0.96, 0);
  chassisPivot.add(cab);

  // Glossy blue windshield & side windows
  const windshield = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.58, 1.28, 3, 0.06), windowMat);
  windshield.position.set(1.12, 0.96, 0);
  windshield.rotation.z = 0.18;
  chassisPivot.add(windshield);

  const sideWindow = new THREE.Mesh(new RoundedBoxGeometry(1.02, 0.52, 1.56, 3, 0.08), windowMat);
  sideWindow.position.set(0.32, 0.98, 0);
  chassisPivot.add(sideWindow);

  // Rear pickup bed wall rim + chrome roll bar with two yellow roof lights
  const bedInterior = new THREE.Mesh(new RoundedBoxGeometry(1.36, 0.22, 1.32, 2, 0.06), darkMetalMat);
  bedInterior.position.set(-1.25, 0.62, 0);
  chassisPivot.add(bedInterior);

  const rollPostGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.72, 10);
  const rollL = new THREE.Mesh(rollPostGeo, chromeMat);
  rollL.position.set(-0.62, 1.02, 0.58);
  const rollR = rollL.clone();
  rollR.position.z = -0.58;
  const rollTop = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.24, 10), chromeMat);
  rollTop.rotation.x = Math.PI / 2;
  rollTop.position.set(-0.62, 1.36, 0);
  chassisPivot.add(rollL, rollR, rollTop);

  const roofLampGeo = new THREE.SphereGeometry(0.13, 12, 10);
  const lamp1 = new THREE.Mesh(roofLampGeo, stripeMat);
  lamp1.position.set(-0.56, 1.48, 0.28);
  const lamp2 = lamp1.clone();
  lamp2.position.z = -0.28;
  chassisPivot.add(lamp1, lamp2);

  // Front chrome bumper & cheerful grille
  const frontBumper = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.28, 1.76, 3, 0.08), chromeMat);
  frontBumper.position.set(2.14, 0.02, 0);
  const rearBumper = frontBumper.clone();
  rearBumper.position.x = -2.12;
  chassisPivot.add(frontBumper, rearBumper);

  const grille = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.34, 0.92, 2, 0.05), chromeMat);
  grille.position.set(2.05, 0.3, 0);
  chassisPivot.add(grille);

  // Cute expressive headlight eyes on the front hood!
  const eyeFront = createCuteEye(1.1);
  eyeFront.position.set(2.04, 0.38, 0.58);
  eyeFront.rotation.y = Math.PI / 2 - 0.28;
  const eyeFar = createCuteEye(1.1);
  eyeFar.position.set(2.04, 0.38, -0.58);
  eyeFar.rotation.y = Math.PI / 2 + 0.28;
  chassisPivot.add(eyeFront, eyeFar);

  enableShadows(root);

  // Hand-authored camera-facing mud anchors (42 blobs across cab, bed, hood & giant tires)
  const anchors = [
    // Lower body & side stripe
    { parent: chassisPivot, position: [-1.85, 0.32, 0.84], normal: [0, 0, 1], radius: 0.27 },
    { parent: chassisPivot, position: [-1.42, 0.44, 0.84], normal: [0, 0.1, 0.99], radius: 0.28 },
    { parent: chassisPivot, position: [-1.38, 0.06, 0.85], normal: [0, -0.1, 0.99], radius: 0.27 },
    { parent: chassisPivot, position: [-0.95, 0.34, 0.85], normal: [0, 0, 1], radius: 0.29 },
    { parent: chassisPivot, position: [-0.52, 0.45, 0.84], normal: [0, 0.1, 0.99], radius: 0.28 },
    { parent: chassisPivot, position: [-0.46, 0.04, 0.85], normal: [0, -0.1, 0.99], radius: 0.27 },
    { parent: chassisPivot, position: [0.02, 0.36, 0.85], normal: [0, 0, 1], radius: 0.3 },
    { parent: chassisPivot, position: [0.08, 0.02, 0.85], normal: [0, -0.1, 0.99], radius: 0.26 },
    { parent: chassisPivot, position: [0.54, 0.38, 0.85], normal: [0, 0, 1], radius: 0.29 },
    { parent: chassisPivot, position: [0.58, 0.04, 0.85], normal: [0, -0.1, 0.99], radius: 0.26 },
    { parent: chassisPivot, position: [1.04, 0.36, 0.85], normal: [0, 0, 1], radius: 0.28 },
    { parent: chassisPivot, position: [1.5, 0.38, 0.84], normal: [0.1, 0, 0.99], radius: 0.28 },
    { parent: chassisPivot, position: [1.52, 0.04, 0.84], normal: [0.1, -0.1, 0.98], radius: 0.26 },
    { parent: chassisPivot, position: [1.88, 0.24, 0.78], normal: [0.45, 0, 0.89], radius: 0.25 },

    // Hood top & truck bed top
    { parent: chassisPivot, position: [1.55, 0.7, 0.42], normal: [0, 0.94, 0.34], radius: 0.26 },
    { parent: chassisPivot, position: [1.58, 0.7, -0.25], normal: [0, 0.98, 0.2], radius: 0.25 },
    { parent: chassisPivot, position: [-1.55, 0.72, 0.42], normal: [0, 0.94, 0.34], radius: 0.26 },
    { parent: chassisPivot, position: [-1.05, 0.72, 0.36], normal: [0, 0.94, 0.34], radius: 0.25 },

    // Cab side, window edge & roof
    { parent: chassisPivot, position: [-0.28, 0.95, 0.78], normal: [0, 0, 1], radius: 0.26 },
    { parent: chassisPivot, position: [0.18, 1.04, 0.79], normal: [0, 0.05, 0.99], radius: 0.25 },
    { parent: chassisPivot, position: [0.66, 0.94, 0.79], normal: [0, 0, 1], radius: 0.26 },
    { parent: chassisPivot, position: [0.98, 1.05, 0.72], normal: [0.35, 0.1, 0.93], radius: 0.24 },
    { parent: chassisPivot, position: [-0.05, 1.44, 0.45], normal: [0, 0.92, 0.38], radius: 0.26 },
    { parent: chassisPivot, position: [0.48, 1.44, 0.42], normal: [0, 0.92, 0.38], radius: 0.26 },
    { parent: chassisPivot, position: [0.22, 1.45, -0.18], normal: [0, 0.98, 0.2], radius: 0.25 },
    { parent: chassisPivot, position: [1.14, 0.98, 0.32], normal: [0.85, 0.15, 0.5], radius: 0.23 },

    // Front camera-side monster tire (8 muddy splats rotating with tire!)
    { parent: wheels[0], position: [0.0, 0.58, 0.34], normal: [0, 0.15, 0.98], radius: 0.25 },
    { parent: wheels[0], position: [0.54, 0.28, 0.34], normal: [0.15, 0.1, 0.98], radius: 0.25 },
    { parent: wheels[0], position: [0.52, -0.32, 0.34], normal: [0.15, -0.1, 0.98], radius: 0.25 },
    { parent: wheels[0], position: [-0.04, -0.58, 0.34], normal: [0, -0.15, 0.98], radius: 0.25 },
    { parent: wheels[0], position: [-0.54, -0.26, 0.34], normal: [-0.15, -0.1, 0.98], radius: 0.25 },
    { parent: wheels[0], position: [-0.52, 0.32, 0.34], normal: [-0.15, 0.1, 0.98], radius: 0.25 },
    { parent: wheels[0], position: [0.14, 0.1, 0.36], normal: [0, 0, 1], radius: 0.24 },
    { parent: wheels[0], position: [-0.22, -0.16, 0.36], normal: [0, 0, 1], radius: 0.23 },

    // Rear camera-side monster tire (8 muddy splats rotating with tire!)
    { parent: wheels[2], position: [0.0, 0.58, 0.34], normal: [0, 0.15, 0.98], radius: 0.25 },
    { parent: wheels[2], position: [0.54, 0.28, 0.34], normal: [0.15, 0.1, 0.98], radius: 0.25 },
    { parent: wheels[2], position: [0.52, -0.32, 0.34], normal: [0.15, -0.1, 0.98], radius: 0.25 },
    { parent: wheels[2], position: [-0.04, -0.58, 0.34], normal: [0, -0.15, 0.98], radius: 0.25 },
    { parent: wheels[2], position: [-0.54, -0.26, 0.34], normal: [-0.15, -0.1, 0.98], radius: 0.25 },
    { parent: wheels[2], position: [-0.52, 0.32, 0.34], normal: [-0.15, 0.1, 0.98], radius: 0.25 },
    { parent: wheels[2], position: [0.16, -0.12, 0.36], normal: [0, 0, 1], radius: 0.24 },
    { parent: wheels[2], position: [-0.2, 0.14, 0.36], normal: [0, 0, 1], radius: 0.23 },
  ];

  function reset() {
    root.position.set(0, 0, 0);
    chassisPivot.position.set(0, 1.56, 0);
    chassisPivot.rotation.set(0, 0, 0);
    springGroup.scale.set(1, 1, 1);
    for (const w of wheels) {
      w.rotation.set(0, 0, 0);
    }
  }

  function update(dt, state, stateTime) {
    if (state === GAME_STATES.ENTERING || state === GAME_STATES.EXITING) {
      const spinSpeed = 7.2;
      for (const w of wheels) {
        w.rotation.z -= spinSpeed * dt;
      }
      const bounce = Math.sin(stateTime * 15) * 0.08;
      chassisPivot.position.y = 1.56 + bounce;
      chassisPivot.rotation.z = state === GAME_STATES.ENTERING ? 0.05 : -0.05;
      springGroup.scale.y = 1 + bounce * 0.35;
      root.position.y = 0;
      return;
    }

    if (state === GAME_STATES.CELEBRATING) {
      // Two big springy monster-truck jumps + happy chassis rock!
      const cycle = Math.sin(stateTime * 5.2);
      const jump = Math.max(0, cycle) * 0.65;
      root.position.y = jump;
      const springSquish = cycle < 0 ? cycle * 0.14 : 0.08;
      chassisPivot.position.y = 1.56 + springSquish;
      chassisPivot.rotation.z = Math.sin(stateTime * 7.8) * 0.11;
      springGroup.scale.y = 1 + springSquish * 0.9;
      for (const w of wheels) {
        w.rotation.z -= 4.5 * dt;
      }
      return;
    }

    // Gentle bouncy idle suspension
    root.position.y = 0;
    const idleBob = Math.sin(stateTime * 3.1) * 0.045;
    chassisPivot.position.y = 1.56 + idleBob;
    chassisPivot.rotation.z = Math.sin(stateTime * 1.9) * 0.018;
    springGroup.scale.y = 1 + idleBob * 0.45;
  }

  function setPrimaryColor(hex) {
    redMat.color.set(hex);
  }

  return {
    id: 'monsterTruck',
    defaultColor: DEFAULT_COLOR,
    root,
    anchors,
    bounds: { halfWidth: 2.8, halfHeight: 2.18, halfDepth: 1.65, centerY: 1.78 },
    setPrimaryColor,
    reset,
    update,
    dispose: () => disposeObjectTree(root),
  };
}
