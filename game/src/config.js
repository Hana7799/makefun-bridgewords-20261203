// Every tuning number, colour and layout rect in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size. Dawn over the river: peach sky, green hills, ink-and-paper signs.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A round: this many bridges against this many seconds on the clock. */
export const ROUND = { bridges: 10, seconds: 90 };

export const SCORING = {
  /** Points for a solved bridge, before the speed bonus and the streak multiplier. */
  base: 100,
  /** Extra points for a fast solve, fading to zero over this many seconds on one bridge. */
  speedBonus: 50,
  speedWindow: 20,
  /** Points a revealed first letter costs. */
  hintCost: 25,
  /** Streak multiplier grows by this per solved bridge in a row, up to maxMultiplier. */
  streakStep: 0.5,
  maxMultiplier: 3,
  /** At this streak the crossing catches FEVER: speed bonus doubles, solves add clock. */
  feverStreak: 5,
  feverClockBonus: 2,
};

/** Seconds a solved bridge's two compounds stay lit up before the next bridge. */
export const REVEAL_SECONDS = 1.4;

export const PALETTE = {
  backdrop: '#f2d8a7',
  skyTop: '#f7c873',
  skyMid: '#f9e3b8',
  skyLow: '#fdf3d8',
  sun: '#f39c2c',
  sunCore: '#ffd97a',
  cloud: 'rgba(255, 251, 238, 0.92)',
  hillFar: '#9db98a',
  hillNear: '#6f9a5e',
  bank: '#557f47',
  river: '#4a90b8',
  riverDeep: '#35749c',
  riverFoam: 'rgba(255,255,255,0.55)',
  paper: '#fff8e6',
  paperDark: '#f3e5c3',
  ink: '#2b2620',
  muted: '#6d6252',
  faint: '#a89a7d',
  accent: '#b3402e',
  green: '#2e7d4f',
  greenSoft: '#dcebd9',
  gold: '#c98a1b',
  tile: '#fffdf4',
  tileEdge: '#8a6d3b',
  wood: '#9c6b3f',
  woodDark: '#7a522c',
  red: '#c0392b',
  blue: '#2f5d8a',
  panel: 'rgba(255, 248, 230, 0.94)',
  fever: '#d35400',
};

export const FONT_SERIF = 'Georgia, "Times New Roman", serif';
export const FONT_SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'bridgewords.best';

/** Fixed layout rects, shared by the renderer and the click handling in game.js. */
export const LAYOUT = {
  leftTile: { x: 104, y: 296, w: 330, h: 100 },
  midTile: { x: 512, y: 296, w: 256, h: 100 },
  rightTile: { x: 846, y: 296, w: 330, h: 100 },
  inputBox: { x: 420, y: 452, w: 440, h: 68 },
  startButton: { x: 490, y: 612, w: 300, h: 62 },
  skipButton: { x: 1078, y: 576, w: 162, h: 54 },
  againButton: { x: 490, y: 612, w: 300, h: 62 },
  deckY: 404,
};
