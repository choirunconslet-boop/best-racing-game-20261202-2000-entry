// Everything the eye sees: the grass, the asphalt ribbon with its curbs and
// start line, the cars, skid marks, dust and the minimap. The camera follows
// the player, north-up, so the track reads at a glance.

import { centreline, TRACK_WIDTH, HALF_WIDTH, WORLD } from './track.js';
import { CAR_LENGTH, CAR_WIDTH } from './car.js';

// --- static scenery, drawn once to an offscreen canvas ----------------------
const GRASS_W = 3300;
const GRASS_H = 2100;
let grassCanvas = null;

function seededRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildGrass() {
  const c = document.createElement('canvas');
  c.width = GRASS_W; c.height = GRASS_H;
  const g = c.getContext('2d');
  g.fillStyle = '#4a8a3f';
  g.fillRect(0, 0, GRASS_W, GRASS_H);
  const rnd = seededRandom(20261202);
  // Mottled grass patches.
  for (let i = 0; i < 900; i++) {
    const x = rnd() * GRASS_W;
    const y = rnd() * GRASS_H;
    const r = 12 + rnd() * 46;
    g.fillStyle = rnd() > 0.5 ? 'rgba(58,110,48,0.35)' : 'rgba(96,150,70,0.30)';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  // Sandy beach along the bottom edge (the coast the circuit is named for).
  g.fillStyle = '#d9c48a';
  g.fillRect(0, GRASS_H - 90, GRASS_W, 90);
  g.fillStyle = '#7fb8d9';
  g.fillRect(0, GRASS_H - 34, GRASS_W, 34);
  g.fillStyle = 'rgba(255,255,255,0.5)';
  for (let x = 0; x < GRASS_W; x += 130) {
    g.beginPath(); g.arc(x + rnd() * 40, GRASS_H - 34, 10 + rnd() * 14, 0, Math.PI); g.fill();
  }
  // Tree clusters and tyre stacks, kept clear of the track.
  const nearTrack = (x, y) => {
    for (let i = 0; i < centreline.count; i += 8) {
      const p = centreline.pts[i];
      if (Math.hypot(p[0] - x, p[1] - y) < HALF_WIDTH + 70) return true;
    }
    return false;
  };
  for (let i = 0; i < 260; i++) {
    const x = 60 + rnd() * (GRASS_W - 120);
    const y = 60 + rnd() * (GRASS_H - 220);
    if (nearTrack(x, y)) continue;
    if (rnd() > 0.82) {
      // Tyre stack.
      g.fillStyle = '#22262b';
      g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#3a3f46';
      g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill();
    } else {
      // Pine tree: shadow, canopy, trunk.
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.beginPath(); g.arc(x + 5, y + 6, 16, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2c6b2f';
      g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#3f8a42';
      g.beginPath(); g.arc(x - 4, y - 4, 9, 0, Math.PI * 2); g.fill();
    }
  }
  // Grandstand block beside the start straight.
  g.fillStyle = '#5b6068';
  g.fillRect(560, 1840, 420, 60);
  g.fillStyle = '#e8e4d8';
  for (let r = 0; r < 3; r++) g.fillRect(570 + r * 4, 1848 + r * 16, 400 - r * 8, 10);
  g.fillStyle = '#ff5a2a';
  g.font = '900 26px sans-serif';
  g.fillText('EMBER COAST', 600, 1930);
  grassCanvas = c;
}

function trackPath(g) {
  g.beginPath();
  g.moveTo(centreline.pts[0][0], centreline.pts[0][1]);
  for (let i = 1; i < centreline.count; i++) g.lineTo(centreline.pts[i][0], centreline.pts[i][1]);
  g.closePath();
}

function drawTrack(g) {
  // Asphalt ribbon.
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.strokeStyle = '#3c3f45';
  g.lineWidth = TRACK_WIDTH;
  trackPath(g); g.stroke();
  // Red/white curbs on the outer edge.
  g.strokeStyle = '#d8d4c8';
  g.lineWidth = TRACK_WIDTH + 14;
  trackPath(g); g.stroke();
  g.strokeStyle = '#3c3f45';
  g.lineWidth = TRACK_WIDTH + 2;
  trackPath(g); g.stroke();
  // Centre dashed line.
  g.strokeStyle = 'rgba(240,238,228,0.85)';
  g.lineWidth = 4;
  g.setLineDash([26, 30]);
  trackPath(g); g.stroke();
  g.setLineDash([]);
  // Edge lines.
  g.strokeStyle = 'rgba(255,255,255,0.55)';
  g.lineWidth = 3;
  for (const off of [-HALF_WIDTH + 8, HALF_WIDTH - 8]) {
    g.beginPath();
    for (let i = 0; i <= centreline.count; i++) {
      const idx = i % centreline.count;
      const p = centreline.pts[idx];
      const t = centreline.tangent[idx];
      const x = p[0] - t[1] * off;
      const y = p[1] + t[0] * off;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  }
  drawStartLine(g);
}

function drawStartLine(g) {
  const p = centreline.pts[0];
  const t = centreline.tangent[0];
  const nx = -t[1];
  const ny = t[0];
  const rows = 2;
  const cols = 8;
  const cellW = TRACK_WIDTH / cols;
  const cellH = 9;
  for (let r = 0; r < rows; r++) {
    for (let cIdx = 0; cIdx < cols; cIdx++) {
      const on = (r + cIdx) % 2 === 0;
      g.fillStyle = on ? '#111' : '#fff';
      const cx = p[0] + t[0] * (r * cellH - 9) + nx * (-HALF_WIDTH + cIdx * cellW);
      const cy = p[1] + t[1] * (r * cellH - 9) + ny * (-HALF_WIDTH + cIdx * cellW);
      g.save();
      g.translate(cx, cy);
      g.rotate(Math.atan2(t[1], t[0]));
      g.fillRect(0, 0, cellH, cellW);
      g.restore();
    }
  }
}

// --- cars -------------------------------------------------------------------
function drawCar(g, car) {
  g.save();
  g.translate(car.x, car.y);
  g.rotate(car.angle);
  if (car.flash > 0) g.globalAlpha = 0.55 + 0.45 * Math.sin(car.flash * 40);
  // Shadow.
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.beginPath(); g.roundRect(-CAR_LENGTH / 2 + 3, -CAR_WIDTH / 2 + 4, CAR_LENGTH, CAR_WIDTH, 7); g.fill();
  // Body.
  g.fillStyle = car.color;
  g.beginPath(); g.roundRect(-CAR_LENGTH / 2, -CAR_WIDTH / 2, CAR_LENGTH, CAR_WIDTH, 7); g.fill();
  // Nose stripe + cockpit.
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.fillRect(2, -CAR_WIDTH / 2 + 3, 5, CAR_WIDTH - 6);
  g.fillStyle = '#1b222c';
  g.beginPath(); g.roundRect(-6, -CAR_WIDTH / 2 + 4, 14, CAR_WIDTH - 8, 4); g.fill();
  // Wheels.
  g.fillStyle = '#14171b';
  for (const [wx, wy] of [[-14, -CAR_WIDTH / 2 - 2], [12, -CAR_WIDTH / 2 - 2], [-14, CAR_WIDTH / 2 - 2], [12, CAR_WIDTH / 2 - 2]]) {
    g.fillRect(wx, wy, 10, 5);
  }
  // Number on the roof for rivals.
  if (!car.isPlayer) {
    g.fillStyle = '#fff';
    g.font = '900 11px sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(car.name.replace(/\D/g, '') || '•', 0, 0);
  }
  g.restore();
}

// --- particles ---------------------------------------------------------------
export function makeParticles() {
  return { skids: [], dust: [] };
}

export function addSkid(particles, car) {
  if (Math.abs(car.speed) < 120) return;
  const back = 16;
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  for (const side of [-1, 1]) {
    particles.skids.push({
      x: car.x - fx * back - fy * side * 9,
      y: car.y - fy * back + fx * side * 9,
      a: 0.5,
    });
  }
  if (particles.skids.length > 500) particles.skids.splice(0, particles.skids.length - 500);
}

export function addDust(particles, car) {
  particles.dust.push({ x: car.x, y: car.y, r: 4 + Math.random() * 5, a: 0.6 });
  if (particles.dust.length > 120) particles.dust.shift();
}

// --- main frame ---------------------------------------------------------------
export function drawFrame(ctx, race, player, particles) {
  if (!grassCanvas) buildGrass();
  const W = 1280;
  const H = 720;
  const camX = Math.max(W / 2, Math.min(GRASS_W - W / 2, player.x));
  const camY = Math.max(H / 2, Math.min(GRASS_H - H / 2, player.y));
  const ox = camX - W / 2;
  const oy = camY - H / 2;
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  ctx.translate(-ox, -oy);
  ctx.drawImage(grassCanvas, 0, 0);
  drawTrack(ctx);
  // Skid marks.
  for (const s of particles.skids) {
    ctx.fillStyle = `rgba(20,20,22,${s.a})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, 3, 0, Math.PI * 2); ctx.fill();
  }
  // Cars, rivals first so the player draws on top.
  for (const car of race.cars) if (!car.isPlayer) drawCar(ctx, car);
  drawCar(ctx, player);
  // Dust puffs.
  for (const d of particles.dust) {
    ctx.fillStyle = `rgba(214,196,150,${d.a})`;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Speed vignette: the faster you go, the more the edges rush.
  const rush = Math.min(1, Math.abs(player.speed) / 560);
  if (rush > 0.55) {
    const grad = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.75);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${(rush - 0.55) * 0.7})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }
}

// --- minimap ------------------------------------------------------------------
export function drawMinimap(canvas, race, player) {
  const g = canvas.getContext('2d');
  const sx = canvas.width / (WORLD.maxX - WORLD.minX);
  const sy = canvas.height / (WORLD.maxY - WORLD.minY);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.strokeStyle = '#e8e4d8';
  g.lineWidth = 5;
  g.beginPath();
  for (let i = 0; i <= centreline.count; i += 4) {
    const p = centreline.pts[i % centreline.count];
    const x = (p[0] - WORLD.minX) * sx;
    const y = (p[1] - WORLD.minY) * sy;
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
  g.stroke();
  for (const car of race.cars) {
    g.fillStyle = car.isPlayer ? '#ffd23e' : car.color;
    g.beginPath();
    g.arc((car.x - WORLD.minX) * sx, (car.y - WORLD.minY) * sy, car.isPlayer ? 5 : 4, 0, Math.PI * 2);
    g.fill();
  }
}
