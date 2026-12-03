// One race car: position, heading, speed and the arcade physics that make it
// feel like driving — grip on asphalt, sliding on grass, drift on the handbrake.

import { centreline, nearestSample, lateralOffset, HALF_WIDTH } from './track.js';

export const CAR_LENGTH = 44;
export const CAR_WIDTH = 22;

export function makeCar({ x, y, angle, color, name, isPlayer }) {
  return {
    x, y, angle, speed: 0,
    color, name, isPlayer: !!isPlayer,
    sample: 0, offTrack: false, lateral: 0,
    drift: 0,           // sideways slide amount, for smoke + skid marks
    laps: 0, gate: 0,   // gates passed this lap, in order
    finished: false, finishTime: 0,
    totalProgress: 0,   // lap * loop length + progress, for positions
    lapStart: 0, lastLap: 0, bestLap: 0,
    flash: 0,           // bump flash timer
  };
}

// Place a car on the grid: staggered slots just behind the finish line.
export function placeOnGrid(car, slot) {
  const i = (centreline.count - 8 - slot * 6 + centreline.count) % centreline.count;
  const p = centreline.pts[i];
  const t = centreline.tangent[i];
  const side = slot % 2 === 0 ? -34 : 34;
  car.x = p[0] - t[1] * side;
  car.y = p[1] + t[0] * side;
  car.angle = Math.atan2(t[1], t[0]);
  car.sample = i;
  car.speed = 0;
}

export function updateCar(car, input, dt) {
  const onGrass = car.offTrack;
  const grip = onGrass ? 0.45 : 1;
  const maxSpeed = onGrass ? 230 : 560;
  const accel = input.up ? 430 * grip : 0;
  const braking = input.down ? 620 : 0;
  const drag = 0.35 + (input.down ? 0.4 : 0);

  // Steering bites harder at speed, less when crawling; handbrake breaks the
  // rear loose so the car slides through tight corners.
  const steerAuthority = Math.min(1, Math.abs(car.speed) / 140);
  const steerRate = 2.9 * steerAuthority * (car.drift > 0.4 ? 1.35 : 1);
  if (input.left) car.angle -= steerRate * dt * Math.sign(car.speed || 1);
  if (input.right) car.angle += steerRate * dt * Math.sign(car.speed || 1);

  let target = car.speed + accel * dt - braking * dt * Math.sign(car.speed || 1);
  if (!input.up && !input.down) target -= car.speed * drag * dt;
  if (input.down && car.speed <= 4) target = Math.max(target, -140); // reverse
  if (target > maxSpeed) target = maxSpeed;
  if (target < -150) target = -150;
  car.speed = target;

  // Drift: handbrake + steering keeps the heading but slides the car sideways.
  const wantDrift = input.handbrake && Math.abs(car.speed) > 180 && (input.left || input.right);
  car.drift += ((wantDrift ? 1 : 0) - car.drift) * Math.min(1, dt * 6);
  const slide = car.drift * 0.55;
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  const px = -fy; // perpendicular
  const py = fx;
  const steerSlide = (input.left ? -1 : input.right ? 1 : 0) * slide * Math.abs(car.speed) * 0.35;
  car.x += (fx * car.speed + px * steerSlide) * dt;
  car.y += (fy * car.speed + py * steerSlide) * dt;

  // Track position: nearest sample, lateral offset, on/off the asphalt.
  const near = nearestSample(car.x, car.y, car.sample);
  car.sample = near.index;
  car.lateral = lateralOffset(car.x, car.y, near.index);
  car.offTrack = Math.abs(car.lateral) > HALF_WIDTH - 6;

  // Soft walls: the cliffs push the car back instead of letting it leave.
  if (Math.abs(car.lateral) > HALF_WIDTH + 90) {
    const p = centreline.pts[car.sample];
    const t = centreline.tangent[car.sample];
    const nx = -t[1] * Math.sign(car.lateral);
    const ny = t[0] * Math.sign(car.lateral);
    car.x = p[0] + nx * (HALF_WIDTH + 88);
    car.y = p[1] + ny * (HALF_WIDTH + 88);
    car.speed *= 0.55;
    car.flash = 0.25;
  }
  if (car.flash > 0) car.flash -= dt;
}

// Circle push-apart for two cars that touch, with a small speed exchange.
export function collideCars(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = 46;
  if (d === 0 || d >= min) return;
  const push = (min - d) / 2;
  const nx = dx / d;
  const ny = dy / d;
  a.x -= nx * push; a.y -= ny * push;
  b.x += nx * push; b.y += ny * push;
  const swap = (a.speed - b.speed) * 0.25;
  a.speed -= swap; b.speed += swap;
  a.flash = 0.2; b.flash = 0.2;
}
