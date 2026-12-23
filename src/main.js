import './style.css';
import { CONFIG } from './config.js';
import { createAudioSynth } from './audio/synth.js';
import { createSceneContext } from './engine/scene.js';
import { createInputController } from './engine/input.js';
import { createSponge } from './engine/sponge.js';
import { createParticleSystem } from './engine/particles.js';
import { createMudSystem } from './engine/mudSystem.js';
import { createGameLoop } from './engine/gameLoop.js';
import { createSubjectRegistry } from './subjects/index.js';
import { createPicker } from './ui/picker.js';
import { createColorPicker } from './ui/colorPicker.js';
import { createToolPicker } from './ui/toolPicker.js';
import { createParentControls } from './ui/parentControls.js';

function applyToddlerProofing() {
  const prevent = (ev) => ev.preventDefault();
  window.addEventListener('contextmenu', prevent);
  window.addEventListener('dragstart', prevent);
  window.addEventListener('selectstart', prevent);
  // Prevent iOS Safari pinch-zoom gestures while scrubbing
  window.addEventListener('gesturestart', prevent);
  window.addEventListener('gesturechange', prevent);
}

function showWebGLFallback() {
  const fallbackEl = document.getElementById('webgl-fallback');
  if (fallbackEl) {
    fallbackEl.hidden = false;
  }
}

