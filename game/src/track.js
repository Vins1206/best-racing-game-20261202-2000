// The circuit: a closed Catmull-Rom centreline sampled into points, plus
// every query the cars need - nearest point, distance from the centreline,
// curvature ahead, and the start/finish line. No drawing here.

import { FIELD, TRACK, TRACK_POINTS } from './config.js';

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

function sampleCentreline(points, perSegment) {
  const out = [];
  const n = points.length;
  for (let i = 0; i < n; i += 1) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    for (let k = 0; k < perSegment; k += 1) {
      out.push(catmullRom(p0, p1, p2, p3, k / perSegment));
    }
  }
  return out;
}

export function createTrack() {
  const pts = sampleCentreline(TRACK_POINTS, 24);
  const n = pts.length;
  // Cumulative distance along the loop, and heading per sample.
  const dist = new Array(n + 1).fill(0);
  const heading = new Array(n).fill(0);
  const curvature = new Array(n).fill(0);
  for (let i = 0; i < n; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    dist[i + 1] = dist[i] + Math.hypot(b[0] - a[0], b[1] - a[1]);
    heading[i] = Math.atan2(b[1] - a[1], b[0] - a[0]);
  }
  const totalLength = dist[n];
  for (let i = 0; i < n; i += 1) {
    const prev = heading[(i - 1 + n) % n];
    const next = heading[(i + 1) % n];
    let d = next - prev;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    const seg = Math.max(1, dist[i + 1] - dist[i]);
    curvature[i] = d / seg;
  }

  // Start/finish sits on the bottom straight, at the first control point.
  const startIndex = 0;

  function wrapIndex(i) {
    return ((i % n) + n) % n;
  }

  // Nearest sample to (x, y), searching a window around a hint index so a
  // car never snaps to the far side of the loop. Returns index + distance.
  function nearest(x, y, hint) {
    let best = hint;
    let bestD = Infinity;
    const span = 16;
    for (let k = -span; k <= span; k += 1) {
      const i = wrapIndex(hint + k);
      const dx = pts[i][0] - x;
      const dy = pts[i][1] - y;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return { index: best, distance: Math.sqrt(bestD) };
  }

  // Signed lateral offset from the centreline at sample i: positive is left
  // of the direction of travel.
  function lateral(x, y, i) {
    const h = heading[i];
    const dx = x - pts[i][0];
    const dy = y - pts[i][1];
    return -dx * Math.sin(h) + dy * Math.cos(h);
  }

  // Curvature a given distance ahead of sample i (the AI's braking cue).
  function curvatureAhead(i, aheadPx) {
    let ahead = i;
    let travelled = 0;
    let worst = 0;
    while (travelled < aheadPx) {
      const step = Math.max(1, dist[ahead + 1] - dist[ahead]);
      travelled += step;
      ahead = wrapIndex(ahead + 1);
      worst = Math.max(worst, Math.abs(curvature[ahead]));
    }
    return worst;
  }

  function pointAt(i) {
    return pts[wrapIndex(i)];
  }

  return {
    pts,
    n,
    totalLength,
    dist,
    heading,
    curvature,
    startIndex,
    halfWidth: TRACK.halfWidth,
    nearest,
    lateral,
    curvatureAhead,
    pointAt,
    wrapIndex,
    isCorner: (i) => Math.abs(curvature[wrapIndex(i)]) > TRACK.cornerCurvature,
  };
}

// Static scenery that never moves: trees, rocks and tyre stacks placed off
// the track, seeded so every run paints the same circuit.
export function createScenery(random) {
  const track = createTrack();
  const trees = [];
  const rocks = [];
  const stacks = [];
  let guard = 0;
  while (trees.length < 46 && guard < 900) {
    guard += 1;
    const x = 30 + random() * (FIELD.width - 60);
    const y = 30 + random() * (FIELD.height - 60);
    const near = track.nearest(x, y, 0);
    if (near.distance < TRACK.halfWidth + 52) continue;
    // Keep the start/finish straight clear for the grandstand.
    if (y > 560 && x > 240 && x < 1080) continue;
    trees.push({ x, y, r: 9 + random() * 9, shade: random() });
  }
  guard = 0;
  while (rocks.length < 18 && guard < 500) {
    guard += 1;
    const x = 30 + random() * (FIELD.width - 60);
    const y = 30 + random() * (FIELD.height - 60);
    const near = track.nearest(x, y, 0);
    if (near.distance < TRACK.halfWidth + 26) continue;
    rocks.push({ x, y, r: 4 + random() * 6 });
  }
  // Tyre stacks guard the outside of the hairpin and the bowl.
  for (const [x, y] of [[1168, 400], [1172, 470], [108, 360], [118, 480], [640, 180]]) {
    stacks.push({ x, y });
  }
  return { trees, rocks, stacks };
}
