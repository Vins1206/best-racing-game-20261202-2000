// Ember Ridge Grand Prix: tuning, the circuit and the four cars.
// One job: every number the rest of the game reads, in one place.

export const FIELD = { width: 1280, height: 720 };

export const RACE = {
  laps: 3,
  cars: 4,
  countdownSeconds: 3,
  // Display speed: 1 px/s of track speed reads as this many km/h.
  kmhPerPxPerSec: 0.55,
};

// The circuit's centreline, clockwise, as control points. The shape is the
// game's signature: a long bottom straight, a tight right-hand hairpin, an
// S through the top, and a wide left-hand bowl back to the straight.
export const TRACK_POINTS = [
  [320, 620], [560, 624], [820, 620], [1000, 612],
  [1120, 580], [1155, 470], [1120, 360], [1040, 290],
  [920, 252], [800, 285], [700, 300], [620, 228],
  [500, 225], [390, 275], [280, 300], [185, 330],
  [135, 430], [150, 540], [215, 600],
];

export const TRACK = {
  halfWidth: 36,
  kerbWidth: 10,
  // Curvature above this marks a corner for kerbs, braking zones and AI.
  cornerCurvature: 0.0045,
};

export const CAR = {
  length: 34,
  width: 18,
  // px/s^2
  accel: 330,
  brake: 480,
  reverseAccel: 180,
  maxSpeed: 470,
  maxReverse: 120,
  // Steering: radians per second at full lock, scaled by speed in car.js.
  steerRate: 2.9,
  // Grip: how fast sideways slide is killed each second on asphalt.
  grip: 7.5,
  offTrackGrip: 2.2,
  offTrackDrag: 380,
  drag: 22,
  // Handbrake: extra yaw and slide while held.
  driftYaw: 1.35,
  driftGrip: 2.4,
  // Drift exit: throwing the car sideways and holding it pays back with a
  // burst of speed as the slide catches - the reward for drifting well.
  driftBoost: 70,
  boostDecay: 90,
};

// The four drivers. The player is always Vins in the ember-red car; the
// rivals each drive differently (see ai.js) and are told apart by colour,
// silhouette and number at a glance.
export const DRIVERS = [
  { name: 'VINS', number: 12, color: '#e8442e', dark: '#8f1d10', player: true },
  { name: 'MIRA', number: 7, color: '#2e7fe8', dark: '#123f7d', skill: 0.97 },
  { name: 'KOBO', number: 33, color: '#f2b705', dark: '#8a6500', skill: 0.92 },
  { name: 'SABLE', number: 5, color: '#7d4fd0', dark: '#3f2272', skill: 0.88 },
];

export const BEST_KEY = 'ember-ridge-best-lap-v1';
export const WIN_KEY = 'ember-ridge-wins-v1';
