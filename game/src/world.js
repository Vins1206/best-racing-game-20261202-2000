// The race itself: grid, countdown, laps, positions, timers, car-to-car
// bumps, skid marks and particles. It owns no pixels and no keys - the
// renderer and the input feed it, and main.js drives it.

import { CAR, DRIVERS, RACE } from './config.js';
import { createCar } from './car.js';
import { createAi } from './ai.js';

export const PHASE_TITLE = 'title';
export const PHASE_COUNTDOWN = 'countdown';
export const PHASE_RACE = 'race';
export const PHASE_PAUSED = 'paused';
export const PHASE_FINISHED = 'finished';

const CHECKPOINT_FRACTIONS = [0.25, 0.5, 0.75];

export function createWorld(track, random) {
  const cars = [];
  const ais = [];
  const particles = [];
  const skids = [];
  let phase = PHASE_TITLE;
  let countdown = 0;
  let countdownStep = -1;
  let raceMs = 0;
  let message = '';
  let messageUntil = 0;
  let results = null;

  function gridSpot(slot) {
    // Two-by-two on the bottom straight, facing right along the track.
    const start = track.pointAt(track.startIndex);
    const heading = track.heading[track.startIndex];
    const row = Math.floor(slot / 2);
    const col = slot % 2;
    const back = 46 * row + 10;
    const side = (col === 0 ? -1 : 1) * 19;
    const x = start[0] - Math.cos(heading) * back + -Math.sin(heading) * side;
    const y = start[1] - Math.sin(heading) * back + Math.cos(heading) * side;
    return { x, y, angle: heading, index: track.startIndex };
  }

  function reset() {
    cars.length = 0;
    ais.length = 0;
    particles.length = 0;
    skids.length = 0;
    results = null;
    raceMs = 0;
    message = '';
    DRIVERS.forEach((driver, slot) => {
      const spot = gridSpot(slot);
      const built = createCar(driver, track, spot);
      const car = built.car;
      car.lapStart = 0;
      cars.push(built);
      if (!driver.player) ais.push({ driver, ai: createAi(driver, track), car });
    });
    phase = PHASE_TITLE;
    countdown = 0;
    countdownStep = -1;
  }

  function playerCar() {
    return cars[0].car;
  }

  function showMessage(text, ms) {
    message = text;
    messageUntil = raceMs + ms;
  }

  function startCountdown(audio) {
    phase = PHASE_COUNTDOWN;
    countdown = RACE.countdownSeconds;
    countdownStep = RACE.countdownSeconds;
    if (audio) audio.countdown(false);
  }

  function advanceLap(car, nowMs) {
    const lapMs = nowMs - car.lapStart;
    car.lapTimes.push(lapMs);
    car.lastLapMs = lapMs;
    if (car.bestLapMs === 0 || lapMs < car.bestLapMs) car.bestLapMs = lapMs;
    car.lapStart = nowMs;
  }

  // Progress along the loop, in pixels, for ranking and lap detection.
  function updateProgress(car, nowMs, audio) {
    if (car.finished) return;
    const idx = car.trackIndex;
    const prev = car.lastIndex;
    let delta = idx - prev;
    const n = track.n;
    if (delta > n / 2) delta -= n;
    if (delta < -n / 2) delta += n;
    // A car moves at most a few samples per step: clamp the jump so
    // cutting across the infield can never teleport progress forward.
    if (delta > 10) delta = 10;
    if (delta < -10) delta = -10;
    // The fraction of the lap covered by the index movement, in pixels.
    const seg = track.totalLength / n;
    car.progress += delta * seg;
    car.lastIndex = idx;
    // Wrong way: progress shrinking for a while.
    if (delta < 0) car.wrongWay += 1;
    else car.wrongWay = Math.max(0, car.wrongWay - 2);
    // Checkpoints in order, then the line.
    const frac = car.progress / track.totalLength;
    if (car.checkpoints < CHECKPOINT_FRACTIONS.length
      && frac >= CHECKPOINT_FRACTIONS[car.checkpoints]) {
      car.checkpoints += 1;
    }
    if (frac >= 1 && car.checkpoints >= CHECKPOINT_FRACTIONS.length) {
      car.progress -= track.totalLength;
      car.checkpoints = 0;
      if (car.lap < RACE.laps) {
        car.lap += 1;
        advanceLap(car, nowMs);
        if (car.driver.player) {
          if (audio) audio.checkpoint();
          showMessage(car.lap === RACE.laps ? 'FINAL LAP!' : `LAP ${car.lap}/${RACE.laps}`, 1800);
        }
      } else {
        car.lap = RACE.laps;
        car.finished = true;
        car.finishTime = nowMs;
        advanceLap(car, nowMs);
      }
    }
    car.totalProgress = (car.lap - 1) * track.totalLength + car.progress;
  }

  function positions() {
    return [...cars.map((c) => c.car)].sort((a, b) => {
      if (a.finished && !b.finished) return -1;
      if (!a.finished && b.finished) return 1;
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      return b.totalProgress - a.totalProgress;
    });
  }

  function playerPosition() {
    return positions().indexOf(playerCar()) + 1;
  }

  function bumpCars() {
    for (let i = 0; i < cars.length; i += 1) {
      for (let j = i + 1; j < cars.length; j += 1) {
        const a = cars[i].car;
        const b = cars[j].car;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = 30;
        if (d > 0.01 && d < min) {
          const push = (min - d) / 2;
          const nx = dx / d;
          const ny = dy / d;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
          const swap = a.speed;
          a.speed = a.speed * 0.6 + b.speed * 0.4;
          b.speed = b.speed * 0.6 + swap * 0.4;
        }
      }
    }
  }

  function spawnParticles(car, dt) {
    if (car.drifting && Math.abs(car.speed) > 120) {
      for (let k = 0; k < 2; k += 1) {
        particles.push({
          x: car.x - Math.cos(car.angle) * 16 + (random() - 0.5) * 14,
          y: car.y - Math.sin(car.angle) * 16 + (random() - 0.5) * 14,
          vx: (random() - 0.5) * 30,
          vy: (random() - 0.5) * 30,
          life: 0.55,
          max: 0.55,
          kind: 'smoke',
        });
      }
      skids.push({
        x: car.x, y: car.y, angle: car.angle, life: 5,
      });
      if (skids.length > 240) skids.splice(0, skids.length - 240);
    } else if (car.offTrack && Math.abs(car.speed) > 90) {
      particles.push({
        x: car.x, y: car.y, vx: (random() - 0.5) * 50, vy: (random() - 0.5) * 50,
        life: 0.4, max: 0.4, kind: 'dust',
      });
    }
    if (car.scraped) {
      particles.push({
        x: car.x, y: car.y, vx: (random() - 0.5) * 120, vy: (random() - 0.5) * 120,
        life: 0.3, max: 0.3, kind: 'spark',
      });
    }
  }

  function step(dt, input, audio) {
    if (phase === PHASE_COUNTDOWN) {
      countdown -= dt;
      const stepNow = Math.ceil(countdown);
      if (stepNow !== countdownStep && stepNow > 0) {
        countdownStep = stepNow;
        if (audio) audio.countdown(false);
      }
      if (countdown <= 0) {
        phase = PHASE_RACE;
        cars.forEach((c) => { c.car.lapStart = 0; });
        if (audio) audio.countdown(true);
        showMessage('GO!', 1200);
      }
      return;
    }
    if (phase !== PHASE_RACE) return;
    raceMs += dt * 1000;
    const player = playerCar();
    const controls = input.read(player);
    player.steer = controls.steer;
    player.throttle = controls.throttle;
    player.brake = controls.brake;
    player.handbrake = controls.handbrake;
    ais.forEach(({ ai, car }) => ai.drive(car, dt, player.totalProgress));
    cars.forEach(({ car, step: carStep }) => {
      carStep(dt, track);
      updateProgress(car, raceMs, audio);
      spawnParticles(car, dt);
      if (car.scraped && car.driver.player && audio) audio.scrape();
    });
    bumpCars();
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = skids.length - 1; i >= 0; i -= 1) {
      skids[i].life -= dt;
      if (skids[i].life <= 0) skids.splice(i, 1);
    }
    if (audio) {
      audio.engine(
        Math.min(1, Math.abs(player.speed) / CAR.maxSpeed),
        player.drifting,
        player.offTrack,
      );
    }
    const order = positions();
    if (order.every((c) => c.finished) || player.finished) {
      phase = PHASE_FINISHED;
      results = order.map((c) => ({
        name: c.driver.name,
        number: c.driver.number,
        color: c.driver.color,
        player: !!c.driver.player,
        finishMs: c.finishTime,
        bestLapMs: c.bestLapMs,
        lapTimes: [...c.lapTimes],
      }));
      if (audio) {
        audio.engineOff();
        audio.fanfare();
      }
    }
  }

  function finishRaceForShot(order) {
    phase = PHASE_FINISHED;
    results = order;
  }

  reset();

  return {
    get phase() { return phase; },
    set phase(value) { phase = value; },
    get cars() { return cars.map((c) => c.car); },
    get particles() { return particles; },
    get skids() { return skids; },
    get countdown() { return countdown; },
    get raceMs() { return raceMs; },
    set raceMs(value) { raceMs = value; },
    get message() { return raceMs < messageUntil ? message : ''; },
    get results() { return results; },
    playerCar,
    playerPosition,
    positions,
    reset,
    startCountdown,
    step,
    finishRaceForShot,
    showMessage,
  };
}
