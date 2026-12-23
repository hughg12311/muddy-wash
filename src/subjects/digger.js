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

const DEFAULT_COLOR = '#ffc928';

export function createDigger() {
  const root = new THREE.Group();

  const yellowMat = makeGlossyMaterial(DEFAULT_COLOR, 0.26, 0.06);
  const orangeMat = makeGlossyMaterial(0xff8a24, 0.3, 0.05);
  const trackMat = makeMatteMaterial(0x323944, 0.78, 0.04);
  const darkMetalMat = makeMatteMaterial(0x4b5766, 0.52, 0.28);
  const chromeMat = makeGlossyMaterial(0xeaf2f7, 0.2, 0.45);
  const windowMat = makeWindowMaterial(0x88dcff);

  // Undercarriage caterpillar tracks (left & right)
  const rollers = [];
  const trackGroup = new THREE.Group();
  root.add(trackGroup);

  const trackZPositions = [0.76, -0.76];
  const rollerGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.46, 16);
  const treadLugGeo = new THREE.BoxGeometry(0.18, 0.08, 0.46);

  for (const tz of trackZPositions) {
    const belt = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 2.25, 10, 18), trackMat);
    belt.rotation.z = Math.PI / 2;
    belt.scale.set(1, 1, 0.56);
    belt.position.set(-0.35, 0.44, tz);
    trackGroup.add(belt);

    for (let i = 0; i < 4; i++) {
      const rx = -1.42 + i * 0.72;
      const roller = new THREE.Mesh(rollerGeo, yellowMat);
      roller.rotation.x = Math.PI / 2;
      roller.position.set(rx, 0.44, tz);
      trackGroup.add(roller);
      rollers.push(roller);
    }

    // Little track cleat ribs on top & bottom
    for (let i = 0; i < 6; i++) {
      const lx = -1.35 + i * 0.4;
      const topLug = new THREE.Mesh(treadLugGeo, darkMetalMat);
      topLug.position.set(lx, 0.87, tz);
      trackGroup.add(topLug);
    }
  }

  const baseBridge = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.3, 1.32, 3, 0.08), darkMetalMat);
  baseBridge.position.set(-0.35, 0.58, 0);
  trackGroup.add(baseBridge);

  // Swiveling golden-yellow excavator turret & cab
  const turretPivot = new THREE.Group();
  turretPivot.position.set(-0.35, 0.86, 0);
  root.add(turretPivot);

  const turretRing = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.74, 0.24, 18), darkMetalMat);
  turretRing.position.set(0, 0.06, 0);
  turretPivot.add(turretRing);

  // Rear engine deck + rounded orange counterweight
  const deck = new THREE.Mesh(new RoundedBoxGeometry(2.55, 0.68, 1.66, 4, 0.18), yellowMat);
  deck.position.set(-0.22, 0.52, 0);
  turretPivot.add(deck);

  const counterweight = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.72, 1.64, 4, 0.22), orangeMat);
  counterweight.position.set(-1.35, 0.56, 0);
  turretPivot.add(counterweight);

  // Chunky high-visibility yellow cab
  const cab = new THREE.Mesh(new RoundedBoxGeometry(1.44, 1.24, 1.48, 4, 0.18), yellowMat);
  cab.position.set(0.08, 1.38, 0.06);
  turretPivot.add(cab);

  const sideWin = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.74, 1.54, 3, 0.08), windowMat);
  sideWin.position.set(0.14, 1.46, 0.06);
  turretPivot.add(sideWin);

  const frontWin = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.78, 1.18, 3, 0.06), windowMat);
  frontWin.position.set(0.75, 1.46, 0.06);
  turretPivot.add(frontWin);

  // Little orange roof light
  const roofLight = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), orangeMat);
  roofLight.position.set(-0.18, 2.08, 0.06);
  turretPivot.add(roofLight);

  // Expressive eyes on front of the digger cab!
  const eyeFront = createCuteEye(1.06);
  eyeFront.position.set(0.92, 0.66, 0.62);
  eyeFront.rotation.y = Math.PI / 2 - 0.3;
  const eyeFar = createCuteEye(1.06);
  eyeFar.position.set(0.92, 0.66, -0.52);
  eyeFar.rotation.y = Math.PI / 2 + 0.3;
  turretPivot.add(eyeFront, eyeFar);

  // Articulated Excavator Arm: Boom -> Stick -> Scoop Bucket
  const boomPivot = new THREE.Group();
  boomPivot.position.set(0.78, 0.78, -0.04);
  turretPivot.add(boomPivot);

  const boomJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.44, 14), darkMetalMat);
  boomJoint.rotation.x = Math.PI / 2;
  boomPivot.add(boomJoint);

  const boomArm = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.34, 0.34, 3, 0.08), yellowMat);
  boomArm.position.set(0.84, 0.52, 0);
  boomArm.rotation.z = 0.56;
  boomPivot.add(boomArm);

  // Shiny silver hydraulic piston
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.12, 10), chromeMat);
  piston.position.set(0.55, 0.14, 0.18);
  piston.rotation.z = -0.78;
  boomPivot.add(piston);

  const stickPivot = new THREE.Group();
  stickPivot.position.set(1.52, 1.0, 0);
  boomPivot.add(stickPivot);

  const stickJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.4, 14), darkMetalMat);
  stickJoint.rotation.x = Math.PI / 2;
  stickPivot.add(stickJoint);

  const stickArm = new THREE.Mesh(new RoundedBoxGeometry(0.3, 1.38, 0.28, 3, 0.07), yellowMat);
  stickArm.position.set(0.32, -0.54, 0);
  stickArm.rotation.z = 0.42;
  stickPivot.add(stickArm);

  const bucketPivot = new THREE.Group();
  bucketPivot.position.set(0.6, -1.12, 0);
  stickPivot.add(bucketPivot);

  const bucketJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.42, 12), darkMetalMat);
  bucketJoint.rotation.x = Math.PI / 2;
  bucketPivot.add(bucketJoint);

  // Chunky curved scoop bucket
  const bucketBack = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.62, 0.82, 3, 0.12), darkMetalMat);
  bucketBack.position.set(0.12, -0.26, 0);
  bucketBack.rotation.z = -0.32;
  bucketPivot.add(bucketBack);

  const bucketLip = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.16, 0.84, 2, 0.05), orangeMat);
  bucketLip.position.set(-0.22, -0.46, 0);
  bucketLip.rotation.z = 0.15;
  bucketPivot.add(bucketLip);

  // 3 cute chunky digger teeth
  const toothGeo = new THREE.ConeGeometry(0.08, 0.24, 8);
  for (const tz of [-0.26, 0, 0.26]) {
    const tooth = new THREE.Mesh(toothGeo, chromeMat);
    tooth.rotation.z = Math.PI / 2 + 0.15;
    tooth.position.set(-0.56, -0.49, tz);
    bucketPivot.add(tooth);
  }

  enableShadows(root);

  // Hand-authored camera-facing mud anchors (44 blobs across tracks, cab, boom, stick & bucket)
  const anchors = [
    // Caterpillar track side (muddiest part of a digger!)
    { parent: trackGroup, position: [-1.45, 0.44, 1.02], normal: [0, 0, 1], radius: 0.26 },
    { parent: trackGroup, position: [-1.02, 0.56, 1.02], normal: [0, 0.1, 0.99], radius: 0.27 },
    { parent: trackGroup, position: [-0.95, 0.24, 1.02], normal: [0, -0.1, 0.99], radius: 0.26 },
    { parent: trackGroup, position: [-0.46, 0.56, 1.02], normal: [0, 0.1, 0.99], radius: 0.28 },
    { parent: trackGroup, position: [-0.4, 0.22, 1.02], normal: [0, -0.1, 0.99], radius: 0.26 },
    { parent: trackGroup, position: [0.12, 0.56, 1.02], normal: [0, 0.1, 0.99], radius: 0.27 },
    { parent: trackGroup, position: [0.18, 0.24, 1.02], normal: [0, -0.1, 0.99], radius: 0.26 },
    { parent: trackGroup, position: [0.7, 0.46, 1.02], normal: [0.15, 0, 0.98], radius: 0.26 },
    { parent: trackGroup, position: [-0.72, 0.86, 0.86], normal: [0, 0.85, 0.52], radius: 0.24 },
    { parent: trackGroup, position: [0.22, 0.86, 0.86], normal: [0, 0.85, 0.52], radius: 0.24 },

    // Turret deck & orange counterweight
    { parent: turretPivot, position: [-1.42, 0.64, 0.82], normal: [-0.25, 0.1, 0.96], radius: 0.28 },
    { parent: turretPivot, position: [-1.42, 0.34, 0.82], normal: [-0.25, -0.1, 0.96], radius: 0.26 },
    { parent: turretPivot, position: [-0.96, 0.64, 0.85], normal: [0, 0.1, 0.99], radius: 0.28 },
    { parent: turretPivot, position: [-0.92, 0.32, 0.85], normal: [0, -0.1, 0.99], radius: 0.27 },
    { parent: turretPivot, position: [-0.38, 0.62, 0.85], normal: [0, 0.1, 0.99], radius: 0.29 },
    { parent: turretPivot, position: [-0.36, 0.3, 0.85], normal: [0, -0.1, 0.99], radius: 0.27 },
    { parent: turretPivot, position: [0.22, 0.62, 0.85], normal: [0, 0.1, 0.99], radius: 0.28 },
    { parent: turretPivot, position: [0.25, 0.32, 0.85], normal: [0, -0.1, 0.99], radius: 0.26 },
    { parent: turretPivot, position: [0.74, 0.34, 0.82], normal: [0.2, -0.1, 0.97], radius: 0.25 },
    { parent: turretPivot, position: [-1.18, 0.94, 0.42], normal: [0, 0.92, 0.38], radius: 0.26 },

    // Yellow cab sides, window edge & roof
    { parent: turretPivot, position: [-0.46, 1.56, 0.82], normal: [0, 0.1, 0.99], radius: 0.27 },
    { parent: turretPivot, position: [-0.42, 1.12, 0.82], normal: [0, -0.1, 0.99], radius: 0.26 },
    { parent: turretPivot, position: [0.08, 1.62, 0.84], normal: [0, 0.1, 0.99], radius: 0.26 },
    { parent: turretPivot, position: [0.14, 1.12, 0.84], normal: [0, 0, 1], radius: 0.27 },
    { parent: turretPivot, position: [0.6, 1.58, 0.82], normal: [0.2, 0.1, 0.97], radius: 0.25 },
    { parent: turretPivot, position: [0.62, 1.12, 0.82], normal: [0.2, 0, 0.97], radius: 0.26 },
    { parent: turretPivot, position: [-0.28, 2.02, 0.46], normal: [0, 0.92, 0.38], radius: 0.26 },
    { parent: turretPivot, position: [0.34, 2.02, 0.44], normal: [0, 0.92, 0.38], radius: 0.26 },
    { parent: turretPivot, position: [0.04, 2.04, -0.2], normal: [0, 0.98, 0.2], radius: 0.25 },
    { parent: turretPivot, position: [0.82, 1.5, 0.26], normal: [0.9, 0.1, 0.42], radius: 0.23 },

    // Articulated boom arm
    { parent: boomPivot, position: [0.36, 0.24, 0.2], normal: [0, 0.2, 0.98], radius: 0.24 },
    { parent: boomPivot, position: [0.76, 0.5, 0.2], normal: [0, 0.2, 0.98], radius: 0.25 },
    { parent: boomPivot, position: [1.14, 0.74, 0.2], normal: [0, 0.2, 0.98], radius: 0.25 },
    { parent: boomPivot, position: [0.92, 0.78, 0.08], normal: [-0.2, 0.9, 0.38], radius: 0.22 },
    { parent: boomPivot, position: [1.46, 0.98, 0.22], normal: [0, 0.2, 0.98], radius: 0.24 },

    // Articulated stick arm
    { parent: stickPivot, position: [0.16, -0.26, 0.18], normal: [0.1, 0, 0.99], radius: 0.24 },
    { parent: stickPivot, position: [0.34, -0.62, 0.18], normal: [0.1, 0, 0.99], radius: 0.24 },
    { parent: stickPivot, position: [0.5, -0.96, 0.18], normal: [0.1, 0, 0.99], radius: 0.23 },

    // Muddy scoop bucket!
    { parent: bucketPivot, position: [0.22, -0.14, 0.44], normal: [0.1, 0.1, 0.99], radius: 0.27 },
    { parent: bucketPivot, position: [-0.14, -0.32, 0.44], normal: [-0.1, 0, 0.99], radius: 0.27 },
    { parent: bucketPivot, position: [0.26, -0.44, 0.43], normal: [0.15, -0.1, 0.98], radius: 0.26 },
    { parent: bucketPivot, position: [0.46, -0.22, 0.14], normal: [0.88, 0.1, 0.46], radius: 0.25 },
    { parent: bucketPivot, position: [-0.36, -0.44, 0.24], normal: [-0.5, 0.1, 0.86], radius: 0.24 },
    { parent: bucketPivot, position: [0.06, -0.44, -0.12], normal: [0, -0.6, 0.8], radius: 0.23 },
  ];

  function reset() {
    turretPivot.position.set(-0.35, 0.86, 0);
    turretPivot.rotation.set(0, 0, 0);
    boomPivot.rotation.set(0, 0, 0);
    stickPivot.rotation.set(0, 0, 0);
    bucketPivot.rotation.set(0, 0, 0);
    for (const r of rollers) {
      r.rotation.set(Math.PI / 2, 0, 0);
    }
  }

  function update(dt, state, stateTime) {
    if (state === GAME_STATES.ENTERING || state === GAME_STATES.EXITING) {
      for (const r of rollers) {
        r.rotation.y -= 8.5 * dt;
      }
      turretPivot.position.y = 0.86 + Math.abs(Math.sin(stateTime * 15)) * 0.04;
      boomPivot.rotation.z = 0.06 + Math.sin(stateTime * 10) * 0.04;
      stickPivot.rotation.z = 0.04;
      bucketPivot.rotation.z = 0.08;
      return;
    }

    if (state === GAME_STATES.CELEBRATING) {
      // Big joyful excavator scoop-and-wave + happy cab wobble!
      const scoop = Math.sin(stateTime * 4.4);
      boomPivot.rotation.z = 0.22 + scoop * 0.34;
      stickPivot.rotation.z = -0.18 + Math.sin(stateTime * 4.4 - 0.7) * 0.42;
      bucketPivot.rotation.z = 0.1 + Math.sin(stateTime * 8.8) * 0.58;
      turretPivot.rotation.y = Math.sin(stateTime * 3.8) * 0.16;
      turretPivot.rotation.z = Math.sin(stateTime * 7.6) * 0.04;
      turretPivot.position.y = 0.86 + Math.abs(Math.sin(stateTime * 7.6)) * 0.1;
      return;
    }

    // Gentle hydraulic idle breath
    turretPivot.position.y = 0.86 + Math.sin(stateTime * 2.5) * 0.015;
    turretPivot.rotation.y = Math.sin(stateTime * 1.4) * 0.03;
    turretPivot.rotation.z = 0;
    boomPivot.rotation.z = Math.sin(stateTime * 2.0) * 0.045;
    stickPivot.rotation.z = Math.sin(stateTime * 2.0 + 0.8) * 0.05;
    bucketPivot.rotation.z = Math.sin(stateTime * 2.8) * 0.08;
  }

  function setPrimaryColor(hex) {
    yellowMat.color.set(hex);
  }

  return {
    id: 'digger',
    defaultColor: DEFAULT_COLOR,
    root,
    anchors,
    bounds: { halfWidth: 3.15, halfHeight: 2.18, halfDepth: 1.45, centerY: 1.68 },
    setPrimaryColor,
    reset,
    update,
    dispose: () => disposeObjectTree(root),
  };
}
