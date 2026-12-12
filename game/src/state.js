// Run state and the rules of play: smooth movement, fog of explored cells,
// pickups, gates, sentry catches, score and the timed, counted run.
import { TUNING, cellKey } from './config.js';
import { LEVELS, levelSeed } from './levels.js';
import { growMaze, gateOnEdge, closedGateEdges } from './maze.js';
import { findPath } from './pathfind.js';

export function createRun(seed) {
  return {
    seed, screen: 'title', levelIndex: 0,
    totalTime: 0, totalSteps: 0, totalScore: 0,
    embersFound: 0, embersTotal: 0, catches: 0,
    muted: false, message: '', messageUntil: 0,
    particles: [], buttons: [], frozen: false, now: 0,
  };
}

export function startLevel(run, index) {
  const level = LEVELS[index];
  const maze = growMaze(level, levelSeed(run.seed, index));
  run.levelIndex = index;
  run.level = level;
  run.maze = maze;
  run.player = {
    x: maze.start.x, y: maze.start.y, px: maze.start.x, py: maze.start.y,
    facing: 'east', moving: false, walkPhase: 0,
  };
  run.path = [];
  run.heldDir = null;
  run.explored = new Set();
  run.chalk = new Set();
  run.keysHeld = 0;
  run.levelTime = 0;
  run.levelSteps = 0;
  run.levelScore = 0;
  run.lantern = level.lantern;
  run.sentryClock = 0;
  run.grace = 1;
  run.checkpoint = { x: maze.start.x, y: maze.start.y };
  run.parSeconds = Math.round(maze.solution.length * TUNING.parSecondsPerCell);
  run.embersTotal += maze.embers.length;
  revealAround(run, run.player.x, run.player.y);
  return run;
}

export function revealAround(run, cx, cy) {
  const r = Math.ceil(run.lantern);
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      if (x < 0 || y < 0 || x >= run.maze.cols || y >= run.maze.rows) continue;
      if (Math.hypot(x - cx, y - cy) <= run.lantern + 0.4) run.explored.add(cellKey(x, y));
    }
  }
}

export function exploredShare(run) {
  return run.explored.size / (run.maze.cols * run.maze.rows);
}

function say(run, text, seconds = 2.4) {
  run.message = text;
  run.messageUntil = run.now + seconds;
}

function burst(run, x, y, colour, count = 14) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    run.particles.push({
      x, y, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.6 - 0.7,
      life: 0.65, maxLife: 0.65, colour,
    });
  }
}

// Can the keeper step from (x,y) by (dx,dy)? Returns 'open', 'wall', 'gate'
// (locked, no key) or 'unlock' (gate opens with a held key).
export function stepKind(run, x, y, dx, dy) {
  const cell = run.maze.cells[y][x];
  const wall = dx === 1 ? 'e' : dx === -1 ? 'w' : dy === 1 ? 's' : 'n';
  if (cell.walls[wall]) return 'wall';
  const gate = gateOnEdge(run.maze, x, y, x + dx, y + dy);
  if (gate && !gate.open) return run.keysHeld > 0 ? 'unlock' : 'gate';
  return 'open';
}

export function routeTo(run, tx, ty) {
  const open = findPath(run.maze, run.player, { x: tx, y: ty });
  if (!open || open.length < 2) return false;
  // Walk the route, crossing locked gates while held keys cover them;
  // stop at the first gate we cannot open and say why.
  const blocked = closedGateEdges(run.maze);
  const cut = [];
  let keysLeft = run.keysHeld;
  for (let i = 1; i < open.length; i++) {
    const a = open[i - 1], b = open[i];
    const edge = [a.x, a.y].join(',') + '|' + [b.x, b.y].join(',');
    const rev = [b.x, b.y].join(',') + '|' + [a.x, a.y].join(',');
    if (blocked.has(edge) || blocked.has(rev)) {
      if (keysLeft > 0) keysLeft--;
      else {
        run.path = cut;
        say(run, 'A brass gate bars that way — find its key in a dead end.');
        return cut.length > 0;
      }
    }
    cut.push(b);
  }
  run.path = cut;
  return true;
}

function arriveAtCell(run, events) {
  const p = run.player;
  run.levelSteps++; run.totalSteps++;
  revealAround(run, p.x, p.y);
  for (const e of run.maze.embers) {
    if (!e.taken && e.x === p.x && e.y === p.y) {
      e.taken = true; run.embersFound++;
      run.levelScore += TUNING.emberScore; run.totalScore += TUNING.emberScore;
      burst(run, p.x, p.y, '#ffb43a'); events.push('ember');
      say(run, 'Ember gathered  +' + TUNING.emberScore);
    }
  }
  for (const k of run.maze.keys) {
    if (!k.taken && k.x === p.x && k.y === p.y) {
      k.taken = true; run.keysHeld++;
      run.levelScore += TUNING.keyScore; run.totalScore += TUNING.keyScore;
      burst(run, p.x, p.y, '#ffd75e', 18); events.push('key');
      say(run, 'Brass key found! Take it to the locked gate.');
    }
  }
  for (const o of run.maze.oils) {
    if (!o.taken && o.x === p.x && o.y === p.y) {
      o.taken = true; run.lantern += TUNING.oilRadiusBonus;
      revealAround(run, p.x, p.y);
      burst(run, p.x, p.y, '#7ad0ff'); events.push('oil');
      say(run, 'Lantern oil — your light reaches further.');
    }
  }
  if (p.x === run.maze.exit.x && p.y === run.maze.exit.y) events.push('exit');
  checkCatch(run, events);
}

