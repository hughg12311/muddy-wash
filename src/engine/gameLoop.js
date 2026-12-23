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
  onFoamStateChange,
}) {
  let rafId = null;
  let lastFrameMs = 0;
  let elapsedTotal = 0;
  let paused = false;

  let currentSubject = null;
  let state = GAME_STATES.ENTERING;
  let stateTime = 0;
  let roundCounter = 0;
  let brushRadiusPx = 46;
  let activeTool = CONFIG.SCRUB.DEFAULT_WASH_TOOL;

  // Auto-finish staggered cascade & interactive effect timers (zero setTimeout!)
  let cascadeTotal = 0;
  let cascadePopped = 0;
  let celebrationSparkleTimer = 0;
  let rainSweepAccum = 0;
  let pokeBounceTimer = 0;
  let lastFoamInvited = false;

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

  function syncFoamInvite() {
    const invited = state === GAME_STATES.DIRTY && mudSystem.getFoamyCount() >= 6;
    if (invited !== lastFoamInvited) {
      lastFoamInvited = invited;
      if (onFoamStateChange) onFoamStateChange(invited);
    }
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
    syncFoamInvite();
  }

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
    pokeBounceTimer = 0;
    rainSweepAccum = 0;

    audio.cancelRoundSounds();
    particles.clear();
    input.clearHistory();

    if (currentSubject && currentSubject.root.parent === sceneCtx.subjectStage) {
      sceneCtx.subjectStage.remove(currentSubject.root);
    }

    currentSubject = nextSubject;
    currentSubject.reset();
    sceneCtx.subjectStage.add(currentSubject.root);
    sceneCtx.subjectStage.position.set(CONFIG.RENDER.ENTER_OFFSET_X, 0, 0);

    sceneCtx.frameSubject(currentSubject.bounds);
    mudSystem.spawnForSubject(currentSubject, roundCounter);

    enterState(GAME_STATES.ENTERING);
    audio.playArrival(currentSubject.id);

    if (onSubjectChange) {
      onSubjectChange(currentSubject.id, subjectColors.get(currentSubject.id));
    }
  }

  function setWashTool(tool) {
    activeTool = tool === 'hose' || tool === 'brush' ? tool : 'sponge';
    sponge.setTool(activeTool);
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

  function triggerRaincloud() {
    if (!currentSubject) return;
    rainSweepAccum = 0;
    particles.triggerRaincloud();
    audio.playRainShower();
  }

  function triggerBubbleParty() {
    if (!currentSubject) return;
    tmpCenter.set(sceneCtx.subjectStage.position.x, currentSubject.bounds.centerY, 0.3);
    particles.spawnBubbleWave(tmpCenter, 26);
    audio.playBubbleParty();
  }

  function pokeSubject(cssPos) {
    if (!currentSubject || state === GAME_STATES.EXITING) return;
    if (cssPos) {
      const hits = input.raycastAt(cssPos.x, cssPos.y, sceneCtx.camera, [currentSubject.root]);
      if (hits.length === 0) return;
    }
    pokeBounceTimer = CONFIG.TIMINGS.POKE_BOUNCE_S;
    audio.playSignature(currentSubject.id);
    tmpCenter.set(sceneCtx.subjectStage.position.x, currentSubject.bounds.centerY, 0.4);
    particles.spawnSparkles(tmpCenter, 1.5, 1.0, 6);
    particles.spawnBubbles(tmpCenter, 5);
  }

  function handleAction(action, payload) {
    if (!currentSubject) return;
    switch (action) {
      case 'honk':
        pokeSubject();
        break;
      case 'bubbles':
        triggerBubbleParty();
        break;
      case 'rain':
        triggerRaincloud();
        break;
      case 'setTool':
        setWashTool(payload);
        break;
      case 'setInputMode':
        input.setMode(payload);
        break;
      case 'setWashMode':
        mudSystem.setWashMode(payload);
        break;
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
      const targetPopped = Math.min(cascadeTotal, Math.ceil(progress * cascadeTotal));
      while (cascadePopped < targetPopped) {
        const hit = mudSystem.popNextRemaining();
        if (!hit) break;
        particles.spawnBubbles(hit.worldPos, 2);
        particles.spawnSplash(hit.worldPos, 2, hit.wasFoam);
        audio.playCascadePop(cascadePopped, cascadeTotal);
        cascadePopped += 1;
      }
      if (progress >= 1 || mudSystem.getRemainingCount() === 0) {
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

    // Playful tap-to-roar / honk hop on subjectStage
    let pokeLift = 0;
    if (pokeBounceTimer > 0) {
      pokeBounceTimer = Math.max(0, pokeBounceTimer - dt);
      const t = 1 - pokeBounceTimer / CONFIG.TIMINGS.POKE_BOUNCE_S;
      pokeLift = Math.sin(t * Math.PI) * 0.38;
      sceneCtx.subjectStage.position.y = pokeLift;
    } else {
      sceneCtx.subjectStage.position.y = 0;
    }

    // Keep contact shadow subtle & grounded under jumping/bouncing toys
    const liftY = Math.max(0, currentSubject.root.position.y + pokeLift);
    const shadowScale = Math.max(0.68, 1 - liftY * 0.28);
    sceneCtx.contactShadow.scale.set(shadowScale, shadowScale, 1);
    sceneCtx.contactShadow.material.opacity = Math.max(0.32, 0.72 - liftY * 0.32);

    // 2. Update world matrices before projecting active mud blobs
    sceneCtx.scene.updateMatrixWorld(true);

    // 3. Process queued pointer segments & sweeping raincloud rinse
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
        brushRadiusPx,
        activeTool
      );

      if (hits.length > 0) {
        sponge.triggerScrubPulse();

        let foamHits = 0;
        let rinseHits = 0;
        for (const hit of hits) {
          if (hit.action === 'foam') {
            foamHits += 1;
            particles.spawnBubbles(hit.worldPos, hits.length > 3 ? 2 : 3);
          } else if (hit.action === 'rinse') {
            rinseHits += 1;
            particles.spawnSplash(hit.worldPos, hits.length > 3 ? 2 : 4, true);
            particles.spawnBubbles(hit.worldPos, 1);
          } else {
            particles.spawnBubbles(hit.worldPos, activeTool === 'brush' ? 4 : 3);
            particles.spawnSplash(hit.worldPos, hits.length > 3 ? 1 : 3, false);
          }
        }

        if (activeTool === 'hose' || rinseHits > 0) {
          audio.playWaterSpray();
        } else if (activeTool === 'brush') {
          audio.playBrushWhirl();
        } else if (foamHits === hits.length) {
          audio.playFoamLather();
        } else {
          audio.playPop(hits.length);
        }

        syncFoamInvite();

        if (mudSystem.shouldAutoFinish()) {
          enterState(GAME_STATES.FINISHING);
        }
      }
    }

    // Sweeping 3D Raincloud washes foam & mud underneath it
    const rainState = particles.getRaincloudState();
    if (canScrubNow && rainState.active) {
      rainSweepAccum += dt;
      if (rainSweepAccum >= 0.055) {
        rainSweepAccum = 0;
        const rainHits = mudSystem.processRainBand(rainState.worldX, 0.85, 5);
        for (const hit of rainHits) {
          particles.spawnSplash(hit.worldPos, 3, true);
          particles.spawnBubbles(hit.worldPos, 1);
        }
        if (rainHits.length > 0) {
          syncFoamInvite();
          if (mudSystem.shouldAutoFinish()) {
            enterState(GAME_STATES.FINISHING);
          }
        }
      }
    }

    // 4. Update flying mud chunks, particles & 3D foreground wash tool
    mudSystem.update(dt);
    particles.update(dt);
    const { height: vpHeight } = sceneCtx.getDimensions();
    sponge.update(dt, input.getPointerState(), vpHeight);

    // 5. Render main 3D scene + foreground 3D tool
    sceneCtx.render();
  }

  function handleResize(dockHeight, leftInset, rightInset) {
    sceneCtx.resize(dockHeight, leftInset, rightInset);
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
    setWashTool,
    setActiveSubjectColor,
    setMudColor,
    triggerRaincloud,
    triggerBubbleParty,
    pokeSubject,
    handleResize,
    handleAction,
    setPaused,
    getState: () => state,
    getCurrentSubjectId: () => (currentSubject ? currentSubject.id : null),
    dispose,
  };
}
