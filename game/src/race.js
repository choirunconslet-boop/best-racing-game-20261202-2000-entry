// The race itself: countdown, laps through ordered checkpoints, positions,
// timing and the finish order. One race = 3 laps, 4 cars.

import { centreline, GATES, progressAt } from './track.js';
import { placeOnGrid } from './car.js';

export const TOTAL_LAPS = 3;

export function makeRace(cars) {
  return {
    cars,
    phase: 'menu',      // menu | countdown | racing | finished
    countdown: 0,       // seconds left on the start lights
    countStep: -1,      // last whole second shown
    time: 0,            // race clock
    order: [],          // finish order, car names in order
    message: '', messageUntil: 0,
  };
}

export function startRace(race) {
  race.cars.forEach((car, i) => {
    placeOnGrid(car, i);
    car.laps = 0; car.gate = 1; car.finished = false; car.finishTime = 0;
    car.totalProgress = 0; car.lapStart = 0; car.lastLap = 0; car.bestLap = 0;
  });
  race.phase = 'countdown';
  race.countdown = 3.6;
  race.countStep = -1;
  race.time = 0;
  race.order = [];
  race.message = '';
}

function showMessage(race, text, seconds) {
  race.message = text;
  race.messageUntil = race.time + seconds;
}

// A car crosses the finish line only after passing every gate in order, so
// cutting a corner can never steal a lap. car.gate counts the mid-lap gates
// passed (1 = next gate is the quarter mark); the start line counts as already
// passed on the grid, and a lap closes on the line once all three are done.
export function updateLaps(race, car, now, prevSample) {
  const count = centreline.count;
  const crossed = (gate) => {
    const from = prevSample;
    const to = car.sample;
    if (Math.abs(to - from) > 200 && to > from) return false; // no teleport
    if (to >= from) return from < gate && gate <= to;
    return gate > from || gate <= to; // wrapped past the finish line
  };
  if (car.gate < GATES.length && crossed(GATES[car.gate])) car.gate += 1;
  if (car.gate >= GATES.length && crossed(GATES[0])) {
    car.gate = 1;
    car.laps += 1;
    const lapTime = now - car.lapStart;
    car.lastLap = lapTime;
    if (!car.bestLap || lapTime < car.bestLap) car.bestLap = lapTime;
    car.lapStart = now;
    if (car.laps >= TOTAL_LAPS && !car.finished) {
      car.finished = true;
      car.finishTime = now;
      race.order.push(car.name);
      if (car.isPlayer) showMessage(race, 'FINISH!', 2.5);
    } else if (car.isPlayer) {
      showMessage(race, car.laps === TOTAL_LAPS - 1 ? 'FINAL LAP!' : `LAP ${car.laps + 1}`, 1.6);
    }
  }
}

export function updateRaceProgress(race) {
  for (const car of race.cars) {
    car.totalProgress = car.laps * centreline.length + progressAt(car.sample);
  }
  race.cars.sort((a, b) => b.totalProgress - a.totalProgress);
}

export function playerPosition(race) {
  const player = race.cars.find((c) => c.isPlayer);
  return race.cars.indexOf(player) + 1;
}

export function raceIsOver(race) {
  return race.cars.every((c) => c.finished);
}

export function formatTime(t) {
  if (!t || !isFinite(t)) return '--:--.-';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