function bootstrap() {
  applyToddlerProofing();

  const mountEl = document.getElementById('canvas-mount');
  const dockEl = document.getElementById('picker-dock');
  const topControlsEl = document.getElementById('top-controls');
  const toyColorDockEl = document.getElementById('toy-color-dock');
  const mudColorDockEl = document.getElementById('mud-color-dock');
  const washToolDockEl = document.getElementById('wash-tool-dock');
  const soundBtn = document.getElementById('sound-btn');
  const fullscreenBtn = document.getElementById('fullscreen-btn');
  const toastEl = document.getElementById('status-toast');

  const sceneCtx = createSceneContext(mountEl);
  if (sceneCtx.error) {
    console.error('WebGL initialization failed:', sceneCtx.error);
    showWebGLFallback();
    return;
  }

  const audio = createAudioSynth();

  // Unlock/resume AudioContext on any trusted user gesture (mouse, touch release, click, key)
  const handleUserActivation = (ev) => {
    if (ev.target instanceof Element && ev.target.closest('#sound-btn')) {
      return;
    }
    audio.unlock();
  };
  window.addEventListener('pointerdown', handleUserActivation, { capture: true, passive: true });
  window.addEventListener('pointerup', handleUserActivation, { capture: true, passive: true });
  window.addEventListener('click', handleUserActivation, { capture: true, passive: true });
  window.addEventListener('keydown', handleUserActivation, { capture: true, passive: true });

  const registry = createSubjectRegistry();
  const mudSystem = createMudSystem(sceneCtx.scene);
  const particles = createParticleSystem(sceneCtx.scene);
  const sponge = createSponge(sceneCtx.foregroundScene);
  const input = createInputController(sceneCtx.renderer.domElement, mountEl, {
    excludedElements: [dockEl, topControlsEl, toyColorDockEl, mudColorDockEl, washToolDockEl],
  });

  // Render crisp cached miniature 3D thumbnails of each clean subject once at startup
  const thumbnails = new Map();
  for (const subject of registry.getAll()) {
    try {
      thumbnails.set(subject.id, sceneCtx.renderSubjectThumbnail(subject, 192));
    } catch (err) {
      console.warn(`Thumbnail render fallback for ${subject.id}:`, err);
    }
  }

  let picker = null;
  let colorPicker = null;
  let toolPicker = null;

  const gameLoop = createGameLoop({
    sceneCtx,
    registry,
    mudSystem,
    particles,
    sponge,
    input,
    audio,
    onSubjectChange: (subjectId, currentColor) => {
      if (picker) picker.setActive(subjectId);
      if (colorPicker) colorPicker.setActiveToyColor(currentColor);
    },
    onFoamStateChange: (invited) => {
      if (toolPicker) toolPicker.setRainInvited(invited);
    },
  });

  // Tap directly on the dinosaur/truck to make it jump & roar/honk!
  const unsubTap = input.onTap((pos) => {
    audio.unlock();
    gameLoop.pokeSubject(pos);
  });

  // Press Spacebar on laptops for a joyful 3D Bubble Party!
  const handleKeyDown = (ev) => {
    if (ev.code === 'Space' && !ev.repeat) {
      ev.preventDefault();
      audio.unlock();
      gameLoop.triggerBubbleParty();
    }
  };
  window.addEventListener('keydown', handleKeyDown);

  picker = createPicker(dockEl, registry.getAll(), thumbnails, {
    onSelect: (subjectId) => {
      audio.unlock();
      audio.playPickerTap();
      gameLoop.selectSubject(subjectId);
    },
  });

  colorPicker = createColorPicker({
    toyDockEl: toyColorDockEl,
    mudDockEl: mudColorDockEl,
    onToyColorSelect: (hex) => {
      audio.unlock();
      audio.playPickerTap();
      const updatedSubject = gameLoop.setActiveSubjectColor(hex);
      colorPicker.setActiveToyColor(hex);
      if (updatedSubject) {
        try {
          const freshThumb = sceneCtx.renderSubjectThumbnail(updatedSubject, 192);
          picker.updateThumbnail(updatedSubject.id, freshThumb);
        } catch {
          // Keep existing thumbnail if offscreen render fails
        }
      }
    },
    onMudColorSelect: (hex) => {
      audio.unlock();
      audio.playPop(2);
      gameLoop.setMudColor(hex);
      colorPicker.setActiveMudColor(hex);
    },
  });
  colorPicker.setActiveMudColor(mudSystem.getMudColor());

  toolPicker = createToolPicker(washToolDockEl, {
    onToolSelect: (toolId) => {
      audio.unlock();
      audio.playPickerTap();
      gameLoop.setWashTool(toolId);
      toolPicker.setActiveTool(toolId);
    },
    onRainTrigger: () => {
      audio.unlock();
      gameLoop.triggerRaincloud();
    },
    onBubbleParty: () => {
      audio.unlock();
      gameLoop.triggerBubbleParty();
    },
  });
  toolPicker.setActiveTool(CONFIG.SCRUB.DEFAULT_WASH_TOOL);

  const parentControls = createParentControls({
    soundBtn,
    fullscreenBtn,
    toastEl,
    audio,
  });

  // Initial sizing & responsive resize / orientation handling
  const handleResize = () => {
    gameLoop.handleResize(
      picker.getDockHeight(),
      colorPicker.getLeftRailWidth(),
      toolPicker.getRightRailWidth()
    );
  };
  window.addEventListener('resize', handleResize);
  window.addEventListener('orientationchange', () => {
    window.setTimeout(handleResize, 120);
  });
  handleResize();

  // Pause simulation cleanly when tab goes to background (prevents delta jumps)
  document.addEventListener('visibilitychange', () => {
    gameLoop.setPaused(document.hidden);
  });

  // Start immediately with the friendly Brontosaurus stomping in!
  gameLoop.start('dinosaur');

  // Preserve bfcache: only tear down GPU/audio resources when the page is truly unloaded
  window.addEventListener('pagehide', (ev) => {
    if (ev.persisted) {
      gameLoop.setPaused(true);
      return;
    }
    unsubTap();
    window.removeEventListener('keydown', handleKeyDown);
    gameLoop.dispose();
    parentControls.dispose();
    toolPicker.dispose();
    colorPicker.dispose();
    picker.dispose();
    input.dispose();
    sponge.dispose();
    mudSystem.dispose();
    particles.dispose();
    registry.dispose();
    sceneCtx.dispose();
    audio.dispose();
  });

  window.addEventListener('pageshow', (ev) => {
    if (ev.persisted) {
      handleResize();
      gameLoop.setPaused(document.hidden);
    }
  });
}

bootstrap();
