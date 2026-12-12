// Full-screen moments over the garden: title with how to play, garden intro
// banners, pause, level-complete tally and the final victory rating.
import { PALETTE } from './config.js';
import { LEVELS } from './levels.js';
import { formatTime, starRating } from './state.js';
import { roundRect } from './render.js';
import { drawButton } from './hud.js';

function veil(ctx, alpha = 0.62) {
  ctx.fillStyle = 'rgba(5,9,20,' + alpha + ')';
  ctx.fillRect(0, 0, 1280, 720);
}

function card(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(13,24,48,0.96)';
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = PALETTE.amber; ctx.lineWidth = 2.5; ctx.stroke();
}

function centred(ctx, text, y, font, colour) {
  ctx.fillStyle = colour;
  ctx.font = font;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 640, y);
}

export function drawTitle(ctx, run) {
  veil(ctx, 0.45);
  card(ctx, 290, 96, 700, 528);
  centred(ctx, '✦  E M B E R W I C K  ✦', 162, 'bold 58px Georgia, serif', PALETTE.cream);
  centred(ctx, 'Relight the Sunken Garden', 214, 'italic 28px Georgia, serif', PALETTE.amber);
  centred(ctx, 'Six hedge mazes have gone dark. You are the lantern keeper:', 262, '20px Georgia, serif', '#c9d8f2');
  centred(ctx, 'walk each maze, gather its embers, and reach the green EXIT arch', 290, '20px Georgia, serif', '#c9d8f2');
  centred(ctx, 'before the sentries catch you. Your map fills as you explore.', 318, '20px Georgia, serif', '#c9d8f2');
  const rows = [
    ['WASD / ↑←↓→', 'walk the paths'],
    ['Click a path', 'route there automatically'],
    ['SPACE', 'chalk-mark a wrong turn'],
    ['P pause · R restart · M mute', ''],
    ['🔑 keys open brass gates', '🔥 embers score 100'],
    ['● rose sentries patrol', 'caught = back to last gate, +10s'],
  ];
  rows.forEach(([left, right], i) => {
    const y = 354 + i * 32;
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 19px Arial, sans-serif';
    ctx.fillText(left, 622, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#c9d8f2';
    ctx.font = '19px Arial, sans-serif';
    ctx.fillText(right, 646, y);
  });
  drawButton(ctx, run, 'start', 490, 548, 300, 56, '▶  Light the lantern', true);
}

export function drawIntro(ctx, run) {
  veil(ctx, 0.5);
  card(ctx, 340, 238, 600, 244);
  centred(ctx, 'GARDEN ' + (run.levelIndex + 1) + ' OF ' + LEVELS.length, 286, 'bold 17px Arial, sans-serif', '#8fa8cc');
  centred(ctx, run.level.name, 330, 'bold 44px Georgia, serif', PALETTE.cream);
  centred(ctx, run.level.intro, 380, '19px Georgia, serif', '#c9d8f2');
  centred(ctx, 'Par time ' + formatTime(run.parSeconds) + ' · ' + run.maze.embers.length + ' embers hidden', 414, '17px Arial, sans-serif', PALETTE.amber);
  drawButton(ctx, run, 'begin', 515, 436, 250, 48, '▶  Enter the maze', true);
}

export function drawPause(ctx, run) {
  veil(ctx, 0.55);
  card(ctx, 440, 252, 400, 216);
  centred(ctx, 'Paused', 306, 'bold 42px Georgia, serif', PALETTE.cream);
  centred(ctx, 'The garden holds its breath.', 350, '18px Georgia, serif', '#c9d8f2');
  drawButton(ctx, run, 'pause', 515, 384, 250, 50, '▶  Resume', true);
}

export function drawLevelComplete(ctx, run) {
  veil(ctx, 0.5);
  card(ctx, 365, 196, 550, 328);
  centred(ctx, '✦ Garden relit ✦', 252, 'bold 42px Georgia, serif', PALETTE.exit);
  const got = run.maze.embers.filter((e) => e.taken).length;
  const lines = [
    ['Time', formatTime(run.levelTime) + '  (par ' + formatTime(run.parSeconds) + ')'],
    ['Steps', String(run.levelSteps)],
    ['Embers', got + ' of ' + run.maze.embers.length],
    ['Garden bonus', '+' + run.lastBonus.base + (run.lastBonus.speed ? '   speed bonus +' + run.lastBonus.speed : '')],
    ['Total score', run.totalScore.toLocaleString('en-US')],
  ];
  lines.forEach(([label, value], i) => {
    const y = 306 + i * 36;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8fa8cc'; ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText(label, 600, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.cream; ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText(value, 624, y);
  });
  const last = run.levelIndex >= LEVELS.length - 1;
  drawButton(ctx, run, 'next', 490, 462, 300, 52, last ? '▶  See the dawn' : '▶  Next garden', true);
}

export function drawVictory(ctx, run) {
  veil(ctx, 0.42);
  card(ctx, 315, 110, 650, 500);
  centred(ctx, '☀  The Garden Blooms Again  ☀', 176, 'bold 42px Georgia, serif', PALETTE.gold);
  centred(ctx, 'Every brazier relit. The keeper walks out into dawn.', 222, '20px Georgia, serif', '#c9d8f2');
  const stars = starRating(run);
  centred(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), 282, '64px Arial, sans-serif', PALETTE.amber);
  const lines = [
    ['Total time', formatTime(run.totalTime)],
    ['Total steps', String(run.totalSteps)],
    ['Embers gathered', run.embersFound + ' of ' + run.embersTotal],
    ['Sentry catches', String(run.catches)],
    ['FINAL SCORE', run.totalScore.toLocaleString('en-US')],
  ];
  lines.forEach(([label, value], i) => {
    const y = 348 + i * 40;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8fa8cc'; ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText(label, 612, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = i === lines.length - 1 ? PALETTE.gold : PALETTE.cream;
    ctx.font = 'bold ' + (i === lines.length - 1 ? 28 : 21) + 'px Arial, sans-serif';
    ctx.fillText(value, 636, y);
  });
  drawButton(ctx, run, 'again', 490, 556 - 26, 300, 54, '↺  Play again', true);
}
