// Keyboard and mouse: WASD/arrows to walk, click a path to route there,
// SPACE chalks a mark, P pauses, R restarts the garden, M mutes.
import { DIR } from './config.js';

const KEY_DIRS = {
  ArrowUp: DIR.north, KeyW: DIR.north,
  ArrowRight: DIR.east, KeyD: DIR.east,
  ArrowDown: DIR.south, KeyS: DIR.south,
  ArrowLeft: DIR.west, KeyA: DIR.west,
};

export function attachInput(canvas, handlers) {
  const held = [];
  window.addEventListener('keydown', (ev) => {
    if (KEY_DIRS[ev.code]) {
      ev.preventDefault();
      if (!held.includes(ev.code)) held.push(ev.code);
      handlers.onDirection(KEY_DIRS[ev.code]);
    } else if (ev.code === 'Space') { ev.preventDefault(); handlers.onChalk(); }
    else if (ev.code === 'KeyP' || ev.code === 'Escape') handlers.onPause();
    else if (ev.code === 'KeyR') handlers.onRestart();
    else if (ev.code === 'KeyM') handlers.onMute();
    else if (ev.code === 'Enter') handlers.onConfirm();
  });
  window.addEventListener('keyup', (ev) => {
    const i = held.indexOf(ev.code);
    if (i >= 0) held.splice(i, 1);
    const last = held[held.length - 1];
    handlers.onDirection(last ? KEY_DIRS[last] : null);
  });
  canvas.addEventListener('pointerdown', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * (canvas.width / rect.width);
    const y = (ev.clientY - rect.top) * (canvas.height / rect.height);
    handlers.onClick(x, y);
  });
}
