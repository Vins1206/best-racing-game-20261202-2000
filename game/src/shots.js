// Screenshot staging: puts a real race into a chosen moment and paints
// it, so the screenshots are renders of the game's own code, not mock-ups.
// ?shot=start  - cars on the grid under the title, lap 1, 0 km/h
// ?shot=play   - lap 2, mid-field battle on the S-curves, speed up
// ?shot=battle - lap 3, the player diving inside at the hairpin, drifting
// ?shot=finish - the results board after a win

import { PHASE_COUNTDOWN, PHASE_FINISHED, PHASE_RACE, PHASE_TITLE } from './world.js';

function placeOnTrack(world, track, car, fraction, lateralOffset, speed) {
  const index = Math.floor(fraction * track.n) % track.n;
  const [x, y] = track.pointAt(index);
  const h = track.heading[index];
  car.x = x + -Math.sin(h) * lateralOffset;
  car.y = y + Math.cos(h) * lateralOffset;
  car.angle = h;
  car.trackIndex = index;
  car.lastIndex = index;
  car.speed = speed;
  car.slide = 0;
  car.progress = fraction * track.totalLength;
  car.checkpoints = fraction >= 0.75 ? 3 : fraction >= 0.5 ? 2 : fraction >= 0.25 ? 1 : 0;
  car.totalProgress = (car.lap - 1) * track.totalLength + car.progress;
}

export function stageShot(name, world, track) {
  const cars = world.cars;
  const player = cars[0];
  if (name === 'start') {
    world.phase = PHASE_TITLE;
    return { screen: PHASE_TITLE };
  }
  if (name === 'play') {
    world.phase = PHASE_RACE;
    world.raceMs = 13900;
    player.lap = 2;
    player.bestLapMs = 8733;
    // The S-curves sit near fraction 0.50 of the loop - the pack runs
    // nose to tail through them now, a field that stays close.
    placeOnTrack(world, track, player, 0.50, 8, 430);
    placeOnTrack(world, track, cars[1], 0.515, -12, 425);
    placeOnTrack(world, track, cars[2], 0.49, 14, 415);
    placeOnTrack(world, track, cars[3], 0.485, -6, 405);
    cars.forEach((c) => { c.lap = 2; c.totalProgress = track.totalLength + c.progress; });
    player.drifting = true;
    player.slide = 90;
    // Fresh skid marks behind the drifting player, from the real car state.
    for (let k = 1; k <= 8; k += 1) {
      world.skids.push({
        x: player.x - Math.cos(player.angle) * k * 14,
        y: player.y - Math.sin(player.angle) * k * 14,
        angle: player.angle, life: 5,
      });
    }
    return { screen: PHASE_RACE };
  }
  if (name === 'battle') {
    world.phase = PHASE_RACE;
    world.raceMs = 21100;
    player.lap = 3;
    player.bestLapMs = 8733;
    // The hairpin sits near fraction 0.32 of the loop: the player dives
    // inside while the field brakes for it, all four cars in one frame.
    placeOnTrack(world, track, player, 0.33, 16, 230);
    placeOnTrack(world, track, cars[1], 0.34, -10, 225);
    placeOnTrack(world, track, cars[2], 0.325, -16, 220);
    placeOnTrack(world, track, cars[3], 0.315, 10, 215);
    cars.forEach((c) => { c.lap = 3; c.totalProgress = 2 * track.totalLength + c.progress; });
    player.drifting = true;
    player.slide = 120;
    cars[1].drifting = true;
    cars[1].slide = -70;
    world.showMessage('FINAL LAP!', 60000);
    return { screen: PHASE_RACE };
  }
  if (name === 'finish') {
    world.phase = PHASE_FINISHED;
    world.raceMs = 27000;
    player.lap = 3;
    player.finished = true;
    player.bestLapMs = 8733;
    player.lapTimes = [9483, 8750, 8733];
    // The whole field finished lap 3, so the order board reads LAP 3.
    cars.forEach((c) => { c.lap = 3; });
    world.finishRaceForShot([
      { name: 'VINS', number: 12, color: '#e8442e', player: true, bestLapMs: 8733 },
      { name: 'MIRA', number: 7, color: '#2e7fe8', player: false, bestLapMs: 11970 },
      { name: 'KOBO', number: 33, color: '#f2b705', player: false, bestLapMs: 11970 },
      { name: 'SABLE', number: 5, color: '#7d4fd0', player: false, bestLapMs: 12600 },
    ]);
    return { screen: PHASE_FINISHED };
  }
  if (name === 'countdown') {
    world.startCountdown(null);
    return { screen: PHASE_COUNTDOWN };
  }
  return { screen: PHASE_TITLE };
}
