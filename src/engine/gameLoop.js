import * as THREE from 'three';
import { CONFIG, GAME_STATES } from '../config.js';

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInCubic(t) {
  return t * t * t;
}

export function createGameLoop({
  sceneCtx,
  registry,
  mudSystem,
  particles,
  sponge,
  input,
  audio,
  onSubjectChange,
}) {
  let rafId = null;
  let lastFrameMs = 0;
  let elapsedTotal = 0;
  let paused = false;

  let currentSubject = null;
  let state = GAME_STATES.ENTERING;
  let stateTime = 0;
  let roundCounter = 0;
  let brushRadiusPx = 64;

  // Auto-finish staggered cascade state (driven by stateTime, zero setTimeout!)
  let cascadeTotal = 0;
  let cascadePopped = 0;
  let celebrationSparkleTimer = 0;

  const subjectColors = new Map();
  for (const s of registry.getAll()) {
    subjectColors.set(s.id, s.defaultColor || '#4ed18f');
  }

  const tmpCenter = new THREE.Vector3();

  function recomputeBrushSize() {
    const { width, height, dockHeight } = sceneCtx.getDimensions();
    const playableH = Math.max(220, height - dockHeight);
    const minDim = Math.min(width, playableH);
    brushRadiusPx = THREE.MathUtils.clamp(
      minDim * CONFIG.SCRUB.BRUSH_RATIO,
      CONFIG.SCRUB.BRUSH_MIN_PX,
      CONFIG.SCRUB.BRUSH_MAX_PX
    );
    sponge.setBrushSize(brushRadiusPx);
  }

  function enterState(nextState) {
    state = nextState;
    stateTime = 0;

    if (nextState === GAME_STATES.FINISHING) {
      cascadeTotal = Math.max(1, mudSystem.getRemainingCount());
      cascadePopped = 0;
    } else if (nextState === GAME_STATES.CELEBRATING) {
      celebrationSparkleTimer = 0;
      const b = currentSubject.bounds;
      tmpCenter.set(0, b.centerY, 0.35);
      particles.spawnCelebrationConfetti(tmpCenter, 72);
      particles.spawnSparkles(tmpCenter, b.halfWidth * 0.85, b.halfHeight * 0.72, 10);
      audio.playCelebration(currentSubject.id);
    }
  }

  /**
   * Synchronously switches to a subject from ANY state (toddler button-mash safe!).
   * Re-selecting the same toy while already DIRTY/ENTERING preserves scrubbing progress;
   * re-selecting during FINISHING/CELEBRATING/EXITING starts a fresh muddy round.
   */
  function selectSubject(subjectId, { forceFresh = false } = {}) {
    const nextSubject = registry.getById(subjectId);
    if (
      !forceFresh &&
      currentSubject &&
      currentSubject.id === nextSubject.id &&
      (state === GAME_STATES.ENTERING || state === GAME_STATES.DIRTY)
    ) {
      return;
    }

    roundCounter += 1;

    // 1. Stop scheduled sounds & transient particles from the interrupted round
    audio.cancelRoundSounds();
    particles.clear();
    input.clearHistory();

    // 2. Detach previous subject cleanly
    if (currentSubject && currentSubject.root.parent === sceneCtx.subjectStage) {
      sceneCtx.subjectStage.remove(currentSubject.root);
    }

    // 3. Reset & attach selected subject
    currentSubject = nextSubject;
    currentSubject.reset();
    sceneCtx.subjectStage.add(currentSubject.root);
    sceneCtx.subjectStage.position.set(CONFIG.RENDER.ENTER_OFFSET_X, 0, 0);

    // 4. Frame camera to the subject's full animated bounds & spawn fresh mud
    sceneCtx.frameSubject(currentSubject.bounds);
    mudSystem.spawnForSubject(currentSubject, roundCounter);

    // 5. Enter the scene with arrival sound
    enterState(GAME_STATES.ENTERING);
    audio.playArrival(currentSubject.id);

    if (onSubjectChange) {
      onSubjectChange(currentSubject.id, subjectColors.get(currentSubject.id));
    }
  }

  function setActiveSubjectColor(hex) {
    if (!currentSubject || !hex) return null;
    subjectColors.set(currentSubject.id, hex);
    if (typeof currentSubject.setPrimaryColor === 'function') {
      currentSubject.setPrimaryColor(hex);
    }
    tmpCenter.set(sceneCtx.subjectStage.position.x, currentSubject.bounds.centerY, 0.35);
    particles.spawnSparkles(
      tmpCenter,
      currentSubject.bounds.halfWidth * 0.72,
      currentSubject.bounds.halfHeight * 0.58,
      7
    );
    return currentSubject;
  }

  function setMudColor(hex) {
    if (!hex) return;
    mudSystem.setMudColor(hex);
    particles.setSplashColor(hex);
    if (currentSubject) {
      tmpCenter.set(sceneCtx.subjectStage.position.x, currentSubject.bounds.centerY, 0.45);
      particles.spawnBubbles(tmpCenter, 6);
    }
  }

  /**
   * Phase B / C clean extension point for future interactive actions.
   */
  function handleAction(action, payload) {
    if (!currentSubject) return;
    switch (action) {
      case 'honk': {
        audio.playSignature(currentSubject.id);
        tmpCenter.set(sceneCtx.subjectStage.position.x, currentSubject.bounds.centerY, 0.4);
        particles.spawnSparkles(tmpCenter, 1.5, 1.0, 5);
        break;
      }
      case 'bubbles': {
        tmpCenter.set(sceneCtx.subjectStage.position.x, currentSubject.bounds.centerY, 0.3);
        particles.spawnBubbleWave(tmpCenter, 20);
        audio.playPop(2);
        break;
      }
      case 'setInputMode': {
        input.setMode(payload);
        break;
      }
      case 'setWashMode': {
        mudSystem.setWashMode(payload);
        break;
      }
      default:
        break;
    }
  }

  function stepStateMachine(dt) {
    stateTime += dt;

    if (state === GAME_STATES.ENTERING) {
      const progress = Math.min(1, stateTime / CONFIG.TIMINGS.ENTERING_S);
      const eased = easeOutCubic(progress);
      sceneCtx.subjectStage.position.x = THREE.MathUtils.lerp(
        CONFIG.RENDER.ENTER_OFFSET_X,
        0,
        eased
      );
      if (progress >= 1) {
        sceneCtx.subjectStage.position.x = 0;
        enterState(GAME_STATES.DIRTY);
      }
    } else if (state === GAME_STATES.FINISHING) {
      const progress = Math.min(1, stateTime / CONFIG.TIMINGS.FINISHING_S);
      const targetPopped = Math.min(
        cascadeTotal,
        Math.ceil(progress * cascadeTotal)
      );
      while (cascadePopped < targetPopped) {
        const hit = mudSystem.popNextRemaining();
        if (!hit) break;
        particles.spawnBubbles(hit.worldPos, 3);
        particles.spawnSplash(hit.worldPos, 3, false);
        audio.playCascadePop(cascadePopped, cascadeTotal);
        cascadePopped += 1;
      }
      if (progress >= 1 || mudSystem.getRemainingCount() === 0) {
        // Flush any straggler cleanly
        while (mudSystem.getRemainingCount() > 0) {
          const hit = mudSystem.popNextRemaining();
          if (!hit) break;
          particles.spawnBubbles(hit.worldPos, 2);
        }
        enterState(GAME_STATES.CELEBRATING);
      }
    } else if (state === GAME_STATES.CELEBRATING) {
      celebrationSparkleTimer += dt;
      if (celebrationSparkleTimer >= 0.24) {
        celebrationSparkleTimer = 0;
        const b = currentSubject.bounds;
        tmpCenter.set(0, b.centerY, 0.35);
        particles.spawnSparkles(tmpCenter, b.halfWidth * 0.82, b.halfHeight * 0.68, 4);
      }
      if (stateTime >= CONFIG.TIMINGS.CELEBRATING_S) {
        enterState(GAME_STATES.EXITING);
      }
    } else if (state === GAME_STATES.EXITING) {
      const progress = Math.min(1, stateTime / CONFIG.TIMINGS.EXITING_S);
      const eased = easeInCubic(progress);
      sceneCtx.subjectStage.position.x = THREE.MathUtils.lerp(
        0,
        CONFIG.RENDER.EXIT_OFFSET_X,
        eased
      );
      if (progress >= 1) {
        const nextId = registry.getNextId(currentSubject.id);
        selectSubject(nextId, { forceFresh: true });
      }
    }
  }

  function tick(nowMs) {
    rafId = window.requestAnimationFrame(tick);
    if (paused || !currentSubject) return;

    const rawDt = lastFrameMs > 0 ? (nowMs - lastFrameMs) / 1000 : 1 / 60;
    lastFrameMs = nowMs;
    const dt = Math.min(Math.max(rawDt, 0.001), CONFIG.RENDER.MAX_DT);
    elapsedTotal += dt;

    // 1. Advance state machine & subject animations
    stepStateMachine(dt);
    currentSubject.update(dt, state, stateTime);
    sceneCtx.updateBackdrop(dt, elapsedTotal);

    // Keep contact shadow subtle & grounded under jumping/bouncing toys
    const liftY = Math.max(0, currentSubject.root.position.y);
    const shadowScale = Math.max(0.68, 1 - liftY * 0.28);
    sceneCtx.contactShadow.scale.set(shadowScale, shadowScale, 1);
    sceneCtx.contactShadow.material.opacity = Math.max(0.32, 0.72 - liftY * 0.32);

    // 2. Update world matrices before projecting active mud blobs
    sceneCtx.scene.updateMatrixWorld(true);

    // 3. Process queued pointer segments (allow early scrubbing once toy is mostly in view!)
    const segments = input.consumeSegments();
    const canScrubNow =
      state === GAME_STATES.DIRTY ||
      (state === GAME_STATES.ENTERING &&
        stateTime / CONFIG.TIMINGS.ENTERING_S >= CONFIG.SCRUB.EARLY_SCRUB_ENTER_PROGRESS);

    if (canScrubNow && segments.length > 0) {
      const { width, height } = sceneCtx.getDimensions();
      const hits = mudSystem.processScrub(
        segments,
        sceneCtx.camera,
        width,
        height,
        brushRadiusPx
      );

      if (hits.length > 0) {
        sponge.triggerScrubPulse();
        audio.playPop(hits.length);
        for (const hit of hits) {
          particles.spawnBubbles(hit.worldPos, hits.length > 3 ? 2 : 4);
          particles.spawnSplash(hit.worldPos, hits.length > 3 ? 2 : 4, false);
        }

        if (mudSystem.shouldAutoFinish()) {
          enterState(GAME_STATES.FINISHING);
        }
      }
    }

    // 4. Update flying mud chunks, particles & 3D foreground sponge
    mudSystem.update(dt);
    particles.update(dt);
    const { height: vpHeight } = sceneCtx.getDimensions();
    sponge.update(dt, input.getPointerState(), vpHeight);

    // 5. Render main 3D scene + foreground 3D sponge
    sceneCtx.render();
  }

  function handleResize(dockHeight, leftInset) {
    sceneCtx.resize(dockHeight, leftInset);
    input.clearHistory();
    recomputeBrushSize();
    if (currentSubject) {
      sceneCtx.frameSubject(currentSubject.bounds);
    }
  }

  function setPaused(nextPaused) {
    paused = Boolean(nextPaused);
    if (paused) {
      input.clearHistory();
    } else {
      lastFrameMs = performance.now();
    }
  }

  function start(initialSubjectId = 'dinosaur') {
    recomputeBrushSize();
    selectSubject(initialSubjectId, { forceFresh: true });
    lastFrameMs = performance.now();
    rafId = window.requestAnimationFrame(tick);
  }

  function dispose() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  return {
    start,
    selectSubject,
    setActiveSubjectColor,
    setMudColor,
    handleResize,
    handleAction,
    setPaused,
    getState: () => state,
    getCurrentSubjectId: () => (currentSubject ? currentSubject.id : null),
    dispose,
  };
}