function checkCatch(run, events) {
  if (run.grace > 0) return;
  const p = run.player;
  for (const s of run.maze.sentries) {
    if (s.stun > 0) continue;
    if (s.x === p.x && s.y === p.y) {
      run.catches++;
      run.levelTime += TUNING.catchPenaltySeconds;
      run.totalTime += TUNING.catchPenaltySeconds;
      s.stun = 3;
      run.grace = TUNING.catchGraceSeconds;
      burst(run, p.x, p.y, '#ff4d6d', 22);
      p.x = run.checkpoint.x; p.y = run.checkpoint.y;
      p.px = p.x; p.py = p.y; run.path = [];
      revealAround(run, p.x, p.y);
      say(run, 'Caught by a sentry! Back to your last gate, +' + TUNING.catchPenaltySeconds + 's.', 3);
      events.push('caught');
      return;
    }
  }
}

function moveSentries(run, dt, events) {
  run.sentryClock += dt;
  const tick = run.sentryClock >= TUNING.sentryStepSeconds;
  if (tick) run.sentryClock = 0;
  for (const s of run.maze.sentries) {
    if (s.stun > 0) s.stun -= dt;
    if (tick && s.stun <= 0 && s.route.length > 1) {
      s.index += s.dir;
      if (s.index >= s.route.length - 1) { s.index = s.route.length - 1; s.dir = -1; }
      if (s.index <= 0) { s.index = 0; s.dir = 1; }
      s.x = s.route[s.index].x; s.y = s.route[s.index].y;
      checkCatch(run, events);
    }
    const ease = 1 - Math.pow(0.0001, dt);
    s.px += (s.x - s.px) * ease;
    s.py += (s.y - s.py) * ease;
  }
}

// Advance play by dt seconds; returns event names for sound and screens.
export function updatePlay(run, dt) {
  const events = [];
  run.levelTime += dt; run.totalTime += dt;
  if (run.grace > 0) run.grace -= dt;
  const p = run.player;
  // Choose the next target cell: clicked path first, then a held direction.
  if (!p.moving) {
    let next = null;
    if (run.path.length) next = run.path[0];
    else if (run.heldDir) next = { x: p.x + run.heldDir.dx, y: p.y + run.heldDir.dy };
    if (next && (next.x !== p.x || next.y !== p.y)) {
      const dx = Math.sign(next.x - p.x), dy = Math.sign(next.y - p.y);
      const kind = (Math.abs(next.x - p.x) + Math.abs(next.y - p.y) === 1)
        ? stepKind(run, p.x, p.y, dx, dy) : 'wall';
      if (kind === 'open' || kind === 'unlock') {
        if (kind === 'unlock') {
          const gate = gateOnEdge(run.maze, p.x, p.y, next.x, next.y);
          gate.open = true; run.keysHeld--;
          run.checkpoint = { x: next.x, y: next.y };
          run.levelScore += TUNING.gateScore; run.totalScore += TUNING.gateScore;
          burst(run, (p.x + next.x) / 2, (p.y + next.y) / 2, '#ffd75e', 20);
          say(run, 'Gate unlocked  +' + TUNING.gateScore);
          events.push('gate');
        }
        p.facing = dx === 1 ? 'east' : dx === -1 ? 'west' : dy === 1 ? 'south' : 'north';
        p.tx = next.x; p.ty = next.y; p.moving = true;
        if (run.path.length && run.path[0] === next) run.path.shift();
      } else {
        if (kind === 'gate') { say(run, 'Locked. The key waits in a dead end.'); events.push('locked'); }
        run.path = [];
        if (run.heldDir && kind === 'wall') events.push('bump');
      }
    }
  }
  if (p.moving) {
    const speed = TUNING.playerSpeed * dt;
    const dx = p.tx - p.px, dy = p.ty - p.py;
    const dist = Math.hypot(dx, dy);
    p.walkPhase += dt * 11;
    if (dist <= speed) {
      p.px = p.tx; p.py = p.ty; p.x = p.tx; p.y = p.ty; p.moving = false;
      arriveAtCell(run, events);
    } else {
      p.px += (dx / dist) * speed;
      p.py += (dy / dist) * speed;
    }
  }
  moveSentries(run, dt, events);
  for (const pt of run.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 2.2 * dt; pt.life -= dt;
  }
  run.particles = run.particles.filter((pt) => pt.life > 0);
  return events;
}

export function finishLevel(run) {
  const speedBonus = Math.max(0, Math.round((run.parSeconds - run.levelTime) * 4));
  const gained = TUNING.levelBonus + speedBonus;
  run.levelScore += gained; run.totalScore += gained;
  run.lastBonus = { base: TUNING.levelBonus, speed: speedBonus };
  return gained;
}

export function starRating(run) {
  const emberShare = run.embersTotal ? run.embersFound / run.embersTotal : 0;
  let stars = 1;
  if (emberShare >= 0.45) stars++;
  if (emberShare >= 0.75 && run.catches <= 2) stars++;
  return stars;
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
