// Ember Coast Grand Prix — boot, input, the game loop and the screens.
// Wires track + cars + rivals + race state + rendering + sound together.

import { centreline } from './track.js';
import { makeCar, updateCar, collideCars } from './car.js';
import { makeRival, driveRival, keepRivalOnTrack } from './rival.js';
import { makeRace, startRace, updateLaps, updateRaceProgress, playerPosition, raceIsOver, formatTime, TOTAL_LAPS } from './race.js';
import { drawFrame, drawMinimap, makeParticles, addSkid, addDust } from './render.js';
import { initAudio, updateEngine, countdownBeeps, finishFanfare, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hud = document.getElementById('hud');
const menuEl = document.getElementById('menu');
const resultsEl = document.getElementById('results');

const RIVALS = [
  { name: 'Mara 07', color: '#8e44ad' },
  { name: 'Juno 12', color: '#1abc9c' },
  { name: 'Kip 23', color: '#e67e22' },
];

const state = {
  playerColor: '#e63b2e',
  difficulty: 'rookie',
  keys: {},
  particles: makeParticles(),
  race: null,
  rivals: [],
  player: null,
  lastTime: 0,
  fanfarePlayed: false,
};

function buildCars() {
  const player = makeCar({ x: 0, y: 0, angle: 0, color: state.playerColor, name: 'You', isPlayer: true });
  const cars = [player];
  const rivals = RIVALS.map((r) => {
    const car = makeCar({ x: 0, y: 0, angle: 0, color: r.color, name: r.name, isPlayer: false });
    cars.push(car);
    return makeRival(car, state.difficulty === 'pro' ? 0.97 + Math.random() * 0.03 : 0.84 + Math.random() * 0.05);
  });
  return { player, cars, rivals };
}

function newRace() {
  const { player, cars, rivals } = buildCars();
  state.player = player;
  state.rivals = rivals;
  state.race = makeRace(cars);
  state.particles = makeParticles();
  state.fanfarePlayed = false;
  startRace(state.race);
  menuEl.classList.add('hidden');
  resultsEl.classList.add('hidden');
  hud.classList.remove('hidden');
  initAudio();
}

// --- input --------------------------------------------------------------------
const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'handbrake',
};

window.addEventListener('keydown', (e) => {
  if (KEYMAP[e.code]) {
    state.keys[KEYMAP[e.code]] = true;
    e.preventDefault();
  }
  if (e.code === 'KeyR' && state.race && state.race.phase !== 'menu') newRace();
  if (e.code === 'KeyM') setMuted(!isMuted());
  if (e.code === 'Enter' && state.race && state.race.phase === 'menu') newRace();
});
window.addEventListener('keyup', (e) => {
  if (KEYMAP[e.code]) state.keys[KEYMAP[e.code]] = false;
});

document.querySelectorAll('.swatch').forEach((b) => {
  b.addEventListener('click', () => {
    document.querySelectorAll('.swatch').forEach((x) => x.classList.remove('selected'));
    b.classList.add('selected');
    state.playerColor = b.dataset.color;
  });
});
document.querySelectorAll('.seg-btn').forEach((b) => {
  b.addEventListener('click', () => {
    document.querySelectorAll('.seg-btn').forEach((x) => x.classList.remove('selected'));
    b.classList.add('selected');
    state.difficulty = b.dataset.diff;
  });
});
document.getElementById('start-btn').addEventListener('click', newRace);
document.getElementById('again-btn').addEventListener('click', newRace);

// --- HUD ----------------------------------------------------------------------
const el = (id) => document.getElementById(id);
const minimap = document.getElementById('minimap');

function updateHud() {
  const race = state.race;
  const player = state.player;
  const speedKmh = Math.round(Math.abs(player.speed) * 0.42);
  el('hud-speed').textContent = String(speedKmh);
  el('hud-lap').textContent = `LAP ${Math.min(player.laps + 1, TOTAL_LAPS)}/${TOTAL_LAPS}`;
  el('hud-pos').textContent = `POS ${playerPosition(race)}/${race.cars.length}`;
  el('hud-time').textContent = formatTime(race.time);
  el('hud-best').textContent = `BEST ${formatTime(player.bestLap)}`;
  let msg = '';
  if (race.phase === 'countdown') {
    const step = Math.ceil(race.countdown);
    msg = step > 3 ? 'READY' : String(step);
    if (race.countdown <= 0.6) msg = 'GO!';
  } else if (race.time < race.messageUntil) {
    msg = race.message;
  }
  el('hud-msg').textContent = msg;
  drawMinimap(minimap, race, player);
}

