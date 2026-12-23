import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CONFIG } from '../config.js';

function createSoftShadowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(30, 52, 74, 0.36)');
  grad.addColorStop(0.55, 'rgba(30, 52, 74, 0.16)');
  grad.addColorStop(1, 'rgba(30, 52, 74, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createSkyBackdrop() {
  // Large vertical gradient sky sphere so there are zero seams at any aspect ratio
  const geo = new THREE.SphereGeometry(65, 24, 16);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const topColor = new THREE.Color('#69c8ff');
  const midColor = new THREE.Color('#bdeaff');
  const horizonColor = new THREE.Color('#fff9e8');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp((y + 12) / 52, 0, 1);
    if (t < 0.35) {
      tmp.lerpColors(horizonColor, midColor, t / 0.35);
    } else {
      tmp.lerpColors(midColor, topColor, (t - 0.35) / 0.65);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    depthWrite: false,
  });
  return new THREE.Mesh(geo, mat);
}

function createCloud(scale = 1) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0,
  });
  const puffs = [
    [0, 0, 0, 0.95],
    [-0.85, -0.1, 0.05, 0.72],
    [0.9, -0.12, -0.04, 0.76],
    [0.25, 0.42, 0.08, 0.68],
    [-0.35, 0.34, -0.08, 0.6],
  ];
  const sphereGeo = new THREE.SphereGeometry(1, 14, 12);
  for (const [x, y, z, r] of puffs) {
    const mesh = new THREE.Mesh(sphereGeo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(r * 1.15, r * 0.85, r * 0.8);
    group.add(mesh);
  }
  group.scale.setScalar(scale);
  return { group, geo: sphereGeo, mat };
}

function createCarWashBackdrop() {
  const group = new THREE.Group();
  const disposables = [];

  // Bright grassy meadow
  const meadowGeo = new THREE.PlaneGeometry(110, 80);
  const meadowMat = new THREE.MeshStandardMaterial({
    color: 0x9ce27e,
    roughness: 0.92,
    metalness: 0,
  });
  const meadow = new THREE.Mesh(meadowGeo, meadowMat);
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = -0.03;
  meadow.receiveShadow = true;
  group.add(meadow);
  disposables.push(meadowGeo, meadowMat);

  // Clean sunlit wash pad / driveway strip (bright neutral so brown mud pops!)
  const padGeo = new THREE.BoxGeometry(48, 0.06, 5.8);
  const padMat = new THREE.MeshStandardMaterial({
    color: 0xf4f1e8,
    roughness: 0.75,
    metalness: 0,
  });
  const pad = new THREE.Mesh(padGeo, padMat);
  pad.position.set(0, -0.03, 0.2);
  pad.receiveShadow = true;
  group.add(pad);
  disposables.push(padGeo, padMat);

  // Soft pastel blue curb lines along the wash lane
  const curbGeo = new THREE.BoxGeometry(48, 0.08, 0.24);
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0x8bd8ff,
    roughness: 0.55,
    metalness: 0,
  });
  const backCurb = new THREE.Mesh(curbGeo, curbMat);
  backCurb.position.set(0, 0.01, -2.65);
  const frontCurb = new THREE.Mesh(curbGeo, curbMat);
  frontCurb.position.set(0, 0.01, 3.05);
  group.add(backCurb, frontCurb);
  disposables.push(curbGeo, curbMat);

  // Gentle rolling pastel-green background hills
  const hillGeo = new THREE.SphereGeometry(1, 20, 14);
  const hillMat1 = new THREE.MeshStandardMaterial({ color: 0x86d672, roughness: 0.95 });
  const hillMat2 = new THREE.MeshStandardMaterial({ color: 0xa6e588, roughness: 0.95 });
  const hills = [
    [-11, -1.6, -15, 11, 3.8, 5, hillMat1],
    [4, -1.9, -17, 13, 4.4, 5.5, hillMat2],
    [16, -1.5, -14, 10, 3.5, 4.5, hillMat1],
  ];
  for (const [x, y, z, sx, sy, sz, mat] of hills) {
    const hill = new THREE.Mesh(hillGeo, mat);
    hill.position.set(x, y, z);
    hill.scale.set(sx, sy, sz);
    group.add(hill);
  }
  disposables.push(hillGeo, hillMat1, hillMat2);

  // Subtle pastel car-wash arch in the soft background (quiet enough not to compete with toy)
  const archGroup = new THREE.Group();
  archGroup.position.set(0, 0, -5.8);
  const postGeo = new THREE.CylinderGeometry(0.28, 0.32, 4.6, 16);
  const archMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.45,
    metalness: 0.05,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0x74d1ff,
    roughness: 0.4,
    metalness: 0.05,
  });
  const leftPost = new THREE.Mesh(postGeo, archMat);
  leftPost.position.set(-4.6, 2.3, 0);
  const rightPost = new THREE.Mesh(postGeo, archMat);
  rightPost.position.set(4.6, 2.3, 0);

  const beamGeo = new THREE.CapsuleGeometry(0.32, 9.2, 8, 16);
  const beam = new THREE.Mesh(beamGeo, stripeMat);
  beam.rotation.z = Math.PI / 2;
  beam.position.set(0, 4.65, 0);

  const bannerGeo = new THREE.BoxGeometry(5.2, 0.72, 0.25);
  const bannerMat = new THREE.MeshStandardMaterial({ color: 0xffe478, roughness: 0.42 });
  const banner = new THREE.Mesh(bannerGeo, bannerMat);
  banner.position.set(0, 4.95, 0.22);

  archGroup.add(leftPost, rightPost, beam, banner);
  group.add(archGroup);
  disposables.push(postGeo, archMat, stripeMat, beamGeo, bannerGeo, bannerMat);

  // Soft smiling sun orb high in the background
  const sunGeo = new THREE.SphereGeometry(1.4, 20, 16);
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff2a6 });
  const sun = new THREE.Mesh(sunGeo, sunMat);
  sun.position.set(9.5, 7.8, -22);
  group.add(sun);
  disposables.push(sunGeo, sunMat);

  // Drifting clouds
  const clouds = [];
  const cloudSpecs = [
    { x: -11, y: 6.4, z: -18, s: 1.25, speed: 0.22 },
    { x: -1.5, y: 7.4, z: -21, s: 1.5, speed: 0.16 },
    { x: 9.2, y: 6.1, z: -19, s: 1.15, speed: 0.2 },
    { x: -6.5, y: 5.5, z: -15, s: 0.9, speed: 0.26 },
  ];
  for (const spec of cloudSpecs) {
    const c = createCloud(spec.s);
    c.group.position.set(spec.x, spec.y, spec.z);
    group.add(c.group);
    clouds.push({ group: c.group, speed: spec.speed, baseY: spec.y, phase: Math.random() * Math.PI * 2 });
    disposables.push(c.geo, c.mat);
  }

  return { group, clouds, disposables };
}

