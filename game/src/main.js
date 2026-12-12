// Emberwick entry point: owns the run, the screen flow and the frame loop.
// Screens: title -> intro -> play <-> pause -> complete -> next / victory.
import { cellKey } from './config.js';
import { LEVELS } from './levels.js';
import { createRun, startLevel, updatePlay, routeTo, finishLevel } from './state.js';
import { drawMaze, mazeGeometry } from './render.js';
import { drawBackdrop, drawTitleBar, drawPanel, drawMessage } from './hud.js';
import { drawTitle, drawIntro, drawPause, drawLevelComplete, drawVictory } from './screens.js';
import { attachInput } from './input.js';
import { ensureAudio, setMuted, playEvent } from './audio.js';
import { applyShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261212;
const run = createRun(seed);
startLevel(run, 0);

function newGame() {
  const fresh = createRun(run.seed);
  Object.assign(run, fresh);
  startLevel(run, 0);
  run.screen = 'intro';
}

function togglePause() {
  if (run.screen === 'play') run.screen = 'pause';
  else if (run.screen === 'pause') run.screen = 'play';
}

function toggleMute() {
  run.muted = !run.muted;
  setMuted(run.muted);
}

function confirm() {
  ensureAudio();
  if (run.screen === 'title') newGame();
  else if (run.screen === 'intro') run.screen = 'play';
  else if (run.screen === 'complete') advance();
  else if (run.screen === 'victory') { newGame(); }
  else if (run.screen === 'pause') run.screen = 'play';
}

function advance() {
  if (run.levelIndex >= LEVELS.length - 1) {
    run.screen = 'victory';
    playEvent('win');
  } else {
    startLevel(run, run.levelIndex + 1);
    run.screen = 'intro';
    playEvent('level');
  }
}

function restartGarden() {
  if (!['play', 'pause'].includes(run.screen)) return;
  // Hand back this garden's embers so totals stay honest.
  run.embersFound -= run.maze.embers.filter((e) => e.taken).length;
  run.embersTotal -= run.maze.embers.length;
  run.totalScore -= run.levelScore;
  const index = run.levelIndex;
  startLevel(run, index);
  run.screen = 'play';
}

function handleButton(id) {
  ensureAudio();
  if (id === 'start' || id === 'again') newGame();
  else if (id === 'begin') run.screen = 'play';
  else if (id === 'next') advance();
  else if (id === 'pause') togglePause();
  else if (id === 'restart') restartGarden();
  else if (id === 'mute') toggleMute();
}

attachInput(canvas, {
  onDirection(dir) {
    ensureAudio();
    run.heldDir = dir;
    if (dir && run.screen === 'play') run.path = [];
  },
  onChalk() {
    if (run.screen !== 'play') return;
    const k = cellKey(run.player.x, run.player.y);
    if (run.chalk.has(k)) run.chalk.delete(k); else run.chalk.add(k);
    playEvent('chalk');
  },
  onPause: togglePause,
  onRestart: restartGarden,
  onMute: toggleMute,
  onConfirm: confirm,
  onClick(x, y) {
    ensureAudio();
    for (const b of run.buttons) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        handleButton(b.id);
        return;
      }
    }
    if (run.screen !== 'play') { confirm(); return; }
    const geo = mazeGeometry(run.maze);
    const cx = Math.floor((x - geo.ox) / geo.cell);
    const cy = Math.floor((y - geo.oy) / geo.cell);
    if (cx >= 0 && cy >= 0 && cx < run.maze.cols && cy < run.maze.rows) {
      routeTo(run, cx, cy);
    }
  },
});

const shot = params.get('shot');
if (shot) applyShotScene(run, shot);

let last = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  if (!run.frozen) {
    run.now += dt;
    if (run.screen === 'play') {
      const events = updatePlay(run, dt);
      for (const ev of events) {
        if (ev === 'exit') {
          finishLevel(run);
          run.screen = 'complete';
          playEvent('win');
        } else {
          playEvent(ev);
        }
      }
    } else {
      for (const pt of run.particles) pt.life -= dt;
      run.particles = run.particles.filter((pt) => pt.life > 0);
    }
  }
  run.buttons = [];
  drawBackdrop(ctx, run.now);
  drawTitleBar(ctx, run);
  drawMaze(ctx, run, run.now);
  drawPanel(ctx, run);
  drawMessage(ctx, run);
  if (run.screen === 'title') drawTitle(ctx, run);
  else if (run.screen === 'intro') drawIntro(ctx, run);
  else if (run.screen === 'pause') drawPause(ctx, run);
  else if (run.screen === 'complete') drawLevelComplete(ctx, run);
  else if (run.screen === 'victory') drawVictory(ctx, run);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
