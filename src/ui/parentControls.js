import { CONFIG } from '../config.js';

const ICON_SOUND_ON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" fill-opacity="0.2"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
const ICON_SOUND_OFF = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`;
const ICON_SOUND_LOCKED = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" fill-opacity="0.2"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>`;

const ICON_FS_ENTER = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`;
const ICON_FS_EXIT = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`;

const RING_CIRCUMFERENCE = 2 * Math.PI * 20;

export function createParentControls({ soundBtn, fullscreenBtn, toastEl, audio }) {
  const ringFill = fullscreenBtn.querySelector('.hold-ring-fill');
  const fsIcon = fullscreenBtn.querySelector('.hold-icon');

  let toastTimer = null;
  let holdRaf = null;
  let holdStartMs = 0;
  let holdPointerId = null;
  let holdStartX = 0;
  let holdStartY = 0;
  let holdCompleted = false;

  function showToast(message, durationMs = 2000) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, durationMs);
  }

  function isFullscreenSupported() {
    const docEl = document.documentElement;
    return Boolean(
      (document.fullscreenEnabled || document.webkitFullscreenEnabled) &&
        (docEl.requestFullscreen || docEl.webkitRequestFullscreen)
    );
  }

  function isInFullscreen() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function updateFullscreenIcon() {
    if (!fsIcon) return;
    const inFs = isInFullscreen();
    fsIcon.innerHTML = inFs ? ICON_FS_EXIT : ICON_FS_ENTER;
    fullscreenBtn.title = inFs
      ? 'Hold 2 seconds to exit fullscreen'
      : 'Hold 2 seconds for fullscreen';
  }

  function toggleFullscreen() {
    if (!isFullscreenSupported()) {
      showToast('Fullscreen is not supported on this browser');
      return;
    }

    try {
      if (isInFullscreen()) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        const p = exit.call(document);
        if (p && typeof p.catch === 'function') {
          p.catch(() => showToast('Could not exit fullscreen'));
        }
      } else {
        const req =
          document.documentElement.requestFullscreen ||
          document.documentElement.webkitRequestFullscreen;
        const p = req.call(document.documentElement);
        if (p && typeof p.catch === 'function') {
          p.catch(() => showToast('Fullscreen blocked by browser'));
        }
      }
    } catch {
      showToast('Fullscreen unavailable');
    }
  }

  function setRingProgress(progress) {
    if (!ringFill) return;
    const clamped = Math.max(0, Math.min(1, progress));
    ringFill.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;
    ringFill.style.strokeDashoffset = `${RING_CIRCUMFERENCE * (1 - clamped)}`;
  }

  function cancelHold() {
    if (holdRaf !== null) {
      window.cancelAnimationFrame(holdRaf);
      holdRaf = null;
    }
    holdPointerId = null;
    holdCompleted = false;
    fullscreenBtn.classList.remove('is-ready');
    setRingProgress(0);
  }

  function stepHold(nowMs) {
    if (holdPointerId === null) return;
    const progress = (nowMs - holdStartMs) / CONFIG.PARENT.FULLSCREEN_HOLD_MS;
    setRingProgress(progress);

    if (progress >= 1) {
      holdCompleted = true;
      fullscreenBtn.classList.add('is-ready');
      showToast('Release for fullscreen', 1200);
      holdRaf = null;
      return;
    }
    holdRaf = window.requestAnimationFrame(stepHold);
  }

  // Sound toggle pill
  const unsubAudio = audio.onStateChange((state) => {
    soundBtn.classList.toggle('is-locked', state === 'locked');
    soundBtn.classList.toggle('is-muted', state === 'muted');
    if (state === 'muted') {
      soundBtn.innerHTML = ICON_SOUND_OFF;
      soundBtn.title = 'Sound muted (tap to unmute)';
    } else if (state === 'locked') {
      soundBtn.innerHTML = ICON_SOUND_LOCKED;
      soundBtn.title = 'Tap to enable sound';
    } else {
      soundBtn.innerHTML = ICON_SOUND_ON;
      soundBtn.title = 'Sound on (tap to mute)';
    }
  });

  const onSoundPointerDown = (ev) => ev.stopPropagation();
  const onSoundClick = (ev) => {
    ev.stopPropagation();
    const nextState = audio.toggleMute();
    if (nextState === 'muted') {
      showToast('Sound off', 1200);
    } else if (nextState === 'active') {
      audio.playPickerTap();
      showToast('Sound on', 1200);
    }
  };
  soundBtn.addEventListener('pointerdown', onSoundPointerDown);
  soundBtn.addEventListener('click', onSoundClick);

  // Parent-only 2-second hold-to-fullscreen (activates directly on pointerup for Safari/Chrome activation!)
  if (!isFullscreenSupported()) {
    fullscreenBtn.classList.add('is-hidden');
  }

  const onFsPointerDown = (ev) => {
    ev.stopPropagation();
    if (ev.button !== 0 && ev.pointerType === 'mouse') return;
    holdPointerId = ev.pointerId;
    holdStartMs = performance.now();
    holdStartX = ev.clientX;
    holdStartY = ev.clientY;
    holdCompleted = false;
    try {
      fullscreenBtn.setPointerCapture(ev.pointerId);
    } catch {
      // ignore
    }
    holdRaf = window.requestAnimationFrame(stepHold);
  };

  const onFsPointerMove = (ev) => {
    if (holdPointerId !== ev.pointerId) return;
    const dx = ev.clientX - holdStartX;
    const dy = ev.clientY - holdStartY;
    if (dx * dx + dy * dy > 48 * 48) {
      cancelHold();
    }
  };

  const onFsPointerUp = (ev) => {
    ev.stopPropagation();
    if (holdPointerId !== ev.pointerId) return;
    const ready = holdCompleted || performance.now() - holdStartMs >= CONFIG.PARENT.FULLSCREEN_HOLD_MS;
    try {
      if (fullscreenBtn.hasPointerCapture(ev.pointerId)) {
        fullscreenBtn.releasePointerCapture(ev.pointerId);
      }
    } catch {
      // ignore
    }
    cancelHold();

    if (ready) {
      // Invoked directly inside pointerup for valid transient user activation
      toggleFullscreen();
    } else {
      showToast('Hold 2 seconds for fullscreen', 1400);
    }
  };

  const onFsPointerCancel = (ev) => {
    if (holdPointerId !== ev.pointerId) return;
    cancelHold();
  };

  fullscreenBtn.addEventListener('pointerdown', onFsPointerDown);
  fullscreenBtn.addEventListener('pointermove', onFsPointerMove);
  fullscreenBtn.addEventListener('pointerup', onFsPointerUp);
  fullscreenBtn.addEventListener('pointercancel', onFsPointerCancel);
  fullscreenBtn.addEventListener('lostpointercapture', onFsPointerCancel);

  document.addEventListener('fullscreenchange', updateFullscreenIcon);
  document.addEventListener('webkitfullscreenchange', updateFullscreenIcon);
  updateFullscreenIcon();
  setRingProgress(0);

  function dispose() {
    unsubAudio();
    cancelHold();
    if (toastTimer) window.clearTimeout(toastTimer);
    soundBtn.removeEventListener('pointerdown', onSoundPointerDown);
    soundBtn.removeEventListener('click', onSoundClick);
    fullscreenBtn.removeEventListener('pointerdown', onFsPointerDown);
    fullscreenBtn.removeEventListener('pointermove', onFsPointerMove);
    fullscreenBtn.removeEventListener('pointerup', onFsPointerUp);
    fullscreenBtn.removeEventListener('pointercancel', onFsPointerCancel);
    fullscreenBtn.removeEventListener('lostpointercapture', onFsPointerCancel);
    document.removeEventListener('fullscreenchange', updateFullscreenIcon);
    document.removeEventListener('webkitfullscreenchange', updateFullscreenIcon);
  }

  return {
    dispose,
  };
}
