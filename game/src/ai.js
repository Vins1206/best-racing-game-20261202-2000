// The AI drivers: each follows the centreline, brakes for the corner it
// can see ahead, and holds its own line through it. Skill sets the target
// speed and the nerve; a rubber band keeps the field close for a whole
// race instead of spreading out by lap two.

import { CAR } from './config.js';

export function createAi(driver, track) {
  const skill = driver.skill ?? 0.9;
  // Each rival picks a line: inside, centre or outside of the corner.
  const line = (driver.number % 3 - 1) * 13;

  function drive(car, dt, playerProgress) {
    const lookAhead = 60 + Math.abs(car.speed) * 0.55;
    let targetIndex = car.trackIndex;
    let travelled = 0;
    while (travelled < lookAhead) {
      targetIndex = track.wrapIndex(targetIndex + 1);
      travelled += 14;
    }
    const tx = track.pointAt(targetIndex)[0];
    const ty = track.pointAt(targetIndex)[1];
    // Aim at the racing line, offset sideways from the centreline.
    const h = track.heading[targetIndex];
    const aimX = tx + -Math.sin(h) * line;
    const aimY = ty + Math.cos(h) * line;
    const desired = Math.atan2(aimY - car.y, aimX - car.x);
    let diff = desired - car.angle;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    car.steer = Math.max(-1, Math.min(1, diff * 2.4));

    // Brake for the corner ahead: the tighter it is, the slower the entry.
    // The rivals brake later than they used to - they carry real speed
    // through the corners now, so the fight lasts the whole race.
    const curve = track.curvatureAhead(car.trackIndex, 90 + Math.abs(car.speed) * 0.5);
    let targetSpeed = CAR.maxSpeed * (0.66 + 0.32 * skill);
    if (curve > 0.004) targetSpeed = Math.min(targetSpeed, 285);
    if (curve > 0.008) targetSpeed = Math.min(targetSpeed, 220);
    if (curve > 0.013) targetSpeed = Math.min(targetSpeed, 170);
    // Rubber band: a rival a long way behind the player finds a little
    // extra pace; one a long way ahead lifts slightly. The field stays close.
    const gap = playerProgress - car.totalProgress;
    if (gap > 500) targetSpeed *= 1.03;
    else if (gap < -500) targetSpeed *= 0.98;

    if (car.speed < targetSpeed) {
      car.throttle = 1;
      car.brake = 0;
    } else {
      car.throttle = 0;
      car.brake = 0.7;
    }
    car.handbrake = false;
    // A rival that has spun onto the grass steers back to the centreline.
    if (car.offTrack) {
      car.throttle = 0.7;
    }
  }

  return { drive };
}
