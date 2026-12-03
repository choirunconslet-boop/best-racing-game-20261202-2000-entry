# Ember Coast Grand Prix

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/competitions/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/choirunconslet-boop/best-racing-game-20261202-2000-entry/rank.svg)](https://make.fun/competitions/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/choirunconslet-boop/best-racing-game-20261202-2000-entry/reward.svg)](https://make.fun/competitions/best-racing-game-20261202-2000)

Entry for the make.fun bounty **"Make the best racing game"**
(`best-racing-game-20261202-2000`).

A complete top-down circuit racer that runs offline in a desktop browser from
static files. Three laps around the cliffside Ember Coast circuit against three
rival drivers — brake late into the hairpin, drift the S-curves, and mind the
grass: off the asphalt your car loses grip and speed.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). Pick your car colour and rival difficulty, hit START RACE, and drive:

- **↑ / W** accelerate · **↓ / S** brake / reverse · **← → / A D** steer
- **SPACE** handbrake drift · **R** restart · **M** mute

The HUD shows the lap counter, your position, race time, best lap, a live
speed readout and a minimap. The race is 3 laps; you must pass every
checkpoint gate in order for a lap to count, so corner-cutting never steals a
lap. Finish all 3 laps to see the standings.

## Layout

- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with `vendor/makefun-game.ts`.
- `game/index.html` + `game/style.css` — page shell, HUD and menus.
- `game/src/track.js` — the Ember Coast circuit (Catmull-Rom centreline,
  checkpoints, finish line, curvature).
- `game/src/car.js` — car physics: grip, drift, off-track slowdown, bumps.
- `game/src/rival.js` — rival drivers: racing line, corner speeds,
  rubber-banding so the pack stays close.
- `game/src/race.js` — countdown, laps, positions, timing, finish order.
- `game/src/render.js` — canvas drawing: grass, asphalt, curbs, cars, skids,
  dust, minimap.
- `game/src/audio.js` — synthesised WebAudio engine hum, beeps and fanfare.
- `game/src/main.js` — boot, input, game loop, HUD and screens.
- `screenshots/` — real renders of the game's own code.
