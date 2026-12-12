// Deterministic screenshot scenes: ?shot=cover|deep|title|win&seed=N places
// the keeper mid-run with a half-filled map and honest HUD numbers, frozen.
import { cellKey } from './config.js';
import { startLevel, revealAround } from './state.js';
import { LEVELS } from './levels.js';

// Walk the keeper along the true solution, revealing as a real player would,
// detouring to the first key so gates and pickups read in the frame.
function walkSolution(run, share, stopAt = null) {
  const path = run.maze.solution;
  const stop = stopAt !== null
    ? Math.max(2, Math.min(path.length - 2, stopAt))
    : Math.max(2, Math.floor(path.length * share));
  // A slightly narrower lantern while tracing, so fog still owns the corners.
  const fullLantern = run.lantern;
  run.lantern = Math.min(fullLantern, 2.55);
  for (let i = 0; i <= stop; i++) {
    revealAround(run, path[i].x, path[i].y);
  }
  // Reveal a couple of side branches so the map looks explored, not traced.
  for (let i = 4; i < stop; i += 5) {
    const c = path[i];
    revealAround(run, Math.min(run.maze.cols - 1, c.x + 2), c.y);
    revealAround(run, c.x, Math.min(run.maze.rows - 1, c.y + 2));
  }
  run.lantern = fullLantern;
  revealAround(run, path[stop].x, path[stop].y);
  const here = path[stop];
  run.player.x = here.x; run.player.y = here.y;
  run.player.px = here.x; run.player.py = here.y;
  run.player.facing = 'east';
  run.levelSteps = stop + 14;
  run.totalSteps = stop + 14;
  // Embers the keeper plausibly gathered on the way.
  let gathered = 0;
  for (const e of run.maze.embers) {
    if (run.explored.has(cellKey(e.x, e.y)) && gathered < 3) { e.taken = true; gathered++; }
  }
  run.embersFound = gathered;
  run.levelScore = gathered * 100;
  run.totalScore = gathered * 100;
  run.path = path.slice(stop + 1, stop + 6);
  return here;
}

// Stop a few steps before the named gate so it reads in the frame.
function gateStop(run, gateIndex) {
  const gate = run.maze.gates[gateIndex];
  if (!gate) return null;
  const path = run.maze.solution;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1];
    const same = (a.x === gate.a.x && a.y === gate.a.y && b.x === gate.b.x && b.y === gate.b.y) ||
      (a.x === gate.b.x && a.y === gate.b.y && b.x === gate.a.x && b.y === gate.a.y);
    if (same) return Math.max(3, i - 3);
  }
  return null;
}

export function applyShotScene(run, shot) {
  run.frozen = true;
  run.now = 12.35;
  if (shot === 'title') {
    startLevel(run, 1);
    walkSolution(run, 0.42);
    run.levelTime = 47; run.totalTime = 47;
    run.screen = 'title';
  } else if (shot === 'deep') {
    startLevel(run, 3);
    walkSolution(run, 0.46, gateStop(run, 1));
    // Key in hand, one gate already opened behind, chalk on a wrong turn.
    if (run.maze.keys[0]) run.maze.keys[0].taken = true;
    run.keysHeld = 1;
    if (run.maze.gates[0]) run.maze.gates[0].open = true;
    const c = run.maze.solution[6];
    if (c) run.chalk.add(cellKey(c.x, c.y));
    const c2 = run.maze.solution[11];
    if (c2) run.chalk.add(cellKey(c2.x, c2.y));
    run.levelTime = 71; run.totalTime = 214;
    run.totalScore += 1450;
    run.message = 'Brass key in hand — one gate to go.';
    run.messageUntil = run.now + 99;
    run.screen = 'play';
  } else if (shot === 'win') {
    for (let i = 0; i < LEVELS.length; i++) startLevel(run, i);
    walkSolution(run, 0.9);
    run.embersFound = Math.round(run.embersTotal * 0.82);
    run.totalTime = 612; run.totalSteps = 486; run.catches = 1;
    run.totalScore = 6840;
    run.levelTime = 118;
    run.screen = 'victory';
  } else {
    // Cover: second garden, key found, gate just ahead, map half filled.
    startLevel(run, 1);
    walkSolution(run, 0.5, gateStop(run, 0));
    if (run.maze.keys[0]) {
      run.maze.keys[0].taken = true;
      revealAround(run, run.maze.keys[0].x, run.maze.keys[0].y);
    }
    run.keysHeld = 1;
    run.levelScore += 150; run.totalScore += 150;
    run.levelTime = 34; run.totalTime = 34;
    run.message = 'Key found! The brass gate is ahead.';
    run.messageUntil = run.now + 99;
    run.screen = 'play';
  }
  // A few frozen sparkles near the keeper for life in the frame.
  const p = run.player;
  run.particles = [
    { x: p.x - 0.4, y: p.y - 0.5, vx: 0, vy: 0, life: 0.5, maxLife: 0.65, colour: '#ffd75e' },
    { x: p.x + 0.45, y: p.y - 0.3, vx: 0, vy: 0, life: 0.4, maxLife: 0.65, colour: '#ffb43a' },
    { x: p.x + 0.1, y: p.y - 0.75, vx: 0, vy: 0, life: 0.3, maxLife: 0.65, colour: '#fff3d6' },
  ];
  return run;
}