export function createSceneContext(mountEl) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    return { error: err };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, CONFIG.RENDER.MAX_PIXEL_RATIO));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.autoClear = false;

  mountEl.innerHTML = '';
  mountEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  // Procedural glossy toy reflections via RoomEnvironment
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const pmremTarget = pmrem.fromScene(roomEnv, 0.04);
  const envTex = pmremTarget.texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.62;
  roomEnv.dispose();
  pmrem.dispose();

  const sky = createSkyBackdrop();
  scene.add(sky);

  // Bright, friendly 3-point sunlit lighting
  const hemiLight = new THREE.HemisphereLight(0xdbf3ff, 0x9bd684, 1.05);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff8ea, 1.45);
  sunLight.position.set(6.5, 10.5, 8.5);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 26;
  sunLight.shadow.camera.left = -6.5;
  sunLight.shadow.camera.right = 6.5;
  sunLight.shadow.camera.top = 6.5;
  sunLight.shadow.camera.bottom = -4.5;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0xfff1d6, 0.45);
  rimLight.position.set(-7.5, 5.5, -5.5);
  scene.add(rimLight);

  const backdrop = createCarWashBackdrop();
  scene.add(backdrop.group);

  // Subject stage isolates entrance/exit movement from each subject's internal animation
  const subjectStage = new THREE.Group();
  scene.add(subjectStage);

  // Soft contact shadow directly beneath the active subject
  const contactShadowTex = createSoftShadowTexture();
  const contactShadowGeo = new THREE.PlaneGeometry(5.6, 2.9);
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  subjectStage.add(contactShadow);

  const camera = new THREE.PerspectiveCamera(CONFIG.RENDER.CAMERA_FOV, 1, 0.1, 120);
  // Slight 3/4 side-view direction so every toy shows chunky 3D depth + side profile
  const cameraDir = new THREE.Vector3(0.22, 0.21, 0.95).normalize();

  // Foreground overlay scene for the 3D soapy sponge (orthographic in CSS pixels)
  const foregroundScene = new THREE.Scene();
  foregroundScene.environment = envTex;
  foregroundScene.environmentIntensity = 0.55;
  const fgHemi = new THREE.HemisphereLight(0xffffff, 0xcbe9ff, 1.1);
  const fgKey = new THREE.DirectionalLight(0xfff7e2, 1.3);
  fgKey.position.set(160, 220, 320);
  foregroundScene.add(fgHemi, fgKey);

  const foregroundCamera = new THREE.OrthographicCamera(0, 1, 1, 0, -400, 400);
  foregroundCamera.position.set(0, 0, 200);

  let width = 1;
  let height = 1;
  let dockHeight = 104;
  let leftInset = 68;
  let rightInset = 68;
  let activeBounds = { halfWidth: 2.8, halfHeight: 1.85, halfDepth: 1.4, centerY: 1.55 };

  function updateCameraFraming() {
    const aspect = width / Math.max(1, height);
    camera.aspect = aspect;

    const playableHeight = Math.max(220, height - dockHeight - 28);
    const playableWidth = Math.max(220, width - leftInset - rightInset - 24);
    const playableHRatio = playableHeight / Math.max(1, height);
    const playableWRatio = playableWidth / Math.max(1, width);

    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const effectiveVFov = 2 * Math.atan(Math.tan(vFov / 2) * playableHRatio);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect * playableWRatio);

    const distH = activeBounds.halfHeight / Math.tan(effectiveVFov / 2);
    const distW = activeBounds.halfWidth / Math.tan(hFov / 2);
    const distance =
      Math.max(distH, distW) * CONFIG.RENDER.FRAME_MARGIN + activeBounds.halfDepth;

    // Shift lookAt target slightly down & horizontally balanced between left & right rails
    const dockShiftFraction = (dockHeight * 0.44) / Math.max(1, height);
    const horizBalance = ((leftInset - rightInset) * 0.35) / Math.max(1, width);
    const visibleWorldHeight = 2 * distance * Math.tan(vFov / 2);
    const visibleWorldWidth = visibleWorldHeight * aspect;
    const targetY = activeBounds.centerY - dockShiftFraction * visibleWorldHeight;
    const targetX = -horizBalance * visibleWorldWidth;

    camera.position.set(
      targetX + cameraDir.x * distance,
      targetY + cameraDir.y * distance,
      cameraDir.z * distance
    );
    camera.lookAt(targetX, targetY, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function resize(
    nextDockHeight = dockHeight,
    nextLeftInset = leftInset,
    nextRightInset = rightInset
  ) {
    dockHeight = nextDockHeight;
    leftInset = nextLeftInset;
    rightInset = nextRightInset;
    const rect = mountEl.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width || window.innerWidth));
    height = Math.max(1, Math.round(rect.height || window.innerHeight));

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, CONFIG.RENDER.MAX_PIXEL_RATIO));
    renderer.setSize(width, height, false);

    foregroundCamera.left = 0;
    foregroundCamera.right = width;
    foregroundCamera.top = height;
    foregroundCamera.bottom = 0;
    foregroundCamera.updateProjectionMatrix();

    updateCameraFraming();
    return { width, height, dockHeight };
  }

  function frameSubject(bounds) {
    if (bounds) {
      activeBounds = bounds;
    }
    updateCameraFraming();
  }

  function updateBackdrop(dt, elapsed) {
    for (const c of backdrop.clouds) {
      c.group.position.x += c.speed * dt;
      c.group.position.y = c.baseY + Math.sin(elapsed * 0.5 + c.phase) * 0.14;
      if (c.group.position.x > 16) {
        c.group.position.x = -16;
      }
    }
  }

  function render() {
    renderer.clear();
    renderer.render(scene, camera);
    renderer.clearDepth();
    renderer.render(foregroundScene, foregroundCamera);
  }

  /**
   * Renders a clean miniature PNG data URL of a 3D toy once for the bottom picker dock.
   */
  function renderSubjectThumbnail(subject, size = 192) {
    const thumbScene = new THREE.Scene();
    thumbScene.environment = envTex;
    thumbScene.environmentIntensity = 0.72;

    const hemi = new THREE.HemisphereLight(0xe4f6ff, 0xfff1dc, 1.25);
    const key = new THREE.DirectionalLight(0xfffaf0, 1.55);
    key.position.set(5, 8, 7);
    const fill = new THREE.DirectionalLight(0xd9f0ff, 0.55);
    fill.position.set(-6, 4, 4);
    thumbScene.add(hemi, key, fill);

    const prevParent = subject.root.parent;
    const prevVisible = subject.root.visible;
    const prevPos = subject.root.position.clone();
    const prevRot = subject.root.rotation.clone();

    // Hide any currently attached mud clumps so thumbnails always show the clean painted toy
    const hiddenMud = [];
    subject.root.traverse((obj) => {
      if (obj.userData && obj.userData.isMudClump && obj.visible) {
        obj.visible = false;
        hiddenMud.push(obj);
      }
    });

    subject.root.position.set(0, 0, 0);
    subject.root.rotation.set(0, 0, 0);
    subject.root.visible = true;
    thumbScene.add(subject.root);

    const b = subject.bounds;
    const thumbCam = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
    const dir = new THREE.Vector3(0.32, 0.24, 0.92).normalize();
    const halfMax = Math.max(b.halfWidth, b.halfHeight) * 1.12;
    const dist = halfMax / Math.tan(THREE.MathUtils.degToRad(34 / 2)) + b.halfDepth;
    thumbCam.position.set(dir.x * dist, b.centerY + dir.y * dist, dir.z * dist);
    thumbCam.lookAt(0, b.centerY, 0);
    thumbCam.updateMatrixWorld();

    const rt = new THREE.WebGLRenderTarget(size, size, {
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      samples: 4,
    });

    const prevClearAlpha = renderer.getClearAlpha();
    const prevClearColor = new THREE.Color();
    renderer.getClearColor(prevClearColor);

    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(thumbScene, thumbCam);

    const pixels = new Uint8Array(size * size * 4);
    renderer.readRenderTargetPixels(rt, 0, 0, size, size, pixels);

    renderer.setRenderTarget(null);
    renderer.setClearColor(prevClearColor, prevClearAlpha);
    rt.dispose();

    thumbScene.remove(subject.root);
    subject.root.position.copy(prevPos);
    subject.root.rotation.copy(prevRot);
    subject.root.visible = prevVisible;
    for (const clump of hiddenMud) {
      clump.visible = true;
    }
    if (prevParent) {
      prevParent.add(subject.root);
    }

    // Flip vertically from WebGL bottom-left to 2D canvas top-left and convert linear -> sRGB
    const outCanvas = document.createElement('canvas');
    outCanvas.width = size;
    outCanvas.height = size;
    const outCtx = outCanvas.getContext('2d');
    const imgData = outCtx.createImageData(size, size);
    const dst = imgData.data;

    const toSrgbByte = (linearByte) => {
      const c = (linearByte / 255) * 1.15;
      // Soft filmic shoulder + sRGB gamma so thumbnails match the bright glossy main scene
      const mapped = c / (1 + c * 0.25);
      const srgb =
        mapped <= 0.0031308
          ? mapped * 12.92
          : 1.055 * Math.pow(Math.min(1, mapped), 1 / 2.4) - 0.055;
      return Math.max(0, Math.min(255, Math.round(srgb * 255)));
    };

    for (let y = 0; y < size; y++) {
      const srcRow = (size - 1 - y) * size * 4;
      const dstRow = y * size * 4;
      for (let x = 0; x < size * 4; x += 4) {
        const si = srcRow + x;
        const di = dstRow + x;
        const a = pixels[si + 3];
        if (a === 0) {
          dst[di] = 0;
          dst[di + 1] = 0;
          dst[di + 2] = 0;
          dst[di + 3] = 0;
          continue;
        }
        // Unpremultiply coverage-weighted multisampled edge pixels before sRGB encoding
        const invAlpha = a < 255 ? 255 / a : 1;
        dst[di] = toSrgbByte(Math.min(255, pixels[si] * invAlpha));
        dst[di + 1] = toSrgbByte(Math.min(255, pixels[si + 1] * invAlpha));
        dst[di + 2] = toSrgbByte(Math.min(255, pixels[si + 2] * invAlpha));
        dst[di + 3] = a;
      }
    }
    outCtx.putImageData(imgData, 0, 0);
    return outCanvas.toDataURL('image/png');
  }

  function getDimensions() {
    return { width, height, dockHeight };
  }

  function dispose() {
    sky.geometry.dispose();
    sky.material.dispose();
    for (const d of backdrop.disposables) {
      d.dispose();
    }
    contactShadowGeo.dispose();
    contactShadowMat.dispose();
    contactShadowTex.dispose();
    if (sunLight.shadow.map) {
      sunLight.shadow.map.dispose();
    }
    pmremTarget.dispose();
    renderer.dispose();
  }

  return {
    renderer,
    scene,
    camera,
    foregroundScene,
    foregroundCamera,
    subjectStage,
    contactShadow,
    resize,
    frameSubject,
    updateBackdrop,
    render,
    renderSubjectThumbnail,
    getDimensions,
    dispose,
  };
}
