// The map that fills as you go: explored paths in sand, hedges in green,
// fog where the keeper has not walked, keeper and exit always marked.
import { PALETTE, cellKey } from './config.js';
import { roundRect } from './render.js';

export function drawMinimap(ctx, run, x, y, w, h) {
  const { maze } = run;
  ctx.fillStyle = '#0a1428';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();
  const cell = Math.min((w - 20) / maze.cols, (h - 20) / maze.rows);
  const ox = x + (w - cell * maze.cols) / 2;
  const oy = y + (h - cell * maze.rows) / 2;
  for (let cy = 0; cy < maze.rows; cy++) {
    for (let cx = 0; cx < maze.cols; cx++) {
      const explored = run.explored.has(cellKey(cx, cy));
      ctx.fillStyle = explored ? '#d9c48f' : '#16223f';
      ctx.fillRect(ox + cx * cell, oy + cy * cell, cell + 0.5, cell + 0.5);
    }
  }
  ctx.strokeStyle = '#1d7a44';
  ctx.lineWidth = Math.max(2, cell * 0.34);
  ctx.lineCap = 'round';
  for (let cy = 0; cy < maze.rows; cy++) {
    for (let cx = 0; cx < maze.cols; cx++) {
      if (!run.explored.has(cellKey(cx, cy))) continue;
      const walls = maze.cells[cy][cx].walls;
      const px = ox + cx * cell, py = oy + cy * cell;
      ctx.beginPath();
      if (walls.n) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
      if (walls.w) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
      if (walls.e) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
      if (walls.s) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
      ctx.stroke();
    }
  }
  const dot = (cx, cy, colour, r) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(ox + (cx + 0.5) * cell, oy + (cy + 0.5) * cell, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const e of run.maze.embers) if (!e.taken && run.explored.has(cellKey(e.x, e.y))) dot(e.x, e.y, PALETTE.ember, Math.max(2, cell * 0.2));
  for (const k of run.maze.keys) if (!k.taken && run.explored.has(cellKey(k.x, k.y))) dot(k.x, k.y, PALETTE.gold, Math.max(2.5, cell * 0.26));
  for (const s of run.maze.sentries) if (run.explored.has(cellKey(s.x, s.y))) dot(s.x, s.y, PALETTE.sentry, Math.max(2.5, cell * 0.26));
  dot(maze.start.x, maze.start.y, '#14b8a6', Math.max(3, cell * 0.3));
  // Exit beacon on the map, ringed so it survives shrinking.
  const ex = ox + (maze.exit.x + 0.5) * cell, ey = oy + (maze.exit.y + 0.5) * cell;
  ctx.fillStyle = PALETTE.exit;
  ctx.beginPath(); ctx.arc(ex, ey, Math.max(4, cell * 0.36), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#eafff5'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ex, ey, Math.max(6, cell * 0.5), 0, Math.PI * 2); ctx.stroke();
  // Keeper: white-ringed amber dot.
  const kx = ox + (run.player.px + 0.5) * cell, ky = oy + (run.player.py + 0.5) * cell;
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath(); ctx.arc(kx, ky, Math.max(4, cell * 0.38), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(kx, ky, Math.max(4, cell * 0.38), 0, Math.PI * 2); ctx.stroke();
}
