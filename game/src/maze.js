// Growing a garden maze: recursive-backtracker hedges, a few braided loops so
// sentries can be dodged, then keys, gates, embers and patrols placed with intent.
import { DIR_LIST, cellKey, edgeKey } from './config.js';
import { makeRng } from './random.js';
import { findPath, distanceMap, deadEnds } from './pathfind.js';

function carveHedges(cols, rows, rng) {
  const cells = [];
  for (let y = 0; y < rows; y++) {
    const row = [];
    for (let x = 0; x < cols; x++) row.push({ x, y, walls: { n: true, e: true, s: true, w: true } });
    cells.push(row);
  }
  const seen = new Set([cellKey(0, 0)]);
  const stack = [{ x: 0, y: 0 }];
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIR_LIST
      .map((d) => ({ d, x: cur.x + d.dx, y: cur.y + d.dy }))
      .filter((o) => o.x >= 0 && o.y >= 0 && o.x < cols && o.y < rows && !seen.has(cellKey(o.x, o.y)));
    if (!options.length) { stack.pop(); continue; }
    const step = rng.pick(options);
    cells[cur.y][cur.x].walls[step.d.wall] = false;
    cells[step.y][step.x].walls[step.d.opposite] = false;
    seen.add(cellKey(step.x, step.y));
    stack.push({ x: step.x, y: step.y });
  }
  return cells;
}

// Knock out a share of dead-end walls to make loops: escape routes matter
// once a sentry owns the only corridor.
function braidLoops(maze, share, rng) {
  for (const end of deadEnds(maze)) {
    if (!rng.chance(share)) continue;
    const closed = DIR_LIST.filter((d) => {
      const nx = end.x + d.dx, ny = end.y + d.dy;
      return maze.cells[end.y][end.x].walls[d.wall] &&
        nx >= 0 && ny >= 0 && nx < maze.cols && ny < maze.rows;
    });
    if (!closed.length) continue;
    const d = rng.pick(closed);
    maze.cells[end.y][end.x].walls[d.wall] = false;
    maze.cells[end.y + d.dy][end.x + d.dx].walls[d.opposite] = false;
  }
}

// A gate sits on a bridge edge of the solution path: block that one edge and
// the exit is truly unreachable, loops or not, so the key really matters.
// Its key waits in a far dead end reachable once earlier gates are open.
function placeGateAndKey(maze, solution, atShare, rng, taken) {
  const placed = new Set(maze.gates.map((g) => g.edge));
  const want = Math.floor(solution.length * atShare);
  const order = solution.slice(0, -1).map((a, i) => i)
    .sort((p, q) => Math.abs(p - want) - Math.abs(q - want));
  let gate = null;
  for (const i of order) {
    const a = solution[i], b = solution[i + 1];
    const edge = edgeKey(a.x, a.y, b.x, b.y);
    if (placed.has(edge) || i < 1 || i > solution.length - 3) continue;
    if (findPath(maze, maze.start, maze.exit, new Set([edge])) === null) {
      gate = { a: { ...a }, b: { ...b }, edge, open: false };
      break;
    }
  }
  if (!gate) { // No bridge near the share: fall back to the plain solution edge.
    const i = Math.min(solution.length - 2, Math.max(1, want));
    gate = { a: { ...solution[i] }, b: { ...solution[i + 1] },
      edge: edgeKey(solution[i].x, solution[i].y, solution[i + 1].x, solution[i + 1].y), open: false };
  }
  maze.gates.push(gate);
  // Key reachability: earlier gates count as open, this and later ones shut.
  const shut = new Set(maze.gates.slice(maze.gates.length - 1).map((g) => g.edge));
  const reach = distanceMap(maze, maze.start, shut);
  const candidates = deadEnds(maze)
    .filter((c) => reach.has(cellKey(c.x, c.y)) && !taken.has(cellKey(c.x, c.y)))
    .sort((p, q) => reach.get(cellKey(q.x, q.y)) - reach.get(cellKey(p.x, p.y)));
  const pool = candidates.slice(0, Math.max(1, Math.ceil(candidates.length / 2)));
  const spot = pool.length ? rng.pick(pool) : solution[Math.floor(solution.length / 4)];
  maze.keys.push({ x: spot.x, y: spot.y, taken: false });
  taken.add(cellKey(spot.x, spot.y));
}

