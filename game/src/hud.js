// Title bar and side panel: the timed, counted run in big readable type —
// TIME, STEPS, LEVEL, KEYS, EMBERS, SCORE — plus map, legend and buttons.
import { STAGE_W, PANEL_X, PANEL_W, PALETTE } from './config.js';
import { LEVELS } from './levels.js';
import { formatTime, exploredShare } from './state.js';
import { drawMinimap } from './minimap.js';
import { roundRect } from './render.js';

export function drawBackdrop(ctx, now) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#0e1830');
  grad.addColorStop(0.6, PALETTE.night);
  grad.addColorStop(1, PALETTE.nightDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE_W, 720);
  // Fireflies drifting over the night garden.
  for (let i = 0; i < 42; i++) {
    const fx = (i * 173 + Math.sin(now * 0.4 + i) * 26 + 1280) % 1280;
    const fy = 40 + ((i * 97) % 640) + Math.cos(now * 0.3 + i * 1.7) * 12;
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(now * 0.9 + i * 2.3));
    ctx.fillStyle = '#ffd75e';
    ctx.beginPath(); ctx.arc(fx, fy, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawTitleBar(ctx, run) {
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = '34px Georgia, serif';
  ctx.fillText('✦', 30, 40);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 36px Georgia, serif';
  ctx.fillText('EMBERWICK', 66, 40);
  ctx.fillStyle = '#9db4d8';
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText('relight the sunken garden — find the green EXIT arch', 318, 42);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 21px Arial, sans-serif';
  const label = run.level
    ? 'Garden ' + (run.levelIndex + 1) + ' of ' + LEVELS.length + ' · ' + run.level.name
    : LEVELS.length + ' gardens await';
  ctx.fillText(label, 1250, 40);
}

function statBox(ctx, x, y, w, label, value, colour) {
  ctx.fillStyle = '#0d1830';
  roundRect(ctx, x, y, w, 66, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8fa8cc';
  ctx.font = 'bold 14px Arial, sans-serif';
  ctx.fillText(label, x + w / 2, y + 17);
  ctx.fillStyle = colour;
  ctx.font = 'bold 31px Arial, sans-serif';
  ctx.fillText(value, x + w / 2, y + 46);
}

export function drawButton(ctx, run, id, x, y, w, h, label, primary = false) {
  run.buttons.push({ id, x, y, w, h });
  ctx.fillStyle = primary ? '#b45309' : '#1b2a4d';
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = primary ? PALETTE.amber : PALETTE.panelEdge;
  ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = primary ? '#fff7e0' : PALETTE.cream;
  ctx.font = 'bold 17px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
}

export function drawPanel(ctx, run) {
  const x = PANEL_X, w = PANEL_W;
  ctx.fillStyle = 'rgba(16,27,51,0.92)';
  roundRect(ctx, x, 84, w, 612, 16); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; ctx.stroke();
  const embersLeft = run.maze.embers.filter((e) => !e.taken).length;
  const embersGot = run.maze.embers.length - embersLeft;
  statBox(ctx, x + 16, 100, 158, '⏱ TIME', formatTime(run.levelTime), PALETTE.cream);
  statBox(ctx, x + 188, 100, 158, '👣 STEPS', String(run.levelSteps), PALETTE.cream);
  statBox(ctx, x + 16, 176, 102, 'LEVEL', (run.levelIndex + 1) + '/' + LEVELS.length, PALETTE.exit);
  statBox(ctx, x + 130, 176, 102, '🔑 KEYS', String(run.keysHeld), PALETTE.gold);
  statBox(ctx, x + 244, 176, 102, '🔥 EMBERS', embersGot + '/' + run.maze.embers.length, PALETTE.amber);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8fa8cc';
  ctx.font = 'bold 14px Arial, sans-serif';
  ctx.fillText('SCORE', x + 18, 266);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillText(run.totalScore.toLocaleString('en-US'), x + 92, 267);
  ctx.fillStyle = '#8fa8cc';
  ctx.font = 'bold 14px Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('PAR ' + formatTime(run.parSeconds), x + w - 18, 266);
  // Explored share bar: the map filling, as a number too.
  const share = exploredShare(run);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fa8cc';
  ctx.font = 'bold 14px Arial, sans-serif';
  ctx.fillText('MAP EXPLORED  ' + Math.round(share * 100) + '%', x + 18, 296);
  ctx.fillStyle = '#0d1830';
  roundRect(ctx, x + 18, 308, w - 36, 14, 7); ctx.fill();
  ctx.fillStyle = '#14b8a6';
  if (share > 0.01) { roundRect(ctx, x + 18, 308, Math.max(14, (w - 36) * share), 14, 7); ctx.fill(); }
  ctx.fillStyle = '#8fa8cc';
  ctx.font = 'bold 14px Arial, sans-serif';
  ctx.fillText('GARDEN MAP — fills as you walk', x + 18, 342);
  drawMinimap(ctx, run, x + 16, 354, w - 32, 184);
  // Legend in plain words.
  ctx.font = '15px Arial, sans-serif';
  const legend = [
    ['#ffb43a', 'you, the lantern keeper'],
    ['#5ef2b8', 'EXIT arch — reach it'],
    ['#ffd75e', 'brass key / locked gate'],
    ['#ff4d6d', 'sentry — caught costs +10s'],
  ];
  legend.forEach(([colour, text], i) => {
    const ly = 554 + i * 22;
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(x + 28, ly, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9d8f2';
    ctx.textAlign = 'left';
    ctx.fillText(text, x + 44, ly + 1);
  });
  drawButton(ctx, run, 'pause', x + 16, 672 - 34, 102, 40, run.screen === 'pause' ? '▶ Resume' : '❚❚ Pause');
  drawButton(ctx, run, 'restart', x + 130, 672 - 34, 102, 40, '↺ Restart');
  drawButton(ctx, run, 'mute', x + 244, 672 - 34, 102, 40, run.muted ? '🔇 Muted' : '🔊 Sound');
}

export function drawMessage(ctx, run) {
  if (!run.message || run.now > run.messageUntil) return;
  ctx.font = 'bold 21px Arial, sans-serif';
  const w = ctx.measureText(run.message).width + 44;
  const x = 26 + (846 - w) / 2;
  ctx.fillStyle = 'rgba(10,18,38,0.88)';
  roundRect(ctx, x, 640, w, 44, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.amber; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PALETTE.cream;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(run.message, x + w / 2, 663);
}
