// Drawing the garden: sand paths, hedge walls, lantern light over explored
// ground, fog over the rest, and every actor and pickup as canvas shapes.
import { MAZE_X, MAZE_Y, MAZE_W, MAZE_H, PALETTE, cellKey } from './config.js';
import { cellHash } from './random.js';

export function mazeGeometry(maze) {
  const cell = Math.min(MAZE_W / maze.cols, MAZE_H / maze.rows);
  return {
    cell,
    ox: MAZE_X + (MAZE_W - cell * maze.cols) / 2,
    oy: MAZE_Y + (MAZE_H - cell * maze.rows) / 2,
  };
}
export const cellCenter = (geo, x, y) => ({
  x: geo.ox + (x + 0.5) * geo.cell,
  y: geo.oy + (y + 0.5) * geo.cell,
});

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { roundRect };

function drawFloors(ctx, run, geo) {
  const { maze, player } = run;
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const px = geo.ox + x * geo.cell, py = geo.oy + y * geo.cell;
      const explored = run.explored.has(cellKey(x, y));
      const dist = Math.hypot(x - player.px, y - player.py);
      if (!explored) {
        ctx.fillStyle = (x + y) % 2 ? '#0c1530' : '#0a1228';
        ctx.fillRect(px, py, geo.cell + 1, geo.cell + 1);
        continue;
      }
      const lit = Math.max(0, 1 - dist / (run.lantern + 1.6));
      ctx.fillStyle = lit > 0.45 ? PALETTE.path : lit > 0.12 ? '#cdbb8d' : '#9a8a68';
      ctx.fillRect(px, py, geo.cell + 1, geo.cell + 1);
      // Stepping stones and worn patches, fixed per cell.
      const h = cellHash(x, y, 3);
      ctx.fillStyle = 'rgba(120,96,58,0.22)';
      ctx.beginPath();
      ctx.ellipse(px + geo.cell * (0.3 + h * 0.4), py + geo.cell * (0.62 - h * 0.25),
        geo.cell * 0.16, geo.cell * 0.09, h, 0, Math.PI * 2);
      ctx.fill();
      if (h > 0.82) {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath();
        ctx.arc(px + geo.cell * 0.78, py + geo.cell * 0.24, Math.max(1.6, geo.cell * 0.045), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function hedgeSegment(ctx, x1, y1, x2, y2, thick, colour, leafColour, seed) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = thick;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  // Leaf bumps along the hedge so walls read as planted, not ruled.
  const len = Math.hypot(x2 - x1, y2 - y1);
  const bumps = Math.max(2, Math.floor(len / (thick * 0.9)));
  ctx.fillStyle = leafColour;
  for (let i = 0; i <= bumps; i++) {
    const t = i / bumps;
    const wob = (cellHash(Math.round(x1 + t * 40), Math.round(y1), seed) - 0.5) * thick * 0.35;
    const nx = -(y2 - y1) / (len || 1), ny = (x2 - x1) / (len || 1);
    ctx.beginPath();
    ctx.arc(x1 + (x2 - x1) * t + nx * wob, y1 + (y2 - y1) * t + ny * wob,
      thick * (0.27 + cellHash(i, seed, 9) * 0.13), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHedges(ctx, run, geo) {
  const { maze } = run;
  const thick = Math.max(7, geo.cell * 0.30);
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const walls = maze.cells[y][x].walls;
      const px = geo.ox + x * geo.cell, py = geo.oy + y * geo.cell;
      const here = run.explored.has(cellKey(x, y));
      const edges = [
        { wall: 'n', x1: px, y1: py, x2: px + geo.cell, y2: py, nx: x, ny: y - 1 },
        { wall: 'w', x1: px, y1: py, x2: px, y2: py + geo.cell, nx: x - 1, ny: y },
        { wall: 'e', x1: px + geo.cell, y1: py, x2: px + geo.cell, y2: py + geo.cell, nx: x + 1, ny: y },
        { wall: 's', x1: px, y1: py + geo.cell, x2: px + geo.cell, y2: py + geo.cell, nx: x, ny: y + 1 },
      ];
      for (const e of edges) {
        if (!walls[e.wall]) continue;
        if ((e.wall === 'e' || e.wall === 's') &&
            e.nx >= 0 && e.ny >= 0 && e.nx < maze.cols && e.ny < maze.rows) continue;
        const neighbour = run.explored.has(cellKey(e.nx, e.ny));
        if (here || neighbour) {
          hedgeSegment(ctx, e.x1, e.y1, e.x2, e.y2, thick, PALETTE.hedgeDark, PALETTE.hedge, x * 31 + y);
          hedgeSegment(ctx, e.x1, e.y1 - thick * 0.14, e.x2, e.y2 - thick * 0.14,
            thick * 0.55, PALETTE.hedge, '#1a6b3c', x * 17 + y * 7);
        } else {
          ctx.strokeStyle = 'rgba(43,63,102,0.55)';
          ctx.lineWidth = Math.max(3, thick * 0.55);
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(e.x1, e.y1); ctx.lineTo(e.x2, e.y2); ctx.stroke();
        }
      }
    }
  }
}

function drawExitArch(ctx, run, geo, now) {
  const c = cellCenter(geo, run.maze.exit.x, run.maze.exit.y);
  const s = geo.cell;
  // Beacon: the way out is always findable, even through fog.
  const beam = ctx.createLinearGradient(c.x, c.y - s * 2.6, c.x, c.y);
  beam.addColorStop(0, 'rgba(94,242,184,0)');
  beam.addColorStop(1, 'rgba(94,242,184,0.4)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(c.x - s * 0.16, c.y);
  ctx.lineTo(c.x, c.y - s * 2.6);
  ctx.lineTo(c.x + s * 0.16, c.y);
  ctx.closePath(); ctx.fill();
  const pulse = 0.75 + Math.sin(now * 3.2) * 0.25;
  const glow = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, s * 1.15);
  glow.addColorStop(0, 'rgba(180,255,224,' + (0.85 * pulse) + ')');
  glow.addColorStop(0.45, 'rgba(94,242,184,' + (0.45 * pulse) + ')');
  glow.addColorStop(1, 'rgba(94,242,184,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(c.x, c.y, s * 1.15, 0, Math.PI * 2); ctx.fill();
  // Stone arch with a bright doorway.
  ctx.fillStyle = '#274b3f';
  roundRect(ctx, c.x - s * 0.34, c.y - s * 0.42, s * 0.68, s * 0.84, s * 0.3); ctx.fill();
  ctx.fillStyle = '#b8ffe2';
  roundRect(ctx, c.x - s * 0.22, c.y - s * 0.32, s * 0.44, s * 0.74, s * 0.2); ctx.fill();
  const labelW = Math.max(44, s * 0.95);
  ctx.fillStyle = 'rgba(6,40,28,0.92)';
  roundRect(ctx, c.x - labelW / 2, c.y + s * 0.46, labelW, Math.max(18, s * 0.34), 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.exit; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#b8ffe2';
  ctx.font = 'bold ' + Math.max(12, s * 0.28) + 'px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', c.x, c.y + s * 0.46 + Math.max(18, s * 0.34) / 2 + 1);
}

function drawGate(ctx, run, geo, gate) {
  const a = cellCenter(geo, gate.a.x, gate.a.y);
  const b = cellCenter(geo, gate.b.x, gate.b.y);
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const vertical = gate.a.x !== gate.b.x;
  const s = geo.cell;
  ctx.save();
  ctx.translate(mx, my);
  if (!vertical) ctx.rotate(Math.PI / 2);
  if (gate.open) {
    ctx.strokeStyle = 'rgba(176,138,79,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -s * 0.5); ctx.lineTo(s * 0.3, -s * 0.18); ctx.stroke();
  } else {
    ctx.fillStyle = '#6d5326';
    ctx.fillRect(-s * 0.09, -s * 0.52, s * 0.18, s * 1.04);
    ctx.fillStyle = PALETTE.gate;
    for (let i = -2; i <= 2; i++) ctx.fillRect(-s * 0.055, i * s * 0.21 - s * 0.045, s * 0.11, s * 0.09);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5c4312';
    ctx.beginPath(); ctx.arc(0, -s * 0.03, s * 0.055, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-s * 0.028, -s * 0.03, s * 0.056, s * 0.11);
  }
  ctx.restore();
}

function drawKey(ctx, x, y, s, now) {
  const bob = Math.sin(now * 4 + x) * s * 0.05;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(-0.6);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = Math.max(3, s * 0.09);
  ctx.beginPath(); ctx.arc(-s * 0.14, 0, s * 0.15, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 0.3, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s * 0.2, 0); ctx.lineTo(s * 0.2, s * 0.13); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s * 0.3, 0); ctx.lineTo(s * 0.3, s * 0.16); ctx.stroke();
  ctx.restore();
}

function drawEmber(ctx, x, y, s, now, seed) {
  const flick = 0.85 + Math.sin(now * 7 + seed * 9) * 0.15;
  const glow = ctx.createRadialGradient(x, y, 1, x, y, s * 0.55);
  glow.addColorStop(0, 'rgba(255,180,58,0.75)');
  glow.addColorStop(1, 'rgba(255,122,47,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, s * 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5c4312';
  ctx.beginPath(); ctx.ellipse(x, y + s * 0.2, s * 0.2, s * 0.09, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.ember;
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.34 * flick);
  ctx.quadraticCurveTo(x + s * 0.2, y - s * 0.05, x + s * 0.13, y + s * 0.16);
  ctx.quadraticCurveTo(x, y + s * 0.26, x - s * 0.13, y + s * 0.16);
  ctx.quadraticCurveTo(x - s * 0.2, y - s * 0.05, x, y - s * 0.34 * flick);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.16 * flick);
  ctx.quadraticCurveTo(x + s * 0.1, y + s * 0.05, x, y + s * 0.17);
  ctx.quadraticCurveTo(x - s * 0.1, y + s * 0.05, x, y - s * 0.16 * flick);
  ctx.fill();
}

function drawOilFlask(ctx, x, y, s, now) {
  const bob = Math.sin(now * 3 + y) * s * 0.04;
  ctx.save(); ctx.translate(x, y + bob);
  ctx.fillStyle = '#7ad0ff';
  roundRect(ctx, -s * 0.13, -s * 0.05, s * 0.26, s * 0.34, s * 0.09); ctx.fill();
  ctx.fillStyle = '#2b6ea8';
  ctx.fillRect(-s * 0.06, -s * 0.2, s * 0.12, s * 0.16);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(-s * 0.08, 0, s * 0.05, s * 0.2);
  ctx.restore();
}

function drawSentry(ctx, run, geo, sentry, now) {
  const c = cellCenter(geo, sentry.px, sentry.py);
  const s = geo.cell;
  const hover = Math.sin(now * 3.4 + sentry.index) * s * 0.05;
  const glow = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, s * 0.8);
  glow.addColorStop(0, 'rgba(255,77,109,0.5)');
  glow.addColorStop(1, 'rgba(255,77,109,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(c.x, c.y, s * 0.8, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(c.x, c.y + hover);
  if (sentry.stun > 0) ctx.globalAlpha = 0.55;
  // Thorn-rose wraith: dark cloak, rose hood, two pale eyes.
  ctx.fillStyle = '#3d1226';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.42);
  ctx.quadraticCurveTo(s * 0.34, -s * 0.3, s * 0.3, s * 0.34);
  ctx.lineTo(s * 0.14, s * 0.2); ctx.lineTo(0, s * 0.36);
  ctx.lineTo(-s * 0.14, s * 0.2); ctx.lineTo(-s * 0.3, s * 0.34);
  ctx.quadraticCurveTo(-s * 0.34, -s * 0.3, 0, -s * 0.42);
  ctx.fill();
  ctx.fillStyle = PALETTE.sentry;
  ctx.beginPath(); ctx.arc(0, -s * 0.2, s * 0.21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a0a18';
  ctx.beginPath(); ctx.arc(0, -s * 0.17, s * 0.14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe3ec';
  ctx.beginPath(); ctx.arc(-s * 0.055, -s * 0.18, s * 0.032, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.055, -s * 0.18, s * 0.032, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawKeeper(ctx, run, geo, now) {
  const p = run.player;
  const c = cellCenter(geo, p.px, p.py);
  const s = geo.cell;
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * s * 0.06 : Math.sin(now * 2.2) * s * 0.02;
  const flip = p.facing === 'west' ? -1 : 1;
  ctx.save(); ctx.translate(c.x, c.y - bob); ctx.scale(flip, 1);
  ctx.fillStyle = 'rgba(20,16,8,0.35)';
  ctx.beginPath(); ctx.ellipse(0, s * 0.4 + bob, s * 0.26, s * 0.09, 0, 0, Math.PI * 2); ctx.fill();
  // Teal cloak, cream face, pointed keeper's hat, lantern held ahead.
  ctx.fillStyle = '#0f766e';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.3);
  ctx.quadraticCurveTo(s * 0.3, -s * 0.12, s * 0.26, s * 0.38);
  ctx.quadraticCurveTo(0, s * 0.48, -s * 0.26, s * 0.38);
  ctx.quadraticCurveTo(-s * 0.3, -s * 0.12, 0, -s * 0.3);
  ctx.fill();
  ctx.fillStyle = '#14b8a6';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.3);
  ctx.quadraticCurveTo(s * 0.16, -s * 0.1, s * 0.13, s * 0.4);
  ctx.lineTo(-s * 0.05, s * 0.42);
  ctx.quadraticCurveTo(-s * 0.12, -s * 0.1, 0, -s * 0.3);
  ctx.fill();
  ctx.fillStyle = '#ffe0bd';
  ctx.beginPath(); ctx.arc(s * 0.03, -s * 0.24, s * 0.155, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#134e4a';
  ctx.beginPath();
  ctx.moveTo(-s * 0.24, -s * 0.32);
  ctx.quadraticCurveTo(s * 0.02, -s * 0.72, s * 0.3, -s * 0.58);
  ctx.quadraticCurveTo(s * 0.16, -s * 0.4, s * 0.26, -s * 0.3);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0f766e';
  ctx.beginPath(); ctx.ellipse(s * 0.02, -s * 0.31, s * 0.27, s * 0.07, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1c2438';
  ctx.beginPath(); ctx.arc(s * 0.1, -s * 0.24, s * 0.028, 0, Math.PI * 2); ctx.fill();
  // Arm and lantern.
  ctx.strokeStyle = '#0f766e'; ctx.lineWidth = s * 0.1; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(s * 0.14, -s * 0.02); ctx.lineTo(s * 0.36, s * 0.1); ctx.stroke();
  const lx = s * 0.42, ly = s * 0.2 + Math.sin(now * 5) * s * 0.015;
  const lampGlow = ctx.createRadialGradient(lx, ly, 1, lx, ly, s * 0.62);
  lampGlow.addColorStop(0, 'rgba(255,215,94,0.9)');
  lampGlow.addColorStop(1, 'rgba(255,180,58,0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath(); ctx.arc(lx, ly, s * 0.62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5c4312';
  roundRect(ctx, lx - s * 0.1, ly - s * 0.14, s * 0.2, s * 0.28, s * 0.04); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  roundRect(ctx, lx - s * 0.065, ly - s * 0.1, s * 0.13, s * 0.2, s * 0.03); ctx.fill();
  ctx.restore();
}

function drawLanternLight(ctx, run, geo) {
  const c = cellCenter(geo, run.player.px, run.player.py);
  const r = geo.cell * (run.lantern + 0.7);
  ctx.save();
  ctx.beginPath();
  ctx.rect(geo.ox - 14, geo.oy - 14, geo.cell * run.maze.cols + 28, geo.cell * run.maze.rows + 28);
  ctx.clip();
  const warm = ctx.createRadialGradient(c.x, c.y, geo.cell * 0.4, c.x, c.y, r);
  warm.addColorStop(0, 'rgba(255,190,80,0.20)');
  warm.addColorStop(0.7, 'rgba(255,160,60,0.06)');
  warm.addColorStop(1, 'rgba(255,150,50,0)');
  ctx.fillStyle = warm;
  ctx.fillRect(geo.ox - 14, geo.oy - 14, geo.cell * run.maze.cols + 28, geo.cell * run.maze.rows + 28);
  const dark = ctx.createRadialGradient(c.x, c.y, r * 0.72, c.x, c.y, r * 1.85);
  dark.addColorStop(0, 'rgba(5,8,20,0)');
  dark.addColorStop(1, 'rgba(5,8,20,0.42)');
  ctx.fillStyle = dark;
  ctx.fillRect(geo.ox - 14, geo.oy - 14, geo.cell * run.maze.cols + 28, geo.cell * run.maze.rows + 28);
  ctx.restore();
}

export function drawMaze(ctx, run, now) {
  const geo = mazeGeometry(run.maze);
  // Garden bed frame.
  ctx.fillStyle = '#0d1a30';
  roundRect(ctx, geo.ox - 16, geo.oy - 16, geo.cell * run.maze.cols + 32, geo.cell * run.maze.rows + 32, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();
  drawFloors(ctx, run, geo);
  // Start stone.
  const start = cellCenter(geo, run.maze.start.x, run.maze.start.y);
  ctx.fillStyle = 'rgba(20,184,166,0.85)';
  ctx.beginPath(); ctx.arc(start.x, start.y, geo.cell * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#063f39';
  ctx.font = 'bold ' + Math.max(10, geo.cell * 0.26) + 'px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('IN', start.x, start.y + 1);
  drawHedges(ctx, run, geo);
  // Chalk marks the keeper left on wrong turns.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = Math.max(2.5, geo.cell * 0.07); ctx.lineCap = 'round';
  for (const k of run.chalk) {
    const [cx, cy] = k.split(',').map(Number);
    const c = cellCenter(geo, cx, cy);
    const r = geo.cell * 0.2;
    ctx.beginPath();
    ctx.moveTo(c.x - r, c.y - r); ctx.lineTo(c.x + r, c.y + r);
    ctx.moveTo(c.x + r, c.y - r); ctx.lineTo(c.x - r, c.y + r);
    ctx.stroke();
  }
  // Click-to-move route dots, only where the map is already explored.
  ctx.fillStyle = 'rgba(255,215,94,0.9)';
  for (const step of run.path) {
    if (!run.explored.has(cellKey(step.x, step.y))) continue;
    const c = cellCenter(geo, step.x, step.y);
    ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(3, geo.cell * 0.09), 0, Math.PI * 2); ctx.fill();
  }
  for (const gate of run.maze.gates) {
    if (run.explored.has(cellKey(gate.a.x, gate.a.y)) || run.explored.has(cellKey(gate.b.x, gate.b.y))) {
      drawGate(ctx, run, geo, gate);
    }
  }
  for (const e of run.maze.embers) {
    if (!e.taken && run.explored.has(cellKey(e.x, e.y))) {
      const c = cellCenter(geo, e.x, e.y);
      drawEmber(ctx, c.x, c.y, geo.cell, now, e.x * 3 + e.y);
    }
  }
  for (const k of run.maze.keys) {
    if (!k.taken && run.explored.has(cellKey(k.x, k.y))) {
      const c = cellCenter(geo, k.x, k.y);
      drawKey(ctx, c.x, c.y, geo.cell, now);
    }
  }
  for (const o of run.maze.oils) {
    if (!o.taken && run.explored.has(cellKey(o.x, o.y))) {
      const c = cellCenter(geo, o.x, o.y);
      drawOilFlask(ctx, c.x, c.y, geo.cell, now);
    }
  }
  drawExitArch(ctx, run, geo, now);
  for (const s of run.maze.sentries) {
    if (run.explored.has(cellKey(s.x, s.y))) drawSentry(ctx, run, geo, s, now);
  }
  drawKeeper(ctx, run, geo, now);
  // Pickup sparkles.
  for (const pt of run.particles) {
    const c = cellCenter(geo, pt.x, pt.y);
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.colour;
    ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(2, geo.cell * 0.07), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawLanternLight(ctx, run, geo);
  return geo;
}