function scatterPickups(maze, level, rng, taken) {
  const dist = distanceMap(maze, maze.start);
  const ends = rng.shuffle(deadEnds(maze).filter((c) => !taken.has(cellKey(c.x, c.y))));
  const open = [];
  for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
    if (!taken.has(cellKey(x, y)) && (dist.get(cellKey(x, y)) || 0) > 4) open.push({ x, y });
  }
  rng.shuffle(open);
  const spots = [...ends, ...open];
  const drop = (list, count) => {
    for (let i = 0; i < count && spots.length; i++) {
      const c = spots.shift();
      list.push({ x: c.x, y: c.y, taken: false });
      taken.add(cellKey(c.x, c.y));
    }
  };
  drop(maze.embers, level.embers);
  drop(maze.oils, level.oil);
}

// Sentries patrol a side branch off the solution path: they cross your route
// at one junction, so a careful keeper times the crossing or loops around.
function placeSentries(maze, solution, count, rng) {
  const ends = deadEnds(maze);
  for (let i = 0; i < count; i++) {
    const anchorAt = Math.floor(solution.length * (0.32 + 0.2 * i)) + rng.int(3);
    const anchor = solution[Math.min(solution.length - 2, anchorAt)];
    const dist = distanceMap(maze, anchor);
    const branches = ends
      .filter((e) => { const d = dist.get(cellKey(e.x, e.y)) || 0; return d >= 5 && d <= 13; })
      .sort((p, q) => (dist.get(cellKey(q.x, q.y)) || 0) - (dist.get(cellKey(p.x, p.y)) || 0));
    let route;
    if (branches.length) {
      route = findPath(maze, anchor, rng.pick(branches.slice(0, 3))) || [anchor];
    } else {
      const span = Math.max(4, Math.floor(solution.length / 6));
      route = solution.slice(anchorAt, anchorAt + span);
    }
    maze.sentries.push({
      route, index: rng.int(route.length), dir: 1,
      x: route[0].x, y: route[0].y, px: route[0].x, py: route[0].y, stun: 0,
    });
    const s = maze.sentries[maze.sentries.length - 1];
    s.x = s.route[s.index].x; s.y = s.route[s.index].y; s.px = s.x; s.py = s.y;
  }
}

function hasBridge(maze, solution) {
  for (let i = 1; i < solution.length - 2; i++) {
    const edge = edgeKey(solution[i].x, solution[i].y, solution[i + 1].x, solution[i + 1].y);
    if (findPath(maze, maze.start, maze.exit, new Set([edge])) === null) return true;
  }
  return false;
}

export function growMaze(level, seed) {
  const rng = makeRng(seed);
  const maze = {
    cols: level.cols, rows: level.rows, cells: [],
    start: { x: 0, y: level.rows - 1 },
    exit: { x: level.cols - 1, y: 0 },
    gates: [], keys: [], embers: [], oils: [], sentries: [],
  };
  // Grow until a gated garden truly has a bridge for its gate to bar;
  // each retry braids fewer loops, so a bridge is guaranteed to appear.
  let braid = level.braid;
  let solution = null;
  for (let attempt = 0; attempt < 8; attempt++) {
    maze.cells = carveHedges(level.cols, level.rows, rng);
    braidLoops(maze, braid, rng);
    solution = findPath(maze, maze.start, maze.exit) || [maze.start, maze.exit];
    if (level.gates === 0 || hasBridge(maze, solution)) break;
    braid *= 0.45;
  }
  maze.solution = solution;
  const taken = new Set([cellKey(maze.start.x, maze.start.y), cellKey(maze.exit.x, maze.exit.y)]);
  const shares = level.gates === 2 ? [0.38, 0.72] : [0.58];
  for (let i = 0; i < level.gates; i++) placeGateAndKey(maze, solution, shares[i], rng, taken);
  scatterPickups(maze, level, rng, taken);
  placeSentries(maze, solution, level.sentries, rng);
  return maze;
}

export function gateOnEdge(maze, ax, ay, bx, by) {
  const edge = edgeKey(ax, ay, bx, by);
  return maze.gates.find((g) => g.edge === edge) || null;
}

export function closedGateEdges(maze) {
  return new Set(maze.gates.filter((g) => !g.open).map((g) => g.edge));
}
