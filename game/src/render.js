// Drawing only: the circuit, the cars and every screen, from the world's
// state. The 1280x720 circuit is painted whole, so one screenshot shows
// the track, the cars, the lap counter, the speed and the finish line.

import { CAR, FIELD, RACE, TRACK } from './config.js';
import { PHASE_COUNTDOWN, PHASE_FINISHED, PHASE_PAUSED, PHASE_RACE, PHASE_TITLE } from './world.js';

const GRASS_A = '#3f8f3a';
const GRASS_B = '#378233';
const ASPHALT = '#3a3d42';
const EDGE = '#f5f2e8';

function ordinal(n) {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

function formatMs(ms) {
  if (!ms || ms <= 0) return '--:--.---';
  const total = Math.floor(ms);
  const minutes = Math.floor(total / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const millis = total % 1000;
  return `${minutes}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas, track, scenery) {
  const ctx = canvas.getContext('2d');
  const trackPath = new Path2D();
  track.pts.forEach(([x, y], i) => {
    if (i === 0) trackPath.moveTo(x, y);
    else trackPath.lineTo(x, y);
  });
  trackPath.closePath();

  // Kerb ticks, precomputed on the outside of each corner.
  const kerbs = [];
  for (let i = 0; i < track.n; i += 6) {
    if (!track.isCorner(i)) continue;
    const [x, y] = track.pointAt(i);
    const h = track.heading[i];
    kerbs.push({ x, y, h, red: (i / 6) % 2 === 0 });
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }

  function drawGrass() {
    ctx.fillStyle = GRASS_A;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Mowing stripes.
    ctx.fillStyle = GRASS_B;
    for (let y = 0; y < FIELD.height; y += 96) {
      if ((y / 96) % 2 === 0) ctx.fillRect(0, y, FIELD.width, 48);
    }
    // Dirt runoff outside the bowl and the hairpin.
    ctx.fillStyle = '#8a6b42';
    ctx.beginPath();
    ctx.ellipse(170, 430, 66, 92, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(1120, 430, 60, 88, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawScenery() {
    for (const rock of scenery.rocks) {
      ctx.fillStyle = '#9a9a94';
      ctx.beginPath();
      ctx.arc(rock.x, rock.y, rock.r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const tree of scenery.trees) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.arc(tree.x + 3, tree.y + 4, tree.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tree.shade > 0.5 ? '#2c6b28' : '#35802f';
      ctx.beginPath();
      ctx.arc(tree.x, tree.y, tree.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4da244';
      ctx.beginPath();
      ctx.arc(tree.x - tree.r * 0.25, tree.y - tree.r * 0.25, tree.r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const stack of scenery.stacks) {
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(stack.x, stack.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8e8e8';
      ctx.beginPath();
      ctx.arc(stack.x, stack.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Grandstand along the start straight.
    ctx.fillStyle = '#5b6068';
    roundRect(ctx, 430, 668, 420, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#dfe3e8';
    for (let x = 440; x < 840; x += 18) ctx.fillRect(x, 676, 10, 18);
    ctx.fillStyle = '#e8442e';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EMBER RIDGE GRANDSTAND', 640, 664);
  }

  function drawTrack() {
    // Asphalt band.
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = ASPHALT;
    ctx.lineWidth = TRACK.halfWidth * 2;
    ctx.stroke(trackPath);
    // Edge lines.
    ctx.strokeStyle = EDGE;
    ctx.lineWidth = 3;
    ctx.stroke(trackPath);
    ctx.strokeStyle = ASPHALT;
    ctx.lineWidth = TRACK.halfWidth * 2 - 6;
    ctx.stroke(trackPath);
    // Centre dashes.
    ctx.strokeStyle = 'rgba(245,242,232,0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([26, 30]);
    ctx.stroke(trackPath);
    ctx.setLineDash([]);
    // Kerbs on the corners.
    for (const k of kerbs) {
      ctx.save();
      ctx.translate(k.x, k.y);
      ctx.rotate(k.h);
      ctx.fillStyle = k.red ? '#d23b2e' : '#f5f2e8';
      ctx.fillRect(-7, -TRACK.halfWidth - TRACK.kerbWidth, 14, TRACK.kerbWidth);
      ctx.fillRect(-7, TRACK.halfWidth, 14, TRACK.kerbWidth);
      ctx.restore();
    }
    // Direction arrows on the straights.
    ctx.fillStyle = 'rgba(245,242,232,0.7)';
    for (const idx of [60, 180, 300]) {
      const [x, y] = track.pointAt(idx);
      const h = track.heading[idx];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(h);
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-8, -9);
      ctx.lineTo(-8, 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    drawStartLine();
  }

  function drawStartLine() {
    const [x, y] = track.pointAt(track.startIndex);
    const h = track.heading[track.startIndex];
    const square = 9;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(h);
    for (let row = -2; row < 2; row += 1) {
      for (let col = 0; col < 2; col += 1) {
        const across = row * square;
        const along = (col - 1) * square;
        ctx.fillStyle = (row + col) % 2 === 0 ? '#111' : '#fff';
        ctx.fillRect(along, across, square, square);
      }
    }
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(x, y - TRACK.halfWidth - 16);
    ctx.fillText('START / FINISH', 0, 0);
    ctx.restore();
  }

  function drawSkids(skids) {
    ctx.strokeStyle = 'rgba(20,20,20,0.35)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (const s of skids) {
      ctx.globalAlpha = Math.min(1, s.life / 5) * 0.8;
      ctx.beginPath();
      ctx.moveTo(s.x - Math.cos(s.angle) * 10, s.y - Math.sin(s.angle) * 10);
      ctx.lineTo(s.x + Math.cos(s.angle) * 10, s.y + Math.sin(s.angle) * 10);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawParticles(particles) {
    for (const p of particles) {
      const a = Math.max(0, p.life / p.max);
      if (p.kind === 'smoke') {
        ctx.fillStyle = `rgba(230,230,230,${0.55 * a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6 + (1 - a) * 10, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'dust') {
        ctx.fillStyle = `rgba(190,160,110,${0.6 * a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = `rgba(255,200,60,${a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawCar(car) {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    roundRect(ctx, -17 + 3, -9 + 4, 36, 20, 6);
    ctx.fill();
    // Wheels.
    ctx.fillStyle = '#141414';
    ctx.fillRect(-13, -11, 9, 4);
    ctx.fillRect(-13, 7, 9, 4);
    ctx.fillRect(7, -11, 9, 4);
    ctx.fillRect(7, 7, 9, 4);
    // Body: nose, cockpit, spoiler - one silhouette per driver colour.
    ctx.fillStyle = car.driver.color;
    roundRect(ctx, -18, -9, 36, 18, 6);
    ctx.fill();
    ctx.fillStyle = car.driver.dark;
    ctx.fillRect(-18, -9, 6, 18);
    ctx.fillStyle = '#1b2a3a';
    roundRect(ctx, -4, -6, 10, 12, 3);
    ctx.fill();
    ctx.fillStyle = car.driver.dark;
    ctx.fillRect(-20, -10, 4, 20);
    // Number on the roof.
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(2, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(car.driver.number), 2, 0.5);
    ctx.restore();
    // Player marker: a small ember arrow above the red car.
    if (car.driver.player) {
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.moveTo(car.x, car.y - 30);
      ctx.lineTo(car.x - 7, car.y - 40);
      ctx.lineTo(car.x + 7, car.y - 40);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function chip(x, y, w, h) {
    ctx.fillStyle = 'rgba(12,16,22,0.82)';
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawHud(world, bestLapMs) {
    const player = world.playerCar();
    const position = world.playerPosition();
    const kmh = Math.round(Math.abs(player.speed) * RACE.kmhPerPxPerSec);
    ctx.textBaseline = 'alphabetic';
    // Lap, top left.
    chip(16, 14, 210, 64);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`LAP ${Math.min(player.lap, RACE.laps)}/${RACE.laps}`, 30, 44);
    ctx.fillStyle = '#cfd6de';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(player.finished ? 'FINISHED' : ordinal(position), 30, 66);
    // Race time, top centre.
    chip(535, 14, 210, 64);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.raceMs ? formatMs(world.raceMs) : '0:00.000', 640, 44);
    ctx.fillStyle = '#cfd6de';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(`BEST ${formatMs(player.bestLapMs || bestLapMs)}`, 640, 66);
    // Position, top right.
    chip(1054, 14, 210, 64);
    ctx.fillStyle = position === 1 ? '#ffd23e' : '#fff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(ordinal(position), 1250, 44);
    ctx.fillStyle = '#cfd6de';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(`OF ${RACE.cars}`, 1250, 66);
    // Speed, bottom right - big, off the road.
    chip(1054, 622, 210, 84);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(String(kmh), 1196, 664);
    ctx.fillStyle = '#cfd6de';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('km/h', 1250, 664);
    const ratio = Math.min(1, Math.abs(player.speed) / CAR.maxSpeed);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    roundRect(ctx, 1068, 682, 182, 10, 5);
    ctx.fill();
    ctx.fillStyle = player.drifting ? '#ff9d2e' : '#37d67a';
    roundRect(ctx, 1068, 682, 182 * ratio, 10, 5);
    ctx.fill();
    // Field order, right edge.
    const order = world.positions();
    chip(1054, 92, 210, 30 + order.length * 26);
    ctx.textAlign = 'left';
    order.forEach((car, i) => {
      const y = 118 + i * 26;
      ctx.fillStyle = car.driver.color;
      ctx.fillRect(1066, y - 11, 12, 12);
      ctx.fillStyle = car.driver.player ? '#ffd23e' : '#fff';
      ctx.font = `bold 14px system-ui, sans-serif`;
      ctx.fillText(`${i + 1}. ${car.driver.name}  LAP ${Math.min(car.lap, RACE.laps)}`, 1084, y);
    });
    // Wrong way warning.
    if (player.wrongWay > 40 && world.phase === PHASE_RACE) {
      ctx.fillStyle = '#ff5a4e';
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('WRONG WAY!', 640, 150);
    }
    // Centre message (GO!, FINAL LAP!).
    if (world.message) {
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 44px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 6;
      ctx.strokeText(world.message, 640, 330);
      ctx.fillText(world.message, 640, 330);
    }
  }

  // Speed lines: at full speed the air itself streaks past the car, so
  // the speed reads on screen without a sound. Deterministic per frame
  // bucket, so a staged screenshot is stable.
  function drawSpeedLines(world) {
    const player = world.playerCar();
    const speed = Math.abs(player.speed);
    if (speed < 330) return;
    if (world.phase !== PHASE_RACE && world.phase !== PHASE_COUNTDOWN) return;
    const strength = Math.min(1, (speed - 330) / 140);
    const bucket = Math.floor(world.raceMs / 80);
    ctx.strokeStyle = `rgba(255,255,255,${0.35 * strength})`;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 14; i += 1) {
      const s1 = Math.sin(i * 127.1 + bucket * 311.7) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const s2 = Math.sin(i * 269.5 + bucket * 157.3) * 28001.8384;
      const r2 = s2 - Math.floor(s2);
      const angle = player.angle + (r1 - 0.5) * 1.1;
      const dist = 55 + r2 * 110;
      const len = 14 + strength * 26;
      const x = player.x + Math.cos(angle) * dist;
      const y = player.y + Math.sin(angle) * dist;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(player.angle) * len, y + Math.sin(player.angle) * len);
      ctx.stroke();
    }
  }

  function drawCountdown(world) {
    const step = Math.ceil(world.countdown);
    ctx.fillStyle = 'rgba(12,16,22,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (let i = 0; i < 3; i += 1) {
      const x = 560 + i * 80;
      const lit = step <= 3 - i;
      ctx.fillStyle = lit ? '#ff3b30' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(x, 300, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(step > 0 ? String(step) : 'GO!', 640, 400);
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillStyle = '#cfd6de';
    ctx.fillText('Hold UP to launch - brake late into the hairpin', 640, 440);
  }

  function drawPanel(title, lines, prompt) {
    ctx.fillStyle = 'rgba(10,14,20,0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    chip(340, 150, 600, 330);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText(title, 640, 230);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 19px system-ui, sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, 640, 282 + i * 32));
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(prompt, 640, 440);
  }

  function drawTitle(world, bestLapMs, wins) {
    drawPanel(
      'EMBER RIDGE',
      [
        'GRAND PRIX  ·  3 laps  ·  4 cars  ·  one ridge',
        'Brake late into the hairpin. Drift the S-curves.',
        'Beat Mira, Kobo and Sable to the chequered flag.',
        `Best lap ${formatMs(bestLapMs)}   ·   Wins ${wins}`,
      ],
      'Press SPACE or click to race',
    );
    ctx.fillStyle = '#cfd6de';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Arrows / WASD drive  ·  SPACE handbrake drift  ·  P pause  ·  M mute  ·  R restart', 640, 512);
  }

  function drawPaused() {
    drawPanel('PAUSED', ['The ridge waits for no one.', 'Take a breath. The hairpin will still be there.'], 'Press P or SPACE to resume');
  }

  function drawFinished(world) {
    ctx.fillStyle = 'rgba(10,14,20,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const player = world.playerCar();
    const won = world.playerPosition() === 1;
    chip(330, 110, 620, 440);
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? '#ffd23e' : '#fff';
    ctx.font = 'bold 46px system-ui, sans-serif';
    ctx.fillText(won ? 'YOU WIN THE RIDGE!' : 'RACE OVER', 640, 180);
    ctx.fillStyle = '#cfd6de';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(`You finished ${ordinal(world.playerPosition())} of ${RACE.cars}  ·  Best lap ${formatMs(player.bestLapMs)}`, 640, 214);
    const results = world.results ?? [];
    results.forEach((row, i) => {
      const y = 258 + i * 44;
      ctx.fillStyle = row.player ? 'rgba(255,210,62,0.16)' : 'rgba(255,255,255,0.05)';
      roundRect(ctx, 360, y - 26, 560, 36, 8);
      ctx.fill();
      ctx.fillStyle = row.color;
      ctx.fillRect(374, y - 16, 14, 14);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 19px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${i + 1}. ${row.name}`, 398, y);
      ctx.textAlign = 'right';
      ctx.fillText(formatMs(row.bestLapMs), 920, y);
    });
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press R or click to race again', 640, 500);
  }

  function draw(world, screen, bestLapMs, wins) {
    resize();
    drawGrass();
    drawTrack();
    drawScenery();
    drawSkids(world.skids);
    const cars = [...world.cars].sort((a, b) => a.y - b.y);
    for (const car of cars) drawCar(car);
    drawParticles(world.particles);
    drawSpeedLines(world);
    if (screen === PHASE_TITLE) {
      drawTitle(world, bestLapMs, wins);
      drawHud(world, bestLapMs);
    } else if (screen === PHASE_COUNTDOWN) {
      drawHud(world, bestLapMs);
      drawCountdown(world);
    } else if (screen === PHASE_RACE || screen === PHASE_PAUSED) {
      drawHud(world, bestLapMs);
      if (screen === PHASE_PAUSED) drawPaused();
    } else if (screen === PHASE_FINISHED) {
      drawHud(world, bestLapMs);
      drawFinished(world);
    }
  }

  return { draw, resize };
}
