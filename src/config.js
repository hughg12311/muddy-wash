export const CONFIG = {
  TIMINGS: {
    ENTERING_S: 0.68,
    FINISHING_S: 0.36,
    CELEBRATING_S: 2.35,
    EXITING_S: 0.68,
  },
  SCRUB: {
    AUTO_FINISH_REMAINING_RATIO: 0.18,
    EARLY_SCRUB_ENTER_PROGRESS: 0.62,
    BRUSH_RATIO: 0.085,
    BRUSH_MIN_PX: 44,
    BRUSH_MAX_PX: 92,
    TOUCH_BONUS_MULTIPLIER: 1.18,
    TOUCH_SPONGE_OFFSET_Y_PX: -42,
    DEFAULT_INPUT_MODE: 'hover', // 'hover' | 'drag' (Phase C hook)
    DEFAULT_WASH_MODE: 'oneStep', // 'oneStep' | 'twoStep' (Phase B hook)
    DEFAULT_MESS_TYPE: 'mud', // 'mud' (Phase C hook: 'leaves' | 'snow' | 'paint')
  },
  RENDER: {
    MAX_PIXEL_RATIO: 1.5,
    CAMERA_FOV: 35,
    ENTER_OFFSET_X: -12.5,
    EXIT_OFFSET_X: 12.5,
    MAX_DT: 0.05,
    FRAME_MARGIN: 1.18,
  },
  PARTICLES: {
    MAX_BUBBLES: 72,
    MAX_DROPLETS: 56,
    MAX_CONFETTI: 96,
    MAX_SPARKLES: 28,
  },
  AUDIO: {
    MAX_POP_VOICES: 8,
    MUTE_STORAGE_KEY: 'muddy-wash-muted',
  },
  PARENT: {
    FULLSCREEN_HOLD_MS: 2000,
  },
  COLORS: {
    TOY_SWATCHES: [
      { id: 'mint', label: 'Green', hex: '#4ed18f' },
      { id: 'tangerine', label: 'Orange', hex: '#ff8438' },
      { id: 'sky', label: 'Blue', hex: '#3eb8ff' },
      { id: 'lavender', label: 'Purple', hex: '#9c72f5' },
      { id: 'coral', label: 'Red', hex: '#ff524f' },
      { id: 'sunny', label: 'Yellow', hex: '#ffc928' },
      { id: 'pink', label: 'Pink', hex: '#ff6eb4' },
    ],
    MUD_SWATCHES: [
      { id: 'mud', label: 'Brown Mud', hex: '#6e4425' },
      { id: 'slime', label: 'Green Slime', hex: '#58b93a' },
      { id: 'berry', label: 'Purple Paint', hex: '#9b4dff' },
      { id: 'ocean', label: 'Blue Paint', hex: '#2e9bff' },
      { id: 'bubblegum', label: 'Pink Paint', hex: '#ff5ea8' },
    ],
  },
};

export const GAME_STATES = {
  ENTERING: 'ENTERING',
  DIRTY: 'DIRTY',
  FINISHING: 'FINISHING',
  // Phase B hook: SOAPY -> RINSING can slot directly before CELEBRATING
  CELEBRATING: 'CELEBRATING',
  EXITING: 'EXITING',
};
