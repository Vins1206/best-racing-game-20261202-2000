// Boot and the one loop: input every frame, the world in fixed 1/60 s
// steps, the renderer painting what is there. Screens: title, countdown,
// race, paused, finished. ?seed=N fixes the scenery; ?shot=start|play|
// battle|finish stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.

import { BEST_KEY, WIN_KEY } from './config.js';
import { createRandom } from './random.js';
import { createTrack, createScenery } from './track.js';
import { createWorld, PHASE_COUNTDOWN, PHASE_FINISHED, PHASE_PAUSED, PHASE_RACE, PHASE_TITLE } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const track = createTrack();
const scenery = createScenery(createRandom(seed));
const world = createWorld(track, createRandom(seed + 7));
const renderer = createRenderer(canvas, track, scenery);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function readWins() {
  try {
    return Number.parseInt(window.localStorage.getItem(WIN_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best lap then lasts this visit only.
  }
}

function saveWins(value) {
  try {
    window.localStorage.setItem(WIN_KEY, String(value));
  } catch {
    // As above.
  }
}

let bestLapMs = readBest();
let wins = readWins();

function runShot(name) {
  const scene = stageShot(name, world, track);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, bestLapMs, wins);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = PHASE_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let savedFinish = false;

  function announce(message) {
    status.textContent = message;
  }

  function startRace() {
    world.reset();
    savedFinish = false;
    screen = PHASE_COUNTDOWN;
    world.startCountdown(audio);
    announce('Get ready. Three lights, then go.');
  }

  function finishRace() {
    screen = PHASE_FINISHED;
    const player = world.playerCar();
    if (player.bestLapMs > 0 && (bestLapMs === 0 || player.bestLapMs < bestLapMs)) {
      bestLapMs = player.bestLapMs;
      saveBest(bestLapMs);
    }
    if (world.playerPosition() === 1) {
      wins += 1;
      saveWins(wins);
    }
    announce(`Race over. You finished ${world.playerPosition()} of 4. Best lap ${player.bestLapMs} ms.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && screen !== PHASE_TITLE) {
      startRace();
      return;
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === PHASE_TITLE || screen === PHASE_FINISHED) startRace();
      else if (screen === PHASE_PAUSED) screen = PHASE_RACE;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === PHASE_RACE) {
        screen = PHASE_PAUSED;
        audio.engineOff();
        announce('Paused.');
      } else if (screen === PHASE_PAUSED) {
        screen = PHASE_RACE;
        announce('Racing.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    const racing = screen === PHASE_RACE || screen === PHASE_COUNTDOWN;
    if (racing) {
      while (accumulator >= STEP && (screen === PHASE_RACE || screen === PHASE_COUNTDOWN)) {
        world.step(STEP, input, audio);
        accumulator -= STEP;
        // The world owns the phase; the screen follows it, so the
        // countdown lights hand over to the race the moment they end.
        if (world.phase === PHASE_RACE && screen === PHASE_COUNTDOWN) {
          screen = PHASE_RACE;
          announce('Go!');
        }
        if (world.phase === PHASE_FINISHED && !savedFinish) {
          savedFinish = true;
          finishRace();
        }
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen, bestLapMs, wins);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === PHASE_RACE) {
      screen = PHASE_PAUSED;
      audio.engineOff();
      announce('Paused.');
    }
  });

  announce('Ember Ridge Grand Prix. Press Space or click to race.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
