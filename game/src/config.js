// Emberwick shared constants: stage layout, palette and tuning in one place.
export const STAGE_W = 1280;
export const STAGE_H = 720;
export const MAZE_X = 26;
export const MAZE_Y = 92;
export const MAZE_W = 846;
export const MAZE_H = 602;
export const PANEL_X = 892;
export const PANEL_W = 362;

export const PALETTE = {
  night: '#0a1226',
  nightDeep: '#060b18',
  panel: '#101b33',
  panelEdge: '#2b3f66',
  hedge: '#14532d',
  hedgeLight: '#1d7a44',
  hedgeDark: '#0b3520',
  path: '#e8d9b0',
  pathShade: '#d9c48f',
  pathDim: '#8a7c5c',
  fog: '#0d1730',
  fogWall: '#1b2a4d',
  amber: '#ffb43a',
  ember: '#ff7a2f',
  gold: '#ffd75e',
  cream: '#fff3d6',
  ink: '#1c2438',
  exit: '#5ef2b8',
  exitDeep: '#0e7a55',
  sentry: '#ff4d6d',
  key: '#ffd75e',
  gate: '#b08a4f',
  water: '#1d4e6e',
};

export const TUNING = {
  playerSpeed: 5.2,        // cells per second
  sentryStepSeconds: 0.55, // one patrol cell per tick
  catchGraceSeconds: 2.5,  // brief safety after a catch, to slip past
  catchPenaltySeconds: 10, // a sentry catch adds this to the clock
  lanternRadius: 3.4,      // cells lit around the keeper
  oilRadiusBonus: 0.9,     // extra light from a lantern-oil pickup
  emberScore: 100,
  keyScore: 150,
  gateScore: 200,
  levelBonus: 500,
  parSecondsPerCell: 0.62, // par time for the speed bonus
};

export const DIR = {
  north: { dx: 0, dy: -1, wall: 'n', opposite: 's' },
  east: { dx: 1, dy: 0, wall: 'e', opposite: 'w' },
  south: { dx: 0, dy: 1, wall: 's', opposite: 'n' },
  west: { dx: -1, dy: 0, wall: 'w', opposite: 'e' },
};
export const DIR_LIST = [DIR.north, DIR.east, DIR.south, DIR.west];
export const cellKey = (x, y) => x + ',' + y;
export const edgeKey = (ax, ay, bx, by) =>
  (ax < bx || (ax === bx && ay < by)) ? ax + ',' + ay + '|' + bx + ',' + by
                                     : bx + ',' + by + '|' + ax + ',' + ay;
