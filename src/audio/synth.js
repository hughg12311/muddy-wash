import { CONFIG } from '../config.js';

function readStoredMute() {
  try {
    return window.localStorage.getItem(CONFIG.AUDIO.MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeStoredMute(muted) {
  try {
    window.localStorage.setItem(CONFIG.AUDIO.MUTE_STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function createAudioSynth() {
  let ctx = null;
  let masterGain = null;
  let compressor = null;
  let roundGain = null;
  let noiseBuffer = null;

  let muted = readStoredMute();
  let activePopVoices = 0;
  let lastPopTimeMs = 0;
  let lastSprayTimeMs = 0;
  let popCombo = 0;

  const listeners = new Set();

  function getState() {
    if (muted) return 'muted';
    if (!ctx || ctx.state !== 'running') return 'locked';
    return 'active';
  }

  function notify() {
    const state = getState();
    for (const cb of listeners) {
      cb(state);
    }
  }

  function ensureGraph() {
    if (ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      ctx = new AudioCtx();
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.14;

      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.72;

      roundGain = ctx.createGain();
      roundGain.gain.value = 1;

      roundGain.connect(masterGain);
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);

      // Pre-build a short white-noise buffer for soft water/stomp transients
      const length = Math.floor(ctx.sampleRate * 0.35);
      noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      ctx.onstatechange = () => notify();
      return true;
    } catch {
      ctx = null;
      masterGain = null;
      compressor = null;
      roundGain = null;
      noiseBuffer = null;
      return false;
    }
  }

  function isPlayable() {
    return Boolean(!muted && ctx && ctx.state === 'running' && roundGain);
  }

  function unlock() {
    if (!ensureGraph()) return false;
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      const promise = ctx.resume();
      if (promise && typeof promise.then === 'function') {
        promise.then(() => notify()).catch(() => notify());
      }
    } else {
      notify();
    }
    return ctx.state === 'running';
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    writeStoredMute(muted);
    if (masterGain && ctx) {
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, now, 0.015);
    }
    notify();
  }

  function toggleMute() {
    if (muted) {
      setMuted(false);
      unlock();
    } else if (!ctx || ctx.state !== 'running') {
      // If sound was merely browser-locked, tapping speaker unlocks it instead of muting
      unlock();
    } else {
      setMuted(true);
    }
    return getState();
  }

  function cancelRoundSounds() {
    if (!ctx || !masterGain || !roundGain) return;
    const oldBus = roundGain;
    const now = ctx.currentTime;
    try {
      oldBus.gain.cancelScheduledValues(now);
      oldBus.gain.setValueAtTime(oldBus.gain.value, now);
      oldBus.gain.linearRampToValueAtTime(0.0001, now + 0.03);
      window.setTimeout(() => {
        try {
          oldBus.disconnect();
        } catch {
          // already disconnected
        }
      }, 60);
    } catch {
      // ignore
    }

    roundGain = ctx.createGain();
    roundGain.gain.value = 1;
    roundGain.connect(masterGain);
  }

  function playTone({
    bus = roundGain,
    type = 'sine',
    freqStart,
    freqEnd = freqStart,
    startOffset = 0,
    duration = 0.12,
    peakGain = 0.18,
    attack = 0.008,
    trackVoice = false,
  }) {
    if (!isPlayable() || !bus) return;
    if (trackVoice && activePopVoices >= CONFIG.AUDIO.MAX_POP_VOICES) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freqStart), now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + Math.min(attack, duration * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(bus);

    if (trackVoice) {
      activePopVoices += 1;
      osc.onended = () => {
        activePopVoices = Math.max(0, activePopVoices - 1);
      };
    }

    osc.start(now);
    osc.stop(now + duration + 0.015);
  }

  function playFilteredNoise({
    bus = roundGain,
    filterType = 'bandpass',
    freq = 900,
    q = 1.5,
    startOffset = 0,
    duration = 0.08,
    peakGain = 0.08,
  }) {
    if (!isPlayable() || !bus || !noiseBuffer) return;
    const now = ctx.currentTime + startOffset;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);

    src.start(now);
    src.stop(now + duration + 0.02);
  }

  function playPop(hitCount = 1) {
    if (!isPlayable()) return;
    const nowMs = performance.now();
    if (nowMs - lastPopTimeMs < 38) {
      return;
    }
    if (nowMs - lastPopTimeMs < 360) {
      popCombo = Math.min(popCombo + 1, 10);
    } else {
      popCombo = 0;
    }
    lastPopTimeMs = nowMs;

    const pentatonic = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
    const semitones = pentatonic[popCombo % pentatonic.length];
    const baseFreq = 260 * Math.pow(2, semitones / 12);

    // Primary bubble pop
    playTone({
      type: 'sine',
      freqStart: baseFreq,
      freqEnd: baseFreq * 2.15,
      duration: 0.09,
      peakGain: 0.2,
      attack: 0.006,
      trackVoice: true,
    });

    // If a fast swipe cleared several blobs at once, layer a cheerful higher flourish
    if (hitCount >= 2) {
      playTone({
        type: 'triangle',
        freqStart: baseFreq * 1.5,
        freqEnd: baseFreq * 2.8,
        startOffset: 0.028,
        duration: 0.095,
        peakGain: 0.13,
        attack: 0.006,
        trackVoice: true,
      });
    }

    // Occasional soft clean-squeak harmonic
    if (popCombo > 0 && popCombo % 3 === 0) {
      playTone({
        type: 'sine',
        freqStart: 980,
        freqEnd: 1460,
        startOffset: 0.02,
        duration: 0.075,
        peakGain: 0.065,
        attack: 0.008,
        trackVoice: true,
      });
    }
  }

  function playFoamLather() {
    if (!isPlayable()) return;
    const nowMs = performance.now();
    if (nowMs - lastPopTimeMs < 46) return;
    lastPopTimeMs = nowMs;

    playTone({
      type: 'sine',
      freqStart: 420 + Math.random() * 140,
      freqEnd: 780 + Math.random() * 180,
      duration: 0.065,
      peakGain: 0.14,
      attack: 0.005,
      trackVoice: true,
    });
    playFilteredNoise({
      filterType: 'highpass',
      freq: 1900,
      q: 1.2,
      duration: 0.045,
      peakGain: 0.045,
    });
  }

  function playWaterSpray() {
    if (!isPlayable()) return;
    const nowMs = performance.now();
    if (nowMs - lastSprayTimeMs < 75) return;
    lastSprayTimeMs = nowMs;

    playFilteredNoise({
      filterType: 'bandpass',
      freq: 1450 + Math.random() * 350,
      q: 0.9,
      duration: 0.11,
      peakGain: 0.11,
    });
    playTone({
      type: 'sine',
      freqStart: 560,
      freqEnd: 920,
      duration: 0.06,
      peakGain: 0.09,
      attack: 0.005,
      trackVoice: true,
    });
  }

  function playBrushWhirl() {
    if (!isPlayable()) return;
    const nowMs = performance.now();
    if (nowMs - lastPopTimeMs < 42) return;
    lastPopTimeMs = nowMs;

    const base = 320 + (popCombo % 6) * 55;
    popCombo = (popCombo + 1) % 12;
    playTone({
      type: 'triangle',
      freqStart: base,
      freqEnd: base * 1.9,
      duration: 0.075,
      peakGain: 0.16,
      attack: 0.005,
      trackVoice: true,
    });
  }

  function playRainShower() {
    if (!isPlayable()) return;
    // Soft shimmering rain shower + playful descending water chimes
    for (let i = 0; i < 6; i++) {
      playFilteredNoise({
        filterType: 'bandpass',
        freq: 1500 + (i % 3) * 320,
        q: 0.85,
        startOffset: i * 0.3,
        duration: 0.34,
        peakGain: 0.085,
      });
    }
    [1046.5, 880, 783.99, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      playTone({
        type: 'sine',
        freqStart: freq,
        freqEnd: freq * 0.98,
        startOffset: 0.12 + idx * 0.24,
        duration: 0.28,
        peakGain: 0.09,
        attack: 0.01,
      });
    });
  }

  function playBubbleParty() {
    if (!isPlayable()) return;
    [330, 392, 493.88, 587.33, 659.25, 783.99].forEach((freq, idx) => {
      playTone({
        type: 'sine',
        freqStart: freq,
        freqEnd: freq * 2.1,
        startOffset: idx * 0.048,
        duration: 0.085,
        peakGain: 0.14,
        attack: 0.005,
        trackVoice: true,
      });
    });
  }

  function playCascadePop(stepIndex, totalSteps) {
    if (!isPlayable()) return;
    const ratio = totalSteps > 1 ? stepIndex / (totalSteps - 1) : 1;
    const freq = 340 * Math.pow(2, ratio * 1.25);
    playTone({
      type: 'sine',
      freqStart: freq,
      freqEnd: freq * 2.0,
      duration: 0.085,
      peakGain: 0.17,
      attack: 0.005,
      trackVoice: true,
    });
  }

  function playPickerTap() {
    if (!isPlayable()) return;
    playTone({
      bus: masterGain,
      type: 'triangle',
      freqStart: 440,
      freqEnd: 587.33,
      duration: 0.085,
      peakGain: 0.16,
      attack: 0.005,
    });
  }

  function isDinosaurSubject(subjectId) {
    return (
      subjectId === 'dinosaur' ||
      subjectId === 'trex' ||
      subjectId === 'stegosaurus' ||
      subjectId === 'triceratops'
    );
  }

  function playArrival(subjectId) {
    if (!isPlayable()) return;
    if (isDinosaurSubject(subjectId)) {
      const basePitch = subjectId === 'trex' ? 105 : subjectId === 'triceratops' ? 114 : 124;
      // Three friendly cushioned dino stomps
      [0, 0.21, 0.42].forEach((offset, idx) => {
        playTone({
          type: 'sine',
          freqStart: basePitch - idx * 6,
          freqEnd: 44,
          startOffset: offset,
          duration: 0.16,
          peakGain: 0.26,
          attack: 0.006,
        });
        playFilteredNoise({
          filterType: 'lowpass',
          freq: 220,
          q: 0.8,
          startOffset: offset,
          duration: 0.09,
          peakGain: 0.09,
        });
      });
      return;
    }

    if (subjectId === 'tractor') {
      // Rhythmic chugga-chugga-chugga farm tractor purr!
      [0, 0.14, 0.28, 0.42].forEach((offset) => {
        playTone({
          type: 'sawtooth',
          freqStart: 62,
          freqEnd: 78,
          startOffset: offset,
          duration: 0.1,
          peakGain: 0.13,
          attack: 0.008,
        });
      });
      return;
    }

    // Playful toy engine purr for wheeled/tracked vehicles
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const base = subjectId === 'digger' ? 68 : subjectId === 'garbageTruck' ? 76 : 86;
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.linearRampToValueAtTime(base * 1.48, now + 0.28);
    osc.frequency.linearRampToValueAtTime(base * 1.05, now + 0.56);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, now);
    filter.frequency.linearRampToValueAtTime(520, now + 0.25);
    filter.frequency.linearRampToValueAtTime(280, now + 0.56);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(roundGain);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  function playSignature(subjectId) {
    if (!isPlayable()) return;
    const now = ctx.currentTime;

    if (isDinosaurSubject(subjectId)) {
      // Friendly playful cartoon dino roar tailored per species (never scary!)
      const profile =
        subjectId === 'trex'
          ? { fStart: 135, fPeak: 245, fEnd: 108, filtStart: 420, filtPeak: 680, lfoRate: 21 }
          : subjectId === 'stegosaurus'
            ? { fStart: 210, fPeak: 350, fEnd: 185, filtStart: 620, filtPeak: 920, lfoRate: 15 }
            : subjectId === 'triceratops'
              ? { fStart: 150, fPeak: 270, fEnd: 165, filtStart: 480, filtPeak: 760, lfoRate: 14 }
              : { fStart: 165, fPeak: 285, fEnd: 135, filtStart: 520, filtPeak: 780, lfoRate: 18 };

      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(profile.fStart, now);
      osc.frequency.exponentialRampToValueAtTime(profile.fPeak, now + 0.16);
      osc.frequency.exponentialRampToValueAtTime(profile.fEnd, now + 0.56);

      lfo.frequency.setValueAtTime(profile.lfoRate, now);
      lfoGain.gain.setValueAtTime(14, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(profile.filtStart, now);
      filter.frequency.linearRampToValueAtTime(profile.filtPeak, now + 0.2);
      filter.frequency.linearRampToValueAtTime(profile.filtStart * 0.72, now + 0.56);
      filter.Q.setValueAtTime(2.2, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(roundGain);

      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.6);
      lfo.stop(now + 0.6);
      return;
    }

    if (subjectId === 'monsterTruck') {
      // Big cheerful dual-tone truck honk: honk-honk!
      const playHonk = (offset, dur) => {
        [293.66, 369.99].forEach((freq) => {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, now + offset);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(980, now + offset);
          gain.gain.setValueAtTime(0.0001, now + offset);
          gain.gain.linearRampToValueAtTime(0.11, now + offset + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(roundGain);
          osc.start(now + offset);
          osc.stop(now + offset + dur + 0.02);
        });
      };
      playHonk(0, 0.16);
      playHonk(0.21, 0.26);
      return;
    }

    if (subjectId === 'garbageTruck') {
      // Cheerful garbage truck double-beep + warm lower toot
      playTone({
        type: 'triangle',
        freqStart: 784,
        freqEnd: 784,
        startOffset: 0,
        duration: 0.12,
        peakGain: 0.16,
      });
      playTone({
        type: 'triangle',
        freqStart: 784,
        freqEnd: 784,
        startOffset: 0.16,
        duration: 0.12,
        peakGain: 0.16,
      });
      playTone({
        type: 'sawtooth',
        freqStart: 329.63,
        freqEnd: 349.23,
        startOffset: 0.32,
        duration: 0.22,
        peakGain: 0.09,
      });
      return;
    }

    if (subjectId === 'tractor') {
      // Cheerful classic farm-tractor double-toot horn!
      playTone({
        type: 'triangle',
        freqStart: 392,
        freqEnd: 400,
        startOffset: 0,
        duration: 0.15,
        peakGain: 0.2,
      });
      playTone({
        type: 'triangle',
        freqStart: 493.88,
        freqEnd: 493.88,
        startOffset: 0.18,
        duration: 0.24,
        peakGain: 0.21,
      });
      return;
    }

    // Digger: playful two-step toot!
    playTone({
      type: 'triangle',
      freqStart: 392,
      freqEnd: 415,
      startOffset: 0,
      duration: 0.15,
      peakGain: 0.19,
    });
    playTone({
      type: 'triangle',
      freqStart: 523.25,
      freqEnd: 523.25,
      startOffset: 0.18,
      duration: 0.26,
      peakGain: 0.21,
    });
  }

  function playCelebration(subjectId) {
    if (!isPlayable()) return;
    playSignature(subjectId);

    // Sparkling major-pentatonic celebration chimes
    const notes = [523.25, 659.25, 783.99, 880.0, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      const offset = 0.28 + i * 0.095;
      playTone({
        type: 'sine',
        freqStart: freq,
        freqEnd: freq,
        startOffset: offset,
        duration: 0.42,
        peakGain: 0.15,
        attack: 0.008,
      });
      playTone({
        type: 'triangle',
        freqStart: freq * 2,
        freqEnd: freq * 2,
        startOffset: offset,
        duration: 0.22,
        peakGain: 0.055,
        attack: 0.005,
      });
    });
  }

  function onStateChange(cb) {
    listeners.add(cb);
    cb(getState());
    return () => listeners.delete(cb);
  }

  function dispose() {
    listeners.clear();
    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
    }
  }

  return {
    unlock,
    getState,
    setMuted,
    toggleMute,
    cancelRoundSounds,
    playPop,
    playFoamLather,
    playWaterSpray,
    playBrushWhirl,
    playRainShower,
    playBubbleParty,
    playCascadePop,
    playPickerTap,
    playArrival,
    playSignature,
    playCelebration,
    onStateChange,
    dispose,
  };
}
