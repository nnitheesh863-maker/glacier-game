/** Fixed-timestep simulation cadence (60 Hz) and frame dt cap. */
export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 720;
export const FIXED_DT = 1 / 60;
export const MAX_FRAME_DT = 0.05;

export const PALETTE = Object.freeze({
  midnightNavy: '#071A2B',
  deepNavy: '#04101B',
  glacierBlue: '#164A68',
  glacierMid: '#0E3148',
  iceCyan: '#68E1F2',
  auroraTeal: '#29C9B5',
  auroraViolet: '#927AFF',
  hazardAmber: '#FFB45C',
  snowWhite: '#EDF8FC',
  dangerRed: '#F05D68',
});

export const GAME_STATES = Object.freeze({
  BOOT: 'BOOT',
  LOADING: 'LOADING',
  MAIN_MENU: 'MAIN_MENU',
  LEVEL_SELECT: 'LEVEL_SELECT',
  TUTORIAL: 'TUTORIAL',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
  FINAL_VICTORY: 'FINAL_VICTORY',
});

export const PHYSICS = Object.freeze({
  gravity: 1580,
  maxFallSpeed: 880,
  walkSpeed: 245,
  runSpeed: 315,
  groundAccel: 2200,
  groundFriction: 1900,
  airAccel: 1450,
  airDrag: 420,
  jumpVelocity: -575,
  coyoteTime: 0.11,
  jumpBufferTime: 0.12,
});

export const TIMING_GRADES = Object.freeze({
  PERFECT: 'PERFECT',
  GOOD: 'GOOD',
  MISS: 'MISS',
});
