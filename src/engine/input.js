import * as THREE from 'three';
import { CONFIG } from '../config.js';

export function createInputController(canvas, mountEl, { excludedElements = [] } = {}) {
  let mode = CONFIG.SCRUB.DEFAULT_INPUT_MODE; // 'hover' | 'drag'
  let activeTouchId = null;
  let lastPointerId = null;
  let pointerType = 'mouse';
  let isInside = false;
  let isDown = false;

  let currentPos = null; // { x, y } in canvas-relative CSS pixels
  let lastPos = null;
  let downPos = null;
  let downTime = 0;

  const segments = [];
  const tapListeners = new Set();
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function getCanvasCoords(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ev.clientX - rect.left,
      y: ev.clientY - rect.top,
    };
  }

  function isInsideExcludedControl(clientX, clientY) {
    for (const el of excludedElements) {
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      ) {
        return true;
      }
    }
    return false;
  }

  function updateCursorClass() {
    if (pointerType === 'mouse' && isInside) {
      mountEl.classList.add('sponge-cursor-active');
    } else {
      mountEl.classList.remove('sponge-cursor-active');
    }
  }

  function pushSegment(from, to, type) {
    segments.push({
      x1: from.x,
      y1: from.y,
      x2: to.x,
      y2: to.y,
      pointerType: type,
    });
  }

  function clearHistory() {
    lastPos = null;
    segments.length = 0;
  }

  function resetAll() {
    activeTouchId = null;
    lastPointerId = null;
    isDown = false;
    isInside = false;
    currentPos = null;
    lastPos = null;
    downPos = null;
    segments.length = 0;
    updateCursorClass();
  }

  function canScrubForEvent(ev) {
    if (ev.pointerType === 'touch') {
      return activeTouchId === ev.pointerId;
    }
    if (mode === 'drag') {
      return isDown || (ev.buttons & 1) === 1;
    }
    return true;
  }

  function onPointerDown(ev) {
    if (ev.button !== 0 && ev.pointerType === 'mouse') return;

    // Never allow other pointer types to interfere while a touch stroke is active
    if (activeTouchId !== null && ev.pointerId !== activeTouchId) {
      return;
    }

    if (isInsideExcludedControl(ev.clientX, ev.clientY)) {
      lastPos = null;
      return;
    }

    const nextType = ev.pointerType || 'mouse';
    if (nextType === 'touch') {
      activeTouchId = ev.pointerId;
      try {
        canvas.setPointerCapture(ev.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }
    }

    if (lastPointerId !== null && lastPointerId !== ev.pointerId) {
      lastPos = null;
    }
    lastPointerId = ev.pointerId;
    pointerType = nextType;
    isInside = true;
    isDown = true;

    const pos = getCanvasCoords(ev);
    currentPos = pos;
    lastPos = pos;
    downPos = pos;
    downTime = performance.now();
    updateCursorClass();

    // Even a single tap scrubs the spot directly underneath the pointer/finger
    pushSegment(pos, pos, pointerType);
  }

  function onPointerMove(ev) {
    // Isolate active touch stream from stray mouse/pen/secondary-touch events
    if (activeTouchId !== null) {
      if (ev.pointerId !== activeTouchId) return;
    } else if (ev.pointerType === 'touch') {
      return;
    }

    // If a captured touch or mouse drag crosses into the picker dock or top controls,
    // pause scrubbing and break the stroke history so no line crosses the UI.
    if (isInsideExcludedControl(ev.clientX, ev.clientY)) {
      isInside = false;
      currentPos = null;
      lastPos = null;
      updateCursorClass();
      return;
    }

    const nextType = ev.pointerType || 'mouse';
    if (lastPointerId !== null && lastPointerId !== ev.pointerId) {
      lastPos = null;
    }
    lastPointerId = ev.pointerId;
    pointerType = nextType;
    isInside = true;
    updateCursorClass();

    const pos = getCanvasCoords(ev);
    currentPos = pos;

    if (!canScrubForEvent(ev)) {
      lastPos = pos;
      return;
    }

    const from = lastPos || pos;
    pushSegment(from, pos, pointerType);
    lastPos = pos;
  }

  function onPointerUp(ev) {
    if (activeTouchId !== null) {
      if (ev.pointerId !== activeTouchId) return;
    } else if (ev.pointerType === 'touch') {
      return;
    }

    const isTrackedTouch = ev.pointerType === 'touch' && activeTouchId === ev.pointerId;
    const pos = getCanvasCoords(ev);

    // Preserve the final swipe segment from last sampled position to release
    if (
      lastPos &&
      canScrubForEvent(ev) &&
      !isInsideExcludedControl(ev.clientX, ev.clientY)
    ) {
      const dx = pos.x - lastPos.x;
      const dy = pos.y - lastPos.y;
      if (dx * dx + dy * dy > 0.25) {
        pushSegment(lastPos, pos, ev.pointerType || 'mouse');
      }
    }

    if (
      downPos &&
      performance.now() - downTime < 320 &&
      !isInsideExcludedControl(ev.clientX, ev.clientY)
    ) {
      const dx = pos.x - downPos.x;
      const dy = pos.y - downPos.y;
      if (dx * dx + dy * dy < 18 * 18) {
        for (const cb of tapListeners) {
          cb(pos, ev.pointerType || 'mouse');
        }
      }
    }

    isDown = false;
    downPos = null;

    if (isTrackedTouch) {
      try {
        if (canvas.hasPointerCapture(ev.pointerId)) {
          canvas.releasePointerCapture(ev.pointerId);
        }
      } catch {
        // ignore
      }
      activeTouchId = null;
      lastPointerId = null;
      isInside = false;
      currentPos = null;
      lastPos = null;
      updateCursorClass();
    } else {
      lastPos = pos;
    }
  }

  function onPointerCancel(ev) {
    if (activeTouchId !== null && ev.pointerId !== activeTouchId) return;
    activeTouchId = null;
    lastPointerId = null;
    isDown = false;
    isInside = false;
    currentPos = null;
    lastPos = null;
    downPos = null;
    segments.length = 0;
    updateCursorClass();
  }

  function onPointerLeave(ev) {
    if (ev.pointerType === 'touch' || activeTouchId !== null) return;
    isInside = false;
    isDown = false;
    currentPos = null;
    lastPos = null;
    lastPointerId = null;
    updateCursorClass();
  }

  function onWindowBlur() {
    resetAll();
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerCancel);
  canvas.addEventListener('lostpointercapture', onPointerCancel);
  canvas.addEventListener('pointerleave', onPointerLeave);
  window.addEventListener('blur', onWindowBlur);

  function consumeSegments() {
    if (segments.length === 0) return [];
    const copy = segments.slice();
    segments.length = 0;
    return copy;
  }

  function getPointerState() {
    return {
      visible: isInside && currentPos !== null,
      x: currentPos ? currentPos.x : 0,
      y: currentPos ? currentPos.y : 0,
      pointerType,
      isDown,
    };
  }

  function setMode(nextMode) {
    mode = nextMode === 'drag' ? 'drag' : 'hover';
    clearHistory();
  }

  function getMode() {
    return mode;
  }

  function onTap(cb) {
    tapListeners.add(cb);
    return () => tapListeners.delete(cb);
  }

  /**
   * Optional raycast helper (available for Phase C tap-to-honk on subject geometry).
   */
  function raycastAt(cssX, cssY, camera, objects) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return [];
    ndc.x = (cssX / rect.width) * 2 - 1;
    ndc.y = -(cssY / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    return raycaster.intersectObjects(objects, true);
  }

  function dispose() {
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerCancel);
    canvas.removeEventListener('lostpointercapture', onPointerCancel);
    canvas.removeEventListener('pointerleave', onPointerLeave);
    window.removeEventListener('blur', onWindowBlur);
    mountEl.classList.remove('sponge-cursor-active');
    tapListeners.clear();
  }

  return {
    consumeSegments,
    getPointerState,
    clearHistory,
    resetAll,
    setMode,
    getMode,
    onTap,
    raycastAt,
    dispose,
  };
}
