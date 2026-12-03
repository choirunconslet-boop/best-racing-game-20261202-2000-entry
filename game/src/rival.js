// The rival drivers: each follows the racing line a little ahead of its nose,
// braking for corners by how sharp the road gets, with a touch of rubber-band
// so the field stays close for the whole race.

import { centreline, curvatureAhead, lateralOffset } from './track.js';

export function makeRival(car, skill) {
  // skill: 0.86 rookie .. 1.0 pro. Each rival holds its own line offset so
  // they spread across the track instead of queuing nose to tail.
  return { car, skill, lane: (Math.random() * 2 - 1) * 44, targetSpeed: 0 };
}

export function driveRival(rival, playerProgress, dt) {
  const car = rival.car;
  const look = 34; // samples ahead to aim at
  const ahead = (car.sample + look) % centreline.count;
  const p = centreline.pts[ahead];
  const t = centreline.tangent[ahead];
  // Aim at the racing line: centreline shifted to this rival's lane, pulled
  // toward the inside of the coming corner.
  const curve = curvatureAhead(car.sample, 30);
  const lane = rival.lane - Math.max(-1, Math.min(1, curve * 2.2)) * 30;
  const tx = p[0] - t[1] * lane;
  const ty = p[1] + t[0] * lane;
  const wantAngle = Math.atan2(ty - car.y, tx - car.x);
  let diff = wantAngle - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;

  // Corner speed: the sharper the bend ahead, the earlier the rival lifts.
  const bend = Math.abs(curvatureAhead(car.sample, 40));
  let cornerSpeed = 560;
  if (bend > 0.12) cornerSpeed = 430;
  if (bend > 0.28) cornerSpeed = 330;
  if (bend > 0.5) cornerSpeed = 250;
  if (bend > 0.8) cornerSpeed = 195;

  // Rubber-band: a rival far behind the player finds a little extra pace, a
  // rival far ahead eases off, so the pack never strings out.
  const gap = playerProgress - car.totalProgress;
  let band = 1;
  if (gap > 700) band = 1.07;
  else if (gap > 350) band = 1.03;
  else if (gap < -700) band = 0.94;
  else if (gap < -350) band = 0.97;

  rival.targetSpeed = Math.min(560, cornerSpeed * rival.skill * band);
  const input = {
    up: car.speed < rival.targetSpeed,
    down: car.speed > rival.targetSpeed + 25,
    left: diff < -0.05,
    right: diff > 0.05,
    handbrake: false,
  };
  return input;
}

// Keep a rival from wandering off the asphalt: if it strays wide, steer it
// back toward the centreline instead of letting it cut the grass forever.
export function keepRivalOnTrack(rival) {
  const car = rival.car;
  if (Math.abs(car.lateral) > 60) rival.lane = -Math.sign(car.lateral) * 20;
}
