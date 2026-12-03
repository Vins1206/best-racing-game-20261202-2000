// One racing car: arcade physics with a real drift. The car has a heading,
// a forward speed and a sideways slide; asphalt grips the slide away,
// grass does not, and the handbrake trades grip for yaw on purpose.
// The same step drives the player and the AI, so nobody cheats.

import { CAR, TRACK } from './config.js';

export function createCar(driver, track, start) {
  const car = {
    driver,
    x: start.x,
    y: start.y,
    angle: start.angle,
    speed: 0,
    slide: 0,
    boost: 0,
    steer: 0,
    throttle: 0,
    brake: 0,
    handbrake: false,
    offTrack: false,
    drifting: false,
    trackIndex: start.index,
    // Race bookkeeping, filled in by world.js.
    lap: 1,
    progress: 0,
    totalProgress: 0,
    checkpoints: 0,
    finished: false,
    finishTime: 0,
    lapStart: 0,
    lastLapMs: 0,
    bestLapMs: 0,
    lapTimes: [],
    wrongWay: 0,
    lastIndex: start.index,
  };

  function step(dt, track) {
    const wasDrifting = car.drifting;
    const onGrass = car.offTrack;
    // Steering bites harder at low speed, less at full speed; the handbrake
    // adds yaw so a fast car can be thrown sideways into a corner.
    const speedFactor = Math.min(1, Math.abs(car.speed) / 130);
    const steerAuthority = 1 - 0.45 * Math.min(1, Math.abs(car.speed) / CAR.maxSpeed);
    const yawRate = car.steer * CAR.steerRate * speedFactor * steerAuthority
      + (car.handbrake ? car.steer * CAR.driftYaw * speedFactor : 0);
    car.angle += yawRate * dt * Math.sign(car.speed || 1);

    // Forward drive.
    if (car.throttle > 0) car.speed += CAR.accel * car.throttle * dt;
    if (car.brake > 0) {
      if (car.speed > 5) car.speed -= CAR.brake * car.brake * dt;
      else car.speed -= CAR.reverseAccel * car.brake * dt;
    }
    car.speed -= car.speed * (CAR.drag / CAR.maxSpeed) * dt;
    if (onGrass) car.speed -= Math.sign(car.speed) * CAR.offTrackDrag * dt;
    // The boost lets the car run past its top speed while it lasts.
    const topSpeed = CAR.maxSpeed + car.boost;
    if (car.speed > topSpeed) car.speed = topSpeed;
    if (car.speed < -CAR.maxReverse) car.speed = -CAR.maxReverse;
    if (Math.abs(car.speed) < 4 && car.throttle === 0 && car.brake === 0) car.speed = 0;

    // Slide: hard steering at speed, or the handbrake, throws the tail out.
    const slideKick = car.handbrake
      ? 260 * car.steer * speedFactor
      : 90 * car.steer * speedFactor * speedFactor;
    car.slide += slideKick * dt;
    const grip = car.handbrake
      ? CAR.driftGrip
      : onGrass ? CAR.offTrackGrip : CAR.grip;
    car.slide -= car.slide * Math.min(1, grip * dt);
    if (Math.abs(car.slide) > 240) car.slide = 240 * Math.sign(car.slide);
    car.drifting = Math.abs(car.slide) > 55 && Math.abs(car.speed) > 140;
    // Drift exit: the slide catching pays back as a burst of speed.
    if (wasDrifting && !car.drifting && Math.abs(car.speed) > 180) {
      car.boost = CAR.driftBoost;
    }
    car.boost = Math.max(0, car.boost - CAR.boostDecay * dt);

    const forwardX = Math.cos(car.angle);
    const forwardY = Math.sin(car.angle);
    const sideX = -forwardY;
    const sideY = forwardX;
    car.x += (forwardX * car.speed + sideX * car.slide) * dt;
    car.y += (forwardY * car.speed + sideY * car.slide) * dt;

    // Track limits: past the edge the car is pushed back with a scrape,
    // not stopped dead - a wall rub costs speed, not the race.
    const near = track.nearest(car.x, car.y, car.trackIndex);
    car.trackIndex = near.index;
    car.offTrack = near.distance > TRACK.halfWidth;
    const limit = TRACK.halfWidth + 14;
    if (near.distance > limit) {
      const px = track.pointAt(near.index)[0];
      const py = track.pointAt(near.index)[1];
      const dx = car.x - px;
      const dy = car.y - py;
      const len = Math.hypot(dx, dy) || 1;
      const over = near.distance - limit;
      car.x -= (dx / len) * over;
      car.y -= (dy / len) * over;
      car.speed *= 0.82;
      car.slide *= 0.5;
      car.scraped = true;
    } else {
      car.scraped = false;
    }
    return near;
  }

  function place(x, y, angle, index) {
    car.x = x;
    car.y = y;
    car.angle = angle;
    car.trackIndex = index;
    car.lastIndex = index;
    car.speed = 0;
    car.slide = 0;
    car.boost = 0;
  }

  return { car, step, place };
}