function showResults() {
  const race = state.race;
  const player = state.player;
  const pos = playerPosition(race);
  el('results-title').textContent = pos === 1 ? 'YOU WIN!' : `P${pos} — RACE OVER`;
  el('results-sub').textContent = `Total ${formatTime(player.finishTime)} · Best lap ${formatTime(player.bestLap)}`;
  const rows = [...race.cars]
    .sort((a, b) => (a.finishTime || Infinity) - (b.finishTime || Infinity))
    .map((car, i) => {
      const time = car.finished ? formatTime(car.finishTime) : 'DNF';
      return `<tr class="${car.isPlayer ? 'me' : ''}"><td>${i + 1}</td><td>${car.name}</td><td>${time}</td></tr>`;
    })
    .join('');
  el('standings').innerHTML = rows;
  resultsEl.classList.remove('hidden');
  if (!state.fanfarePlayed) { finishFanfare(); state.fanfarePlayed = true; }
}

// --- loop ---------------------------------------------------------------------
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - state.lastTime) / 1000 || 0.016);
  state.lastTime = now;
  const race = state.race;
  if (!race || race.phase === 'menu') {
    // Menu backdrop: slow orbit around the circuit so the title screen shows
    // the track instead of a blank canvas.
    if (!race) {
      state.race = makeRace([]);
      const { player } = buildCars();
      state.player = player;
      player.x = centreline.pts[400][0];
      player.y = centreline.pts[400][1];
      player.sample = 400;
    }
    drawFrame(ctx, { cars: [] }, state.player, state.particles);
    return;
  }

  if (race.phase === 'countdown') {
    race.countdown -= dt;
    const step = Math.ceil(race.countdown);
    if (step !== race.countStep && step >= 0) {
      race.countStep = step;
      countdownBeeps(step);
    }
    if (race.countdown <= 0) {
      race.phase = 'racing';
      race.time = 0;
      for (const car of race.cars) car.lapStart = 0;
    }
  } else if (race.phase === 'racing') {
    race.time += dt;
    // Player.
    const player = state.player;
    const prevSample = player.sample;
    updateCar(player, state.keys, dt);
    updateLaps(race, player, race.time, prevSample);
    if (player.drift > 0.4) addSkid(state.particles, player);
    if (player.offTrack && Math.abs(player.speed) > 100) addDust(state.particles, player);
    // Rivals.
    for (const rival of state.rivals) {
      const car = rival.car;
      if (car.finished) continue;
      const prev = car.sample;
      const input = driveRival(rival, player.totalProgress, dt);
      updateCar(car, input, dt);
      keepRivalOnTrack(rival);
      updateLaps(race, car, race.time, prev);
      if (car.drift > 0.4) addSkid(state.particles, car);
    }
    // Bumps.
    for (let i = 0; i < race.cars.length; i++) {
      for (let j = i + 1; j < race.cars.length; j++) {
        collideCars(race.cars[i], race.cars[j]);
      }
    }
    updateRaceProgress(race);
    if (raceIsOver(race)) {
      race.phase = 'finished';
      showResults();
    }
  }
  updateEngine(state.player.speed, race.phase === 'racing');
  updateHud();
  drawFrame(ctx, race, state.player, state.particles);
  // Fade skid marks and dust.
  for (const s of state.particles.skids) s.a *= 0.998;
  for (const d of state.particles.dust) { d.a *= 0.94; d.r += 0.4; }
}

// Test hooks for the headless play-test: read-only state, no gameplay effect.
window.__ember = {
  state,
  start: newRace,
  press: (key, down) => { state.keys[key] = down; },
};

requestAnimationFrame(frame);
