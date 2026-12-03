// Ember Coast circuit: a closed loop defined by control points, smoothed into a
// dense centreline with Catmull-Rom interpolation. Everything about the track —
// width, curvature, checkpoints, the finish line — derives from that centreline.

export const TRACK_WIDTH = 170;
export const HALF_WIDTH = TRACK_WIDTH / 2;

// Control points of the cliffside circuit: a long start straight, a fast right
// kink, a tight hairpin, an S-curve section and a sweeping final corner.
const CONTROL = [
  [300, 1760], [900, 1780], [1500, 1740], [2050, 1680], [2500, 1520],
  [2820, 1240], [2920, 900], [2820, 600], [2520, 420], [2120, 380],
  [1760, 460], [1520, 700], [1380, 1000], [1150, 1180], [820, 1120],
  [560, 900], [420, 620], [380, 380], [420, 240], [700, 180],
  [1100, 200], [1500, 260], [1900, 300], [2300, 420], [2620, 620],
  [2760, 900], [2700, 1180], [2380, 1380], [2000, 1420], [1700, 1500],
  [1400, 1660], [900, 1720],
];

const SAMPLES_PER_SEGMENT = 24;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Build the dense centreline: points, tangents and cumulative distance.
function buildCentreline() {
  const pts = [];
  const n = CONTROL.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n];
    const p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n];
    const p3 = CONTROL[(i + 2) % n];
    for (let s = 0; s < SAMPLES_PER_SEGMENT; s++) {
      pts.push(catmullRom(p0, p1, p2, p3, s / SAMPLES_PER_SEGMENT));
    }
  }
  const count = pts.length;
  const dist = new Float64Array(count + 1);
  const tangent = [];
  for (let i = 0; i < count; i++) {
    const a = pts[(i - 1 + count) % count];
    const b = pts[(i + 1) % count];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    tangent.push([dx / len, dy / len]);
    if (i > 0) dist[i] = dist[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  dist[count] = dist[count - 1] + Math.hypot(pts[0][0] - pts[count - 1][0], pts[0][1] - pts[count - 1][1]);
  return { pts, tangent, dist, count, length: dist[count] };
}

export const centreline = buildCentreline();

// Checkpoints the driver must pass in order before a lap counts: the finish
// line itself plus gates at one quarter, one half and three quarters.
export const GATES = [0, 0.25, 0.5, 0.75].map((f) => Math.floor(f * centreline.count));

// World bounds, for the grass backdrop and the minimap.
export const WORLD = { minX: 180, minY: 60, maxX: 3120, maxY: 1980 };

// Nearest centreline sample to (x, y), searching outward from a hint index so
// the lookup stays cheap and never jumps across the loop.
export function nearestSample(x, y, hint) {
  const { pts, count } = centreline;
  let best = hint;
  let bestD = Infinity;
  const WINDOW = 60;
  for (let k = -WINDOW; k <= WINDOW; k++) {
    const i = (hint + k + count) % count;
    const dx = pts[i][0] - x;
    const dy = pts[i][1] - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

// Signed lateral offset from the centreline at sample i: positive = left side.
export function lateralOffset(x, y, i) {
  const p = centreline.pts[i];
  const t = centreline.tangent[i];
  return (x - p[0]) * -t[1] + (y - p[1]) * t[0];
}

// Curvature ahead of sample i: the heading change over the next stretch, used
// by rivals to pick a cornering speed and by the HUD to warn of hairpins.
export function curvatureAhead(i, ahead = 26) {
  const { tangent, count } = centreline;
  const a = tangent[i];
  const b = tangent[(i + ahead) % count];
  const cross = a[0] * b[1] - a[1] * b[0];
  const dot = a[0] * b[0] + a[1] * b[1];
  return Math.atan2(cross, dot);
}

// Progress along the loop in pixels, from the finish line.
export function progressAt(i) {
  return centreline.dist[i];
}
