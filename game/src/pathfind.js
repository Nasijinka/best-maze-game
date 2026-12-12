// Breadth-first search over maze cells: click-to-move routes, sentry patrols,
// solution length for par time, and reachability checks while placing keys.
import { DIR_LIST, cellKey, edgeKey } from './config.js';

export function openNeighbours(maze, x, y, blockedEdges = null) {
  const out = [];
  const cell = maze.cells[y][x];
  for (const d of DIR_LIST) {
    if (cell.walls[d.wall]) continue;
    const nx = x + d.dx, ny = y + d.dy;
    if (nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) continue;
    if (blockedEdges && blockedEdges.has(edgeKey(x, y, nx, ny))) continue;
    out.push({ x: nx, y: ny });
  }
  return out;
}

// Shortest cell path from a to b (both inclusive), or null when unreachable.
export function findPath(maze, a, b, blockedEdges = null) {
  if (a.x === b.x && a.y === b.y) return [{ x: a.x, y: a.y }];
  const prev = new Map([[cellKey(a.x, a.y), null]]);
  const queue = [{ x: a.x, y: a.y }];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const n of openNeighbours(maze, cur.x, cur.y, blockedEdges)) {
      const k = cellKey(n.x, n.y);
      if (prev.has(k)) continue;
      prev.set(k, cur);
      if (n.x === b.x && n.y === b.y) {
        const path = [n];
        let p = cur;
        while (p) { path.push(p); p = prev.get(cellKey(p.x, p.y)); }
        return path.reverse();
      }
      queue.push(n);
    }
  }
  return null;
}

// Distance (in steps) from a to every reachable cell, for placement choices.
export function distanceMap(maze, a, blockedEdges = null) {
  const dist = new Map([[cellKey(a.x, a.y), 0]]);
  const queue = [{ x: a.x, y: a.y }];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const d0 = dist.get(cellKey(cur.x, cur.y));
    for (const n of openNeighbours(maze, cur.x, cur.y, blockedEdges)) {
      const k = cellKey(n.x, n.y);
      if (dist.has(k)) continue;
      dist.set(k, d0 + 1);
      queue.push(n);
    }
  }
  return dist;
}

export function deadEnds(maze) {
  const ends = [];
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const w = maze.cells[y][x].walls;
      const open = (w.n ? 0 : 1) + (w.e ? 0 : 1) + (w.s ? 0 : 1) + (w.w ? 0 : 1);
      if (open === 1) ends.push({ x, y });
    }
  }
  return ends;
}
