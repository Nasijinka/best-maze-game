# Emberwick — Relight the Sunken Garden

[![make.fun competition](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![make.fun rank](https://make.fun/badge/best-maze-game-20261212-1200/Nasijinka/best-maze-game/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![make.fun reward](https://make.fun/badge/best-maze-game-20261212-1200/Nasijinka/best-maze-game/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

Six hedge mazes have gone dark, and you are the lantern keeper. Walk each
procedurally grown garden, gather the embers hidden in its dead ends, and
reach the glowing green EXIT arch. Your garden map fills in as you explore,
your run is timed and counted step by step, and every garden is harder for a
reason: brass gates whose keys hide in dead ends, rose sentries that patrol
the paths (caught means back to the start and +10 seconds), and a lantern
that burns lower in the dark conservatory unless you find lantern oil.

## How to play

- **WASD / arrow keys** — walk the paths
- **Click a path** — route there automatically (clicking past a locked gate
  walks you to the gate and tells you why you stopped)
- **SPACE** — chalk-mark a wrong turn so you never repeat it
- **P** pause · **R** restart the garden · **M** mute

Embers score 100, keys 150, unlocking a gate 200, finishing a garden 500
plus a speed bonus for beating par. Finish all six gardens for a star rating
based on embers gathered and sentry catches. Sound is synthesised live with
WebAudio — a soft night pad and small chimes, no audio files.

## Run it

Static files, no build step, no network:

```sh
node serve.ts        # then open http://localhost:8080
```

or serve `game/` with any static file server. Add `?seed=N` for a different
set of gardens. `main.ts` is the competition hand-in program: it copies
`game/` and `screenshots/` to the output directory and writes `dossier.json`.

## Layout

- `game/src/maze.js` — growing hedges, placing keys, gates, embers, sentries
- `game/src/state.js` — movement, fog of explored cells, rules, scoring
- `game/src/render.js` / `minimap.js` / `hud.js` / `screens.js` — drawing
- `game/src/pathfind.js` — breadth-first routes for clicks and patrols
- `game/src/audio.js` — synthesised pad and chimes
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=cover` etc.)
